const SOUND_PREF_KEY = 'phonepe_sound_enabled_v1';
const VOICE_PREF_KEY = 'phonepe_voice_enabled_v1';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Autoplay blocked until next user gesture
    });
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function isVoiceEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(VOICE_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setVoiceEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(VOICE_PREF_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function unlockAudio(): void {
  getAudioContext();
}

/**
 * Soft tactile UI touch sound inspired by native Android/PhonePe tap feedback
 */
export function playTapSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(680, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.032);

  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

/**
 * Crisp dial-pad tone for UPI PIN entry keys
 */
export function playKeypadSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.038);

  gain.gain.setValueAtTime(0.075, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.048);
}

/**
 * Crisp QR scan detected beep
 */
export function playScanSuccessSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [1174.66, 1567.98]; // D6 -> G6 crisp beep
  notes.forEach((freq, i) => {
    const start = now + i * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  });
}

/**
 * Subtle error buzz for wrong PIN or invalid QR
 */
export function playErrorSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [0, 0.11].forEach((offset) => {
    const start = now + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, start);
    osc.frequency.linearRampToValueAtTime(150, start + 0.08);
    gain.gain.setValueAtTime(0.07, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.1);
  });
}

/**
 * Signature uplifting payment success chime + optional PhonePe-style voice confirmation
 */
export function playPaymentSuccessSound(
  amount?: number,
  recipient?: string,
  isCredit = false
): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();

  if (ctx) {
    const now = ctx.currentTime;
    // Sparkling ascending bell triad (PhonePe / UPI style)
    const chimeNotes = [
      { freq: 523.25, t: 0.0, dur: 0.28, vol: 0.14 }, // C5
      { freq: 659.25, t: 0.075, dur: 0.3, vol: 0.14 }, // E5
      { freq: 783.99, t: 0.15, dur: 0.36, vol: 0.16 }, // G5
      { freq: 1046.5, t: 0.23, dur: 0.65, vol: 0.2 }, // C6
      { freq: 1567.98, t: 0.23, dur: 0.48, vol: 0.055 }, // G6 harmonic shimmer
    ];

    chimeNotes.forEach(({ freq, t, dur, vol }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  // Optional PhonePe Soundbox-style spoken confirmation after chime
  if (
    isVoiceEnabled() &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    amount !== undefined &&
    amount > 0
  ) {
    try {
      window.speechSynthesis.cancel();
      const formattedAmt = Number.isInteger(amount)
        ? amount.toString()
        : amount.toFixed(2);
      const phrase = isCredit
        ? `Received rupees ${formattedAmt} on PhonePe`
        : recipient
        ? `Payment of rupees ${formattedAmt} to ${recipient} successful`
        : `Payment of rupees ${formattedAmt} successful`;

      const utter = new SpeechSynthesisUtterance(phrase);
      utter.lang = 'en-IN';
      utter.rate = 1.02;
      utter.pitch = 1.04;
      utter.volume = 0.95;

      window.setTimeout(() => {
        try {
          window.speechSynthesis.speak(utter);
        } catch {
          // ignore
        }
      }, 420);
    } catch {
      // Speech synthesis not supported
    }
  }
}
