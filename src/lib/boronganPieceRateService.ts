/**
 * BORONGAN PIECE-RATE & WEEKLY SATURDAY PAYROLL SERVICE
 * AL HIJAZ GARMENT
 * 
 * Sistem Manajemen Penggajian Sabtuan & Perhitungan Upah Borongan Pcs
 * untuk Tenaga Penjahit (Sewing) & Operator Meja Potong (Cutting).
 */

export type BoronganWorkType = 'POLA' | 'JAHIT' | 'CUTTING' | 'FINISHING' | 'SABLON_BORDIR';

export interface BoronganWorkRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  workDate: string; // YYYY-MM-DD
  saturdayPeriodDate: string; // YYYY-MM-DD (Tanggal Sabtu penutupan minggu)
  spkNumber: string;
  customerName?: string;
  itemModel: string;
  workType: BoronganWorkType;
  workTypeLabel: string;
  qtyPcs: number;
  ratePerPcs: number;
  totalWage: number; // qtyPcs * ratePerPcs
  sizeBreakdown?: string; // Rincian ukuran (contoh: "M 25, L 10")
  isPartialBatch?: boolean; // Setoran sabtuan bertahap
  batchNumber?: number; // Tahap 1, Tahap 2, dst.
  notes?: string;
  isPaid: boolean;
  paidAt?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface ModelPieceRatePreset {
  id: string;
  modelName: string;
  category: string;
  suggestedSewingRate: number; // Tarif acuan jahit per pcs
  suggestedCuttingRate: number; // Tarif acuan potong per pcs
  description: string;
}

// Acuan Tarif Standar Upah Borongan per Model Pakaian AL HIJAZ GARMENT
// (Tarif ini bersifat acuan awal dan tetap dapat diubah/ditentukan sendiri per SPK)
export const MODEL_PIECE_RATE_PRESETS: ModelPieceRatePreset[] = [
  {
    id: 'KAOS_OBLONG',
    modelName: 'Kaos Oblong / T-Shirt Katun',
    category: 'Konveksi Kaos',
    suggestedSewingRate: 5000,
    suggestedCuttingRate: 2000,
    description: 'Kaos oblong o-neck / v-neck combed 24s/30s jahit rantai pundak',
  },
  {
    id: 'POLO_SHIRT',
    modelName: 'Polo Shirt Wangki (Kerah & Kancing)',
    category: 'Konveksi Kaos',
    suggestedSewingRate: 8500,
    suggestedCuttingRate: 2500,
    description: 'Polo lacoste / pique dengan kerah rajut rib dan placket kancing',
  },
  {
    id: 'KEMEJA_PDH_PDL',
    modelName: 'Kemeja PDH / PDL / Korsa Seragam',
    category: 'Konveksi Seragam',
    suggestedSewingRate: 15000,
    suggestedCuttingRate: 3000,
    description: 'Kemeja drill / ripstop / tropical dengan 2 saku dada, pangkat, ventilasi',
  },
  {
    id: 'JAKET_BOMBER_PARKA',
    modelName: 'Jaket Bomber / Varsity / Parka / Windbreaker',
    category: 'Konveksi Jaket',
    suggestedSewingRate: 25000,
    suggestedCuttingRate: 4000,
    description: 'Jaket lapis furing, resleting utama, saku samping, rib leher/tangan',
  },
  {
    id: 'ROMPI_LAPANGAN',
    modelName: 'Rompi Lapangan / Safety Vest / Tactical',
    category: 'Konveksi Rompi',
    suggestedSewingRate: 14000,
    suggestedCuttingRate: 3000,
    description: 'Rompi banyak saku kargo, scotlight reflektif, furing jala/mesh',
  },
  {
    id: 'CELANA_CHINO_TACTICAL',
    modelName: 'Celana Panjang Chino / Tactical Cargo',
    category: 'Konveksi Celana',
    suggestedSewingRate: 14000,
    suggestedCuttingRate: 3000,
    description: 'Celana panjang saku kargo, resleting YKK, ban pinggang karet/kancing',
  },
  {
    id: 'JAS_ALMAMATER',
    modelName: 'Jas Almamater / Blazer Kampus',
    category: 'Konveksi Jas',
    suggestedSewingRate: 25000,
    suggestedCuttingRate: 4000,
    description: 'Jas almamater lapis furing badan, busa pundak padding, kancing kuningan',
  },
  {
    id: 'JERSEY_PRINTING',
    modelName: 'Jersey Sublim Printing Fullprint',
    category: 'Sublime Printing',
    suggestedSewingRate: 6000,
    suggestedCuttingRate: 2000,
    description: 'Jersey futsal/bola bahan dryfit / milano jahitan obras stik balik',
  },
  {
    id: 'CUSTOM_MODEL',
    modelName: 'Model Pakaian Kustom Lainnya',
    category: 'Kustom Spesial',
    suggestedSewingRate: 10000,
    suggestedCuttingRate: 2500,
    description: 'Tentukan nama model pakaian dan nominal tarif borongan bebas',
  },
];

export interface WeeklyBoronganSummary {
  employeeId: string;
  employeeName: string;
  saturdayDate: string; // YYYY-MM-DD
  saturdayFormatted: string; // Contoh: "Sabtu, 07 November 2026"
  periodRangeLabel: string; // Contoh: "02 Nov - 07 Nov 2026"
  totalPcs: number;
  totalSpkCount: number;
  totalPieceRateWage: number; // Upah borongan hasil pengerjaan SPK/pcs
  weeklyMealAllowance: number; // Jatah uang makan mingguan borongan (Rp 50.000 / minggu)
  totalGrossWage: number; // totalPieceRateWage + weeklyMealAllowance
  totalKasbonDeduction: number;
  remainingKasbonBalance?: number;
  netWage: number;
  isAllPaid: boolean;
  records: BoronganWorkRecord[];
}

const STORAGE_KEY = 'armey_borongan_work_records_v1';
const DELETED_BORONGAN_STORAGE_KEY = 'armey_deleted_borongan_ids_v1';

function readDeletedBoronganIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DELETED_BORONGAN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((id) => String(id).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function getDeletedBoronganIds(): string[] {
  return readDeletedBoronganIds();
}

export function setDeletedBoronganIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set((ids || []).map((id) => String(id).trim()).filter(Boolean)));
    localStorage.setItem(DELETED_BORONGAN_STORAGE_KEY, JSON.stringify(unique));
  } catch {}
}

export function applySyncedBoronganRecords(records: BoronganWorkRecord[], deletedIds: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const existingRaw = localStorage.getItem(STORAGE_KEY) || '[]';
    const nextRaw = JSON.stringify(records);
    setDeletedBoronganIds(deletedIds);
    if (existingRaw !== nextRaw) {
      localStorage.setItem(STORAGE_KEY, nextRaw);
      window.dispatchEvent(new Event('armey-borongan-updated'));
      window.dispatchEvent(new Event('armey_borongan_records_updated'));
      window.dispatchEvent(new Event('storage'));
    }
  } catch (e) {
    console.warn('Gagal menerapkan sinkronisasi borongan:', e);
  }
}

async function postBoronganMutation(payload: Record<string, any>): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await fetch('/api/production-floor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn('[BoronganSync] Gagal push mutasi ke server:', err);
  }
}

/**
 * Mendapatkan tanggal hari Sabtu terdekat (penutupan buku minggu berjalan)
 */
export function getSaturdayOfWeek(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string'
    ? new Date(dateInput.length === 10 ? `${dateInput}T12:00:00` : dateInput)
    : new Date(dateInput);
  if (isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  
  const day = d.getDay(); // 0: Sunday, 1: Mon, ..., 6: Saturday
  // Dalam konveksi AL HIJAZ GARMENT, siklus sabtuan mingguan adalah Senin s/d Sabtu.
  // Hari Minggu (0) adalah hari penutupan/libur dari Sabtu kemarin (-1 hari), bukan awal minggu depan!
  const diffToSaturday = day === 6 ? 0 : day === 0 ? -1 : (6 - day);
  
  const sat = new Date(d);
  sat.setDate(d.getDate() + diffToSaturday);
  return sat.toISOString().slice(0, 10);
}

/**
 * Format tanggal Indonesia ramah display
 */
export function formatSaturdayDisplay(dateStr: string): string {
  try {
    const d = new Date(`${dateStr}T12:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Menghasilkan daftar 10 hari Sabtu terakhir untuk pemilih periode penggajian mingguan
 */
export function getRecentSaturdayOptions(count = 10): {
  dateStr: string;
  label: string;
  rangeLabel: string;
  isCurrentWeek: boolean;
}[] {
  const currentSaturday = getSaturdayOfWeek(new Date());
  const options = [];

  const sat = new Date(`${currentSaturday}T12:00:00`);

  for (let i = 0; i < count; i++) {
    const curSat = new Date(sat);
    curSat.setDate(sat.getDate() - (i * 7));
    const curSatStr = curSat.toISOString().slice(0, 10);

    const mon = new Date(curSat);
    mon.setDate(curSat.getDate() - 5);
    const monStr = mon.toISOString().slice(0, 10);

    const monFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(mon);
    const satFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(curSat);
    const rangeLabel = `${monFmt} - ${satFmt}`;

    const isCurrent = curSatStr === currentSaturday;
    const label = isCurrent 
      ? `Sabtu Ini, ${satFmt} (${rangeLabel})` 
      : i === 1 
      ? `Sabtu Lalu, ${satFmt} (${rangeLabel})`
      : `Sabtu, ${satFmt} (${rangeLabel})`;

    options.push({
      dateStr: curSatStr,
      label,
      rangeLabel,
      isCurrentWeek: isCurrent,
    });
  }

  return options;
}

/**
 * Data awal riwayat pekerjaan borongan (Default Kosong untuk Input Riil)
 */
const INITIAL_BORONGAN_RECORDS: BoronganWorkRecord[] = [];

/**
 * Mengambil seluruh data riwayat pekerjaan borongan
 */
export function getBoronganWorkRecords(): BoronganWorkRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (e) {
    console.warn('Gagal membaca storage borongan:', e);
    return [];
  }
}

/**
 * Menyimpan catatan pekerjaan borongan baru atau memperbarui data
 */
export function saveBoronganWorkRecord(record: Partial<BoronganWorkRecord>): BoronganWorkRecord[] {
  const current = getBoronganWorkRecords();
  const workDate = record.workDate || new Date().toISOString().slice(0, 10);
  const saturdayPeriodDate = record.saturdayPeriodDate || getSaturdayOfWeek(workDate);

  const workType = record.workType || 'JAHIT';
  const defaultLabel = workType === 'POLA' ? 'Pembuatan Pola Master (Per Size)' : workType === 'JAHIT' ? 'Jahit Rakit Pakaian' : workType === 'CUTTING' ? 'Meja Potong Kain' : 'Finishing QC';
  const qtyPcs = Number(record.qtyPcs) || 0;
  const ratePerPcs = Number(record.ratePerPcs) || 0;
  const totalWage = qtyPcs * ratePerPcs;

  let updated: BoronganWorkRecord[];

  const existingIndex = record.id ? current.findIndex((item) => item.id === record.id) : -1;
  const nowTs = Date.now();
  let savedRecord: BoronganWorkRecord;

  if (existingIndex >= 0) {
    // Update existing
    savedRecord = {
      ...current[existingIndex],
      ...record,
      qtyPcs,
      ratePerPcs,
      totalWage,
      workDate,
      saturdayPeriodDate,
      updatedAt: nowTs,
    } as BoronganWorkRecord;
    updated = current.map((item, idx) => (idx === existingIndex ? savedRecord : item));
  } else {
    // Create new (baik record.id baru atau generate ID baru)
    savedRecord = {
      id: record.id || `BRG-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`,
      employeeId: record.employeeId || 'ARM-EMP-892177',
      employeeName: record.employeeName || 'Pak Engkas',
      workDate,
      saturdayPeriodDate,
      spkNumber: record.spkNumber || 'SPK-INTERNAL',
      customerName: record.customerName || 'Konsumen AL HIJAZ',
      itemModel: record.itemModel || 'Kemeja PDH',
      workType,
      workTypeLabel: record.workTypeLabel || defaultLabel,
      qtyPcs,
      ratePerPcs,
      totalWage,
      sizeBreakdown: record.sizeBreakdown,
      isPartialBatch: record.isPartialBatch,
      batchNumber: record.batchNumber,
      notes: record.notes || '',
      isPaid: Boolean(record.isPaid),
      createdAt: record.createdAt || nowTs,
      updatedAt: nowTs,
    };
    updated = [savedRecord, ...current];
  }

  if (typeof window !== 'undefined') {
    try {
      setDeletedBoronganIds(readDeletedBoronganIds().filter((id) => id !== savedRecord.id));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event('armey-borongan-updated'));
      window.dispatchEvent(new Event('armey_borongan_records_updated'));
      window.dispatchEvent(new Event('storage'));
      void postBoronganMutation({ action: 'SAVE_BORONGAN', record: savedRecord });
    } catch (e) {
      console.warn('Gagal menyimpan storage borongan:', e);
    }
  }

  return updated;
}

/**
 * Menghapus catatan setoran borongan
 */
export function deleteBoronganWorkRecord(recordId: string): BoronganWorkRecord[] {
  const current = getBoronganWorkRecords();
  const updated = current.filter((item) => item.id !== recordId);
  if (typeof window !== 'undefined') {
    try {
      const extraIds = recordId.startsWith('bor-floor-') ? [recordId, recordId.replace('bor-floor-', '')] : [recordId];
      const allocId = recordId.startsWith('bor-floor-') ? recordId.replace('bor-floor-', '') : '';

      // 1. Catat ke blacklist borongan terhapus
      setDeletedBoronganIds([...readDeletedBoronganIds(), ...extraIds]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      // 2. Cascade hapus transaksi kas keluar (tx-upah-sabtuan-...) dari buku kas & HPP jika ada
      try {
        const txStorageKey = 'armey_transactions';
        const delTxStorageKey = 'armey_deleted_transaction_ids';
        const rawDelTx = localStorage.getItem(delTxStorageKey);
        const delTxList: string[] = rawDelTx ? JSON.parse(rawDelTx) : [];
        let txChanged = false;

        const rawTx = localStorage.getItem(txStorageKey);
        if (rawTx) {
          const txList = JSON.parse(rawTx);
          if (Array.isArray(txList)) {
            const nextTxList = txList.filter((t: any) => {
              const tId = String(t.id || '');
              const isMatch = tId.includes(recordId) ||
                              (allocId && allocId.length > 5 && tId.includes(allocId)) ||
                              tId === `tx-upah-sabtuan-${recordId}` ||
                              tId === `tx-slip-${recordId}` ||
                              (allocId && tId.startsWith(`tx-upah-sabtuan-${allocId}`)) ||
                              (allocId && tId.startsWith(`tx-prod-auto-${allocId}`));
              if (isMatch) {
                if (!delTxList.includes(tId)) {
                  delTxList.push(tId);
                }
                txChanged = true;
                try {
                  void fetch(`/api/transactions?id=${encodeURIComponent(tId)}`, { method: 'DELETE' });
                } catch {}
                return false;
              }
              return true;
            });

            if (txChanged) {
              localStorage.setItem(txStorageKey, JSON.stringify(nextTxList));
              localStorage.setItem(delTxStorageKey, JSON.stringify(delTxList));
              window.dispatchEvent(new Event('armey_transactions_updated'));
            }
          }
        }
      } catch {}

      window.dispatchEvent(new Event('armey-borongan-updated'));
      window.dispatchEvent(new Event('armey_borongan_records_updated'));
      window.dispatchEvent(new Event('storage'));
      void postBoronganMutation({ action: 'DELETE_BORONGAN', id: recordId });
    } catch {}
  }
  return updated;
}

/**
 * Menandai seluruh pekerjaan borongan dalam suatu periode Sabtu sebagai TELAH DIBAYAR (LUNAS)
 */
export function markWeeklyBoronganAsPaid(employeeName: string, saturdayDate: string): BoronganWorkRecord[] {
  const current = getBoronganWorkRecords();
  const nowTs = Date.now();
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const paidAllocIds = new Set<string>();
  const mutatedRecords: BoronganWorkRecord[] = [];

  const updated = current.map((item) => {
    const isEmpMatch = item.employeeName.toLowerCase().includes(employeeName.toLowerCase()) || 
                       employeeName.toLowerCase().includes(item.employeeName.toLowerCase());
    const isSatMatch = item.saturdayPeriodDate === saturdayDate;
    if (isEmpMatch && isSatMatch) {
      if (item.id.startsWith('bor-floor-')) {
        paidAllocIds.add(item.id.replace('bor-floor-', ''));
      }
      const nextRec: BoronganWorkRecord = {
        ...item,
        isPaid: true,
        paidAt: nowStr,
        updatedAt: nowTs,
      };
      mutatedRecords.push(nextRec);
      return nextRec;
    }
    return item;
  });

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      if (mutatedRecords.length > 0) {
        void postBoronganMutation({ action: 'SAVE_BORONGAN', records: mutatedRecords });
      }
      
      // Sinkronkan juga status bayar ke alokasi ruang produksi
      const rawAlloc = localStorage.getItem('armey_production_job_allocations_v1');
      if (rawAlloc) {
        const parsedAlloc = JSON.parse(rawAlloc);
        if (Array.isArray(parsedAlloc)) {
          const mutatedAllocs: any[] = [];
          const updatedAlloc = parsedAlloc.map((a: any) => {
            const isEmp = (a.assignedWorkerName || '').toLowerCase().includes(employeeName.toLowerCase()) ||
                          employeeName.toLowerCase().includes((a.assignedWorkerName || '').toLowerCase());
            const isTarget = paidAllocIds.has(a.id) || (isEmp && a.saturdayPeriodDate === saturdayDate);
            if (isTarget) {
              const nextAlloc = {
                ...a,
                isPaidOut: true,
                paidOutDate: nowStr.slice(0, 10),
                updatedAt: nowTs,
              };
              mutatedAllocs.push(nextAlloc);
              return nextAlloc;
            }
            return a;
          });
          localStorage.setItem('armey_production_job_allocations_v1', JSON.stringify(updatedAlloc));
          window.dispatchEvent(new Event('armey_production_jobs_updated'));
          if (mutatedAllocs.length > 0) {
            void postBoronganMutation({ action: 'SAVE_ALLOCATIONS', allocations: mutatedAllocs });
          }
        }
      }

      // Selesaikan kasbon yang dipotong pada slip gaji sabtuan ini
      const rawKasbon = localStorage.getItem('armey_kasbon_requests');
      if (rawKasbon) {
        try {
          const parsedKasbon = JSON.parse(rawKasbon);
          if (Array.isArray(parsedKasbon)) {
            let kasbonChanged = false;
            const updatedKasbon = parsedKasbon.map((k: any) => {
              if (['APPROVED', 'VERIFIED'].includes(k.status) && isEmployeeMatchSafe(employeeName, undefined, k.employeeName, k.employeeId)) {
                kasbonChanged = true;
                return {
                  ...k,
                  remainingBalance: 0,
                  status: 'PAID',
                  settledSaturday: saturdayDate,
                  deductedPeriod: saturdayDate,
                  deductedAt: nowStr.slice(0, 10),
                  updatedAt: nowTs,
                };
              }
              return k;
            });
            if (kasbonChanged) {
              localStorage.setItem('armey_kasbon_requests', JSON.stringify(updatedKasbon));
              window.dispatchEvent(new Event('armey_hr_requests_updated'));
              fetch('/api/hr/requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'SYNC_KASBON', kasbonRequests: updatedKasbon }),
              }).catch(() => {});
            }
          }
        } catch {}
      }

      window.dispatchEvent(new Event('armey-borongan-updated'));
      window.dispatchEvent(new Event('armey_borongan_records_updated'));
      window.dispatchEvent(new Event('storage'));
    } catch {}
  }

  return updated;
}

/**
 * Jatah Uang Makan Resmi Pekerja Borongan / Penjahit AL HIJAZ GARMENT
 * Diberikan Rp 50.000 per minggu dan dicairkan setiap hari Sabtu
 */
export const WEEKLY_BORONGAN_MEAL_ALLOWANCE = 50000;

/**
 * Helper pencocokan identitas nama dan ID karyawan yang aman
 * Mencegah tabrakan antara nama mirip seperti "Pak Engkas" dan "Anak Pak Engkas"
 */
export function isEmployeeMatchSafe(
  targetName: string,
  targetId: string | undefined,
  candidateName: string,
  candidateId: string | undefined
): boolean {
  if (targetId && candidateId && targetId.trim().toLowerCase() === candidateId.trim().toLowerCase()) {
    return true;
  }
  const t = (targetName || '').toLowerCase().trim();
  const c = (candidateName || '').toLowerCase().trim();
  if (!t || !c) return false;
  if (t === c) return true;

  // Cek apakah target atau candidate adalah Khalih / Anak Pak Engkas (ARM-EMP-451730)
  const isTargetKhalih = t.includes('khalih') || (t.includes('anak') && t.includes('engkas'));
  const isCandKhalih = c.includes('khalih') || (c.includes('anak') && c.includes('engkas'));

  if (isTargetKhalih || isCandKhalih) {
    // Keduanya harus sama-sama Khalih agar cocok.
    // Jika salah satunya Pak Engkas (ayah), WAJIB return false!
    return isTargetKhalih && isCandKhalih;
  }

  // Jika target atau candidate adalah Pak Engkas (Ayah):
  const isTargetPakEngkas = t.includes('engkas') && !t.includes('anak');
  const isCandPakEngkas = c.includes('engkas') && !c.includes('anak');

  if (isTargetPakEngkas || isCandPakEngkas) {
    return isTargetPakEngkas && isCandPakEngkas;
  }

  // Jika salah satu memiliki kata 'anak' dan yang lain tidak, mereka orang yang berbeda
  if (t.includes('anak') !== c.includes('anak')) return false;

  return t.includes(c) || c.includes(t);
}

/**
 * Menghitung akumulasi upah borongan mingguan untuk penjahit tertentu pada periode hari Sabtu terpilih
 * Dilengkapi AUTO-RECONCILIATION otomatis dari Alokasi Ruang Produksi sehingga data meja jahit & potong
 * 100% selalu tersinkron tanpa celah desinkronisasi.
 */
export function calculateWeeklyBoronganSummary(
  employeeNameOrId: string,
  targetSaturdayDate?: string,
  kasbonRequests: any[] = [],
  employeeId?: string
): WeeklyBoronganSummary {
  const records = getBoronganWorkRecords();
  const saturdayDate = targetSaturdayDate || getSaturdayOfWeek(new Date());
  const cleanTarget = (employeeNameOrId || '').toLowerCase().trim();

  // 1. AUTO-RECONCILIATION DARI RUANG PRODUKSI
  // Mengambil langsung seluruh alokasi meja produksi yang sudah selesai (COMPLETED)
  const recordsMap = new Map<string, BoronganWorkRecord>();
  records.forEach((r) => recordsMap.set(r.id, r));

  let hasNewReconciled = false;

  if (typeof window !== 'undefined') {
    try {
      const deletedBoronganIds = getDeletedBoronganIds();
      const rawAlloc = localStorage.getItem('armey_production_job_allocations_v1');
      if (rawAlloc) {
        const parsedAlloc = JSON.parse(rawAlloc);
        if (Array.isArray(parsedAlloc)) {
          parsedAlloc.forEach((alloc: any) => {
            const isCompleted = alloc.status === 'COMPLETED' || alloc.workStatus === 'COMPLETED';
            if (!isCompleted) return;

            const isWorkerMatch = isEmployeeMatchSafe(cleanTarget, employeeId, alloc.assignedWorkerName, alloc.assignedWorkerId);

            if (!isWorkerMatch) return;

            const borId = `bor-floor-${alloc.id}`;
            if (deletedBoronganIds.includes(borId) || deletedBoronganIds.includes(alloc.id)) return;
            const allocDate = alloc.completedAt || alloc.updatedAt || alloc.targetDeadline;
            const satDate = alloc.saturdayPeriodDate || (allocDate ? getSaturdayOfWeek(allocDate) : saturdayDate);
            const workType = alloc.stage === 'POLA' ? 'POLA'
                           : alloc.stage === 'CUTTING' ? 'CUTTING' 
                           : alloc.stage === 'JAHIT' ? 'JAHIT' 
                           : alloc.stage === 'FINISHING' ? 'FINISHING' 
                           : 'SABLON_BORDIR';

            const batchTag = alloc.isPartialBatch ? ` [Tahap ${alloc.batchNumber || 1}]` : '';
            const sizeTag = alloc.sizeBreakdown ? ` - Size: ${alloc.sizeBreakdown}` : '';
            const unitLabel = alloc.stage === 'POLA' ? 'size pola' : 'pcs';

            const existingRec = recordsMap.get(borId);
            if (!existingRec) {
              const newRec: BoronganWorkRecord = {
                id: borId,
                employeeId: alloc.assignedWorkerId || employeeId || 'ARM-EMP-892177',
                employeeName: alloc.assignedWorkerName || employeeNameOrId,
                workDate: alloc.completedAt || alloc.targetDeadline || new Date().toISOString().slice(0, 10),
                saturdayPeriodDate: satDate,
                spkNumber: alloc.spkNumber || 'SPK-INTERNAL',
                customerName: alloc.customerName || 'Konsumen AL HIJAZ',
                itemModel: alloc.itemModel || 'Pakaian Custom',
                workType: workType,
                workTypeLabel: `${alloc.stageLabel || workType} (${alloc.qtyPcs} ${unitLabel})${sizeTag}${batchTag}`,
                qtyPcs: Number(alloc.qtyPcs) || 0,
                ratePerPcs: Number(alloc.wageRatePerPcs) || 0,
                totalWage: Number(alloc.totalWage) || ((Number(alloc.qtyPcs) || 0) * (Number(alloc.wageRatePerPcs) || 0)),
                sizeBreakdown: alloc.sizeBreakdown,
                isPartialBatch: alloc.isPartialBatch,
                batchNumber: alloc.batchNumber,
                notes: alloc.notes || `Dari Meja Produksi (${alloc.stageLabel || workType})`,
                isPaid: Boolean(alloc.isPaidOut),
                createdAt: alloc.createdAt || Date.now(),
              };
              recordsMap.set(borId, newRec);
              hasNewReconciled = true;
            } else if (existingRec.isPaid !== Boolean(alloc.isPaidOut)) {
              existingRec.isPaid = Boolean(alloc.isPaidOut);
              recordsMap.set(borId, existingRec);
              hasNewReconciled = true;
            }
          });
        }
      }
    } catch (e) {
      console.warn('Gagal rekonsiliasi alokasi ke borongan:', e);
    }
  }

  const allRecords = Array.from(recordsMap.values());
  if (hasNewReconciled && typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(allRecords));
    } catch {}
  }

  // 2. Filter kecocokan karyawan dan periode Sabtu
  const currentWeekSaturday = getSaturdayOfWeek(new Date());

  const employeeRecords = allRecords.filter((r) => {
    const isNameMatch = cleanTarget
      ? isEmployeeMatchSafe(cleanTarget, employeeId, r.employeeName, r.employeeId)
      : true;

    // Pencocokan periode penggajian sabtuan:
    // 1. Jika pekerjaan ini SUDAH DIBAYAR (r.isPaid / alloc.isPaidOut):
    //    HANYA boleh tampil jika periode Sabtu persis cocok dengan saturdayDate saat dokumen tersebut dicairkan.
    // 2. Jika pekerjaan BELUM DIBAYAR (!r.isPaid):
    //    Tampil pada periode Sabtu berjalan jika tanggal sabtunya <= saturdayDate.
    let isSaturdayMatch = false;
    if (r.isPaid) {
      isSaturdayMatch = r.saturdayPeriodDate === saturdayDate;
    } else {
      isSaturdayMatch = r.saturdayPeriodDate === saturdayDate || 
        (!r.saturdayPeriodDate || r.saturdayPeriodDate <= saturdayDate) ||
        saturdayDate === currentWeekSaturday;
    }

    return isNameMatch && isSaturdayMatch;
  });

  const totalPcs = employeeRecords.reduce((sum, r) => sum + (Number(r.qtyPcs) || 0), 0);
  const totalPieceRateWage = employeeRecords.reduce((sum, r) => sum + (Number(r.totalWage) || 0), 0);
  const uniqueSpks = new Set(employeeRecords.map((r) => r.spkNumber).filter(Boolean));

  // Jatah uang makan mingguan resmi pekerja borongan: Rp 50.000 / minggu
  const weeklyMealAllowance = WEEKLY_BORONGAN_MEAL_ALLOWANCE;
  const totalGrossWage = totalPieceRateWage + weeklyMealAllowance;

  // Sinkronisasi kasbon karyawan: ambil dari parameter atau otomatis dari storage
  let effectiveKasbonList: any[] = Array.isArray(kasbonRequests) && kasbonRequests.length > 0 ? kasbonRequests : [];
  if (effectiveKasbonList.length === 0 && typeof window !== 'undefined') {
    try {
      const rawKasbon = localStorage.getItem('armey_kasbon_requests');
      if (rawKasbon) {
        const parsed = JSON.parse(rawKasbon);
        if (Array.isArray(parsed)) effectiveKasbonList = parsed;
      }
    } catch {}
  }

  // Hitung total sisa saldo kasbon aktif untuk karyawan ini
  let totalRemainingKasbon = 0;
  effectiveKasbonList.forEach((k: any) => {
    // Status wajib APPROVED atau VERIFIED (bukan PENDING, REJECTED, atau PAID)
    if (!['APPROVED', 'VERIFIED'].includes(k.status)) return;
    if (k.status === 'PAID' || k.status === 'LUNAS' || k.status === 'DEDUCTED') return;

    const isMatch = isEmployeeMatchSafe(cleanTarget, employeeId, k.employeeName, k.employeeId);
    if (isMatch) {
      // Pastikan kasbon yang sudah lunas/dipotong di periode Sabtu lalu tidak masuk lagi
      const isAlreadySettledInPast = (k.settledSaturday && k.settledSaturday < saturdayDate) ||
                                     (k.deductedPeriod && k.deductedPeriod < saturdayDate);
      if (isAlreadySettledInPast) return;

      const rem = Number(k.remainingBalance !== undefined ? k.remainingBalance : k.amount);
      if (!isNaN(rem) && rem > 0) {
        totalRemainingKasbon += rem;
      }
    }
  });

  // Potongan kasbon mingguan: dipotong maksimal hingga total penghasilan kotor minggu ini
  const kasbonDeduction = totalRemainingKasbon > 0 ? Math.min(totalGrossWage, totalRemainingKasbon) : 0;
  const remainingKasbonBalance = Math.max(0, totalRemainingKasbon - kasbonDeduction);

  const isAllPaid = employeeRecords.length > 0 && employeeRecords.every((r) => r.isPaid);
  const netWage = Math.max(0, totalGrossWage - kasbonDeduction);

  const satDateObj = new Date(`${saturdayDate}T12:00:00`);
  const monDateObj = new Date(satDateObj);
  monDateObj.setDate(satDateObj.getDate() - 5);

  const monFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(monDateObj);
  const satFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(satDateObj);
  const periodRangeLabel = `${monFmt} - ${satFmt}`;

  // Resolusi ID karyawan yang akurat
  let resolvedId = employeeRecords[0]?.employeeId || employeeId || '';
  let resolvedName = employeeRecords[0]?.employeeName || employeeNameOrId;

  return {
    employeeId: resolvedId,
    employeeName: resolvedName,
    saturdayDate,
    saturdayFormatted: formatSaturdayDisplay(saturdayDate),
    periodRangeLabel,
    totalPcs,
    totalSpkCount: uniqueSpks.size,
    totalPieceRateWage,
    weeklyMealAllowance,
    totalGrossWage,
    totalKasbonDeduction: kasbonDeduction,
    remainingKasbonBalance,
    netWage,
    isAllPaid,
    records: employeeRecords,
  };
}
