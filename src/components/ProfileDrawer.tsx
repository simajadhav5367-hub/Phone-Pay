import { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Copy,
  KeyRound,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { formatINR } from '../data/initialData';
import {
  isSoundEnabled,
  isVoiceEnabled,
  playPaymentSuccessSound,
  setSoundEnabled,
  setVoiceEnabled,
} from '../utils/sound';
import { BankEmblem } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileDrawerProps {
  onClose: () => void;
  onCheckBalance: (accountId: string) => void;
  onRequestTopUpLite: (amount: number, sourceAccountId: string) => void;
  onRequestTopUpWallet: (amount: number, sourceAccountId: string) => void;
}

export function ProfileDrawer({
  onClose,
  onCheckBalance,
  onRequestTopUpLite,
  onRequestTopUpWallet,
}: ProfileDrawerProps) {
  const {
    userAccount,
    accounts,
    primaryAccount,
    walletBalance,
    upiLiteBalance,
    setPrimaryAccount,
    changeUpiPin,
    updateAvatar,
    logout,
    showToast,
    resetDemoData,
  } = usePhonePe();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newPin, setNewPin] = useState('');
  const [showPinForm, setShowPinForm] = useState(false);
  const [liteAmount, setLiteAmount] = useState('500');
  const [walletAmount, setWalletAmount] = useState('500');
  const [showLiteAdd, setShowLiteAdd] = useState(false);
  const [showWalletAdd, setShowWalletAdd] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [voiceOn, setVoiceOn] = useState<boolean>(() => isVoiceEnabled());

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          (img.width - minSide) / 2,
          (img.height - minSide) / 2,
          minSide,
          minSide,
          0,
          0,
          256,
          256
        );
        updateAvatar(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${text}`);
    } catch {
      showToast(text);
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      showToast('Enter exactly 4 numeric digits');
      return;
    }
    changeUpiPin(newPin);
    setNewPin('');
    setShowPinForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-sm h-full bg-[#f3f1f6] shadow-2xl flex flex-col animate-slide-up">
        {/* Profile Header */}
        <div className="bg-[#5f259f] text-white px-5 pt-6 pb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={userAccount.avatarUrl}
                alt={userAccount.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30 bg-[#431775]"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white text-[#5f259f] flex items-center justify-center shadow"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">{userAccount.name}</h2>
              <p className="text-xs text-white/85 tabular-nums">
                +91 {userAccount.phone}
                {userAccount.age ? ` · ${userAccount.age} yrs` : ''}
              </p>
              <p className="text-[11px] text-white/70 font-mono truncate mt-0.5">
                {primaryAccount.upiHandle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close profile"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Linked Bank Accounts */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#1c1626]">Linked Bank Accounts</h3>
              <span className="text-[11px] text-slate-500">{accounts.length} active</span>
            </div>
            <div className="space-y-2.5">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="p-3 rounded-xl border border-slate-200/80 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BankEmblem code={acc.bankCode} size={34} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1c1626] truncate">
                          {acc.shortName} Bank ••{acc.accountLast4}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">{acc.ifsc}</p>
                      </div>
                    </div>
                    {acc.isPrimary ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1ca85c] shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Primary
                      </span>
                    ) : (
                      <button
                        onClick={() => setPrimaryAccount(acc.id)}
                        className="text-[11px] font-semibold text-[#5f259f] hover:underline shrink-0"
                      >
                        Set Primary
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-xs text-slate-500">
                      Balance: <strong className="text-[#1c1626] tabular-nums">{formatINR(acc.balance)}</strong>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onCheckBalance(acc.id);
                      }}
                      className="text-xs font-semibold text-[#5f259f] hover:underline"
                    >
                      Verify via PIN
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* UPI Lite & Wallet Top-Up */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
            <h3 className="text-xs font-bold text-[#1c1626]">Quick Top-Ups</h3>

            {/* UPI Lite */}
            <div className="p-3 rounded-xl bg-[#faf8fc] border border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Zap className="w-4 h-4 text-[#5f259f]" />
                  <div>
                    <p className="text-xs font-bold text-[#1c1626]">UPI Lite</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatINR(upiLiteBalance, true)} / ₹2,000 max
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLiteAdd((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#efe8f8] text-xs font-semibold text-[#5f259f]"
                >
                  {showLiteAdd ? 'Close' : '+ Add'}
                </button>
              </div>
              {showLiteAdd && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min="10"
                    max="2000"
                    value={liteAmount}
                    onChange={(e) => setLiteAmount(e.target.value)}
                    className="flex-1 h-9 rounded-lg border border-slate-200 px-2.5 text-sm tabular-nums bg-white"
                  />
                  <button
                    onClick={() => {
                      const amt = Number(liteAmount);
                      if (amt > 0) {
                        onClose();
                        onRequestTopUpLite(amt, primaryAccount.id);
                      }
                    }}
                    className="h-9 px-3 rounded-lg bg-[#5f259f] text-white text-xs font-semibold"
                  >
                    Top Up
                  </button>
                </div>
              )}
            </div>

            {/* Wallet */}
            <div className="p-3 rounded-xl bg-[#f3fbfb] border border-teal-100/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Wallet className="w-4 h-4 text-[#0b8a8f]" />
                  <div>
                    <p className="text-xs font-bold text-[#1c1626]">PhonePe Wallet</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Balance: {formatINR(walletBalance, true)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowWalletAdd((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#e0f2f2] text-xs font-semibold text-[#0b8a8f]"
                >
                  {showWalletAdd ? 'Close' : '+ Add'}
                </button>
              </div>
              {showWalletAdd && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min="10"
                    value={walletAmount}
                    onChange={(e) => setWalletAmount(e.target.value)}
                    className="flex-1 h-9 rounded-lg border border-slate-200 px-2.5 text-sm tabular-nums bg-white"
                  />
                  <button
                    onClick={() => {
                      const amt = Number(walletAmount);
                      if (amt > 0) {
                        onClose();
                        onRequestTopUpWallet(amt, primaryAccount.id);
                      }
                    }}
                    className="h-9 px-3 rounded-lg bg-[#0b8a8f] text-white text-xs font-semibold"
                  >
                    Add Money
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* UPI IDs */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-2">
            <h3 className="text-xs font-bold text-[#1c1626]">My UPI IDs</h3>
            {[userAccount.primaryUpi, ...userAccount.altUpis].map((upi) => (
              <div
                key={upi}
                className="flex items-center justify-between py-2 border-b last:border-0 border-slate-100"
              >
                <span className="text-xs font-mono text-[#1c1626]">{upi}</span>
                <button
                  onClick={() => copyText(upi)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5f259f] hover:underline"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
            ))}
          </div>

          {/* Sound & Payment Audio Settings */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {soundOn ? (
                  <Volume2 className="w-4 h-4 text-[#5f259f]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span className="text-xs font-bold text-[#1c1626]">Sound & Payment Chime</span>
              </div>
              <button
                type="button"
                data-custom-sound="true"
                onClick={() => playPaymentSuccessSound(500, 'Demo Merchant', false)}
                className="text-xs font-semibold text-[#5f259f] hover:underline"
              >
                Test chime
              </button>
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-xs font-semibold text-[#1c1626]">Touch & Keypad Sounds</p>
                <p className="text-[11px] text-slate-500">Tap clicks, PIN tones & payment chime</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !soundOn;
                  setSoundOn(next);
                  setSoundEnabled(next);
                  showToast(next ? 'App sounds enabled' : 'App sounds muted');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  soundOn ? 'bg-[#5f259f] text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {soundOn ? 'On' : 'Off'}
              </button>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-xs font-semibold text-[#1c1626]">Voice Confirmation</p>
                <p className="text-[11px] text-slate-500">Announce amount after payment</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOn;
                  setVoiceOn(next);
                  setVoiceEnabled(next);
                  showToast(next ? 'Voice confirmation enabled' : 'Voice confirmation off');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  voiceOn ? 'bg-[#0b8a8f] text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {voiceOn ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Security / UPI PIN */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#5f259f]" />
                <span className="text-xs font-bold text-[#1c1626]">UPI PIN Security</span>
              </div>
              <button
                onClick={() => setShowPinForm((v) => !v)}
                className="text-xs font-semibold text-[#5f259f] hover:underline"
              >
                {showPinForm ? 'Cancel' : 'Change PIN'}
              </button>
            </div>
            {showPinForm ? (
              <form onSubmit={handleSavePin} className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="New 4-digit PIN"
                  className="flex-1 h-10 rounded-xl border border-slate-200 px-3 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#5f259f]/30"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#5f259f] text-white text-xs font-semibold"
                >
                  Save
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Protected with 4-digit simulated NPCI PIN lock.
              </p>
            )}
          </div>

          {/* Install App / APK */}
          <PWAInstallButton variant="card" />

          {/* Log Out & Reset */}
          <div className="space-y-2">
            <button
              onClick={() => {
                onClose();
                logout();
              }}
              className="w-full h-11 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out / Switch Number
            </button>

            <button
              onClick={() => {
                resetDemoData();
                onClose();
              }}
              className="w-full h-11 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Balances & History
            </button>
          </div>

          <p className="text-[11px] text-center text-slate-400 pb-4">
            Simulated UPI experience stored locally on this device. No real funds are moved.
          </p>
        </div>
      </div>
    </div>
  );
}
