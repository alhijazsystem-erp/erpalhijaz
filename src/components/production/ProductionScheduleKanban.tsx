'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  AlertTriangle,
  Play,
  Pause,
  Flame,
  CheckCircle2,
  ArrowRight,
  Filter,
  Search,
  ExternalLink,
  Phone,
  FileText,
  Scissors,
  Shirt,
  Sparkles,
  X,
  RefreshCw,
  Plus,
  Sliders,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  User,
  Building2,
  Package,
  Layers,
  ArrowUpRight,
  Zap,
  Info,
  CalendarDays,
  ShieldAlert,
  ArrowDownRight,
  LayoutGrid,
  Kanban as KanbanIcon,
  Trash2,
  PlusCircle,
  TrendingUp,
  Tag,
  Edit3,
  RotateCcw,
  Tv,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, UserRole } from '@/lib/types';
import { formatDateIndo, formatRupiah, generateSpkNumber } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';

export const getOrderMockupUrl = (order?: MockOrder | null): string | undefined => {
  if (!order) return undefined;
  return (
    order.mockupUrl ||
    (order as any).mockupDesign ||
    order.items?.[0]?.mockupUrl ||
    order.ai3dRealisticMockupUrl ||
    order.progressPhotos?.find((p) => p.department === 'WAITING_DESIGN' || p.category === 'MOCKUP')?.photoUrl
  );
};

/**
 * Mengambil daftar rincian size (ukuran) dari pesanan SPK AL HIJAZ
 * Menggabungkan sumber data dari order.sizes, order.items[].sizes, dan order.sizeBreakdown
 */
export function getOrderSizes(order?: any): { size: string; qty: number }[] {
  if (!order) return [];

  // 1. Dari order.sizes
  if (Array.isArray(order.sizes) && order.sizes.length > 0) {
    const valid = order.sizes.filter((s: any) => s && (Number(s.qty) > 0 || Number(s.quantity) > 0));
    if (valid.length > 0) {
      return valid.map((s: any) => ({
        size: String(s.size || s.sizeName || s.name || 'All Size').toUpperCase(),
        qty: Number(s.qty || s.quantity || 0)
      }));
    }
  }

  // 2. Dari order.items[].sizes
  if (Array.isArray(order.items) && order.items.length > 0) {
    const sizeMap = new Map<string, number>();
    for (const it of order.items) {
      if (Array.isArray(it.sizes) && it.sizes.length > 0) {
        for (const s of it.sizes) {
          if (s && (Number(s.qty) > 0 || Number(s.quantity) > 0)) {
            const szName = String(s.size || s.sizeName || s.name || 'All Size').toUpperCase();
            const szQty = Number(s.qty || s.quantity || 0);
            sizeMap.set(szName, (sizeMap.get(szName) || 0) + szQty);
          }
        }
      } else if (it.size) {
        const szName = String(it.size).toUpperCase();
        const szQty = Number(it.qty || it.quantity || 1);
        sizeMap.set(szName, (sizeMap.get(szName) || 0) + szQty);
      }
    }
    if (sizeMap.size > 0) {
      const list: { size: string; qty: number }[] = [];
      sizeMap.forEach((qty, size) => list.push({ size, qty }));
      return list;
    }
  }

  // 3. Dari order.sizeBreakdown string
  if (typeof order.sizeBreakdown === 'string' && order.sizeBreakdown.trim()) {
    const tokens = order.sizeBreakdown.split(/[,;\n]+/).map((t: string) => t.trim()).filter(Boolean);
    const parsed = tokens.map((token: string) => {
      const clean = token.replace(/\s*pcs$/i, '').trim();
      const m = clean.match(/^(.*?)[-:=_\s]+(\d+)$/);
      if (m && m[1]) {
        return { size: m[1].trim().toUpperCase(), qty: parseInt(m[2], 10) || 1 };
      }
      return { size: clean.toUpperCase(), qty: 1 };
    });
    if (parsed.length > 0) return parsed;
  }

  // 4. Fallback jika ada order.size
  if (order.size && typeof order.size === 'string') {
    return [{ size: order.size.toUpperCase(), qty: order.totalQty || 1 }];
  }

  return [];
}

export function formatSizesSummary(sizes: { size: string; qty: number }[]): string {
  if (!sizes || sizes.length === 0) return '';
  return sizes.map((s) => `${s.size}:${s.qty}`).join(' ');
}

interface ProductionScheduleKanbanProps {
  orders: MockOrder[];
  currentRole?: UserRole;
  onUpdateOrder: (updatedOrder: MockOrder) => void;
  onSaveNewOrder?: (newOrder: MockOrder) => void;
  onOpenNewOrder?: (presetWorkstation?: string) => void;
  onViewSpk?: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onOpenRelay?: () => void;
  onOpenCalendar?: () => void;
  onOpenCommandFloor?: () => void;
  initialTvMode?: boolean;
  isStandaloneTv?: boolean;
}

// Workstation row definitions for Model 1 Timeline
export interface WorkstationRowDef {
  id: string;
  code: string;
  title: string;
  operator: string;
  category: 'SEWING' | 'CUTTING' | 'APPLICATION' | 'FINISHING' | 'MAKLON';
  badgeBg: string;
  isCustom?: boolean;
  dailyCapacity?: number;
}

const DEFAULT_TIMELINE_WORKSTATIONS: WorkstationRowDef[] = [
  { id: 'meja-1', code: 'MEJA 1', title: 'Meja Jahit 1', operator: 'Pak Engkas (Kepala Jahit)', category: 'SEWING', badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-200' },
  { id: 'meja-2', code: 'MEJA 2', title: 'Meja Jahit 2', operator: 'Khalih (Operator Jahit)', category: 'SEWING', badgeBg: 'bg-blue-100 text-blue-900 border-blue-200' },
  { id: 'meja-3', code: 'MEJA 3', title: 'Meja Jahit 3', operator: 'A Away (Operator Jahit)', category: 'SEWING', badgeBg: 'bg-amber-100 text-amber-900 border-amber-200' },
  { id: 'mitra-maklon', code: 'MITRA MAKLON', title: 'Mitra Produksi CMT', operator: 'Mitra Jahit Eksternal', category: 'MAKLON', badgeBg: 'bg-slate-100 text-slate-800 border-slate-200' },
];

export type SewingReadinessStatus = 'READY_TO_SEW' | 'IN_PIPELINE_PREPARATION';

export interface StagePipelineInfo {
  label: string;
  shortTag: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  readiness: SewingReadinessStatus;
  leadTimeDays: number;
  stageName: string;
}

export function getStagePipelineInfo(stage?: string): StagePipelineInfo {
  switch (stage) {
    case 'SEWING':
      return {
        label: 'Siap Jahit (Di Meja Jahit)',
        shortTag: 'SIAP JAHIT',
        accentBg: 'bg-emerald-500',
        accentText: 'text-white',
        accentBorder: 'border-emerald-600',
        readiness: 'READY_TO_SEW',
        leadTimeDays: 0,
        stageName: '06 Operator Jahit',
      };
    case 'APPLICATION':
      return {
        label: 'Antrean: Sablon & Bordir',
        shortTag: 'SABLON/BORDIR',
        accentBg: 'bg-amber-100',
        accentText: 'text-amber-950',
        accentBorder: 'border-amber-400',
        readiness: 'IN_PIPELINE_PREPARATION',
        leadTimeDays: 1,
        stageName: '05 Sablon / Bordir',
      };
    case 'CUTTING':
      return {
        label: 'Antrean: Meja Potong',
        shortTag: 'POTONG KAIN',
        accentBg: 'bg-teal-100',
        accentText: 'text-teal-950',
        accentBorder: 'border-teal-400',
        readiness: 'IN_PIPELINE_PREPARATION',
        leadTimeDays: 2,
        stageName: '04 Meja Potong',
      };
    case 'WAITING_PURCHASING':
      return {
        label: 'Antrean: Pengadaan Bahan',
        shortTag: 'BELANJA KAIN',
        accentBg: 'bg-orange-100',
        accentText: 'text-orange-950',
        accentBorder: 'border-orange-400',
        readiness: 'IN_PIPELINE_PREPARATION',
        leadTimeDays: 4,
        stageName: '03 Purchasing Bahan',
      };
    case 'WAITING_APPROVAL':
      return {
        label: 'Antrean: Menunggu ACC Desain',
        shortTag: 'ACC DESAIN',
        accentBg: 'bg-pink-100',
        accentText: 'text-pink-950',
        accentBorder: 'border-pink-400',
        readiness: 'IN_PIPELINE_PREPARATION',
        leadTimeDays: 5,
        stageName: '02B ACC Konsumen',
      };
    case 'WAITING_DESIGN':
      return {
        label: 'Antrean: Proses Desain',
        shortTag: 'DESAIN MOCKUP',
        accentBg: 'bg-purple-100',
        accentText: 'text-purple-950',
        accentBorder: 'border-purple-400',
        readiness: 'IN_PIPELINE_PREPARATION',
        leadTimeDays: 6,
        stageName: '02 Desain Grafis',
      };
    case 'WAITING_DP':
      return {
        label: 'Antrean: Baru DP / Verifikasi',
        shortTag: 'BARU DP',
        accentBg: 'bg-blue-100',
        accentText: 'text-blue-950',
        accentBorder: 'border-blue-400',
        readiness: 'IN_PIPELINE_PREPARATION',
        leadTimeDays: 7,
        stageName: '01 Marketing & DP',
      };
    default:
      return {
        label: 'QC & Siap Kirim',
        shortTag: 'QC/KIRIM',
        accentBg: 'bg-slate-200',
        accentText: 'text-slate-800',
        accentBorder: 'border-slate-300',
        readiness: 'READY_TO_SEW',
        leadTimeDays: 0,
        stageName: 'Finishing / QC',
      };
  }
}

const PRESET_HOLD_REASONS = [
  'Didahulukan untuk pengerjaan SPK Prioritas Darurat (Urgent)',
  'Menunggu pasokan kain tambahan / restok bahan baku',
  'Menunggu konfirmasi revisi desain atau bordir dari pemesan',
  'Kendala teknis mesin jahit / peralatan bengkel kerja',
  'Menunggu kancing / resleting / aksesoris spesifik'
];

const INDO_MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const INDO_DAY_NAMES_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const INDO_DAY_NAMES_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function parseIndoTimestampToIso(ts?: string): string | null {
  if (!ts) return null;
  const months: Record<string, string> = {
    januari: '01', februari: '02', maret: '03', april: '04',
    mei: '05', juni: '06', juli: '07', agustus: '08',
    september: '09', oktober: '10', november: '11', desember: '12'
  };
  const m = ts.match(/(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/);
  if (m) {
    const day = m[1].padStart(2, '0');
    const monthKey = m[2].toLowerCase();
    const month = months[monthKey];
    const year = m[3];
    if (month) return `${year}-${month}-${day}`;
  }
  try {
    const d = new Date(ts);
    if (!isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  } catch {}
  return null;
}

export function getOrderEntryDateAfterDp(order: MockOrder): string {
  // 1. Tanggal pembayaran DP pertama dari mutasi pembayaran resmi
  if (order.payments && Array.isArray(order.payments) && order.payments.length > 0) {
    const dpPayment = order.payments.find((p) => p.amount > 0 && p.date);
    if (dpPayment?.date) return dpPayment.date.slice(0, 10);
    if (order.payments[0]?.date) return order.payments[0].date.slice(0, 10);
  }

  // 2. Oper stasiun estafet setelah DP (WAITING_DESIGN, WAITING_APPROVAL, WAITING_PURCHASING, CUTTING, SEWING, WAITING_DP)
  if (order.stageTimestamps) {
    const tsStr = order.stageTimestamps.WAITING_DESIGN || 
                  order.stageTimestamps.WAITING_APPROVAL || 
                  order.stageTimestamps.WAITING_PURCHASING || 
                  order.stageTimestamps.CUTTING || 
                  order.stageTimestamps.SEWING || 
                  order.stageTimestamps.WAITING_DP;
    if (tsStr) {
      const parsed = parseIndoTimestampToIso(tsStr);
      if (parsed) return parsed;
    }
  }

  // 3. dpDate jika tersimpan khusus
  if (order.dpDate) return order.dpDate.slice(0, 10);

  // 4. Fallback orderDate atau tanggal pembuatan SPK
  if (order.orderDate) return order.orderDate.slice(0, 10);
  if (order.createdAt) return order.createdAt.slice(0, 10);

  return '';
}

/**
 * Robust date parser: Mengonversi format YYYY-MM-DD, DD/MM/YYYY, timestamp Indonesia, atau ISO date
 * menjadi representasi numerik (year, month 0-indexed, day) tanpa terkena pergeseran zona waktu UTC.
 */
export function parseDateToYearMonthDay(dateStr?: string): { year: number; month: number; day: number } | null {
  if (!dateStr) return null;
  const clean = String(dateStr).trim();
  // 1. Format YYYY-MM-DD (Standar HTML5 input date & ISO)
  const mYmd = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (mYmd) {
    return {
      year: parseInt(mYmd[1], 10),
      month: parseInt(mYmd[2], 10) - 1,
      day: parseInt(mYmd[3], 10),
    };
  }
  // 2. Format DD/MM/YYYY atau DD-MM-YYYY
  const mDmy = clean.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (mDmy) {
    return {
      year: parseInt(mDmy[3], 10),
      month: parseInt(mDmy[2], 10) - 1,
      day: parseInt(mDmy[1], 10),
    };
  }
  // 3. Format Tanggal Teks Indonesia (Contoh: "25 November 2026, 11.14 WIB")
  const parsedIndo = parseIndoTimestampToIso(clean);
  if (parsedIndo) {
    const mIndo = parsedIndo.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (mIndo) {
      return {
        year: parseInt(mIndo[1], 10),
        month: parseInt(mIndo[2], 10) - 1,
        day: parseInt(mIndo[3], 10),
      };
    }
  }
  // 4. Fallback JavaScript Date
  const d = new Date(clean);
  if (!isNaN(d.getTime())) {
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
    };
  }
  return null;
}

export const ProductionScheduleKanban: React.FC<ProductionScheduleKanbanProps> = ({
  orders,
  currentRole,
  onUpdateOrder,
  onSaveNewOrder,
  onOpenNewOrder,
  onViewSpk,
  onViewInvoice,
  onOpenRelay,
  onOpenCalendar,
  onOpenCommandFloor,
  initialTvMode = false,
  isStandaloneTv = false,
}) => {
  // Primary View Mode: Default to 'TIMELINE_SPK' (Timeline Produksi Keseluruhan)
  const [viewMode, setViewMode] = useState<'TIMELINE_SPK' | 'TIMELINE_MEJA' | 'KANBAN'>('TIMELINE_SPK');

  // Mode TV Monitor Workshop (Layar TV Penjahit)
  const [isTvMode, setIsTvMode] = useState<boolean>(initialTvMode || false);
  const [tvScale, setTvScale] = useState<'NORMAL' | 'LARGE' | 'EXTRA_LARGE'>('LARGE');
  const [tvClock, setTvClock] = useState<string>('');
  const [tvDateStr, setTvDateStr] = useState<string>('');

  // Sinkronisasi Jam Realtime TV Workshop
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
      const dayName = INDO_DAY_NAMES_FULL[now.getDay()];
      const dateFormatted = `${dayName}, ${now.getDate()} ${INDO_MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
      setTvClock(timeStr);
      setTvDateStr(dateFormatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Handler Fullscreen TV
  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Filter & Sort State untuk Timeline SPK Keseluruhan
  const [spkStageFilter, setSpkStageFilter] = useState<string>('ALL');
  const [spkSortBy, setSpkSortBy] = useState<'DEADLINE' | 'ORDER_DATE' | 'QTY' | 'STAGE'>('DEADLINE');
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  // Filter Kesiapan: 'ALL' (Siap Jahit + Antrean Persiapan), 'READY_ONLY', 'PIPELINE_ONLY'
  const [readinessFilter, setReadinessFilter] = useState<'ALL' | 'READY_ONLY' | 'PIPELINE_ONLY'>('ALL');

  // Seluruh Meja Jahit Aktif (Default + Custom yang bisa diedit oleh user)
  const [workstations, setWorkstations] = useState<WorkstationRowDef[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_all_sewing_workstations_v2');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
        const oldCustom = localStorage.getItem('armey_custom_sewing_tables_v1');
        if (oldCustom) {
          const parsedOld = JSON.parse(oldCustom);
          if (Array.isArray(parsedOld) && parsedOld.length > 0) {
            return [...DEFAULT_TIMELINE_WORKSTATIONS, ...parsedOld];
          }
        }
      } catch {}
    }
    return DEFAULT_TIMELINE_WORKSTATIONS;
  });

  // Modal Tambah Meja Jahit Baru
  const [isAddTableModalOpen, setIsAddTableModalOpen] = useState(false);
  const [newTableForm, setNewTableForm] = useState({
    code: 'MEJA 4',
    title: 'Meja Jahit 4',
    operator: '',
    category: 'SEWING' as const,
    dailyCapacity: 25,
  });

  // Modal Edit Meja Jahit (Setiap Meja Bisa Diedit)
  const [isEditTableModalOpen, setIsEditTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<WorkstationRowDef | null>(null);
  const [editTableForm, setEditTableForm] = useState({
    code: '',
    title: '',
    operator: '',
    category: 'SEWING' as 'SEWING' | 'MAKLON',
    dailyCapacity: 25,
  });

  // Month & Year state for Model 1 Timeline
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth());

  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkstationFilter, setSelectedWorkstationFilter] = useState('ALL');

  // Modal Dialog States
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<MockOrder | null>(null);
  const [orderToHold, setOrderToHold] = useState<MockOrder | null>(null);
  const [holdReasonInput, setHoldReasonInput] = useState('');
  const [customHoldNote, setCustomHoldNote] = useState('');

  // Quick Schedule Allocation Modal (when clicking empty slot on timeline)
  const [emptySlotModal, setEmptySlotModal] = useState<{
    isOpen: boolean;
    workstationName: string;
    targetDateStr: string;
  }>({
    isOpen: false,
    workstationName: '',
    targetDateStr: '',
  });

  // State Modal Tambah / Alokasikan SPK ke Meja Jahit
  const [addSpkModalTab, setAddSpkModalTab] = useState<'ALLOCATE' | 'QUICK_NEW'>('ALLOCATE');
  const [addSpkSearchQuery, setAddSpkSearchQuery] = useState('');
  const [addSpkFilterType, setAddSpkFilterType] = useState<'ALL' | 'READY' | 'PIPELINE'>('ALL');
  const [quickNewSpkForm, setQuickNewSpkForm] = useState({
    spkNumber: '',
    customerName: '',
    organization: '',
    customerPhone: '',
    productType: 'Kemeja PDH/PDL',
    fabricType: 'American Drill Unione',
    fabricColor: 'Navy 312',
    totalQty: 24,
    scheduleStartDate: '',
    scheduleEndDate: '',
    productionPriority: 'NORMAL' as 'NORMAL' | 'URGENT' | 'HIGH',
    notes: '',
  });

  // Handler: Alokasikan SPK yang sudah ada ke meja jahit
  const handleAllocateOrderToMeja = useCallback((order: MockOrder) => {
    if (!emptySlotModal.workstationName) return;

    const startDate = emptySlotModal.targetDateStr || new Date().toISOString().slice(0, 10);
    let endDate = order.deadline;
    if (!endDate || new Date(endDate) < new Date(startDate)) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + 3);
      endDate = d.toISOString().slice(0, 10);
    }

    const updated: MockOrder = {
      ...order,
      assignedWorkstation: emptySlotModal.workstationName,
      productionStatus: 'SEWING',
      scheduleStartDate: startDate,
      scheduleEndDate: order.scheduleEndDate || endDate,
    };
    onUpdateOrder(updated);
    setEmptySlotModal({ isOpen: false, workstationName: '', targetDateStr: '' });
  }, [emptySlotModal, onUpdateOrder]);

  // Handler: Buat & Tambah SPK Baru Langsung di Meja Jahit
  const handleSaveQuickNewSpk = useCallback(() => {
    if (!quickNewSpkForm.customerName.trim() || !emptySlotModal.workstationName) return;

    const startDate = quickNewSpkForm.scheduleStartDate || emptySlotModal.targetDateStr || new Date().toISOString().slice(0, 10);
    const endDate = quickNewSpkForm.scheduleEndDate || (() => {
      const d = new Date(startDate);
      d.setDate(d.getDate() + 4);
      return d.toISOString().slice(0, 10);
    })();

    const newSpkNum = quickNewSpkForm.spkNumber.trim() || generateSpkNumber(orders);
    const qty = Number(quickNewSpkForm.totalQty) || 24;
    const estPrice = qty * 95000;

    const newOrder: MockOrder = {
      id: `ord-sewing-${Date.now()}`,
      spkNumber: newSpkNum,
      quotationNumber: `QUO-${new Date().toISOString().slice(0, 7).replace('-', '')}-${String(Date.now()).slice(-4)}`,
      customerName: quickNewSpkForm.customerName.trim(),
      customerPhone: quickNewSpkForm.customerPhone.trim() || '081200000000',
      organization: quickNewSpkForm.organization.trim(),
      productType: quickNewSpkForm.productType || 'Kemeja PDH/PDL',
      fabricType: quickNewSpkForm.fabricType || 'American Drill',
      fabricColor: quickNewSpkForm.fabricColor.trim() || 'Navy',
      sleeveType: 'SHORT',
      applicationType: 'Bordir Komputer',
      sizes: [{ size: 'All Size', qty: qty, surcharge: 0 }],
      totalQty: qty,
      basePricePerPcs: 95000,
      moqSurchargePerPcs: 0,
      totalPrice: estPrice,
      dpAmount: estPrice * 0.5,
      remainingAmount: estPrice * 0.5,
      paymentStatus: 'DP_PAID',
      productionStatus: 'SEWING',
      designStatus: 'APPROVED',
      deadline: endDate,
      scheduleStartDate: startDate,
      scheduleEndDate: endDate,
      assignedWorkstation: emptySlotModal.workstationName,
      productionPriority: quickNewSpkForm.productionPriority,
      orderDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
      notes: quickNewSpkForm.notes,
    };

    if (onSaveNewOrder) {
      onSaveNewOrder(newOrder);
    } else {
      onUpdateOrder(newOrder);
    }

    setEmptySlotModal({ isOpen: false, workstationName: '', targetDateStr: '' });
    setQuickNewSpkForm({
      spkNumber: '',
      customerName: '',
      organization: '',
      customerPhone: '',
      productType: 'Kemeja PDH/PDL',
      fabricType: 'American Drill Unione',
      fabricColor: 'Navy 312',
      totalQty: 24,
      scheduleStartDate: '',
      scheduleEndDate: '',
      productionPriority: 'NORMAL',
      notes: '',
    });
  }, [quickNewSpkForm, emptySlotModal, orders, onSaveNewOrder, onUpdateOrder]);

  // Daftar pesanan yang dapat dialokasikan ke meja jahit dalam modal alokasi
  const availableOrdersForModal = useMemo(() => {
    return orders.filter((order) => {
      if (!order || !order.id || !order.spkNumber) return false;

      if (addSpkFilterType === 'READY' && order.productionStatus !== 'SEWING') return false;
      if (addSpkFilterType === 'PIPELINE' && order.productionStatus === 'SEWING') return false;

      if (addSpkSearchQuery.trim()) {
        const q = addSpkSearchQuery.toLowerCase().trim();
        const mSpk = order.spkNumber?.toLowerCase().includes(q);
        const mCust = order.customerName?.toLowerCase().includes(q);
        const mProd = order.productType?.toLowerCase().includes(q);
        const mFab = order.fabricType?.toLowerCase().includes(q);
        if (!mSpk && !mCust && !mProd && !mFab) return false;
      }

      return true;
    });
  }, [orders, addSpkFilterType, addSpkSearchQuery]);

  // Edit Schedule Modal Form State
  const [scheduleForm, setScheduleForm] = useState({
    scheduleStartDate: '',
    scheduleEndDate: '',
    deadline: '',
    productionPriority: 'NORMAL' as 'NORMAL' | 'URGENT' | 'HIGH',
    assignedWorkstation: 'Meja Jahit 1 (Pak Engkas)',
    isHold: false,
    holdReason: '',
    syncDeadlineToSchedule: true,
  });

  // Handler: Tambah Meja Jahit Baru
  const handleAddSewingTable = useCallback(() => {
    if (!newTableForm.title.trim()) return;
    const customCount = workstations.filter((w) => w.isCustom).length;
    const nextNumber = customCount + 4;
    const newId = `ws-custom-sewing-${Date.now()}`;
    const newRow: WorkstationRowDef = {
      id: newId,
      code: newTableForm.code.trim().toUpperCase() || `MEJA ${nextNumber}`,
      title: newTableForm.title.trim(),
      operator: newTableForm.operator.trim() || 'Operator Jahit',
      category: newTableForm.category,
      badgeBg: 'bg-purple-100 text-purple-900 border-purple-200',
      isCustom: true,
      dailyCapacity: newTableForm.dailyCapacity,
    };

    const updated = [...workstations, newRow];
    setWorkstations(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_all_sewing_workstations_v2', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));
    }

    setIsAddTableModalOpen(false);
    setNewTableForm({
      code: `MEJA ${updated.length + 1}`,
      title: `Meja Jahit ${updated.length + 1}`,
      operator: '',
      category: 'SEWING',
      dailyCapacity: 25,
    });
  }, [newTableForm, workstations]);

  // Handler: Buka Modal Edit Meja
  const handleOpenEditTableModal = useCallback((ws: WorkstationRowDef) => {
    setEditingTable(ws);
    setEditTableForm({
      code: ws.code,
      title: ws.title,
      operator: ws.operator,
      category: ws.category === 'MAKLON' ? 'MAKLON' : 'SEWING',
      dailyCapacity: ws.dailyCapacity || 25,
    });
    setIsEditTableModalOpen(true);
  }, []);

  // Handler: Simpan Perubahan Edit Meja
  const handleSaveEditedTable = useCallback(() => {
    if (!editingTable || !editTableForm.title.trim()) return;
    const updated = workstations.map((ws) => {
      if (ws.id === editingTable.id) {
        return {
          ...ws,
          code: editTableForm.code.trim().toUpperCase() || ws.code,
          title: editTableForm.title.trim(),
          operator: editTableForm.operator.trim() || 'Operator Jahit',
          category: editTableForm.category,
          dailyCapacity: editTableForm.dailyCapacity,
        };
      }
      return ws;
    });

    setWorkstations(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_all_sewing_workstations_v2', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));
    }
    setIsEditTableModalOpen(false);
    setEditingTable(null);
  }, [editingTable, editTableForm, workstations]);

  // Handler: Kembalikan Meja Default ke Bawaan
  const handleResetDefaultWorkstation = useCallback((id: string) => {
    const defaultItem = DEFAULT_TIMELINE_WORKSTATIONS.find((d) => d.id === id);
    if (defaultItem) {
      const updated = workstations.map((ws) => (ws.id === id ? defaultItem : ws));
      setWorkstations(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_all_sewing_workstations_v2', JSON.stringify(updated));
        window.dispatchEvent(new Event('storage'));
      }
    }
    setIsEditTableModalOpen(false);
    setEditingTable(null);
  }, [workstations]);

  // Handler: Hapus Meja Kustom
  const handleDeleteWorkstation = useCallback((id: string) => {
    const updated = workstations.filter((t) => t.id !== id);
    setWorkstations(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_all_sewing_workstations_v2', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));
    }
    setIsEditTableModalOpen(false);
    setEditingTable(null);
  }, [workstations]);

  // Seluruh Meja Jahit Aktif (Bawaan + Kustom yang Ditambahkan)
  const displayedWorkstations = useMemo<WorkstationRowDef[]>(() => {
    return workstations;
  }, [workstations]);

  // Workstation options list for assignment dropdown
  const availableWorkstationOptions = useMemo(() => {
    return workstations.map((t) => `${t.title} (${t.operator})`);
  }, [workstations]);

  // Open Edit/Detail Modal
  const handleOpenDetailModal = useCallback((order: MockOrder) => {
    setSelectedOrderForDetail(order);
    const todayStr = new Date().toISOString().slice(0, 10);
    const initialStart = order.scheduleStartDate || order.orderDate || todayStr;
    const initialEnd = order.scheduleEndDate || order.deadline || todayStr;
    // Jika deadline SPK tercatat di masa lalu (sebelum jadwal mulai), anggap kedaluwarsa dan defaultkan ke target jadwal selesai
    const isPastDeadline = Boolean(order.deadline && initialStart && order.deadline < initialStart);
    const initialDeadline = isPastDeadline ? initialEnd : (order.deadline || initialEnd);

    setScheduleForm({
      scheduleStartDate: initialStart,
      scheduleEndDate: initialEnd,
      deadline: initialDeadline,
      productionPriority: order.productionPriority || 'NORMAL',
      assignedWorkstation: order.assignedWorkstation || 'Meja Jahit 1 (Pak Engkas)',
      isHold: Boolean(order.isHold),
      holdReason: order.holdReason || '',
      syncDeadlineToSchedule: isPastDeadline || (order.deadline === initialEnd) || !order.deadline,
    });
  }, []);

  // Save Schedule Changes
  const handleSaveScheduleChanges = useCallback(() => {
    if (!selectedOrderForDetail) return;
    const finalDeadline = scheduleForm.syncDeadlineToSchedule
      ? (scheduleForm.scheduleEndDate || scheduleForm.deadline)
      : (scheduleForm.deadline || scheduleForm.scheduleEndDate || selectedOrderForDetail.deadline);

    const updated: MockOrder = {
      ...selectedOrderForDetail,
      scheduleStartDate: scheduleForm.scheduleStartDate,
      scheduleEndDate: scheduleForm.scheduleEndDate,
      deadline: finalDeadline,
      productionPriority: scheduleForm.productionPriority,
      assignedWorkstation: scheduleForm.assignedWorkstation,
      isHold: scheduleForm.isHold,
      holdReason: scheduleForm.isHold ? scheduleForm.holdReason : undefined,
      holdTimestamp: scheduleForm.isHold ? (selectedOrderForDetail.holdTimestamp || new Date().toISOString()) : undefined,
    };
    onUpdateOrder(updated);
    setSelectedOrderForDetail(null);
  }, [selectedOrderForDetail, scheduleForm, onUpdateOrder]);

  // Quick Action: Put Order on Hold
  const handleConfirmHoldOrder = useCallback(() => {
    if (!orderToHold) return;
    const finalReason = customHoldNote.trim() || holdReasonInput || 'Dijeda sementara oleh kepala produksi';
    const updated: MockOrder = {
      ...orderToHold,
      isHold: true,
      holdReason: finalReason,
      holdTimestamp: new Date().toISOString(),
    };
    onUpdateOrder(updated);
    setOrderToHold(null);
    setHoldReasonInput('');
    setCustomHoldNote('');
  }, [orderToHold, holdReasonInput, customHoldNote, onUpdateOrder]);

  // Quick Action: Resume Held Order
  const handleResumeOrder = useCallback((order: MockOrder) => {
    const updated: MockOrder = {
      ...order,
      isHold: false,
      holdReason: undefined,
      holdTimestamp: undefined,
    };
    onUpdateOrder(updated);
  }, [onUpdateOrder]);

  // Quick Action: Fast-Track to Urgent
  const handleSetUrgent = useCallback((order: MockOrder) => {
    const updated: MockOrder = {
      ...order,
      productionPriority: 'URGENT',
    };
    onUpdateOrder(updated);
  }, [onUpdateOrder]);

  // Quick Action: Revert to Normal Priority
  const handleSetNormalPriority = useCallback((order: MockOrder) => {
    const updated: MockOrder = {
      ...order,
      productionPriority: 'NORMAL',
    };
    onUpdateOrder(updated);
  }, [onUpdateOrder]);

  // Month Navigation Handlers
  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleGoCurrentMonth = () => {
    const now = new Date();
    setSelectedYear(now.getFullYear());
    setSelectedMonth(now.getMonth());
  };

  // Calculate work days between two date strings
  const calculateWorkDays = (startStr?: string, endStr?: string) => {
    if (!startStr || !endStr) return 0;
    try {
      const s = new Date(startStr);
      const e = new Date(endStr);
      const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
      return Math.max(1, diff + 1);
    } catch {
      return 1;
    }
  };

  // Hitung jumlah SPK per tahapan estafet hulu
  const stageCounts = useMemo(() => {
    let readySewing = 0;
    let application = 0;
    let cutting = 0;
    let purchasing = 0;
    let designAndAcc = 0;
    let waitingDp = 0;

    orders.forEach((o) => {
      if (!o || !o.id) return;
      if (o.productionStatus === 'SEWING') readySewing++;
      else if (o.productionStatus === 'APPLICATION') application++;
      else if (o.productionStatus === 'CUTTING') cutting++;
      else if (o.productionStatus === 'WAITING_PURCHASING') purchasing++;
      else if (o.productionStatus === 'WAITING_DESIGN' || o.productionStatus === 'WAITING_APPROVAL') designAndAcc++;
      else if (o.productionStatus === 'WAITING_DP') waitingDp++;
    });

    return {
      readySewing,
      application,
      cutting,
      purchasing,
      designAndAcc,
      waitingDp,
      totalPipeline: application + cutting + purchasing + designAndAcc + waitingDp,
    };
  }, [orders]);

  // Filter orders based on search, workstation, and readiness filter
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (!order || !order.id || !order.spkNumber) return false;

      // Filter Tingkat Kesiapan (Siap Jahit vs Antrean Persiapan)
      const isReadyToSew = order.productionStatus === 'SEWING';
      if (readinessFilter === 'READY_ONLY' && !isReadyToSew) return false;
      if (readinessFilter === 'PIPELINE_ONLY' && isReadyToSew) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchSpk = order.spkNumber?.toLowerCase().includes(q);
        const matchCust = order.customerName?.toLowerCase().includes(q);
        const matchOrg = order.organization?.toLowerCase().includes(q);
        const matchProd = order.productType?.toLowerCase().includes(q);
        if (!matchSpk && !matchCust && !matchOrg && !matchProd) return false;
      }

      if (selectedWorkstationFilter !== 'ALL') {
        const assigned = order.assignedWorkstation || 'Meja Jahit 1 (Pak Engkas)';
        if (!assigned.toLowerCase().includes(selectedWorkstationFilter.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [orders, readinessFilter, searchQuery, selectedWorkstationFilter]);

  // Group into Kanban Lanes
  const { urgentOrders, activeOrders, holdOrders, queueOrders, completedOrders } = useMemo(() => {
    const urgent: MockOrder[] = [];
    const active: MockOrder[] = [];
    const hold: MockOrder[] = [];
    const queue: MockOrder[] = [];
    const completed: MockOrder[] = [];

    filteredOrders.forEach((order) => {
      if (
        order.productionStatus === 'QC_PACKING' ||
        order.productionStatus === 'WAITING_FINAL_PAYMENT' ||
        order.productionStatus === 'WAITING_SHIPPING' ||
        order.productionStatus === 'COMPLETED'
      ) {
        completed.push(order);
        return;
      }

      if (order.isHold) {
        hold.push(order);
        return;
      }

      if (order.productionPriority === 'URGENT') {
        urgent.push(order);
        return;
      }

      if (order.productionStatus === 'SEWING') {
        active.push(order);
        return;
      }

      // Seluruh pesanan persiapan (sablon, potong, bahan, desain, dp) masuk ke upcoming queue
      queue.push(order);
    });

    queue.sort((a, b) => {
      const dateA = a.scheduleStartDate || a.deadline || '9999-99-99';
      const dateB = b.scheduleStartDate || b.deadline || '9999-99-99';
      return dateA.localeCompare(dateB);
    });

    return {
      urgentOrders: urgent,
      activeOrders: active,
      holdOrders: hold,
      queueOrders: queue,
      completedOrders: completed,
    };
  }, [filteredOrders]);

  // Days in selected month for Timeline Grid
  const daysInMonth = useMemo(() => {
    const totalDays = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const daysArr: number[] = [];
    for (let i = 1; i <= totalDays; i++) {
      daysArr.push(i);
    }
    return daysArr;
  }, [selectedYear, selectedMonth]);

  // Check if today is in selected month
  const todayInfo = useMemo(() => {
    const now = new Date();
    const isCurrentMonth = now.getFullYear() === selectedYear && now.getMonth() === selectedMonth;
    return {
      isCurrentMonth,
      dayNumber: now.getDate(),
    };
  }, [selectedYear, selectedMonth]);

  // Visual Styling Balok Jadwal Meja Jahit (Solid, Tegas, Tanpa Garis Putus-Putus)
  const getBarColorClasses = (order: MockOrder, index: number) => {
    const isHold = order.isHold;
    const isUrgent = order.productionPriority === 'URGENT';

    if (isHold) {
      return 'bg-amber-400 border border-amber-600 text-amber-950 font-black shadow-xs';
    }

    if (isUrgent) {
      return 'bg-rose-600 border border-rose-700 text-white font-black ring-2 ring-rose-400 shadow-md';
    }

    const solidColors = [
      'bg-emerald-600 border border-emerald-700 text-white font-bold shadow-xs',
      'bg-blue-600 border border-blue-700 text-white font-bold shadow-xs',
      'bg-indigo-600 border border-indigo-700 text-white font-bold shadow-xs',
      'bg-teal-600 border border-teal-700 text-white font-bold shadow-xs',
      'bg-purple-600 border border-purple-700 text-white font-bold shadow-xs',
      'bg-cyan-600 border border-cyan-700 text-white font-bold shadow-xs',
    ];
    const hash = (order.spkNumber || order.id || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return solidColors[(hash + index) % solidColors.length];
  };

  // Helper: Match order to workstation row (Khusus Pesanan Yang Sedang di Meja Jahit)
  const matchOrderToWorkstation = useCallback((order: MockOrder, row: WorkstationRowDef): boolean => {
    // KHUSUS MEJA JAHIT: Hanya pesanan yang posisinya sudah berada di estafet jahit (SEWING)
    if (order.productionStatus !== 'SEWING') return false;

    const assigned = (order.assignedWorkstation || '').toLowerCase();
    if (assigned) {
      const rowCodeClean = row.code.toLowerCase();
      const rowTitleClean = row.title.toLowerCase();
      if (assigned.includes(rowCodeClean) || assigned.includes(rowTitleClean)) {
        return true;
      }
      if (row.operator && assigned.includes(row.operator.toLowerCase().slice(0, 5))) {
        return true;
      }
      if (row.id === 'meja-1' && assigned.includes('engkas')) return true;
      if (row.id === 'meja-2' && assigned.includes('khalih')) return true;
      if (row.id === 'meja-3' && assigned.includes('away')) return true;
      if (row.id === 'mitra-maklon' && (assigned.includes('maklon') || assigned.includes('mitra'))) return true;
    } else {
      // Jika status sudah di jahit tapi belum ada assigned meja, default ke Meja 1
      if (row.id === 'meja-1') return true;
    }

    // Keroyokan proyek besar (> 1000 pcs)
    if (order.spkNumber?.includes('024') || (order.totalQty && order.totalQty > 1000)) {
      if (row.id === 'meja-1' || row.id === 'meja-2' || row.id === 'meja-3') return true;
    }

    return false;
  }, []);

  // Compute Bars for Each Workstation in the selected month
  const workstationBarsMap = useMemo(() => {
    const map = new Map<string, Array<{
      order: MockOrder;
      colStart: number;
      colSpan: number;
      isStartsBeforeMonth: boolean;
      isEndsAfterMonth: boolean;
      colorClass: string;
      stageInfo: StagePipelineInfo;
    }>>();

    const totalDaysInSelectedMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const monthStartKey = selectedYear * 10000 + (selectedMonth + 1) * 100 + 1;
    const monthEndKey = selectedYear * 10000 + (selectedMonth + 1) * 100 + totalDaysInSelectedMonth;

    displayedWorkstations.forEach((ws) => {
      const bars: any[] = [];
      const assignedOrders = filteredOrders.filter((o) => matchOrderToWorkstation(o, ws));

      assignedOrders.forEach((order, idx) => {
        // 1. Tanggal Mulai Pengerjaan Meja:
        // Prioritas utama: scheduleStartDate yang ditentukan pengguna.
        // Jika belum diset, gunakan tanggal saat SPK masuk ke tahap SEWING (stageTimestamps.SEWING) atau orderDate.
        let startStr = order.scheduleStartDate;
        if (!startStr) {
          if (order.stageTimestamps?.SEWING) {
            const p = parseIndoTimestampToIso(order.stageTimestamps.SEWING);
            if (p) startStr = p;
          }
          if (!startStr) {
            startStr = order.orderDate || `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`;
          }
        }

        // 2. Tanggal Target Selesai di Meja:
        // Prioritas utama: scheduleEndDate yang ditentukan pengguna.
        // Jika belum diset jadwal selesai khusus:
        // Cek apakah deadline SPK valid dan >= startStr.
        let endStr = order.scheduleEndDate;
        if (!endStr) {
          if (order.deadline && order.deadline >= startStr) {
            endStr = order.deadline;
          } else {
            // Deadline SPK di masa lampau (sudah kedaluwarsa sebelum mulai jahit),
            // HINDARI menarik balok ke masa lampau! Hitung estimasi selesai wajar dari startStr.
            const pStart = parseDateToYearMonthDay(startStr);
            if (pStart) {
              const d = new Date(pStart.year, pStart.month, pStart.day);
              const estDays = Math.max(3, Math.min(14, Math.ceil((order.totalQty || 12) / 20)));
              d.setDate(d.getDate() + estDays);
              endStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            } else {
              endStr = startStr;
            }
          }
        }

        // 3. JANGAN PERNAH MENUKAR startStr DAN endStr JIKA startStr ditentukan khusus!
        // Jika endStr < startStr karena salah ketik tanggal, buat endStr minimal sama dengan startStr (span 1)
        if (endStr < startStr) {
          endStr = startStr;
        }

        try {
          const pStart = parseDateToYearMonthDay(startStr);
          const pEnd = parseDateToYearMonthDay(endStr);
          if (!pStart || !pEnd) return;

          const startKey = pStart.year * 10000 + (pStart.month + 1) * 100 + pStart.day;
          const endKey = pEnd.year * 10000 + (pEnd.month + 1) * 100 + pEnd.day;

          // Jika seluruh rentang jadwal di luar bulan yang dipilih, jangan tampilkan di grid bulan ini
          if (endKey < monthStartKey || startKey > monthEndKey) {
            return;
          }

          const isStartsBeforeMonth = startKey < monthStartKey;
          const isEndsAfterMonth = endKey > monthEndKey;

          const startDay = isStartsBeforeMonth ? 1 : Math.max(1, Math.min(totalDaysInSelectedMonth, pStart.day));
          const endDay = isEndsAfterMonth ? totalDaysInSelectedMonth : Math.max(1, Math.min(totalDaysInSelectedMonth, pEnd.day));
          const span = Math.max(1, endDay - startDay + 1);

          bars.push({
            order,
            colStart: startDay,
            colSpan: span,
            isStartsBeforeMonth,
            isEndsAfterMonth,
            colorClass: getBarColorClasses(order, idx),
            stageInfo: getStagePipelineInfo(order.productionStatus),
          });
        } catch {}
      });

      bars.sort((a, b) => a.colStart - b.colStart);
      map.set(ws.id, bars);
    });

    return map;
  }, [filteredOrders, displayedWorkstations, matchOrderToWorkstation, selectedYear, selectedMonth]);

  // Summary Metrics
  const totalWipPcs = useMemo(() => {
    return (
      activeOrders.reduce((sum, o) => sum + (o.totalQty || 0), 0) +
      urgentOrders.reduce((sum, o) => sum + (o.totalQty || 0), 0)
    );
  }, [activeOrders, urgentOrders]);

  const totalHeldPcs = useMemo(() => {
    return holdOrders.reduce((sum, o) => sum + (o.totalQty || 0), 0);
  }, [holdOrders]);

  // Visual Styling Bar untuk Timeline SPK Keseluruhan (Berdasarkan Tahapan Estafet Pengerjaan)
  const getSpkBarColorClasses = useCallback((order: MockOrder, index: number) => {
    const isHold = order.isHold;
    const isUrgent = order.productionPriority === 'URGENT';

    if (isHold) {
      return 'bg-amber-400 border border-amber-600 text-amber-950 font-black shadow-xs';
    }

    if (isUrgent) {
      return 'bg-rose-600 border border-rose-700 text-white font-black ring-2 ring-rose-400 shadow-sm';
    }

    switch (order.productionStatus) {
      case 'SEWING':
        return 'bg-emerald-600 border border-emerald-700 text-white font-bold shadow-xs';
      case 'APPLICATION':
        return 'bg-amber-500 border border-amber-600 text-white font-bold shadow-xs';
      case 'CUTTING':
        return 'bg-teal-600 border border-teal-700 text-white font-bold shadow-xs';
      case 'WAITING_PURCHASING':
        return 'bg-orange-500 border border-orange-600 text-white font-bold shadow-xs';
      case 'WAITING_APPROVAL':
        return 'bg-pink-600 border border-pink-700 text-white font-bold shadow-xs';
      case 'WAITING_DESIGN':
        return 'bg-purple-600 border border-purple-700 text-white font-bold shadow-xs';
      case 'WAITING_DP':
        return 'bg-sky-600 border border-sky-700 text-white font-bold shadow-xs';
      case 'QC_PACKING':
      case 'WAITING_FINAL_PAYMENT':
      case 'WAITING_SHIPPING':
        return 'bg-indigo-600 border border-indigo-700 text-white font-bold shadow-xs';
      default:
        return 'bg-slate-600 border border-slate-700 text-white font-bold shadow-xs';
    }
  }, []);

  // Hitung Balok Baris untuk Timeline SPK Keseluruhan (End-to-End per SPK)
  const spkTimelineRows = useMemo(() => {
    const totalDaysInSelectedMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const monthStartKey = selectedYear * 10000 + (selectedMonth + 1) * 100 + 1;
    const monthEndKey = selectedYear * 10000 + (selectedMonth + 1) * 100 + totalDaysInSelectedMonth;
    const now = new Date();
    const todayKey = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();

    let list = orders.filter((order) => {
      if (!order || !order.id || !order.spkNumber) return false;

      // Filter Tahap SPK
      if (spkStageFilter !== 'ALL') {
        if (spkStageFilter === 'URGENT') {
          if (order.productionPriority !== 'URGENT') return false;
        } else if (spkStageFilter === 'HOLD') {
          if (!order.isHold) return false;
        } else if (spkStageFilter === 'WAITING_DESIGN_GROUP') {
          if (order.productionStatus !== 'WAITING_DESIGN' && order.productionStatus !== 'WAITING_APPROVAL') return false;
        } else if (order.productionStatus !== spkStageFilter) {
          return false;
        }
      }

      // Filter Pencarian
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchSpk = order.spkNumber?.toLowerCase().includes(q);
        const matchCust = order.customerName?.toLowerCase().includes(q);
        const matchOrg = order.organization?.toLowerCase().includes(q);
        const matchProd = order.productType?.toLowerCase().includes(q);
        if (!matchSpk && !matchCust && !matchOrg && !matchProd) return false;
      }

      return true;
    });

    const rows: Array<{
      order: MockOrder;
      entryDateStr: string;
      deadlineStr: string;
      colStart: number;
      colSpan: number;
      isStartsBeforeMonth: boolean;
      isEndsAfterMonth: boolean;
      isOverdue: boolean;
      colorClass: string;
      stageInfo: StagePipelineInfo;
    }> = [];

    list.forEach((order, idx) => {
      // 1. Tanggal Masuk Otomatis Sesuai Rantai Estafet Setelah DP
      const rawStart = getOrderEntryDateAfterDp(order) || order.scheduleStartDate || order.orderDate;
      // 2. Deadline Otomatis Sesuai Lembar SPK (atau target jadwal jika diset)
      const rawEnd = order.deadline || order.scheduleEndDate || rawStart;

      if (!rawStart && !rawEnd) return;
      const effectiveStart: string = String(rawStart || rawEnd);
      let effectiveEnd: string = String(rawEnd || rawStart);

      // Normalisasi jika deadline sebelum tanggal masuk karena salah ketik
      if (effectiveEnd < effectiveStart) {
        effectiveEnd = effectiveStart;
      }

      try {
        const pStart = parseDateToYearMonthDay(effectiveStart);
        const pEnd = parseDateToYearMonthDay(effectiveEnd);
        if (!pStart || !pEnd) return;

        const startKey = pStart.year * 10000 + (pStart.month + 1) * 100 + pStart.day;
        const endKey = pEnd.year * 10000 + (pEnd.month + 1) * 100 + pEnd.day;

        // HANYA TAMPILKAN JIKA JANGKAUAN WAKTU PESANAN MENYENTUH BULAN YANG DIPILIH
        // Tidak memaksakan pesanan dari bulan lampau ke hari 1-3 bulan ini
        if (endKey < monthStartKey || startKey > monthEndKey) {
          return;
        }

        // Jangan tampilkan pesanan yang sudah COMPLETED dari bulan-bulan lampau
        if (order.productionStatus === 'COMPLETED' || (order.productionStatus as string) === 'CANCELLED') {
          if (endKey < monthStartKey) return;
        }

        const isStartsBeforeMonth = startKey < monthStartKey;
        const isEndsAfterMonth = endKey > monthEndKey;

        const startDay = isStartsBeforeMonth ? 1 : Math.max(1, Math.min(totalDaysInSelectedMonth, pStart.day));
        const endDay = isEndsAfterMonth ? totalDaysInSelectedMonth : Math.max(1, Math.min(totalDaysInSelectedMonth, pEnd.day));
        const span = Math.max(1, endDay - startDay + 1);

        // Deteksi apakah tenggat waktu terlewat terhadap hari ini
        const isOverdue = endKey < todayKey && order.productionStatus !== 'COMPLETED';

        rows.push({
          order,
          entryDateStr: effectiveStart,
          deadlineStr: effectiveEnd,
          colStart: startDay,
          colSpan: span,
          isStartsBeforeMonth,
          isEndsAfterMonth,
          isOverdue,
          colorClass: getSpkBarColorClasses(order, idx),
          stageInfo: getStagePipelineInfo(order.productionStatus),
        });
      } catch {}
    });

    // Pengurutan (Sorting)
    rows.sort((a, b) => {
      if (spkSortBy === 'DEADLINE') {
        const d1 = a.deadlineStr ? new Date(a.deadlineStr).getTime() : 9999999999999;
        const d2 = b.deadlineStr ? new Date(b.deadlineStr).getTime() : 9999999999999;
        return d1 - d2;
      }
      if (spkSortBy === 'ORDER_DATE') {
        const d1 = a.entryDateStr ? new Date(a.entryDateStr).getTime() : 0;
        const d2 = b.entryDateStr ? new Date(b.entryDateStr).getTime() : 0;
        return d2 - d1;
      }
      if (spkSortBy === 'QTY') {
        return (b.order.totalQty || 0) - (a.order.totalQty || 0);
      }
      return (a.order.productionStatus || '').localeCompare(b.order.productionStatus || '');
    });

    return rows;
  }, [orders, spkStageFilter, searchQuery, spkSortBy, selectedYear, selectedMonth, daysInMonth, getSpkBarColorClasses]);

  // Batasi baris SPK: 10 Baris secara default atau seluruh baris jika showAllRows aktif
  const displayedSpkRows = useMemo(() => {
    if (showAllRows) return spkTimelineRows;
    return spkTimelineRows.slice(0, 10);
  }, [showAllRows, spkTimelineRows]);

  return (
    <div className="space-y-6 pb-20">
      {/* HEADER UTAMA & NAVIGASI KEPUTUSAN */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 md:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-indigo-50 border border-indigo-200/60 rounded-xl text-indigo-700">
                <Clock className="w-6 h-6" />
              </span>
              <div>
                <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                  Timeline Produksi Keseluruhan
                </h1>
                <p className="text-xs md:text-sm text-slate-500 font-medium">
                  Bagan Garis Waktu Seluruh SPK dari Tanggal Order Masuk hingga Target Selesai (End-to-End)
                </p>
              </div>
            </div>
          </div>

          {/* Action Shortcut Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            {/* VIEW MODE TOGGLE (TIMELINE SPK VS TIMELINE MEJA VS KANBAN) */}
            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('TIMELINE_SPK')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'TIMELINE_SPK'
                    ? 'bg-indigo-600 text-white shadow-2xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Timeline SPK Keseluruhan</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('TIMELINE_MEJA')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'TIMELINE_MEJA'
                    ? 'bg-indigo-600 text-white shadow-2xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Alokasi Meja Jahit</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('KANBAN')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'KANBAN'
                    ? 'bg-indigo-600 text-white shadow-2xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KanbanIcon className="w-3.5 h-3.5" />
                <span>Papan Kanban</span>
              </button>
            </div>

            {/* TOMBOL TAMBAH MEJA JAHIT BARU */}
            <button
              type="button"
              onClick={() => setIsAddTableModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Tambah Meja Jahit</span>
            </button>

            {/* TOMBOL MODE TV PENJAHIT (LAYAR MONITOR WORKSHOP) */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsTvMode(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl shadow-2xs transition-all cursor-pointer"
                title="Buka Mode TV Monitor untuk Layar Penjahit di Workshop"
              >
                <Tv className="w-4 h-4 text-indigo-600" />
                <span>Mode TV Penjahit</span>
              </button>

              <a
                href="/tv-jadwal-jahit"
                target="_blank"
                rel="noreferrer"
                className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl border border-slate-200 transition-colors"
                title="Buka Halaman TV Jadwal Jahit di Tab Baru (Untuk Monitor Dinding Workshop)"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {onOpenCommandFloor && (
              <button
                type="button"
                onClick={onOpenCommandFloor}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                <Shirt className="w-4 h-4 text-slate-600" />
                <span>Ruang Produksi</span>
              </button>
            )}
          </div>
        </div>

        {/* METRIK KEPUTUSAN EKSEKUTIF (TOP DECISION KPI BAR) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
          <div className="p-3.5 bg-rose-50/80 rounded-xl border border-rose-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Prioritas Darurat</span>
              <Flame className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-black text-rose-900 mt-1">{urgentOrders.length}</p>
            <p className="text-[11px] text-rose-600 font-medium">Jalur Cepat Langsung Jahit</p>
          </div>

          <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Siap Jahit di Meja</span>
              <Scissors className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-emerald-900 mt-1">{stageCounts.readySewing}</p>
            <p className="text-[11px] text-emerald-600 font-medium">Estafet 06 Operator Jahit</p>
          </div>

          <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Antrean Persiapan</span>
              <Layers className="w-4 h-4 text-amber-700" />
            </div>
            <p className="text-2xl font-black text-amber-900 mt-1">{stageCounts.totalPipeline}</p>
            <p className="text-[11px] text-amber-700 font-medium">Sablon, Potong, Bahan, Desain, DP</p>
          </div>

          <div className="p-3.5 bg-blue-50/80 rounded-xl border border-blue-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Total Meja Jahit</span>
              <Shirt className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-black text-blue-900 mt-1">{workstations.length}</p>
            <p className="text-[11px] text-blue-600 font-medium">
              {workstations.filter((w) => w.isCustom).length > 0 
                ? `Termasuk +${workstations.filter((w) => w.isCustom).length} Meja Tambahan` 
                : 'Kapasitas Siap Jahit'}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Dijeda (On Hold)</span>
              <Pause className="w-4 h-4 text-amber-700" />
            </div>
            <p className="text-2xl font-black text-slate-900 mt-1">{holdOrders.length}</p>
            <p className="text-[11px] text-slate-500 font-medium">{totalHeldPcs} Pcs Tertahan</p>
          </div>
        </div>

        {/* BILAH FILTER TINGKAT KESIAPAN JAHIT (READY VS PIPELINE) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setReadinessFilter('ALL')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                readinessFilter === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Semua ({orders.length} SPK)</span>
            </button>
            <button
              type="button"
              onClick={() => setReadinessFilter('READY_ONLY')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                readinessFilter === 'READY_ONLY'
                  ? 'bg-emerald-600 text-white shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Hanya Siap Jahit ({stageCounts.readySewing} SPK)</span>
            </button>
            <button
              type="button"
              onClick={() => setReadinessFilter('PIPELINE_ONLY')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                readinessFilter === 'PIPELINE_ONLY'
                  ? 'bg-amber-600 text-white shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Hanya Antrean Persiapan ({stageCounts.totalPipeline} SPK)</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari No SPK, Konsumen..."
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAMPILAN UTAMA: TIMELINE PRODUKSI KESELURUHAN (END-TO-END PER SPK)        */}
      {/* ========================================================================= */}
      {viewMode === 'TIMELINE_SPK' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 md:p-6 space-y-5">
          {/* SUB-HEADER TIMELINE SPK */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base md:text-lg font-black text-slate-900 tracking-wider uppercase">
                TIMELINE PRODUKSI KESELURUHAN
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                Bagan Garis Waktu Seluruh SPK dari Tanggal Order Masuk hingga Target Selesai (End-to-End)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs md:text-sm font-black text-indigo-900 bg-indigo-50 border border-indigo-100 px-3.5 py-1 rounded-xl">
                Bulan {INDO_MONTH_NAMES[selectedMonth]} {selectedYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Bulan Berikutnya"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleGoCurrentMonth}
                className="text-[11px] font-bold text-slate-500 hover:text-indigo-600 underline ml-1 cursor-pointer"
              >
                Bulan Ini
              </button>
            </div>
          </div>

          {/* BILAH FILTER TAHAPAN & PENGURUTAN SPK */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Filter Tahap:</span>
              </span>
              <button
                type="button"
                onClick={() => setSpkStageFilter('ALL')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Semua ({spkTimelineRows.length})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('SEWING')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'SEWING'
                    ? 'bg-emerald-600 text-white shadow-xs font-black'
                    : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200'
                }`}
              >
                Jahit ({stageCounts.readySewing})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('CUTTING')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'CUTTING'
                    ? 'bg-teal-600 text-white shadow-xs font-black'
                    : 'bg-white text-teal-800 hover:bg-teal-50 border border-teal-200'
                }`}
              >
                Potong ({stageCounts.cutting})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('APPLICATION')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'APPLICATION'
                    ? 'bg-amber-600 text-white shadow-xs font-black'
                    : 'bg-white text-amber-800 hover:bg-amber-50 border border-amber-200'
                }`}
              >
                Sablon/Bordir ({stageCounts.application})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('WAITING_PURCHASING')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'WAITING_PURCHASING'
                    ? 'bg-orange-600 text-white shadow-xs font-black'
                    : 'bg-white text-orange-800 hover:bg-orange-50 border border-orange-200'
                }`}
              >
                Bahan ({stageCounts.purchasing})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('WAITING_DESIGN_GROUP')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'WAITING_DESIGN_GROUP'
                    ? 'bg-purple-600 text-white shadow-xs font-black'
                    : 'bg-white text-purple-800 hover:bg-purple-50 border border-purple-200'
                }`}
              >
                Desain ({stageCounts.designAndAcc})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('WAITING_DP')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'WAITING_DP'
                    ? 'bg-sky-600 text-white shadow-xs font-black'
                    : 'bg-white text-sky-800 hover:bg-sky-50 border border-sky-200'
                }`}
              >
                Baru DP ({stageCounts.waitingDp})
              </button>
              <button
                type="button"
                onClick={() => setSpkStageFilter('URGENT')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  spkStageFilter === 'URGENT'
                    ? 'bg-rose-600 text-white shadow-xs font-black'
                    : 'bg-white text-rose-800 hover:bg-rose-50 border border-rose-200'
                }`}
              >
                Urgent ({urgentOrders.length})
              </button>
            </div>

            {/* OPSI TAMPILAN: 10 BARIS VS SEMUA */}
            <div className="flex flex-wrap items-center gap-2 self-end lg:self-auto">
              <div className="flex items-center p-0.5 bg-slate-200/90 rounded-lg">
                <button
                  type="button"
                  onClick={() => setShowAllRows(false)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    !showAllRows
                      ? 'bg-white text-indigo-700 shadow-2xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Tampilkan 10 SPK teratas"
                >
                  10 SPK
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllRows(true)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    showAllRows
                      ? 'bg-white text-indigo-700 shadow-2xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title={`Tampilkan seluruh ${spkTimelineRows.length} SPK`}
                >
                  Semua ({spkTimelineRows.length})
                </button>
              </div>

              <span className="text-xs font-bold text-slate-500 whitespace-nowrap ml-1">Urutkan:</span>
              <select
                value={spkSortBy}
                onChange={(e) => setSpkSortBy(e.target.value as any)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="DEADLINE">Tenggat Waktu Terdekat (Deadline)</option>
                <option value="ORDER_DATE">Tanggal Masuk Terbaru (Order Date)</option>
                <option value="QTY">Kuantiti Terbanyak (Pcs)</option>
                <option value="STAGE">Tahapan Produksi (Alur Kerja)</option>
              </select>
            </div>
          </div>

          {/* LEGENDA WARNA TAHAPAN PRODUKSI */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-700 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-900 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-indigo-600" />
              <span>Keterangan Warna:</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block"></span>
              <span className="font-bold text-emerald-950">Jahit (Sewing)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block"></span>
              <span className="font-bold text-amber-950">Sablon / Bordir</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-teal-600 inline-block"></span>
              <span className="font-bold text-teal-950">Potong Kain</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-orange-500 inline-block"></span>
              <span className="font-bold text-orange-950">Belanja Kain</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-purple-600 inline-block"></span>
              <span className="font-bold text-purple-950">Desain & ACC</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-sky-600 inline-block"></span>
              <span className="font-bold text-sky-950">Baru DP</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-rose-600 inline-block"></span>
              <span className="font-bold text-rose-950">Urgent</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-400 border border-amber-600 inline-block"></span>
              <span className="font-bold text-amber-950">Dijeda (Hold)</span>
            </div>
          </div>

          {/* TABEL GANTT TIMELINE SPK RESPONSIF HORIZONTAL (FREEZE HEADER TANGGAL & KOLOM SPK) */}
          <div className="overflow-auto max-h-[680px] rounded-xl border border-slate-200/90 shadow-2xs relative">
            <div className="min-w-[1250px]">
              {/* BARIS TANGGAL HEADER (1 S/D 31) - FROZEN DI ATAS */}
              <div className="flex border-b border-slate-200 bg-slate-100 sticky top-0 z-30 shadow-xs">
                {/* KOTAK SUDUT KIRI ATAS - FROZEN DI ATAS DAN KIRI */}
                <div className="w-80 shrink-0 p-3 bg-slate-100 border-r border-slate-200 text-xs font-black text-slate-700 uppercase tracking-wider flex items-center justify-between sticky left-0 z-40 shadow-xs">
                  <span>Daftar SPK & Pemesan</span>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    {showAllRows ? `${spkTimelineRows.length} SPK` : `${displayedSpkRows.length} dari ${spkTimelineRows.length} SPK`}
                  </span>
                </div>

                <div
                  className="flex-1 grid"
                  style={{
                    gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(32px, 1fr))`
                  }}
                >
                  {daysInMonth.map((day) => {
                    const isToday = todayInfo.isCurrentMonth && todayInfo.dayNumber === day;
                    const dayOfWeek = new Date(selectedYear, selectedMonth, day).getDay();
                    const dayName = INDO_DAY_NAMES_SHORT[dayOfWeek];
                    const isSunday = dayOfWeek === 0;
                    const isSaturday = dayOfWeek === 6;
                    return (
                      <div
                        key={day}
                        className={`text-center py-1.5 px-0.5 border-r border-slate-200 text-xs font-bold transition-colors flex flex-col items-center justify-between min-h-[46px] ${
                          isToday
                            ? 'bg-indigo-600 text-white font-black ring-1 ring-indigo-700 ring-inset shadow-2xs'
                            : isSunday
                            ? 'bg-rose-50/80 text-rose-600 hover:bg-rose-100/80'
                            : isSaturday
                            ? 'bg-slate-100/70 text-slate-700 hover:bg-slate-200/70'
                            : 'text-slate-600 hover:bg-slate-200/70'
                        }`}
                        title={`${INDO_DAY_NAMES_FULL[dayOfWeek]}, ${day} ${INDO_MONTH_NAMES[selectedMonth]} ${selectedYear}${isToday ? ' (Hari Ini)' : ''}`}
                      >
                        <span className={`text-[9px] font-black uppercase tracking-wider leading-none ${
                          isToday ? 'text-indigo-100' : isSunday ? 'text-rose-500 font-black' : isSaturday ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                          {dayName}
                        </span>
                        <span className={`text-xs leading-none mt-1 ${
                          isToday ? 'text-white font-black' : isSunday ? 'text-rose-700 font-black' : 'text-slate-800 font-extrabold'
                        }`}>
                          {day}
                        </span>
                        {isToday ? (
                          <div className="w-1.5 h-1.5 rounded-full bg-amber-300 mx-auto mt-0.5"></div>
                        ) : (
                          <div className="w-1.5 h-1.5"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* BARIS-BARIS SPK */}
              <div className="divide-y divide-slate-200 bg-white">
                {displayedSpkRows.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs">
                    Tidak ada data SPK pada filter atau periode bulan ini.
                  </div>
                ) : (
                  displayedSpkRows.map((rowItem, rIdx) => {
                    const { order, colStart, colSpan, isStartsBeforeMonth, isEndsAfterMonth, isOverdue, colorClass, stageInfo } = rowItem;
                    const spkMockupImg = getOrderMockupUrl(order);
                    return (
                      <div
                        key={`${order.id}-${rIdx}`}
                        className="flex min-h-[66px] hover:bg-slate-50/70 transition-colors group"
                      >
                        {/* LABEL SPK KIRI (FROZEN DI SISI KIRI) */}
                        <div
                          onClick={() => handleOpenDetailModal(order)}
                          className="w-80 shrink-0 p-2.5 bg-slate-50/95 backdrop-blur-xs border-r border-slate-200 flex flex-col justify-center cursor-pointer hover:bg-indigo-50/80 transition-colors sticky left-0 z-20 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-indigo-900 group-hover:text-indigo-600 group-hover:underline">
                                {order.spkNumber}
                              </span>
                              {order.productionPriority === 'URGENT' && (
                                <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded text-[8px] font-black uppercase flex items-center gap-0.5">
                                  <Flame className="w-2.5 h-2.5" />
                                  <span>URGENT</span>
                                </span>
                              )}
                              {order.isHold && (
                                <span className="px-1.5 py-0.2 bg-amber-900 text-amber-100 rounded text-[8px] font-black uppercase">
                                  HOLD
                                </span>
                              )}
                            </div>

                            <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded border ${stageInfo.accentBg} ${stageInfo.accentText} ${stageInfo.accentBorder}`}>
                              {stageInfo.shortTag}
                            </span>
                          </div>

                          <p className="text-[11px] font-bold text-slate-900 truncate mt-1">
                            {order.customerName} {order.organization ? `(${order.organization})` : ''}
                          </p>

                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium mt-0.5">
                            <span className="truncate max-w-[130px]">
                              {order.productType || 'Pakaian Custom'} ({order.totalQty || 1} Pcs)
                            </span>
                            <span className="text-[9px] text-indigo-800 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded font-bold shrink-0">
                              Masuk DP: {rowItem.entryDateStr ? formatDateIndo(rowItem.entryDateStr).slice(0, 6) : '-'} • Target: {rowItem.deadlineStr ? formatDateIndo(rowItem.deadlineStr).slice(0, 6) : '-'}
                            </span>
                          </div>

                          {/* Rincian Ukuran di Label Kiri SPK */}
                          {(() => {
                            const spkSizes = getOrderSizes(order);
                            if (spkSizes.length === 0) return null;
                            return (
                              <div className="flex items-center gap-1 mt-1 overflow-hidden flex-wrap max-h-[18px]">
                                {spkSizes.slice(0, 6).map((sz, szIdx) => (
                                  <span
                                    key={szIdx}
                                    className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-indigo-50 border border-indigo-200 text-[9px] font-black text-indigo-900"
                                    title={`Ukuran ${sz.size}: ${sz.qty} Pcs`}
                                  >
                                    <span className="text-indigo-600 font-black">{sz.size}</span>
                                    <span className="opacity-60">:</span>
                                    <span>{sz.qty}</span>
                                  </span>
                                ))}
                                {spkSizes.length > 6 && (
                                  <span className="text-[9px] font-bold text-slate-400">+{spkSizes.length - 6} size</span>
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        {/* AREA GRID KALENDER & BALOK SPK */}
                        <div className="flex-1 relative">
                          {/* Grid Kolom Latar Belakang */}
                          <div
                            className="absolute inset-0 grid pointer-events-none"
                            style={{
                              gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(32px, 1fr))`
                            }}
                          >
                            {daysInMonth.map((day) => {
                              const isToday = todayInfo.isCurrentMonth && todayInfo.dayNumber === day;
                              const isSunday = new Date(selectedYear, selectedMonth, day).getDay() === 0;
                              return (
                                <div
                                  key={day}
                                  className={`border-r border-slate-100 h-full ${
                                    isToday ? 'bg-indigo-50/30' : isSunday ? 'bg-rose-50/20' : ''
                                  }`}
                                />
                              );
                            })}
                          </div>

                          {/* LAPISAN BALOK GANTT SPK */}
                          <div
                            className="relative z-10 p-2 min-h-[64px] grid gap-1 items-center"
                            style={{
                              gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(32px, 1fr))`
                            }}
                          >
                            {(() => {
                              const orderSizes = getOrderSizes(order);
                              return (
                                <div
                                  style={{
                                    gridColumnStart: colStart,
                                    gridColumnEnd: colStart + colSpan,
                                  }}
                                  onClick={() => handleOpenDetailModal(order)}
                                  className={`h-[48px] px-2.5 py-1 rounded-xl cursor-pointer transition-all hover:scale-[1.01] hover:shadow-md flex items-center justify-between gap-1.5 overflow-hidden select-none border shadow-2xs ${colorClass}`}
                                  title={`${order.spkNumber} - ${order.customerName}\nProduk: ${order.productType || '-'} (${order.totalQty || 1} Pcs)\nRincian Size: ${orderSizes.length > 0 ? orderSizes.map(s => `${s.size} (${s.qty} Pcs)`).join(', ') : '-'}\nTahap Saat Ini: ${stageInfo.label}\nTanggal Masuk (Setelah DP): ${formatDateIndo(rowItem.entryDateStr)}\nDeadline SPK: ${formatDateIndo(rowItem.deadlineStr)}\nDurasi Pengerjaan: ${colSpan} hari\nKlik untuk ubah jadwal / alokasi meja / jeda`}
                                >
                                  <div className="min-w-0 flex items-center gap-2 flex-1">
                                    {isStartsBeforeMonth && (
                                      <span className="text-xs font-black shrink-0">&lt;</span>
                                    )}

                                    {/* Mockup Thumbnail */}
                                    {spkMockupImg ? (
                                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-white/95 p-0.5 shrink-0 shadow-2xs border border-white/40 flex items-center justify-center">
                                        <img
                                          src={spkMockupImg}
                                          alt={order.productType || 'Mockup'}
                                          className="w-full h-full object-contain"
                                          loading="lazy"
                                        />
                                      </div>
                                    ) : (
                                      <div className="w-8 h-8 rounded-lg bg-black/15 shrink-0 border border-white/20 flex items-center justify-center text-white/90">
                                        <Shirt className="w-3.5 h-3.5" />
                                      </div>
                                    )}

                                    <div className="min-w-0 flex-1 flex flex-col justify-center">
                                      <div className="flex items-center gap-1.5 leading-none">
                                        <span className="px-1.5 py-0.2 bg-black/20 text-white rounded text-[8px] font-black uppercase tracking-wider shrink-0">
                                          {stageInfo.shortTag}
                                        </span>

                                        {order.isHold && (
                                          <span className="px-1 py-0.2 bg-amber-950 text-amber-200 rounded text-[8px] font-black uppercase shrink-0">
                                            PAUSED
                                          </span>
                                        )}

                                        {order.productionPriority === 'URGENT' && (
                                          <Flame className="w-3 h-3 text-white shrink-0 fill-white" />
                                        )}

                                        <span className="text-[11px] font-black truncate tracking-tight text-white drop-shadow-2xs">
                                          {order.spkNumber}
                                        </span>
                                        <span className="text-[10px] font-bold text-white/90 truncate hidden xs:inline">
                                          • {order.customerName}
                                        </span>
                                      </div>

                                      {/* Rincian Size */}
                                      <div className="flex items-center gap-1 mt-0.5 overflow-hidden">
                                        {orderSizes.length > 0 ? (
                                          <div className="flex items-center gap-1 overflow-hidden flex-wrap max-h-[16px]">
                                            {orderSizes.map((sz, szIdx) => (
                                              <span
                                                key={szIdx}
                                                className="inline-flex items-center gap-0.5 px-1 py-0.1 rounded bg-black/30 text-white text-[8px] font-black border border-white/20 whitespace-nowrap"
                                                title={`Ukuran ${sz.size}: ${sz.qty} Pcs`}
                                              >
                                                <span className="text-amber-300 font-black">{sz.size}</span>
                                                <span className="opacity-70">:</span>
                                                <span>{sz.qty}</span>
                                              </span>
                                            ))}
                                          </div>
                                        ) : (
                                          <span className="text-[9px] text-white/90 truncate">
                                            {order.customerName}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {isOverdue && (
                                      <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-rose-900 text-rose-100">
                                        OVERDUE
                                      </span>
                                    )}
                                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-black/20 text-white">
                                      {order.totalQty || 1} Pcs
                                    </span>
                                    {isEndsAfterMonth && (
                                      <span className="text-xs font-black shrink-0">&gt;</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* TOMBOL TOGGLE TAMPILKAN SEMUA / CIUTKAN (JIKA TOTAL SPK > 10) */}
              {spkTimelineRows.length > 10 && (
                <div className="p-3 bg-slate-50/95 backdrop-blur-xs border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 sticky left-0 z-20">
                  <div className="text-xs text-slate-600 font-semibold">
                    {showAllRows
                      ? `Menampilkan seluruh ${spkTimelineRows.length} SPK aktif.`
                      : `Menampilkan 10 dari ${spkTimelineRows.length} SPK aktif.`}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllRows((prev) => !prev)}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-black text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 rounded-xl transition-all cursor-pointer shadow-xs"
                  >
                    {showAllRows ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        <span>Ciutkan (Tampilkan 10 SPK)</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        <span>Tampilkan Semua ({spkTimelineRows.length} SPK)</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAMPILAN 2: ALOKASI MEJA JAHIT (MODEL 1 PER MEJA)                         */}
      {/* ========================================================================= */}
      {viewMode === 'TIMELINE_MEJA' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 md:p-6 space-y-5">
          {/* HEADER TIMELINE MODEL 1 */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base md:text-lg font-black text-slate-900 tracking-wider uppercase">
                SCHEDULE SEWING AL HIJAZ GARMENT
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                Bagan Distribusi Jadwal Meja Jahit (Khusus SPK yang Sedang Dijahit)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs md:text-sm font-black text-indigo-900 bg-indigo-50 border border-indigo-100 px-3.5 py-1 rounded-xl">
                Bulan {INDO_MONTH_NAMES[selectedMonth]} {selectedYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Bulan Berikutnya"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleGoCurrentMonth}
                className="text-[11px] font-bold text-slate-500 hover:text-indigo-600 underline ml-1 cursor-pointer"
              >
                Bulan Ini
              </button>
            </div>
          </div>

          {/* LEGENDA STATUS JAHIT & PANDUAN PENGEDITAN */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-700 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-slate-900 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-indigo-600" />
                <span>Keterangan:</span>
              </span>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-emerald-600 inline-block shadow-2xs"></span>
                <span className="font-black text-emerald-950">Normal / Sesuai Jadwal</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-rose-600 inline-block shadow-2xs"></span>
                <span className="font-bold text-rose-950">Prioritas Darurat (Urgent)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-600 inline-block shadow-2xs"></span>
                <span className="font-bold text-amber-950">Dijeda (On Hold)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-blue-600 inline-block shadow-2xs"></span>
                <span className="font-bold text-blue-950">Keroyokan Antar-Meja</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-lg font-bold text-[11px]">
              <Edit3 className="w-3 h-3 text-indigo-600 shrink-0" />
              <span>Klik balok SPK atau meja untuk mengedit jadwal, tanggal & operator</span>
            </div>
          </div>

          {/* TABEL GANTT TIMELINE RESPONSIF HORIZONTAL (FREEZE HEADER TANGGAL & KOLOM MEJA) */}
          <div className="overflow-auto max-h-[720px] rounded-xl border border-slate-200/90 shadow-2xs relative">
            <div className="min-w-[1150px]">
              
              {/* BARIS TANGGAL HEADER (1 S/D 31) - FROZEN DI ATAS */}
              <div className="flex border-b border-slate-200 bg-slate-100 sticky top-0 z-30 shadow-xs">
                <div className="w-52 shrink-0 p-3 bg-slate-100 border-r border-slate-200 text-xs font-black text-slate-700 uppercase tracking-wider flex items-center justify-between sticky left-0 z-40 shadow-xs">
                  <span>Meja / Operator</span>
                  <button
                    type="button"
                    onClick={() => setIsAddTableModalOpen(true)}
                    className="p-1 hover:bg-slate-200 rounded text-indigo-700 font-bold cursor-pointer"
                    title="Tambah Meja Jahit Baru"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div
                  className="flex-1 grid"
                  style={{
                    gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(32px, 1fr))`
                  }}
                >
                  {daysInMonth.map((day) => {
                    const isToday = todayInfo.isCurrentMonth && todayInfo.dayNumber === day;
                    const dayOfWeek = new Date(selectedYear, selectedMonth, day).getDay();
                    const dayName = INDO_DAY_NAMES_SHORT[dayOfWeek];
                    const isSunday = dayOfWeek === 0;
                    const isSaturday = dayOfWeek === 6;
                    return (
                      <div
                        key={day}
                        className={`text-center py-1.5 px-0.5 border-r border-slate-200 text-xs font-bold transition-colors flex flex-col items-center justify-between min-h-[46px] ${
                          isToday
                            ? 'bg-indigo-600 text-white font-black ring-1 ring-indigo-700 ring-inset shadow-2xs'
                            : isSunday
                            ? 'bg-rose-50/80 text-rose-600 hover:bg-rose-100/80'
                            : isSaturday
                            ? 'bg-slate-100/70 text-slate-700 hover:bg-slate-200/70'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                        title={`${INDO_DAY_NAMES_FULL[dayOfWeek]}, ${day} ${INDO_MONTH_NAMES[selectedMonth]} ${selectedYear}${isToday ? ' (Hari Ini)' : ''}`}
                      >
                        <span className={`text-[9px] font-black uppercase tracking-wider leading-none ${
                          isToday ? 'text-indigo-100' : isSunday ? 'text-rose-500 font-black' : isSaturday ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                          {dayName}
                        </span>
                        <span className={`text-xs leading-none mt-1 ${
                          isToday ? 'text-white font-black' : isSunday ? 'text-rose-700 font-black' : 'text-slate-800 font-extrabold'
                        }`}>
                          {day}
                        </span>
                        {isToday ? (
                          <div className="w-1.5 h-1.5 rounded-full bg-amber-300 mx-auto mt-0.5"></div>
                        ) : (
                          <div className="w-1.5 h-1.5"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* BARIS-BARIS MEJA PRODUKSI */}
              <div className="divide-y divide-slate-200 bg-white">
                {displayedWorkstations.map((ws) => {
                  const bars = workstationBarsMap.get(ws.id) || [];

                  return (
                    <div
                      key={ws.id}
                      className="flex min-h-[86px] transition-colors group hover:bg-slate-50/50"
                    >
                      {/* LABEL MEJA KIRI (STICKY KIRI) */}
                      <div className="w-52 shrink-0 p-3 bg-slate-50/95 border-r border-slate-200 flex flex-col justify-center sticky left-0 z-20 backdrop-blur-xs shadow-2xs">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`inline-block px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md border ${ws.badgeBg}`}>
                            {ws.code}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const targetDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(Math.min(todayInfo.dayNumber || 1, daysInMonth.length)).padStart(2, '0')}`;
                                setEmptySlotModal({
                                  isOpen: true,
                                  workstationName: ws.title,
                                  targetDateStr: targetDate,
                                });
                                setAddSpkModalTab('ALLOCATE');
                              }}
                              className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors cursor-pointer"
                              title={`Tambah / Alokasikan SPK ke ${ws.title}`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>SPK</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditTableModal(ws)}
                              className="text-slate-400 hover:text-indigo-600 p-1 rounded hover:bg-indigo-50 transition-colors cursor-pointer"
                              title={`Edit ${ws.title} (Ubah nama, operator, kapasitas)`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {ws.isCustom && (
                              <button
                                type="button"
                                onClick={() => handleDeleteWorkstation(ws.id)}
                                className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Hapus Meja Kustom Ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <h4 className="text-xs font-black text-slate-900 mt-1 line-clamp-1">{ws.title}</h4>
                        <p className="text-[10px] text-slate-500 font-semibold line-clamp-1">{ws.operator}</p>
                      </div>

                      {/* AREA GRID KALENDER & BALOK SPK */}
                      <div className="flex-1 relative">
                        {/* Grid Kolom Latar Belakang */}
                        <div
                          className="absolute inset-0 grid pointer-events-none"
                          style={{
                            gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(32px, 1fr))`
                          }}
                        >
                          {daysInMonth.map((day) => {
                            const isToday = todayInfo.isCurrentMonth && todayInfo.dayNumber === day;
                            const isSunday = new Date(selectedYear, selectedMonth, day).getDay() === 0;
                            return (
                              <div
                                key={day}
                                className={`border-r border-slate-100 h-full ${
                                  isToday ? 'bg-indigo-50/30' : isSunday ? 'bg-rose-50/20' : ''
                                }`}
                              />
                            );
                          })}
                        </div>

                        {/* LAPISAN BALOK SPK */}
                        <div
                          className="relative z-10 p-2 min-h-[82px] grid gap-1.5 items-center"
                          style={{
                            gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(32px, 1fr))`
                          }}
                        >
                          {bars.length === 0 ? (
                            <div
                              className="col-span-full py-2.5 px-3 text-[11px] text-slate-400 italic text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/40 cursor-pointer hover:bg-indigo-50/40 hover:text-indigo-600 transition-colors"
                              onClick={() => {
                                const targetDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`;
                                setEmptySlotModal({
                                  isOpen: true,
                                  workstationName: ws.title,
                                  targetDateStr: targetDate,
                                });
                              }}
                            >
                              Meja standby (kosong). Klik untuk alokasikan SPK ke meja ini.
                            </div>
                          ) : (
                            bars.map((bar, barIdx) => {
                              const mockupImg = getOrderMockupUrl(bar.order);
                              const orderSizes = getOrderSizes(bar.order);
                              const sizeSummaryText = formatSizesSummary(orderSizes);

                              return (
                                <div
                                  key={`${bar.order.id}-${barIdx}`}
                                  style={{
                                    gridColumnStart: bar.colStart,
                                    gridColumnEnd: bar.colStart + bar.colSpan,
                                  }}
                                  onClick={() => handleOpenDetailModal(bar.order)}
                                  className={`h-[56px] min-h-[56px] px-2.5 py-1.5 rounded-xl cursor-pointer transition-all hover:scale-[1.01] hover:shadow-lg flex items-center justify-between gap-2 overflow-hidden select-none border shadow-xs ${bar.colorClass}`}
                                  title={`${bar.order.spkNumber} - ${bar.order.customerName}\nProduk: ${bar.order.productType || '-'} (${bar.order.totalQty || 1} Pcs)\nRincian Size: ${orderSizes.length > 0 ? orderSizes.map(s => `${s.size} (${s.qty} Pcs)`).join(', ') : '-'}\nKain: ${bar.order.fabricType || '-'} (${bar.order.fabricColor || '-'})\nStatus: Sedang Dijahit di ${ws.title}\nRentang: ${bar.colSpan} hari\nKlik untuk ubah jadwal / alokasi / jeda`}
                                >
                                  {/* Kiri: Mockup Image + Info Teks & Size */}
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    {/* Mockup Thumbnail */}
                                    {mockupImg ? (
                                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-white/95 p-0.5 shrink-0 shadow-2xs border border-white/50 flex items-center justify-center">
                                        <img
                                          src={mockupImg}
                                          alt={bar.order.productType || 'Mockup'}
                                          className="w-full h-full object-contain"
                                          loading="lazy"
                                        />
                                      </div>
                                    ) : (
                                      <div className="w-9 h-9 rounded-lg bg-black/15 shrink-0 border border-white/20 flex items-center justify-center text-white/90">
                                        <Shirt className="w-4 h-4" />
                                      </div>
                                    )}

                                    {/* Info Utama */}
                                    <div className="min-w-0 flex-1 flex flex-col justify-center">
                                      <div className="flex items-center gap-1.5 leading-none">
                                        {bar.order.isHold && (
                                          <span className="px-1.5 py-0.5 bg-amber-950 text-amber-200 rounded text-[8px] font-black uppercase shrink-0">
                                            PAUSED
                                          </span>
                                        )}
                                        {bar.order.productionPriority === 'URGENT' && (
                                          <span className="px-1.5 py-0.5 bg-rose-950 text-rose-200 rounded text-[8px] font-black uppercase shrink-0 flex items-center gap-0.5">
                                            <Flame className="w-2.5 h-2.5 fill-rose-300" />
                                            URGENT
                                          </span>
                                        )}
                                        <span className="text-[11px] font-black truncate text-white drop-shadow-2xs">
                                          {bar.order.spkNumber}
                                        </span>
                                        <span className="text-[10px] font-bold text-white/90 truncate hidden xs:inline">
                                          • {bar.order.customerName}
                                        </span>
                                      </div>

                                      {/* Baris Rincian Size (Ukuran yang Sedang Dikerjakan) */}
                                      <div className="flex items-center gap-1 mt-1 overflow-hidden">
                                        {orderSizes.length > 0 ? (
                                          <div className="flex items-center gap-1 overflow-hidden flex-wrap max-h-[20px]">
                                            {orderSizes.map((sz, szIdx) => (
                                              <span
                                                key={szIdx}
                                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-black/30 text-white text-[9px] font-black border border-white/20 whitespace-nowrap"
                                                title={`Ukuran ${sz.size}: ${sz.qty} Pcs`}
                                              >
                                                <span className="text-amber-300 font-black">{sz.size}</span>
                                                <span className="opacity-70">:</span>
                                                <span>{sz.qty}</span>
                                              </span>
                                            ))}
                                          </div>
                                        ) : (
                                          <span className="text-[9px] text-white/90 font-semibold truncate">
                                            {bar.order.customerName} {bar.order.productType ? `• ${bar.order.productType}` : ''}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Kanan: Badge Kuantiti Total Pcs */}
                                  <div className="flex items-center gap-1 shrink-0 ml-1">
                                    <span className="text-[11px] font-black px-2 py-1 rounded-lg bg-black/30 text-white border border-white/25 shadow-2xs whitespace-nowrap">
                                      {bar.order.totalQty || 1} Pcs
                                    </span>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          </div>

          {/* STATISTIK LANTAI JAHIT (SEWING FLOOR INSIGHTS) */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Statistik Lantai Jahit & Kapasitas Meja Aktif</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-semibold">
                Khusus memonitor pengerjaan yang sedang berlangsung di meja jahit
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-emerald-800 uppercase">SPK Sedang Dijahit</span>
                  <Scissors className="w-3.5 h-3.5 text-emerald-700" />
                </div>
                <p className="text-xl font-black text-emerald-950 mt-1">{stageCounts.readySewing} SPK</p>
                <p className="text-[10px] text-emerald-700 font-semibold">Aktif di meja sewing</p>
              </div>

              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-blue-800 uppercase">Total Meja Siap</span>
                  <Shirt className="w-3.5 h-3.5 text-blue-700" />
                </div>
                <p className="text-xl font-black text-blue-950 mt-1">{workstations.length} Meja</p>
                <p className="text-[10px] text-blue-700 font-semibold">Bisa ditambah / diedit</p>
              </div>

              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-rose-800 uppercase">SPK Urgent</span>
                  <Flame className="w-3.5 h-3.5 text-rose-700" />
                </div>
                <p className="text-xl font-black text-rose-950 mt-1">
                  {orders.filter((o) => o.productionStatus === 'SEWING' && o.productionPriority === 'URGENT').length} SPK
                </p>
                <p className="text-[10px] text-rose-700 font-semibold">Prioritas pengerjaan</p>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-amber-800 uppercase">SPK Dijeda (Hold)</span>
                  <Pause className="w-3.5 h-3.5 text-amber-700" />
                </div>
                <p className="text-xl font-black text-amber-950 mt-1">
                  {orders.filter((o) => o.productionStatus === 'SEWING' && o.isHold).length} SPK
                </p>
                <p className="text-[10px] text-amber-700 font-semibold">Menunggu instruksi</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAMPILAN 2: MODE KANBAN DISPATCH (5 KOLOM STATUS & ANTREAN)                */}
      {/* ========================================================================= */}
      {viewMode === 'KANBAN' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5 items-start">
          {/* KOLOM 1: JALUR PRIORITAS DARURAT (URGENT FAST TRACK) */}
          <div className="bg-slate-50/90 rounded-2xl border-2 border-rose-300 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-rose-200">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-rose-100 rounded-lg text-rose-700">
                  <Flame className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-black text-rose-950 uppercase tracking-wider">
                    Prioritas Darurat
                  </h3>
                  <p className="text-[10px] text-rose-700 font-medium">Jalur Cepat Langsung Dikerjakan</p>
                </div>
              </div>
              <span className="px-2 py-0.5 text-xs font-black bg-rose-600 text-white rounded-full">
                {urgentOrders.length}
              </span>
            </div>

            <div className="space-y-3 min-h-[160px]">
              {urgentOrders.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs bg-white/60 rounded-xl border border-dashed border-slate-200">
                  Tidak ada pesanan jalur darurat saat ini.
                </div>
              ) : (
                urgentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-xl border-2 border-rose-400 p-3.5 shadow-xs hover:shadow-md transition-shadow cursor-pointer space-y-2.5"
                    onClick={() => handleOpenDetailModal(order)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-rose-600 text-white rounded-md">
                          URGENT / FAST TRACK
                        </span>
                        <h4 className="text-xs font-black text-slate-900 mt-1">{order.spkNumber}</h4>
                        <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{order.customerName}</p>
                      </div>
                      <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg shrink-0">
                        {order.totalQty || 1} Pcs
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-1">
                      {order.productType} • {order.fabricType}
                    </p>

                    <div className="p-2 bg-rose-50/70 rounded-lg border border-rose-100 text-[10px] space-y-1">
                      <div className="flex items-center justify-between text-rose-900 font-bold">
                        <span>Jadwal:</span>
                        <span>
                          {order.scheduleStartDate ? formatDateIndo(order.scheduleStartDate) : 'Mulai Hari Ini'} - {order.scheduleEndDate ? formatDateIndo(order.scheduleEndDate) : formatDateIndo(order.deadline)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Alokasi Meja:</span>
                        <span className="font-semibold text-slate-800">{order.assignedWorkstation || 'Meja Jahit 1 (Pak Engkas)'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleSetNormalPriority(order)}
                        className="flex-1 py-1 px-2 text-[10px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Batal Urgent
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDetailModal(order)}
                        className="py-1 px-2.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                      >
                        Atur
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* KOLOM 2: SIAP JAHIT / AKTIF DI MEJA */}
          <div className="bg-slate-50/90 rounded-2xl border border-indigo-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-700">
                  <Play className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                    Siap Jahit di Meja
                  </h3>
                  <p className="text-[10px] text-indigo-700 font-medium">Estafet 06 Operator Jahit</p>
                </div>
              </div>
              <span className="px-2 py-0.5 text-xs font-black bg-indigo-600 text-white rounded-full">
                {activeOrders.length}
              </span>
            </div>

            <div className="space-y-3 min-h-[160px]">
              {activeOrders.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs bg-white/60 rounded-xl border border-dashed border-slate-200">
                  Belum ada SPK aktif di meja kerja.
                </div>
              ) : (
                activeOrders.map((order) => {
                  const days = calculateWorkDays(order.scheduleStartDate || order.orderDate, order.scheduleEndDate || order.deadline);
                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-xl border border-slate-200 hover:border-indigo-400 p-3.5 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-2.5"
                      onClick={() => handleOpenDetailModal(order)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 rounded-md">
                            SIAP JAHIT
                          </span>
                          <h4 className="text-xs font-black text-slate-900 mt-1">{order.spkNumber}</h4>
                          <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{order.customerName}</p>
                        </div>
                        <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg shrink-0">
                          {order.totalQty || 1} Pcs
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 line-clamp-1">
                        {order.productType} • {order.fabricType}
                      </p>

                      <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-[10px] space-y-1">
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Rentang Jadwal:</span>
                          <span className="font-bold text-slate-800">
                            {order.scheduleStartDate ? formatDateIndo(order.scheduleStartDate) : 'Hari Ini'} s/d {order.scheduleEndDate ? formatDateIndo(order.scheduleEndDate) : formatDateIndo(order.deadline)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Posisi Meja:</span>
                          <span className="font-bold text-slate-900">{order.assignedWorkstation || 'Meja Jahit 1 (Pak Engkas)'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            setOrderToHold(order);
                            setHoldReasonInput(PRESET_HOLD_REASONS[0]);
                          }}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 text-[10px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <Pause className="w-3 h-3 text-amber-700" />
                          <span>Jeda (Hold)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetUrgent(order)}
                          className="p-1.5 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDetailModal(order)}
                          className="py-1.5 px-2.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* KOLOM 3: TERTAHAN / DIJEDA (ON HOLD) */}
          <div className="bg-slate-50/90 rounded-2xl border-2 border-amber-300 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-amber-200">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-100 rounded-lg text-amber-800">
                  <Pause className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider">
                    Dijeda Sementara
                  </h3>
                  <p className="text-[10px] text-amber-800 font-medium">Tertahan Karena Urgent / Bahan</p>
                </div>
              </div>
              <span className="px-2 py-0.5 text-xs font-black bg-amber-600 text-white rounded-full">
                {holdOrders.length}
              </span>
            </div>

            <div className="space-y-3 min-h-[160px]">
              {holdOrders.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs bg-white/60 rounded-xl border border-dashed border-slate-200">
                  Tidak ada pesanan yang sedang dijeda.
                </div>
              ) : (
                holdOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-xl border-2 border-amber-300 p-3.5 shadow-xs hover:shadow-md transition-shadow cursor-pointer space-y-2.5"
                    onClick={() => handleOpenDetailModal(order)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-amber-600 text-white rounded-md">
                          STATUS: DIJEDA
                        </span>
                        <h4 className="text-xs font-black text-slate-900 mt-1">{order.spkNumber}</h4>
                        <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{order.customerName}</p>
                      </div>
                      <span className="text-xs font-black text-slate-700 bg-slate-100 px-2 py-1 rounded-lg shrink-0">
                        {order.totalQty || 1} Pcs
                      </span>
                    </div>

                    <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200 text-[10px] space-y-1">
                      <p className="font-bold text-amber-900 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>Alasan Penundaan:</span>
                      </p>
                      <p className="text-amber-800 italic leading-snug">
                        &quot;{order.holdReason || 'Dijeda sementara untuk mendahulukan pesanan urgent'}&quot;
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleResumeOrder(order)}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 px-3 text-[10px] font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Lanjutkan (Resume)</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* KOLOM 4: ANTREAN PERSIAPAN HULU (SABLON, POTONG, BAHAN, DESAIN, DP) */}
          <div className="bg-slate-50/90 rounded-2xl border border-amber-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-amber-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-100 rounded-lg text-amber-800">
                  <CalendarDays className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider">
                    Antrean Persiapan
                  </h3>
                  <p className="text-[10px] text-amber-800 font-medium">Sablon, Potong, Desain, Baru DP</p>
                </div>
              </div>
              <span className="px-2 py-0.5 text-xs font-black bg-amber-600 text-white rounded-full">
                {queueOrders.length}
              </span>
            </div>

            <div className="space-y-3 min-h-[160px]">
              {queueOrders.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs bg-white/60 rounded-xl border border-dashed border-slate-200">
                  Tidak ada pesanan dalam antrean persiapan.
                </div>
              ) : (
                queueOrders.map((order, qIdx) => {
                  const stageInfo = getStagePipelineInfo(order.productionStatus);

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-xl border-2 border-dashed border-amber-300 hover:border-amber-500 p-3.5 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-2.5"
                      onClick={() => handleOpenDetailModal(order)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md border ${stageInfo.accentBg} ${stageInfo.accentText} ${stageInfo.accentBorder}`}>
                            {stageInfo.shortTag}
                          </span>
                          <h4 className="text-xs font-black text-slate-900 mt-1">{order.spkNumber}</h4>
                          <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{order.customerName}</p>
                        </div>
                        <span className="text-xs font-black text-slate-800 bg-slate-100 px-2 py-1 rounded-lg shrink-0">
                          {order.totalQty || 1} Pcs
                        </span>
                      </div>

                      <div className="p-2 bg-amber-50/60 rounded-lg border border-amber-100 text-[10px] space-y-0.5 text-slate-600">
                        <div className="flex items-center justify-between font-bold text-slate-800">
                          <span>Posisi Estafet:</span>
                          <span className="text-amber-900">{stageInfo.stageName}</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Deadline Pemesan:</span>
                          <span className="font-bold text-rose-700">{formatDateIndo(order.deadline)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleOpenDetailModal(order)}
                          className="w-full py-1.5 px-2 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer text-center"
                        >
                          Booking Meja Jahit
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* KOLOM 5: QC & SELESAI */}
          <div className="bg-slate-50/90 rounded-2xl border border-emerald-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-100 rounded-lg text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-black text-emerald-950 uppercase tracking-wider">
                    QC & Siap Kirim
                  </h3>
                  <p className="text-[10px] text-emerald-700 font-medium">Finishing, Packing & Ekspedisi</p>
                </div>
              </div>
              <span className="px-2 py-0.5 text-xs font-black bg-emerald-600 text-white rounded-full">
                {completedOrders.length}
              </span>
            </div>

            <div className="space-y-3 min-h-[160px]">
              {completedOrders.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs bg-white/60 rounded-xl border border-dashed border-slate-200">
                  Belum ada pesanan pada tahap QC / Siap Kirim.
                </div>
              ) : (
                completedOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-xl border border-slate-200 hover:border-emerald-400 p-3.5 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-2.5"
                    onClick={() => handleOpenDetailModal(order)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 rounded-md">
                          {order.productionStatus === 'COMPLETED' ? 'SELESAI TERKIRIM' : order.productionStatus}
                        </span>
                        <h4 className="text-xs font-black text-slate-900 mt-1">{order.spkNumber}</h4>
                        <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{order.customerName}</p>
                      </div>
                      <span className="text-xs font-black text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg shrink-0">
                        {order.totalQty || 1} Pcs
                      </span>
                    </div>

                    <div className="p-2 bg-emerald-50/50 rounded-lg border border-emerald-100 text-[10px] space-y-0.5 text-slate-600">
                      <div className="flex items-center justify-between">
                        <span>Status Pembayaran:</span>
                        <span className="font-bold text-slate-900">{order.paymentStatus || 'DP_PAID'}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH MEJA JAHIT BARU                                             */}
      {/* ========================================================================= */}
      {isAddTableModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
                  <PlusCircle className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Tambah Meja Jahit Baru
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Lini Produksi & Alokasi Penjahit Tambahan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddTableModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Kode Singkat Meja (Tampil di Label):
                </label>
                <input
                  type="text"
                  value={newTableForm.code}
                  onChange={(e) => setNewTableForm({ ...newTableForm, code: e.target.value })}
                  placeholder="Contoh: MEJA 4, MEJA 5, MEJA DANI"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold uppercase text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Meja / Lini Produksi:
                </label>
                <input
                  type="text"
                  value={newTableForm.title}
                  onChange={(e) => setNewTableForm({ ...newTableForm, title: e.target.value })}
                  placeholder="Contoh: Meja Jahit 4, Meja Borongan Dani"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Operator / Penanggung Jawab:
                </label>
                <input
                  type="text"
                  value={newTableForm.operator}
                  onChange={(e) => setNewTableForm({ ...newTableForm, operator: e.target.value })}
                  placeholder="Contoh: Dani (Penjahit Barongan), Mba Siti"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Target Kapasitas Harian (Pcs/Hari):
                </label>
                <input
                  type="number"
                  value={newTableForm.dailyCapacity}
                  onChange={(e) => setNewTableForm({ ...newTableForm, dailyCapacity: Number(e.target.value) || 25 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAddTableModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAddSewingTable}
                className="px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Simpan & Pasang Meja
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT MEJA JAHIT (SETIAP MEJA BISA DIEDIT)                          */}
      {/* ========================================================================= */}
      {isEditTableModalOpen && editingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
                  <Edit3 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Edit {editingTable.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Ubah Nama Meja, Penanggung Jawab & Kapasitas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsEditTableModalOpen(false);
                  setEditingTable(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Kode Singkat Meja (Tampil di Balok Kiri):
                </label>
                <input
                  type="text"
                  value={editTableForm.code}
                  onChange={(e) => setEditTableForm({ ...editTableForm, code: e.target.value.toUpperCase() })}
                  placeholder="Contoh: MEJA 1, LINE A..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold uppercase text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Meja / Lini Produksi:
                </label>
                <input
                  type="text"
                  value={editTableForm.title}
                  onChange={(e) => setEditTableForm({ ...editTableForm, title: e.target.value })}
                  placeholder="Contoh: Meja Jahit 1..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Operator / Penanggung Jawab Meja:
                </label>
                <input
                  type="text"
                  value={editTableForm.operator}
                  onChange={(e) => setEditTableForm({ ...editTableForm, operator: e.target.value })}
                  placeholder="Contoh: Pak Engkas, Khalih..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Target Kapasitas Harian (Pcs/Hari):
                </label>
                <input
                  type="number"
                  value={editTableForm.dailyCapacity}
                  onChange={(e) => setEditTableForm({ ...editTableForm, dailyCapacity: Number(e.target.value) || 25 })}
                  min={1}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Kategori Meja:
                </label>
                <select
                  value={editTableForm.category}
                  onChange={(e) => setEditTableForm({ ...editTableForm, category: e.target.value as any })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                >
                  <option value="SEWING">Meja Jahit Internal (In-House)</option>
                  <option value="MAKLON">Mitra Jahit Eksternal (CMT Luar)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div>
                {editingTable.isCustom ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteWorkstation(editingTable.id)}
                    className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Meja</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleResetDefaultWorkstation(editingTable.id)}
                    className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                    title="Kembalikan nama dan operator ke bawaan awal"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Bawaan</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditTableModalOpen(false);
                    setEditingTable(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditedTable}
                  className="px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DETAIL & PENGATURAN JADWAL SPK                                      */}
      {/* ========================================================================= */}
      {selectedOrderForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 rounded-md">
                  Pengaturan Jadwal Produksi
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  {selectedOrderForDetail.spkNumber}
                </h3>
                <p className="text-xs font-semibold text-slate-600">
                  {selectedOrderForDetail.customerName} {selectedOrderForDetail.organization ? `• ${selectedOrderForDetail.organization}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderForDetail(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status Estafet Saat Ini */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <span className="text-slate-600 font-semibold">Posisi Rantai Estafet:</span>
              <span className="px-2.5 py-1 rounded-lg font-black uppercase tracking-wider text-[11px] bg-indigo-100 text-indigo-900 border border-indigo-200">
                {selectedOrderForDetail.productionStatus}
              </span>
            </div>

            {/* SPK Overview Bar & Mockup Preview */}
            <div className="flex flex-col sm:flex-row gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              {getOrderMockupUrl(selectedOrderForDetail) ? (
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-white p-1 border border-slate-200 shrink-0 flex items-center justify-center shadow-2xs">
                  <img
                    src={getOrderMockupUrl(selectedOrderForDetail)}
                    alt="Mockup Desain"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-xl bg-indigo-50 border border-indigo-100 shrink-0 flex flex-col items-center justify-center text-indigo-400 gap-1">
                  <Shirt className="w-7 h-7" />
                  <span className="text-[9px] font-bold text-indigo-600">No Mockup</span>
                </div>
              )}
              <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Produk</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedOrderForDetail.productType || '-'}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Kain & Warna</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selectedOrderForDetail.fabricType} ({selectedOrderForDetail.fabricColor})</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Total Kuantiti</span>
                  <p className="font-bold text-indigo-700 mt-0.5">{selectedOrderForDetail.totalQty || 0} Pcs</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Deadline SPK</span>
                  <p className="font-bold text-rose-700 mt-0.5">
                    {formatDateIndo(scheduleForm.deadline || selectedOrderForDetail.deadline)}
                  </p>
                </div>
              </div>
            </div>

            {/* RINCIAN UKURAN / SIZE BREAKDOWN YANG DIKERJAKAN */}
            {(() => {
              const modalSizes = getOrderSizes(selectedOrderForDetail);
              return (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-700">
                        <Tag className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-black uppercase tracking-wider text-slate-800">
                          Rincian Size (Ukuran yang Sedang Dikerjakan)
                        </h5>
                        <p className="text-[10px] text-slate-500 font-medium">
                          Target kuantiti per ukuran untuk penjahit dan quality control
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-xl shadow-2xs">
                      Total {selectedOrderForDetail.totalQty || 0} Pcs
                    </span>
                  </div>

                  {/* Badges / Kartu Size */}
                  {modalSizes.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 pt-1">
                      {modalSizes.map((sz, szIdx) => (
                        <div
                          key={szIdx}
                          className="p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs flex flex-col items-center justify-center hover:border-indigo-300 transition-colors"
                        >
                          <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">
                            Size {sz.size}
                          </span>
                          <span className="text-base font-black text-slate-900 mt-0.5">
                            {sz.qty} <span className="text-[10px] font-bold text-slate-400">Pcs</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-2.5 px-3 bg-white rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 italic">
                      Ukuran standar / All Size ({selectedOrderForDetail.totalQty || 1} Pcs)
                    </div>
                  )}

                  {/* Jika pesanan memiliki multi-item produk, tampilkan per model produk */}
                  {Array.isArray(selectedOrderForDetail.items) && selectedOrderForDetail.items.length > 1 && (
                    <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Rincian Ukuran per Model Produk:
                      </span>
                      <div className="space-y-1">
                        {selectedOrderForDetail.items.map((it: any, itIdx: number) => {
                          const itemSizes = getOrderSizes(it);
                          return (
                            <div key={itIdx} className="flex items-center justify-between text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                              <span className="font-bold text-slate-700">
                                {it.name || it.productType || `Produk #${itIdx + 1}`} ({it.totalQty || it.qty || 0} Pcs):
                              </span>
                              <span className="font-black text-indigo-700">
                                {itemSizes.length > 0
                                  ? itemSizes.map(s => `${s.size}: ${s.qty}`).join(', ')
                                  : `${it.totalQty || it.qty || 1} Pcs`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* FORM PENGATURAN JADWAL & ALOKASI */}
            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-indigo-600" />
                <span>Atur Jadwal Tanggal & Penugasan Meja</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tanggal Mulai Dikerjakan
                  </label>
                  <input
                    type="date"
                    value={scheduleForm.scheduleStartDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, scheduleStartDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Target Tanggal Selesai di Meja
                  </label>
                  <input
                    type="date"
                    value={scheduleForm.scheduleEndDate}
                    onChange={(e) => {
                      const newTarget = e.target.value;
                      setScheduleForm(prev => ({
                        ...prev,
                        scheduleEndDate: newTarget,
                        deadline: prev.syncDeadlineToSchedule ? newTarget : prev.deadline,
                      }));
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-800"
                  />
                </div>
              </div>

              {/* Deadline SPK Resmi & Sinkronisasi */}
              <div className="p-3.5 bg-white rounded-xl border border-indigo-100/90 shadow-2xs space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Deadline SPK Resmi (Tenggat Waktu Konsumen)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[10px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-200 transition-colors shrink-0">
                    <input
                      type="checkbox"
                      checked={scheduleForm.syncDeadlineToSchedule}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setScheduleForm(prev => ({
                          ...prev,
                          syncDeadlineToSchedule: checked,
                          deadline: checked && prev.scheduleEndDate ? prev.scheduleEndDate : prev.deadline,
                        }));
                      }}
                      className="rounded border-indigo-300 text-indigo-600 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>Sinkron Otomatis Target Selesai</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <input
                    type="date"
                    value={scheduleForm.deadline}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, deadline: e.target.value, syncDeadlineToSchedule: false })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-800"
                  />
                  <div className="flex items-center justify-between px-3 py-2 bg-indigo-50/70 rounded-xl border border-indigo-100 text-xs">
                    <span className="text-slate-600 font-medium">Estimasi Waktu Produksi:</span>
                    <span className="font-black text-indigo-700">
                      {calculateWorkDays(scheduleForm.scheduleStartDate, scheduleForm.scheduleEndDate)} Hari Kerja
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 font-medium">
                  {scheduleForm.syncDeadlineToSchedule
                    ? '✓ Deadline SPK otomatis diselaraskan dengan target tanggal selesai di meja jahit.'
                    : 'ℹ️ Deadline SPK diatur manual terpisah dari target selesai di meja.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Alokasi Meja / Operator
                  </label>
                  <select
                    value={scheduleForm.assignedWorkstation}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, assignedWorkstation: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 cursor-pointer"
                  >
                    {availableWorkstationOptions.map((ws) => (
                      <option key={ws} value={ws}>{ws}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Prioritas Produksi
                  </label>
                  <select
                    value={scheduleForm.productionPriority}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, productionPriority: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 cursor-pointer"
                  >
                    <option value="NORMAL">Normal (Sesuai Urutan Antrean)</option>
                    <option value="HIGH">Tinggi (High Priority)</option>
                    <option value="URGENT">Darurat / Urgent (Fast-Track)</option>
                  </select>
                </div>
              </div>

              {/* Status Jeda (Hold Toggle) */}
              <div className="pt-2 border-t border-indigo-100/80 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scheduleForm.isHold}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, isHold: e.target.checked })}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-amber-900">
                    Jeda Sementara SPK Ini (Status Hold / Interrupted)
                  </span>
                </label>

                {scheduleForm.isHold && (
                  <div>
                    <label className="block text-[10px] font-bold text-amber-800 mb-1">
                      Alasan Penundaan / Jeda SPK
                    </label>
                    <input
                      type="text"
                      value={scheduleForm.holdReason}
                      onChange={(e) => setScheduleForm({ ...scheduleForm, holdReason: e.target.value })}
                      placeholder="Contoh: Didahulukan untuk SPK Urgent #SPK-040..."
                      className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-xl font-medium text-slate-800"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions Shortcuts */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {onViewSpk && (
                <button
                  type="button"
                  onClick={() => {
                    onViewSpk(selectedOrderForDetail);
                    setSelectedOrderForDetail(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Buka Form SPK Lengkap</span>
                </button>
              )}

              {onViewInvoice && (
                <button
                  type="button"
                  onClick={() => {
                    onViewInvoice(selectedOrderForDetail);
                    setSelectedOrderForDetail(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Invoice Pesanan</span>
                </button>
              )}
            </div>

            {/* Modal Footer Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedOrderForDetail(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveScheduleChanges}
                className="px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Simpan Perubahan Jadwal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DIALOG KONFIRMASI JEDA (HOLD / PAUSE SPK)                           */}
      {/* ========================================================================= */}
      {orderToHold && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-amber-200 max-w-md w-full shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-amber-100">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Pause className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-amber-950">
                    Jeda Sementara SPK Ini?
                  </h3>
                  <p className="text-xs text-amber-800 font-semibold">
                    {orderToHold.spkNumber} • {orderToHold.customerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOrderToHold(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              SPK ini akan dipindahkan ke status <strong>Tertahan (On Hold)</strong> sehingga meja/operator dapat mendahulukan pesanan darurat (urgent) atau menunggu kendala terselesaikan.
            </p>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700">
                Pilih Alasan Penundaan:
              </label>
              <div className="space-y-1">
                {PRESET_HOLD_REASONS.map((preset) => (
                  <label
                    key={preset}
                    className={`flex items-start gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition-colors ${
                      holdReasonInput === preset
                        ? 'bg-amber-50 border-amber-300 text-amber-950 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="preset_reason"
                      checked={holdReasonInput === preset}
                      onChange={() => setHoldReasonInput(preset)}
                      className="mt-0.5 text-amber-600 focus:ring-amber-500"
                    />
                    <span>{preset}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Catatan Tambahan (Opsional):
              </label>
              <textarea
                rows={2}
                value={customHoldNote}
                onChange={(e) => setCustomHoldNote(e.target.value)}
                placeholder="Tuliskan nomor SPK darurat yang didahulukan atau keterangan tambahan..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 font-medium text-slate-800"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setOrderToHold(null)}
                className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmHoldOrder}
                className="px-4 py-2 text-xs font-black text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Konfirmasi Jeda SPK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH & ALOKASIKAN SPK KE MEJA PENJAHIT                           */}
      {/* ========================================================================= */}
      {emptySlotModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl">
                  <Shirt className="w-5 h-5" />
                </span>
                <div>
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md">
                    Penugasan Meja Jahit
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-0.5">
                    Tambah SPK ke {emptySlotModal.workstationName}
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    Target Tanggal Pengerjaan: {formatDateIndo(emptySlotModal.targetDateStr)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmptySlotModal({ isOpen: false, workstationName: '', targetDateStr: '' })}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TAB SWITCHER: PILIH ANTREAN VS BUAT SPK BARU LANGSUNG */}
            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setAddSpkModalTab('ALLOCATE')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                  addSpkModalTab === 'ALLOCATE'
                    ? 'bg-white text-indigo-900 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Pilih dari Antrean SPK ({orders.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setAddSpkModalTab('QUICK_NEW')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                  addSpkModalTab === 'QUICK_NEW'
                    ? 'bg-white text-indigo-900 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="w-4 h-4 text-emerald-600" />
                <span>+ Buat SPK Baru Langsung</span>
              </button>
            </div>

            {/* TAB 1: PILIH DARI ANTREAN SPK */}
            {addSpkModalTab === 'ALLOCATE' && (
              <div className="space-y-3">
                {/* Search & Filter Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={addSpkSearchQuery}
                      onChange={(e) => setAddSpkSearchQuery(e.target.value)}
                      placeholder="Cari No SPK, Nama Pemesan, atau Model Baju..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>

                  <div className="flex items-center gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAddSpkFilterType('ALL')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                        addSpkFilterType === 'ALL'
                          ? 'bg-indigo-600 text-white font-black'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddSpkFilterType('READY')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                        addSpkFilterType === 'READY'
                          ? 'bg-emerald-600 text-white font-black'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Siap Jahit ({orders.filter((o) => o.productionStatus === 'SEWING').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddSpkFilterType('PIPELINE')}
                      className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                        addSpkFilterType === 'PIPELINE'
                          ? 'bg-amber-600 text-white font-black'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Persiapan ({orders.filter((o) => o.productionStatus !== 'SEWING').length})
                    </button>
                  </div>
                </div>

                {/* List of Available SPKs */}
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {availableOrdersForModal.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                      <p>Tidak ada SPK yang cocok dengan pencarian.</p>
                      <button
                        type="button"
                        onClick={() => setAddSpkModalTab('QUICK_NEW')}
                        className="text-xs font-black text-indigo-600 hover:underline cursor-pointer"
                      >
                        + Buat SPK Baru Langsung untuk Meja Ini
                      </button>
                    </div>
                  ) : (
                    availableOrdersForModal.map((order) => {
                      const stageInfo = getStagePipelineInfo(order.productionStatus);
                      const isReady = order.productionStatus === 'SEWING';
                      const mockupImg = getOrderMockupUrl(order);

                      return (
                        <div
                          key={order.id}
                          className="p-3 hover:bg-indigo-50/50 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Mockup Thumbnail */}
                            {mockupImg ? (
                              <div className="w-11 h-11 rounded-lg overflow-hidden bg-white p-0.5 border border-slate-200 shrink-0 shadow-2xs flex items-center justify-center">
                                <img
                                  src={mockupImg}
                                  alt={order.productType || 'Mockup'}
                                  className="w-full h-full object-contain"
                                  loading="lazy"
                                />
                              </div>
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-slate-400">
                                <Shirt className="w-5 h-5" />
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider ${
                                    isReady
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                                  }`}
                                >
                                  {stageInfo.shortTag}
                                </span>
                                <h4 className="text-xs font-black text-slate-900 truncate">
                                  {order.spkNumber}
                                </h4>
                              </div>
                              <p className="text-[11px] font-semibold text-slate-700 truncate mt-0.5">
                                {order.customerName} {order.organization ? `• ${order.organization}` : ''}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate">
                                {order.productType} • {order.fabricType} ({order.fabricColor}) • {order.totalQty || 1} Pcs
                              </p>
                              {/* Rincian Ukuran di Antrean Alokasi */}
                              {(() => {
                                const modalItemSizes = getOrderSizes(order);
                                if (modalItemSizes.length === 0) return null;
                                return (
                                  <div className="flex items-center gap-1 mt-1 overflow-hidden flex-wrap max-h-[18px]">
                                    {modalItemSizes.slice(0, 6).map((sz, szIdx) => (
                                      <span
                                        key={szIdx}
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-indigo-50 border border-indigo-200 text-[9px] font-black text-indigo-900"
                                        title={`Ukuran ${sz.size}: ${sz.qty} Pcs`}
                                      >
                                        <span className="text-indigo-600 font-black">{sz.size}</span>
                                        <span className="opacity-60">:</span>
                                        <span>{sz.qty}</span>
                                      </span>
                                    ))}
                                    {modalItemSizes.length > 6 && (
                                      <span className="text-[9px] font-bold text-slate-400">+{modalItemSizes.length - 6} size</span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAllocateOrderToMeja(order)}
                            className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shrink-0 shadow-xs transition-colors cursor-pointer"
                          >
                            Alokasikan ke Meja Ini
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Bottom Shortcuts */}
                <div className="flex items-center justify-between text-xs pt-1 text-slate-500">
                  <span>Tidak menemukan SPK yang dicari?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddSpkModalTab('QUICK_NEW')}
                      className="font-black text-emerald-700 hover:underline cursor-pointer"
                    >
                      + Input Cepat SPK Baru
                    </button>
                    {onOpenNewOrder && (
                      <>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenNewOrder(emptySlotModal.workstationName);
                            setEmptySlotModal({ isOpen: false, workstationName: '', targetDateStr: '' });
                          }}
                          className="font-black text-indigo-700 hover:underline cursor-pointer"
                        >
                          Buka Form SPK Lengkap
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: INPUT CEPAT SPK BARU LANGSUNG */}
            {addSpkModalTab === 'QUICK_NEW' && (
              <div className="space-y-3.5 text-xs">
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 text-xs">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>SPK baru akan langsung berstatus SIAP JAHIT dan masuk ke {emptySlotModal.workstationName}.</span>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nomor SPK:
                    </label>
                    <input
                      type="text"
                      value={quickNewSpkForm.spkNumber || generateSpkNumber(orders)}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, spkNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-black text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nama Pemesan / Konsumen <span className="text-rose-500">*</span>:
                    </label>
                    <input
                      type="text"
                      value={quickNewSpkForm.customerName}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, customerName: e.target.value })}
                      placeholder="Contoh: Bpk Dani, Siti..."
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Organisasi / Instansi (Opsional):
                    </label>
                    <input
                      type="text"
                      value={quickNewSpkForm.organization}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, organization: e.target.value })}
                      placeholder="Contoh: PT Sumber Berkah, SMA 1..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Model Pakaian / Produk:
                    </label>
                    <select
                      value={quickNewSpkForm.productType}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, productType: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                    >
                      <option value="Kemeja PDH/PDL">Kemeja PDH/PDL</option>
                      <option value="Kaos Oblong (T-Shirt)">Kaos Oblong (T-Shirt)</option>
                      <option value="Polo Shirt">Polo Shirt</option>
                      <option value="Jaket Hoodie / Zipper">Jaket Hoodie / Zipper</option>
                      <option value="Rompi / Vest Lapangan">Rompi / Vest Lapangan</option>
                      <option value="Jersey Full Printing">Jersey Full Printing</option>
                      <option value="Jas Almamater">Jas Almamater</option>
                      <option value="Wearpack / Coverall">Wearpack / Coverall</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Bahan Kain & Warna:
                    </label>
                    <input
                      type="text"
                      value={quickNewSpkForm.fabricType}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, fabricType: e.target.value })}
                      placeholder="Contoh: American Drill (Navy 312)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Total Kuantitas (Pcs) <span className="text-rose-500">*</span>:
                    </label>
                    <input
                      type="number"
                      value={quickNewSpkForm.totalQty}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, totalQty: Number(e.target.value) || 1 })}
                      min={1}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-black text-indigo-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Tanggal Mulai Jahit:
                    </label>
                    <input
                      type="date"
                      value={quickNewSpkForm.scheduleStartDate || emptySlotModal.targetDateStr}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, scheduleStartDate: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Target Tanggal Selesai di Meja:
                    </label>
                    <input
                      type="date"
                      value={quickNewSpkForm.scheduleEndDate}
                      onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, scheduleEndDate: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Catatan Pengerjaan Jahit (Opsional):
                  </label>
                  <textarea
                    rows={2}
                    value={quickNewSpkForm.notes}
                    onChange={(e) => setQuickNewSpkForm({ ...quickNewSpkForm, notes: e.target.value })}
                    placeholder="Contoh: Jahitan stik jarum dua, pasang kancing cadangan, kemeja bordir dada dan punggung..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  {onOpenNewOrder ? (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenNewOrder(emptySlotModal.workstationName);
                        setEmptySlotModal({ isOpen: false, workstationName: '', targetDateStr: '' });
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                    >
                      Buka Form SPK Lengkap Multi-Produk
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddSpkModalTab('ALLOCATE')}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                    >
                      Kembali ke Antrean
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveQuickNewSpk}
                      disabled={!quickNewSpkForm.customerName.trim()}
                      className={`px-5 py-2.5 text-xs font-black text-white rounded-xl shadow-xs transition-colors cursor-pointer ${
                        quickNewSpkForm.customerName.trim()
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-slate-300 cursor-not-allowed'
                      }`}
                    >
                      Simpan & Pasang di Meja Jahit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Tutup */}
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEmptySlotModal({ isOpen: false, workstationName: '', targetDateStr: '' })}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* OVERLAY / FULLSCREEN: MODE TV MONITOR WORKSHOP (LAYAR PENJAHIT)           */}
      {/* ========================================================================= */}
      {isTvMode && (
        <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col overflow-hidden select-none">
          {/* 1. BILAH HEADER TV BESAR */}
          <div className="shrink-0 bg-slate-900 border-b border-slate-800 px-5 py-3 flex items-center justify-between gap-4">
            {/* Sisi Kiri: Branding & Live Workshop Indicator */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center font-black text-xl text-white shadow-lg ring-2 ring-indigo-400">
                AC
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base md:text-lg font-black tracking-wider text-white uppercase">
                    AL HIJAZ GARMENT • MONITOR MEJA JAHIT
                  </h1>
                  <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    LIVE MONITOR TV
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  Bagan Realtime Alokasi Penjahit & Tanggal Deadline Produksi
                </p>
              </div>
            </div>

            {/* Sisi Tengah: Jam Digital TV & Tanggal Hari Ini */}
            <div className="flex items-center gap-4 bg-slate-950/90 px-6 py-2 rounded-2xl border border-slate-800 shadow-inner">
              <Clock className="w-6 h-6 text-cyan-400" />
              <div className="text-center">
                <div className="text-2xl md:text-3xl font-black font-mono tracking-widest text-cyan-400">
                  {tvClock || '12:00:00 WIB'}
                </div>
                <div className="text-xs font-bold text-slate-300">
                  {tvDateStr}
                </div>
              </div>
            </div>

            {/* Sisi Kanan: Navigasi Periode, Skala Layar TV, Fullscreen & Tutup */}
            <div className="flex items-center gap-2">
              {/* Navigasi Bulan */}
              <div className="flex items-center gap-1 bg-slate-800 px-2 py-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white cursor-pointer"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-black text-amber-400 px-2">
                  {INDO_MONTH_NAMES[selectedMonth]} {selectedYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white cursor-pointer"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleGoCurrentMonth}
                  className="text-[10px] font-bold text-cyan-400 hover:underline px-1 cursor-pointer"
                >
                  Bulan Ini
                </button>
              </div>

              {/* Pengatur Skala / Zoom Layar TV */}
              <div className="flex items-center bg-slate-800 p-0.5 rounded-xl border border-slate-700 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTvScale('NORMAL')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    tvScale === 'NORMAL'
                      ? 'bg-indigo-600 text-white font-black shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Skala Normal (100%)"
                >
                  100%
                </button>
                <button
                  type="button"
                  onClick={() => setTvScale('LARGE')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    tvScale === 'LARGE'
                      ? 'bg-indigo-600 text-white font-black shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Skala Besar (120%) - Rekomendasi TV 43-55 Inch"
                >
                  120%
                </button>
                <button
                  type="button"
                  onClick={() => setTvScale('EXTRA_LARGE')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    tvScale === 'EXTRA_LARGE'
                      ? 'bg-indigo-600 text-white font-black shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Skala Ekstra Besar (140%) - Rekomendasi TV 65 Inch"
                >
                  140%
                </button>
              </div>

              {/* Link ke Andon Floor Board */}
              <a
                href="/tv-produksi"
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded-xl text-xs font-bold transition-colors"
                title="Buka Papan Andon Kartu Meja Jahit"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Mode Andon</span>
              </a>

              {/* Tombol Fullscreen F11 */}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="p-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl border border-slate-700 transition-colors cursor-pointer"
                title="Layar Penuh (Fullscreen)"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Tombol Tutup Mode TV */}
              {!isStandaloneTv && (
                <button
                  type="button"
                  onClick={() => setIsTvMode(false)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-rose-900/80 hover:bg-rose-800 text-rose-200 border border-rose-700 rounded-xl text-xs font-black transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Tutup TV</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. BILAH METRIK RINGKASAN LANTAI JAHIT (HIGH VISIBILITY TV CARDS) */}
          <div className="shrink-0 bg-slate-900/70 border-b border-slate-800 px-5 py-2.5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 bg-emerald-950/40 rounded-xl border border-emerald-500/30 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Sedang Jahit di Meja</p>
                <p className="text-xl md:text-2xl font-black text-emerald-300 mt-0.5">
                  {stageCounts.readySewing} <span className="text-xs font-bold text-emerald-400/80">SPK Aktif</span>
                </p>
              </div>
              <Scissors className="w-7 h-7 text-emerald-400/80" />
            </div>

            <div className="p-3 bg-amber-950/40 rounded-xl border border-amber-500/30 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Antrean Persiapan</p>
                <p className="text-xl md:text-2xl font-black text-amber-300 mt-0.5">
                  {stageCounts.totalPipeline} <span className="text-xs font-bold text-amber-400/80">SPK Segera Masuk</span>
                </p>
              </div>
              <Layers className="w-7 h-7 text-amber-400/80" />
            </div>

            <div className="p-3 bg-blue-950/40 rounded-xl border border-blue-500/30 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">Kapasitas Meja Jahit</p>
                <p className="text-xl md:text-2xl font-black text-blue-300 mt-0.5">
                  {workstations.length} <span className="text-xs font-bold text-blue-400/80">Meja Operator</span>
                </p>
              </div>
              <Shirt className="w-7 h-7 text-blue-400/80" />
            </div>

            <div className="p-3 bg-rose-950/40 rounded-xl border border-rose-500/30 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">Prioritas Darurat</p>
                <p className="text-xl md:text-2xl font-black text-rose-300 mt-0.5">
                  {urgentOrders.length} <span className="text-xs font-bold text-rose-400/80">Jalur Cepat</span>
                </p>
              </div>
              <Flame className="w-7 h-7 text-rose-400/80" />
            </div>
          </div>

          {/* 3. AREA TABEL TIMELINE MEJA SKALA BESAR (TV GANTT) */}
          <div className="flex-1 overflow-auto p-4 bg-slate-950">
            <div
              className="rounded-2xl border border-slate-800 bg-slate-900/90 shadow-2xl overflow-hidden"
              style={{
                minWidth: tvScale === 'EXTRA_LARGE' ? '1800px' : tvScale === 'LARGE' ? '1500px' : '1200px'
              }}
            >
              {/* Header Tanggal TV (Frozen di Atas) */}
              <div className="flex border-b border-slate-800 bg-slate-900 sticky top-0 z-30 shadow-md">
                {/* Kolom Kiri Header Meja */}
                <div
                  className={`shrink-0 p-3.5 bg-slate-900 border-r border-slate-800 flex items-center justify-between sticky left-0 z-40 shadow-md ${
                    tvScale === 'EXTRA_LARGE' ? 'w-72' : tvScale === 'LARGE' ? 'w-64' : 'w-56'
                  }`}
                >
                  <span className="text-xs md:text-sm font-black text-slate-200 uppercase tracking-wider">
                    Meja & Operator
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300 border border-indigo-700">
                    {workstations.length} Meja
                  </span>
                </div>

                {/* Kolom-Kolom Hari & Tanggal TV */}
                <div
                  className="flex-1 grid"
                  style={{
                    gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(${tvScale === 'EXTRA_LARGE' ? '48px' : tvScale === 'LARGE' ? '40px' : '32px'}, 1fr))`
                  }}
                >
                  {daysInMonth.map((day) => {
                    const isToday = todayInfo.isCurrentMonth && todayInfo.dayNumber === day;
                    const dayOfWeek = new Date(selectedYear, selectedMonth, day).getDay();
                    const dayName = INDO_DAY_NAMES_SHORT[dayOfWeek];
                    const isSunday = dayOfWeek === 0;
                    const isSaturday = dayOfWeek === 6;

                    return (
                      <div
                        key={day}
                        className={`text-center py-2 px-0.5 border-r border-slate-800 transition-colors flex flex-col items-center justify-between ${
                          isToday
                            ? 'bg-indigo-600 text-white font-black ring-2 ring-cyan-400 ring-inset shadow-lg'
                            : isSunday
                            ? 'bg-rose-950/70 text-rose-300 border-rose-900/60'
                            : isSaturday
                            ? 'bg-slate-800/80 text-amber-300'
                            : 'bg-slate-900/90 text-slate-300'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider leading-none ${
                            isToday
                              ? 'text-cyan-200'
                              : isSunday
                              ? 'text-rose-400 font-black'
                              : isSaturday
                              ? 'text-amber-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {dayName}
                        </span>
                        <span
                          className={`text-sm md:text-base leading-none mt-1 font-black ${
                            isToday
                              ? 'text-white'
                              : isSunday
                              ? 'text-rose-200'
                              : 'text-slate-100'
                          }`}
                        >
                          {day}
                        </span>
                        {isToday ? (
                          <div className="w-2 h-2 rounded-full bg-amber-300 mx-auto mt-0.5 animate-ping"></div>
                        ) : (
                          <div className="w-1.5 h-1.5"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Baris-Baris Meja Jahit TV */}
              <div className="divide-y divide-slate-800/80 bg-slate-950">
                {workstations.map((ws) => {
                  const bars = workstationBarsMap.get(ws.id) || [];
                  return (
                    <div
                      key={ws.id}
                      className={`flex transition-colors hover:bg-slate-900/50 ${
                        tvScale === 'EXTRA_LARGE' ? 'min-h-[105px]' : tvScale === 'LARGE' ? 'min-h-[92px]' : 'min-h-[78px]'
                      }`}
                    >
                      {/* Kolom Kiri Meja (Sticky Kiri TV) */}
                      <div
                        className={`shrink-0 p-3.5 bg-slate-900/95 border-r border-slate-800 flex flex-col justify-center sticky left-0 z-20 backdrop-blur-md shadow-md ${
                          tvScale === 'EXTRA_LARGE' ? 'w-72' : tvScale === 'LARGE' ? 'w-64' : 'w-56'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`inline-block px-2.5 py-1 text-[11px] font-black uppercase tracking-wider rounded-lg border ${ws.badgeBg}`}>
                            {ws.code}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
                            {ws.dailyCapacity || 25} Pcs/hari
                          </span>
                        </div>
                        <h4 className="text-sm md:text-base font-black text-white mt-1.5 line-clamp-1">
                          {ws.title}
                        </h4>
                        <p className="text-xs text-slate-400 font-semibold line-clamp-1 mt-0.5">
                          {ws.operator}
                        </p>
                      </div>

                      {/* Area Grid Kalender & Balok SPK TV */}
                      <div className="flex-1 relative">
                        {/* Grid Kolom Latar Belakang TV */}
                        <div
                          className="absolute inset-0 grid pointer-events-none"
                          style={{
                            gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(${tvScale === 'EXTRA_LARGE' ? '48px' : tvScale === 'LARGE' ? '40px' : '32px'}, 1fr))`
                          }}
                        >
                          {daysInMonth.map((day) => {
                            const isToday = todayInfo.isCurrentMonth && todayInfo.dayNumber === day;
                            const isSunday = new Date(selectedYear, selectedMonth, day).getDay() === 0;
                            return (
                              <div
                                key={day}
                                className={`border-r border-slate-800/60 h-full ${
                                  isToday ? 'bg-indigo-950/40' : isSunday ? 'bg-rose-950/20' : ''
                                }`}
                              />
                            );
                          })}
                        </div>

                        {/* Lapisan Balok SPK TV */}
                        <div
                          className="relative z-10 p-2.5 grid gap-2 items-center h-full"
                          style={{
                            gridTemplateColumns: `repeat(${daysInMonth.length}, minmax(${tvScale === 'EXTRA_LARGE' ? '48px' : tvScale === 'LARGE' ? '40px' : '32px'}, 1fr))`
                          }}
                        >
                          {bars.length === 0 ? (
                            <div className="col-span-full py-4 text-xs text-slate-500 italic text-center rounded-xl border border-dashed border-slate-800 bg-slate-900/30">
                              Meja Standby / Belum ada alokasi SPK pada bulan ini
                            </div>
                          ) : (
                            bars.map((bar, bIdx) => {
                              const { order, colStart, colSpan, isStartsBeforeMonth, isEndsAfterMonth, colorClass } = bar;
                              const mockupImg = getOrderMockupUrl(order);
                              const orderSizes = getOrderSizes(order);

                              return (
                                <div
                                  key={`${order.id}-${bIdx}`}
                                  style={{
                                    gridColumnStart: colStart,
                                    gridColumnEnd: colStart + colSpan,
                                  }}
                                  onClick={() => handleOpenDetailModal(order)}
                                  className={`px-3 py-2 rounded-xl cursor-pointer transition-all hover:scale-[1.01] hover:shadow-xl flex items-center justify-between gap-2 overflow-hidden select-none border shadow-md ${colorClass} ${
                                    tvScale === 'EXTRA_LARGE' ? 'h-20 min-h-[80px]' : tvScale === 'LARGE' ? 'h-[72px] min-h-[72px]' : 'h-[62px] min-h-[62px]'
                                  }`}
                                  title={`${order.spkNumber} - ${order.customerName}\nProduk: ${order.productType || '-'} (${order.totalQty || 1} Pcs)\nRincian Size: ${orderSizes.length > 0 ? orderSizes.map(s => `${s.size} (${s.qty} Pcs)`).join(', ') : '-'}\nTarget Selesai: ${formatDateIndo(order.scheduleEndDate || order.deadline)}`}
                                >
                                  <div className="min-w-0 flex items-center gap-2.5 flex-1">
                                    {isStartsBeforeMonth && (
                                      <span className="text-xs font-black shrink-0">&lt;</span>
                                    )}

                                    {/* Mockup Thumbnail Gambar */}
                                    {mockupImg ? (
                                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-white p-0.5 shrink-0 shadow-sm border border-white/60 flex items-center justify-center">
                                        <img
                                          src={mockupImg}
                                          alt={order.productType || 'Mockup'}
                                          className="w-full h-full object-contain"
                                          loading="lazy"
                                        />
                                      </div>
                                    ) : (
                                      <div className="w-11 h-11 rounded-lg bg-black/20 shrink-0 border border-white/30 flex items-center justify-center text-white">
                                        <Shirt className="w-5 h-5" />
                                      </div>
                                    )}

                                    <div className="min-w-0 flex-1 flex flex-col justify-center">
                                      <div className="flex items-center gap-1.5 leading-none">
                                        {order.isHold && (
                                          <span className="px-1.5 py-0.5 bg-amber-950 text-amber-200 rounded text-[9px] font-black uppercase shrink-0">
                                            PAUSED
                                          </span>
                                        )}
                                        {order.productionPriority === 'URGENT' && (
                                          <span className="px-1.5 py-0.5 bg-rose-950 text-rose-200 rounded text-[9px] font-black uppercase shrink-0 flex items-center gap-0.5">
                                            <Flame className="w-3 h-3 text-rose-400 fill-rose-400" />
                                            URGENT
                                          </span>
                                        )}
                                        <span className="text-xs md:text-sm font-black truncate text-white drop-shadow-xs">
                                          {order.spkNumber}
                                        </span>
                                        <span className="text-[11px] font-bold text-slate-200 truncate hidden xs:inline">
                                          • {order.customerName}
                                        </span>
                                      </div>

                                      {/* Rincian Ukuran di Mode TV */}
                                      <div className="flex items-center gap-1 mt-1 overflow-hidden">
                                        {orderSizes.length > 0 ? (
                                          <div className="flex items-center gap-1 overflow-hidden flex-wrap max-h-[22px]">
                                            {orderSizes.map((sz, szIdx) => (
                                              <span
                                                key={szIdx}
                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/40 text-white text-[10px] font-black border border-white/25 whitespace-nowrap shadow-2xs"
                                                title={`Ukuran ${sz.size}: ${sz.qty} Pcs`}
                                              >
                                                <span className="text-amber-300 font-black">{sz.size}</span>
                                                <span className="opacity-70">:</span>
                                                <span>{sz.qty}</span>
                                              </span>
                                            ))}
                                          </div>
                                        ) : (
                                          <span className="text-[11px] font-bold truncate text-white/90">
                                            {order.customerName} {order.productType ? `• ${order.productType}` : ''}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0 ml-1">
                                    <span className="px-2.5 py-1 bg-black/40 text-white rounded-lg text-xs md:text-sm font-black shadow-xs border border-white/25">
                                      {order.totalQty || 1} Pcs
                                    </span>
                                    {isEndsAfterMonth && (
                                      <span className="text-xs font-black shrink-0">&gt;</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
