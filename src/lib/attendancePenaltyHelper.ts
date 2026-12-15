/**
 * SKEMA RESMI DENDA KETERLAMBATAN WORKSHOP AL HIJAZ GARMENT
 * Skema Baru: Blok 15 Menit (Standar Disiplin Perusahaan AL HIJAZ GARMENT)
 * 
 * Waktu Hadir   | Keterlambatan Riil | Nominal Denda | Keterangan
 * 08.00 – 08.15 | Dalam masa toleransi | Rp 0 (Aman)   | Masa tenggang bebas sanksi
 * 08.16 – 08.30 | Telat 1–15 menit    | Rp 5.000      | Pengingat kedisiplinan (~7% upah harian)
 * 08.31 – 08.45 | Telat 16–30 menit   | Rp 10.000     | Pemotongan moderat (~14% upah harian)
 * 08.46 – 09.00 | Telat 31–45 menit   | Rp 20.000     | Pemotongan wajar (~28% upah harian)
 * > 09.00       | Telat > 45 menit    | Rp 35.000     | 50% upah harian, tetap berhak atas sisa 50%
 * 
 * REWARD DISIPLIN & PRESENSI SEMPURNA:
 * Karyawan yang tidak pernah terlambat (0 menit denda) dan selalu masuk bekerja (tanpa alpa/izin):
 * Berhak atas Bonus Reward Kedisiplinan: +Rp 100.000 / bulan.
 */

export interface OfficialLatePenaltyResult {
  isLate: boolean;
  lateMinutes: number;
  fineAmount: number;
  statusLabel: string;
  schemeBlock: 'TOLERANSI' | 'BLOK_1' | 'BLOK_2' | 'BLOK_3' | 'BLOK_4';
  description: string;
}

export function calculateOfficialLatePenalty(
  timeStr: string,
  attendanceType: 'IN' | 'OUT' = 'IN'
): OfficialLatePenaltyResult {
  // Absen Pulang (OUT) selalu bebas denda keterlambatan
  if (attendanceType === 'OUT') {
    return {
      isLate: false,
      lateMinutes: 0,
      fineAmount: 0,
      statusLabel: 'Selesai Kerja',
      schemeBlock: 'TOLERANSI',
      description: 'Presensi Pulang (Bebas Denda)',
    };
  }

  // Parse jam dan menit
  const parts = (timeStr || '08:00').split(':').map(Number);
  const hour = isNaN(parts[0]) ? 8 : parts[0];
  const minute = isNaN(parts[1]) ? 0 : parts[1];
  const totalMins = hour * 60 + minute;

  // 1. Toleransi: 08:00 - 08:15 WIB (Maksimal 495 menit) -> Bebas Denda
  if (totalMins <= 495) {
    return {
      isLate: false,
      lateMinutes: 0,
      fineAmount: 0,
      statusLabel: 'Tepat Waktu (Bebas Denda)',
      schemeBlock: 'TOLERANSI',
      description: 'Dalam masa toleransi 08:00–08:15 WIB (Rp 0)',
    };
  }

  // Keterlambatan riil dari jam standar 08:00 WIB (480 menit)
  const lateFromStandard = Math.max(1, totalMins - 480);

  // 2. Blok 1: 08:16 - 08:30 WIB (Telat 1–15 menit setelah toleransi) -> Denda Rp 5.000
  if (totalMins <= 510) {
    return {
      isLate: true,
      lateMinutes: lateFromStandard,
      fineAmount: 5000,
      statusLabel: 'Telat 1–15 Mnt (Denda Rp 5.000)',
      schemeBlock: 'BLOK_1',
      description: 'Blok 1 (08:16–08:30 WIB): Denda Rp 5.000',
    };
  }

  // 3. Blok 2: 08:31 - 08:45 WIB (Telat 16–30 menit setelah toleransi) -> Denda Rp 10.000
  if (totalMins <= 525) {
    return {
      isLate: true,
      lateMinutes: lateFromStandard,
      fineAmount: 10000,
      statusLabel: 'Telat 16–30 Mnt (Denda Rp 10.000)',
      schemeBlock: 'BLOK_2',
      description: 'Blok 2 (08:31–08:45 WIB): Denda Rp 10.000',
    };
  }

  // 4. Blok 3: 08:46 - 09:00 WIB (Telat 31–45 menit setelah toleransi) -> Denda Rp 20.000
  if (totalMins <= 540) {
    return {
      isLate: true,
      lateMinutes: lateFromStandard,
      fineAmount: 20000,
      statusLabel: 'Telat 31–45 Mnt (Denda Rp 20.000)',
      schemeBlock: 'BLOK_3',
      description: 'Blok 3 (08:46–09:00 WIB): Denda Rp 20.000',
    };
  }

  // 5. Blok 4: > 09:00 WIB (Telat > 45 menit -> Potong Rp 35.000 / 50% upah harian)
  return {
    isLate: true,
    lateMinutes: Math.min(240, lateFromStandard),
    fineAmount: 35000,
    statusLabel: 'Telat >45 Mnt (Denda Rp 35.000)',
    schemeBlock: 'BLOK_4',
    description: 'Blok 4 (>09:00 WIB): Potong 50% upah harian (Rp 35.000)',
  };
}

/**
 * Menghitung Reward Disiplin & Presensi Sempurna (+Rp 100.000)
 * Syarat:
 * 1. Memiliki hari kerja hadir > 0 di bulan berjalan.
 * 2. Tidak pernah terlambat (lateMinutes === 0 dan denda === 0).
 * 3. Selalu masuk (tanpa Alpa dan tanpa Izin tidak bertiket).
 */
export function calculateDisciplineReward(
  workDays: number,
  lateMinutes: number,
  lateDeduction: number,
  alphaDays: number = 0,
  izinDays: number = 0
): number {
  if (workDays > 0 && lateMinutes === 0 && lateDeduction === 0 && alphaDays === 0 && izinDays === 0) {
    return 100000;
  }
  return 0;
}

/**
 * Menghitung jumlah hari kerja operasional (Senin - Sabtu, Minggu libur) dalam suatu bulan kalender.
 * Contoh: Oktober 2026 = 27 hari kerja, November 2026 = 25 hari kerja, dsb.
 */
export function getOperationalWorkingDaysInMonth(periodMonth?: string): number {
  let year = new Date().getFullYear();
  let month = new Date().getMonth() + 1; // 1-12

  if (periodMonth) {
    const m = String(periodMonth).trim().match(/^(\d{4})[-/.](\d{1,2})/);
    if (m) {
      year = parseInt(m[1], 10);
      month = parseInt(m[2], 10);
    }
  }

  const totalDays = new Date(year, month, 0).getDate();
  let count = 0;
  for (let day = 1; day <= totalDays; day++) {
    const d = new Date(year, month - 1, day);
    // Senin s/d Sabtu (Minggu = 0 libur)
    if (d.getDay() !== 0) {
      count++;
    }
  }

  return count || 26;
}

/**
 * Menghitung gaji pokok karyawan bulanan dengan penyesuaian prorata kehadiran jika tidak masuk penuh.
 */
export function calculateProratedBaseSalary(
  baseSalary: number,
  workDays: number,
  periodMonth?: string,
  isDaily: boolean = false,
  dailyRate: number = 85000
): {
  computedBaseSalary: number;
  totalWorkingDays: number;
  isProrated: boolean;
  attendanceRatio: number;
} {
  const totalWorkingDays = getOperationalWorkingDaysInMonth(periodMonth);

  if (isDaily) {
    return {
      computedBaseSalary: Math.max(0, workDays * dailyRate),
      totalWorkingDays,
      isProrated: false,
      attendanceRatio: 1,
    };
  }

  if (workDays <= 0) {
    return {
      computedBaseSalary: 0,
      totalWorkingDays,
      isProrated: true,
      attendanceRatio: 0,
    };
  }

  if (workDays >= totalWorkingDays) {
    return {
      computedBaseSalary: baseSalary,
      totalWorkingDays,
      isProrated: false,
      attendanceRatio: 1,
    };
  }

  const attendanceRatio = Math.min(1, Math.max(0, workDays / totalWorkingDays));
  const computedBaseSalary = Math.round(attendanceRatio * baseSalary);

  return {
    computedBaseSalary,
    totalWorkingDays,
    isProrated: true,
    attendanceRatio,
  };
}
