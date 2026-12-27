import { useState } from 'react';
import { Check, Delete, Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { formatINR } from '../data/initialData';
import { playErrorSound, playKeypadSound } from '../utils/sound';

interface PinPadModalProps {
  bankLabel: string;
  recipientLabel: string;
  amountLabel?: string;
  amountValue?: number;
  pinLength?: 4 | 6;
  expectedPin: string;
  modeTitle?: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export function PinPadModal({
  bankLabel,
  recipientLabel,
  amountLabel = 'Sending',
  amountValue,
  pinLength = 4,
  expectedPin,
  modeTitle = 'ENTER UPI PIN',
  onCancel,
  onSuccess,
}: PinPadModalProps) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [processing, setProcessing] = useState(false);

  const handleDigit = (d: string) => {
    if (processing || pin.length >= pinLength) return;
    playKeypadSound();
    setError(null);
    setPin((prev) => prev + d);
  };

  const handleDelete = () => {
    if (processing) return;
    playKeypadSound();
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = () => {
    if (processing) return;
    if (pin.length < pinLength) {
      playErrorSound();
      setError(`Please enter all ${pinLength} digits of your UPI PIN`);
      return;
    }
    if (pin !== expectedPin) {
      playErrorSound();
      setError(`Incorrect UPI PIN. Demo PIN is ${expectedPin}`);
      setShaking(true);
      window.setTimeout(() => setShaking(false), 380);
      setPin('');
      return;
    }
    playKeypadSound();
    setProcessing(true);
    window.setTimeout(() => {
      onSuccess();
    }, 850);
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full sm:max-w-sm bg-white sm:rounded-2xl overflow-hidden shadow-2xl animate-slide-up flex flex-col max-h-[100dvh]">
        {/* Authentic NPCI top header */}
        <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              {bankLabel}
            </p>
            <p className="text-sm font-bold text-[#1c1626] mt-0.5 truncate max-w-[200px]">
              {recipientLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                UPI
              </p>
              <p className="text-[9px] text-slate-400">NPCI SECURE</p>
            </div>
            <button
              onClick={onCancel}
              aria-label="Cancel PIN entry"
              className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Amount strip */}
        <div className="bg-[#f4f6f9] px-4 py-2.5 flex items-center justify-between border-b border-slate-200/80">
          <span className="text-xs font-medium text-slate-600">{amountLabel}:</span>
          <span className="text-sm font-bold text-[#1c1626] tabular-nums">
            {amountValue !== undefined ? formatINR(amountValue) : 'Fetch Account Balance'}
          </span>
        </div>

        {/* PIN entry area */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 bg-white min-h-[210px]">
          {processing ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <div className="w-11 h-11 border-[3px] border-[#5f259f]/20 border-t-[#5f259f] rounded-full animate-spin" />
              <p className="text-sm font-semibold text-[#1c1626]">Processing securely...</p>
              <p className="text-xs text-slate-500">Connecting with your bank via UPI</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-5">
                <span className="text-xs font-bold tracking-widest text-slate-700">
                  {modeTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5f259f] hover:underline"
                >
                  {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showPin ? 'Hide' : 'Show'}
                </button>
              </div>

              <div className={`flex items-center justify-center gap-5 ${shaking ? 'animate-shake' : ''}`}>
                {Array.from({ length: pinLength }).map((_, idx) => {
                  const char = pin[idx];
                  const active = idx === pin.length;
                  return (
                    <div
                      key={idx}
                      className={`w-11 h-12 flex items-center justify-center border-b-2 transition-colors ${
                        active
                          ? 'border-[#5f259f]'
                          : char
                          ? 'border-[#1c1626]'
                          : 'border-slate-300'
                      }`}
                    >
                      {char ? (
                        showPin ? (
                          <span className="text-2xl font-bold text-[#1c1626] tabular-nums">{char}</span>
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full bg-[#1c1626]" />
                        )
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {error ? (
                <p className="mt-4 text-xs font-medium text-red-600 text-center">{error}</p>
              ) : (
                <div className="mt-5 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Demo UPI PIN is <span className="font-mono font-semibold text-[#5f259f]">{expectedPin}</span></span>
                </div>
              )}

              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-emerald-700">
                <ShieldCheck className="w-4 h-4" />
                <span>256-bit encrypted simulated PIN pad</span>
              </div>
            </>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="bg-[#f1f3f6] border-t border-slate-200 grid grid-cols-3 select-none pb-safe">
          {digits.map((d) => (
            <button
              key={d}
              type="button"
              data-custom-sound="true"
              onClick={() => handleDigit(d)}
              className="h-14 flex items-center justify-center text-2xl font-medium text-[#1b365d] hover:bg-slate-200/70 active:bg-slate-300/60 transition-colors tabular-nums"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            data-custom-sound="true"
            onClick={handleDelete}
            aria-label="Backspace"
            className="h-14 flex items-center justify-center text-[#1b365d] hover:bg-slate-200/70 active:bg-slate-300/60 transition-colors"
          >
            <Delete className="w-6 h-6" />
          </button>
          <button
            type="button"
            data-custom-sound="true"
            onClick={() => handleDigit('0')}
            className="h-14 flex items-center justify-center text-2xl font-medium text-[#1b365d] hover:bg-slate-200/70 active:bg-slate-300/60 transition-colors tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            data-custom-sound="true"
            onClick={handleSubmit}
            aria-label="Confirm UPI PIN"
            className="h-14 flex items-center justify-center hover:bg-slate-200/70 active:bg-slate-300/60 transition-colors"
          >
            <span className="w-10 h-10 rounded-full bg-[#1b365d] text-white flex items-center justify-center shadow-sm">
              <Check className="w-5 h-5" strokeWidth={2.75} />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
