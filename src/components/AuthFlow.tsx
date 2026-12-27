import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  MessageSquareText,
  ShieldCheck,
  Smartphone,
  UserRound,
} from 'lucide-react';
import { usePhonePe } from '../context/PhonePeContext';
import { APP_IMAGES } from '../data/initialData';
import { playErrorSound, playScanSuccessSound, playTapSound } from '../utils/sound';
import { PhonePeLogo } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

type Step = 'phone' | 'otp' | 'profile';

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function calcAgeFromDob(dobStr: string): number | null {
  if (!dobStr) return null;
  const dob = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

function formatMaskedPhone(phone: string): string {
  if (phone.length !== 10) return phone;
  return `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
}

function createInitialsAvatar(name: string, bg: string): string {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'PP';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" rx="120" fill="${bg}"/><text x="120" y="142" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="88">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function AuthFlow() {
  const { userAccount, completeOnboarding, showToast } = usePhonePe();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState(userAccount.phone || '');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // OTP state
  const [sentOtp, setSentOtp] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpShake, setOtpShake] = useState(false);
  const [smsBannerVisible, setSmsBannerVisible] = useState(false);
  const [resendTimer, setResendTimer] = useState(30);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Profile setup state
  const [name, setName] = useState(userAccount.name || '');
  const [avatarUrl, setAvatarUrl] = useState(userAccount.avatarUrl || APP_IMAGES.userAvatar);
  const [avatarUploaded, setAvatarUploaded] = useState(Boolean(userAccount.name));
  const [ageMode, setAgeMode] = useState<'dob' | 'age'>('dob');
  const [dob, setDob] = useState(userAccount.dob || '');
  const [ageStr, setAgeStr] = useState(userAccount.age ? String(userAccount.age) : '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Resend timer countdown
  useEffect(() => {
    if (step !== 'otp' || resendTimer <= 0) return;
    const t = window.setInterval(() => {
      setResendTimer((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [step, resendTimer]);

  const dispatchOtp = (targetPhone: string) => {
    const code = generateOtp();
    setSentOtp(code);
    setOtpDigits(['', '', '', '', '', '']);
    setOtpError(null);
    setResendTimer(30);
    setSmsBannerVisible(false);

    // Deliver realistic simulated SMS notification shortly after
    window.setTimeout(() => {
      setSmsBannerVisible(true);
      playScanSuccessSound();
      showToast(`SMS OTP received for ${formatMaskedPhone(targetPhone)}`);
    }, 550);
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      playErrorSound();
      setPhoneError('Enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }
    setPhone(cleaned);
    setPhoneError(null);
    setStep('otp');
    dispatchOtp(cleaned);
    window.setTimeout(() => otpRefs.current[0]?.focus(), 120);
  };

  const verifyOtpString = (candidate: string) => {
    if (candidate.length !== 6) {
      setOtpError('Please enter all 6 digits of your OTP.');
      return;
    }
    if (candidate !== sentOtp) {
      playErrorSound();
      setOtpError(`Incorrect OTP. Check the SMS banner (${sentOtp}).`);
      setOtpShake(true);
      window.setTimeout(() => setOtpShake(false), 380);
      setOtpDigits(['', '', '', '', '', '']);
      window.setTimeout(() => otpRefs.current[0]?.focus(), 40);
      return;
    }

    playScanSuccessSound();
    setOtpError(null);
    setSmsBannerVisible(false);
    setStep('profile');
  };

  const handleOtpChange = (index: number, value: string) => {
    const onlyDigit = value.replace(/\D/g, '');
    if (!onlyDigit) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    // Handle pasting full 6-digit OTP
    if (onlyDigit.length > 1) {
      const chars = onlyDigit.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      setOtpError(null);
      const focusIdx = Math.min(5, chars.length);
      otpRefs.current[focusIdx]?.focus();
      if (chars.length === 6) {
        verifyOtpString(next.join(''));
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = onlyDigit;
    setOtpDigits(next);
    setOtpError(null);
    playTapSound();

    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
    const combined = next.join('');
    if (combined.length === 6) {
      window.setTimeout(() => verifyOtpString(combined), 120);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleAutoFillOtp = () => {
    if (!sentOtp) return;
    const digits = sentOtp.split('');
    setOtpDigits(digits);
    setOtpError(null);
    window.setTimeout(() => verifyOtpString(sentOtp), 200);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileError('Please choose a valid image file (JPG, PNG, or WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      // Resize softly to keep localStorage fast and light
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.86));
        setAvatarUploaded(true);
        setProfileError(null);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const computedAge = ageMode === 'dob' ? calcAgeFromDob(dob) : Number(ageStr) || null;

  const handleCompleteProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      playErrorSound();
      setProfileError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (computedAge === null || !Number.isFinite(computedAge) || computedAge <= 0) {
      playErrorSound();
      setProfileError(
        ageMode === 'dob'
          ? 'Please select your Date of Birth to verify you are 18+.'
          : 'Please enter your current age to verify you are 18+.'
      );
      return;
    }

    if (computedAge < 18) {
      playErrorSound();
      setProfileError(
        `You are ${computedAge} years old. You must be at least 18+ years old to use PhonePe UPI.`
      );
      return;
    }

    if (computedAge > 120) {
      playErrorSound();
      setProfileError('Please enter a valid age.');
      return;
    }

    playScanSuccessSound();
    completeOnboarding({
      phone,
      name: trimmedName,
      avatarUrl: avatarUploaded ? avatarUrl : createInitialsAvatar(trimmedName, '#5f259f'),
      age: Math.floor(computedAge),
      dob: ageMode === 'dob' ? dob : undefined,
    });
  };

  const avatarPresets = [
    { id: 'photo', label: 'Portrait', url: APP_IMAGES.userAvatar },
    { id: 'purple', label: 'Purple', url: createInitialsAvatar(name || 'PP', '#5f259f') },
    { id: 'teal', label: 'Teal', url: createInitialsAvatar(name || 'PP', '#0b8a8f') },
    { id: 'amber', label: 'Amber', url: createInitialsAvatar(name || 'PP', '#b45309') },
  ];

  // Max allowed DOB for 18+ today
  const today = new Date();
  const maxDobDate = `${today.getFullYear() - 18}-${String(today.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(today.getDate()).padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-[#f3f1f6] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Simulated Incoming SMS OTP Notification Banner */}
      {step === 'otp' && smsBannerVisible && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-2rem)] max-w-sm bg-[#1c1626] text-white rounded-2xl shadow-2xl border border-white/10 p-3.5 animate-slide-up">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#5f259f] flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquareText className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-purple-200 font-semibold">
                  Messages · Just now
                </p>
                <p className="text-xs text-white/95 mt-0.5 leading-snug">
                  Your PhonePe login OTP is{' '}
                  <span className="font-mono font-bold text-amber-300 tracking-wider">
                    {sentOtp}
                  </span>
                  . Do not share it with anyone.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAutoFillOtp}
              className="px-2.5 py-1.5 rounded-lg bg-[#5f259f] hover:bg-[#7332bd] text-[11px] font-bold text-white shrink-0 transition-colors"
            >
              Auto-fill
            </button>
          </div>
        </div>
      )}

      {/* Subtle royal purple top band on desktop/mobile */}
      <div className="fixed top-0 left-0 right-0 h-56 bg-[#5f259f] -z-0" />

      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/70 overflow-hidden animate-slide-up">
        {/* Card Brand Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step !== 'phone' && (
              <button
                type="button"
                onClick={() => {
                  setStep(step === 'profile' ? 'otp' : 'phone');
                  setOtpError(null);
                  setProfileError(null);
                }}
                aria-label="Go back"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 -ml-2"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
            )}
            <PhonePeLogo size={36} />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#5f259f] leading-none">
                PhonePe
              </h1>
              <p className="text-[11px] text-slate-500 mt-0.5">UPI Payments & Banking</p>
            </div>
          </div>

          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
            Step {step === 'phone' ? '1' : step === 'otp' ? '2' : '3'} of 3
          </span>
        </div>

        {/* STEP 1: MOBILE NUMBER */}
        {step === 'phone' && (
          <form onSubmit={handleSendOtp} className="p-6 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#1c1626] tracking-tight">
                Enter your mobile number
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                We will send a 6-digit OTP to verify your number and securely link your UPI account.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-center h-13 rounded-2xl border-2 border-slate-200 focus-within:border-[#5f259f] bg-[#faf8fc] px-3.5 gap-2.5 transition-colors">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1c1626] border-r border-slate-300 pr-2.5 shrink-0">
                  <Smartphone className="w-4 h-4 text-[#5f259f]" />
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoFocus
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    setPhoneError(null);
                  }}
                  placeholder="98204 53671"
                  className="w-full bg-transparent text-base font-bold tracking-wider text-[#1c1626] tabular-nums focus:outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400"
                />
              </div>
              {phoneError && (
                <p className="text-xs font-medium text-red-600 mt-2">{phoneError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              Proceed & Send OTP
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Simulated OTP login · 18+ age verification required</span>
            </div>
          </form>
        )}

        {/* STEP 2: OTP VERIFICATION */}
        {step === 'otp' && (
          <div className="p-6 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#1c1626] tracking-tight">
                Verify OTP
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Enter the 6-digit code sent to{' '}
                <strong className="text-[#1c1626] tabular-nums">
                  {formatMaskedPhone(phone)}
                </strong>
              </p>
            </div>

            <div
              className={`grid grid-cols-6 gap-2 ${otpShake ? 'animate-shake' : ''}`}
            >
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  aria-label={`OTP digit ${idx + 1}`}
                  className={`h-13 w-full text-center text-xl font-bold rounded-xl border-2 tabular-nums transition-colors focus:outline-none ${
                    digit
                      ? 'border-[#5f259f] bg-[#efe8f8]/40 text-[#1c1626]'
                      : 'border-slate-200 bg-[#faf8fc] text-[#1c1626] focus:border-[#5f259f]'
                  }`}
                />
              ))}
            </div>

            {otpError && (
              <p className="text-xs font-medium text-red-600">{otpError}</p>
            )}

            <button
              type="button"
              onClick={() => verifyOtpString(otpDigits.join(''))}
              className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              Verify & Continue
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setSmsBannerVisible(false);
                }}
                className="font-semibold text-slate-600 hover:text-[#5f259f]"
              >
                Change number
              </button>

              {resendTimer > 0 ? (
                <span className="text-slate-500 tabular-nums">
                  Resend OTP in {resendTimer}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => dispatchOtp(phone)}
                  className="font-bold text-[#5f259f] hover:underline"
                >
                  Resend OTP
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PROFILE SETUP (Name, Profile Picture, Age 18+) */}
        {step === 'profile' && (
          <form onSubmit={handleCompleteProfile} className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              Mobile {formatMaskedPhone(phone)} verified
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#1c1626] tracking-tight">
                Set up your profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Add your name, profile photo, and verify you are 18 years or older.
              </p>
            </div>

            {/* Profile Picture Upload + Presets */}
            <div className="flex items-center gap-4 py-1">
              <div className="relative shrink-0">
                <img
                  src={avatarUploaded ? avatarUrl : createInitialsAvatar(name || 'PP', '#5f259f')}
                  alt="Profile preview"
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-[#5f259f]/25 shadow-sm bg-[#efe8f8]"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload profile photo"
                  className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#5f259f] hover:bg-[#4e1d85] text-white flex items-center justify-center shadow-md border-2 border-white"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-bold text-[#5f259f] hover:underline block"
                >
                  Upload profile picture
                </button>
                <div className="flex items-center gap-1.5">
                  {avatarPresets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setAvatarUrl(p.url);
                        setAvatarUploaded(true);
                      }}
                      title={`Use ${p.label} avatar`}
                      className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 hover:border-[#5f259f] transition-colors shrink-0"
                    >
                      <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Full Name */}
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Full Name *</span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 rounded-xl border border-slate-200 focus-within:border-[#5f259f] bg-[#faf8fc] px-3">
                <UserRound className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setProfileError(null);
                  }}
                  placeholder="Enter your full name"
                  className="w-full bg-transparent text-sm font-semibold text-[#1c1626] focus:outline-none placeholder:font-normal"
                />
              </div>
            </label>

            {/* Age (18+ required) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  Age Verification (18+ required) *
                </span>
                <div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setAgeMode('dob');
                      setProfileError(null);
                    }}
                    className={`px-2 py-0.5 rounded-md font-semibold ${
                      ageMode === 'dob' ? 'bg-white text-[#5f259f] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    DOB
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAgeMode('age');
                      setProfileError(null);
                    }}
                    className={`px-2 py-0.5 rounded-md font-semibold ${
                      ageMode === 'age' ? 'bg-white text-[#5f259f] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Age
                  </button>
                </div>
              </div>

              {ageMode === 'dob' ? (
                <div className="flex items-center gap-2.5 h-11 rounded-xl border border-slate-200 focus-within:border-[#5f259f] bg-[#faf8fc] px-3">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="date"
                    max={maxDobDate}
                    value={dob}
                    onChange={(e) => {
                      setDob(e.target.value);
                      setProfileError(null);
                    }}
                    className="w-full bg-transparent text-sm font-medium text-[#1c1626] focus:outline-none tabular-nums"
                  />
                </div>
              ) : (
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={ageStr}
                  onChange={(e) => {
                    setAgeStr(e.target.value);
                    setProfileError(null);
                  }}
                  placeholder="Enter your age (must be 18 or older)"
                  className="w-full h-11 rounded-xl border border-slate-200 focus:border-[#5f259f] bg-[#faf8fc] px-3.5 text-sm font-semibold text-[#1c1626] tabular-nums focus:outline-none"
                />
              )}

              {computedAge !== null && computedAge > 0 && (
                <p
                  className={`text-[11px] font-semibold ${
                    computedAge >= 18 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {computedAge >= 18
                    ? `Eligible · ${Math.floor(computedAge)} years old`
                    : `${Math.floor(computedAge)} years old — Must be 18+ to create a UPI account`}
                </p>
              )}
            </div>

            {profileError && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200/70 rounded-xl px-3 py-2">
                {profileError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#5f259f] hover:bg-[#4e1d85] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              Start Using PhonePe
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>

      <div className="relative z-10 mt-4">
        <PWAInstallButton variant="compact" />
      </div>
    </div>
  );
}
