/**
 * RUANG PRODUKSI (FLOOR COMMAND & WORK ALLOCATION SERVICE)
 * AL HIJAZ GARMENT
 * 
 * Modul Manajemen Meja Produksi (Workstation Columns / Cellular Manufacturing),
 * Antrean SPK per Meja (Sedang Dikerjakan vs Antrean Jahit),
 * Estimasi Beban Kerja & Durasi Waktu,
 * Fitur Oper SPK / Pecah Kuantiti ke Meja Lain (Penyelamat Deadline),
 * dan Pencairan Upah Sabtuan Otomatis ke Menu Keuangan (Cash Flow) & Audit HPP per SPK.
 */

import { 
  saveBoronganWorkRecord, 
  deleteBoronganWorkRecord, 
  getSaturdayOfWeek, 
  BoronganWorkRecord,
  getBoronganWorkRecords,
  getDeletedBoronganIds,
  setDeletedBoronganIds,
  applySyncedBoronganRecords,
  isEmployeeMatchSafe,
} from '@/lib/boronganPieceRateService';
import { createFinancialTransaction } from '@/actions/finance';
import { 
  getOfficialEmployees, 
  ArmeyOfficialEmployee,
  syncOfficialEmployeesFromServer,
  hasCompletedEmployeeServerSync,
} from '@/lib/officialEmployeesData';

export type ProductionFloorStage = 'POLA' | 'CUTTING' | 'SABLON' | 'BORDIR' | 'JAHIT' | 'FINISHING';

export interface ProductionWorkstation {
  id: string; // Misal: 'ws-engkas-sew', 'ws-engkas-cut'
  name: string; // Misal: 'Meja Jahit 1 (Pak Engkas)'
  operatorName: string; // Misal: 'Pak Engkas' (Wajib terdaftar di Data Karyawan)
  operatorEmployeeId?: string; // ID resmi karyawan, misal: 'ARM-EMP-892177'
  operatorPhone?: string;
  specialty: string; // Misal: 'Penjahit Utama & Meja Potong'
  stageCategory: ProductionFloorStage | 'ALL';
  dailyCapacityPcs: number; // Kapasitas output normal harian (default: 25 pcs/hari untuk jahit)
  colorTheme: 'indigo' | 'emerald' | 'blue' | 'purple' | 'amber' | 'cyan' | 'rose';
  isCustom?: boolean;
  updatedAt?: number;
}

export interface ProductionJobAllocation {
  id: string;
  orderId?: string;
  spkNumber: string;
  customerName: string;
  customerPhone?: string;
  itemModel: string;
  stage: ProductionFloorStage;
  stageLabel: string;
  assignedWorkerName: string; // Nama tenaga kerja, misal: "Pak Engkas", "Kang Asep"
  assignedWorkerId?: string;
  workstationId?: string; // ID Meja Produksi tempat SPK ini berada
  queueOrder: number; // 1 = Sedang Dikerjakan (Aktif di Mesin), 2+ = Dalam Antrean
  workStatus: 'ACTIVE_ON_MACHINE' | 'QUEUED' | 'COMPLETED'; // Status fisik pengerjaan di meja
  qtyPcs: number; // Kuantiti yang dikerjakan oleh orang ini
  totalOrderQty: number; // Total kuantiti SPK
  sizeBreakdown?: string; // Rincian ukuran yang dikerjakan (contoh: "M 25, L 10")
  mockupUrl?: string; // URL foto/mockup gambar desain pakaian
  targetDeadline: string; // YYYY-MM-DD ("Sampai hari apa")
  wageRatePerPcs: number; // Ongkos per pcs yang diinput sendiri bebas oleh owner/manajemen
  totalWage: number; // qtyPcs * wageRatePerPcs
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'; // Status kompatibilitas
  notes?: string;
  createdAt: number;
  completedAt?: string;
  saturdayPeriodDate: string; // Periode sabtuan untuk sinkronisasi payroll
  syncToPayroll: boolean; // Flag sinkronisasi ke payroll sabtuan
  isPaidOut?: boolean; // Flag apakah upah sabtuan sudah dicairkan ke Buku Kas & HPP
  paidOutDate?: string; // Tanggal pencairan kas
  disbursementTxId?: string; // ID transaksi di Buku Kas / Cash Flow
  // Metadata setoran sabtuan bertahap (pencairan parsial)
  isPartialBatch?: boolean; // Flag penanda setoran bertahap
  batchNumber?: number; // Nomor urut batch setoran (1, 2, dst)
  parentJobId?: string; // ID induk jika merupakan pecahan bertahap
  originalTotalQty?: number; // Total kuantiti SPK induk sebelum dicicil/disetor sebagian
  updatedAt?: number;
}

export interface ProductionStageMeta {
  id: ProductionFloorStage;
  label: string;
  shortLabel: string;
  badgeClass: string;
  defaultRate: number;
  defaultWorker: string;
  description: string;
}

export const PRODUCTION_STAGES_CONFIG: Record<ProductionFloorStage, ProductionStageMeta> = {
  POLA: {
    id: 'POLA',
    label: 'Bikin Pola (Pattern Making)',
    shortLabel: 'Bikin Pola',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    defaultRate: 25000,
    defaultWorker: 'Pak Engkas',
    description: 'Pembuatan pola master & grading ukuran baju (dihitung per size pola)',
  },
  CUTTING: {
    id: 'CUTTING',
    label: 'Meja Potong (Cutting)',
    shortLabel: 'Cutting',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    defaultRate: 2500,
    defaultWorker: 'Pak Engkas',
    description: 'Pemotongan bahan kain rollan sesuai pola ukuran SPK',
  },
  SABLON: {
    id: 'SABLON',
    label: 'Sablon (DTF / Plastisol)',
    shortLabel: 'Sablon',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultRate: 4000,
    defaultWorker: 'Pak Engkas',
    description: 'Aplikasi sablon DTF / cetak plastisol pada potongan pola kain',
  },
  BORDIR: {
    id: 'BORDIR',
    label: 'Bordir Komputer / Manual',
    shortLabel: 'Bordir',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    defaultRate: 4500,
    defaultWorker: 'Pak Engkas',
    description: 'Bordir logo dada, punggung, atau lengan dengan mesin komputer',
  },
  JAHIT: {
    id: 'JAHIT',
    label: 'Operator Jahit (Sewing)',
    shortLabel: 'Jahit',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    defaultRate: 15000,
    defaultWorker: 'Pak Engkas',
    description: 'Perakitan pola potong menjadi pakaian jadi utuh',
  },
  FINISHING: {
    id: 'FINISHING',
    label: 'Finishing, QC & Packing',
    shortLabel: 'Finishing',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    defaultRate: 2000,
    defaultWorker: 'Pak Engkas',
    description: 'Buang sisa benang, pasang kancing/resleting, gosok uap, QC & packing OPP',
  },
};

const ALLOCATIONS_STORAGE_KEY = 'armey_production_job_allocations_v1';
const WORKSTATIONS_STORAGE_KEY = 'armey_production_workstations_v1';
const DELETED_WORKSTATIONS_KEY = 'armey_deleted_workstation_ids_v1';
const DELETED_ALLOCATIONS_KEY = 'armey_deleted_allocation_ids_v1';
const CLEANED_V4_KEY = 'armey_production_cleaned_v4';

const BLOCKED_DUMMY_KEYWORDS = ['mitra', 'tim sablon', 'tim finishing', 'jefri', 'asep'];

let lastLocalProductionMutationAt = 0;
let productionFloorSyncInFlight: Promise<boolean> | null = null;

/**
 * Validasi terpadu apakah karyawan berhak mengoperasikan Meja Produksi / Skema Borongan
 */
export function isBoronganEmployeeWorker(emp: ArmeyOfficialEmployee): boolean {
  if (!emp) return false;
  if (emp.salaryType === 'BORONGAN') return true;
  if (emp.salaryType === 'BULANAN' || emp.salaryType === 'HARIAN' || emp.isDaily) return false;
  const div = (emp.division || '').toLowerCase();
  const pos = (emp.position || '').toLowerCase();
  const boronganKeywords = [
    'borongan',
    'jahit',
    'sewing',
    'cutting',
    'potong',
    'pola',
    'bikin pola',
    'pembuat pola',
    'sablon',
    'bordir',
    'finishing',
    'lobang',
    'steam',
    'packing',
    'buang_benang',
    'buang benang',
  ];
  return boronganKeywords.some((k) => div.includes(k) || pos.includes(k));
}

function isBlockedDummyName(name?: string): boolean {
  if (!name) return true;
  const clean = name.toLowerCase().trim();
  return BLOCKED_DUMMY_KEYWORDS.some((kw) => clean.includes(kw));
}

function readDeletedIds(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((id) => String(id).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function writeDeletedIds(storageKey: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set((ids || []).map((id) => String(id).trim()).filter(Boolean)));
    localStorage.setItem(storageKey, JSON.stringify(unique));
  } catch {}
}

async function postProductionFloorAction(payload: Record<string, any>): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    await fetch('/api/production-floor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn('[ProductionFloorSync] Gagal mengirim perubahan ke server:', err);
  }
}

function mergeClientAndServerEntities<T extends { id: string; updatedAt?: number }>(
  localList: T[],
  serverList: T[],
  localDeletedIds: string[],
  serverDeletedIds: string[]
): { merged: T[]; mergedDeletedIds: string[]; needsPush: boolean } {
  const deletedSet = new Set(
    [...(serverDeletedIds || []), ...(localDeletedIds || [])]
      .map((id) => String(id || '').trim())
      .filter(Boolean)
  );
  const serverDeletedSet = new Set((serverDeletedIds || []).map((id) => String(id || '').trim()).filter(Boolean));
  const mergedDeletedIds = Array.from(deletedSet);

  let needsPush = mergedDeletedIds.some((id) => !serverDeletedSet.has(id));
  const map = new Map<string, T>();

  for (const srv of Array.isArray(serverList) ? serverList : []) {
    const id = String(srv?.id || '').trim();
    if (!id || deletedSet.has(id)) continue;
    map.set(id, srv);
  }

  for (const loc of Array.isArray(localList) ? localList : []) {
    const id = String(loc?.id || '').trim();
    if (!id || deletedSet.has(id)) continue;
    const srv = map.get(id);
    if (!srv) {
      map.set(id, loc);
      needsPush = true;
      continue;
    }
    const locTs = Number(loc.updatedAt || 0);
    const srvTs = Number(srv.updatedAt || 0);
    if (locTs > srvTs) {
      map.set(id, loc);
      needsPush = true;
    }
  }

  return {
    merged: Array.from(map.values()),
    mergedDeletedIds,
    needsPush,
  };
}

// Daftar Meja Produksi Resmi Default Workshop AL HIJAZ GARMENT (Wajib Beranggotakan Karyawan Resmi Terdaftar)
export const DEFAULT_WORKSTATIONS: ProductionWorkstation[] = [
  {
    id: 'ws-engkas',
    name: 'Meja Jahit 1 (Pak Engkas)',
    operatorName: 'Pak Engkas',
    operatorEmployeeId: 'ARM-EMP-892177',
    operatorPhone: '082118968023',
    specialty: 'Kepala Jahit & Meja Potong Utama',
    stageCategory: 'JAHIT',
    dailyCapacityPcs: 25,
    colorTheme: 'indigo',
  },
  {
    id: 'ws-cutting',
    name: 'Meja Potong / Cutting (Pak Engkas)',
    operatorName: 'Pak Engkas',
    operatorEmployeeId: 'ARM-EMP-892177',
    operatorPhone: '082118968023',
    specialty: 'Potong Pola Rollan & Gelaran Kain',
    stageCategory: 'CUTTING',
    dailyCapacityPcs: 100,
    colorTheme: 'emerald',
  },
];

// Format Hari & Tanggal Ramah Bahasa Indonesia (Contoh: "Kamis, 12 November 2026")
export function formatIndoDayDate(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(`${dateStr}T12:00:00`);
    if (isNaN(d.getTime())) return dateStr;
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
 * Helper format rincian ukuran/size dari SPK pesanan AL HIJAZ
 * Contoh hasil: "M 25, L 10" atau "S 12, M 37, L 24"
 */
export function formatOrderSizeBreakdown(order: any): string {
  if (!order) return '';
  if (typeof order.sizeBreakdown === 'string' && order.sizeBreakdown.trim()) {
    return order.sizeBreakdown.trim();
  }
  if (Array.isArray(order.sizes) && order.sizes.length > 0) {
    const validSizes = order.sizes.filter((s: any) => s && (Number(s.qty) > 0 || Number(s.quantity) > 0));
    if (validSizes.length > 0) {
      return validSizes
        .map((s: any) => `${s.size || s.sizeName || s.name} ${s.qty || s.quantity}`)
        .join(', ');
    }
  }
  if (Array.isArray(order.items) && order.items.length > 0) {
    for (const it of order.items) {
      if (Array.isArray(it.sizes) && it.sizes.length > 0) {
        return it.sizes
          .filter((s: any) => s && (Number(s.qty) > 0 || Number(s.quantity) > 0))
          .map((s: any) => `${s.size || s.sizeName || s.name} ${s.qty || s.quantity}`)
          .join(', ');
      }
    }
  }
  return '';
}

/**
 * Mengambil daftar rincian size dalam bentuk array objek { size, qty }
 */
export function getOrderSizesList(order: any): { size: string; qty: number }[] {
  if (!order) return [];
  if (Array.isArray(order.sizes) && order.sizes.length > 0) {
    return order.sizes
      .filter((s: any) => s && (Number(s.qty) > 0 || Number(s.quantity) > 0))
      .map((s: any) => ({
        size: String(s.size || s.sizeName || s.name || 'All Size').toUpperCase(),
        qty: Number(s.qty || s.quantity || 0)
      }));
  }
  if (Array.isArray(order.items) && order.items.length > 0) {
    for (const it of order.items) {
      if (Array.isArray(it.sizes) && it.sizes.length > 0) {
        return it.sizes
          .filter((s: any) => s && (Number(s.qty) > 0 || Number(s.quantity) > 0))
          .map((s: any) => ({
            size: String(s.size || s.sizeName || s.name || 'All Size').toUpperCase(),
            qty: Number(s.qty || s.quantity || 0)
          }));
      }
    }
  }
  return [];
}

/**
 * Membaca satu token rincian ukuran (misal: "L 6", "3XL: 1 pcs", "M-3", "25")
 */
export function parseSizeToken(token: string): { size: string; qty: number } {
  const clean = token.replace(/\s*pcs$/i, '').trim();
  const m = clean.match(/^(.*?)[-:=_\s]+(\d+)$/);
  if (m && m[1]) {
    return { size: m[1].trim().toUpperCase(), qty: parseInt(m[2], 10) || 1 };
  }
  // Jika hanya angka murni "10"
  if (/^\d+$/.test(clean)) {
    return { size: 'ALL SIZE', qty: parseInt(clean, 10) || 1 };
  }
  return { size: clean.toUpperCase(), qty: 1 };
}

/**
 * Memecah string rincian ukuran menjadi array { size, qty }
 */
export function parseSizeBreakdownList(text: string): { size: string; qty: number }[] {
  if (!text || !text.trim()) return [];
  const tokens = text.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean);
  return tokens.map(parseSizeToken);
}

/**
 * Menghitung otomatis total pcs yang dikerjakan dari string rincian size.
 * Jika stage === 'POLA', mengembalikan jumlah variasi size pola yang dikerjakan.
 */
export function calculateParsedTotalQty(text: string, stage: string = 'JAHIT'): number {
  if (!text || !text.trim()) return 0;
  if (stage === 'POLA') {
    const tokens = text.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean);
    return Math.max(1, tokens.length);
  }
  const parsed = parseSizeBreakdownList(text);
  return parsed.reduce((sum, p) => sum + (Number(p.qty) || 0), 0);
}

/**
 * Memeriksa apakah suatu ukuran aktif / terpilih di dalam rincian size
 */
export function isSizeSelectedInBreakdown(breakdownText: string, sizeName: string): boolean {
  if (!breakdownText || !sizeName) return false;
  const parsed = parseSizeBreakdownList(breakdownText);
  return parsed.some(p => p.size === sizeName.toUpperCase());
}

/**
 * Logika cerdas saat chip ukuran diklik:
 * - Menangani klik ukuran tunggal saat semua ukuran terpilih (mengisolasi ukuran tersebut)
 * - Menangani toggle tambah / hapus ukuran
 * - Mengembalikan teks breakdown terupdate dan total kuantiti pcs yang otomatis dihitung
 */
export function handleSizeChipToggle(
  currentBreakdown: string,
  sz: { size: string; qty: number },
  allSizesList: { size: string; qty: number }[],
  isPola: boolean = false
): { breakdown: string; qty: number } {
  if (isPola) {
    const tokens = currentBreakdown.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean);
    const isAll = allSizesList.length > 1 && tokens.length === allSizesList.length;
    if (isAll) {
      return { breakdown: sz.size, qty: 1 };
    }
    const exists = tokens.some(t => t.toUpperCase() === sz.size.toUpperCase());
    const next = exists 
      ? tokens.filter(t => t.toUpperCase() !== sz.size.toUpperCase())
      : [...tokens, sz.size];
    return {
      breakdown: next.join(', '),
      qty: Math.max(1, next.length)
    };
  }

  const parsed = parseSizeBreakdownList(currentBreakdown);
  const isAll = allSizesList.length > 1 && parsed.length >= allSizesList.length;

  // Jika sebelumnya SELURUH ukuran SPK sedang terpilih, dan pengguna mengklik 1 ukuran spesifik,
  // maka otomatis ubah pilihan menjadi HANYA ukuran yang diklik tersebut.
  if (isAll) {
    return {
      breakdown: `${sz.size} ${sz.qty}`,
      qty: sz.qty
    };
  }

  const idx = parsed.findIndex(p => p.size === sz.size.toUpperCase());
  if (idx >= 0) {
    // Sudah ada -> toggle off (hapus)
    parsed.splice(idx, 1);
  } else {
    // Belum ada -> toggle on (tambahkan)
    parsed.push({ size: sz.size.toUpperCase(), qty: sz.qty });
  }

  const newQty = parsed.reduce((sum, p) => sum + p.qty, 0);
  const newBreakdown = parsed.map(p => `${p.size} ${p.qty}`).join(', ');

  return {
    breakdown: newBreakdown,
    qty: newQty
  };
}

// Data awal penugasan SPK di lantai workshop AL HIJAZ GARMENT (Default Kosong untuk Input Riil)
export const INITIAL_JOB_ALLOCATIONS: ProductionJobAllocation[] = [];

/**
 * Sinkronisasi Otomatis Seluruh Meja Produksi, Alokasi Pekerjaan, dan Borongan
 * dengan Data Induk Karyawan Resmi AL HIJAZ.
 * Jika ada nama karyawan yang diubah di Data Karyawan (misal dari "Anak Pak Engkas" menjadi "Khalih"),
 * nama meja, penanggung jawab (PJ), dan alokasi tugas SPK otomatis diselaraskan secara instan!
 */
export function syncProductionDataWithOfficialEmployees(): void {
  if (typeof window === 'undefined') return;
  try {
    const officialEmps = getOfficialEmployees();
    if (!Array.isArray(officialEmps) || officialEmps.length === 0) return;

    // Helper pencocokan karyawan resmi dengan penanganan alias perubahan nama
    const matchEmp = (name: string, empId?: string): ArmeyOfficialEmployee | undefined => {
      if (empId) {
        const byId = officialEmps.find(e => e.id === empId);
        if (byId) return byId;
      }
      if (!name) return undefined;
      const clean = name.toLowerCase().trim();

      // Kasus khusus perubahan nama: "Anak Pak Engkas" / "Anak Engkas" -> ARM-EMP-451730 (Khalih)
      if (clean.includes('anak') && clean.includes('engkas')) {
        const khalih = officialEmps.find(e => e.id === 'ARM-EMP-451730' || e.fullName.toLowerCase().includes('khalih'));
        if (khalih) return khalih;
      }

      // Pak Engkas utama (bukan anak)
      if (clean.includes('engkas') && !clean.includes('anak')) {
        const engkas = officialEmps.find(e => e.id === 'ARM-EMP-892177' || (e.fullName.toLowerCase().includes('engkas') && !e.fullName.toLowerCase().includes('anak')));
        if (engkas) return engkas;
      }

      const exact = officialEmps.find(e => e.fullName.toLowerCase().trim() === clean);
      if (exact) return exact;

      return officialEmps.find(e => {
        const eName = e.fullName.toLowerCase().trim();
        return clean.includes(eName) || eName.includes(clean);
      });
    };

    const nowTs = Date.now();

    // 1. Sinkronisasi Meja Produksi (Workstations)
    const rawWs = localStorage.getItem(WORKSTATIONS_STORAGE_KEY);
    if (rawWs) {
      try {
        const parsedWs = JSON.parse(rawWs);
        if (Array.isArray(parsedWs) && parsedWs.length > 0) {
          let wsMutated = false;
          const mutatedWsItems: ProductionWorkstation[] = [];
          const updatedWs = parsedWs.map((ws: ProductionWorkstation) => {
            const emp = matchEmp(ws.operatorName, ws.operatorEmployeeId);
            if (!emp) return ws;

            const newOperatorName = emp.fullName;
            const newOperatorId = emp.id;
            let newWsName = ws.name;

            if (ws.operatorName !== newOperatorName || ws.operatorEmployeeId !== newOperatorId) {
              wsMutated = true;
              if (ws.name.includes(ws.operatorName)) {
                newWsName = ws.name.replace(ws.operatorName, newOperatorName);
              } else if (ws.name.includes('Anak Pak Engkas') || ws.name.includes('Anak Engkas')) {
                newWsName = ws.name.replace(/Anak\s+Pak\s+Engkas|Anak\s+Engkas/gi, newOperatorName);
              } else if (ws.name.includes('(') && ws.name.includes(')')) {
                newWsName = ws.name.replace(/\([^)]+\)/, `(${newOperatorName})`);
              } else {
                newWsName = `${ws.name} (${newOperatorName})`;
              }
              const nextWs: ProductionWorkstation = {
                ...ws,
                operatorName: newOperatorName,
                operatorEmployeeId: newOperatorId,
                operatorPhone: emp.phone || ws.operatorPhone,
                specialty: emp.position || ws.specialty || 'Penjahit',
                name: newWsName,
                updatedAt: nowTs,
              };
              mutatedWsItems.push(nextWs);
              return nextWs;
            }

            return ws;
          });

          if (wsMutated) {
            localStorage.setItem(WORKSTATIONS_STORAGE_KEY, JSON.stringify(updatedWs));
            mutatedWsItems.forEach((ws) => {
              void postProductionFloorAction({ action: 'SAVE_WORKSTATION', workstation: ws });
            });
          }
        }
      } catch {}
    }

    // 2. Sinkronisasi Alokasi Pekerjaan Meja (Job Allocations)
    const rawAllocs = localStorage.getItem(ALLOCATIONS_STORAGE_KEY);
    if (rawAllocs) {
      try {
        const parsedAllocs = JSON.parse(rawAllocs);
        if (Array.isArray(parsedAllocs) && parsedAllocs.length > 0) {
          let allocMutated = false;
          const mutatedAllocItems: ProductionJobAllocation[] = [];
          const updatedAllocs = parsedAllocs.map((a: any) => {
            const emp = matchEmp(a.assignedWorkerName, a.assignedWorkerId);
            if (!emp) return a;

            if (a.assignedWorkerName !== emp.fullName || a.assignedWorkerId !== emp.id) {
              allocMutated = true;
              const nextAlloc = {
                ...a,
                assignedWorkerName: emp.fullName,
                assignedWorkerId: emp.id,
                updatedAt: nowTs,
              };
              mutatedAllocItems.push(nextAlloc);
              return nextAlloc;
            }
            return a;
          });

          if (allocMutated) {
            localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedAllocs));
            if (mutatedAllocItems.length > 0) {
              void postProductionFloorAction({ action: 'SAVE_ALLOCATIONS', allocations: mutatedAllocItems });
            }
          }
        }
      } catch {}
    }

    // 3. Sinkronisasi Catatan Borongan (Borongan Work Records)
    const rawBor = localStorage.getItem('armey_borongan_work_records_v1');
    if (rawBor) {
      try {
        const parsedBor = JSON.parse(rawBor);
        if (Array.isArray(parsedBor) && parsedBor.length > 0) {
          let borMutated = false;
          const mutatedBorItems: BoronganWorkRecord[] = [];
          const updatedBor = parsedBor.map((b: any) => {
            const emp = matchEmp(b.employeeName, b.employeeId);
            if (!emp) return b;

            if (b.employeeName !== emp.fullName || b.employeeId !== emp.id) {
              borMutated = true;
              const nextBor = {
                ...b,
                employeeName: emp.fullName,
                employeeId: emp.id,
                updatedAt: nowTs,
              };
              mutatedBorItems.push(nextBor);
              return nextBor;
            }
            return b;
          });

          if (borMutated) {
            localStorage.setItem('armey_borongan_work_records_v1', JSON.stringify(updatedBor));
            if (mutatedBorItems.length > 0) {
              void postProductionFloorAction({ action: 'SAVE_BORONGAN', records: mutatedBorItems });
            }
          }
        }
      } catch {}
    }
  } catch (err) {
    console.warn('Gagal sinkronisasi data produksi dengan data karyawan:', err);
  }
}

function normalizeLocalWorkstationForSync(ws: ProductionWorkstation): ProductionWorkstation {
  if (typeof ws.updatedAt === 'number') return ws;
  const stockDef = DEFAULT_WORKSTATIONS.find((d) => d.id === ws.id);
  const isUntouchedDefault =
    stockDef &&
    !ws.isCustom &&
    stockDef.name === ws.name &&
    stockDef.operatorName === ws.operatorName &&
    stockDef.specialty === ws.specialty &&
    stockDef.dailyCapacityPcs === ws.dailyCapacityPcs &&
    stockDef.stageCategory === ws.stageCategory;
  return {
    ...ws,
    updatedAt: isUntouchedDefault ? 0 : Date.now(),
  };
}

/**
 * Sinkronisasi Bi-Directional Ruang Produksi (Meja Kerja, Alokasi SPK & Borongan) dengan Server Database
 */
export async function syncProductionFloorFromServer(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  if (productionFloorSyncInFlight) return productionFloorSyncInFlight;

  productionFloorSyncInFlight = (async () => {
    const syncStartedAt = Date.now();
    try {
      // Pastikan master karyawan resmi sudah tersinkron terlebih dahulu
      if (!hasCompletedEmployeeServerSync()) {
        await syncOfficialEmployeesFromServer();
      }

      const res = await fetch('/api/production-floor', { cache: 'no-store' });
      if (!res.ok) return false;
      const json = await res.json();
      if (!json?.success || !json?.data) return false;

      // Abaikan hasil GET yang basi jika barusan ada mutasi lokal baru
      if (lastLocalProductionMutationAt > syncStartedAt) {
        return false;
      }

      const server = json.data;
      const serverWsRaw: ProductionWorkstation[] = Array.isArray(server.workstations) ? server.workstations : [];
      const serverDeletedWs: string[] = Array.isArray(server.deletedWorkstationIds) ? server.deletedWorkstationIds : [];
      const serverAllocs: ProductionJobAllocation[] = Array.isArray(server.allocations) ? server.allocations : [];
      const serverDeletedAllocs: string[] = Array.isArray(server.deletedAllocationIds) ? server.deletedAllocationIds : [];
      const serverBorongan: BoronganWorkRecord[] = Array.isArray(server.boronganRecords) ? server.boronganRecords : [];
      const serverDeletedBorongan: string[] = Array.isArray(server.deletedBoronganIds) ? server.deletedBoronganIds : [];

      const localDeletedWs = readDeletedIds(DELETED_WORKSTATIONS_KEY);
      const localDeletedAllocs = readDeletedIds(DELETED_ALLOCATIONS_KEY);
      const localDeletedBorongan = getDeletedBoronganIds();

      // Baca workstations lokal tanpa memicu pembersihan sebelum merge
      const rawWsStr = localStorage.getItem(WORKSTATIONS_STORAGE_KEY);
      let localWsList: ProductionWorkstation[] = [];
      if (rawWsStr) {
        try {
          const parsed = JSON.parse(rawWsStr);
          if (Array.isArray(parsed)) {
            localWsList = parsed
              .filter((ws) => ws && ws.id && !isBlockedDummyName(ws.operatorName))
              .map(normalizeLocalWorkstationForSync);
          }
        } catch {}
      } else if (serverWsRaw.length === 0) {
        // Seed default meja jika server dan lokal masih sama-sama kosong
        localWsList = DEFAULT_WORKSTATIONS
          .filter((d) => !localDeletedWs.includes(d.id) && !serverDeletedWs.includes(d.id))
          .map((d) => ({ ...d, updatedAt: 0 }));
      }

      // Baca alokasi SPK lokal (normalisasi updatedAt jika rekaman berasal dari sebelum update sync)
      const rawAllocsStr = localStorage.getItem(ALLOCATIONS_STORAGE_KEY);
      let localAllocsList: ProductionJobAllocation[] = [];
      if (rawAllocsStr) {
        try {
          const parsed = JSON.parse(rawAllocsStr);
          if (Array.isArray(parsed)) {
            localAllocsList = parsed
              .filter((a) => a && a.id)
              .map((a) => ({
                ...a,
                updatedAt: typeof a.updatedAt === 'number' ? a.updatedAt : (typeof a.createdAt === 'number' ? a.createdAt : 0),
              }));
          }
        } catch {}
      }

      // Baca borongan lokal
      const rawBorStr = localStorage.getItem('armey_borongan_work_records_v1');
      let localBorList: BoronganWorkRecord[] = [];
      if (rawBorStr) {
        try {
          const parsed = JSON.parse(rawBorStr);
          if (Array.isArray(parsed)) {
            localBorList = parsed
              .filter((b) => b && b.id)
              .map((b) => ({
                ...b,
                updatedAt: typeof b.updatedAt === 'number' ? b.updatedAt : (typeof b.createdAt === 'number' ? b.createdAt : 0),
              }));
          }
        } catch {}
      }

      const wsMerge = mergeClientAndServerEntities(localWsList, serverWsRaw, localDeletedWs, serverDeletedWs);
      const allocMerge = mergeClientAndServerEntities(localAllocsList, serverAllocs, localDeletedAllocs, serverDeletedAllocs);
      const borMerge = mergeClientAndServerEntities(localBorList, serverBorongan, localDeletedBorongan, serverDeletedBorongan);

      let finalData = {
        workstations: wsMerge.merged,
        deletedWorkstationIds: wsMerge.mergedDeletedIds,
        allocations: allocMerge.merged,
        deletedAllocationIds: allocMerge.mergedDeletedIds,
        boronganRecords: borMerge.merged,
        deletedBoronganIds: borMerge.mergedDeletedIds,
      };

      // Push ke server HANYA jika lokal punya data baru / update lebih baru / tombstone baru
      if (wsMerge.needsPush || allocMerge.needsPush || borMerge.needsPush) {
        const pushRes = await fetch('/api/production-floor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'SYNC_MERGE',
            workstations: finalData.workstations,
            deletedWorkstationIds: finalData.deletedWorkstationIds,
            allocations: finalData.allocations,
            deletedAllocationIds: finalData.deletedAllocationIds,
            boronganRecords: finalData.boronganRecords,
            deletedBoronganIds: finalData.deletedBoronganIds,
          }),
        });
        if (pushRes.ok) {
          const pushJson = await pushRes.json();
          if (pushJson?.success && pushJson?.data) {
            finalData = pushJson.data;
          }
        }
      }

      // Jika terjadi mutasi baru saat push berlangsung, jangan timpa state terbaru
      if (lastLocalProductionMutationAt > syncStartedAt) {
        return false;
      }

      // Pastikan komputer baru tidak menghapus data hasil sinkronisasi server
      localStorage.setItem(CLEANED_V4_KEY, 'true');

      writeDeletedIds(DELETED_WORKSTATIONS_KEY, finalData.deletedWorkstationIds || []);
      writeDeletedIds(DELETED_ALLOCATIONS_KEY, finalData.deletedAllocationIds || []);

      const nextWsList = (finalData.workstations || []).filter((ws: any) => ws && !isBlockedDummyName(ws.operatorName));
      const nextWsStr = JSON.stringify(nextWsList);
      const nextAllocsStr = JSON.stringify(finalData.allocations || []);

      const wsChanged = (rawWsStr || '[]') !== nextWsStr && nextWsList.length > 0;
      const wsClearedToEmpty = Boolean(rawWsStr) && rawWsStr !== '[]' && nextWsList.length === 0 && (finalData.deletedWorkstationIds || []).length > 0;
      if (wsChanged || wsClearedToEmpty) {
        localStorage.setItem(WORKSTATIONS_STORAGE_KEY, nextWsStr);
      }

      const allocChanged = (rawAllocsStr || '[]') !== nextAllocsStr;
      if (allocChanged || (!rawAllocsStr && (finalData.allocations || []).length > 0)) {
        localStorage.setItem(ALLOCATIONS_STORAGE_KEY, nextAllocsStr);
      }

      applySyncedBoronganRecords(
        Array.isArray(finalData.boronganRecords) ? finalData.boronganRecords : [],
        Array.isArray(finalData.deletedBoronganIds) ? finalData.deletedBoronganIds : []
      );

      syncProductionDataWithOfficialEmployees();

      if (wsChanged || wsClearedToEmpty) {
        window.dispatchEvent(new Event('armey_production_workstations_updated'));
      }
      if (allocChanged) {
        window.dispatchEvent(new Event('armey_production_jobs_updated'));
      }
      if (wsChanged || wsClearedToEmpty || allocChanged) {
        window.dispatchEvent(new Event('storage'));
      }

      return true;
    } catch (err) {
      console.warn('[ProductionFloorSync] Gagal sinkronisasi ruang produksi:', err);
      return false;
    } finally {
      productionFloorSyncInFlight = null;
    }
  })();

  return productionFloorSyncInFlight;
}

/**
 * Mengambil seluruh daftar Meja Produksi (Workstations)
 * FILTER MUTLAK: Hanya meja kerja yang operatornya terdaftar resmi di Data Karyawan AL HIJAZ!
 * Hapus seluruh meja yang operatornya belum/tidak terdaftar di Data Karyawan (setelah sync karyawan selesai).
 */
export function getProductionWorkstations(): ProductionWorkstation[] {
  if (typeof window === 'undefined') return DEFAULT_WORKSTATIONS;
  try {
    // Jalankan auto-sync terlebih dahulu agar perubahan nama karyawan langsung tercermin!
    syncProductionDataWithOfficialEmployees();

    const officialEmps = getOfficialEmployees();
    const employeesSyncedFromServer = hasCompletedEmployeeServerSync();
    const deletedWsIds = readDeletedIds(DELETED_WORKSTATIONS_KEY);

    const isEmpRegistered = (name: string, empId?: string) => {
      if (!name || isBlockedDummyName(name)) return false;
      const cleanName = name.toLowerCase().trim();
      return officialEmps.some(e => {
        // Wajib berskema gaji BORONGAN (karyawan bulanan & harian otomatis diabaikan dari lantai produksi)
        if (!isBoronganEmployeeWorker(e)) return false;

        if (empId && e.id === empId) return true;
        const empName = e.fullName.toLowerCase().trim();
        if (cleanName === empName) return true;
        if (cleanName.includes(empName) || empName.includes(cleanName)) return true;
        // Kasus alias Khalih
        if ((cleanName.includes('anak') && cleanName.includes('engkas')) && (e.id === 'ARM-EMP-451730' || empName.includes('khalih'))) return true;
        return false;
      });
    };

    const raw = localStorage.getItem(WORKSTATIONS_STORAGE_KEY);
    let currentList: ProductionWorkstation[] | null = null;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          currentList = parsed;
        }
      } catch {}
    }

    if (currentList === null) {
      const defaults = DEFAULT_WORKSTATIONS.filter((d) => !deletedWsIds.includes(d.id));
      return defaults;
    }

    // Jika data karyawan dari server belum selesai ditarik, jangan hapus meja custom / hasil sync agar tidak terkena race condition
    const validList = currentList.filter((ws) => {
      if (!ws || !ws.id || isBlockedDummyName(ws.operatorName)) return false;
      if (!employeesSyncedFromServer) return true;
      return isEmpRegistered(ws.operatorName, ws.operatorEmployeeId);
    });

    // Jangan kembalikan DEFAULT_WORKSTATIONS yang sengaja dihapus user
    const finalList =
      validList.length > 0
        ? validList
        : currentList.length === 0
          ? []
          : DEFAULT_WORKSTATIONS.filter((d) => !deletedWsIds.includes(d.id));

    // Sinkronkan pembersihan kembali ke localStorage hanya jika daftar benar-benar berubah setelah employee sync selesai
    if (employeesSyncedFromServer && validList.length !== currentList.length) {
      localStorage.setItem(WORKSTATIONS_STORAGE_KEY, JSON.stringify(finalList));
    }

    return finalList;
  } catch (err) {
    console.warn('Gagal membaca data meja produksi:', err);
    return DEFAULT_WORKSTATIONS;
  }
}

/**
 * Menyimpan / Menambah Meja Produksi Baru
 * ATURAN MUTLAK: Pekerja WAJIB sudah terdaftar di Data Karyawan AL HIJAZ
 */
export function saveProductionWorkstation(workstation: ProductionWorkstation): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const officialEmps = getOfficialEmployees();
    const matchedEmp = officialEmps.find(e => 
      (workstation.operatorEmployeeId && e.id === workstation.operatorEmployeeId) ||
      e.fullName.toLowerCase().trim() === workstation.operatorName.toLowerCase().trim()
    );

    if (!matchedEmp) {
      alert(`Gagal menambah meja: Pekerja "${workstation.operatorName}" belum terdaftar di Data Karyawan AL HIJAZ. Daftarkan dulu di menu HRD > Data Karyawan.`);
      return false;
    }

    if (!isBoronganEmployeeWorker(matchedEmp)) {
      alert(`Gagal menambah meja: Pekerja "${matchedEmp.fullName}" berstatus gaji ${matchedEmp.salaryType || 'Bulanan'}. Ruang Produksi hanya diperuntukkan bagi karyawan berskema Gaji Borongan! Silakan ubah skema gaji karyawan ini menjadi 'Borongan' di Data Karyawan terlebih dahulu.`);
      return false;
    }

    const nowTs = Date.now();
    const verifiedWorkstation: ProductionWorkstation = {
      ...workstation,
      operatorEmployeeId: matchedEmp.id,
      operatorName: matchedEmp.fullName,
      operatorPhone: workstation.operatorPhone || matchedEmp.phone,
      updatedAt: nowTs,
    };

    const list = getProductionWorkstations();
    const idx = list.findIndex(w => w.id === verifiedWorkstation.id);
    let updated: ProductionWorkstation[];
    if (idx >= 0) {
      updated = [...list];
      updated[idx] = verifiedWorkstation;
    } else {
      updated = [...list, verifiedWorkstation];
    }

    lastLocalProductionMutationAt = nowTs;
    writeDeletedIds(
      DELETED_WORKSTATIONS_KEY,
      readDeletedIds(DELETED_WORKSTATIONS_KEY).filter((id) => id !== verifiedWorkstation.id)
    );
    localStorage.setItem(WORKSTATIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_production_workstations_updated'));
    window.dispatchEvent(new Event('storage'));
    void postProductionFloorAction({ action: 'SAVE_WORKSTATION', workstation: verifiedWorkstation });
    return true;
  } catch (err) {
    console.error('Gagal menyimpan meja produksi:', err);
    return false;
  }
}

/**
 * Memperbarui data Meja Produksi yang sudah ada
 */
export function updateProductionWorkstation(workstationId: string, updates: Partial<ProductionWorkstation>): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const list = getProductionWorkstations();
    const existing = list.find(w => w.id === workstationId);
    if (!existing) {
      alert(`Meja produksi dengan ID "${workstationId}" tidak ditemukan.`);
      return false;
    }

    const merged: ProductionWorkstation = {
      ...existing,
      ...updates,
      id: workstationId, // pastikan ID tidak berubah
      updatedAt: Date.now(),
    };

    return saveProductionWorkstation(merged);
  } catch (err) {
    console.error('Gagal memperbarui meja produksi:', err);
    return false;
  }
}

/**
 * Menghapus Meja Produksi
 */
export function deleteProductionWorkstation(workstationId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const nowTs = Date.now();
    lastLocalProductionMutationAt = nowTs;
    const list = getProductionWorkstations();
    const updated = list.filter(w => w.id !== workstationId);
    writeDeletedIds(DELETED_WORKSTATIONS_KEY, [...readDeletedIds(DELETED_WORKSTATIONS_KEY), workstationId]);
    localStorage.setItem(WORKSTATIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('armey_production_workstations_updated'));
    window.dispatchEvent(new Event('storage'));
    void postProductionFloorAction({ action: 'DELETE_WORKSTATION', id: workstationId });
  } catch (err) {
    console.error('Gagal menghapus meja produksi:', err);
  }
}

/**
 * Mengambil seluruh daftar alokasi pengerjaan SPK di Ruang Produksi
 */
export function getProductionJobAllocations(): ProductionJobAllocation[] {
  if (typeof window === 'undefined') return [];
  try {
    syncProductionDataWithOfficialEmployees();
    // Pembersihan otomatis data bawaan sample lama HANYA jika storage masih benar-benar kosong
    const isCleaned = localStorage.getItem(CLEANED_V4_KEY);
    if (!isCleaned) {
      localStorage.setItem(CLEANED_V4_KEY, 'true');
      if (!localStorage.getItem(ALLOCATIONS_STORAGE_KEY)) {
        localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify([]));
        return [];
      }
    }

    const raw = localStorage.getItem(ALLOCATIONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Pastikan parsed adalah array
    const cleanList = parsed;

    return cleanList.map((a: any, i: number) => {
      let wsId = a.workstationId;
      if (!wsId) {
        if (a.assignedWorkerName?.toLowerCase().includes('engkas') && a.stage === 'JAHIT') wsId = 'ws-engkas';
        else if (a.stage === 'CUTTING') wsId = 'ws-cutting';
        else if (a.stage === 'SABLON') wsId = 'ws-sablon';
        else if (a.stage === 'BORDIR') wsId = 'ws-bordir';
        else if (a.stage === 'FINISHING') wsId = 'ws-finishing';
        else wsId = 'ws-mitra-sewing';
      }
      return {
        ...a,
        workstationId: wsId,
        queueOrder: typeof a.queueOrder === 'number' ? a.queueOrder : (i + 1),
        workStatus: a.workStatus || (a.status === 'COMPLETED' ? 'COMPLETED' : (a.status === 'IN_PROGRESS' ? 'ACTIVE_ON_MACHINE' : 'QUEUED')),
        isPaidOut: Boolean(a.isPaidOut),
      };
    });
  } catch (err) {
    console.warn('Gagal membaca data alokasi ruang produksi:', err);
    return [];
  }
}

/**
 * MENGHAPUS SEMUA DATA ALOKASI MEJA PRODUKSI
 * Membersihkan seluruh SPK di meja sehingga workshop bersih total untuk input riil
 */
export function clearAllProductionJobAllocations(): void {
  if (typeof window === 'undefined') return;
  const nowTs = Date.now();
  lastLocalProductionMutationAt = nowTs;

  try {
    const existingRaw = localStorage.getItem(ALLOCATIONS_STORAGE_KEY);
    const existingAllocs = existingRaw ? JSON.parse(existingRaw) : [];
    if (Array.isArray(existingAllocs) && existingAllocs.length > 0) {
      const removedIds = existingAllocs.map((a: any) => String(a?.id || '').trim()).filter(Boolean);
      writeDeletedIds(DELETED_ALLOCATIONS_KEY, [...readDeletedIds(DELETED_ALLOCATIONS_KEY), ...removedIds]);
    }
  } catch {}

  localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify([]));
  localStorage.setItem(CLEANED_V4_KEY, 'true');

  // Bersihkan juga catatan borongan yang berasal dari alokasi ruang produksi
  const removedBorIds: string[] = [];
  try {
    const rawBor = localStorage.getItem('armey_borongan_work_records_v1');
    if (rawBor) {
      const parsed = JSON.parse(rawBor);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((b: any) => {
          const isFloor = String(b.id).startsWith('bor-floor-') || String(b.id).startsWith('BRG-202611-00');
          if (isFloor && b.id) removedBorIds.push(String(b.id));
          return !isFloor;
        });
        if (removedBorIds.length > 0) {
          setDeletedBoronganIds([...getDeletedBoronganIds(), ...removedBorIds]);
        }
        localStorage.setItem('armey_borongan_work_records_v1', JSON.stringify(cleaned));
      }
    }
  } catch {}

  void postProductionFloorAction({ action: 'CLEAR_ALLOCATIONS' });
  removedBorIds.forEach((borId) => {
    void postProductionFloorAction({ action: 'DELETE_BORONGAN', id: borId });
  });

  window.dispatchEvent(new Event('armey_production_jobs_updated'));
  window.dispatchEvent(new Event('armey_borongan_records_updated'));
  window.dispatchEvent(new Event('storage'));
}

/**
 * Menyimpan / memperbarui alokasi pengerjaan SPK dan mensinkronkannya ke payroll sabtuan
 */
export function saveProductionJobAllocation(allocation: ProductionJobAllocation): void {
  if (typeof window === 'undefined') return;
  try {
    const nowTs = Date.now();
    lastLocalProductionMutationAt = nowTs;
    const currentList = getProductionJobAllocations();
    const existingIndex = currentList.findIndex(a => a.id === allocation.id);
    
    // Pastikan tanggal sabtu penutupan terisi
    const satDate = allocation.saturdayPeriodDate || getSaturdayOfWeek(allocation.targetDeadline || new Date());
    const completeAllocation: ProductionJobAllocation = {
      ...allocation,
      saturdayPeriodDate: satDate,
      totalWage: Number(allocation.qtyPcs) * Number(allocation.wageRatePerPcs),
      workStatus: allocation.status === 'COMPLETED' ? 'COMPLETED' : (allocation.workStatus || 'QUEUED'),
      isPaidOut: Boolean(allocation.isPaidOut),
      updatedAt: nowTs,
    };

    let updatedList: ProductionJobAllocation[];
    if (existingIndex >= 0) {
      updatedList = [...currentList];
      updatedList[existingIndex] = completeAllocation;
    } else {
      updatedList = [completeAllocation, ...currentList];
    }

    writeDeletedIds(
      DELETED_ALLOCATIONS_KEY,
      readDeletedIds(DELETED_ALLOCATIONS_KEY).filter((id) => id !== completeAllocation.id)
    );
    localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedList));
    void postProductionFloorAction({ action: 'SAVE_ALLOCATIONS', allocations: [completeAllocation] });

    // Sinkronkan ke Payroll Sabtuan jika opsi aktif
    if (completeAllocation.syncToPayroll) {
      syncAllocationToBoronganPayroll(completeAllocation);
    } else {
      // Hapus dari payroll jika dinonaktifkan dan pernah ada record
      const currentBor = getBoronganWorkRecords();
      const hasBor = currentBor.some((b) => b.id === `bor-floor-${completeAllocation.id}`);
      if (hasBor) {
        deleteBoronganWorkRecord(`bor-floor-${completeAllocation.id}`);
      }
    }

    // Trigger update events
    window.dispatchEvent(new Event('armey_production_jobs_updated'));
    window.dispatchEvent(new Event('armey_borongan_records_updated'));
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.error('Gagal menyimpan alokasi ruang produksi:', err);
  }
}

/**
 * Menghapus alokasi pengerjaan SPK dan membersihkan rekaman payroll terkait
 */
export function deleteProductionJobAllocation(allocationId: string): void {
  if (typeof window === 'undefined') return;
  try {
    lastLocalProductionMutationAt = Date.now();
    const currentList = getProductionJobAllocations();
    const target = currentList.find(a => a.id === allocationId);
    const updatedList = currentList.filter(a => a.id !== allocationId);
    writeDeletedIds(DELETED_ALLOCATIONS_KEY, [...readDeletedIds(DELETED_ALLOCATIONS_KEY), allocationId]);
    localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedList));
    void postProductionFloorAction({ action: 'DELETE_ALLOCATION', id: allocationId });

    // Hapus dari rekaman payroll sabtuan
    deleteBoronganWorkRecord(`bor-floor-${allocationId}`);

    // Hapus juga transaksi kas jika ada disbursementTxId spesifik
    if (target?.disbursementTxId) {
      try {
        const txStorageKey = 'armey_transactions';
        const delTxStorageKey = 'armey_deleted_transaction_ids';
        const rawDelTx = localStorage.getItem(delTxStorageKey);
        const delTxList: string[] = rawDelTx ? JSON.parse(rawDelTx) : [];
        if (!delTxList.includes(target.disbursementTxId)) {
          delTxList.push(target.disbursementTxId);
          localStorage.setItem(delTxStorageKey, JSON.stringify(delTxList));
        }
        const rawTx = localStorage.getItem(txStorageKey);
        if (rawTx) {
          const txList = JSON.parse(rawTx);
          if (Array.isArray(txList)) {
            const nextTxList = txList.filter((t: any) => t.id !== target.disbursementTxId);
            localStorage.setItem(txStorageKey, JSON.stringify(nextTxList));
            window.dispatchEvent(new Event('armey_transactions_updated'));
          }
        }
        void fetch(`/api/transactions?id=${encodeURIComponent(target.disbursementTxId)}`, { method: 'DELETE' });
      } catch {}
    }

    window.dispatchEvent(new Event('armey_production_jobs_updated'));
    window.dispatchEvent(new Event('armey_borongan_records_updated'));
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.error('Gagal menghapus alokasi ruang produksi:', err);
  }
}

/**
 * Mengubah status alokasi pekerjaan menjadi SELESAI / BERJALAN
 */
export function toggleJobAllocationStatus(allocationId: string, customSaturdayDate?: string): void {
  if (typeof window === 'undefined') return;
  const list = getProductionJobAllocations();
  const target = list.find(a => a.id === allocationId);
  if (!target) return;

  const isNowCompleted = target.status !== 'COMPLETED';
  const satDate = customSaturdayDate || getSaturdayOfWeek(new Date());

  const updated: ProductionJobAllocation = {
    ...target,
    status: isNowCompleted ? 'COMPLETED' : 'IN_PROGRESS',
    workStatus: isNowCompleted ? 'COMPLETED' : 'ACTIVE_ON_MACHINE',
    completedAt: isNowCompleted ? new Date().toISOString().slice(0, 10) : undefined,
    saturdayPeriodDate: isNowCompleted ? satDate : target.saturdayPeriodDate,
  };

  saveProductionJobAllocation(updated);
}

/**
 * Membuka kembali pekerjaan selesai ke meja mesin (reopen / undo)
 * Hanya dapat dilakukan jika upah belum dicairkan ke kasbon / buku kas
 */
export function reopenJobAllocation(allocationId: string): boolean {
  if (typeof window === 'undefined') return false;
  const list = getProductionJobAllocations();
  const target = list.find(a => a.id === allocationId);
  if (!target) return false;
  if (target.isPaidOut) {
    alert('Pekerjaan ini sudah dicairkan ke Buku Kas dan tidak dapat dibuka kembali secara otomatis.');
    return false;
  }

  const updated: ProductionJobAllocation = {
    ...target,
    status: 'IN_PROGRESS',
    workStatus: 'ACTIVE_ON_MACHINE',
    completedAt: undefined,
  };

  saveProductionJobAllocation(updated);
  return true;
}

/**
 * FITUR SETORAN SABTUAN BERTAHAP (PENYELESAIAN PARSIAL / DICICIL TIAP SABTU)
 * Misal: Target deadline Selasa 30 pcs, tetapi hari Sabtu gajihan baru beres 20 pcs.
 * Maka 20 pcs dicairkan Sabtu ini, sedangkan sisa 10 pcs tetap aktif di meja mesin
 * dan upahnya akan dicairkan pada hari Sabtu berikutnya saat selesai!
 */
export function processPartialJobCompletion(params: {
  jobId: string;
  completedQty: number;
  remainingDeadline?: string;
  completedSizes?: string;
  remainingSizes?: string;
  saturdayPeriodDate?: string;
  notes?: string;
}): { success: boolean; message: string; completedJobId?: string; remainingJobId?: string } {
  if (typeof window === 'undefined') return { success: false, message: 'Window undefined' };

  try {
    const list = getProductionJobAllocations();
    const target = list.find(a => a.id === params.jobId);
    if (!target) return { success: false, message: 'Alokasi pekerjaan SPK tidak ditemukan' };

    const totalQtyInJob = target.qtyPcs;
    const completedQty = Math.max(1, Math.min(Number(params.completedQty), totalQtyInJob - 1));
    const remainingQty = totalQtyInJob - completedQty;

    if (remainingQty <= 0) {
      return { success: false, message: 'Kuantiti selesai sama dengan total kuantiti. Gunakan mode Selesai Penuh.' };
    }

    const nowTs = Date.now();
    lastLocalProductionMutationAt = nowTs;
    const currentSat = params.saturdayPeriodDate || target.saturdayPeriodDate || getSaturdayOfWeek(new Date());
    const nextSat = getSaturdayOfWeek(params.remainingDeadline || target.targetDeadline || new Date(Date.now() + 7 * 86400000));
    const currentBatchNo = target.batchNumber || 1;
    const nextBatchNo = currentBatchNo + 1;
    const originalTotal = target.originalTotalQty || totalQtyInJob;

    // 1. BAGIAN 1: SELESAI MINGGU INI (SIAP CAIR SABTU INI)
    const completedJob: ProductionJobAllocation = {
      ...target,
      id: target.id,
      qtyPcs: completedQty,
      totalWage: completedQty * target.wageRatePerPcs,
      status: 'COMPLETED',
      workStatus: 'COMPLETED',
      completedAt: new Date().toISOString().slice(0, 10),
      saturdayPeriodDate: currentSat,
      isPaidOut: false,
      sizeBreakdown: params.completedSizes || target.sizeBreakdown,
      isPartialBatch: true,
      batchNumber: currentBatchNo,
      originalTotalQty: originalTotal,
      notes: `${params.notes || `Setoran Sabtuan Tahap ${currentBatchNo}: ${completedQty} pcs selesai (dari total ${originalTotal} pcs)`}`.trim(),
      updatedAt: nowTs,
    };

    // 2. BAGIAN 2: SISA LANJUTAN (TETAP AKTIF DI MESIN UNTUK SABTU DEPAN)
    const newRemainingJobId = `job-remain-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const remainingJob: ProductionJobAllocation = {
      ...target,
      id: newRemainingJobId,
      parentJobId: target.id,
      qtyPcs: remainingQty,
      totalWage: remainingQty * target.wageRatePerPcs,
      status: 'IN_PROGRESS',
      workStatus: 'ACTIVE_ON_MACHINE',
      queueOrder: target.queueOrder,
      targetDeadline: params.remainingDeadline || target.targetDeadline,
      saturdayPeriodDate: nextSat,
      isPaidOut: false,
      sizeBreakdown: params.remainingSizes || target.sizeBreakdown,
      isPartialBatch: true,
      batchNumber: nextBatchNo,
      originalTotalQty: originalTotal,
      createdAt: nowTs,
      updatedAt: nowTs,
      notes: `Sisa pengerjaan lanjutan Tahap ${nextBatchNo}: ${remainingQty} pcs (setoran sebelumnya ${completedQty} pcs beres). Target: ${formatIndoDayDate(params.remainingDeadline || target.targetDeadline)}`.trim(),
    };

    // Update list di localStorage
    const updatedList = list.map(a => a.id === target.id ? completedJob : a);
    updatedList.unshift(remainingJob);

    localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedList));
    void postProductionFloorAction({ action: 'SAVE_ALLOCATIONS', allocations: [completedJob, remainingJob] });

    // Sinkronkan ke Borongan Payroll Sabtuan
    if (completedJob.syncToPayroll) {
      syncAllocationToBoronganPayroll(completedJob);
    }
    // Sisa belum selesai sehingga tidak masuk ke slip minggu ini

    window.dispatchEvent(new Event('armey_production_jobs_updated'));
    window.dispatchEvent(new Event('armey_borongan_records_updated'));

    const formattedWages = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(completedJob.totalWage);
    return {
      success: true,
      message: `Setoran Sabtuan berhasil dicatat! ${completedQty} pcs (${formattedWages}) siap dicairkan Sabtu ini. Sisa ${remainingQty} pcs tetap aktif di meja mesin hingga target berikutnya.`,
      completedJobId: completedJob.id,
      remainingJobId: newRemainingJobId,
    };
  } catch (err: any) {
    console.error('Gagal memproses setoran parsial:', err);
    return { success: false, message: err.message || 'Terjadi kesalahan sistem' };
  }
}

/**
 * Mengaktifkan SPK menjadi Sedang Dikerjakan (Aktif di Mesin / Urutan #1) pada Meja Produksi
 */
export function activateJobOnMachine(jobId: string): void {
  if (typeof window === 'undefined') return;
  const list = getProductionJobAllocations();
  const target = list.find(a => a.id === jobId);
  if (!target || !target.workstationId) return;

  const nowTs = Date.now();
  lastLocalProductionMutationAt = nowTs;
  const mutated: ProductionJobAllocation[] = [];

  const updatedList = list.map(a => {
    if (a.workstationId === target.workstationId) {
      if (a.id === jobId) {
        const next: ProductionJobAllocation = {
          ...a,
          queueOrder: 1,
          workStatus: 'ACTIVE_ON_MACHINE' as const,
          status: 'IN_PROGRESS' as const,
          updatedAt: nowTs,
        };
        mutated.push(next);
        return next;
      } else if (a.workStatus === 'ACTIVE_ON_MACHINE') {
        // Pindahkan yang tadinya aktif menjadi antrean berikutnya
        const next: ProductionJobAllocation = {
          ...a,
          queueOrder: 2,
          workStatus: 'QUEUED' as const,
          status: a.status === 'COMPLETED' ? 'COMPLETED' : ('PENDING' as const),
          updatedAt: nowTs,
        };
        mutated.push(next);
        return next;
      } else if (a.queueOrder >= 2 && a.status !== 'COMPLETED') {
        const next: ProductionJobAllocation = {
          ...a,
          queueOrder: a.queueOrder + 1,
          updatedAt: nowTs,
        };
        mutated.push(next);
        return next;
      }
    }
    return a;
  });

  localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedList));
  if (mutated.length > 0) {
    void postProductionFloorAction({ action: 'SAVE_ALLOCATIONS', allocations: mutated });
  }
  window.dispatchEvent(new Event('armey_production_jobs_updated'));
  window.dispatchEvent(new Event('storage'));
}

/**
 * Mengubah Urutan Antrean SPK di dalam Meja Produksi (Naik / Turun Antrean)
 */
export function changeJobQueueOrder(jobId: string, direction: 'UP' | 'DOWN'): void {
  if (typeof window === 'undefined') return;
  const list = getProductionJobAllocations();
  const target = list.find(a => a.id === jobId);
  if (!target || !target.workstationId) return;

  // Ambil semua job di meja yang sama yang belum selesai dan urutkan
  const tableJobs = list
    .filter(a => a.workstationId === target.workstationId && a.status !== 'COMPLETED')
    .sort((a, b) => a.queueOrder - b.queueOrder);

  const currentIndex = tableJobs.findIndex(a => a.id === jobId);
  if (currentIndex < 0) return;

  const targetIndex = direction === 'UP' ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= tableJobs.length) return;

  const nowTs = Date.now();
  lastLocalProductionMutationAt = nowTs;
  const otherJob = tableJobs[targetIndex];
  const oldTargetOrder = target.queueOrder;
  const oldOtherOrder = otherJob.queueOrder;
  const mutated: ProductionJobAllocation[] = [];

  const updatedList = list.map(a => {
    if (a.id === target.id) {
      const isFirst = targetIndex === 0;
      const next: ProductionJobAllocation = {
        ...a,
        queueOrder: oldOtherOrder,
        workStatus: isFirst ? ('ACTIVE_ON_MACHINE' as const) : ('QUEUED' as const),
        status: isFirst ? ('IN_PROGRESS' as const) : ('PENDING' as const),
        updatedAt: nowTs,
      };
      mutated.push(next);
      return next;
    }
    if (a.id === otherJob.id) {
      const isFirst = currentIndex === 0;
      const next: ProductionJobAllocation = {
        ...a,
        queueOrder: oldTargetOrder,
        workStatus: isFirst ? ('ACTIVE_ON_MACHINE' as const) : ('QUEUED' as const),
        status: isFirst ? ('IN_PROGRESS' as const) : ('PENDING' as const),
        updatedAt: nowTs,
      };
      mutated.push(next);
      return next;
    }
    return a;
  });

  localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedList));
  if (mutated.length > 0) {
    void postProductionFloorAction({ action: 'SAVE_ALLOCATIONS', allocations: mutated });
  }
  window.dispatchEvent(new Event('armey_production_jobs_updated'));
  window.dispatchEvent(new Event('storage'));
}

/**
 * FITUR KUNCI: OPER KE MEJA LAIN (DELEGASI & PEMBAGIAN BEBAN PARALEL)
 * Bisa memindahkan seluruh kuantiti atau memecah sebagian pcs ke meja produksi lain
 * agar deadline terkejar tepat waktu!
 */
export function transferJobToAnotherWorkstation(params: {
  jobId: string;
  targetWorkstationId: string;
  splitQty?: number; // Jika diisi < qtyPcs, maka dipecah (split) sehingga dikerjakan bareng di 2 meja!
  newDeadline?: string;
  newWageRate?: number;
  transferNotes?: string;
}): { success: boolean; message: string; newJobId?: string } {
  if (typeof window === 'undefined') return { success: false, message: 'Window undefined' };

  try {
    const list = getProductionJobAllocations();
    const workstations = getProductionWorkstations();
    const target = list.find(a => a.id === params.jobId);
    if (!target) return { success: false, message: 'Alokasi pekerjaan tidak ditemukan' };

    const targetWs = workstations.find(w => w.id === params.targetWorkstationId);
    if (!targetWs) return { success: false, message: 'Meja produksi tujuan tidak ditemukan' };

    const sourceWs = workstations.find(w => w.id === target.workstationId);
    const splitQty = params.splitQty && params.splitQty > 0 ? Number(params.splitQty) : target.qtyPcs;
    const deadline = params.newDeadline || target.targetDeadline;
    const rate = params.newWageRate !== undefined ? Number(params.newWageRate) : target.wageRatePerPcs;

    // Hitung nomor antrean tertinggi di meja tujuan
    const targetWsJobs = list.filter(a => a.workstationId === targetWs.id);
    const maxQueue = targetWsJobs.length > 0 ? Math.max(...targetWsJobs.map(a => a.queueOrder)) : 0;
    const newQueueOrder = maxQueue + 1;

    // KASUS 1: OPER SELURUH PESANAN (PINDAH MEJA TOTAL)
    if (splitQty >= target.qtyPcs) {
      const updated: ProductionJobAllocation = {
        ...target,
        workstationId: targetWs.id,
        assignedWorkerName: targetWs.operatorName,
        assignedWorkerId: targetWs.operatorEmployeeId || (targetWs.operatorName.toLowerCase().includes('engkas') ? 'ARM-EMP-892177' : undefined),
        queueOrder: newQueueOrder,
        workStatus: 'QUEUED',
        targetDeadline: deadline,
        wageRatePerPcs: rate,
        totalWage: target.qtyPcs * rate,
        notes: `${target.notes ? target.notes + ' | ' : ''}Dioper dari ${sourceWs?.name || 'Meja Lain'}: ${params.transferNotes || 'Bantu kejar deadline'}`.trim(),
      };

      saveProductionJobAllocation(updated);
      return {
        success: true,
        message: `Berhasil mengoper seluruh ${target.qtyPcs} pcs ke ${targetWs.name}.`,
      };
    }

    // KASUS 2: PECAH SEBAGIAN KUANTITI (SPLIT PRODUCTION UNTUK DIKERJAKAN BERSAMA SECARA PARALEL)
    const remainingQty = target.qtyPcs - splitQty;
    const updatedOriginal: ProductionJobAllocation = {
      ...target,
      qtyPcs: remainingQty,
      totalWage: remainingQty * target.wageRatePerPcs,
      notes: `${target.notes ? target.notes + ' | ' : ''}Pecah produksi: ${splitQty} pcs dioper ke ${targetWs.name}`.trim(),
    };

    const newSplitJobId = `job-split-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newSplitJob: ProductionJobAllocation = {
      ...target,
      id: newSplitJobId,
      workstationId: targetWs.id,
      assignedWorkerName: targetWs.operatorName,
      assignedWorkerId: targetWs.operatorEmployeeId || (targetWs.operatorName.toLowerCase().includes('engkas') ? 'ARM-EMP-892177' : undefined),
      qtyPcs: splitQty,
      totalOrderQty: target.totalOrderQty,
      wageRatePerPcs: rate,
      totalWage: splitQty * rate,
      queueOrder: newQueueOrder,
      workStatus: 'QUEUED',
      status: 'PENDING',
      targetDeadline: deadline,
      createdAt: Date.now(),
      notes: `Pecahan paralel dari ${sourceWs?.name || 'Meja Utama'} (${remainingQty} pcs masih di ${sourceWs?.operatorName || 'meja awal'}). ${params.transferNotes || 'Kejar deadline bersama'}`.trim(),
    };

    saveProductionJobAllocation(updatedOriginal);
    saveProductionJobAllocation(newSplitJob);

    return {
      success: true,
      message: `Berhasil membagi beban: ${remainingQty} pcs tetap di ${sourceWs?.name}, ${splitQty} pcs dioper ke ${targetWs.name}!`,
      newJobId: newSplitJobId,
    };
  } catch (err: any) {
    console.error('Gagal mengoper pekerjaan ke meja lain:', err);
    return { success: false, message: err.message || 'Terjadi kesalahan sistem' };
  }
}

/**
 * FITUR SINKRONISASI FINANSIAL & HPP: CAIRKAN UPAH SABTUAN MEJA PRODUKSI
 * 1. Mengakumulasi upah yang selesai di meja produksi untuk periode Sabtu.
 * 2. Mencatat transaksi pengeluaran (EXPENSE) di BUKU KAS / CASH FLOW (Kategori: GAJI_KARYAWAN).
 * 3. Mengaitkan ke SPK (orderId & spkNumber) sehingga AUDIT HPP PER SPK otomatis mencatat biaya CMT riil.
 * 4. Menandai alokasi sebagai isPaidOut = true.
 */
export async function disburseWorkstationSabtuanWages(params: {
  workstationId?: string;
  workerName?: string;
  saturdayPeriodDate: string;
  bankAccount?: 'BCA' | 'MANDIRI' | 'PETTY_CASH';
  adminNotes?: string;
}): Promise<{
  success: boolean;
  totalDisbursed: number;
  disbursedJobsCount: number;
  transactionIds: string[];
  message: string;
}> {
  if (typeof window === 'undefined') {
    return { success: false, totalDisbursed: 0, disbursedJobsCount: 0, transactionIds: [], message: 'Window undefined' };
  }

  try {
    const list = getProductionJobAllocations();
    const workstations = getProductionWorkstations();
    const targetWs = params.workstationId ? workstations.find(w => w.id === params.workstationId) : null;
    const workerName = params.workerName || targetWs?.operatorName || '';

    // Ambil pekerjaan yang selesai, belum dicairkan, dan sesuai periode sabtuan
    const eligibleJobs = list.filter(a => {
      const matchWs = !params.workstationId || a.workstationId === params.workstationId;
      const matchWorker = !workerName || a.assignedWorkerName.toLowerCase() === workerName.toLowerCase();
      const matchSat = !params.saturdayPeriodDate || a.saturdayPeriodDate === params.saturdayPeriodDate;
      const isDone = a.status === 'COMPLETED';
      const isNotPaid = !a.isPaidOut;
      return matchWs && matchWorker && matchSat && isDone && isNotPaid;
    });

    if (eligibleJobs.length === 0) {
      return {
        success: false,
        totalDisbursed: 0,
        disbursedJobsCount: 0,
        transactionIds: [],
        message: `Tidak ada pekerjaan selesai yang siap dicairkan untuk ${workerName || 'meja ini'} pada periode ${formatIndoDayDate(params.saturdayPeriodDate)}.`,
      };
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const nowTs = Date.now();
    lastLocalProductionMutationAt = nowTs;
    const createdTxIds: string[] = [];
    let totalDisbursedAmount = 0;

    // Ambil transaksi keuangan yang ada
    let existingTransactions: any[] = [];
    try {
      const rawTx = localStorage.getItem('armey_finance_transactions');
      if (rawTx) existingTransactions = JSON.parse(rawTx);
    } catch {}

    const newTransactionsToPush: any[] = [];
    const updatedJobsMap = new Map<string, ProductionJobAllocation>();

    // Buat transaksi pengeluaran kas per alokasi SPK agar HPP SPK akurat
    for (const alloc of eligibleJobs) {
      const txId = `tx-upah-sabtuan-${alloc.id}-${Date.now().toString(36)}`;
      const txAmount = alloc.totalWage;
      totalDisbursedAmount += txAmount;
      createdTxIds.push(txId);

      const txDescription = `Beban Upah Borongan Sabtuan ${alloc.assignedWorkerName} (${targetWs?.name || alloc.stageLabel}) - SPK: ${alloc.spkNumber} (${alloc.qtyPcs} pcs)`;

      let txCategory = 'Upah Jahit';
      if (alloc.stage === 'CUTTING' || alloc.stage === 'POLA') {
        txCategory = 'Upah Cutting';
      } else if (alloc.stage === 'JAHIT') {
        txCategory = 'Upah Jahit';
      } else if (alloc.stage === 'FINISHING') {
        txCategory = 'Upah Finishing';
      } else if (alloc.stage === 'SABLON') {
        txCategory = 'Maklon Cetak Sablon DTF & Plastisol';
      } else if (alloc.stage === 'BORDIR') {
        txCategory = 'Maklon Bordir Komputer';
      }

      const financialRecord = {
        id: txId,
        date: todayStr,
        type: 'EXPENSE' as const,
        category: txCategory, // Akun Beban Produksi Resmi Akuntansi AL HIJAZ
        amount: txAmount,
        description: txDescription,
        bankAccount: params.bankAccount || 'BCA',
        orderId: alloc.orderId,
        spkNumber: alloc.spkNumber,
        notes: `Pencairan Ruang Produksi Periode Sabtu ${params.saturdayPeriodDate}. ${params.adminNotes || ''}`.trim(),
        createdAt: new Date().toISOString(),
      };

      newTransactionsToPush.push(financialRecord);

      // Simpan ke DB Server di latar belakang
      createFinancialTransaction(financialRecord).catch(err => {
        console.warn('Gagal mencatat transaksi ke server:', err);
      });

      // Tandai alokasi pekerjaan sebagai sudah dicairkan
      updatedJobsMap.set(alloc.id, {
        ...alloc,
        isPaidOut: true,
        paidOutDate: todayStr,
        disbursementTxId: txId,
        updatedAt: nowTs,
      });
    }

    // 1. Simpan Transaksi Keuangan ke Local Storage
    const combinedTransactions = [...newTransactionsToPush, ...existingTransactions];
    localStorage.setItem('armey_finance_transactions', JSON.stringify(combinedTransactions));

    // 2. Perbarui Alokasi Pekerjaan di Local Storage
    const updatedAllocations = list.map(a => updatedJobsMap.get(a.id) || a);
    localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(updatedAllocations));
    const mutatedAllocations = Array.from(updatedJobsMap.values());
    if (mutatedAllocations.length > 0) {
      void postProductionFloorAction({ action: 'SAVE_ALLOCATIONS', allocations: mutatedAllocations });
    }

    // 3. Tandai rekaman borongan payroll sebagai sudah dibayar
    try {
      const boronganList = getBoronganWorkRecords();
      eligibleJobs.forEach(alloc => {
        const borId = `bor-floor-${alloc.id}`;
        const matchBor = boronganList.find(b => b.id === borId);
        if (matchBor) {
          saveBoronganWorkRecord({
            ...matchBor,
            isPaid: true,
            paidAt: todayStr,
          });
        }
      });
    } catch (e) {
      console.warn('Gagal sinkron status bayar ke payroll borongan:', e);
    }

    // 3b. Selesaikan kasbon yang dipotong pada pencairan sabtuan ini
    try {
      const rawKasbon = localStorage.getItem('armey_kasbon_requests');
      if (rawKasbon) {
        const parsedKasbon = JSON.parse(rawKasbon);
        if (Array.isArray(parsedKasbon)) {
          let kasbonChanged = false;
          const updatedKasbon = parsedKasbon.map((k: any) => {
            const isEmp = isEmployeeMatchSafe(workerName, undefined, k.employeeName, k.employeeId);
            if (isEmp && ['APPROVED', 'VERIFIED'].includes(k.status)) {
              kasbonChanged = true;
              return {
                ...k,
                remainingBalance: 0,
                status: 'PAID',
                settledSaturday: params.saturdayPeriodDate,
                deductedPeriod: params.saturdayPeriodDate,
                deductedAt: todayStr,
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
      }
    } catch (err) {
      console.warn('Gagal update status kasbon di pencairan sabtuan:', err);
    }

    // 4. Trigger Semua Event Sinkronisasi Realtime
    window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: combinedTransactions }));
    window.dispatchEvent(new Event('armey_production_jobs_updated'));
    window.dispatchEvent(new Event('armey_borongan_records_updated'));
    window.dispatchEvent(new Event('armey_hpp_updated'));

    const formattedRupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(totalDisbursedAmount);

    return {
      success: true,
      totalDisbursed: totalDisbursedAmount,
      disbursedJobsCount: eligibleJobs.length,
      transactionIds: createdTxIds,
      message: `Pencairan Berhasil! Total ${formattedRupiah} (${eligibleJobs.length} SPK) otomatis tercatat di Buku Kas/Cash Flow dan mengunci realisasi HPP per SPK!`,
    };
  } catch (err: any) {
    console.error('Gagal mencairkan upah sabtuan meja produksi:', err);
    return {
      success: false,
      totalDisbursed: 0,
      disbursedJobsCount: 0,
      transactionIds: [],
      message: err.message || 'Terjadi kesalahan saat memproses pencairan kas.',
    };
  }
}

/**
 * MENGHITUNG BEBAN KERJA & ESTIMASI WAKTU PENYELESAIAN MEJA PRODUKSI
 * Menggunakan rumus:
 * Total Pcs Antrean / Kapasitas Harian = Estimasi Hari Kerja
 * Evaluasi status beban:
 * - SAFE (<= 6 hari kerja / 1 minggu)
 * - HEAVY (7 - 12 hari kerja / ~2 minggu)
 * - OVERLOAD (> 12 hari kerja / > 2 minggu) -> Perlu oper ke meja lain!
 */
export function calculateWorkstationLoad(
  workstation: ProductionWorkstation,
  allocations: ProductionJobAllocation[]
): {
  totalSpkCount: number;
  totalPcsAll: number;
  activePcs: number;
  queuedPcs: number;
  completedPcs: number;
  estimatedWorkingDays: number;
  estimatedWeeks: number;
  workloadStatus: 'SAFE' | 'HEAVY' | 'OVERLOAD';
  workloadStatusLabel: string;
  totalUnpaidWages: number;
  totalDisbursedWages: number;
  totalGrossWage: number;
  activeAllocation: ProductionJobAllocation | null;
  queuedAllocations: ProductionJobAllocation[];
  completedAllocations: ProductionJobAllocation[];
} {
  const tableAllocs = allocations.filter(a => a.workstationId === workstation.id);
  const totalSpkCount = new Set(tableAllocs.map(a => a.spkNumber)).size;

  const activeAllocs = tableAllocs.filter(a => a.status !== 'COMPLETED' && (a.workStatus === 'ACTIVE_ON_MACHINE' || a.queueOrder === 1));
  const activeAllocation = activeAllocs[0] || null;

  const queuedAllocations = tableAllocs
    .filter(a => a.status !== 'COMPLETED' && a.id !== activeAllocation?.id)
    .sort((a, b) => a.queueOrder - b.queueOrder);

  const completedAllocations = tableAllocs
    .filter(a => a.status === 'COMPLETED')
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

  const activePcs = activeAllocation ? activeAllocation.qtyPcs : 0;
  const queuedPcs = queuedAllocations.reduce((s, a) => s + a.qtyPcs, 0);
  const completedPcs = completedAllocations.reduce((s, a) => s + a.qtyPcs, 0);
  const totalPcsAll = activePcs + queuedPcs + completedPcs;
  const unfinishedPcs = activePcs + queuedPcs;

  const dailyCapacity = Math.max(1, workstation.dailyCapacityPcs || 25);
  const estimatedWorkingDays = Math.ceil(unfinishedPcs / dailyCapacity);
  const estimatedWeeks = Math.max(1, Math.round((estimatedWorkingDays / 6) * 10) / 10); // 6 hari kerja per minggu

  let workloadStatus: 'SAFE' | 'HEAVY' | 'OVERLOAD' = 'SAFE';
  let workloadStatusLabel = 'Beban Aman (On Track)';
  if (estimatedWorkingDays > 12) {
    workloadStatus = 'OVERLOAD';
    workloadStatusLabel = 'Over-Capacity (Oper ke Meja Lain)';
  } else if (estimatedWorkingDays >= 7) {
    workloadStatus = 'HEAVY';
    workloadStatusLabel = 'Beban Padat (~2 Minggu)';
  }

  // Kalkulasi upah
  const totalUnpaidWages = completedAllocations
    .filter(a => !a.isPaidOut)
    .reduce((s, a) => s + a.totalWage, 0);

  const totalDisbursedWages = completedAllocations
    .filter(a => a.isPaidOut)
    .reduce((s, a) => s + a.totalWage, 0);

  const totalGrossWage = tableAllocs.reduce((s, a) => s + a.totalWage, 0);

  return {
    totalSpkCount,
    totalPcsAll,
    activePcs,
    queuedPcs,
    completedPcs,
    estimatedWorkingDays,
    estimatedWeeks,
    workloadStatus,
    workloadStatusLabel,
    totalUnpaidWages,
    totalDisbursedWages,
    totalGrossWage,
    activeAllocation,
    queuedAllocations,
    completedAllocations,
  };
}

/**
 * Sinkronisasi otomatis satu rekaman alokasi ke Borongan Payroll Sabtuan
 */
function syncAllocationToBoronganPayroll(alloc: ProductionJobAllocation): void {
  // Hanya pekerjaan yang sudah beres (COMPLETED) yang masuk ke buku slip gaji sabtuan
  if (alloc.status !== 'COMPLETED' && alloc.workStatus !== 'COMPLETED') {
    const currentBor = getBoronganWorkRecords();
    const hasBor = currentBor.some((b) => b.id === `bor-floor-${alloc.id}`);
    if (hasBor) {
      deleteBoronganWorkRecord(`bor-floor-${alloc.id}`);
    }
    return;
  }

  const satDate = alloc.saturdayPeriodDate || getSaturdayOfWeek(alloc.completedAt || new Date());
  const workType = alloc.stage === 'POLA' ? 'POLA'
                 : alloc.stage === 'CUTTING' ? 'CUTTING' 
                 : alloc.stage === 'JAHIT' ? 'JAHIT' 
                 : alloc.stage === 'FINISHING' ? 'FINISHING' 
                 : 'SABLON_BORDIR';

  const batchTag = alloc.isPartialBatch ? ` [Tahap ${alloc.batchNumber || 1}]` : '';
  const sizeTag = alloc.sizeBreakdown ? ` - Size: ${alloc.sizeBreakdown}` : '';
  const unitLabel = alloc.stage === 'POLA' ? 'size pola' : 'pcs';

  const payrollRecord: BoronganWorkRecord = {
    id: `bor-floor-${alloc.id}`,
    employeeId: alloc.assignedWorkerId || (alloc.assignedWorkerName.toLowerCase().includes('engkas') ? 'ARM-EMP-892177' : `ARM-WORKER-${alloc.assignedWorkerName.replace(/\s+/g, '_')}`),
    employeeName: alloc.assignedWorkerName,
    workDate: alloc.completedAt || alloc.targetDeadline || new Date().toISOString().slice(0, 10),
    saturdayPeriodDate: satDate,
    spkNumber: alloc.spkNumber,
    customerName: alloc.customerName,
    itemModel: alloc.itemModel,
    workType: workType,
    workTypeLabel: `${alloc.stageLabel} (${alloc.qtyPcs} ${unitLabel})${sizeTag}${batchTag}`,
    qtyPcs: alloc.qtyPcs,
    ratePerPcs: alloc.wageRatePerPcs,
    totalWage: alloc.qtyPcs * alloc.wageRatePerPcs,
    sizeBreakdown: alloc.sizeBreakdown,
    isPartialBatch: alloc.isPartialBatch,
    batchNumber: alloc.batchNumber,
    notes: `Dari Ruang Produksi: Target ${formatIndoDayDate(alloc.targetDeadline)}. ${alloc.notes || ''}`.trim(),
    isPaid: Boolean(alloc.isPaidOut),
    createdAt: alloc.createdAt || Date.now(),
  };

  saveBoronganWorkRecord(payrollRecord);
}

/**
 * Membuat tautan dan format pesan WhatsApp resmi untuk penugasan penjahit / operator
 */
export function createWorkerWhatsAppAssignmentMessage(alloc: ProductionJobAllocation): string {
  const deadlineIndo = formatIndoDayDate(alloc.targetDeadline);
  const totalRupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(alloc.totalWage);
  const rateRupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(alloc.wageRatePerPcs);
  const isPola = alloc.stage === 'POLA';
  const unitLabel = isPola ? 'Size Pola' : 'Pcs';
  const unitRateLabel = isPola ? 'size pola' : 'pcs';

  return (
    `*PENUGASAN KERJA WORKSHOP - AL HIJAZ GARMENT*\n` +
    `----------------------------------------\n` +
    `Halo *${alloc.assignedWorkerName}*,\n` +
    `Berikut rincian pekerjaan SPK yang ditugaskan kepada Anda:\n\n` +
    `• *No. SPK*: ${alloc.spkNumber}\n` +
    `• *Pelanggan*: ${alloc.customerName}\n` +
    `• *Model Pakaian*: ${alloc.itemModel}\n` +
    `• *Tahapan*: ${alloc.stageLabel}\n` +
    (alloc.sizeBreakdown ? `• *Rincian Size / Ukuran*: *${alloc.sizeBreakdown}*\n` : '') +
    (alloc.isPartialBatch ? `• *Status Pengerjaan*: *Tahap ${alloc.batchNumber || 1} (${alloc.qtyPcs} dari ${alloc.originalTotalQty || alloc.totalOrderQty} ${unitLabel})*\n` : '') +
    `• *Jumlah Dikerjakan*: *${alloc.qtyPcs} ${unitLabel}*\n` +
    `• *Target Selesai*: *${deadlineIndo}*\n` +
    `• *Ongkos Upah*: ${rateRupiah} / ${unitRateLabel}\n` +
    `• *Total Upah Sabtuan*: *${totalRupiah}*\n` +
    (alloc.notes ? `• *Catatan Khusus*: ${alloc.notes}\n` : '') +
    `----------------------------------------\n` +
    `Data upah ini 100% otomatis tersinkron ke Slip Gaji Sabtuan Anda.\n` +
    `Semangat bekerja dan jaga kualitas jahitan AL HIJAZ GARMENT!`
  );
}
