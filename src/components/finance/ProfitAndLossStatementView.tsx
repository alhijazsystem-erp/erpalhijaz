'use client';

import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  TrendingUp, 
  DollarSign, 
  PieChart, 
  CheckCircle2, 
  Building2, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight, 
  Filter,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { MockOrder } from '@/lib/mockData';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { OFFICIAL_SIGNERS } from '@/lib/officialSignatures';
import { DirectorSignatureBlock } from '@/components/signatures/DirectorSignatureBlock';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTH_ALIAS_MAP: Record<string, number> = {
  jan: 0, januari: 0, january: 0,
  feb: 1, februari: 1, february: 1,
  mar: 2, maret: 2, march: 2,
  apr: 3, april: 3,
  mei: 4, may: 4,
  jun: 5, juni: 5, june: 5,
  jul: 6, juli: 6, july: 6,
  agu: 7, ags: 7, agustus: 7, aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  okt: 9, oktober: 9, oct: 9, october: 9,
  nov: 10, november: 10,
  des: 11, desember: 11, dec: 11, december: 11,
};

function parseDateYearMonth(dateVal: any): { year: number; month: number } | null {
  if (!dateVal) return null;
  if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
    return { year: dateVal.getFullYear(), month: dateVal.getMonth() };
  }
  const str = String(dateVal).trim();
  if (!str) return null;

  // 1. ISO format: YYYY-MM-DD or YYYY-MM
  const isoMatch = str.match(/^(\d{4})[-/.](\d{1,2})/);
  if (isoMatch) {
    const yr = parseInt(isoMatch[1], 10);
    const mo = parseInt(isoMatch[2], 10) - 1;
    if (yr >= 2000 && yr <= 2100 && mo >= 0 && mo <= 11) {
      return { year: yr, month: mo };
    }
  }

  // 2. DD-MM-YYYY or DD/MM/YYYY
  const ddmmyyyyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (ddmmyyyyMatch) {
    const yr = parseInt(ddmmyyyyMatch[3], 10);
    const mo = parseInt(ddmmyyyyMatch[2], 10) - 1;
    if (yr >= 2000 && yr <= 2100 && mo >= 0 && mo <= 11) {
      return { year: yr, month: mo };
    }
  }

  // 3. Indonesian / English textual month with year (e.g. "9 Okt 2026", "Oktober 2026", "Jum, 2 Okt 2026")
  for (const [alias, mIdx] of Object.entries(MONTH_ALIAS_MAP)) {
    const regex = new RegExp(`\\b${alias}\\b.*?(\\d{4})|(\\d{4}).*?\\b${alias}\\b`, 'i');
    const match = str.match(regex);
    if (match) {
      const yr = parseInt(match[1] || match[2], 10);
      if (yr >= 2000 && yr <= 2100) {
        return { year: yr, month: mIdx };
      }
    }
  }

  // 4. Native Date fallback
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return { year: parsed.getFullYear(), month: parsed.getMonth() };
  }

  return null;
}

function isItemInPeriod(dateVal: any, period: string): boolean {
  if (!period || period === 'ALL' || period.toLowerCase().includes('semua periode')) {
    return true;
  }

  const parsed = parseDateYearMonth(dateVal);
  if (!parsed) {
    return false;
  }

  const { year, month } = parsed;

  // 1. Tahun Berjalan / YTD
  if (period.toLowerCase().includes('tahun berjalan') || period.toLowerCase().includes('ytd')) {
    const yrMatch = period.match(/\b(20\d\d)\b/);
    const targetYr = yrMatch ? parseInt(yrMatch[1], 10) : new Date().getFullYear();
    return year === targetYr;
  }

  // 2. Kuartal / Quarter
  const qMatch = period.match(/(kuartal|q)\s*(i{1,3}|iv|[1-4])\s*(?:.*?(\d{4}))?/i);
  if (qMatch) {
    const qStr = qMatch[2].toUpperCase();
    const yr = qMatch[3] ? parseInt(qMatch[3], 10) : new Date().getFullYear();
    if (year !== yr) return false;

    if (qStr === 'I' || qStr === '1') return month >= 0 && month <= 2;
    if (qStr === 'II' || qStr === '2') return month >= 3 && month <= 5;
    if (qStr === 'III' || qStr === '3') return month >= 6 && month <= 8;
    if (qStr === 'IV' || qStr === '4') return month >= 9 && month <= 11;
  }

  // 3. Spesifik Bulan & Tahun (e.g. "Oktober 2026", "September 2026")
  for (const [alias, mIdx] of Object.entries(MONTH_ALIAS_MAP)) {
    const regex = new RegExp(`\\b${alias}\\b.*?(\\d{4})|(\\d{4}).*?\\b${alias}\\b`, 'i');
    const match = period.match(regex);
    if (match) {
      const targetYr = parseInt(match[1] || match[2], 10);
      return year === targetYr && month === mIdx;
    }
  }

  return true;
}

function getOrderDate(order: MockOrder): string | undefined {
  return (
    order.orderDate ||
    (order.stageTimestamps && (order.stageTimestamps.WAITING_DP || Object.values(order.stageTimestamps)[0])) ||
    order.createdAt ||
    order.deadline
  );
}

interface ProfitAndLossStatementViewProps {
  currentRole: UserRole;
  transactions?: any[];
  orders?: MockOrder[];
}

export const ProfitAndLossStatementView: React.FC<ProfitAndLossStatementViewProps> = ({
  currentRole,
  transactions = [],
  orders = [],
}) => {
  const isCeoOrFinance = ['owner', 'admin'].includes(currentRole);

  // Otomatis tentukan bulan berjalan saat ini sebagai default periode aktif
  const currentRunningMonthLabel = useMemo(() => {
    const now = new Date();
    return `${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  }, []);

  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const now = new Date();
    return `${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  });

  // Hasilkan opsi periode secara dinamis berdasarkan data dan bulan berjalan
  const periodOptions = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonthIdx = now.getMonth();

    const yearMonthSet = new Set<string>();

    // 1. Masukkan 12 bulan di tahun berjalan
    for (let m = 0; m < 12; m++) {
      yearMonthSet.add(`${currentYear}-${String(m).padStart(2, '0')}`);
    }

    // 2. Kumpulkan tahun-bulan dari transaksi aktual
    (transactions || []).forEach((t) => {
      const parsed = parseDateYearMonth(t.date || t.createdAt);
      if (parsed) {
        yearMonthSet.add(`${parsed.year}-${String(parsed.month).padStart(2, '0')}`);
      }
    });

    // 3. Kumpulkan tahun-bulan dari pesanan SPK aktual
    (orders || []).forEach((o) => {
      const oDate = getOrderDate(o);
      const parsed = parseDateYearMonth(oDate);
      if (parsed) {
        yearMonthSet.add(`${parsed.year}-${String(parsed.month).padStart(2, '0')}`);
      }
    });

    const sortedMonths = Array.from(yearMonthSet).sort().reverse();

    const monthlyOptions = sortedMonths.map((ym) => {
      const [yStr, mStr] = ym.split('-');
      const y = parseInt(yStr, 10);
      const m = parseInt(mStr, 10);
      const isCurrent = y === currentYear && m === currentMonthIdx;
      const baseLabel = `${INDONESIAN_MONTHS[m]} ${y}`;
      return {
        value: baseLabel,
        label: isCurrent ? `${baseLabel} (Bulan Berjalan)` : baseLabel,
        isCurrent,
      };
    });

    const quarterOptions = [
      { value: `Kuartal IV ${currentYear} (Okt - Des)`, label: `Kuartal IV ${currentYear} (Okt - Des)` },
      { value: `Kuartal III ${currentYear} (Jul - Sep)`, label: `Kuartal III ${currentYear} (Jul - Sep)` },
      { value: `Kuartal II ${currentYear} (Apr - Jun)`, label: `Kuartal II ${currentYear} (Apr - Jun)` },
      { value: `Kuartal I ${currentYear} (Jan - Mar)`, label: `Kuartal I ${currentYear} (Jan - Mar)` },
    ];

    const summaryOptions = [
      { value: `Tahun Berjalan ${currentYear} (YTD)`, label: `Tahun Berjalan ${currentYear} (YTD)` },
      { value: 'Semua Periode (Akumulasi Total)', label: 'Semua Periode (Akumulasi Total)' },
    ];

    return {
      monthlyOptions,
      quarterOptions,
      summaryOptions,
      currentRunningMonthLabel: `${INDONESIAN_MONTHS[currentMonthIdx]} ${currentYear}`,
    };
  }, [transactions, orders]);

  // FILTER AKTIF: Filter Transaksi dan Pesanan SPK sesuai periode yang dipilih pengguna
  const filteredTransactions = useMemo(() => {
    return (transactions || []).filter((t) => isItemInPeriod(t.date || t.createdAt, selectedPeriod));
  }, [transactions, selectedPeriod]);

  const filteredOrders = useMemo(() => {
    return (orders || []).filter((o) => {
      const oDate = getOrderDate(o);
      return isItemInPeriod(oDate, selectedPeriod);
    });
  }, [orders, selectedPeriod]);

  // Kalkulasi Standar Akuntansi PSAK Dinamis & Real-Time dari Pesanan & Transaksi yang Terfilter
  const financialData = useMemo(() => {
    // 1. PENDAPATAN
    const incomeFromTransactions = filteredTransactions
      .filter((t) => t.type === 'INCOME')
      .reduce((acc, t) => acc + (t.amount || 0), 0);

    const orderGross = filteredOrders.reduce((acc, o) => acc + (o.totalPrice || 0), 0);
    const grossRevenue = incomeFromTransactions > 0 ? incomeFromTransactions : orderGross;
    const discountsAndReturns = filteredOrders.reduce((acc, o) => acc + (o.voucherDiscount || o.discountAmount || 0), 0);
    const netRevenue = Math.max(0, grossRevenue - discountsAndReturns);

    // 2. HPP (Bahan & Maklon) dari transaksi riil bertipe EXPENSE
    const getExpenseByCategory = (keywords: string[]) => {
      return filteredTransactions
        .filter((t) => t.type === 'EXPENSE' && keywords.some((k) => 
          (t.category || '').toLowerCase().includes(k) || (t.description || '').toLowerCase().includes(k)
        ))
        .reduce((acc, t) => acc + (t.amount || 0), 0);
    };

    const rawMaterialsFabric = getExpenseByCategory(['kain', 'bahan baku', 'fleece', 'lacoste', 'drill', 'combed', 'rib']);
    const accessoriesAndTrims = getExpenseByCategory(['aksesoris', 'benang', 'kancing', 'zipper', 'resleting', 'jarum', 'hangtag', 'label']);
    
    // Biaya Makloon Jahit & CMT (Subkontrak Luar)
    const makloonJahit = filteredTransactions
      .filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const text = `${t.category || ''} ${t.description || ''}`.toLowerCase();
        if (['sablon', 'dtf', 'bordir', 'sublim', 'print pres', 'print press', 'percetakan', 'biaya cetak'].some((k) => text.includes(k))) return false;
        return ['maklon jahit', 'makloon jahit', 'cmt jahit', 'sub jahit', 'ongkos jahit', 'jahit maklon', 'maklon', 'makloon', 'cmt'].some((k) => text.includes(k));
      })
      .reduce((acc, t) => acc + (t.amount || 0), 0);

    // Biaya Cetak Sablon DTF, Sublim & Percetakan (Subkontrak Luar)
    const makloonSablon = filteredTransactions
      .filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const text = `${t.category || ''} ${t.description || ''}`.toLowerCase();
        return ['sablon', 'dtf', 'plastisol', 'polyflex', 'film dtf', 'print dtf', 'tinta sablon', 'sublim', 'sublime', 'print pres', 'print press', 'percetakan', 'biaya cetak', 'cetak percetakan'].some((k) => text.includes(k));
      })
      .reduce((acc, t) => acc + (t.amount || 0), 0);

    // Biaya Bordir Komputer (Subkontrak Luar)
    const makloonBordir = filteredTransactions
      .filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const text = `${t.category || ''} ${t.description || ''}`.toLowerCase();
        return ['bordir', 'embroidery', 'tajima', 'stik bordir', 'punching bordir'].some((k) => text.includes(k));
      })
      .reduce((acc, t) => acc + (t.amount || 0), 0);

    // Upah Tenaga Kerja Langsung (Potong Pola & Jahit Internal)
    const directLaborCutSew = filteredTransactions
      .filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const text = `${t.category || ''} ${t.description || ''}`.toLowerCase();
        if (['maklon', 'makloon', 'cmt', 'sablon', 'dtf', 'bordir', 'sublim', 'print pres', 'print press', 'percetakan', 'biaya cetak'].some((k) => text.includes(k))) return false;
        return ['upah', 'borongan', 'ongkos potong', 'tukang potong', 'cutting', 'finishing'].some((k) => text.includes(k));
      })
      .reduce((acc, t) => acc + (t.amount || 0), 0);
    
    const totalHpp = rawMaterialsFabric + accessoriesAndTrims + directLaborCutSew + makloonJahit + makloonSablon + makloonBordir;

    // 3. LABA KOTOR
    const grossProfit = netRevenue - totalHpp;
    const grossMargin = netRevenue > 0 ? ((grossProfit / netRevenue) * 100).toFixed(1) : '0.0';

    // 4. BEBAN OPERASIONAL (OPEX)
    const managementSalaries = getExpenseByCategory(['gaji', 'staf', 'manajemen', 'payroll', 'kasbon']);
    const officeRent = getExpenseByCategory(['sewa', 'kontrakan', 'gedung', 'ruko', 'bangunan']);
    const utilitiesElectricityWater = getExpenseByCategory(['listrik', 'air', 'internet', 'pdam']);
    const marketingAndCommission = getExpenseByCategory(['marketing', 'iklan', 'ads', 'komisi']);
    const machineMaintenance = getExpenseByCategory(['servis', 'mesin', 'pemeliharaan']);
    const officeSuppliesAndDepreciation = filteredTransactions
      .filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const text = `${t.category || ''} ${t.description || ''}`.toLowerCase();
        // Skip sewa / kontrakan agar tidak double counting
        if (['sewa', 'kontrakan', 'gedung'].some((k) => text.includes(k))) return false;
        // Skip gaji, listrik, marketing, servis
        if (['gaji', 'payroll', 'listrik', 'pdam', 'marketing', 'komisi', 'servis mesin'].some((k) => text.includes(k))) return false;
        // Skip HPP (Bahan & Maklon Jahit/Sablon/Bordir)
        if (['kain', 'benang', 'kancing', 'zipper', 'resleting', 'jahit', 'borongan', 'maklon', 'makloon', 'cmt', 'sablon', 'dtf', 'plastisol', 'bordir'].some((k) => text.includes(k))) return false;
        return ['atk', 'kantor', 'packing', 'lakban', 'bensin', 'transport', 'konsumsi', 'lembur', 'makan', 'bbm', 'operasional'].some((k) => text.includes(k));
      })
      .reduce((acc, t) => acc + (t.amount || 0), 0);

    // Hitung seluruh transaksi pengeluaran (EXPENSE) yang ada pada periode ini
    const totalExpensesInPeriod = filteredTransactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((acc, t) => acc + (t.amount || 0), 0);

    const otherIncomeInterest = getExpenseByCategory(['bunga', 'cashback']);
    const bankAdminFees = getExpenseByCategory(['admin bank', 'biaya transfer', 'payment gateway']);

    // Pastikan tidak ada pengeluaran yang hilang/terlewat:
    // Sisa pengeluaran yang belum terklasifikasi dimasukkan secara transparan ke beban operasional umum
    const categorizedSum = totalHpp + managementSalaries + officeRent + utilitiesElectricityWater + marketingAndCommission + machineMaintenance + officeSuppliesAndDepreciation + bankAdminFees;
    const unallocatedExpenses = Math.max(0, totalExpensesInPeriod - categorizedSum);

    const totalOpex = managementSalaries + officeRent + utilitiesElectricityWater + marketingAndCommission + machineMaintenance + officeSuppliesAndDepreciation + unallocatedExpenses;

    // 5. EBITDA
    const ebitda = grossProfit - totalOpex;
    const ebitdaMargin = netRevenue > 0 ? ((ebitda / netRevenue) * 100).toFixed(1) : '0.0';

    // 6. BEBAN NON-OPERASIONAL & PAJAK
    const ebt = ebitda + otherIncomeInterest - bankAdminFees;
    const incomeTaxPphFinal = netRevenue > 0 ? Math.round(netRevenue * 0.005) : 0; // PPh Final UMKM 0.5%
    const netProfit = ebt - incomeTaxPphFinal;
    const netMargin = netRevenue > 0 ? ((netProfit / netRevenue) * 100).toFixed(1) : '0.0';

    return {
      grossRevenue,
      discountsAndReturns,
      netRevenue,
      rawMaterialsFabric,
      accessoriesAndTrims,
      directLaborCutSew,
      makloonJahit,
      makloonSablon,
      makloonBordir,
      subcontractSablonBordir: makloonJahit + makloonSablon + makloonBordir,
      totalHpp,
      grossProfit,
      grossMargin,
      managementSalaries,
      officeRent,
      utilitiesElectricityWater,
      marketingAndCommission,
      machineMaintenance,
      officeSuppliesAndDepreciation: officeSuppliesAndDepreciation + unallocatedExpenses,
      totalOpex,
      ebitda,
      ebitdaMargin,
      otherIncomeInterest,
      bankAdminFees,
      ebt,
      incomeTaxPphFinal,
      netProfit,
      netMargin,
      totalExpensesInPeriod,
    };
  }, [filteredTransactions, filteredOrders]);

  const handlePrintPdf = () => {
    const title = `Laporan_Laba_Rugi_ARMEY_CUSTOM_${(selectedPeriod || '2026').replace(/\s+/g, '_')}`;
    triggerPrintDocument('printable-profit-loss', title);
  };

  if (!isCeoOrFinance) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3 max-w-xl mx-auto my-8">
        <ShieldCheck className="h-10 w-10 text-rose-600 mx-auto" />
        <h3 className="text-base font-black text-rose-950">Akses Laporan Keuangan Terbatas</h3>
        <p className="text-xs text-rose-700">
          Laporan Laba Rugi Komprehensif (PSAK) memuat data rahasia laba bersih dan HPP yang hanya boleh diakses oleh Pak CEO dan Kepala Keuangan.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Bar (Hidden on print) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Laporan Laba Rugi Komprehensif (Standar Akuntansi PSAK)
            </h2>
            <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-0.5">
              Tervalidasi
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Laporan keuangan resmi AL HIJAZ GARMENT menyajikan rincian Omzet, HPP Bahan & Maklon, OPEX, EBITDA, dan Laba Bersih.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Calendar className="h-3.5 w-3.5 text-indigo-600 absolute left-3 pointer-events-none" />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white pl-8 pr-4 py-2 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none cursor-pointer shadow-xs"
            >
              <optgroup label="Bulan Berjalan & Riwayat Bulanan">
                {periodOptions.monthlyOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Kuartal / Triwulan">
                {periodOptions.quarterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Rekap Tahunan & Total">
                {periodOptions.summaryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md transition-all cursor-pointer active:scale-95"
            title="Download atau Cetak Format PDF Resmi"
          >
            <Printer className="h-4 w-4 text-amber-400" />
            <span>Download PDF / Cetak</span>
          </button>
        </div>
      </div>

      {/* Filter Status & Total Rekaman Data Terhitung */}
      <div className="print:hidden flex items-center justify-between flex-wrap gap-2 text-xs bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-3.5 w-3.5 text-indigo-600" />
          <span className="font-bold text-slate-700">Filter Aktif:</span>
          <span className="bg-indigo-100 text-indigo-900 font-black px-2.5 py-0.5 rounded-lg border border-indigo-200">
            {selectedPeriod}
          </span>
          {selectedPeriod === periodOptions.currentRunningMonthLabel && (
            <span className="bg-emerald-100 text-emerald-800 font-black text-[10px] px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Bulan Berjalan
            </span>
          )}
        </div>
        <div className="text-[11px] text-slate-500 font-medium">
          Dihitung dari: <b className="text-slate-900 font-bold">{filteredOrders.length}</b> Pesanan SPK & <b className="text-slate-900 font-bold">{filteredTransactions.length}</b> Transaksi Kas
        </div>
      </div>

      {/* Notifikasi jika periode yang dipilih belum memiliki data transaksi/order */}
      {filteredOrders.length === 0 && filteredTransactions.length === 0 && (
        <div className="print:hidden flex items-center gap-2 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            Belum ada transaksi kas atau pesanan yang tercatat pada periode <b>{selectedPeriod}</b>. Anda dapat memilih bulan lain atau <b>Semua Periode</b> pada filter di atas.
          </span>
        </div>
      )}

      {/* KPI Highlights Bar (Hidden on print) */}
      <div className="print:hidden grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Pendapatan Bersih (Net Revenue)
          </span>
          <p className="text-xl font-black text-slate-900 mt-1">
            {formatRupiah(financialData.netRevenue)}
          </p>
          <span className="text-[10px] text-slate-500 font-medium flex items-center gap-0.5">
            Periode: <b className="text-slate-700 ml-1">{selectedPeriod}</b>
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Laba Kotor (Gross Profit)
          </span>
          <p className="text-xl font-black text-indigo-950 mt-1">
            {formatRupiah(financialData.grossProfit)}
          </p>
          <span className="text-[10px] text-indigo-600 font-semibold">Margin Kotor: {financialData.grossMargin}%</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            EBITDA Operasional
          </span>
          <p className="text-xl font-black text-emerald-700 mt-1">
            {formatRupiah(financialData.ebitda)}
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold">EBITDA Margin: {financialData.ebitdaMargin}%</span>
        </div>

        <div className="rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-500/10 via-white to-emerald-50/40 p-4 shadow-xs">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
            Laba Bersih (Net Profit)
          </span>
          <p className="text-xl font-black text-emerald-900 mt-1">
            {formatRupiah(financialData.netProfit)}
          </p>
          <span className="text-[10px] text-emerald-700 font-black">Net Margin: {financialData.netMargin}%</span>
        </div>
      </div>

      {/* Dokumen Laporan Keuangan Format Standar Akuntansi PSAK (Siap Cetak / Download PDF) */}
      <div id="printable-profit-loss" className="rounded-3xl border border-slate-300/80 bg-white p-6 md:p-10 shadow-lg space-y-6 print:border-none print:shadow-none print:p-0">
        {/* Top Accent Stripe Sesuai Panduan Visual Brand */}
        <div 
          className="h-2 w-full bg-gradient-to-r from-violet-950 via-purple-800 to-indigo-950 -mt-2 mb-3 rounded-full" 
          style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        />

        {/* Kop Surat Resmi AL HIJAZ GARMENT */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <OfficialKopSuratLogo size="md" />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 leading-none">
                AL <span className="text-[#8B5CF6]">HIJAZ</span>
              </h1>
              <p className="text-xs sm:text-[13px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                AL HIJAZ GARMENT
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pabrik Konveksi, Sablon DTF/Plastisol & Bordir Komputer Modern • NPWP: 42.889.120.4-429.000
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs">
            <span className="font-mono text-[10px] text-slate-400 block">DOKUMEN RAHASIA KEUANGAN</span>
            <h3 className="font-black text-slate-900 text-sm">LAPORAN LABA RUGI</h3>
            <span className="font-bold text-slate-600 block">Periode: {selectedPeriod}</span>
            <span className="text-[10px] text-slate-400 font-mono">Standar: PSAK Entitas Manufaktur</span>
          </div>
        </div>

        {/* Tabel Laporan Laba Rugi Komplit */}
        <div className="space-y-4 text-xs font-sans">
          {/* 1. BAGIAN PENDAPATAN */}
          <div className="space-y-1">
            <div className="bg-slate-100 p-2 font-black text-slate-900 uppercase tracking-wider flex justify-between">
              <span>I. PENDAPATAN USAHA (REVENUE)</span>
              <span>JUMLAH (IDR)</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Penjualan Bruto Pakaian & Seragam Custom</span>
              <span className="font-mono">{formatRupiah(financialData.grossRevenue)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-500 italic">
              <span className="pl-4">Dikurangi: Diskon Promo & Retur Bahan Cacat</span>
              <span className="font-mono">({formatRupiah(financialData.discountsAndReturns)})</span>
            </div>
            <div className="px-3 py-1.5 flex justify-between font-black text-slate-900 bg-slate-50 border-t border-slate-200">
              <span className="pl-2">TOTAL PENDAPATAN BERSIH</span>
              <span className="font-mono text-emerald-700">{formatRupiah(financialData.netRevenue)}</span>
            </div>
          </div>

          {/* 2. BAGIAN HARGA POKOK PENJUALAN (HPP) */}
          <div className="space-y-1 pt-2">
            <div className="bg-slate-100 p-2 font-black text-slate-900 uppercase tracking-wider flex justify-between">
              <span>II. HARGA POKOK PENJUALAN (HPP / COGS)</span>
              <span>JUMLAH (IDR)</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Bahan Baku Kain & Rib (Combed, Lacoste, Fleece, Drill)</span>
              <span className="font-mono">{formatRupiah(financialData.rawMaterialsFabric)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Aksesoris, Kancing, Resleting, Benang & Packaging</span>
              <span className="font-mono">{formatRupiah(financialData.accessoriesAndTrims)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Upah Tenaga Kerja Langsung (Potong Pola & Jahit Internal)</span>
              <span className="font-mono">{formatRupiah(financialData.directLaborCutSew)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Makloon Jahit & CMT (Subkontrak Luar)</span>
              <span className="font-mono">{formatRupiah(financialData.makloonJahit)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Cetak Sablon DTF, Sublim & Percetakan (Subkontrak Luar)</span>
              <span className="font-mono">{formatRupiah(financialData.makloonSablon)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Bordir Komputer (Subkontrak Luar)</span>
              <span className="font-mono">{formatRupiah(financialData.makloonBordir)}</span>
            </div>
            <div className="px-3 py-1.5 flex justify-between font-black text-slate-900 bg-slate-50 border-t border-slate-200">
              <span className="pl-2">TOTAL HARGA POKOK PENJUALAN (HPP)</span>
              <span className="font-mono text-rose-700">({formatRupiah(financialData.totalHpp)})</span>
            </div>
          </div>

          {/* 3. LABA KOTOR */}
          <div className="p-3 bg-indigo-50/80 border border-indigo-200 rounded-xl flex justify-between items-center font-black text-sm">
            <span className="text-indigo-950 uppercase">III. LABA KOTOR (GROSS PROFIT) &bull; Margin {financialData.grossMargin}%</span>
            <span className="font-mono text-indigo-950">{formatRupiah(financialData.grossProfit)}</span>
          </div>

          {/* 4. BEBAN OPERASIONAL (OPEX) */}
          <div className="space-y-1 pt-2">
            <div className="bg-slate-100 p-2 font-black text-slate-900 uppercase tracking-wider flex justify-between">
              <span>IV. BEBAN OPERASIONAL & ADMINISTRASI (OPEX)</span>
              <span>JUMLAH (IDR)</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Gaji Staf Kantor, Admin, Desain, & Manajemen</span>
              <span className="font-mono">{formatRupiah(financialData.managementSalaries)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Beban Sewa Kantor & Workshop</span>
              <span className="font-mono">{formatRupiah(financialData.officeRent)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Beban Listrik Pabrik 3 Phase, Air PDAM & Internet Fiber</span>
              <span className="font-mono">{formatRupiah(financialData.utilitiesElectricityWater)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Pemasaran, Iklan Ads, & Komisi Reseller</span>
              <span className="font-mono">{formatRupiah(financialData.marketingAndCommission)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Pemeliharaan & Servis Rutin Mesin Jahit, Sablon & Bordir</span>
              <span className="font-mono">{formatRupiah(financialData.machineMaintenance)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Biaya Operasional, Bensin/Transport, Reimburse, Konsumsi & Perlengkapan</span>
              <span className="font-mono">{formatRupiah(financialData.officeSuppliesAndDepreciation)}</span>
            </div>
            <div className="px-3 py-1.5 flex justify-between font-black text-slate-900 bg-slate-50 border-t border-slate-200">
              <span className="pl-2">TOTAL BEBAN OPERASIONAL (OPEX)</span>
              <span className="font-mono text-rose-700">({formatRupiah(financialData.totalOpex)})</span>
            </div>
          </div>

          {/* 5. EBITDA */}
          <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl flex justify-between items-center font-black text-sm">
            <span className="text-emerald-950 uppercase">V. EBITDA (Laba Sebelum Pajak & Bunga) &bull; Margin {financialData.ebitdaMargin}%</span>
            <span className="font-mono text-emerald-950">{formatRupiah(financialData.ebitda)}</span>
          </div>

          {/* 6. PAJAK & LABA BERSIH AKHIR */}
          <div className="space-y-1 pt-2">
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Pendapatan Bunga Bank / Cashback Suplier Kain</span>
              <span className="font-mono">{formatRupiah(financialData.otherIncomeInterest)}</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-500 italic">
              <span className="pl-4">Biaya Administrasi Bank & Payment Gateway</span>
              <span className="font-mono">({formatRupiah(financialData.bankAdminFees)})</span>
            </div>
            <div className="px-3 py-1 flex justify-between text-slate-700">
              <span className="pl-4">Beban Pajak Penghasilan (PPh Final UMKM / Badan 0.5%)</span>
              <span className="font-mono text-rose-600">({formatRupiah(financialData.incomeTaxPphFinal)})</span>
            </div>
            <div className="p-4 bg-slate-950 text-white rounded-2xl flex justify-between items-center font-black text-base mt-2 shadow-sm">
              <span className="uppercase tracking-tight text-amber-400">VI. LABA BERSIH PERIODE BERJALAN (NET PROFIT)</span>
              <span className="font-mono text-emerald-400 text-lg">{formatRupiah(financialData.netProfit)}</span>
            </div>
          </div>
        </div>

        {/* Tanda Tangan Resmi Otentikasi Laporan Keuangan */}
        <div className="pt-8 border-t border-slate-200 grid grid-cols-2 text-center text-xs">
          <div className="space-y-12">
            <span className="text-slate-500 font-semibold block">Dibuat & Diverifikasi Oleh:</span>
            <div>
              <p className="font-black text-slate-900 underline">{OFFICIAL_SIGNERS.FINANCE.name}</p>
              <span className="text-[11px] text-slate-500 font-medium">{OFFICIAL_SIGNERS.FINANCE.position}</span>
              <span className="text-[10px] text-slate-400 block">{OFFICIAL_SIGNERS.FINANCE.division}</span>
            </div>
          </div>

          <div>
            <span className="text-slate-500 font-semibold block mb-1">Diketahui & Disetujui Oleh:</span>
            <DirectorSignatureBlock allowEdit={true} />
          </div>
        </div>
      </div>
    </div>
  );
};
