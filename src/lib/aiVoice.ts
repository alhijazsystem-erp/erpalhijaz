// Utilitas Mesin Suara AI (Text-to-Speech / TTS Bahasa Indonesia)
// Terintegrasi High-Fidelity Audio Stream (/api/tts), Web Audio Chime, Autoplay Unlocker, dan Web Speech Fallback

let isMutedState = false;
let currentAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let keepAliveTimer: any = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let pendingSpeakAfterInteraction: (() => void) | null = null;
let isAudioUnlocked = false;

// Format angka mata uang Rupiah ke lafal kata Bahasa Indonesia yang natural
export function formatRupiahSpoken(amount: number): string {
  if (!amount || amount === 0) return 'nol rupiah';
  const num = Math.round(amount);
  if (num >= 1000000000) {
    const milyar = Math.floor(num / 1000000000);
    const sisa = Math.round((num % 1000000000) / 1000000);
    return sisa > 0 ? `${milyar} milyar ${sisa} juta rupiah` : `${milyar} milyar rupiah`;
  }
  if (num >= 1000000) {
    const juta = Math.floor(num / 1000000);
    const sisa = Math.round((num % 1000000) / 1000);
    return sisa > 0 ? `${juta} juta ${sisa} ribu rupiah` : `${juta} juta rupiah`;
  }
  if (num >= 1000) {
    const ribu = Math.floor(num / 1000);
    const sisa = num % 1000;
    return sisa > 0 ? `${ribu} ribu ${sisa} rupiah` : `${ribu} ribu rupiah`;
  }
  return `${num} rupiah`;
}

// Buka gembok autoplay audio browser secara eksplisit pada user-gesture
export function unlockAudioContext(): void {
  if (typeof window === 'undefined' || isAudioUnlocked) return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      const dummyCtx = new AudioContextClass();
      if (dummyCtx.state === 'suspended') {
        dummyCtx.resume().catch(() => {});
      }
      setTimeout(() => {
        try { dummyCtx.close(); } catch {}
      }, 500);
    }
    if ('speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    isAudioUnlocked = true;
  } catch {}
}

// Inisialisasi daftar suara saat browser siap & listener buka gembok Autoplay
if (typeof window !== 'undefined') {
  if ('speechSynthesis' in window) {
    const loadVoices = () => {
      try {
        cachedVoices = window.speechSynthesis.getVoices();
      } catch {
        cachedVoices = [];
      }
    };

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  const unlockAudioOnFirstInteraction = () => {
    unlockAudioContext();

    if (pendingSpeakAfterInteraction) {
      const fn = pendingSpeakAfterInteraction;
      pendingSpeakAfterInteraction = null;
      try {
        fn();
      } catch {}
    }

    window.removeEventListener('click', unlockAudioOnFirstInteraction);
    window.removeEventListener('keydown', unlockAudioOnFirstInteraction);
    window.removeEventListener('touchstart', unlockAudioOnFirstInteraction);
  };

  window.addEventListener('click', unlockAudioOnFirstInteraction, { passive: true });
  window.addEventListener('keydown', unlockAudioOnFirstInteraction, { passive: true });
  window.addEventListener('touchstart', unlockAudioOnFirstInteraction, { passive: true });
}

// Nada Chime Futuristik Lembut menggunakan Web Audio API sebelum AI berbicara
export function playAiChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Tone 1: 587.33 Hz (D5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.18);

    // Tone 2: 880.00 Hz (A5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.00, now + 0.1);
    gain2.gain.setValueAtTime(0.08, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.35);

    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 500);
  } catch {
    // Abaikan jika Web Audio diblokir oleh browser
  }
}

// Bersihkan format Markdown, tautan, emoji, dan angka mata uang agar pengucapan terdengar natural
export function cleanTextForSpeech(text: string): string {
  if (!text) return '';
  return text
    .replace(/&bull;|&ldquo;|&rdquo;|&amp;/g, ' ')
    .replace(/[*_#`~>]/g, '') // Hapus markdown formatting
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Ambil teks link
    .replace(/https?:\/\/\S+/g, 'tautan link')
    .replace(/Rp\s?([0-9.,]+)/gi, (match, p1) => {
      const num = parseInt(p1.replace(/\./g, '').replace(/,/g, ''), 10);
      return isNaN(num) ? `${p1} rupiah` : formatRupiahSpoken(num);
    })
    .replace(/%/g, ' persen ')
    .replace(/•/g, ', ')
    .replace(/\b(Pak|pak)\s+(CEO|cio|ci\.i\.o)\b/gi, 'Pak Ci I O')
    .replace(/\b(Pak\s+Bos|pak\s+bos)\b/gi, 'Pak Ci I O')
    .replace(/\b(CEO|cio)\b/gi, 'Ci I O')
    .replace(/\bSPK\b/g, 'S P K')
    .replace(/\bACC\b/g, 'A C C')
    .replace(/\bWIB\b/g, 'W I B')
    .replace(/\bHRD\b/g, 'H R D')
    .replace(/\bKPI\b/g, 'K P I')
    .replace(/\bDP\b/g, 'D P')
    .replace(/\bQC\b/g, 'Q C')
    .replace(/\bWA\b/g, 'WhatsApp')
    .replace(/\b(Pcs|pcs)\b/g, 'potong')
    .replace(/[^\w\s.,?!'-]/g, ' ') // Hapus emoji atau karakter khusus lainnya
    .replace(/\s+/g, ' ')
    .trim();
}

// Cek apakah suara sedang di-mute
export function isAiVoiceMuted(): boolean {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('armey_ai_voice_muted');
    if (stored !== null) {
      isMutedState = stored === 'true';
    }
  }
  return isMutedState;
}

// Toggle mute suara AI
export function toggleAiVoiceMute(): boolean {
  isMutedState = !isMutedState;
  if (typeof window !== 'undefined') {
    localStorage.setItem('armey_ai_voice_muted', String(isMutedState));
    if (isMutedState) {
      stopAiVoice();
    }
  }
  return isMutedState;
}

// Hentikan suara yang sedang berbicara (HTML5 Audio maupun SpeechSynthesis)
export function stopAiVoice(): void {
  if (typeof window === 'undefined') return;

  // Hentikan HTML5 Audio
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio.src = '';
    } catch {}
    currentAudio = null;
  }

  // Hentikan Web Speech API
  if ('speechSynthesis' in window) {
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer);
      keepAliveTimer = null;
    }
    try {
      window.speechSynthesis.cancel();
    } catch {}
    activeUtterance = null;
  }
}

// Cari suara terbaik untuk Web Speech fallback
function getBestVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const idVoice = voices.find(
    (v) => v.lang.toLowerCase().replace('_', '-').startsWith('id') || 
           v.name.toLowerCase().includes('indonesia') ||
           v.name.toLowerCase().includes('id-id')
  );
  if (idVoice) return idVoice;

  const naturalVoice = voices.find((v) => v.name.toLowerCase().includes('natural') || v.name.toLowerCase().includes('google'));
  if (naturalVoice) return naturalVoice;

  const defaultVoice = voices.find((v) => v.default);
  if (defaultVoice) return defaultVoice;

  return voices[0] || null;
}

// Main function: Suarakan teks dengan AI Voice Bahasa Indonesia
export function speakAiVoice(
  rawText: string,
  options?: {
    rate?: number;
    pitch?: number;
    playChime?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err: any) => void;
  }
): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  if (isAiVoiceMuted()) {
    return false;
  }

  const spokenText = cleanTextForSpeech(rawText);
  if (!spokenText) return false;

  // Hentikan audio sebelumnya
  stopAiVoice();

  // Buka context audio jika belum aktif
  unlockAudioContext();

  // Bunyikan chime pembuka futuristik jika diizinkan
  if (options?.playChime !== false) {
    playAiChime();
  }

  // Web Speech Fallback jika terjadi kendala pada audio stream
  const fallbackToSpeechSynthesis = () => {
    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        const utterance = new SpeechSynthesisUtterance(spokenText);
        utterance.lang = 'id-ID';
        utterance.rate = options?.rate ?? 0.98;
        utterance.pitch = options?.pitch ?? 1.05;

        const voice = getBestVoice();
        if (voice) {
          utterance.voice = voice;
          if (!voice.lang.toLowerCase().startsWith('id')) {
            utterance.lang = voice.lang;
          }
        }

        utterance.onstart = () => {
          if (options?.onStart) options.onStart();
        };

        utterance.onend = () => {
          activeUtterance = null;
          if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
          }
          if (options?.onEnd) options.onEnd();
        };

        utterance.onerror = (ev) => {
          activeUtterance = null;
          if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
          }
          if (options?.onError) options.onError(ev);
        };

        activeUtterance = utterance;

        // Anti-pause bug Chrome: ping resume setiap 3 detik selama speech aktif
        if (keepAliveTimer) clearInterval(keepAliveTimer);
        keepAliveTimer = setInterval(() => {
          if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
            window.speechSynthesis.resume();
          } else {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
          }
        }, 3000);

        window.speechSynthesis.speak(utterance);
      } catch (e) {
        if (options?.onError) options.onError(e);
      }
    } else {
      if (options?.onError) options.onError(new Error('Audio playback unavailable'));
    }
  };

  const performAudioStream = () => {
    try {
      const audioUrl = `/api/tts?text=${encodeURIComponent(spokenText)}`;
      const audio = new Audio(audioUrl);
      currentAudio = audio;

      audio.onplay = () => {
        if (options?.onStart) options.onStart();
      };

      audio.onended = () => {
        currentAudio = null;
        if (options?.onEnd) options.onEnd();
      };

      audio.onerror = () => {
        currentAudio = null;
        fallbackToSpeechSynthesis();
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            // Autoplay diblokir browser sebelum klik/interaksi pengguna
            pendingSpeakAfterInteraction = () => {
              audio.play().catch(() => {
                fallbackToSpeechSynthesis();
              });
            };
          } else {
            fallbackToSpeechSynthesis();
          }
        });
      }

      return true;
    } catch {
      fallbackToSpeechSynthesis();
      return true;
    }
  };

  return performAudioStream();
}
