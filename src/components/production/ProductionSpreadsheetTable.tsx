'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Table, 
  Search, 
  Plus, 
  Copy, 
  Check, 
  Truck, 
  Package,
  FileSpreadsheet,
  ChevronDown,
  Calendar,
  Eye,
  X,
  Shirt,
  ExternalLink,
  Target,
  Printer,
  Zap,
  Layers,
  Edit3,
  TrendingUp,
  CheckCircle2,
  Boxes,
  Sparkles,
  Flame,
  Image as ImageIcon
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';
import { RELAY_STATIONS } from '@/components/workflow/DepartmentRelayPipeline';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { getProductionCategory, ProductionCategory } from '@/lib/productCategory';

export { getProductionCategory };
export type { ProductionCategory };

interface ProductionSpreadsheetTableProps {
  orders: MockOrder[];
  titlePrefix?: string;
  subtitle?: string;
  isResellerPortal?: boolean;
  onViewSpk?: (order: MockOrder) => void;
  onAdvanceRelay?: (orderId: string, nextStage: WorkflowStage, notice?: string) => void;
  onUpdateResi?: (orderId: string, courier: string, trackingNumber: string) => void;
  onOpenNewOrder?: () => void;
  onOpenRelay?: () => void;
  onOpenCalendar?: () => void;
}

export interface SpreadsheetRowItem {
  id: string;
  spkNumber: string;
  projectName: string;
  customerName: string;
  totalQty: number;
  category: ProductionCategory;
  dateRange: string;
  deadline: string;
  stageLabel: string;
  stageKey: WorkflowStage | string;
  stageColor: 'amber' | 'yellow' | 'purple' | 'teal' | 'blue' | 'rose' | 'emerald' | 'slate';
  orderStatus: 'Normal' | 'Urgent';
  prodStatus: 'Sedang berlangsung' | 'Selesai' | 'Tertunda';
  progressPercent: number;
  paymentStatus: 'Sudah DP' | 'Lunas' | 'Belum Bayar';
  salesPerson: string;
  trackingNumber: string;
  courier: string;
  mockupUrl?: string;
  originalOrder: MockOrder;
}

const MONTH_NAMES = [
  { value: 'ALL', label: 'Semua Bulan' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

export const ProductionSpreadsheetTable: React.FC<ProductionSpreadsheetTableProps> = ({
  orders,
  titlePrefix,
  subtitle,
  isResellerPortal,
  onViewSpk,
  onAdvanceRelay,
  onUpdateResi,
  onOpenNewOrder,
  onOpenRelay,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'BERLANGSUNG' | 'URGENT' | 'SELESAI'>('ALL');
  const [copiedResi, setCopiedResi] = useState<string | null>(null);

  // Filter Bulan & Tahun (Default sesuai bulan & tahun berjalan saat ini)
  const now = new Date();
  const currentMonthStr = String(now.getMonth() + 1);
  const currentYearStr = String(now.getFullYear());

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [selectedYear, setSelectedYear] = useState<string>(currentYearStr);

  // Filter Kategori Produk: Semua, Konveksi, Percetakan, Sublim
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'KONVEKSI' | 'PERCETAKAN' | 'SUBLIME'>('ALL');

  // Target Produksi Bulanan (Bisa diatur & disimpan di localStorage)
  const [monthlyTarget, setMonthlyTarget] = useState<number>(2000);
  const [isEditingTarget, setIsEditingTarget] = useState<boolean>(false);
  const [inputTarget, setInputTarget] = useState<string>('2000');

  useEffect(() => {
    try {
      const storageKey = isResellerPortal
        ? `armey_reseller_target_${selectedYear}_${selectedMonth}`
        : `armey_production_target_${selectedYear}_${selectedMonth}`;
      const defaultTarget = isResellerPortal ? 100 : 2000;
      const saved = localStorage.getItem(storageKey);
      if (saved && !isNaN(Number(saved)) && Number(saved) > 0) {
        setMonthlyTarget(Number(saved));
        setInputTarget(saved);
      } else {
        setMonthlyTarget(defaultTarget);
        setInputTarget(String(defaultTarget));
      }
    } catch {
      const defaultTarget = isResellerPortal ? 100 : 2000;
      setMonthlyTarget(defaultTarget);
      setInputTarget(String(defaultTarget));
    }
  }, [selectedMonth, selectedYear, isResellerPortal]);

  const handleSaveTarget = () => {
    const val = parseInt(inputTarget, 10);
    if (!isNaN(val) && val > 0) {
      setMonthlyTarget(val);
      try {
        const storageKey = isResellerPortal
          ? `armey_reseller_target_${selectedYear}_${selectedMonth}`
          : `armey_production_target_${selectedYear}_${selectedMonth}`;
        localStorage.setItem(storageKey, String(val));
      } catch {}
      setIsEditingTarget(false);
    }
  };

  // Modal Preview Mockup Zoom
  const [previewMockup, setPreviewMockup] = useState<{ url: string; title: string } | null>(null);

  // Modal Editing Resi Cepat
  const [editingResiRow, setEditingResiRow] = useState<SpreadsheetRowItem | null>(null);
  const [inputCourier, setInputCourier] = useState('JNE');
  const [inputTrackingNumber, setInputTrackingNumber] = useState('');

  // Sinkronisasi status lokal dengan Rantai Estafet secara real-time
  const [localOverrides, setLocalOverrides] = useState<Record<string, Partial<MockOrder>>>({});

  useEffect(() => {
    const handler = () => {
      try {
        const stored = localStorage.getItem('armey_orders_status_override');
        if (stored) setLocalOverrides(JSON.parse(stored));
      } catch {}
    };
    window.addEventListener('storage', handler);
    window.addEventListener('armey_order_updated', handler);
    handler();
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('armey_order_updated', handler);
    };
  }, []);

  // Judul Dinamis berdasarkan filter Bulan & Tahun
  const dynamicTitle = useMemo(() => {
    const prefix = titlePrefix || 'PROGRES PRODUKSI AL HIJAZ GARMENT';
    const monthObj = MONTH_NAMES.find((m) => m.value === selectedMonth);
    if (selectedMonth === 'ALL' && selectedYear === 'ALL') {
      return `${prefix} - SEMUA PERIODE`;
    }
    if (selectedMonth === 'ALL') {
      return `${prefix} - TAHUN ${selectedYear}`;
    }
    const monthLabel = monthObj ? monthObj.label.toUpperCase() : '';
    if (selectedYear === 'ALL') {
      return `${prefix} - BULAN ${monthLabel}`;
    }
    return `${prefix} PERIODE BULAN ${monthLabel} ${selectedYear}`;
  }, [selectedMonth, selectedYear, titlePrefix]);

  // 100% MURNI BERSUMBER DARI DATA ORDER YANG DIINPUT DI SISTEM ERP & TERSINKRON DENGAN RANTAI ESTAFET
  const liveRows: SpreadsheetRowItem[] = useMemo(() => {
    return (orders || []).map((o, idx) => {
      const ov = localOverrides[o.id] || (o.spkNumber ? localOverrides[o.spkNumber] : null) || {};
      const effectiveOrder: MockOrder = {
        ...o,
        ...ov,
        productionStatus: ov.productionStatus || o.productionStatus,
      };

      let percent = 20;
      let stageLabel = 'Antrean Order';
      let stageColor: SpreadsheetRowItem['stageColor'] = 'slate';
      let prodStatus: SpreadsheetRowItem['prodStatus'] = 'Sedang berlangsung';

      const category = getProductionCategory(effectiveOrder);

      // Sinkronisasi akurat alur produksi: Khusus PERCETAKAN memakai alur streamlined (Desain ACC -> Proses Produksi -> Pelunasan -> Kirim)
      if (category === 'PERCETAKAN') {
        switch (effectiveOrder.productionStatus) {
          case 'WAITING_DP':
            percent = 15;
            stageLabel = '01. Marketing & DP';
            stageColor = 'slate';
            break;
          case 'WAITING_DESIGN':
            percent = 30;
            stageLabel = '02. Desain Grafis';
            stageColor = 'yellow';
            break;
          case 'WAITING_APPROVAL':
            percent = 40;
            stageLabel = '02. Menunggu ACC Konsumen';
            stageColor = 'yellow';
            break;
          case 'APPLICATION':
          case 'WAITING_PURCHASING':
          case 'CUTTING':
          case 'SEWING':
          case 'QC_PACKING':
            percent = 70;
            stageLabel = '03. Proses Produksi Percetakan';
            stageColor = 'purple';
            break;
          case 'WAITING_FINAL_PAYMENT':
            percent = 90;
            stageLabel = '04. Pelunasan';
            stageColor = 'teal';
            break;
          case 'WAITING_SHIPPING':
            percent = 98;
            stageLabel = '05. Ekspedisi & Kirim';
            stageColor = 'teal';
            break;
          case 'COMPLETED':
            percent = 100;
            stageLabel = '06. Selesai (Terkirim)';
            stageColor = 'emerald';
            prodStatus = 'Selesai';
            break;
          default:
            percent = 50;
            stageLabel = effectiveOrder.productionStatus || 'Proses Produksi Percetakan';
            stageColor = 'blue';
        }
      } else {
        // Sinkronisasi akurat 100% dengan 9 Stasiun Rantai Estafet Workshop AL HIJAZ GARMENT (Pakaian Konveksi & Sublim)
        switch (effectiveOrder.productionStatus) {
          case 'WAITING_DP':
            percent = 10;
            stageLabel = '01. Marketing & DP';
            stageColor = 'slate';
            break;
          case 'WAITING_DESIGN':
            percent = 20;
            stageLabel = '02. Desain Grafis';
            stageColor = 'yellow';
            break;
          case 'WAITING_APPROVAL':
            percent = 25;
            stageLabel = '02. Menunggu ACC SPK';
            stageColor = 'yellow';
            break;
          case 'WAITING_PURCHASING':
            percent = 35;
            stageLabel = '03. Purchasing (Bahan)';
            stageColor = 'amber';
            break;
          case 'CUTTING':
            percent = 45;
            stageLabel = '04. Meja Potong';
            stageColor = 'amber';
            break;
          case 'APPLICATION':
            percent = 60;
            stageLabel = '05. Sablon / Bordir';
            stageColor = 'purple';
            break;
          case 'SEWING':
            percent = 75;
            stageLabel = '06. Operator Jahit';
            stageColor = 'blue';
            break;
          case 'QC_PACKING':
            percent = 88;
            stageLabel = '07. QC & Finishing';
            stageColor = 'rose';
            break;
          case 'WAITING_FINAL_PAYMENT':
            percent = 94;
            stageLabel = '08. Pelunasan';
            stageColor = 'teal';
            break;
          case 'WAITING_SHIPPING':
            percent = 98;
            stageLabel = '09. Ekspedisi & Kirim';
            stageColor = 'teal';
            break;
          case 'COMPLETED':
            percent = 100;
            stageLabel = '10. Selesai (Terkirim)';
            stageColor = 'emerald';
            prodStatus = 'Selesai';
            break;
          default:
            percent = 20;
            stageLabel = effectiveOrder.productionStatus || 'Dalam Pengerjaan';
            stageColor = 'blue';
        }
      }

      const daysDiff = Math.ceil(
        (new Date(effectiveOrder.deadline || new Date()).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );
      const isUrgent = daysDiff <= 3 && effectiveOrder.productionStatus !== 'COMPLETED';

      const dateStr = effectiveOrder.orderDate 
        ? `${effectiveOrder.orderDate} → ${effectiveOrder.deadline}` 
        : effectiveOrder.deadline || 'Sesuai SPK';

      const trackingNum = effectiveOrder.shippingTrackingNumber || effectiveOrder.trackingNumber || '';
      const mockupUrl = effectiveOrder.mockupUrl || effectiveOrder.designUrl || (effectiveOrder as any).mockupPreviewUrl || '';

      return {
        id: effectiveOrder.id,
        spkNumber: effectiveOrder.spkNumber || `#${300 + idx}`,
        projectName: (effectiveOrder.modelName || effectiveOrder.productType || 'Custom Order').toUpperCase(),
        customerName: effectiveOrder.customerName || 'Konsumen AL HIJAZ',
        totalQty: Number(effectiveOrder.totalQty) || 1,
        category: getProductionCategory(effectiveOrder),
        dateRange: dateStr,
        deadline: effectiveOrder.deadline || '',
        stageLabel,
        stageKey: effectiveOrder.productionStatus,
        stageColor,
        orderStatus: isUrgent ? 'Urgent' : 'Normal',
        prodStatus,
        progressPercent: percent,
        paymentStatus: effectiveOrder.paymentStatus === 'PAID' ? 'Lunas' : effectiveOrder.paymentStatus === 'DP_PAID' ? 'Sudah DP' : 'Belum Bayar',
        salesPerson: effectiveOrder.salesPerson || 'Sales AL HIJAZ',
        trackingNumber: trackingNum,
        courier: effectiveOrder.shippingCourier || effectiveOrder.courier || 'JNE',
        mockupUrl,
        originalOrder: effectiveOrder,
      };
    });
  }, [orders, localOverrides]);

  // 1. Seluruh pesanan dalam periode Bulan & Tahun yang dipilih (sebelum filter kategori & status)
  const periodRows = useMemo(() => {
    return liveRows.filter((row) => {
      if (selectedMonth === 'ALL' && selectedYear === 'ALL') return true;

      // 1. Cek pola nomor SPK SPK-YYYYMM (contoh SPK-202610)
      const spkMatch = (row.originalOrder.spkNumber || '').match(/SPK-(\d{4})(\d{2})/i);
      const isSpkInPeriod = spkMatch && 
        (selectedYear === 'ALL' || parseInt(spkMatch[1]) === parseInt(selectedYear)) &&
        (selectedMonth === 'ALL' || parseInt(spkMatch[2]) === parseInt(selectedMonth));

      if (isSpkInPeriod) return true;

      const orderDates: string[] = [
        row.originalOrder.orderDate,
        row.originalOrder.deadline,
        (row.originalOrder as any).createdAt,
      ].filter(Boolean) as string[];

      if (orderDates.length === 0) return true;

      const matchYear = selectedYear === 'ALL' || orderDates.some((ds) => {
        try {
          const d = new Date(ds);
          if (!isNaN(d.getTime())) return d.getFullYear() === parseInt(selectedYear);
          const m = ds.match(/^(\d{4})/);
          return m ? parseInt(m[1]) === parseInt(selectedYear) : false;
        } catch {
          return false;
        }
      });

      const matchMonth = selectedMonth === 'ALL' || orderDates.some((ds) => {
        try {
          const d = new Date(ds);
          if (!isNaN(d.getTime())) return (d.getMonth() + 1) === parseInt(selectedMonth);
          const m = ds.match(/^\d{4}-(\d{2})/);
          return m ? parseInt(m[1]) === parseInt(selectedMonth) : false;
        } catch {
          return false;
        }
      });

      return matchYear && matchMonth;
    });
  }, [liveRows, selectedMonth, selectedYear]);

  // 2. Statistik Rincian Kategori Produk & Target Produksi untuk Periode Terpilih
  const categoryStats = useMemo(() => {
    const stats = {
      all: { totalQty: 0, completedQty: 0, inProgressQty: 0, count: 0 },
      konveksi: { totalQty: 0, completedQty: 0, inProgressQty: 0, count: 0 },
      percetakan: { totalQty: 0, completedQty: 0, inProgressQty: 0, count: 0 },
      sublime: { totalQty: 0, completedQty: 0, inProgressQty: 0, count: 0 },
    };

    periodRows.forEach((row) => {
      const q = Number(row.totalQty) || 0;
      const isCompleted = row.prodStatus === 'Selesai';

      stats.all.totalQty += q;
      stats.all.count += 1;
      if (isCompleted) stats.all.completedQty += q;
      else stats.all.inProgressQty += q;

      if (row.category === 'KONVEKSI') {
        stats.konveksi.totalQty += q;
        stats.konveksi.count += 1;
        if (isCompleted) stats.konveksi.completedQty += q;
        else stats.konveksi.inProgressQty += q;
      } else if (row.category === 'PERCETAKAN') {
        stats.percetakan.totalQty += q;
        stats.percetakan.count += 1;
        if (isCompleted) stats.percetakan.completedQty += q;
        else stats.percetakan.inProgressQty += q;
      } else if (row.category === 'SUBLIME') {
        stats.sublime.totalQty += q;
        stats.sublime.count += 1;
        if (isCompleted) stats.sublime.completedQty += q;
        else stats.sublime.inProgressQty += q;
      }
    });

    return stats;
  }, [periodRows]);

  // 3. Filter data tabel berdasarkan status, kategori terpilih, dan kata kunci pencarian
  const filteredRows = useMemo(() => {
    return periodRows.filter((row) => {
      // Filter Kategori
      if (categoryFilter !== 'ALL' && row.category !== categoryFilter) return false;

      // Filter Status
      if (statusFilter === 'BERLANGSUNG' && row.prodStatus !== 'Sedang berlangsung') return false;
      if (statusFilter === 'SELESAI' && row.prodStatus !== 'Selesai') return false;
      if (statusFilter === 'URGENT' && row.orderStatus !== 'Urgent') return false;

      // Filter Pencarian
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match = 
          row.spkNumber.toLowerCase().includes(q) ||
          row.projectName.toLowerCase().includes(q) ||
          row.customerName.toLowerCase().includes(q) ||
          row.salesPerson.toLowerCase().includes(q) ||
          row.trackingNumber.toLowerCase().includes(q) ||
          row.stageLabel.toLowerCase().includes(q) ||
          row.category.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [periodRows, searchQuery, statusFilter, categoryFilter]);

  // Pagination State (Default Max 10 Baris per Halaman)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Reset ke halaman 1 saat filter atau pencarian berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, categoryFilter, selectedMonth, selectedYear]);

  const paginatedRows = useMemo(() => {
    if (pageSize >= 999999) return filteredRows;
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  // Copy Resi ke Clipboard
  const handleCopyResi = (resi: string) => {
    if (!resi) return;
    navigator.clipboard.writeText(resi);
    setCopiedResi(resi);
    setTimeout(() => setCopiedResi(null), 2500);
  };

  // Simpan Update Resi Langsung ke Server & State
  const handleSaveResi = () => {
    if (!editingResiRow || !onUpdateResi) return;
    onUpdateResi(editingResiRow.originalOrder.id, inputCourier, inputTrackingNumber.trim());
    setEditingResiRow(null);
  };

  // Helper Warna Badge Tahapan Produksi Khas Notion
  const getStageBadgeStyle = (color: SpreadsheetRowItem['stageColor']) => {
    switch (color) {
      case 'amber':
        return 'bg-amber-100/90 text-amber-900 border-amber-300 font-semibold';
      case 'yellow':
        return 'bg-yellow-100/90 text-yellow-900 border-yellow-300 font-semibold';
      case 'purple':
        return 'bg-purple-100/90 text-purple-900 border-purple-300 font-semibold';
      case 'teal':
        return 'bg-teal-100/90 text-teal-900 border-teal-300 font-semibold';
      case 'blue':
        return 'bg-blue-100/90 text-blue-900 border-blue-300 font-semibold';
      case 'rose':
        return 'bg-rose-100/90 text-rose-900 border-rose-300 font-semibold';
      case 'emerald':
        return 'bg-emerald-100/90 text-emerald-900 border-emerald-300 font-semibold';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300 font-semibold';
    }
  };

  // Helper Avatar Sales Initial
  const getSalesAvatarBg = (name: string) => {
    if (name.includes('Rapi')) return 'bg-purple-600 text-white';
    if (name.includes('Ardiansyah')) return 'bg-blue-600 text-white';
    if (name.includes('Fahri')) return 'bg-emerald-600 text-white';
    return 'bg-slate-800 text-white';
  };

  // Nilai aktif berdasarkan filter kategori terpilih
  const activeStats = useMemo(() => {
    switch (categoryFilter) {
      case 'KONVEKSI':
        return {
          label: 'Produk Konveksi',
          ...categoryStats.konveksi,
        };
      case 'PERCETAKAN':
        return {
          label: 'Produk Percetakan',
          ...categoryStats.percetakan,
        };
      case 'SUBLIME':
        return {
          label: 'Produk Sublim',
          ...categoryStats.sublime,
        };
      default:
        return {
          label: 'Seluruh Produk (Semua)',
          ...categoryStats.all,
        };
    }
  }, [categoryFilter, categoryStats]);

  // Total Pcs yang diproduksi pada periode & filter aktif
  const totalProducedQty = activeStats.totalQty;

  // Persentase Capaian Output terhadap Target Bulanan
  const percentProduced = monthlyTarget > 0 
    ? Math.min(100, Math.round((totalProducedQty / monthlyTarget) * 100)) 
    : 0;

  const rawPercentProduced = monthlyTarget > 0 
    ? ((totalProducedQty / monthlyTarget) * 100).toFixed(1) 
    : '0';

  // Sisa Pcs menuju target bulanan
  const remainingGap = Math.max(0, monthlyTarget - totalProducedQty);

  return (
    <div className="space-y-4">
      {/* 1. Header Judul Spreadsheet (Notion Style) - Dinamis Sesuai Bulan & Tahun */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md font-bold shrink-0">
            <TrendingUp className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
                {dynamicTitle}
              </h2>
            </div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {subtitle || 'CV AL HIJAZ GARMENT INDONESIA \u2022 SINKRONISASI REAL-TIME DARI ORDER AKTIF'}
            </p>
          </div>
        </div>

        {/* Tombol Buat SPK Baru */}
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenNewOrder && (
            <button
              type="button"
              onClick={onOpenNewOrder}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>+ Baru</span>
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>
          )}
        </div>
      </div>

      {/* 2. PANEL TARGET PRODUKSI BULANAN & FILTER KATEGORI (KONVEKSI, PERCETAKAN, SUBLIM) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* KIRI: TARGET PRODUKSI BULANAN & PROGRES % (Desain B2B Enterprise Mekari / Paper.id) */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-col justify-between relative transition-all">
          {/* Header Target Card */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-900 text-white shadow-xs shrink-0">
                <Target className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Target Produksi Bulanan
                  </span>
                  {categoryFilter !== 'ALL' && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {categoryFilter}
                    </span>
                  )}
                </div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  {selectedMonth !== 'ALL' 
                    ? `${MONTH_NAMES.find(m => m.value === selectedMonth)?.label} ${selectedYear}`
                    : `Tahun ${selectedYear}`}
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setInputTarget(String(monthlyTarget));
                setIsEditingTarget(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-all cursor-pointer active:scale-95 shadow-2xs"
              title="Ubah Target Produksi Bulan Ini"
            >
              <Edit3 className="h-3.5 w-3.5 text-slate-500" />
              <span>Ubah Target</span>
            </button>
          </div>

          {/* Grid Angka: Target, Terproduksi, Status WIP */}
          <div className="my-3.5 grid grid-cols-3 gap-2 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 text-center">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold block uppercase tracking-wider">Target</span>
              <span className="text-base sm:text-xl font-bold font-mono text-slate-900 tracking-tight">
                {monthlyTarget.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-slate-400 block font-medium">Pcs</span>
            </div>

            <div className="border-x border-slate-200 px-1">
              <span className="text-[10px] text-emerald-700 font-semibold block uppercase tracking-wider">Total Diproduksi</span>
              <span className="text-base sm:text-xl font-bold font-mono text-emerald-700 tracking-tight">
                {totalProducedQty.toLocaleString('id-ID')}
              </span>
              <span className="inline-block text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 mt-0.5">
                {rawPercentProduced}% Capaian
              </span>
            </div>

            <div>
              <span className="text-[10px] text-amber-700 font-semibold block uppercase tracking-wider">Dalam Proses</span>
              <span className="text-base sm:text-xl font-bold font-mono text-amber-700 tracking-tight">
                {activeStats.inProgressQty.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-slate-500 block font-medium">Pcs WIP</span>
            </div>
          </div>

          {/* Progress Bar Persentase Output Terproduksi */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <span>Capaian Output:</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
                  {totalProducedQty.toLocaleString('id-ID')} Pcs ({rawPercentProduced}%)
                </span>
              </span>
              <div className="text-xs">
                {remainingGap === 0 ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Target Tercapai</span>
                  </span>
                ) : (
                  <span className="text-slate-500 font-medium">
                    Sisa Target: <b className="text-amber-700 font-bold">{remainingGap.toLocaleString('id-ID')} Pcs</b>
                  </span>
                )}
              </div>
            </div>

            {/* Dual Track Progress: Selesai (Emerald) + Dalam Proses (Indigo) */}
            <div className="w-full h-2.5 rounded-full bg-slate-100 border border-slate-200/80 overflow-hidden relative flex">
              {/* Selesai / Terkirim */}
              {activeStats.completedQty > 0 && (
                <div 
                  className="h-full rounded-l-full bg-emerald-500 transition-all duration-500 shadow-2xs"
                  style={{ width: `${Math.max(1, (activeStats.completedQty / monthlyTarget) * 100)}%` }}
                  title={`Selesai Terkirim: ${activeStats.completedQty} Pcs`}
                />
              )}
              {/* Sedang Dikerjakan di Produksi (WIP) */}
              {activeStats.inProgressQty > 0 && (
                <div 
                  className={`h-full bg-indigo-500 transition-all duration-500 ${
                    activeStats.completedQty === 0 ? 'rounded-l-full' : ''
                  } ${percentProduced >= 100 ? 'rounded-r-full' : ''}`}
                  style={{ width: `${Math.min(100 - (activeStats.completedQty / monthlyTarget) * 100, (activeStats.inProgressQty / monthlyTarget) * 100)}%` }}
                  title={`Sedang Diproduksi (WIP): ${activeStats.inProgressQty} Pcs`}
                />
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
              <span>
                Total Masuk: <b className="text-slate-800 font-semibold">{totalProducedQty.toLocaleString('id-ID')} Pcs</b> &bull; {activeStats.completedQty} Selesai, {activeStats.inProgressQty} WIP
              </span>
              <span className="font-semibold text-slate-700">
                {activeStats.count} SPK Terdata
              </span>
            </div>
          </div>
        </div>

        {/* KANAN: 4 CARD FILTER KATEGORI (SEMUA, KONVEKSI, PERCETAKAN, SUBLIM) */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-md bg-slate-100 text-slate-700">
                <Layers className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Kategori Produk & Filter
              </span>
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                (Klik kartu untuk memfilter tabel)
              </span>
            </div>
            {categoryFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors"
              >
                <X className="h-3 w-3" />
                <span>Reset Filter (Semua)</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* 1. SEMUA PRODUK */}
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                categoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm ring-1 ring-slate-900'
                  : 'bg-white text-slate-800 border-slate-200/90 hover:border-slate-300 hover:shadow-xs hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-xl flex items-center justify-center transition-colors ${
                  categoryFilter === 'ALL' ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-700'
                }`}>
                  <Boxes className="h-4 w-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  categoryFilter === 'ALL' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                }`}>
                  {categoryStats.all.count} SPK
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                    Semua Produk
                  </h5>
                  {categoryFilter === 'ALL' && (
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Aktif
                    </span>
                  )}
                </div>
                <p className="text-xl font-bold font-mono tracking-tight mt-1">
                  {categoryStats.all.totalQty.toLocaleString('id-ID')} <span className="text-xs font-normal opacity-70">Pcs</span>
                </p>
              </div>
              <div className={`text-[10px] font-medium mt-2 pt-2 border-t flex items-center justify-between ${
                categoryFilter === 'ALL' ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-500'
              }`}>
                <span>{categoryStats.all.completedQty} Selesai</span>
                <span>{categoryStats.all.inProgressQty} WIP</span>
              </div>
            </button>

            {/* 2. KONVEKSI */}
            <button
              type="button"
              onClick={() => setCategoryFilter(categoryFilter === 'KONVEKSI' ? 'ALL' : 'KONVEKSI')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                categoryFilter === 'KONVEKSI'
                  ? 'bg-sky-700 text-white border-sky-700 shadow-sm ring-1 ring-sky-700'
                  : 'bg-white text-slate-800 border-slate-200/90 hover:border-sky-300 hover:shadow-xs hover:bg-sky-50/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-xl flex items-center justify-center transition-colors ${
                  categoryFilter === 'KONVEKSI' ? 'bg-white/15 text-white' : 'bg-sky-50 text-sky-700 border border-sky-100'
                }`}>
                  <Shirt className="h-4 w-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  categoryFilter === 'KONVEKSI' ? 'bg-white/15 text-white' : 'bg-sky-50 text-sky-700 border border-sky-100'
                }`}>
                  {categoryStats.konveksi.count} SPK
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                    Konveksi
                  </h5>
                  {categoryFilter === 'KONVEKSI' && (
                    <span className="text-[10px] font-bold text-sky-200 flex items-center gap-1">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Aktif
                    </span>
                  )}
                </div>
                <p className="text-xl font-bold font-mono tracking-tight mt-1">
                  {categoryStats.konveksi.totalQty.toLocaleString('id-ID')} <span className="text-xs font-normal opacity-70">Pcs</span>
                </p>
              </div>
              <div className={`text-[10px] font-medium mt-2 pt-2 border-t flex items-center justify-between ${
                categoryFilter === 'KONVEKSI' ? 'border-white/10 text-sky-100' : 'border-slate-100 text-slate-500'
              }`}>
                <span>{categoryStats.konveksi.completedQty} Selesai</span>
                <span>{categoryStats.konveksi.inProgressQty} WIP</span>
              </div>
            </button>

            {/* 3. PERCETAKAN */}
            <button
              type="button"
              onClick={() => setCategoryFilter(categoryFilter === 'PERCETAKAN' ? 'ALL' : 'PERCETAKAN')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                categoryFilter === 'PERCETAKAN'
                  ? 'bg-purple-700 text-white border-purple-700 shadow-sm ring-1 ring-purple-700'
                  : 'bg-white text-slate-800 border-slate-200/90 hover:border-purple-300 hover:shadow-xs hover:bg-purple-50/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-xl flex items-center justify-center transition-colors ${
                  categoryFilter === 'PERCETAKAN' ? 'bg-white/15 text-white' : 'bg-purple-50 text-purple-700 border border-purple-100'
                }`}>
                  <Printer className="h-4 w-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  categoryFilter === 'PERCETAKAN' ? 'bg-white/15 text-white' : 'bg-purple-50 text-purple-700 border border-purple-100'
                }`}>
                  {categoryStats.percetakan.count} SPK
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                    Percetakan
                  </h5>
                  {categoryFilter === 'PERCETAKAN' && (
                    <span className="text-[10px] font-bold text-purple-200 flex items-center gap-1">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Aktif
                    </span>
                  )}
                </div>
                <p className="text-xl font-bold font-mono tracking-tight mt-1">
                  {categoryStats.percetakan.totalQty.toLocaleString('id-ID')} <span className="text-xs font-normal opacity-70">Pcs</span>
                </p>
              </div>
              <div className={`text-[10px] font-medium mt-2 pt-2 border-t flex items-center justify-between ${
                categoryFilter === 'PERCETAKAN' ? 'border-white/10 text-purple-100' : 'border-slate-100 text-slate-500'
              }`}>
                <span>{categoryStats.percetakan.completedQty} Selesai</span>
                <span>{categoryStats.percetakan.inProgressQty} WIP</span>
              </div>
            </button>

            {/* 4. SUBLIM */}
            <button
              type="button"
              onClick={() => setCategoryFilter(categoryFilter === 'SUBLIME' ? 'ALL' : 'SUBLIME')}
              className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                categoryFilter === 'SUBLIME'
                  ? 'bg-amber-700 text-white border-amber-700 shadow-sm ring-1 ring-amber-700'
                  : 'bg-white text-slate-800 border-slate-200/90 hover:border-amber-300 hover:shadow-xs hover:bg-amber-50/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-xl flex items-center justify-center transition-colors ${
                  categoryFilter === 'SUBLIME' ? 'bg-white/15 text-white' : 'bg-amber-50 text-amber-700 border border-amber-100'
                }`}>
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  categoryFilter === 'SUBLIME' ? 'bg-white/15 text-white' : 'bg-amber-50 text-amber-700 border border-amber-100'
                }`}>
                  {categoryStats.sublime.count} SPK
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                    Sublim
                  </h5>
                  {categoryFilter === 'SUBLIME' && (
                    <span className="text-[10px] font-bold text-amber-200 flex items-center gap-1">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Aktif
                    </span>
                  )}
                </div>
                <p className="text-xl font-bold font-mono tracking-tight mt-1">
                  {categoryStats.sublime.totalQty.toLocaleString('id-ID')} <span className="text-xs font-normal opacity-70">Pcs</span>
                </p>
              </div>
              <div className={`text-[10px] font-medium mt-2 pt-2 border-t flex items-center justify-between ${
                categoryFilter === 'SUBLIME' ? 'border-white/10 text-amber-100' : 'border-slate-100 text-slate-500'
              }`}>
                <span>{categoryStats.sublime.completedQty} Selesai</span>
                <span>{categoryStats.sublime.inProgressQty} WIP</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Bar Filter & Pencarian: Filter Status + Filter Bulan & Tahun */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Filter Status Cepat */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({liveRows.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('BERLANGSUNG')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                statusFilter === 'BERLANGSUNG' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Berjalan
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('URGENT')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 ${
                statusFilter === 'URGENT' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="h-3 w-3 text-rose-600" />
              <span>Urgent</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('SELESAI')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                statusFilter === 'SELESAI' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Selesai
            </button>
          </div>

          {/* Filter Dropdown Bulan */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs text-xs">
            <Calendar className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-slate-800 font-bold focus:outline-none cursor-pointer text-xs"
              title="Filter Progres Berdasarkan Bulan"
            >
              {MONTH_NAMES.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* Filter Dropdown Tahun */}
          <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs text-xs">
            <span className="text-[10px] font-bold text-slate-400">Th:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-transparent text-slate-800 font-bold focus:outline-none cursor-pointer text-xs"
              title="Filter Progres Berdasarkan Tahun"
            >
              <option value="ALL">Semua Tahun</option>
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
              <option value="2027">2027</option>
              <option value="2028">2028</option>
            </select>
          </div>

          {(selectedMonth !== 'ALL' || selectedYear !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSelectedMonth('ALL');
                setSelectedYear('ALL');
              }}
              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline px-1 cursor-pointer"
            >
              Reset Periode
            </button>
          )}

          {categoryFilter !== 'ALL' && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold shadow-2xs">
              {categoryFilter === 'KONVEKSI' && <Shirt className="h-3.5 w-3.5 text-sky-600" />}
              {categoryFilter === 'PERCETAKAN' && <Printer className="h-3.5 w-3.5 text-purple-600" />}
              {categoryFilter === 'SUBLIME' && <Sparkles className="h-3.5 w-3.5 text-amber-600" />}
              <span>Filter: <b>{categoryFilter === 'KONVEKSI' ? 'Konveksi' : categoryFilter === 'PERCETAKAN' ? 'Percetakan' : 'Sublim'}</b></span>
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className="p-0.5 rounded hover:bg-indigo-200 text-indigo-700 cursor-pointer ml-1"
                title="Hapus Filter Kategori"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Input Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari SPK, project, sales, resi..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          />
        </div>
      </div>

      {/* 3. TABEL UTAMA PRODUKSI - DENGAN STICKY HEADER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto overflow-y-auto max-h-[580px] scrollbar-thin relative">
          <table className="w-full text-left text-xs border-collapse">
            {/* Header Kolom Tabel Sticky Berwarna Elegan & Berkelas */}
            <thead className="sticky top-0 z-20 shadow-sm">
              <tr className="sticky top-0 z-20 bg-slate-900 text-white font-extrabold border-b-2 border-indigo-500 text-[11px] select-none">
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-indigo-300 w-16 text-center border-r border-slate-800">
                  № O...
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-white min-w-[220px] border-r border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Nama Project</span>
                  </div>
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-white w-16 text-center border-r border-slate-800">
                  Qty
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-white min-w-[200px] border-r border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-amber-400" />
                    <span>Tanggal / Deadline</span>
                  </div>
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-white min-w-[170px] border-r border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-purple-400" />
                    <span>Tahapan Produksi</span>
                  </div>
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-rose-300 w-24 text-center border-r border-slate-800">
                  Status Order
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-sky-300 w-36 border-r border-slate-800">
                  Status Produksi
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-emerald-300 min-w-[140px] border-r border-slate-800">
                  Persentase Produksi %
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-teal-300 w-28 text-center border-r border-slate-800">
                  Status Bayar
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-indigo-200 min-w-[150px] border-r border-slate-800">
                  Sales
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 py-3 px-3 font-extrabold text-white min-w-[170px]">
                  <div className="flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Resi Pengiriman</span>
                  </div>
                </th>
              </tr>
            </thead>

            {/* Isi Baris Data Progres Produksi */}
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-slate-400 bg-white">
                    <Package className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                    <p className="font-black text-slate-700 text-sm">
                      {liveRows.length === 0 ? 'Belum Ada Data Pesanan SPK di Sistem' : 'Tidak Ada Data yang Cocok dengan Filter'}
                    </p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                      {liveRows.length === 0
                        ? 'Setiap pesanan baru yang diinput via tombol "+ Baru" akan otomatis masuk ke tabel ini dan progresnya terupdate secara real-time dari setiap divisi.'
                        : 'Coba ubah kata kunci pencarian atau ganti filter status ke "Semua".'}
                    </p>
                    {liveRows.length === 0 && onOpenNewOrder && (
                      <button
                        type="button"
                        onClick={onOpenNewOrder}
                        className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>+ Input Order Baru Sekarang</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => {
                  const stageBadgeClass = getStageBadgeStyle(row.stageColor);
                  const isUrgent = row.orderStatus === 'Urgent';

                  return (
                    <tr 
                      key={row.id}
                      className="hover:bg-slate-50/80 transition-colors group text-slate-800"
                    >
                      {/* 1. NO SPK */}
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-600 border-r border-slate-100 text-xs">
                        {row.spkNumber.replace('#', '')}
                      </td>

                      {/* 2. NAMA PROJECT (+ Mockup Preview Sesuai SPK) */}
                      <td className="py-2.5 px-3 border-r border-slate-100">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Foto Mockup Sesuai SPK (Bisa di-klik untuk zoom) */}
                            {row.mockupUrl ? (
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewMockup({
                                    url: row.mockupUrl!,
                                    title: `${row.spkNumber} - ${row.projectName}`,
                                  });
                                }}
                                className="relative group/mockup shrink-0 h-8 w-8 rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center cursor-pointer shadow-2xs hover:ring-2 hover:ring-indigo-500 transition-all p-0.5"
                                title="Klik untuk melihat foto mockup SPK"
                              >
                                <img
                                  src={row.mockupUrl}
                                  alt={row.projectName}
                                  className="h-full w-full object-contain bg-white group-hover/mockup:scale-110 transition-transform duration-200"
                                  style={{ backgroundColor: '#ffffff' }}
                                />
                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/mockup:opacity-100 transition-opacity flex items-center justify-center">
                                  <Eye className="h-3 w-3 text-white" />
                                </div>
                              </div>
                            ) : (
                              <span className="shrink-0 h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 text-xs font-bold shadow-2xs">
                                <Shirt className="h-4 w-4 text-indigo-600" />
                              </span>
                            )}

                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-extrabold text-slate-900 truncate tracking-tight text-xs">
                                  {row.projectName}
                                </span>
                                <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 ${
                                  row.category === 'KONVEKSI' 
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                                    : row.category === 'PERCETAKAN' 
                                    ? 'bg-purple-50 text-purple-700 border border-purple-200' 
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                  {row.category === 'KONVEKSI' ? (
                                    <>
                                      <Shirt className="h-3 w-3 text-blue-600" />
                                      <span>Konveksi</span>
                                    </>
                                  ) : row.category === 'PERCETAKAN' ? (
                                    <>
                                      <Printer className="h-3 w-3 text-purple-600" />
                                      <span>Percetakan</span>
                                    </>
                                  ) : (
                                    <>
                                      <Sparkles className="h-3 w-3 text-amber-600" />
                                      <span>Sublim</span>
                                    </>
                                  )}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 truncate">
                                {row.customerName}
                              </span>
                            </div>
                          </div>

                          {/* Tombol Cepat Buka SPK */}
                          {onViewSpk && (
                            <button
                              type="button"
                              onClick={() => onViewSpk(row.originalOrder)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded bg-slate-200/80 hover:bg-slate-300 text-[10px] font-bold text-slate-700 shrink-0 cursor-pointer"
                              title="Buka Dokumen SPK"
                            >
                              BUKA
                            </button>
                          )}
                        </div>
                      </td>

                      {/* 3. TOTAL QTY */}
                      <td className="py-2.5 px-3 text-center font-bold text-slate-700 border-r border-slate-100">
                        {row.totalQty}
                      </td>

                      {/* 4. DEADLINE / TANGGAL */}
                      <td className="py-2.5 px-3 border-r border-slate-100 text-slate-600 font-medium whitespace-nowrap text-[11px]">
                        {row.dateRange}
                      </td>

                      {/* 5. TAHAPAN PRODUKSI (Singkron 100% dengan 9 Stasiun Rantai Estafet) */}
                      <td className="py-2.5 px-3 border-r border-slate-100">
                        <div
                          onClick={() => onOpenRelay?.()}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] border ${stageBadgeClass} cursor-pointer hover:opacity-85 transition-opacity shadow-2xs`}
                          title="Klik untuk membuka antrean pengerjaan di Rantai Estafet"
                        >
                          <span>{row.stageLabel}</span>
                        </div>
                      </td>

                      {/* 6. STATUS ORDER (Normal / Urgent) */}
                      <td className="py-2.5 px-3 text-center border-r border-slate-100">
                        {isUrgent ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200 animate-pulse">
                            Urgent
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            Normal
                          </span>
                        )}
                      </td>

                      {/* 7. STATUS PRODUKSI (Pill Biru / Hijau) */}
                      <td className="py-2.5 px-3 border-r border-slate-100 whitespace-nowrap">
                        {row.prodStatus === 'Selesai' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            <span>Selesai</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
                            <span>Sedang berlangsung</span>
                          </span>
                        )}
                      </td>

                      {/* 8. PERSENTASE PRODUKSI % (Progress Bar Hijau) */}
                      <td className="py-2.5 px-3 border-r border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-700 w-7 text-right text-xs">
                            {row.progressPercent}%
                          </span>
                          <div className="flex-1 min-w-[60px] h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                              style={{ width: `${Math.min(row.progressPercent, 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* 9. STATUS PEMBAYARAN */}
                      <td className="py-2.5 px-3 text-center border-r border-slate-100">
                        {row.paymentStatus === 'Lunas' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                            Lunas
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                            Sudah DP
                          </span>
                        )}
                      </td>

                      {/* 10. SALES */}
                      <td className="py-2.5 px-3 border-r border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <div className={`h-5 w-5 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 ${getSalesAvatarBg(row.salesPerson)}`}>
                            {row.salesPerson.charAt(0)}
                          </div>
                          <span className="font-semibold text-slate-800 truncate text-[11px]">
                            {row.salesPerson}
                          </span>
                        </div>
                      </td>

                      {/* 11. RESI PENGIRIMAN */}
                      <td className="py-2.5 px-3">
                        {row.trackingNumber ? (
                          <div className="flex items-center justify-between gap-1 group/resi">
                            <div className="truncate">
                              <span className="text-[10px] text-slate-400 block leading-tight">{row.courier}</span>
                              <span className="font-mono font-bold text-slate-800 text-[11px]">
                                {row.trackingNumber}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyResi(row.trackingNumber)}
                                className="p-1 rounded hover:bg-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
                                title="Salin Nomor Resi"
                              >
                                {copiedResi === row.trackingNumber ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingResiRow(row);
                                  setInputCourier(row.courier || 'JNE');
                                  setInputTrackingNumber(row.trackingNumber);
                                }}
                                className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingResiRow(row);
                              setInputCourier(row.courier || 'JNE');
                              setInputTrackingNumber('');
                            }}
                            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-indigo-600 font-medium py-0.5 px-1.5 rounded hover:bg-indigo-50 transition-colors cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Input Resi</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Kontrol Paginasi Tabel (Max 10 per halaman, dll) */}
        <DataTablePagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredRows.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          itemName="SPK"
        />

        {/* Footer Ringkasan Tabel */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <span>
              Total SPK: <b className="text-slate-900">{filteredRows.length} Pesanan</b>
            </span>
            <span className="text-slate-300">&bull;</span>
            <span>
              Total Pcs: <b className="text-emerald-700">{filteredRows.reduce((acc, r) => acc + r.totalQty, 0)} Pcs</b>
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            Tersinkronisasi Otomatis dari Pesanan Berjalan ERP CV AL HIJAZ GARMENT INDONESIA
          </div>
        </div>
      </div>

      {/* Modal Cepat Input / Edit Nomor Resi Pengiriman */}
      {editingResiRow && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 w-full max-w-md space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900">
                  Update Resi Pengiriman &bull; {editingResiRow.spkNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingResiRow(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                  Nama Project / Konsumen
                </label>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
                  {editingResiRow.projectName} &bull; {editingResiRow.totalQty} Pcs
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                  Pilih Ekspedisi / Kurir
                </label>
                <select
                  value={inputCourier}
                  onChange={(e) => setInputCourier(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="JNE">JNE (Reguler / YES / Trucking)</option>
                  <option value="J&T Express">J&T Express</option>
                  <option value="J&T Cargo">J&T Cargo</option>
                  <option value="SiCepat">SiCepat Ekspres</option>
                  <option value="Lion Parcel">Lion Parcel</option>
                  <option value="Shopee Xpress">Shopee Xpress (SPX)</option>
                  <option value="Lalamove">Lalamove Instant</option>
                  <option value="GoSend">GoSend / GrabExpress</option>
                  <option value="Ambil ke Kantor">Ambil Langsung ke Kantor</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                  Nomor Resi / AWB Ekspedisi
                </label>
                <input
                  type="text"
                  value={inputTrackingNumber}
                  onChange={(e) => setInputTrackingNumber(e.target.value)}
                  placeholder="Contoh: JNE-88291048291 atau SPX-ID99281726"
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingResiRow(null)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveResi}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md cursor-pointer"
              >
                Simpan Nomor Resi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX PREVIEW MOCKUP SPK */}
      {previewMockup && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewMockup(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl p-4 space-y-3 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs inline-flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Mockup SPK</span>
                </span>
                <h3 className="font-bold text-slate-900 text-sm truncate max-w-[320px]">
                  {previewMockup.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMockup(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                title="Tutup Preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-white rounded-xl p-3 flex items-center justify-center max-h-[460px] overflow-hidden border border-slate-200 shadow-sm">
              <img
                src={previewMockup.url}
                alt={previewMockup.title}
                className="max-h-[440px] w-auto object-contain rounded-lg bg-white shadow-xs"
                style={{ backgroundColor: '#ffffff' }}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <a
                href={previewMockup.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Buka Gambar Ukuran Penuh</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewMockup(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UBAH TARGET PRODUKSI BULANAN */}
      {isEditingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-sm space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-slate-900">
                    Atur Target Produksi
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {selectedMonth !== 'ALL' 
                      ? `${MONTH_NAMES.find(m => m.value === selectedMonth)?.label} ${selectedYear}`
                      : `Tahun ${selectedYear}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingTarget(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Target Jumlah Pcs:
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={inputTarget}
                    onChange={(e) => setInputTarget(e.target.value)}
                    className="w-full pl-3.5 pr-12 py-2.5 text-base font-black text-slate-900 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="2000"
                    autoFocus
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Pcs
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold block mb-1.5 uppercase tracking-wider">
                  Preset Cepat:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['1000', '1500', '2000', '2500', '3000', '5000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInputTarget(preset)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                        inputTarget === preset 
                          ? 'bg-indigo-600 text-white border-indigo-600' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                      }`}
                    >
                      {Number(preset).toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditingTarget(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveTarget}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
              >
                Simpan Target
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
