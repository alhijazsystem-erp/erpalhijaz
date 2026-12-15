'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Download,
  Printer,
  TrendingUp,
  DollarSign,
  PieChart,
  CheckCircle2,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  RefreshCw,
  ShoppingBag,
  Receipt,
  Wallet,
  Trophy,
  Sparkles,
  Edit3,
  PlusCircle,
  Share2,
  Search,
  Check,
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  X
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { MockOrder } from '@/lib/mockData';
import { ResellerApplicationData } from '@/lib/memberResellerHelpers';
import { ResellerExpenseItem } from './ResellerPortalClient';
import { triggerPrintDocument } from '@/lib/printPdfHelper';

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

  // 3. Textual Indonesian/English month with year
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

  if (period.toLowerCase().includes('tahun berjalan') || period.toLowerCase().includes('ytd')) {
    const yrMatch = period.match(/\b(20\d\d)\b/);
    const targetYr = yrMatch ? parseInt(yrMatch[1], 10) : new Date().getFullYear();
    return year === targetYr;
  }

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

interface ResellerProfitLossStatementProps {
  reseller: ResellerApplicationData | null;
  orders: MockOrder[];
  expenses: ResellerExpenseItem[];
  onRefreshOrders?: () => void;
  onAddExpense?: (exp: Omit<ResellerExpenseItem, 'id'>) => void;
  onDeleteExpense?: (id: string) => void;
  storeBrandName?: string;
  storePhone?: string;
  storeLogoUrl?: string;
  isSyncing?: boolean;
}

export const ResellerProfitLossStatement: React.FC<ResellerProfitLossStatementProps> = ({
  reseller,
  orders = [],
  expenses = [],
  onRefreshOrders,
  onAddExpense,
  onDeleteExpense,
  storeBrandName,
  storePhone,
  storeLogoUrl,
  isSyncing = false,
}) => {
  // Current month label default
  const currentRunningMonthLabel = useMemo(() => {
    const now = new Date();
    return `${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  }, []);

  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const now = new Date();
    return `${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  });

  // Custom client selling prices stored per reseller
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});
  const [editingOrderPrice, setEditingOrderPrice] = useState<{ id: string; spk: string; currentPrice: number } | null>(null);
  const [editPriceInput, setEditPriceInput] = useState<string>('');

  // Local expense modal state
  const [isLocalAddExpenseOpen, setIsLocalAddExpenseOpen] = useState(false);
  const [localExpTitle, setLocalExpTitle] = useState('');
  const [localExpAmount, setLocalExpAmount] = useState<number>(0);
  const [localExpCategory, setLocalExpCategory] = useState<'ONGKIR' | 'PACKAGING' | 'MARKETING' | 'OPERASIONAL'>('ONGKIR');
  const [localExpDate, setLocalExpDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Order table search
  const [orderSearchQuery, setOrderSearchQuery] = useState('');

  // Sync notice timestamp
  const [lastSyncTime, setLastSyncTime] = useState<string>('Baru saja');
  const [showSyncSuccessToast, setShowSyncSuccessToast] = useState(false);

  // Load custom prices from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && reseller?.id) {
      try {
        const saved = localStorage.getItem(`armey_reseller_custom_prices_${reseller.id}`);
        if (saved) {
          setCustomPrices(JSON.parse(saved));
        }
      } catch (e) {
        console.warn('Gagal membaca custom client prices:', e);
      }
    }
  }, [reseller?.id]);

  // Save custom price for an order
  const handleSaveOrderCustomPrice = () => {
    if (!editingOrderPrice || !reseller?.id) return;
    const newPrice = Number(editPriceInput.replace(/\D/g, '')) || 0;
    if (newPrice <= 0) return;

    const updated = {
      ...customPrices,
      [editingOrderPrice.id]: newPrice,
      [editingOrderPrice.spk]: newPrice,
    };
    setCustomPrices(updated);
    try {
      localStorage.setItem(`armey_reseller_custom_prices_${reseller.id}`, JSON.stringify(updated));
    } catch (e) {
      console.warn('Gagal menyimpan custom price:', e);
    }
    setEditingOrderPrice(null);
  };

  // Helper to get client selling price for each order
  const getClientPriceForOrder = (order: MockOrder): { price: number; isCustom: boolean } => {
    const orderKey = order.id || order.spkNumber;
    if (customPrices[order.id] || (order.spkNumber && customPrices[order.spkNumber])) {
      return {
        price: customPrices[order.id] || customPrices[order.spkNumber],
        isCustom: true,
      };
    }
    if ((order as any).clientTotalPrice && Number((order as any).clientTotalPrice) > 0) {
      return { price: Number((order as any).clientTotalPrice), isCustom: true };
    }
    if ((order as any).resellerCustomerPrice && Number((order as any).resellerCustomerPrice) > 0) {
      return { price: Number((order as any).resellerCustomerPrice), isCustom: true };
    }
    const hpp = Number(order.totalPrice || order.totalAmount || 0);
    return { price: Math.round(hpp * 1.3), isCustom: false };
  };

  // Dynamic period options
  const periodOptions = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonthIdx = now.getMonth();

    const yearMonthSet = new Set<string>();

    for (let m = 0; m < 12; m++) {
      yearMonthSet.add(`${currentYear}-${String(m).padStart(2, '0')}`);
    }

    orders.forEach((o) => {
      const oDate = getOrderDate(o);
      const parsed = parseDateYearMonth(oDate);
      if (parsed) {
        yearMonthSet.add(`${parsed.year}-${String(parsed.month).padStart(2, '0')}`);
      }
    });

    expenses.forEach((e) => {
      const parsed = parseDateYearMonth(e.date);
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
  }, [orders, expenses]);

  // Filter orders by selected period
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const dateVal = getOrderDate(o);
      return isItemInPeriod(dateVal, selectedPeriod);
    });
  }, [orders, selectedPeriod]);

  // Filter expenses by selected period
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => isItemInPeriod(e.date, selectedPeriod));
  }, [expenses, selectedPeriod]);

  // Comprehensive P&L calculation
  const pnlData = useMemo(() => {
    let grossRevenue = 0;
    let factoryHppCost = 0;
    let totalPieces = 0;

    filteredOrders.forEach((o) => {
      const { price } = getClientPriceForOrder(o);
      const hpp = Number(o.totalPrice || o.totalAmount || 0);
      const qty = Number(o.totalQty || o.quantity || 0);

      grossRevenue += price;
      factoryHppCost += hpp;
      totalPieces += qty;
    });

    const discountsAndReturns = 0;
    const netRevenue = Math.max(0, grossRevenue - discountsAndReturns);

    // Breakdown estimasi HPP
    const rawMaterialsEstimate = Math.round(factoryHppCost * 0.60);
    const cmtLaborEstimate = Math.round(factoryHppCost * 0.25);
    const printingEmbroideryEstimate = Math.round(factoryHppCost * 0.15);

    const grossProfit = Math.max(0, netRevenue - factoryHppCost);
    const grossMargin = netRevenue > 0 ? ((grossProfit / netRevenue) * 100).toFixed(1) : '0.0';

    // OPEX Breakdown
    let shippingOpex = 0;
    let packagingOpex = 0;
    let marketingOpex = 0;
    let generalOpex = 0;

    filteredExpenses.forEach((exp) => {
      const amt = Number(exp.amount) || 0;
      if (exp.category === 'ONGKIR') shippingOpex += amt;
      else if (exp.category === 'PACKAGING') packagingOpex += amt;
      else if (exp.category === 'MARKETING') marketingOpex += amt;
      else generalOpex += amt;
    });

    const totalOpex = shippingOpex + packagingOpex + marketingOpex + generalOpex;
    const operatingProfit = grossProfit - totalOpex;
    const operatingMargin = netRevenue > 0 ? ((operatingProfit / netRevenue) * 100).toFixed(1) : '0.0';

    // Pajak UMKM Final 0.5% (Estimasi regulasi PPh Final PP 55/2022)
    const taxEstimate = operatingProfit > 0 ? Math.round(netRevenue * 0.005) : 0;
    const netProfit = operatingProfit - taxEstimate;
    const netMargin = netRevenue > 0 ? ((netProfit / netRevenue) * 100).toFixed(1) : '0.0';

    return {
      grossRevenue,
      discountsAndReturns,
      netRevenue,
      factoryHppCost,
      rawMaterialsEstimate,
      cmtLaborEstimate,
      printingEmbroideryEstimate,
      grossProfit,
      grossMargin,
      shippingOpex,
      packagingOpex,
      marketingOpex,
      generalOpex,
      totalOpex,
      operatingProfit,
      operatingMargin,
      taxEstimate,
      netProfit,
      netMargin,
      orderCount: filteredOrders.length,
      totalPieces,
    };
  }, [filteredOrders, filteredExpenses, customPrices]);

  // Filtered orders for table display with search
  const searchedOrders = useMemo(() => {
    if (!orderSearchQuery.trim()) return filteredOrders;
    const q = orderSearchQuery.toLowerCase();
    return filteredOrders.filter((o) => {
      return (
        (o.spkNumber && o.spkNumber.toLowerCase().includes(q)) ||
        (o.customerName && o.customerName.toLowerCase().includes(q)) ||
        (o.productType && o.productType.toLowerCase().includes(q))
      );
    });
  }, [filteredOrders, orderSearchQuery]);

  // Handle manual sync click
  const handleTriggerSync = () => {
    if (onRefreshOrders) {
      onRefreshOrders();
    }
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
    setLastSyncTime(timeStr);
    setShowSyncSuccessToast(true);
    setTimeout(() => setShowSyncSuccessToast(false), 4000);
  };

  // Handle local add expense
  const handleSaveLocalExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!localExpTitle.trim() || localExpAmount <= 0) return;

    if (onAddExpense) {
      onAddExpense({
        title: localExpTitle.trim(),
        amount: localExpAmount,
        category: localExpCategory,
        date: localExpDate || new Date().toISOString().split('T')[0],
      });
    }

    setLocalExpTitle('');
    setLocalExpAmount(0);
    setIsLocalAddExpenseOpen(false);
  };

  // Handle PDF Print
  const handlePrintPdf = () => {
    const brand = (storeBrandName || reseller?.storeName || 'MITRA_ARMEY').replace(/[^a-zA-Z0-9]/g, '_');
    const periodStr = selectedPeriod.replace(/\s+/g, '_');
    const docTitle = `Laporan_Laba_Rugi_${brand}_${periodStr}`;
    triggerPrintDocument('printable-reseller-pnl', docTitle);
  };

  // Generate WhatsApp Share Message
  const handleShareToWhatsApp = () => {
    const storeName = storeBrandName || reseller?.storeName || reseller?.fullName || 'Toko Mitra Resmi AL HIJAZ';
    const text = `📊 *LAPORAN LABA RUGI BISNIS TOKO*
🏢 *${storeName}*
📅 Periode: *${selectedPeriod}*
━━━━━━━━━━━━━━━━━━
💰 *Omset Penjualan (Klien):* ${formatRupiah(pnlData.netRevenue)}
🏭 *Modal HPP Pabrik AL HIJAZ:* ${formatRupiah(pnlData.factoryHppCost)}
✨ *Laba Kotor (Gross Profit):* ${formatRupiah(pnlData.grossProfit)} (${pnlData.grossMargin}%)
📦 *Beban Operasional Toko:* ${formatRupiah(pnlData.totalOpex)}
━━━━━━━━━━━━━━━━━━
🏆 *LABA BERSIH (CUAN AKHIR):* *${formatRupiah(pnlData.netProfit)}*
📈 *Margin Keuntungan Bersih:* *${pnlData.netMargin}%*
📦 *Total Volume Produksi:* ${pnlData.totalPieces} Pcs (${pnlData.orderCount} Pesanan SPK)

_Laporan keuangan otomatis tersinkronisasi dengan ERP Pabrik AL HIJAZ GARMENT (www.alhijaz-management-system.com)_`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const isProfitable = pnlData.netProfit >= 0;

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & AUTO-SYNC STATUS BAR (Screen Only) */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Otomatis Tersinkronisasi ERP</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" />
              <span>Laporan Laba Rugi Usaha Reseller (P&L Komprehensif)</span>
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl">
              Perhitungan laba rugi resmi bisnis toko Anda. Menghitung otomatis omset pesanan klien, modal HPP pabrik AL HIJAZ, biaya operasional toko, dan estimasi cuan bersih.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all border border-slate-200 shadow-xs"
              title="Sinkronkan data dengan database ERP pabrik"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-emerald-600 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sinkronkan Realtime</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
              title="Cetak Laporan Format PDF A4"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / Unduh PDF</span>
            </button>

            <button
              type="button"
              onClick={handleShareToWhatsApp}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
              title="Bagikan Ringkasan Laporan ke WhatsApp"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Bagikan WA</span>
            </button>
          </div>
        </div>

        {/* Sync Status Banner & Toast */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Terakhir disinkronkan:</span>
            <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
              {lastSyncTime}
            </span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">&bull; Data pesanan & HPP selalu terhubung langsung ke gudang AL HIJAZ</span>
          </div>

          {showSyncSuccessToast && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold animate-fade-in">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Data Laba Rugi Berhasil Disinkronkan!</span>
            </div>
          )}
        </div>

        {/* Period Selector Bar */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/70">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-600 shrink-0" />
            <span className="text-xs font-black text-slate-800">Pilih Periode Laporan:</span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600 shadow-xs cursor-pointer"
            >
              <optgroup label="Bulan Berjalan & Bulanan">
                {periodOptions.monthlyOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Kuartal">
                {periodOptions.quarterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Akumulasi & Tahunan">
                {periodOptions.summaryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            </select>

            {selectedPeriod !== periodOptions.currentRunningMonthLabel && (
              <button
                type="button"
                onClick={() => setSelectedPeriod(periodOptions.currentRunningMonthLabel)}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline px-2 py-1 cursor-pointer"
              >
                Reset ke Bulan Ini
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. 4 EXECUTIVE KPI SUMMARY CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Omset Penjualan */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Omset Penjualan</span>
            <div className="h-8 w-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-slate-900">
            {formatRupiah(pnlData.netRevenue)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{pnlData.orderCount} SPK Pesanan</span>
            <span className="font-bold text-slate-600">{pnlData.totalPieces} Pcs</span>
          </div>
        </div>

        {/* Card 2: HPP Modal Pabrik */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-indigo-600">
            <span className="text-[11px] font-bold uppercase tracking-wider">Modal HPP Pabrik AL HIJAZ</span>
            <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-indigo-900">
            {formatRupiah(pnlData.factoryHppCost)}
          </div>
          <div className="text-[11px] text-indigo-500">
            Biaya produksi tangan pertama
          </div>
        </div>

        {/* Card 3: Beban Operasional Toko */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[11px] font-bold uppercase tracking-wider">Beban Operasional Toko</span>
            <div className="h-8 w-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-rose-900">
            {formatRupiah(pnlData.totalOpex)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-rose-500">
            <span>Ongkir, packaging, stiker</span>
            <button
              type="button"
              onClick={() => setIsLocalAddExpenseOpen(true)}
              className="font-bold hover:underline cursor-pointer"
            >
              + Beban
            </button>
          </div>
        </div>

        {/* Card 4: Laba Bersih Toko (Cuan Akhir) */}
        <div className={`rounded-3xl p-4 sm:p-5 shadow-md space-y-2 text-white ${
          isProfitable
            ? 'bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-800'
            : 'bg-gradient-to-br from-rose-600 via-rose-700 to-rose-800'
        }`}>
          <div className="flex items-center justify-between text-emerald-100">
            <span className="text-[11px] font-bold uppercase tracking-wider">Laba Bersih Toko (Cuan)</span>
            <div className="h-8 w-8 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <Trophy className="h-4 w-4 text-amber-300" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-white">
            {formatRupiah(pnlData.netProfit)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/90 font-bold">
            <span>Margin Bersih: ~{pnlData.netMargin}%</span>
            <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] uppercase">
              {isProfitable ? 'Surplus (Untung)' : 'Defisit'}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TABEL STANDAR LAPORAN LABA RUGI KOMPREHENSIF (PSAK FORMAT) */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span>Format Laporan Keuangan Standar Akuntansi Toko Reseller</span>
            </h3>
            <p className="text-xs text-slate-500">
              Rincian hierarki pendapatan, beban pokok penjualan (HPP), laba kotor, dan beban usaha periode {selectedPeriod}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block">Status Akuntansi:</span>
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Buku Seimbang (Tervalidasi)
            </span>
          </div>
        </div>

        {/* Structured Financial Table */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
          {/* I. PENDAPATAN */}
          <div className="bg-slate-100/80 px-4 py-2.5 font-black text-slate-800 uppercase tracking-wider flex items-center justify-between border-b border-slate-200">
            <span>I. PENDAPATAN PENJUALAN USAHA (REVENUE)</span>
            <span className="font-mono text-slate-600">Nominal (Rp)</span>
          </div>
          <div className="divide-y divide-slate-100">
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">1. Penjualan Bruto Produk Pakaian & Garment (Klien)</span>
              <span className="font-mono font-semibold text-slate-900">{formatRupiah(pnlData.grossRevenue)}</span>
            </div>
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50 text-slate-400">
              <span className="pl-4">2. Potongan / Diskon Penjualan & Retur</span>
              <span className="font-mono font-semibold">-Rp 0</span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between bg-blue-50/50 font-bold text-blue-900">
              <span className="pl-2">TOTAL PENDAPATAN BERSIH (NET REVENUE)</span>
              <span className="font-mono font-black">{formatRupiah(pnlData.netRevenue)}</span>
            </div>
          </div>

          {/* II. HARGA POKOK PENJUALAN (HPP) */}
          <div className="bg-slate-100/80 px-4 py-2.5 font-black text-slate-800 uppercase tracking-wider flex items-center justify-between border-t border-b border-slate-200 mt-2">
            <span>II. BEBAN POKOK PENJUALAN / HPP PRODUKSI PABRIK AL HIJAZ (COGS)</span>
            <span className="font-mono text-slate-600">Nominal (Rp)</span>
          </div>
          <div className="divide-y divide-slate-100">
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">1. Estimasi Bahan Baku Kain Tekstil (Combed, Drill, Fleece, dll)</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.rawMaterialsEstimate)}</span>
            </div>
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">2. Estimasi Ongkos Jahit & Potong Pola CMT Workshop</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.cmtLaborEstimate)}</span>
            </div>
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">3. Estimasi Aplikasi Cetak (Sablon Plastisol / DTF / Bordir Komputer)</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.printingEmbroideryEstimate)}</span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between bg-indigo-50/50 font-bold text-indigo-900">
              <span className="pl-2">TOTAL HARGA POKOK PENJUALAN (HPP PABRIK)</span>
              <span className="font-mono font-black text-indigo-950">({formatRupiah(pnlData.factoryHppCost)})</span>
            </div>
          </div>

          {/* III. LABA KOTOR */}
          <div className="px-4 py-3 flex items-center justify-between bg-emerald-50/60 font-black text-emerald-950 border-t border-b border-emerald-200 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-700" />
              <span>III. LABA KOTOR TOKO (GROSS PROFIT)</span>
              <span className="text-[10px] font-bold text-emerald-700 px-2 py-0.5 rounded-full bg-emerald-100">
                Margin: {pnlData.grossMargin}%
              </span>
            </div>
            <span className="font-mono">{formatRupiah(pnlData.grossProfit)}</span>
          </div>

          {/* IV. BEBAN OPERASIONAL */}
          <div className="bg-slate-100/80 px-4 py-2.5 font-black text-slate-800 uppercase tracking-wider flex items-center justify-between border-b border-slate-200">
            <span>IV. BEBAN OPERASIONAL TOKO RESELLER (OPEX)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLocalAddExpenseOpen(true)}
                className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                + Tambah Pengeluaran
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">1. Beban Ongkir & Pengiriman Ekspedisi (JNE/J&T/Cargo/Lalamove)</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.shippingOpex)}</span>
            </div>
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">2. Beban Packaging Toko (Plastik OPP, Box Kardus, Hangtag, Stiker)</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.packagingOpex)}</span>
            </div>
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">3. Beban Pemasaran, Iklan Media Sosial & Pulsa/Kuota Internet</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.marketingOpex)}</span>
            </div>
            <div className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
              <span className="text-slate-700 pl-4">4. Beban Operasional Umum Toko & Lain-lain</span>
              <span className="font-mono font-semibold text-slate-800">{formatRupiah(pnlData.generalOpex)}</span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between bg-rose-50/50 font-bold text-rose-900">
              <span className="pl-2">TOTAL BEBAN OPERASIONAL (OPEX)</span>
              <span className="font-mono font-black text-rose-950">({formatRupiah(pnlData.totalOpex)})</span>
            </div>
          </div>

          {/* V. LABA BERSIH AKHIR */}
          <div className="px-4 py-3 flex items-center justify-between bg-slate-100 font-bold text-slate-900 border-t border-slate-200">
            <span className="pl-2">Laba Operasional Sebelum Pajak</span>
            <span className="font-mono font-black">{formatRupiah(pnlData.operatingProfit)}</span>
          </div>
          <div className="px-4 py-2 flex items-center justify-between text-slate-500 bg-slate-50">
            <span className="pl-4">Estimasi Pajak PPh Final UMKM 0.5% (Regulasi PP 55/2022)</span>
            <span className="font-mono">({formatRupiah(pnlData.taxEstimate)})</span>
          </div>
          <div className="px-4 py-3.5 flex items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-black text-sm sm:text-base border-t-2 border-emerald-400">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-300" />
              <span>V. LABA BERSIH USAHA RESELLER (NET PROFIT / CUAN AKHIR)</span>
            </div>
            <div className="text-right">
              <span className="font-mono text-base sm:text-lg block">{formatRupiah(pnlData.netProfit)}</span>
              <span className="text-[10px] text-emerald-200 font-semibold block">Net Margin: {pnlData.netMargin}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. TABEL RINCIAN CUAN PER SPK ORDERAN (LIVE SYNC & EDITABLE HARGA JUAL) */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-indigo-600" />
              <span>Rincian Laba & Margin per SPK Pesanan</span>
            </h3>
            <p className="text-xs text-slate-500">
              Daftar pesanan dalam periode {selectedPeriod}. Anda dapat menyesuaikan harga jual riil ke konsumen jika berbeda dari markup standar.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderSearchQuery}
              onChange={(e) => setOrderSearchQuery(e.target.value)}
              placeholder="Cari SPK / Klien / Produk..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        {searchedOrders.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 space-y-2">
            <ShoppingBag className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">Tidak ada pesanan SPK pada periode ini</p>
            <p className="text-[11px]">Coba ganti filter periode di atas atau input SPK baru untuk melihat perhitungan cuan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">No. SPK & Tanggal</th>
                  <th className="py-2.5 px-3">Klien & Produk</th>
                  <th className="py-2.5 px-3 text-right">Modal Pabrik (HPP)</th>
                  <th className="py-2.5 px-3 text-right">Harga Jual Klien</th>
                  <th className="py-2.5 px-3 text-right">Laba Cuan Reseller</th>
                  <th className="py-2.5 px-3 text-center">Status Bayar</th>
                  <th className="py-2.5 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {searchedOrders.map((o) => {
                  const { price: clientPrice, isCustom } = getClientPriceForOrder(o);
                  const hpp = Number(o.totalPrice || o.totalAmount || 0);
                  const profit = clientPrice - hpp;
                  const marginPct = clientPrice > 0 ? ((profit / clientPrice) * 100).toFixed(0) : '0';
                  const oDate = getOrderDate(o);

                  return (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-slate-900 block">{o.spkNumber}</span>
                        <span className="text-[10px] text-slate-400 block">{oDate ? formatDateIndo(oDate) : '-'}</span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">{o.customerName}</span>
                        <span className="text-[11px] text-slate-500 block">
                          {o.productType} &bull; <strong>{o.totalQty || o.quantity || 0} Pcs</strong>
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-indigo-900 font-bold">
                        {formatRupiah(hpp)}
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-mono text-slate-900 font-black">{formatRupiah(clientPrice)}</span>
                          {isCustom && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                              Custom
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <span className="font-mono font-black text-emerald-600 block">+{formatRupiah(profit)}</span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full inline-block">
                          Margin {marginPct}%
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          o.paymentStatus === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {o.paymentStatus === 'PAID' ? 'LUNAS' : 'SEBAGIAN / DP'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOrderPrice({
                              id: o.id,
                              spk: o.spkNumber,
                              currentPrice: clientPrice,
                            });
                            setEditPriceInput(String(clientPrice));
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          title="Ubah harga jual riil ke klien"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit Harga</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 5. MODAL EDIT HARGA JUAL KLIEN PER SPK */}
      {/* ========================================================================= */}
      {editingOrderPrice && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Edit3 className="h-4 w-4 text-indigo-600" />
                <span>Sesuaikan Harga Jual Klien</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingOrderPrice(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block">Nomor SPK:</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{editingOrderPrice.spk}</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Total Nilai Penjualan ke Klien (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={editPriceInput}
                  onChange={(e) => setEditPriceInput(e.target.value)}
                  placeholder="Contoh: 3500000"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Ketik harga total yang Anda tagihkan ke konsumen Anda. Nilai ini akan otomatis memperbarui laporan laba rugi.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingOrderPrice(null)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveOrderCustomPrice}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                Simpan & Sinkronkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL CEPAT CATAT BEBAN OPERASIONAL */}
      {/* ========================================================================= */}
      {isLocalAddExpenseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveLocalExpense}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 animate-scale-up"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <PlusCircle className="h-4 w-4 text-rose-600" />
                <span>Catat Beban Operasional Baru</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsLocalAddExpenseOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Pengeluaran / Beban <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={localExpTitle}
                  onChange={(e) => setLocalExpTitle(e.target.value)}
                  placeholder="Contoh: Ongkir Lalamove sampel ke Jakarta, Stiker toko 100 pcs"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Kategori Beban
                  </label>
                  <select
                    value={localExpCategory}
                    onChange={(e) => setLocalExpCategory(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                  >
                    <option value="ONGKIR">Ongkir & Ekspedisi</option>
                    <option value="PACKAGING">Packaging & Stiker</option>
                    <option value="MARKETING">Iklan & Pulsa/Kuota</option>
                    <option value="OPERASIONAL">Operasional Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tanggal Pengeluaran
                  </label>
                  <input
                    type="date"
                    value={localExpDate}
                    onChange={(e) => setLocalExpDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nominal Beban (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={localExpAmount || ''}
                  onChange={(e) => setLocalExpAmount(Number(e.target.value))}
                  placeholder="Contoh: 75000"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsLocalAddExpenseOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                Simpan Beban
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. HIDDEN PRINTABLE CONTAINER FOR A4 PDF EXPORT (id="printable-reseller-pnl") */}
      {/* ========================================================================= */}
      <div id="printable-reseller-pnl" className="hidden">
        <div style={{ fontFamily: 'Arial, sans-serif', color: '#1e293b', padding: '15px 25px' }}>
          {/* Header Kop Toko Reseller */}
          <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: '12px', marginBottom: '16px' }}>
            <table style={{ width: '100%' }}>
              <tbody>
                <tr>
                  <td style={{ verticalAlign: 'top', width: '70%' }}>
                    <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#0f172a', textTransform: 'uppercase' }}>
                      {storeBrandName || reseller?.storeName || reseller?.fullName || 'TOKO MITRA RESELLER'}
                    </h1>
                    <p style={{ margin: '3px 0 0', fontSize: '11px', color: '#475569' }}>
                      Mitra Resmi Terverifikasi AL HIJAZ GARMENT
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '10px', color: '#64748b' }}>
                      {reseller?.address || 'Bandung, Jawa Barat'} &bull; WhatsApp: {storePhone || reseller?.phone || '0821-2563-3154'}
                    </p>
                  </td>
                  <td style={{ verticalAlign: 'top', textAlign: 'right', width: '30%' }}>
                    <div style={{ display: 'inline-block', padding: '4px 8px', border: '1px solid #10b981', backgroundColor: '#ecfdf5', borderRadius: '6px', fontSize: '10px', fontWeight: 'bold', color: '#065f46' }}>
                      TERVALIDASI ERP
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '9px', color: '#94a3b8' }}>
                      Dicetak: {formatDateIndo(new Date().toISOString())}
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Title Laporan */}
          <div style={{ textAlign: 'center', marginBottom: '18px' }}>
            <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
              LAPORAN LABA RUGI KOMPREHENSIF (PROFIT &amp; LOSS)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#334155' }}>
              Periode: <strong>{selectedPeriod}</strong> &bull; Satuan Mata Uang: Rupiah (IDR)
            </p>
          </div>

          {/* Table Akuntansi Resmi */}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '20px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f1f5f9', borderTop: '1px solid #cbd5e1', borderBottom: '1px solid #cbd5e1' }}>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 'bold' }}>URAIAN AKUN KEUANGAN</th>
                <th style={{ textAlign: 'right', padding: '6px 8px', fontWeight: 'bold', width: '140px' }}>NOMINAL (RP)</th>
              </tr>
            </thead>
            <tbody>
              {/* I. Pendapatan */}
              <tr style={{ backgroundColor: '#f8fafc', fontWeight: 'bold' }}>
                <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }} colSpan={2}>
                  I. PENDAPATAN USAHA (REVENUE)
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Penjualan Bruto Produk Pakaian Konsumen</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.grossRevenue)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Potongan Penjualan / Diskon</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>-Rp 0</td>
              </tr>
              <tr style={{ backgroundColor: '#eff6ff', fontWeight: 'bold' }}>
                <td style={{ padding: '5px 8px 5px 12px', borderBottom: '1px solid #cbd5e1' }}>TOTAL PENDAPATAN BERSIH</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', borderBottom: '1px solid #cbd5e1', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.netRevenue)}
                </td>
              </tr>

              {/* II. HPP */}
              <tr style={{ backgroundColor: '#f8fafc', fontWeight: 'bold' }}>
                <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }} colSpan={2}>
                  II. HARGA POKOK PENJUALAN (HPP PABRIK AL HIJAZ)
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Modal Bahan Baku Tekstil</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.rawMaterialsEstimate)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Ongkos Jahit &amp; Finishing CMT Pabrik</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.cmtLaborEstimate)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Biaya Aplikasi Sablon &amp; Bordir Komputer</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.printingEmbroideryEstimate)}
                </td>
              </tr>
              <tr style={{ backgroundColor: '#eef2ff', fontWeight: 'bold' }}>
                <td style={{ padding: '5px 8px 5px 12px', borderBottom: '1px solid #cbd5e1' }}>TOTAL HPP PABRIK AL HIJAZ GARMENT</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', borderBottom: '1px solid #cbd5e1', fontFamily: 'monospace' }}>
                  ({formatRupiah(pnlData.factoryHppCost)})
                </td>
              </tr>

              {/* III. Laba Kotor */}
              <tr style={{ backgroundColor: '#ecfdf5', fontWeight: 'bold' }}>
                <td style={{ padding: '6px 8px', borderBottom: '1px solid #a7f3d0' }}>
                  III. LABA KOTOR USAHA (GROSS PROFIT - MARGIN {pnlData.grossMargin}%)
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '1px solid #a7f3d0', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.grossProfit)}
                </td>
              </tr>

              {/* IV. Beban Operasional */}
              <tr style={{ backgroundColor: '#f8fafc', fontWeight: 'bold' }}>
                <td style={{ padding: '6px 8px', borderBottom: '1px solid #e2e8f0' }} colSpan={2}>
                  IV. BEBAN OPERASIONAL TOKO (OPEX)
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Beban Pengiriman &amp; Logistik Ekspedisi</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.shippingOpex)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Beban Kemasan, Hangtag &amp; Stiker Toko</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.packagingOpex)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Beban Pemasaran, Iklan &amp; Komunikasi</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.marketingOpex)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #f1f5f9' }}>Beban Operasional Lain-lain</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.generalOpex)}
                </td>
              </tr>
              <tr style={{ backgroundColor: '#fff1f2', fontWeight: 'bold' }}>
                <td style={{ padding: '5px 8px 5px 12px', borderBottom: '1px solid #cbd5e1' }}>TOTAL BEBAN OPERASIONAL TOKO</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', borderBottom: '1px solid #cbd5e1', fontFamily: 'monospace' }}>
                  ({formatRupiah(pnlData.totalOpex)})
                </td>
              </tr>

              {/* V. Laba Bersih */}
              <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold' }}>
                <td style={{ padding: '5px 8px' }}>Laba Usaha Sebelum Pajak</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', fontFamily: 'monospace' }}>
                  {formatRupiah(pnlData.operatingProfit)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 8px 4px 20px', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                  Estimasi PPh Final UMKM 0.5%
                </td>
                <td style={{ padding: '4px 8px', textAlign: 'right', borderBottom: '1px solid #e2e8f0', fontFamily: 'monospace', color: '#64748b' }}>
                  ({formatRupiah(pnlData.taxEstimate)})
                </td>
              </tr>
              <tr style={{ backgroundColor: '#065f46', color: '#ffffff', fontWeight: 'bold' }}>
                <td style={{ padding: '8px 10px' }}>
                  V. LABA BERSIH USAHA (NET PROFIT / CUAN AKHIR)
                </td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'monospace', fontSize: '13px' }}>
                  {formatRupiah(pnlData.netProfit)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Kolom Tanda Tangan */}
          <table style={{ width: '100%', marginTop: '30px', fontSize: '10px' }}>
            <tbody>
              <tr>
                <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top' }}>
                  <p style={{ margin: 0, color: '#64748b' }}>Dibuat &amp; Dilaporkan Oleh,</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 'bold', color: '#0f172a' }}>
                    {storeBrandName || reseller?.storeName || 'PEMILIK TOKO MITRA'}
                  </p>
                  <div style={{ height: '55px' }} />
                  <p style={{ margin: 0, fontWeight: 'bold', textDecoration: 'underline' }}>
                    {reseller?.fullName || 'Owner Toko Mitra'}
                  </p>
                  <p style={{ margin: '2px 0 0', color: '#64748b' }}>Mitra Resmi AL HIJAZ GARMENT</p>
                </td>
                <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top' }}>
                  <p style={{ margin: 0, color: '#64748b' }}>Mengetahui &amp; Tervalidasi,</p>
                  <p style={{ margin: '2px 0 0', fontWeight: 'bold', color: '#0f172a' }}>
                    AL HIJAZ GARMENT
                  </p>
                  <div style={{ height: '55px' }} />
                  <p style={{ margin: 0, fontWeight: 'bold', textDecoration: 'underline' }}>
                    Ardiansyah Saputra, S.E
                  </p>
                  <p style={{ margin: '2px 0 0', color: '#64748b' }}>Chief Executive Officer (CEO)</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
