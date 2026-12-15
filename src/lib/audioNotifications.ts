/**
 * AL HIJAZ ERP - Universal Web Audio Synthesizer & Notification Engine
 * Menghasilkan suara notifikasi berkualitas studio secara mandiri via Web Audio API
 * Tanpa perlu dependensi file mp3 eksternal yang rawan gagal download / CORS di HP
 */

let globalAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!globalAudioCtx || globalAudioCtx.state === 'closed') {
      globalAudioCtx = new AudioCtx();
    }
    if (globalAudioCtx.state === 'suspended') {
      globalAudioCtx.resume().catch(() => {});
    }
    return globalAudioCtx;
  } catch {
    return null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem('armey_notification_sound_enabled');
    return saved !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('armey_notification_sound_enabled', enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('armey_sound_setting_changed', { detail: { enabled } }));
  } catch {}
}

export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    playNotificationSound('chat', 0.6);
  }
  return next;
}

export function triggerMobileVibration(type: 'chat' | 'order' | 'relay'): void {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    if (type === 'order') {
      navigator.vibrate([220, 80, 220, 80, 320]);
    } else if (type === 'relay') {
      navigator.vibrate([180, 90, 240]);
    } else {
      navigator.vibrate([120, 60, 120]);
    }
  } catch {}
}

let lastSoundPlayTime = 0;
let lastSoundType = '';

/**
 * Mainkan Efek Suara Notifikasi Sesuai Kategori Event (Dengan Proteksi Anti-Dobel Audio)
 */
export function playNotificationSound(type: 'chat' | 'order' | 'relay', volume: number = 0.85): void {
  if (typeof window === 'undefined') return;
  if (!isSoundEnabled()) return;

  const nowMs = Date.now();
  // Anti-Duplikasi Audio: Cegah suara dobel / tumpang tindih dalam jeda < 1000ms
  if (nowMs - lastSoundPlayTime < 1000 && lastSoundType === type) {
    return;
  }
  lastSoundPlayTime = nowMs;
  lastSoundType = type;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = Math.max(0.1, Math.min(1.0, volume));

    if (type === 'order') {
      // 💰 ORDER BARU: Kaching Cash Register & Bell Chime
      // 1. Logam koin cepat
      const coinOsc = ctx.createOscillator();
      const coinGain = ctx.createGain();
      coinOsc.type = 'triangle';
      coinOsc.frequency.setValueAtTime(2093, now); // C7
      coinGain.gain.setValueAtTime(vol * 0.45, now);
      coinGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      coinOsc.connect(coinGain);
      coinGain.connect(ctx.destination);
      coinOsc.start(now);
      coinOsc.stop(now + 0.08);

      // 2. Lonceng kasir nada 1 (A6)
      const bell1Osc = ctx.createOscillator();
      const bell1Gain = ctx.createGain();
      bell1Osc.type = 'sine';
      bell1Osc.frequency.setValueAtTime(1760, now + 0.05); // A6
      bell1Gain.gain.setValueAtTime(vol * 0.7, now + 0.05);
      bell1Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      bell1Osc.connect(bell1Gain);
      bell1Gain.connect(ctx.destination);
      bell1Osc.start(now + 0.05);
      bell1Osc.stop(now + 0.6);

      // 3. Harmonik lonceng nada 2 (E7 - Kaching Ding Panjang)
      const bell2Osc = ctx.createOscillator();
      const bell2Gain = ctx.createGain();
      bell2Osc.type = 'sine';
      bell2Osc.frequency.setValueAtTime(2637, now + 0.12); // E7
      bell2Gain.gain.setValueAtTime(vol * 0.85, now + 0.12);
      bell2Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      bell2Osc.connect(bell2Gain);
      bell2Gain.connect(ctx.destination);
      bell2Osc.start(now + 0.12);
      bell2Osc.stop(now + 0.85);

    } else if (type === 'relay') {
      // ⚡ ESTAFET BERGESER: Futuristic Upward Glide & Workshop Chime
      // 1. Glissando naik (gerakan alur)
      const slideOsc = ctx.createOscillator();
      const slideGain = ctx.createGain();
      slideOsc.type = 'triangle';
      slideOsc.frequency.setValueAtTime(520, now);
      slideOsc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12); // Naik 1 oktaf
      slideGain.gain.setValueAtTime(vol * 0.5, now);
      slideGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      slideOsc.connect(slideGain);
      slideGain.connect(ctx.destination);
      slideOsc.start(now);
      slideOsc.stop(now + 0.14);

      // 2. Akord konfirmasi (A5 & E6)
      const chord1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      chord1.type = 'sine';
      chord1.frequency.setValueAtTime(880, now + 0.11);
      gain1.gain.setValueAtTime(vol * 0.65, now + 0.11);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      chord1.connect(gain1);
      gain1.connect(ctx.destination);
      chord1.start(now + 0.11);
      chord1.stop(now + 0.5);

      const chord2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      chord2.type = 'triangle';
      chord2.frequency.setValueAtTime(1318.5, now + 0.15); // E6
      gain2.gain.setValueAtTime(vol * 0.75, now + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      chord2.connect(gain2);
      gain2.connect(ctx.destination);
      chord2.start(now + 0.15);
      chord2.stop(now + 0.7);

    } else {
      // 💬 CHAT MASUK: Double Pop Chime Lembut & Elegan
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now); // E5
      gain1.gain.setValueAtTime(vol * 0.6, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.18);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1046.5, now + 0.08); // C6
      gain2.gain.setValueAtTime(vol * 0.75, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.45);
    }
  } catch (err) {
    console.warn('[AudioNotification] Gagal memutar nada audio:', err);
  }
}

/**
 * Mainkan Nada Sukses Pencatatan Transaksi Keuangan (Pemasukan / Pengeluaran)
 * Menghasilkan nada lonceng kristal finansial (luxury banking chime) via Web Audio API.
 */
export function playFinanceSuccessSound(type: 'INCOME' | 'EXPENSE' = 'INCOME', volume: number = 0.9): void {
  if (typeof window === 'undefined') return;
  if (!isSoundEnabled()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = Math.max(0.1, Math.min(1.0, volume));

    // Getaran haptic smartphone halus jika didukung
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        if (type === 'INCOME') {
          navigator.vibrate([60, 40, 100]);
        } else {
          navigator.vibrate([80]);
        }
      } catch {}
    }

    if (type === 'INCOME') {
      // PEMASUKAN KAS: Luxury Crystal Cash Chime (Arpeggio nada C6 -> E6 -> G6 -> C7 dengan resonansi emas)
      const freqs = [1046.5, 1318.5, 1567.98, 2093.0]; // C6, E6, G6, C7
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 3 ? 'sine' : 'triangle';
        const startTime = now + idx * 0.055;
        const duration = 0.6 + idx * 0.15; // Nada puncak berdengung panjang

        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(vol * (idx === 3 ? 0.9 : 0.65), startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      });

      // Shimmer ekstra pada oktaf tinggi (C8 sparkle)
      const shimmerOsc = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmerOsc.type = 'sine';
      shimmerOsc.frequency.setValueAtTime(4186, now + 0.17); // C8
      shimmerGain.gain.setValueAtTime(vol * 0.25, now + 0.17);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(ctx.destination);
      shimmerOsc.start(now + 0.17);
      shimmerOsc.stop(now + 0.65);

    } else {
      // PENGELUARAN KAS: Modern Confirmed Tech Chime (D5 -> A5 -> D6 dengan decay mantap)
      const tones = [
        { freq: 587.33, delay: 0, duration: 0.28, wave: 'sine' as OscillatorType, amp: 0.55 },
        { freq: 880.0, delay: 0.08, duration: 0.38, wave: 'sine' as OscillatorType, amp: 0.7 },
        { freq: 1174.66, delay: 0.16, duration: 0.7, wave: 'triangle' as OscillatorType, amp: 0.85 },
      ];

      tones.forEach((t) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = t.wave;
        const startTime = now + t.delay;

        osc.frequency.setValueAtTime(t.freq, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(vol * t.amp, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + t.duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + t.duration);
      });
    }
  } catch (err) {
    console.warn('[AudioNotification] Gagal memutar nada transaksi:', err);
  }
}
