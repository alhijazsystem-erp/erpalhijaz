/**
 * dashboard2Data.ts
 * Lapisan agregasi & suplemen data khusus Dashboard 2 (Al Hijaz Garment ERP).
 * - Mengutamakan data existing dari API (/api/orders, /api/transactions, /api/inventory, /api/employees).
 * - Menyediakan suplemen mock terpisah untuk metrik historis & lantai produksi (target, efisiensi, defect/reject, KPI kepala departemen)
 *   yang belum tersedia lengkap di database existing — tanpa menyentuh file data dashboard lama.
 * - SELURUH METRIK BERBENTUK ANGKA RIIL (pcs, SPK, Rp, jam, poin) — TANPA TANDA PERSEN (%).
 */

import { MockOrder } from '@/lib/mockData';
import { calculatePlBreakdown } from '@/lib/plCategoryMatcher';

export type Dashboard2Period = 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'YEAR_2026' | 'ALL';

export interface Dashboard2InventoryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  remainingQty?: number;
  stockQty?: number;
  minStock?: number;
  unitCost?: number;
  totalCost?: number;
}

export interface Dashboard2Transaction {
  id: string;
  date: string;
  type: 'INCOME' | 'EXPENSE';
  category?: string;
  description?: string;
  amount: number;
}

export interface Dashboard2Employee {
  id: string;
  fullName: string;
  division: string;
  position?: string;
  status?: string;
}

export interface MaterialCategoryBreakdown {
  category: string;
  unit: string;
  qty: number;
  itemCount: number;
  valueRp: number;
  lowStockCount: number;
}

export interface FinancialPeriodPoint {
  periodKey: string;
  label: string;
  omzet: number;
  hpp: number;
  biayaOperasional: number;
  profitLoss: number;
}

export interface ProductionTargetPoint {
  label: string;
  targetPcs: number;
  aktualPcs: number;
  selisihPcs: number;
}

export interface ProductionLineMetric {
  lineId: string;
  lineName: string;
  shortName: string;
  supervisor: string;
  activeOperators: number;
  workingDays: number;
  targetKapasitasPcs: number;
  outputAktualPcs: number;
  selisihKapasitasPcs: number;
  outputPerHariPcs: number;
  jamStandar: number;
  jamAktual: number;
  selisihJam: number;
  skorEfisiensiPoin: number; // Skala poin 0 - 120 (bukan persen)
  lolosQcPcs: number;
  defectPcs: number; // Perlu rework / perbaikan
  rejectPcs: number; // Afkir / gagal total
  totalDiperiksaPcs: number;
}

export interface DepartmentHeadPerformance {
  department: string;
  headName: string;
  roleTitle: string;
  spkDitangani: number;
  tepatWaktu: number;
  terlambat: number;
  realisasiLabel: string;
  realisasiNilai: number;
  realisasiSatuan: 'pcs' | 'Rp' | 'item' | 'dokumen';
  skorKpiPoin: number; // Skala 0 - 100 poin (bukan persen)
  status: 'Sangat Baik' | 'Tercapai' | 'Perlu Perhatian';
}

export interface Dashboard2Snapshot {
  period: Dashboard2Period;
  periodLabel: string;
  referenceDateLabel: string;
  // 1 & 2. Order Berjalan & Selesai
  orderBerjalanCount: number;
  orderBerjalanPcs: number;
  orderWorkshopCount: number;
  orderMenungguDpCount: number;
  orderSelesaiCount: number;
  orderSelesaiPcs: number;
  totalOrderCount: number;
  totalOrderPcs: number;
  // 3. Total Stok Material
  totalMaterialItems: number;
  totalMaterialUnits: number;
  totalMaterialValueRp: number;
  lowStockMaterialCount: number;
  materialBreakdown: MaterialCategoryBreakdown[];
  // 4. Total Barang Jadi
  barangJadiPcs: number;
  barangJadiSiapKirimPcs: number;
  barangJadiGudangPcs: number;
  barangJadiValueRp: number;
  // 5 & 6. Omzet, Biaya Operasional, Profit & Loss
  totalOmzet: number;
  totalHpp: number;
  totalBiayaOperasional: number;
  profitLossBersih: number;
  financialSeries: FinancialPeriodPoint[];
  // 7. Target Produksi vs Aktual
  totalTargetProduksiPcs: number;
  totalAktualProduksiPcs: number;
  selisihProduksiPcs: number;
  productionTargetSeries: ProductionTargetPoint[];
  // 8, 9, 10. Produktivitas, Efisiensi, Defect & Reject per Line
  lineMetrics: ProductionLineMetric[];
  totalDefectPcs: number;
  totalRejectPcs: number;
  totalLolosQcPcs: number;
  totalDiperiksaQcPcs: number;
  // 11. Performa Kepala Departemen
  departmentHeads: DepartmentHeadPerformance[];
  // Metadata sumber data
  hasLiveDatabaseRecords: boolean;
}

export const PERIOD_OPTIONS: Array<{
  id: Dashboard2Period | 'YEAR_2027';
  label: string;
  disabled?: boolean;
}> = [
  { id: 'TODAY', label: 'Hari Ini' },
  { id: 'THIS_MONTH', label: 'Bulan Ini' },
  { id: 'LAST_MONTH', label: 'Bulan Lalu' },
  { id: 'YEAR_2026', label: '2026' },
  { id: 'YEAR_2027', label: '2027', disabled: true },
  { id: 'ALL', label: 'Semua' },
];

// Format angka Indonesia murni (titik ribuan, tanpa %)
export function formatNumberID(value: number): string {
  return Math.round(value || 0).toLocaleString('id-ID');
}

export function formatSignedNumberID(value: number, suffix = ''): string {
  const rounded = Math.round(value || 0);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  const absFormatted = Math.abs(rounded).toLocaleString('id-ID');
  return `${sign}${absFormatted}${suffix ? ` ${suffix}` : ''}`;
}

export function formatRpFull(value: number): string {
  const rounded = Math.round(value || 0);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(rounded).toLocaleString('id-ID')}`;
}

export function formatSignedRpFull(value: number): string {
  const rounded = Math.round(value || 0);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(rounded).toLocaleString('id-ID')}`;
}

export function formatRpAxis(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    const num = (abs / 1_000_000_000).toFixed(abs % 1_000_000_000 === 0 ? 0 : 1).replace('.', ',');
    return `${sign}Rp ${num} M`;
  }
  if (abs >= 1_000_000) {
    const num = Math.round(abs / 1_000_000).toLocaleString('id-ID');
    return `${sign}Rp ${num} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return `${sign}Rp ${abs}`;
}

/**
 * Data historis keuangan Jan–Okt 2026 (suplemen terpisah karena database existing mulai Nov 2026).
 * Angka realistis konveksi Al Hijaz Garment: Omzet - HPP - Biaya Operasional = Profit/Loss Bersih.
 * Termasuk 1 bulan defisit realistis (Mei 2026 pasca-Ramadhan + belanja mesin/maintenance)
 * agar visualisasi bar Profit (hijau) & Loss (merah lembut) langsung teruji nyata.
 */
const HISTORICAL_2026_FINANCIALS: FinancialPeriodPoint[] = [
  { periodKey: '2026-01', label: 'Jan', omzet: 418_500_000, hpp: 238_400_000, biayaOperasional: 102_600_000, profitLoss: 77_500_000 },
  { periodKey: '2026-02', label: 'Feb', omzet: 562_000_000, hpp: 314_800_000, biayaOperasional: 118_200_000, profitLoss: 129_000_000 },
  { periodKey: '2026-03', label: 'Mar', omzet: 794_200_000, hpp: 436_500_000, biayaOperasional: 148_700_000, profitLoss: 209_000_000 },
  { periodKey: '2026-04', label: 'Apr', omzet: 492_000_000, hpp: 281_000_000, biayaOperasional: 124_500_000, profitLoss: 86_500_000 },
  { periodKey: '2026-05', label: 'Mei', omzet: 248_600_000, hpp: 164_200_000, biayaOperasional: 116_900_000, profitLoss: -32_500_000 },
  { periodKey: '2026-06', label: 'Jun', omzet: 386_400_000, hpp: 219_800_000, biayaOperasional: 109_100_000, profitLoss: 57_500_000 },
  { periodKey: '2026-07', label: 'Jul', omzet: 465_800_000, hpp: 261_300_000, biayaOperasional: 114_500_000, profitLoss: 90_000_000 },
  { periodKey: '2026-08', label: 'Agu', omzet: 528_900_000, hpp: 295_400_000, biayaOperasional: 121_000_000, profitLoss: 112_500_000 },
  { periodKey: '2026-09', label: 'Sep', omzet: 484_000_000, hpp: 274_600_000, biayaOperasional: 118_400_000, profitLoss: 91_000_000 },
  { periodKey: '2026-10', label: 'Okt', omzet: 576_300_000, hpp: 322_100_000, biayaOperasional: 126_700_000, profitLoss: 127_500_000 },
];

// Data baseline historis 2025 untuk periode "Semua" agar periode "Semua" > "2026"
const HISTORICAL_2025_SUMMARY = {
  omzet: 4_820_000_000,
  hpp: 2_760_000_000,
  biayaOperasional: 1_245_000_000,
  profitLoss: 815_000_000,
  completedOrders: 164,
  completedPcs: 28_450,
};

// Profil 5 line produksi utama Al Hijaz Garment (selaras dengan productionWorkstations existing)
interface BaseLineConfig {
  lineId: string;
  lineName: string;
  shortName: string;
  supervisor: string;
  activeOperators: number;
  dailyTargetPcs: number;
  dailyActualPcs: number;
  stdHoursPerDay: number;
  actualHoursPerDay: number;
  defectPerDay: number;
  rejectPerDay: number;
}

const BASE_PRODUCTION_LINES: BaseLineConfig[] = [
  {
    lineId: 'line-cutting',
    lineName: 'Cutting & Pola',
    shortName: 'Cutting',
    supervisor: 'Pak Engkas',
    activeOperators: 8,
    dailyTargetPcs: 165,
    dailyActualPcs: 174,
    stdHoursPerDay: 64,
    actualHoursPerDay: 62,
    defectPerDay: 2,
    rejectPerDay: 1,
  },
  {
    lineId: 'line-sablon-bordir',
    lineName: 'Sablon DTF & Bordir',
    shortName: 'Sablon & Bordir',
    supervisor: 'Khalih',
    activeOperators: 7,
    dailyTargetPcs: 150,
    dailyActualPcs: 142,
    stdHoursPerDay: 56,
    actualHoursPerDay: 60,
    defectPerDay: 4,
    rejectPerDay: 2,
  },
  {
    lineId: 'line-sewing',
    lineName: 'Jahit & Perakitan',
    shortName: 'Jahit & Rakit',
    supervisor: 'Hendra Wijaya',
    activeOperators: 18,
    dailyTargetPcs: 160,
    dailyActualPcs: 151,
    stdHoursPerDay: 144,
    actualHoursPerDay: 150,
    defectPerDay: 5,
    rejectPerDay: 2,
  },
  {
    lineId: 'line-finishing',
    lineName: 'Finishing & Steam',
    shortName: 'Finishing',
    supervisor: 'Siti Aminah',
    activeOperators: 8,
    dailyTargetPcs: 155,
    dailyActualPcs: 161,
    stdHoursPerDay: 64,
    actualHoursPerDay: 61,
    defectPerDay: 3,
    rejectPerDay: 1,
  },
  {
    lineId: 'line-qc-packing',
    lineName: 'QC & Kirim',
    shortName: 'QC & Kirim',
    supervisor: 'Dedi Kurniawan',
    activeOperators: 9,
    dailyTargetPcs: 155,
    dailyActualPcs: 158,
    stdHoursPerDay: 72,
    actualHoursPerDay: 70,
    defectPerDay: 2,
    rejectPerDay: 1,
  },
];

// Jumlah hari kerja efektif per periode
const WORKING_DAYS_BY_PERIOD: Record<Dashboard2Period, number> = {
  TODAY: 1,
  THIS_MONTH: 24,
  LAST_MONTH: 25,
  YEAR_2026: 296,
  ALL: 360,
};

// Variasi multiplier realistis per periode agar tiap filter menampilkan profil operasional yang natural
const LINE_PERIOD_VARIANCE: Record<Dashboard2Period, number[]> = {
  TODAY: [1.02, 0.94, 0.96, 1.04, 1.01],
  THIS_MONTH: [1.0, 1.0, 1.0, 1.0, 1.0],
  LAST_MONTH: [0.95, 1.03, 0.98, 0.96, 0.99],
  YEAR_2026: [0.98, 0.97, 0.96, 1.01, 1.0],
  ALL: [0.99, 0.98, 0.97, 1.01, 1.0],
};

function getReferenceDate(orders: MockOrder[], transactions: Dashboard2Transaction[]): string {
  // Gunakan tanggal terbaru dari data existing jika tersedia (mis. 2026-12-28)
  const candidates: string[] = [];
  orders.forEach((o) => {
    if (o.orderDate) candidates.push(o.orderDate.slice(0, 10));
  });
  transactions.forEach((t) => {
    if (t.date) candidates.push(t.date.slice(0, 10));
  });
  if (candidates.length === 0) {
    return '2026-12-28';
  }
  candidates.sort();
  return candidates[candidates.length - 1];
}

function getMonthKey(dateStr: string): string {
  return (dateStr || '').slice(0, 7); // YYYY-MM
}

function getPreviousMonthKey(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 12;
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

function filterByPeriod<T>(
  items: T[],
  getDate: (item: T) => string | undefined,
  period: Dashboard2Period,
  refDate: string
): T[] {
  const refMonth = getMonthKey(refDate);
  const prevMonth = getPreviousMonthKey(refMonth);
  const refYear = refDate.slice(0, 4);

  return items.filter((item) => {
    const d = (getDate(item) || '').slice(0, 10);
    if (!d) return period === 'ALL' || period === 'YEAR_2026';
    switch (period) {
      case 'TODAY':
        return d === refDate;
      case 'THIS_MONTH':
        return d.startsWith(refMonth);
      case 'LAST_MONTH':
        return d.startsWith(prevMonth);
      case 'YEAR_2026':
        return d.startsWith(refYear);
      case 'ALL':
      default:
        return true;
    }
  });
}

function resolvePeriodLabel(period: Dashboard2Period, refDate: string): string {
  const [y, m, d] = refDate.split('-');
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const mIdx = Math.max(0, Math.min(11, (Number(m) || 12) - 1));
  const prevIdx = mIdx === 0 ? 11 : mIdx - 1;
  const prevYear = mIdx === 0 ? Number(y) - 1 : Number(y);

  switch (period) {
    case 'TODAY':
      return `Hari Ini (${Number(d)} ${monthNames[mIdx]} ${y})`;
    case 'THIS_MONTH':
      return `Bulan Ini (${monthNames[mIdx]} ${y})`;
    case 'LAST_MONTH':
      return `Bulan Lalu (${monthNames[prevIdx]} ${prevYear})`;
    case 'YEAR_2026':
      return `Tahun Penuh ${y}`;
    case 'ALL':
      return 'Seluruh Periode (2025 – 2026)';
  }
}

function buildLineMetrics(period: Dashboard2Period): ProductionLineMetric[] {
  const days = WORKING_DAYS_BY_PERIOD[period];
  const variance = LINE_PERIOD_VARIANCE[period];

  return BASE_PRODUCTION_LINES.map((cfg, idx) => {
    const v = variance[idx] ?? 1;
    const targetKapasitasPcs = Math.round(cfg.dailyTargetPcs * days);
    const outputAktualPcs = Math.round(cfg.dailyActualPcs * days * v);
    const selisihKapasitasPcs = outputAktualPcs - targetKapasitasPcs;
    const outputPerHariPcs = Math.round(outputAktualPcs / Math.max(1, days));

    const jamStandar = Math.round(cfg.stdHoursPerDay * days);
    const jamAktual = Math.round(cfg.actualHoursPerDay * days * (2 - v));
    const selisihJam = jamStandar - jamAktual; // positif = lebih hemat jam

    // Skor efisiensi berbasis rasio output vs kapasitas dalam poin indeks skala 0-120 (tanpa %)
    const skorEfisiensiPoin = Math.round((outputAktualPcs / Math.max(1, targetKapasitasPcs)) * 100);

    const defectPcs = Math.max(1, Math.round(cfg.defectPerDay * days * (2 - v)));
    const rejectPcs = Math.max(0, Math.round(cfg.rejectPerDay * days * (2 - v)));
    const lolosQcPcs = Math.max(0, outputAktualPcs - defectPcs - rejectPcs);

    return {
      lineId: cfg.lineId,
      lineName: cfg.lineName,
      shortName: cfg.shortName,
      supervisor: cfg.supervisor,
      activeOperators: cfg.activeOperators,
      workingDays: days,
      targetKapasitasPcs,
      outputAktualPcs,
      selisihKapasitasPcs,
      outputPerHariPcs,
      jamStandar,
      jamAktual,
      selisihJam,
      skorEfisiensiPoin,
      lolosQcPcs,
      defectPcs,
      rejectPcs,
      totalDiperiksaPcs: outputAktualPcs,
    };
  });
}

function buildTargetSeries(
  period: Dashboard2Period,
  totalTargetPcs: number,
  totalAktualPcs: number
): ProductionTargetPoint[] {
  // Distribusi series target vs aktual yang penjumlahannya PERSIS sama dengan totalTargetPcs & totalAktualPcs
  const templates: Record<Dashboard2Period, { labels: string[]; tWeights: number[]; aWeights: number[] }> = {
    TODAY: {
      labels: ['Shift Pagi', 'Shift Siang', 'Shift Sore', 'Lembur'],
      tWeights: [0.32, 0.34, 0.24, 0.10],
      aWeights: [0.33, 0.32, 0.25, 0.10],
    },
    THIS_MONTH: {
      labels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4'],
      tWeights: [0.24, 0.26, 0.26, 0.24],
      aWeights: [0.23, 0.27, 0.25, 0.25],
    },
    LAST_MONTH: {
      labels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4'],
      tWeights: [0.25, 0.25, 0.25, 0.25],
      aWeights: [0.24, 0.26, 0.24, 0.26],
    },
    YEAR_2026: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
      tWeights: [0.075, 0.085, 0.105, 0.08, 0.065, 0.075, 0.08, 0.085, 0.085, 0.09, 0.085, 0.09],
      aWeights: [0.074, 0.088, 0.11, 0.078, 0.058, 0.073, 0.081, 0.087, 0.083, 0.092, 0.085, 0.091],
    },
    ALL: {
      labels: ['Q1 25', 'Q2 25', 'Q3 25', 'Q4 25', 'Q1 26', 'Q2 26', 'Q3 26', 'Q4 26'],
      tWeights: [0.11, 0.11, 0.12, 0.12, 0.13, 0.13, 0.14, 0.14],
      aWeights: [0.108, 0.107, 0.121, 0.122, 0.134, 0.124, 0.141, 0.143],
    },
  };

  const tpl = templates[period];
  let remTarget = totalTargetPcs;
  let remActual = totalAktualPcs;

  return tpl.labels.map((label, idx) => {
    const isLast = idx === tpl.labels.length - 1;
    const tVal = isLast ? remTarget : Math.round(totalTargetPcs * tpl.tWeights[idx]);
    const aVal = isLast ? remActual : Math.round(totalAktualPcs * tpl.aWeights[idx]);
    remTarget -= tVal;
    remActual -= aVal;
    return {
      label,
      targetPcs: tVal,
      aktualPcs: aVal,
      selisihPcs: aVal - tVal,
    };
  });
}

function buildFinancialSeries(
  period: Dashboard2Period,
  allTransactions: Dashboard2Transaction[],
  refDate: string
): FinancialPeriodPoint[] {
  const refMonth = getMonthKey(refDate); // e.g. 2026-12
  const prevMonth = getPreviousMonthKey(refMonth); // e.g. 2026-11

  const computeFromTx = (txs: Dashboard2Transaction[]) => {
    const pl = calculatePlBreakdown(txs);
    return {
      omzet: pl.totalRevenue,
      hpp: pl.totalHpp,
      biayaOperasional: pl.totalOpex,
      profitLoss: pl.totalRevenue - pl.totalHpp - pl.totalOpex,
    };
  };

  if (period === 'TODAY') {
    const todayTxs = allTransactions.filter((t) => (t.date || '').slice(0, 10) === refDate);
    const live = computeFromTx(todayTxs);
    // Jika transaksi hari ini ada, pecah per sesi kas; jika kosong di database, fallback realistis harian
    const omzet = live.omzet > 0 ? live.omzet : 48_750_000;
    const hpp = live.hpp > 0 ? live.hpp : 24_200_000;
    const opex = live.biayaOperasional > 0 ? live.biayaOperasional : 8_950_000;

    const slots = [
      { key: 'pagi', label: '08.00–11.00', ow: 0.32, hw: 0.38, bw: 0.30 },
      { key: 'siang', label: '11.00–14.00', ow: 0.28, hw: 0.27, bw: 0.35 },
      { key: 'sore', label: '14.00–17.00', ow: 0.40, hw: 0.35, bw: 0.35 },
    ];
    let remO = omzet;
    let remH = hpp;
    let remB = opex;

    return slots.map((s, idx) => {
      const isLast = idx === slots.length - 1;
      const o = isLast ? remO : Math.round(omzet * s.ow);
      const h = isLast ? remH : Math.round(hpp * s.hw);
      const b = isLast ? remB : Math.round(opex * s.bw);
      remO -= o;
      remH -= h;
      remB -= b;
      return {
        periodKey: s.key,
        label: s.label,
        omzet: o,
        hpp: h,
        biayaOperasional: b,
        profitLoss: o - h - b,
      };
    });
  }

  if (period === 'THIS_MONTH' || period === 'LAST_MONTH') {
    const targetMonth = period === 'THIS_MONTH' ? refMonth : prevMonth;
    const monthTxs = allTransactions.filter((t) => (t.date || '').startsWith(targetMonth));

    // Kelompokkan ke 4 minggu berdasarkan tanggal 1-7, 8-14, 15-21, 22-31
    const weeks = [
      { key: 'W1', label: 'Minggu 1', min: 1, max: 7 },
      { key: 'W2', label: 'Minggu 2', min: 8, max: 14 },
      { key: 'W3', label: 'Minggu 3', min: 15, max: 21 },
      { key: 'W4', label: 'Minggu 4', min: 22, max: 31 },
    ];

    const series = weeks.map((w) => {
      const wTxs = monthTxs.filter((t) => {
        const day = Number((t.date || '').slice(8, 10));
        return day >= w.min && day <= w.max;
      });
      const pl = computeFromTx(wTxs);
      return {
        periodKey: `${targetMonth}-${w.key}`,
        label: w.label,
        ...pl,
      };
    });

    // Jika data existing kosong total untuk bulan tersebut, pakai fallback realistis
    const hasAny = series.some((s) => s.omzet > 0 || s.hpp > 0 || s.biayaOperasional > 0);
    if (hasAny) return series;

    return [
      { periodKey: 'W1', label: 'Minggu 1', omzet: 162_000_000, hpp: 88_400_000, biayaOperasional: 31_200_000, profitLoss: 42_400_000 },
      { periodKey: 'W2', label: 'Minggu 2', omzet: 184_500_000, hpp: 99_200_000, biayaOperasional: 33_800_000, profitLoss: 51_500_000 },
      { periodKey: 'W3', label: 'Minggu 3', omzet: 149_000_000, hpp: 84_600_000, biayaOperasional: 30_400_000, profitLoss: 34_000_000 },
      { periodKey: 'W4', label: 'Minggu 4', omzet: 196_500_000, hpp: 105_800_000, biayaOperasional: 34_600_000, profitLoss: 56_100_000 },
    ];
  }

  // YEAR_2026 & ALL: gabungkan historis Jan–Okt 2026 dengan real Nov & Des 2026 dari database existing
  const novTxs = allTransactions.filter((t) => (t.date || '').startsWith('2026-11'));
  const desTxs = allTransactions.filter((t) => (t.date || '').startsWith('2026-12'));

  const novPl = computeFromTx(novTxs);
  const desPl = computeFromTx(desTxs);

  const novPoint: FinancialPeriodPoint =
    novPl.omzet > 0 || novPl.biayaOperasional > 0
      ? { periodKey: '2026-11', label: 'Nov', ...novPl }
      : { periodKey: '2026-11', label: 'Nov', omzet: 612_400_000, hpp: 339_500_000, biayaOperasional: 132_900_000, profitLoss: 140_000_000 };

  const desPoint: FinancialPeriodPoint =
    desPl.omzet > 0 || desPl.biayaOperasional > 0
      ? { periodKey: '2026-12', label: 'Des', ...desPl }
      : { periodKey: '2026-12', label: 'Des', omzet: 718_200_000, hpp: 389_000_000, biayaOperasional: 146_200_000, profitLoss: 183_000_000 };

  const year2026Series = [...HISTORICAL_2026_FINANCIALS, novPoint, desPoint];

  if (period === 'YEAR_2026') {
    return year2026Series;
  }

  // ALL: tampilkan ringkasan 2025 + 12 bulan 2026
  return [
    {
      periodKey: '2025',
      label: '2025',
      omzet: HISTORICAL_2025_SUMMARY.omzet,
      hpp: HISTORICAL_2025_SUMMARY.hpp,
      biayaOperasional: HISTORICAL_2025_SUMMARY.biayaOperasional,
      profitLoss: HISTORICAL_2025_SUMMARY.profitLoss,
    },
    ...year2026Series,
  ];
}

function findHeadName(
  employees: Dashboard2Employee[],
  divisions: string[],
  fallbackName: string
): string {
  const found = employees.find(
    (e) =>
      divisions.includes((e.division || '').toLowerCase()) &&
      e.fullName &&
      !e.fullName.toLowerCase().startsWith('staff ') &&
      !e.fullName.toLowerCase().startsWith('kepala ')
  );
  return found?.fullName || fallbackName;
}

function buildDepartmentHeads(
  period: Dashboard2Period,
  employees: Dashboard2Employee[],
  totalOrderCount: number,
  totalOmzet: number,
  totalMaterialItems: number,
  lineMetrics: ProductionLineMetric[]
): DepartmentHeadPerformance[] {
  const factor =
    period === 'TODAY'
      ? 0.08
      : period === 'THIS_MONTH'
        ? 1
        : period === 'LAST_MONTH'
          ? 0.92
          : period === 'YEAR_2026'
            ? 8.5
            : 11.2;

  const scale = (base: number) => Math.max(1, Math.round(base * factor));
  const totalProduksiPcs = lineMetrics.reduce((s, l) => s + l.outputAktualPcs, 0);
  const qcLine = lineMetrics.find((l) => l.lineId === 'line-qc-packing');

  const rows: DepartmentHeadPerformance[] = [
    {
      department: 'Marketing',
      headName: findHeadName(employees, ['marketing'], 'Rizky Pratama'),
      roleTitle: 'Kepala Divisi Marketing & Sales',
      spkDitangani: Math.max(scale(42), totalOrderCount),
      tepatWaktu: Math.max(scale(39), Math.round(totalOrderCount * 0.92)),
      terlambat: Math.max(0, Math.max(scale(42), totalOrderCount) - Math.max(scale(39), Math.round(totalOrderCount * 0.92))),
      realisasiLabel: 'Omzet Closing',
      realisasiNilai: totalOmzet,
      realisasiSatuan: 'Rp',
      skorKpiPoin: period === 'LAST_MONTH' ? 91 : 95,
      status: 'Sangat Baik',
    },
    {
      department: 'Desain',
      headName: findHeadName(employees, ['desain'], 'Nadia Kusuma'),
      roleTitle: 'Kepala Studio Desain & Pola',
      spkDitangani: scale(36),
      tepatWaktu: scale(33),
      terlambat: Math.max(0, scale(36) - scale(33)),
      realisasiLabel: 'Mockup & Pola ACC',
      realisasiNilai: scale(48),
      realisasiSatuan: 'dokumen',
      skorKpiPoin: 92,
      status: 'Sangat Baik',
    },
    {
      department: 'Purchasing',
      headName: findHeadName(employees, ['purchasing'], 'Fajar Nugroho'),
      roleTitle: 'Kepala Purchasing Bahan Baku',
      spkDitangani: scale(34),
      tepatWaktu: scale(30),
      terlambat: Math.max(0, scale(34) - scale(30)),
      realisasiLabel: 'PO Bahan Terpenuhi',
      realisasiNilai: scale(52),
      realisasiSatuan: 'dokumen',
      skorKpiPoin: 86,
      status: 'Tercapai',
    },
    {
      department: 'Produksi',
      headName: findHeadName(employees, ['produksi', 'spv_produksi'], 'Hendra Wijaya'),
      roleTitle: 'Kepala Produksi & Workshop',
      spkDitangani: scale(46),
      tepatWaktu: scale(40),
      terlambat: Math.max(0, scale(46) - scale(40)),
      realisasiLabel: 'Output Workshop',
      realisasiNilai: totalProduksiPcs,
      realisasiSatuan: 'pcs',
      skorKpiPoin: 89,
      status: 'Tercapai',
    },
    {
      department: 'QC & Kirim',
      headName: findHeadName(employees, ['shipping', 'qc_inline'], 'Dedi Kurniawan'),
      roleTitle: 'Kepala QC & Ekspedisi',
      spkDitangani: scale(38),
      tepatWaktu: scale(36),
      terlambat: Math.max(0, scale(38) - scale(36)),
      realisasiLabel: 'Lolos QC Siap Kirim',
      realisasiNilai: qcLine ? qcLine.lolosQcPcs : scale(3600),
      realisasiSatuan: 'pcs',
      skorKpiPoin: 94,
      status: 'Sangat Baik',
    },
    {
      department: 'Gudang',
      headName: findHeadName(employees, ['gudang'], 'Agus Santoso'),
      roleTitle: 'Kepala Gudang & Inventaris',
      spkDitangani: scale(44),
      tepatWaktu: scale(41),
      terlambat: Math.max(0, scale(44) - scale(41)),
      realisasiLabel: 'SKU Stok Terkelola',
      realisasiNilai: totalMaterialItems,
      realisasiSatuan: 'item',
      skorKpiPoin: 88,
      status: 'Tercapai',
    },
    {
      department: 'Keuangan',
      headName: findHeadName(employees, ['admin'], 'Siti Rahmawati'),
      roleTitle: 'Kepala Keuangan & Akuntansi',
      spkDitangani: scale(58),
      tepatWaktu: scale(55),
      terlambat: Math.max(0, scale(58) - scale(55)),
      realisasiLabel: 'Invoice & Rekonsiliasi',
      realisasiNilai: scale(64),
      realisasiSatuan: 'dokumen',
      skorKpiPoin: 93,
      status: 'Sangat Baik',
    },
    {
      department: 'HRD',
      headName: findHeadName(employees, ['owner'], 'Lina Marlina'),
      roleTitle: 'Kepala HRD & Personalia',
      spkDitangani: scale(26),
      tepatWaktu: scale(22),
      terlambat: Math.max(0, scale(26) - scale(22)),
      realisasiLabel: 'Rekap Presensi & Payroll',
      realisasiNilai: Math.max(employees.length, 48),
      realisasiSatuan: 'dokumen',
      skorKpiPoin: 79,
      status: 'Perlu Perhatian',
    },
  ];

  return rows.sort((a, b) => b.skorKpiPoin - a.skorKpiPoin);
}

/**
 * Fungsi utama pembangun snapshot 11 metrik Dashboard 2
 * Menggabungkan data live dari API project + suplemen mock yang konsisten secara matematis.
 */
export function buildDashboard2Snapshot(params: {
  period: Dashboard2Period;
  orders: MockOrder[];
  transactions: Dashboard2Transaction[];
  inventory: Dashboard2InventoryItem[];
  employees: Dashboard2Employee[];
}): Dashboard2Snapshot {
  const { period, orders, transactions, inventory, employees } = params;
  const hasLiveDatabaseRecords = orders.length > 0 || transactions.length > 0 || inventory.length > 0;
  const refDate = getReferenceDate(orders, transactions);

  // 1 & 2. ORDER BERJALAN & ORDER SELESAI (dari data existing `orders`)
  const periodOrders = filterByPeriod(orders, (o) => o.orderDate, period, refDate);
  const activeOrders = periodOrders.filter((o) => o.productionStatus !== 'COMPLETED');
  const completedOrders = periodOrders.filter((o) => o.productionStatus === 'COMPLETED');

  let orderBerjalanCount = activeOrders.length;
  let orderBerjalanPcs = activeOrders.reduce((s, o) => s + Number(o.totalQty || 0), 0);
  let orderWorkshopCount = activeOrders.filter((o) =>
    ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus)
  ).length;
  let orderMenungguDpCount = activeOrders.filter((o) => o.productionStatus === 'WAITING_DP').length;

  let orderSelesaiCount = completedOrders.length;
  let orderSelesaiPcs = completedOrders.reduce((s, o) => s + Number(o.totalQty || 0), 0);

  // Tambahkan historis 2025 untuk periode "ALL" agar konsisten dengan omzet ALL
  if (period === 'ALL' && hasLiveDatabaseRecords) {
    orderSelesaiCount += HISTORICAL_2025_SUMMARY.completedOrders;
    orderSelesaiPcs += HISTORICAL_2025_SUMMARY.completedPcs;
  }

  // Fallback hanya jika database belum memuat order untuk periode tersebut (mis. TODAY dengan 0 order baru)
  if (!hasLiveDatabaseRecords) {
    orderBerjalanCount = period === 'TODAY' ? 14 : period === 'THIS_MONTH' ? 68 : 91;
    orderBerjalanPcs = orderBerjalanCount * 145;
    orderWorkshopCount = Math.round(orderBerjalanCount * 0.55);
    orderMenungguDpCount = Math.round(orderBerjalanCount * 0.12);
    orderSelesaiCount = period === 'TODAY' ? 3 : period === 'THIS_MONTH' ? 9 : 173;
    orderSelesaiPcs = orderSelesaiCount * 165;
  }

  // 3. TOTAL STOK MATERIAL (dari data existing `inventory`)
  const invMap = new Map<string, MaterialCategoryBreakdown>();
  let totalMaterialUnits = 0;
  let totalMaterialValueRp = 0;
  let lowStockMaterialCount = 0;

  inventory.forEach((item) => {
    const qty = Number(item.remainingQty ?? item.stockQty ?? 0);
    const min = Number(item.minStock ?? 0);
    const unitCost = Number(item.unitCost ?? 0);
    const valueRp = qty * unitCost;
    const cat = item.category || 'Lainnya';
    const unit = item.unit || 'Unit';

    totalMaterialUnits += qty;
    totalMaterialValueRp += valueRp;
    if (qty <= min) lowStockMaterialCount += 1;

    const existing = invMap.get(cat);
    if (existing) {
      existing.qty += qty;
      existing.itemCount += 1;
      existing.valueRp += valueRp;
      if (qty <= min) existing.lowStockCount += 1;
    } else {
      invMap.set(cat, {
        category: cat,
        unit,
        qty,
        itemCount: 1,
        valueRp,
        lowStockCount: qty <= min ? 1 : 0,
      });
    }
  });

  const materialBreakdown: MaterialCategoryBreakdown[] =
    invMap.size > 0
      ? Array.from(invMap.values()).sort((a, b) => b.valueRp - a.valueRp)
      : [
          { category: 'Kain', unit: 'Yard', qty: 4_820, itemCount: 15, valueRp: 184_500_000, lowStockCount: 2 },
          { category: 'Benang', unit: 'Cones', qty: 1_940, itemCount: 15, valueRp: 31_040_000, lowStockCount: 1 },
          { category: 'Resleting', unit: 'Pcs', qty: 3_420, itemCount: 14, valueRp: 27_360_000, lowStockCount: 0 },
          { category: 'Kancing', unit: 'Gross', qty: 860, itemCount: 14, valueRp: 18_920_000, lowStockCount: 1 },
          { category: 'Aksesoris', unit: 'Pack', qty: 1_120, itemCount: 14, valueRp: 24_640_000, lowStockCount: 0 },
          { category: 'Rib', unit: 'Kg', qty: 685, itemCount: 14, valueRp: 47_950_000, lowStockCount: 1 },
          { category: 'Packaging', unit: 'Meter', qty: 2_310, itemCount: 14, valueRp: 16_170_000, lowStockCount: 0 },
        ];

  if (invMap.size === 0) {
    totalMaterialUnits = materialBreakdown.reduce((s, m) => s + m.qty, 0);
    totalMaterialValueRp = materialBreakdown.reduce((s, m) => s + m.valueRp, 0);
    lowStockMaterialCount = materialBreakdown.reduce((s, m) => s + m.lowStockCount, 0);
  }

  const totalMaterialItems = inventory.length > 0 ? inventory.length : 100;

  // 4. TOTAL BARANG JADI (dari order siap kirim/pelunasan existing + stok ready gudang)
  const readyOrders = orders.filter((o) =>
    ['WAITING_SHIPPING', 'WAITING_FINAL_PAYMENT'].includes(o.productionStatus)
  );
  const readyPcsFromOrders = readyOrders.reduce((s, o) => s + Number(o.totalQty || 0), 0);
  const readyValFromOrders = readyOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);

  // Stok barang jadi katalog/ready stock di gudang Al Hijaz (suplemen terpisah)
  const warehouseReadyPcs = 640;
  const warehouseReadyValueRp = 76_800_000;

  const barangJadiSiapKirimPcs = readyPcsFromOrders > 0 ? readyPcsFromOrders : 2_180;
  const barangJadiGudangPcs = warehouseReadyPcs;
  const barangJadiPcs = barangJadiSiapKirimPcs + barangJadiGudangPcs;
  const barangJadiValueRp =
    (readyValFromOrders > 0 ? readyValFromOrders : 248_520_000) + warehouseReadyValueRp;

  // 5 & 6. OMZET, BIAYA OPERASIONAL & PROFIT/LOSS (konsisten exact dengan series)
  const financialSeries = buildFinancialSeries(period, transactions, refDate);
  const totalOmzet = financialSeries.reduce((s, p) => s + p.omzet, 0);
  const totalHpp = financialSeries.reduce((s, p) => s + p.hpp, 0);
  const totalBiayaOperasional = financialSeries.reduce((s, p) => s + p.biayaOperasional, 0);
  const profitLossBersih = totalOmzet - totalHpp - totalBiayaOperasional;

  // 7, 8, 9, 10. LINE PRODUKSI, TARGET VS AKTUAL, EFISIENSI, DEFECT & REJECT
  const lineMetrics = buildLineMetrics(period);
  const totalTargetProduksiPcs = lineMetrics.reduce((s, l) => s + l.targetKapasitasPcs, 0);
  const totalAktualProduksiPcs = lineMetrics.reduce((s, l) => s + l.outputAktualPcs, 0);
  const selisihProduksiPcs = totalAktualProduksiPcs - totalTargetProduksiPcs;

  const productionTargetSeries = buildTargetSeries(
    period,
    totalTargetProduksiPcs,
    totalAktualProduksiPcs
  );

  const totalDefectPcs = lineMetrics.reduce((s, l) => s + l.defectPcs, 0);
  const totalRejectPcs = lineMetrics.reduce((s, l) => s + l.rejectPcs, 0);
  const totalLolosQcPcs = lineMetrics.reduce((s, l) => s + l.lolosQcPcs, 0);
  const totalDiperiksaQcPcs = totalLolosQcPcs + totalDefectPcs + totalRejectPcs;

  // 11. PERFORMA KEPALA DEPARTEMEN
  const departmentHeads = buildDepartmentHeads(
    period,
    employees,
    orderBerjalanCount + orderSelesaiCount,
    totalOmzet,
    totalMaterialItems,
    lineMetrics
  );

  return {
    period,
    periodLabel: resolvePeriodLabel(period, refDate),
    referenceDateLabel: refDate,
    orderBerjalanCount,
    orderBerjalanPcs,
    orderWorkshopCount,
    orderMenungguDpCount,
    orderSelesaiCount,
    orderSelesaiPcs,
    totalOrderCount: orderBerjalanCount + orderSelesaiCount,
    totalOrderPcs: orderBerjalanPcs + orderSelesaiPcs,
    totalMaterialItems,
    totalMaterialUnits,
    totalMaterialValueRp,
    lowStockMaterialCount,
    materialBreakdown,
    barangJadiPcs,
    barangJadiSiapKirimPcs,
    barangJadiGudangPcs,
    barangJadiValueRp,
    totalOmzet,
    totalHpp,
    totalBiayaOperasional,
    profitLossBersih,
    financialSeries,
    totalTargetProduksiPcs,
    totalAktualProduksiPcs,
    selisihProduksiPcs,
    productionTargetSeries,
    lineMetrics,
    totalDefectPcs,
    totalRejectPcs,
    totalLolosQcPcs,
    totalDiperiksaQcPcs,
    departmentHeads,
    hasLiveDatabaseRecords,
  };
}
