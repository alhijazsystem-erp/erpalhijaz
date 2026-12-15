/**
 * Sound & Voice Announcement Helper untuk Presensi Vermuk AL HIJAZ ERP
 * Menggunakan Web Speech API (SpeechSynthesis) dan Web Audio API Synthesizer
 */

import { calculateOfficialLatePenalty } from './attendancePenaltyHelper';

export interface AttendanceEvaluation {
  isLate: boolean;
  lateMinutes: number;
  latePenalty: number;
  category: 'EARLY' | 'ON_TIME' | 'LATE';
  voiceText: string;
  statusBadge: string;
}

/**
 * Menghitung status presensi dan denda sesuai aturan SOP Resmi AL HIJAZ GARMENT:
 * Skema Baru: Blok 15 Menit (5rb, 10rb, 20rb, 35rb)
 * - 08.00 – 08.15: Toleransi Bebas Denda (Rp 0)
 * - 08.16 – 08.30: Telat 1–15 menit -> Rp 5.000
 * - 08.31 – 08.45: Telat 16–30 menit -> Rp 10.000
 * - 08.46 – 09.00: Telat 31–45 menit -> Rp 20.000
 * - > 09.00: Telat > 45 menit -> Denda Rp 35.000 (50% upah harian)
 */
export function evaluateAttendance(timeStr: string, type: 'IN' | 'OUT'): AttendanceEvaluation {
  if (type === 'OUT') {
    return {
      isLate: false,
      lateMinutes: 0,
      latePenalty: 0,
      category: 'ON_TIME',
      voiceText: 'TERIMA KASIH ATAS KERJA KERASNYA HARI INI! HATI-HATI DI JALAN, SAMPAI JUMPA BESOK!',
      statusBadge: 'SELESAI KERJA',
    };
  }

  const penalty = calculateOfficialLatePenalty(timeStr, 'IN');

  if (penalty.isLate) {
    let voiceText = 'HAYO KAMU TERLAMBAT! JANGAN SERING TERLAMBAT NANTI BOS MARAH!';
    if (penalty.schemeBlock === 'BLOK_1') {
      voiceText = 'PERHATIAN! KAMU TERLAMBAT SATU SAMPAI LIMA BELAS MENIT, TERKENA DENDA LIMA RIBU RUPIAH!';
    } else if (penalty.schemeBlock === 'BLOK_2') {
      voiceText = 'PERHATIAN! KAMU TERLAMBAT ENAM BELAS SAMPAI TIGA PULUH MENIT, TERKENA DENDA SEPULUH RIBU RUPIAH!';
    } else if (penalty.schemeBlock === 'BLOK_3') {
      voiceText = 'PERINGATAN! KAMU TERLAMBAT TIGA PULUH SATU SAMPAI EMPAT PULUH LIMA MENIT, TERKENA DENDA DUA PULUH RIBU RUPIAH!';
    } else if (penalty.schemeBlock === 'BLOK_4') {
      voiceText = 'PERINGATAN! KAMU TERLAMBAT LEBIH DARI EMPAT PULUH LIMA MENIT LEWAT JAM SEMBILAN, TERKENA DENDA TIGA PULUH LIMA RIBU RUPIAH!';
    }

    return {
      isLate: true,
      lateMinutes: penalty.lateMinutes,
      latePenalty: penalty.fineAmount,
      category: 'LATE',
      voiceText,
      statusBadge: penalty.statusLabel,
    };
  }

  // Cek jika masuk lebih awal sebelum 07:45 WIB
  let hours = 8;
  let minutes = 0;
  if (timeStr && timeStr.includes(':')) {
    const parts = timeStr.split(':');
    hours = parseInt(parts[0], 10) || 8;
    minutes = parseInt(parts[1], 10) || 0;
  }
  const totalMinutes = hours * 60 + minutes;

  if (totalMinutes < 465) {
    return {
      isLate: false,
      lateMinutes: 0,
      latePenalty: 0,
      category: 'EARLY',
      voiceText: 'WIH KAMU RAJIN SEKALI PAGI PAGI SUDAH MASUK, MEMANG TEAM TER THEBEST, GASSKEUN!',
      statusBadge: 'LEBIH AWAL (SANGAT RAJIN)',
    };
  }

  return {
    isLate: false,
    lateMinutes: 0,
    latePenalty: 0,
    category: 'ON_TIME',
    voiceText: 'HOREE KAMU MASUK TEPAT WAKTU, TERIMAKASIH',
    statusBadge: 'TEPAT WAKTU (BEBAS DENDA)',
  };
}

/**
 * Memainkan efek suara Web Audio (Chime ceria atau Warning buzzer)
 */
export function playSynthesizedChime(category: 'EARLY' | 'ON_TIME' | 'LATE'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;

    if (category === 'LATE') {
      // Warning double buzzer tone
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.setValueAtTime(180, now + 0.15);
      gain1.gain.setValueAtTime(0.3, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.4);
    } else {
      // Cheerful fanfare chime (C5 -> E5 -> G5 -> C6)
      const notes = category === 'EARLY' ? [523.25, 659.25, 783.99, 1046.50] : [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.25, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.35);
      });
    }

    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 1500);
  } catch (e) {
    console.warn('AudioContext error:', e);
  }
}

/**
 * Mengeluarkan suara bicara manusia (Text-to-Speech) dalam Bahasa Indonesia
 */
export function speakAttendanceVoice(text: string, category: 'EARLY' | 'ON_TIME' | 'LATE'): void {
  if (typeof window === 'undefined') return;

  // Bunyikan chime / alert tone dulu
  playSynthesizedChime(category);

  // Jalankan speech synthesis setelah nada pembuka
  setTimeout(() => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel(); // Hentikan ucapan sebelumnya jika ada

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';

      // Setting intonasi agar ekspresif sesuai permintaan
      if (category === 'LATE') {
        utterance.rate = 1.05;
        utterance.pitch = 1.15; // Suara agak tinggi tegas
        utterance.volume = 1.0;
      } else if (category === 'EARLY') {
        utterance.rate = 1.05;
        utterance.pitch = 1.2; // Ceria & semangat
        utterance.volume = 1.0;
      } else {
        utterance.rate = 1.0;
        utterance.pitch = 1.1; // Ramah
        utterance.volume = 1.0;
      }

      // Cari suara bahasa Indonesia jika tersedia di OS/browser
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.includes('id') || v.lang.includes('ID'));
      if (idVoice) {
        utterance.voice = idVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('SpeechSynthesis error:', err);
    }
  }, 350);
}
