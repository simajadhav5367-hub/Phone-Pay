import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Flashlight,
  FlashlightOff,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  ScanLine,
  Share2,
  X,
} from 'lucide-react';
import { QR_PRESET_MERCHANTS } from '../data/initialData';
import type { Contact } from '../types/phonepe';
import { usePhonePe } from '../context/PhonePeContext';
import { buildUpiUri, parseScannedQr } from '../utils/upiQr';
import { playErrorSound, playScanSuccessSound } from '../utils/sound';
import { UpiQrMatrix } from './BrandMark';

interface QrScannerModalProps {
  initialTab?: 'scan' | 'myqr';
  onClose: () => void;
  onSelectMerchant: (
    merchant: Contact,
    presetAmount?: number,
    presetNote?: string
  ) => void;
}

export function QrScannerModal({
  initialTab = 'scan',
  onClose,
  onSelectMerchant,
}: QrScannerModalProps) {
  const { userAccount, primaryAccount, showToast } = usePhonePe();
  const [tab, setTab] = useState<'scan' | 'myqr'>(initialTab);
  const [torchOn, setTorchOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraStatus, setCameraStatus] = useState<
    'starting' | 'active' | 'denied' | 'unavailable'
  >('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [scanHint, setScanHint] = useState<string | null>(null);
  const [myQrAmount, setMyQrAmount] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodeRef = useRef<number>(0);
  const lockedRef = useRef<boolean>(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
  }, []);

  const handleDecodedPayload = useCallback(
    (rawData: string) => {
      if (lockedRef.current) return;
      const parsed = parseScannedQr(rawData);
      if (!parsed) {
        setScanHint('QR detected, but it is not a valid UPI payment code.');
        playErrorSound();
        window.setTimeout(() => setScanHint(null), 2600);
        return;
      }

      lockedRef.current = true;
      setScanHint(null);
      setScanSuccess(`${parsed.merchant.name} (${parsed.merchant.upiId})`);
      playScanSuccessSound();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(45);
        } catch {
          // ignore
        }
      }
      stopCamera();
      window.setTimeout(() => {
        onSelectMerchant(parsed.merchant, parsed.presetAmount, parsed.presetNote);
      }, 420);
    },
    [onSelectMerchant, stopCamera]
  );

  useEffect(() => {
    if (tab !== 'scan') {
      stopCamera();
      return;
    }

    let cancelled = false;
    lockedRef.current = false;
    setScanSuccess(null);
    setCameraError(null);
    setCameraStatus('starting');

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) {
          setCameraStatus('unavailable');
          setCameraError('Camera API is not available in this browser. Upload a QR photo instead.');
        }
        return;
      }

      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback for laptop/desktop cameras that reject facingMode constraints
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (err) {
          if (!cancelled) {
            const msg = err instanceof Error ? err.message : '';
            const denied = /denied|permission|notallowed/i.test(msg);
            setCameraStatus(denied ? 'denied' : 'unavailable');
            setCameraError(
              denied
                ? 'Camera permission blocked. Allow camera access or tap Gallery QR to scan a QR screenshot.'
                : 'No live camera detected. Use Gallery QR to scan any saved QR image.'
            );
          }
          return;
        }
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Some browsers require muted playsInline which are set on the element
      }

      if (!cancelled) {
        setCameraStatus('active');
      }

      const decodeLoop = (now: number) => {
        if (cancelled || lockedRef.current) return;
        // Throttle decode to ~8-10 fps for smooth battery & CPU usage
        if (now - lastDecodeRef.current >= 110) {
          lastDecodeRef.current = now;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState >= v.HAVE_CURRENT_DATA && v.videoWidth > 0 && v.videoHeight > 0) {
            const targetWidth = Math.min(640, v.videoWidth);
            const scale = targetWidth / v.videoWidth;
            const targetHeight = Math.round(v.videoHeight * scale);
            c.width = targetWidth;
            c.height = targetHeight;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, targetWidth, targetHeight);
              const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
              const code = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'attemptBoth',
              });
              if (code && code.data) {
                handleDecodedPayload(code.data);
                return;
              }
            }
          }
        }
        rafRef.current = window.requestAnimationFrame(decodeLoop);
      };

      rafRef.current = window.requestAnimationFrame(decodeLoop);
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [tab, facingMode, handleDecodedPayload, stopCamera]);

  const handleToggleTorch = async () => {
    const next = !torchOn;
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (track) {
      try {
        await track.applyConstraints({
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          advanced: [{ torch: next } as any],
        });
      } catch {
        // Hardware torch unsupported on this device; keep visual boost fallback
      }
    }
    setTorchOn(next);
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const data = ctx.getImageData(0, 0, c.width, c.height);
        const decoded = jsQR(data.data, data.width, data.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded && decoded.data) {
          handleDecodedPayload(decoded.data);
        } else {
          playErrorSound();
          showToast('No QR code found in this image. Try a clearer crop.');
        }
      };
      img.onerror = () => {
        playErrorSound();
        showToast('Could not read the selected image.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const parsedMyQrAmount = Number(myQrAmount);
  const myUpiUri = buildUpiUri({
    upiId: primaryAccount.upiHandle,
    name: userAccount.name || 'PhonePe User',
    amount: Number.isFinite(parsedMyQrAmount) && parsedMyQrAmount > 0 ? parsedMyQrAmount : undefined,
  });

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(primaryAccount.upiHandle);
      showToast(`Copied ${primaryAccount.upiHandle}`);
    } catch {
      showToast(`UPI ID: ${primaryAccount.upiHandle}`);
    }
  };

  const handleDownloadQr = () => {
    const canvas = document.getElementById('phonepe-my-qr-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `PhonePe-QR-${primaryAccount.upiHandle.replace('@', '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('QR code downloaded as PNG');
    } catch {
      showToast('Could not download QR image');
    }
  };

  const handleShareQr = async () => {
    const text = `Pay ${userAccount.name} via UPI\nUPI ID: ${primaryAccount.upiHandle}\n${myUpiUri}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${userAccount.name} PhonePe QR`, text });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('UPI payment link copied to share');
    } catch {
      showToast('Share link ready');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-md bg-[#110c19] sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col text-white animate-slide-up">
        {/* Hidden offscreen canvas & file picker */}
        <canvas ref={canvasRef} className="hidden" />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleGalleryUpload}
          className="hidden"
        />

        {/* Header */}
        <div className="px-4 py-3.5 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl">
            <button
              onClick={() => setTab('scan')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'scan' ? 'bg-white text-[#1c1626]' : 'text-white/80 hover:text-white'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" />
              Scan QR
            </button>
            <button
              onClick={() => setTab('myqr')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'myqr' ? 'bg-white text-[#1c1626]' : 'text-white/80 hover:text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              My QR
            </button>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close scanner"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'scan' ? (
          <div className="flex-1 overflow-y-auto flex flex-col items-center justify-between px-5 py-5 gap-4">
            <div className="text-center">
              <h2 className="text-base font-bold">Scan any UPI QR code</h2>
              <p className="text-xs text-white/65 mt-1">
                PhonePe · Google Pay · Paytm · BHIM UPI
              </p>
            </div>

            {/* Real Live Camera Viewfinder */}
            <div
              className={`relative w-64 h-64 rounded-3xl overflow-hidden flex items-center justify-center border transition-colors ${
                scanSuccess
                  ? 'border-[#1ca85c] bg-[#0e2418]'
                  : 'border-white/20 bg-[#1a1326]'
              }`}
            >
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
                  cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
                } ${torchOn ? 'brightness-125' : ''}`}
              />

              {cameraStatus !== 'active' && !scanSuccess && (
                <div className="relative z-10 flex flex-col items-center text-center px-5 gap-2">
                  {cameraStatus === 'starting' ? (
                    <>
                      <div className="w-9 h-9 border-2 border-white/25 border-t-[#c084fc] rounded-full animate-spin" />
                      <p className="text-xs text-white/75">Opening camera...</p>
                    </>
                  ) : (
                    <>
                      <Camera className="w-9 h-9 text-purple-300/80" />
                      <p className="text-xs text-white/80 leading-relaxed">
                        {cameraError}
                      </p>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-1 px-3.5 py-1.5 rounded-lg bg-[#5f259f] hover:bg-[#7332bd] text-xs font-semibold text-white"
                      >
                        Upload QR Image
                      </button>
                    </>
                  )}
                </div>
              )}

              {scanSuccess && (
                <div className="relative z-20 flex flex-col items-center gap-2 text-center px-4">
                  <div className="w-12 h-12 rounded-full bg-[#1ca85c] flex items-center justify-center shadow-lg animate-scale-pop">
                    <CheckCircle2 className="w-7 h-7 text-white" />
                  </div>
                  <p className="text-xs font-bold text-emerald-300">QR Scanned</p>
                  <p className="text-[11px] text-white/90 truncate max-w-[200px]">
                    {scanSuccess}
                  </p>
                </div>
              )}

              {/* Four corner brackets */}
              <span
                className={`absolute top-3 left-3 w-8 h-8 border-t-4 border-l-4 rounded-tl-xl pointer-events-none ${
                  scanSuccess ? 'border-[#1ca85c]' : 'border-[#a875e8]'
                }`}
              />
              <span
                className={`absolute top-3 right-3 w-8 h-8 border-t-4 border-r-4 rounded-tr-xl pointer-events-none ${
                  scanSuccess ? 'border-[#1ca85c]' : 'border-[#a875e8]'
                }`}
              />
              <span
                className={`absolute bottom-3 left-3 w-8 h-8 border-b-4 border-l-4 rounded-bl-xl pointer-events-none ${
                  scanSuccess ? 'border-[#1ca85c]' : 'border-[#a875e8]'
                }`}
              />
              <span
                className={`absolute bottom-3 right-3 w-8 h-8 border-b-4 border-r-4 rounded-br-xl pointer-events-none ${
                  scanSuccess ? 'border-[#1ca85c]' : 'border-[#a875e8]'
                }`}
              />

              {/* Animated Scan Line */}
              {!scanSuccess && cameraStatus === 'active' && (
                <span className="absolute top-4 left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-[#c084fc] to-transparent animate-scan-line pointer-events-none" />
              )}
            </div>

            {scanHint && (
              <p className="text-xs text-amber-300 text-center -mt-2">{scanHint}</p>
            )}

            {/* Camera Controls */}
            <div className="flex items-center gap-6">
              <button
                onClick={handleToggleTorch}
                className="flex flex-col items-center gap-1.5 text-xs text-white/80 hover:text-white"
              >
                <span
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                    torchOn ? 'bg-amber-400 text-black' : 'bg-white/12 hover:bg-white/20'
                  }`}
                >
                  {torchOn ? <Flashlight className="w-5 h-5" /> : <FlashlightOff className="w-5 h-5" />}
                </span>
                <span>{torchOn ? 'Flash On' : 'Flash'}</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center gap-1.5 text-xs text-white/80 hover:text-white"
              >
                <span className="w-11 h-11 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center">
                  <ImageIcon className="w-5 h-5" />
                </span>
                <span>Gallery QR</span>
              </button>

              <button
                onClick={() =>
                  setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                }
                className="flex flex-col items-center gap-1.5 text-xs text-white/80 hover:text-white"
              >
                <span className="w-11 h-11 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center">
                  <RefreshCw className="w-5 h-5" />
                </span>
                <span>Flip Cam</span>
              </button>
            </div>

            {/* Quick Merchant QR Test Presets */}
            <div className="w-full bg-white/8 border border-white/10 rounded-2xl p-3">
              <p className="text-[11px] font-semibold text-white/70 mb-2">
                Quick merchant pay
              </p>
              <div className="grid grid-cols-2 gap-2">
                {QR_PRESET_MERCHANTS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      playScanSuccessSound();
                      stopCamera();
                      onSelectMerchant(m);
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white/10 hover:bg-white/18 text-left transition-colors"
                  >
                    <span
                      style={{ backgroundColor: m.avatarBg }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                    >
                      {m.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{m.name}</p>
                      <p className="text-[10px] text-white/60 truncate">
                        {m.isMerchant ? 'Merchant' : 'Personal'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#f3f1f6] text-[#1c1626] p-5 flex flex-col items-center justify-center gap-4">
            <div className="w-full bg-white rounded-3xl p-5 shadow-sm border border-slate-200/70 flex flex-col items-center text-center">
              <p className="text-sm font-bold text-[#1c1626]">{userAccount.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {primaryAccount.bankName} ••{primaryAccount.accountLast4}
              </p>

              <div className="my-4">
                <UpiQrMatrix
                  value={myUpiUri}
                  size={212}
                  canvasId="phonepe-my-qr-canvas"
                />
              </div>

              <p className="text-[11px] font-medium text-emerald-700 mb-2">
                Real NPCI UPI QR · Scannable by PhonePe, GPay & Paytm
              </p>

              <button
                onClick={handleCopyUpi}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#efe8f8] hover:bg-[#e4d7f5] text-xs font-mono font-semibold text-[#5f259f] transition-colors"
              >
                {primaryAccount.upiHandle}
                <Copy className="w-3.5 h-3.5" />
              </button>

              {/* Optional Fixed Amount Encoder */}
              <div className="w-full mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <label
                  htmlFor="my-qr-amount"
                  className="text-xs font-medium text-slate-600 whitespace-nowrap"
                >
                  Set amount (optional)
                </label>
                <div className="flex items-center gap-1 border border-slate-200 rounded-lg px-2.5 h-9 w-32 bg-[#faf8fc]">
                  <span className="text-xs font-bold text-slate-500">₹</span>
                  <input
                    id="my-qr-amount"
                    type="number"
                    min="0"
                    placeholder="Any"
                    value={myQrAmount}
                    onChange={(e) => setMyQrAmount(e.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-[#1c1626] tabular-nums focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full">
              <button
                onClick={handleDownloadQr}
                className="h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1c1626] flex items-center justify-center gap-2 hover:bg-slate-50"
              >
                <Download className="w-4 h-4 text-[#5f259f]" />
                Save QR PNG
              </button>
              <button
                onClick={handleShareQr}
                className="h-11 rounded-xl bg-[#5f259f] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#4e1d85]"
              >
                <Share2 className="w-4 h-4" />
                Share QR
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
