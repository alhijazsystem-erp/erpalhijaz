export type PressCategoryType = 'KAOS' | 'TOTEBAG' | 'SYAL_SLAYER';

export interface PressRateRule {
  category: PressCategoryType;
  label: string;
  ratePerPcs: number;
  unit: string;
  description: string;
}

export const PRESS_RATES: Record<PressCategoryType, PressRateRule> = {
  KAOS: {
    category: 'KAOS',
    label: 'Press Kaos',
    ratePerPcs: 1500,
    unit: 'pcs',
    description: 'Heat press kaos katun, polo, jersey, DTF transfer, polyflex / sublimasi',
  },
  TOTEBAG: {
    category: 'TOTEBAG',
    label: 'Press Totebag',
    ratePerPcs: 650,
    unit: 'pcs',
    description: 'Heat press tas totebag blacu, canvas, spunbond merchandise',
  },
  SYAL_SLAYER: {
    category: 'SYAL_SLAYER',
    label: 'Press Syal / Slayer',
    ratePerPcs: 450,
    unit: 'pcs',
    description: 'Heat press slayer segitiga, syal leher, bandana printing, kain kecil',
  },
};

export interface PressTaskRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  orderId?: string;
  spkNumber?: string;
  customerName?: string;
  category: PressCategoryType;
  categoryLabel: string;
  qty: number;
  ratePerPcs: number;
  totalBonus: number; // qty * ratePerPcs
  photoProofUrl?: string;
  notes?: string;
  isOvertime: boolean;
  overtimeHours?: number;
  overtimeBonus?: number; // e.g. Rp 15.000/jam jika tercatat
  status: 'PENDING_ACC' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: number;
}

export interface PurchasingBonusSummary {
  employeeName: string;
  totalApprovedBonus: number;
  totalPendingBonus: number;
  totalOvertimeBonus: number;
  grandTotalApproved: number; // totalApprovedBonus + totalOvertimeBonus
  totalApprovedPcs: number;
  totalPendingPcs: number;
  kaosPcs: number;
  totebagPcs: number;
  syalPcs: number;
  kaosBonus: number;
  totebagBonus: number;
  syalBonus: number;
  approvedRecordsCount: number;
  pendingRecordsCount: number;
  records: PressTaskRecord[];
}

const STORAGE_KEY = 'armey_press_bonus_records';

/**
 * Data awal riwayat press (kosong agar user bisa menginput data riil lapangan)
 */
const initialMockPressRecords: PressTaskRecord[] = [];

/**
 * Mengambil seluruh riwayat catatan press
 */
export function getPressRecords(): PressTaskRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    // Bersihkan data bawaan/demo terdahulu (id yang diawali 'press-mock-')
    const cleanRecords = parsed.filter(
      (r: any) => r && r.id && !String(r.id).startsWith('press-mock-')
    );
    if (cleanRecords.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanRecords));
    }
    return cleanRecords;
  } catch {
    return [];
  }
}

/**
 * Menghapus seluruh riwayat press (Reset data)
 */
export function clearAllPressRecords(): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event('armey_press_bonus_updated'));
  }
}

/**
 * Menyimpan data riwayat press baru
 */
export function savePressRecord(recordData: {
  employeeId?: string;
  employeeName?: string;
  date?: string;
  time?: string;
  spkNumber?: string;
  customerName?: string;
  category: PressCategoryType;
  qty: number;
  photoProofUrl?: string;
  notes?: string;
  isOvertime?: boolean;
  overtimeHours?: number;
}): PressTaskRecord {
  const records = getPressRecords();
  const rule = PRESS_RATES[recordData.category];
  const qty = Math.max(1, Number(recordData.qty) || 1);
  const totalBonus = qty * rule.ratePerPcs;
  const overtimeBonus = recordData.isOvertime ? (Number(recordData.overtimeHours || 0) * 15000) : 0;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const newRecord: PressTaskRecord = {
    id: `press-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    employeeId: recordData.employeeId || 'ARM-EMP-243354',
    employeeName: recordData.employeeName || 'Faisal Akbar',
    date: recordData.date || todayStr,
    time: recordData.time || timeStr,
    spkNumber: recordData.spkNumber || 'SPK-PRESS-MANUAL',
    customerName: recordData.customerName || 'Konsumen Workshop',
    category: recordData.category,
    categoryLabel: rule.label,
    qty,
    ratePerPcs: rule.ratePerPcs,
    totalBonus,
    photoProofUrl: recordData.photoProofUrl || '',
    notes: recordData.notes || '',
    isOvertime: Boolean(recordData.isOvertime),
    overtimeHours: recordData.overtimeHours || 0,
    overtimeBonus,
    status: 'PENDING_ACC',
    createdAt: Date.now(),
  };

  const updated = [newRecord, ...records];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_press_bonus_updated'));
    window.dispatchEvent(new Event('storage'));
  }
  return newRecord;
}

/**
 * Menyetujui (ACC) hasil press oleh Admin atau Owner
 */
export function approvePressRecord(id: string, approvedBy = 'Admin / Owner'): PressTaskRecord | null {
  const records = getPressRecords();
  let approvedRecord: PressTaskRecord | null = null;
  const now = new Date();
  const timestampStr = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

  const updated = records.map((r) => {
    if (r.id === id) {
      approvedRecord = {
        ...r,
        status: 'APPROVED',
        approvedBy,
        approvedAt: timestampStr,
      };
      return approvedRecord;
    }
    return r;
  });

  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_press_bonus_updated'));
    window.dispatchEvent(new Event('storage'));
  }
  return approvedRecord;
}

/**
 * Menolak pengajuan press jika bukti tidak valid
 */
export function rejectPressRecord(id: string, reason: string): PressTaskRecord | null {
  const records = getPressRecords();
  let rejectedRecord: PressTaskRecord | null = null;

  const updated = records.map((r) => {
    if (r.id === id) {
      rejectedRecord = {
        ...r,
        status: 'REJECTED',
        rejectionReason: reason,
      };
      return rejectedRecord;
    }
    return r;
  });

  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_press_bonus_updated'));
    window.dispatchEvent(new Event('storage'));
  }
  return rejectedRecord;
}

/**
 * Menghapus pengajuan press
 */
export function deletePressRecord(id: string): boolean {
  const records = getPressRecords();
  const updated = records.filter((r) => r.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_press_bonus_updated'));
    window.dispatchEvent(new Event('storage'));
  }
  return true;
}

/**
 * Menghitung akumulasi bonus press & lembur untuk karyawan Purchasing
 */
export function calculatePurchasingBonusSummary(
  employeeName = 'Faisal Akbar',
  periodMonthPrefix?: string
): PurchasingBonusSummary {
  const records = getPressRecords();
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const targetPrefix = periodMonthPrefix === 'THIS_MONTH' ? currentMonthStr : (periodMonthPrefix || currentMonthStr);
  const isAll = !periodMonthPrefix || periodMonthPrefix === 'ALL';

  let totalApprovedBonus = 0;
  let totalPendingBonus = 0;
  let totalOvertimeBonus = 0;
  let totalApprovedPcs = 0;
  let totalPendingPcs = 0;
  let kaosPcs = 0;
  let totebagPcs = 0;
  let syalPcs = 0;
  let kaosBonus = 0;
  let totebagBonus = 0;
  let syalBonus = 0;
  let approvedRecordsCount = 0;
  let pendingRecordsCount = 0;

  const filteredRecords = records.filter((r) => {
    // Filter nama jika ditentukan (atau jika staf purchasing)
    const matchName = !employeeName || r.employeeName.toLowerCase().includes(employeeName.toLowerCase()) || r.employeeId === 'ARM-EMP-243354';
    if (!matchName) return false;

    // Filter periode tanggal
    const isThisPeriod = isAll || !r.date || r.date.startsWith(targetPrefix);
    return isThisPeriod;
  });

  filteredRecords.forEach((r) => {
    if (r.status === 'APPROVED') {
      totalApprovedBonus += r.totalBonus;
      totalApprovedPcs += r.qty;
      approvedRecordsCount += 1;

      if (r.isOvertime && r.overtimeBonus) {
        totalOvertimeBonus += r.overtimeBonus;
      }

      if (r.category === 'KAOS') {
        kaosPcs += r.qty;
        kaosBonus += r.totalBonus;
      } else if (r.category === 'TOTEBAG') {
        totebagPcs += r.qty;
        totebagBonus += r.totalBonus;
      } else if (r.category === 'SYAL_SLAYER') {
        syalPcs += r.qty;
        syalBonus += r.totalBonus;
      }
    } else if (r.status === 'PENDING_ACC') {
      totalPendingBonus += r.totalBonus;
      totalPendingPcs += r.qty;
      pendingRecordsCount += 1;
    }
  });

  return {
    employeeName,
    totalApprovedBonus,
    totalPendingBonus,
    totalOvertimeBonus,
    grandTotalApproved: totalApprovedBonus + totalOvertimeBonus,
    totalApprovedPcs,
    totalPendingPcs,
    kaosPcs,
    totebagPcs,
    syalPcs,
    kaosBonus,
    totebagBonus,
    syalBonus,
    approvedRecordsCount,
    pendingRecordsCount,
    records: filteredRecords,
  };
}
