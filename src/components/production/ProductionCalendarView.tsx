'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Package, 
  Filter, 
  Search, 
  ExternalLink, 
  Phone, 
  Eye, 
  FileText, 
  Scissors, 
  Paintbrush, 
  Shirt, 
  Truck, 
  Sparkles, 
  X,
  List,
  Grid,
  ArrowRight,
  TrendingUp,
  Boxes
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, UserRole } from '@/lib/types';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { formatRupiah } from '@/lib/utils';

interface ProductionCalendarViewProps {
  orders: MockOrder[];
  currentRole?: UserRole;
  onViewSpk?: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onOpenRelay?: () => void;
}

const STAGE_CONFIG: Record<WorkflowStage, { label: string; short: string; color: string; bg: string }> = {
  WAITING_DP: { label: '1. Verifikasi DP', short: 'DP & SPK', color: 'text-amber-800', bg: 'bg-amber-100 border-amber-200' },
  WAITING_DESIGN: { label: '2. Desain & Mockup', short: 'Desain', color: 'text-purple-800', bg: 'bg-purple-100 border-purple-200' },
  WAITING_APPROVAL: { label: '2B. ACC Konsumen', short: 'ACC Desain', color: 'text-pink-800', bg: 'bg-pink-100 border-pink-200' },
  WAITING_PURCHASING: { label: '3. Pengadaan Bahan', short: 'Bahan', color: 'text-orange-800', bg: 'bg-orange-100 border-orange-200' },
  CUTTING: { label: '4. Meja Potong', short: 'Cutting', color: 'text-rose-800', bg: 'bg-rose-100 border-rose-200' },
  APPLICATION: { label: '5. Sablon / Bordir', short: 'Sablon/Bordir', color: 'text-cyan-800', bg: 'bg-cyan-100 border-cyan-200' },
  SEWING: { label: '6. Penjahitan', short: 'Jahit', color: 'text-indigo-800', bg: 'bg-indigo-100 border-indigo-200' },
  QC_PACKING: { label: '7. Finishing & QC', short: 'QC', color: 'text-emerald-800', bg: 'bg-emerald-100 border-emerald-200' },
  WAITING_FINAL_PAYMENT: { label: '8. Pelunasan', short: 'Pelunasan', color: 'text-pink-800', bg: 'bg-pink-100 border-pink-200' },
  WAITING_SHIPPING: { label: '9. Siap Kirim', short: 'Ekspedisi', color: 'text-sky-800', bg: 'bg-sky-100 border-sky-200' },
  COMPLETED: { label: '10. Selesai', short: 'Selesai', color: 'text-slate-700', bg: 'bg-slate-200 border-slate-300' },
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/**
 * Normalisasi format deadline string menjadi objek Date yang valid
 */
function parseDeadlineDate(deadlineStr?: string): Date | null {
  if (!deadlineStr) return null;
  const clean = deadlineStr.trim();

  // 1. Format ISO: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  // 1b. Format Indonesia DD/MM/YYYY atau DD-MM-YYYY
  if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(clean)) {
    const separator = clean.includes('/') ? '/' : '-';
    const [d, m, y] = clean.split(separator).map(Number);
    return new Date(y, m - 1, d);
  }

  // 2. Format Indonesia: "28 September 2026" atau "28 Sep 2026"
  const parts = clean.split(' ');
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10);
    const monthStr = parts[1].toLowerCase();
    const year = parseInt(parts[2], 10);

    const monthMap: Record<string, number> = {
      jan: 0, januari: 0,
      feb: 1, februari: 1,
      mar: 2, maret: 2,
      apr: 3, april: 3,
      mei: 4, may: 4,
      jun: 5, juni: 5,
      jul: 6, juli: 6,
      agu: 7, agustus: 7, aug: 7,
      sep: 8, september: 8,
      okt: 9, oktober: 9, oct: 9,
      nov: 10, november: 10,
      des: 11, desember: 11, dec: 11,
    };

    const monthIdx = Object.keys(monthMap).find((k) => monthStr.startsWith(k));
    if (!isNaN(day) && !isNaN(year) && monthIdx !== undefined) {
      return new Date(year, monthMap[monthIdx], day);
    }
  }

  // 3. Fallback standard parse
  const parsed = new Date(clean);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export const ProductionCalendarView: React.FC<ProductionCalendarViewProps> = ({
  orders,
  currentRole = 'produksi',
  onViewSpk,
  onViewInvoice,
  onOpenRelay,
}) => {
  const canContactClient = ['owner', 'admin', 'marketing'].includes((currentRole || '').toLowerCase());
  // Initial Year & Month: default ke bulan & tahun saat ini (real-time)
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [viewMode, setViewMode] = useState<'calendar' | 'timeline'>('calendar');
  const [filterStage, setFilterStage] = useState<string>('ALL');
  const [filterUrgency, setFilterUrgency] = useState<'ALL' | 'OVERDUE' | 'URGENT' | 'SAFE' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<MockOrder | null>(null);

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

  // Gabungkan orders dengan localOverrides secara real-time
  const effectiveOrders = useMemo(() => {
    return (orders || []).map((o) => {
      const ov = localOverrides[o.id] || (o.spkNumber ? localOverrides[o.spkNumber] : null) || {};
      return {
        ...o,
        ...ov,
        productionStatus: ov.productionStatus || o.productionStatus,
      };
    });
  }, [orders, localOverrides]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigasi Bulan
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleCurrentMonth = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  // Helper cerdas penentuan apakah pesanan masuk dalam periode bulan kalender terpilih
  const isOrderInMonth = (o: MockOrder, targetYear: number, targetMonth: number) => {
    // 1. Cek nomor SPK jika memiliki format SPK-YYYYMM (contoh SPK-202610)
    const spkMatch = (o.spkNumber || '').match(/SPK-(\d{4})(\d{2})/i);
    if (spkMatch) {
      const spkY = parseInt(spkMatch[1], 10);
      const spkM = parseInt(spkMatch[2], 10) - 1; // 0-indexed
      if (spkY === targetYear && spkM === targetMonth) return true;
    }

    // 2. Cek tanggal deadline, orderDate, atau createdAt
    const dates = [o.deadline, o.orderDate, (o as any).createdAt].filter(Boolean) as string[];
    if (dates.length === 0) return true;

    return dates.some((ds) => {
      try {
        const d = new Date(ds);
        if (!isNaN(d.getTime())) return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
        const m = ds.match(/^(\d{4})-(\d{2})/);
        return m ? parseInt(m[1], 10) === targetYear && (parseInt(m[2], 10) - 1) === targetMonth : false;
      } catch {
        return false;
      }
    });
  };

  // Hitung status urgensi deadline untuk order tertentu secara presisi berdasarkan hari ini
  const getDeadlineUrgency = (order: MockOrder) => {
    const deadlineDate = parseDeadlineDate(order.deadline);
    if (!deadlineDate) return { status: 'SAFE', daysLeft: 99, label: 'Jadwal Normal' };

    // Gunakan tanggal hari ini (jam 00:00:00) untuk perbandingan hari murni tanpa terpengaruh jam/menit
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfDeadline = new Date(deadlineDate.getFullYear(), deadlineDate.getMonth(), deadlineDate.getDate()).getTime();

    const diffDays = Math.round((startOfDeadline - startOfToday) / (1000 * 60 * 60 * 24));

    if (order.productionStatus === 'COMPLETED') {
      return { status: 'COMPLETED', daysLeft: diffDays, label: 'Pesanan Selesai' };
    }

    if (diffDays < 0) {
      return { status: 'OVERDUE', daysLeft: Math.abs(diffDays), label: `Terlambat ${Math.abs(diffDays)} Hari` };
    }
    if (diffDays === 0) {
      return { status: 'OVERDUE', daysLeft: 0, label: 'Jatuh Tempo Hari Ini!' };
    }
    if (diffDays === 1) {
      return { status: 'URGENT', daysLeft: 1, label: 'Sisa 1 Hari (Besok)' };
    }
    if (diffDays <= 3) {
      return { status: 'URGENT', daysLeft: diffDays, label: `Sisa ${diffDays} Hari` };
    }
    return { status: 'SAFE', daysLeft: diffDays, label: `Sisa ${diffDays} Hari` };
  };

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return effectiveOrders.filter((o) => {
      // 1. Stage filter
      if (filterStage !== 'ALL' && o.productionStatus !== filterStage) {
        return false;
      }

      // 2. Urgency filter
      const urgency = getDeadlineUrgency(o);
      if (filterUrgency === 'OVERDUE' && urgency.status !== 'OVERDUE') return false;
      if (filterUrgency === 'URGENT' && urgency.status !== 'URGENT') return false;
      if (filterUrgency === 'SAFE' && urgency.status !== 'SAFE') return false;
      if (filterUrgency === 'COMPLETED' && urgency.status !== 'COMPLETED') return false;

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          (o.spkNumber || '').toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.quotationNumber || '').toLowerCase().includes(q) ||
          (o.productType || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [effectiveOrders, filterStage, filterUrgency, searchQuery]);

  // Statistik Ringkasan KPI: 100% Sinkron dengan Rekap Spreadsheet Produksi
  const stats = useMemo(() => {
    let overdueCount = 0;
    let urgentCount = 0;
    let safeCount = 0;
    let completedCount = 0;
    let completedPcs = 0;
    let inProgressPcs = 0;
    let monthTotalPcs = 0;
    let monthTotalOrders = 0;

    effectiveOrders.forEach((o) => {
      const inMonth = isOrderInMonth(o, year, month);
      if (!inMonth) return;

      monthTotalOrders++;
      const q = Number(o.totalQty) || 0;
      monthTotalPcs += q;

      const isCompleted = o.productionStatus === 'COMPLETED';
      if (isCompleted) {
        completedCount++;
        completedPcs += q;
      } else {
        inProgressPcs += q;
        const urg = getDeadlineUrgency(o);
        if (urg.status === 'OVERDUE') overdueCount++;
        else if (urg.status === 'URGENT') urgentCount++;
        else safeCount++;
      }
    });

    return {
      overdueCount,
      urgentCount,
      safeCount,
      completedCount,
      completedPcs,
      inProgressPcs,
      monthTotalPcs,
      monthTotalOrders,
    };
  }, [effectiveOrders, year, month]);

  // Kalender Grid Math
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Hari dalam seminggu (0: Minggu, 1: Senin, ..., 6: Sabtu)
    // Ubah ke standar Senin = 0 s/d Minggu = 6
    let startingDay = firstDayOfMonth.getDay() - 1;
    if (startingDay === -1) startingDay = 6;

    const totalDays = lastDayOfMonth.getDate();

    // Map deadline per tanggal: key = 'YYYY-MM-DD'
    const ordersByDate: Record<string, MockOrder[]> = {};

    filteredOrders.forEach((o) => {
      const parsed = parseDeadlineDate(o.deadline);
      if (parsed) {
        const dateKey = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
        if (!ordersByDate[dateKey]) ordersByDate[dateKey] = [];
        ordersByDate[dateKey].push(o);
      }
    });

    const cells: Array<{
      date: Date;
      dayNumber: number;
      isCurrentMonth: boolean;
      dateKey: string;
      isToday: boolean;
      orders: MockOrder[];
    }> = [];

    // Hari dari bulan sebelumnya
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDay - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const cellDate = new Date(year, month - 1, d);
      const dateKey = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        date: cellDate,
        dayNumber: d,
        isCurrentMonth: false,
        dateKey,
        isToday: false,
        orders: ordersByDate[dateKey] || [],
      });
    }

    // Hari bulan saat ini (dinamis real-time)
    const now = new Date();
    const todayDate = now.getDate();
    const todayMonth = now.getMonth();
    const todayYear = now.getFullYear();

    for (let d = 1; d <= totalDays; d++) {
      const cellDate = new Date(year, month, d);
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isToday = d === todayDate && month === todayMonth && year === todayYear;

      cells.push({
        date: cellDate,
        dayNumber: d,
        isCurrentMonth: true,
        dateKey,
        isToday,
        orders: ordersByDate[dateKey] || [],
      });
    }

    // Hari dari bulan berikutnya untuk mengisi sisa grid (total kelipatan 7)
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const cellDate = new Date(year, month + 1, d);
      const dateKey = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        date: cellDate,
        dayNumber: d,
        isCurrentMonth: false,
        dateKey,
        isToday: false,
        orders: ordersByDate[dateKey] || [],
      });
    }

    return cells;
  }, [year, month, filteredOrders]);

  return (
    <div className="space-y-6">
      {/* 1. Header Banner & Navigasi Kalender (Desain B2B Enterprise) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-slate-900 text-white shadow-xs shrink-0">
            <CalendarIcon className="h-6 w-6 text-white" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Workshop Schedule & Deadline Matrix
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <span>Kalender Deadline Produksi</span>
            </h2>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              Pantau jadwal jatuh tempo seluruh Surat Perintah Kerja (SPK) secara real-time untuk memastikan ketepatan waktu pengiriman pakaian.
            </p>
          </div>
        </div>

        {/* Month Selector & Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center rounded-xl bg-slate-50 p-1 border border-slate-200 shadow-2xs">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-700 transition-colors cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1 text-xs font-bold font-mono tracking-wide min-w-[130px] text-center text-slate-900">
              {MONTH_NAMES[month]} {year}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-700 transition-colors cursor-pointer"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={handleCurrentMonth}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
          >
            Hari Ini
          </button>

          {/* Toggle View Mode */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'calendar' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Tampilan Grid Kalender Bulanan"
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'timeline' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Tampilan Daftar Agenda Deadline"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Ringkasan KPI Deadline & Capaian Produksi Bulanan */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-800">Deadline Terlewat</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-rose-950 mt-1">{stats.overdueCount}</p>
          <span className="text-[11px] font-medium text-rose-700">Wajib Prioritas Lembur</span>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">Mendesak (H-1 s/d H-3)</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-amber-950 mt-1">{stats.urgentCount}</p>
          <span className="text-[11px] font-medium text-amber-700">Jatuh Tempo Minggu Ini</span>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Jadwal Aman (&gt; H-3)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-950 mt-1">{stats.safeCount}</p>
          <span className="text-[11px] font-medium text-emerald-700">{stats.inProgressPcs.toLocaleString('id-ID')} Pcs WIP</span>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-teal-800">Pesanan Selesai</span>
            <CheckCircle2 className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-teal-950 mt-1">{stats.completedCount}</p>
          <span className="text-[11px] font-medium text-teal-700">{stats.completedPcs.toLocaleString('id-ID')} Pcs Selesai</span>
        </div>

        <div className="col-span-2 sm:col-span-3 lg:col-span-1 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-800">Total Produksi Bulan Ini</span>
            <Package className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-indigo-950 mt-1">{stats.monthTotalPcs.toLocaleString('id-ID')} Pcs</p>
          <span className="text-[11px] font-medium text-indigo-700">{stats.monthTotalOrders} SPK Terdata ({MONTH_NAMES[month]} {year})</span>
        </div>
      </div>

      {/* 3. Filter Bar & Pencarian */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          {/* Filter Divisi */}
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={filterStage}
              onChange={(e) => setFilterStage(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="ALL">Semua Divisi Workshop</option>
              <option value="CUTTING">Meja Potong (Cutting)</option>
              <option value="APPLICATION">Sablon / Bordir</option>
              <option value="SEWING">Penjahitan (Sewing)</option>
              <option value="QC_PACKING">Finishing & QC</option>
              <option value="WAITING_SHIPPING">Siap Kirim / Ekspedisi</option>
              <option value="WAITING_DESIGN">Desain & Mockup</option>
              <option value="WAITING_PURCHASING">Pengadaan Bahan</option>
            </select>
          </div>

          {/* Filter Urgensi */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-0.5 flex-wrap">
            <button
              onClick={() => setFilterUrgency('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                filterUrgency === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({stats.monthTotalOrders})
            </button>
            <button
              onClick={() => setFilterUrgency('OVERDUE')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                filterUrgency === 'OVERDUE' ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-700 hover:bg-rose-100'
              }`}
            >
              <AlertTriangle className="h-3 w-3" />
              <span>Terlewat ({stats.overdueCount})</span>
            </button>
            <button
              onClick={() => setFilterUrgency('URGENT')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                filterUrgency === 'URGENT' ? 'bg-amber-600 text-white shadow-2xs' : 'text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Clock className="h-3 w-3" />
              <span>Mendesak ({stats.urgentCount})</span>
            </button>
            <button
              onClick={() => setFilterUrgency('SAFE')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                filterUrgency === 'SAFE' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>Aman ({stats.safeCount})</span>
            </button>
            <button
              onClick={() => setFilterUrgency('COMPLETED')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                filterUrgency === 'COMPLETED' ? 'bg-teal-600 text-white shadow-2xs' : 'text-teal-700 hover:bg-teal-100'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>Selesai ({stats.completedCount})</span>
            </button>
          </div>
        </div>

        {/* Input Pencarian */}
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari No. SPK / Klien..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* 4. MAIN VIEW: KALENDER GRID atau AGENDA TIMELINE */}
      {viewMode === 'calendar' ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs overflow-x-auto">
          {/* Day Names Header */}
          <div className="grid grid-cols-7 gap-2 min-w-[750px] mb-2 border-b border-slate-200 pb-3">
            {DAY_NAMES.map((dayName, idx) => (
              <div
                key={dayName}
                className={`text-center font-semibold text-xs uppercase tracking-wider py-1 ${
                  idx === 5 || idx === 6 ? 'text-rose-600' : 'text-slate-600'
                }`}
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Calendar Cells Grid */}
          <div className="grid grid-cols-7 gap-2 min-w-[750px]">
            {calendarCells.map((cell) => {
              const hasOrders = cell.orders.length > 0;
              const hasOverdue = cell.orders.some((o) => getDeadlineUrgency(o).status === 'OVERDUE');
              const hasUrgent = cell.orders.some((o) => getDeadlineUrgency(o).status === 'URGENT');

              return (
                <div
                  key={cell.dateKey}
                  className={`min-h-[125px] rounded-xl p-2 flex flex-col justify-between transition-all border ${
                    cell.isToday
                      ? 'bg-indigo-50/30 border-indigo-300 shadow-2xs ring-1 ring-indigo-400/40'
                      : !cell.isCurrentMonth
                      ? 'bg-slate-50/50 border-slate-100 opacity-40'
                      : hasOverdue
                      ? 'bg-rose-50/25 border-rose-200/80 hover:border-rose-300'
                      : hasUrgent
                      ? 'bg-amber-50/20 border-amber-200/80 hover:border-amber-300'
                      : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-2xs'
                  }`}
                >
                  {/* Tanggal & Indikator Hari Ini */}
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`h-6 w-6 flex items-center justify-center rounded-full text-xs font-bold ${
                        cell.isToday
                          ? 'bg-indigo-600 text-white'
                          : cell.isCurrentMonth
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {cell.isToday && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded-md">
                        Hari Ini
                      </span>
                    )}

                    {hasOrders && (
                      <span className="text-[10px] font-mono font-bold text-slate-500">
                        {cell.orders.length} SPK
                      </span>
                    )}
                  </div>

                  {/* List SPK Pada Tanggal Ini */}
                  <div className="space-y-1 flex-1 overflow-y-auto max-h-[140px] pr-0.5 scrollbar-thin">
                    {cell.orders.map((ord) => {
                      const urg = getDeadlineUrgency(ord);
                      const stg = STAGE_CONFIG[ord.productionStatus] || { short: ord.productionStatus, color: 'text-slate-700', bg: 'bg-slate-100' };

                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className={`w-full text-left rounded-xl p-1.5 border transition-all cursor-pointer hover:scale-[1.02] active:scale-95 shadow-2xs ${
                            urg.status === 'OVERDUE'
                              ? 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100'
                              : urg.status === 'URGENT'
                              ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100'
                              : ord.productionStatus === 'COMPLETED'
                              ? 'bg-slate-100 border-slate-300 text-slate-600 line-through'
                              : 'bg-indigo-50/70 border-indigo-200 text-indigo-950 hover:bg-indigo-100'
                          }`}
                          title={`${ord.spkNumber} - ${ord.customerName} (${ord.totalQty} Pcs) - Klik untuk detail`}
                        >
                          <div className="flex items-center justify-between gap-1 leading-tight">
                            <span className="font-mono font-black text-[10px] truncate">
                              {ord.spkNumber}
                            </span>
                            <span className={`text-[8px] font-bold px-1 py-0.2 rounded uppercase ${stg.bg} ${stg.color}`}>
                              {stg.short}
                            </span>
                          </div>

                          <div className="text-[10px] font-bold truncate mt-0.5">
                            {ord.customerName}
                          </div>

                          <div className="flex items-center justify-between text-[9px] text-slate-500 mt-0.5">
                            <span>{ord.totalQty} Pcs</span>
                            <span className={`font-semibold ${urg.status === 'OVERDUE' ? 'text-rose-600 font-bold' : urg.status === 'URGENT' ? 'text-amber-700 font-bold' : ''}`}>
                              {urg.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TIMELINE AGENDA LIST VIEW */
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-slate-900">
              Daftar Urutan Jatuh Tempo Produksi ({filteredOrders.length} Pesanan)
            </h3>
            <span className="text-xs text-slate-500">Urut berdasarkan tanggal deadline</span>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <CalendarIcon className="h-10 w-10 mx-auto mb-2 opacity-30 text-indigo-400" />
              <p className="text-sm font-bold text-slate-600">Tidak ada SPK dengan kriteria tersebut</p>
              <p className="text-xs text-slate-400 mt-1">Coba ubah filter divisi atau kata kunci pencarian</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders
                .sort((a, b) => {
                  const da = parseDeadlineDate(a.deadline)?.getTime() || 0;
                  const db = parseDeadlineDate(b.deadline)?.getTime() || 0;
                  return da - db;
                })
                .map((ord) => {
                  const urg = getDeadlineUrgency(ord);
                  const stg = STAGE_CONFIG[ord.productionStatus] || { label: ord.productionStatus, color: 'text-slate-700', bg: 'bg-slate-100' };

                  return (
                    <div
                      key={ord.id}
                      onClick={() => setSelectedOrder(ord)}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${
                        urg.status === 'OVERDUE'
                          ? 'bg-rose-50/50 border-rose-200 hover:border-rose-400'
                          : urg.status === 'URGENT'
                          ? 'bg-amber-50/50 border-amber-200 hover:border-amber-400'
                          : urg.status === 'COMPLETED'
                          ? 'bg-teal-50/40 border-teal-200 hover:border-teal-400'
                          : 'bg-white border-slate-200 hover:border-indigo-400'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`h-11 w-11 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                            urg.status === 'OVERDUE'
                              ? 'bg-rose-600 text-white'
                              : urg.status === 'URGENT'
                              ? 'bg-amber-500 text-slate-950'
                              : urg.status === 'COMPLETED'
                              ? 'bg-teal-600 text-white'
                              : 'bg-indigo-600 text-white'
                          }`}
                        >
                          <CalendarIcon className="h-5 w-5" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-black text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                              {ord.spkNumber}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${stg.bg} ${stg.color}`}>
                              Tahap: {stg.label}
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                urg.status === 'OVERDUE'
                                  ? 'bg-rose-600 text-white'
                                  : urg.status === 'URGENT'
                                  ? 'bg-amber-400 text-slate-950'
                                  : urg.status === 'COMPLETED'
                                  ? 'bg-teal-100 text-teal-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {urg.label}
                            </span>
                          </div>

                          <h4 className="text-sm font-black text-slate-900">
                            {ord.customerName} &bull; <span className="text-slate-600 font-semibold">{ord.productType} ({ord.totalQty} Pcs)</span>
                          </h4>
                          <p className="text-xs text-slate-500">
                            Bahan: {ord.fabricType} ({ord.fabricColor}) &bull; Telp: {ord.customerPhone}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 sm:mt-0 flex items-center gap-2 self-end sm:self-center">
                        <div className="text-right sm:mr-3">
                          <span className="text-[10px] font-semibold text-slate-400 block uppercase">Target Deadline</span>
                          <span className="text-sm font-black text-slate-900 font-mono">{ord.deadline}</span>
                        </div>
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          Detail SPK
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* 5. MODAL POPUP INSPEKSI DETAIL DEADLINE SPK */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Header Modal */}
            <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-white">
                    Inspeksi Target Deadline SPK
                  </h3>
                  <p className="text-xs text-slate-300 font-mono">
                    {selectedOrder.spkNumber} &bull; Ref Quotation: {selectedOrder.quotationNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-slate-800 text-xs">
              {/* Countdown Alert Banner */}
              {(() => {
                const urg = getDeadlineUrgency(selectedOrder);
                return (
                  <div
                    className={`rounded-2xl p-4 border flex items-center justify-between ${
                      urg.status === 'OVERDUE'
                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                        : urg.status === 'URGENT'
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <AlertTriangle className={`h-6 w-6 shrink-0 ${urg.status === 'OVERDUE' ? 'text-rose-600' : 'text-amber-600'}`} />
                      <div>
                        <span className="font-black text-sm block">Status Deadline: {urg.label}</span>
                        <span className="text-[11px] opacity-80">
                          Target serah terima workshop: <b className="font-mono">{selectedOrder.deadline}</b>
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-white/80 shadow-xs border">
                      {STAGE_CONFIG[selectedOrder.productionStatus]?.short || selectedOrder.productionStatus}
                    </span>
                  </div>
                );
              })()}

              {/* Data Pelanggan & Spesifikasi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Informasi Pelanggan
                  </span>
                  <p className="text-sm font-black text-slate-900">{selectedOrder.customerName}</p>
                  <p className="text-slate-600">Instansi / Komunitas: <b>{selectedOrder.organization || 'Pribadi'}</b></p>
                  <div className="flex items-center gap-2 pt-1">
                    {canContactClient && (
                      <a
                        href={createWhatsAppDirectLink(
                          selectedOrder.customerPhone,
                          `Halo Kak *${selectedOrder.customerName}*! 👋\n\nUpdate dari workshop AL HIJAZ GARMENT untuk pesanan *${selectedOrder.spkNumber}*:\nSaat ini pesanan sedang dikerjakan pada tahap *${STAGE_CONFIG[selectedOrder.productionStatus]?.label || selectedOrder.productionStatus}* dengan target selesai *${selectedOrder.deadline}*.\n\nTerima kasih!`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Chat WhatsApp</span>
                      </a>
                    )}
                    <span className="font-mono text-slate-500">{selectedOrder.customerPhone}</span>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Spesifikasi Produk Konveksi
                  </span>
                  <p className="text-sm font-black text-slate-900">{selectedOrder.productType}</p>
                  <p className="text-slate-600">Bahan Kain: <b>{selectedOrder.fabricType} ({selectedOrder.fabricColor})</b></p>
                  <p className="text-slate-600">Model: <b>{selectedOrder.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'}</b> &bull; Aplikasi: <b>{selectedOrder.applicationType}</b></p>
                  <p className="text-indigo-900 font-black">Total Quantity: {selectedOrder.totalQty} Pcs</p>
                </div>
              </div>

              {/* Rincian Ukuran (Sizes Matrix) */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Matrix Ukuran Pakaian
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.sizes.map((s) => (
                    <span
                      key={s.size}
                      className="rounded-xl bg-white border border-slate-200 px-3 py-1 font-mono font-bold text-slate-800 text-xs shadow-2xs"
                    >
                      {s.size}: <b className="text-indigo-600">{s.qty} Pcs</b>
                    </span>
                  ))}
                </div>
              </div>

              {/* Alur Estafet Terkini */}
              <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">
                    Posisi Alur Rantai Estafet Saat Ini
                  </span>
                  <span className="font-bold text-indigo-950">
                    {STAGE_CONFIG[selectedOrder.productionStatus]?.label || selectedOrder.productionStatus}
                  </span>
                </div>
                {selectedOrder.currentDepartmentNotice && (
                  <p className="text-[11px] text-slate-600 italic bg-white p-2.5 rounded-xl border border-indigo-100">
                    &ldquo;{selectedOrder.currentDepartmentNotice}&rdquo;
                  </p>
                )}
              </div>
            </div>

            {/* Footer Modal Action Buttons */}
            <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>

              <div className="flex items-center gap-2">
                {onViewSpk && (
                  <button
                    type="button"
                    onClick={() => {
                      onViewSpk(selectedOrder);
                      setSelectedOrder(null);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                  >
                    <FileText className="h-3.5 w-3.5 text-amber-400" />
                    <span>Cetak SPK A4</span>
                  </button>
                )}

                {onOpenRelay && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenRelay();
                      setSelectedOrder(null);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-indigo-600/20"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>Buka Rantai Estafet</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
