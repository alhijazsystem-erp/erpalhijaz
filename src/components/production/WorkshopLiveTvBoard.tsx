'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Tv, 
  Maximize2, 
  Minimize2, 
  Clock, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  Scissors, 
  Shirt, 
  Layers, 
  ArrowRight, 
  Users, 
  RefreshCw, 
  X, 
  ChevronRight, 
  ChevronLeft,
  Info, 
  Bell, 
  Play, 
  Pause, 
  ExternalLink,
  Package,
  Flame,
  CheckCheck,
  RotateCw,
  LayoutGrid,
  MonitorPlay,
  ArrowRightLeft,
  Sun,
  Moon,
  Palette,
  Sliders,
  Image as ImageIcon
} from 'lucide-react';
import { 
  ProductionJobAllocation, 
  ProductionWorkstation,
  getProductionWorkstations,
  getProductionJobAllocations,
  calculateWorkstationLoad,
  formatIndoDayDate,
  getOrderSizesList,
  syncProductionFloorFromServer,
} from '@/lib/productionFloorService';
import { syncOfficialEmployeesFromServer } from '@/lib/officialEmployeesData';
import { useRealtimeSync } from '@/lib/useRealtimeSync';
import { 
  AutoWhiteMockupImage, 
  MejaOrnamentBadge, 
  getOperatorInitials 
} from '@/components/production/ProductionFloorCommandView';
import { formatRupiah } from '@/lib/utils';
import { initialOrders } from '@/lib/mockData';

export type TvThemeMode = 'DARK' | 'LIGHT';
export type TvClockColor = 'EMERALD' | 'RED' | 'CYAN' | 'AMBER';

interface WorkshopLiveTvBoardProps {
  orders?: any[];
  workstations?: ProductionWorkstation[];
  allocations?: ProductionJobAllocation[];
  onClose?: () => void;
  isStandalonePage?: boolean;
}

/**
 * Komponen Dashboard Layar TV Workshop (Andon Board)
 * Didesain khusus untuk layar TV besar di dinding konveksi AL HIJAZ GARMENT.
 * Mengutamakan kontras tinggi, keterbacaan teks jarak jauh (3-10 meter),
 * visual mockup besar, rincian ukuran, siapa yang mengerjakan, dan target deadline.
 *
 * MENDUKUNG PENAMBAHAN MEJA JAHIT:
 * 1. Mode Slide/Carousel Otomatis (3 Meja per halaman dengan rotasi otomatis 12 detik + progress bar)
 * 2. Mode Grid Kompak (Fit 1 Layar untuk 4 - 6 meja tanpa scrolling)
 *
 * PENGATURAN TEMA & WARNA JAM TV:
 * - Warna Jam: Hijau Emerald, Merah Crimson LED, Cyan Neon, Kuning Amber
 * - Latar Belakang: Gelap Industrial (Rekomendasi Pabrik) atau Terang Bersih
 */
export const WorkshopLiveTvBoard: React.FC<WorkshopLiveTvBoardProps> = ({
  orders: propOrders,
  workstations: propWorkstations,
  allocations: propAllocations,
  onClose,
  isStandalonePage = false,
}) => {
  // 1. STATE REALTIME DATA
  const [internalWorkstations, setInternalWorkstations] = useState<ProductionWorkstation[]>(() => {
    return propWorkstations || (typeof window !== 'undefined' ? getProductionWorkstations() : []);
  });
  const [internalAllocations, setInternalAllocations] = useState<ProductionJobAllocation[]>(() => {
    return propAllocations || (typeof window !== 'undefined' ? getProductionJobAllocations() : []);
  });
  const [internalOrders, setInternalOrders] = useState<any[]>(() => {
    if (propOrders && propOrders.length > 0) return propOrders;
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('armey_client_submitted_orders');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return initialOrders || [];
  });

  // 2. STATE TAMPILAN & JAM DIGITAL REALTIME
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [selectedZoomMockup, setSelectedZoomMockup] = useState<{ url: string; title: string } | null>(null);

  // 3. PREFERENSI TEMA TV & WARNA JAM (PERSIST KE LOCALSTORAGE)
  const [tvTheme, setTvTheme] = useState<TvThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('armey_tv_theme');
      if (stored === 'LIGHT' || stored === 'DARK') return stored;
    }
    return 'DARK'; // Default hitam/gelap industrial (sangat disarankan untuk TV)
  });

  const [clockColor, setClockColor] = useState<TvClockColor>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('armey_tv_clock_color');
      if (stored && ['EMERALD', 'RED', 'CYAN', 'AMBER'].includes(stored)) return stored as TvClockColor;
    }
    return 'EMERALD'; // Default hijau emerald retro digital clock
  });

  // 4. STATE MULTI-MEJA (SOLUSI JIKA MEJA BERTAMBAH > 3)
  const [tvLayoutMode, setTvLayoutMode] = useState<'CAROUSEL' | 'COMPACT_GRID'>('CAROUSEL');
  const [currentSlidePage, setCurrentSlidePage] = useState<number>(0);
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(true);
  const [rotateSecondsRemaining, setRotateSecondsRemaining] = useState<number>(12);
  const ROTATE_INTERVAL_SEC = 12;

  const containerRef = useRef<HTMLDivElement>(null);

  // Perbarui jam setiap detik & countdown pergantian slide
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Toggle Ganti Warna Jam
  const handleCycleClockColor = useCallback(() => {
    const sequence: TvClockColor[] = ['EMERALD', 'RED', 'CYAN', 'AMBER'];
    setClockColor(curr => {
      const nextIdx = (sequence.indexOf(curr) + 1) % sequence.length;
      const nextColor = sequence[nextIdx];
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_tv_clock_color', nextColor);
      }
      return nextColor;
    });
  }, []);

  // Toggle Ganti Tema Latar Belakang (Gelap vs Terang)
  const handleToggleTheme = useCallback(() => {
    setTvTheme(curr => {
      const nextTheme = curr === 'DARK' ? 'LIGHT' : 'DARK';
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_tv_theme', nextTheme);
      }
      return nextTheme;
    });
  }, []);

  // Membaca state lokal terbaru dari localStorage
  const readLocalData = useCallback(() => {
    const ws = getProductionWorkstations();
    const allocs = getProductionJobAllocations();
    setInternalWorkstations(ws);
    setInternalAllocations(allocs);

    try {
      const raw = localStorage.getItem('armey_client_submitted_orders');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setInternalOrders(parsed);
        }
      }
    } catch {}

    setLastRefreshedAt(new Date());
  }, []);

  // Sinkronisasi penuh dengan Server Database & fallback baca storage lokal
  const syncFromServer = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await syncOfficialEmployeesFromServer();
      await syncProductionFloorFromServer();

      if (isStandalonePage && typeof fetch !== 'undefined') {
        try {
          const ordersRes = await fetch(`/api/orders?t=${Date.now()}`, {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' },
          });
          if (ordersRes.ok) {
            const json = await ordersRes.json();
            if (json?.success && Array.isArray(json.data)) {
              setInternalOrders(json.data);
              try {
                localStorage.setItem('armey_client_submitted_orders', JSON.stringify(json.data));
              } catch {}
            }
          }
        } catch {}
      }

      readLocalData();
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  }, [isStandalonePage, readLocalData]);

  // Handler tombol refresh manual tetap memanggil sinkronisasi server
  const reloadData = useCallback(() => {
    void syncFromServer();
  }, [syncFromServer]);

  // Hook SSE Real-time khusus saat /tv-produksi dibuka sebagai halaman mandiri di TV Workshop
  useRealtimeSync({
    enabled: Boolean(isStandalonePage),
    onSyncTrigger: () => {
      void syncFromServer();
    },
  });

  // Update data saat ada event perubahan lokal atau polling berkala lintas komputer
  useEffect(() => {
    const handleStorageChange = () => readLocalData();
    const handleFocusOrVisibility = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        void syncFromServer();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('armey_production_workstations_updated', handleStorageChange);
    window.addEventListener('armey_production_jobs_updated', handleStorageChange);
    window.addEventListener('armey_order_updated', handleStorageChange);
    window.addEventListener('armey-employees-updated', handleStorageChange);
    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);

    void syncFromServer();
    const pollInterval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void syncFromServer();
      }
    }, 6000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('armey_production_workstations_updated', handleStorageChange);
      window.removeEventListener('armey_production_jobs_updated', handleStorageChange);
      window.removeEventListener('armey_order_updated', handleStorageChange);
      window.removeEventListener('armey-employees-updated', handleStorageChange);
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      clearInterval(pollInterval);
    };
  }, [readLocalData, syncFromServer]);

  // Sync prop updates jika diberikan dari luar
  useEffect(() => {
    if (propWorkstations) setInternalWorkstations(propWorkstations);
  }, [propWorkstations]);
  useEffect(() => {
    if (propAllocations) setInternalAllocations(propAllocations);
  }, [propAllocations]);
  useEffect(() => {
    if (propOrders && propOrders.length > 0) setInternalOrders(propOrders);
  }, [propOrders]);

  // Pantau status Fullscreen Browser
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Toggle Fullscreen Layar TV
  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      const elem = containerRef.current || document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  // Keyboard shortcut: F atau F11 untuk fullscreen, Escape untuk keluar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          const target = e.target as HTMLElement;
          if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
          e.preventDefault();
          handleToggleFullscreen();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        handleCycleClockColor();
      } else if (e.key === 't' || e.key === 'T') {
        handleToggleTheme();
      } else if (e.key === 'Escape' && !document.fullscreenElement && onClose) {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setCurrentSlidePage(prev => (prev + 1) % totalPages);
        setRotateSecondsRemaining(ROTATE_INTERVAL_SEC);
      } else if (e.key === 'ArrowLeft') {
        setCurrentSlidePage(prev => (prev - 1 + totalPages) % totalPages);
        setRotateSecondsRemaining(ROTATE_INTERVAL_SEC);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsAutoRotate(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleToggleFullscreen, handleCycleClockColor, handleToggleTheme, onClose]);

  // Helper Pencari Mockup Asli
  const resolveMockupUrl = useCallback((job: ProductionJobAllocation | null | undefined): string => {
    if (!job) return '';
    if (job.mockupUrl && typeof job.mockupUrl === 'string' && job.mockupUrl.trim()) {
      return job.mockupUrl.trim();
    }
    const matched = internalOrders.find(o => o.spkNumber === job.spkNumber || (job.orderId && o.id === job.orderId));
    return matched?.mockupUrl || matched?.customerMockupUrl || matched?.designPreview || '';
  }, [internalOrders]);

  // Helper Pengurai Rincian Ukuran
  const parseJobSizes = useCallback((job: ProductionJobAllocation, matchedOrder?: any): { size: string; qty: number | string }[] => {
    if (job.sizeBreakdown && job.sizeBreakdown.trim()) {
      const parts = job.sizeBreakdown.split(/[,|\n;]/).map(p => p.trim()).filter(Boolean);
      const parsed: { size: string; qty: number | string }[] = [];
      for (const part of parts) {
        const match = part.match(/([a-zA-Z0-9\/\+]+)\s*[:=-]?\s*(\d+)/);
        if (match) {
          parsed.push({ size: match[1].toUpperCase(), qty: parseInt(match[2], 10) });
        } else {
          parsed.push({ size: part, qty: '' });
        }
      }
      if (parsed.length > 0) return parsed;
    }
    if (matchedOrder) {
      const fromOrder = getOrderSizesList(matchedOrder);
      if (fromOrder.length > 0) return fromOrder;
    }
    return [];
  }, []);

  // Helper Perhitungan Status Target Deadline
  const getDeadlineStatus = useCallback((targetDeadline?: string) => {
    if (!targetDeadline) {
      return {
        label: 'TIDAK ADA TARGET',
        badgeClass: tvTheme === 'DARK' ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300',
        pillClass: tvTheme === 'DARK' ? 'bg-slate-700 text-slate-200' : 'bg-slate-600 text-white',
        isOverdue: false,
        isToday: false,
        isUrgent: false,
        daysText: 'Standar'
      };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetDeadline);
    target.setHours(0, 0, 0, 0);

    if (isNaN(target.getTime())) {
      return {
        label: targetDeadline,
        badgeClass: tvTheme === 'DARK' ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300',
        pillClass: tvTheme === 'DARK' ? 'bg-slate-700 text-slate-200' : 'bg-slate-600 text-white',
        isOverdue: false,
        isToday: false,
        isUrgent: false,
        daysText: ''
      };
    }

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      const overdue = Math.abs(diffDays);
      return {
        label: `TERLAMBAT ${overdue} HARI!`,
        sublabel: 'Segera Tuntaskan Hari Ini',
        badgeClass: tvTheme === 'DARK'
          ? 'bg-rose-950/90 text-rose-200 border-rose-500 shadow-lg shadow-rose-950/60'
          : 'bg-rose-50 text-rose-900 border-rose-300 shadow-sm',
        pillClass: 'bg-rose-600 text-white animate-pulse',
        isOverdue: true,
        isToday: false,
        isUrgent: true,
        diffDays,
        daysText: `Lewat ${overdue} Hari`
      };
    } else if (diffDays === 0) {
      return {
        label: 'TARGET HARI INI!',
        sublabel: 'Batas Terakhir Pengerjaan',
        badgeClass: tvTheme === 'DARK'
          ? 'bg-amber-950/90 text-amber-200 border-amber-500 shadow-lg shadow-amber-950/60'
          : 'bg-amber-50 text-amber-900 border-amber-400 shadow-sm',
        pillClass: 'bg-amber-600 text-white animate-pulse',
        isOverdue: false,
        isToday: true,
        isUrgent: true,
        diffDays,
        daysText: 'Hari Ini'
      };
    } else if (diffDays === 1) {
      return {
        label: 'BESOK SELESAI (H-1)',
        sublabel: 'Prioritas Produksi',
        badgeClass: tvTheme === 'DARK'
          ? 'bg-yellow-950/80 text-yellow-200 border-yellow-500/80 shadow-md'
          : 'bg-yellow-50 text-yellow-900 border-yellow-300 shadow-sm',
        pillClass: 'bg-amber-500 text-white',
        isOverdue: false,
        isToday: false,
        isUrgent: false,
        diffDays,
        daysText: 'Besok'
      };
    } else {
      return {
        label: `TARGET: ${diffDays} HARI LAGI`,
        sublabel: 'Progres On Track',
        badgeClass: tvTheme === 'DARK'
          ? 'bg-emerald-950/80 text-emerald-200 border-emerald-500/70 shadow-md'
          : 'bg-emerald-50 text-emerald-900 border-emerald-300 shadow-sm',
        pillClass: 'bg-emerald-600 text-white',
        isOverdue: false,
        isToday: false,
        isUrgent: false,
        diffDays,
        daysText: `${diffDays} Hari`
      };
    }
  }, [tvTheme]);

  // Metrik KPI Lantai Workshop untuk Header TV
  const workshopMetrics = useMemo(() => {
    const totalWorkstations = internalWorkstations.length;
    let activeWorkstations = 0;
    let totalWipPcs = 0;
    let totalDonePcs = 0;
    const uniqueSpkSet = new Set<string>();

    internalWorkstations.forEach(ws => {
      const load = calculateWorkstationLoad(ws, internalAllocations);
      if (load.activeAllocation) {
        activeWorkstations++;
        totalWipPcs += load.activeAllocation.qtyPcs || 0;
        uniqueSpkSet.add(load.activeAllocation.spkNumber);
      }
      load.queuedAllocations.forEach(q => {
        totalWipPcs += q.qtyPcs || 0;
        uniqueSpkSet.add(q.spkNumber);
      });
      load.completedAllocations.forEach(c => {
        totalDonePcs += c.qtyPcs || 0;
      });
    });

    return {
      totalWorkstations,
      activeWorkstations,
      totalWipPcs,
      totalDonePcs,
      totalSpkCount: uniqueSpkSet.size
    };
  }, [internalWorkstations, internalAllocations]);

  // =========================================================================
  // SISTEM ADAPTIF MEJA PRODUKSI JIKA MEJA BERTAMBAH (> 3 MEJA)
  // =========================================================================
  const pageSize = 3;
  const totalPages = Math.ceil(internalWorkstations.length / pageSize) || 1;

  // Countdown timer pergantian slide otomatis (12 detik per halaman)
  useEffect(() => {
    if (!isAutoRotate || totalPages <= 1 || tvLayoutMode !== 'CAROUSEL') return;
    
    const secondTimer = setInterval(() => {
      setRotateSecondsRemaining(prev => {
        if (prev <= 1) {
          setCurrentSlidePage(p => (p + 1) % totalPages);
          return ROTATE_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(secondTimer);
  }, [isAutoRotate, totalPages, tvLayoutMode]);

  // Daftar meja yang ditampilkan saat ini
  const displayedWorkstations = useMemo(() => {
    if (tvLayoutMode === 'COMPACT_GRID' || totalPages <= 1) {
      return internalWorkstations;
    }
    const start = currentSlidePage * pageSize;
    return internalWorkstations.slice(start, start + pageSize);
  }, [internalWorkstations, tvLayoutMode, currentSlidePage, pageSize, totalPages]);

  // Format Jam WIB & Tanggal Bahasa Indonesia
  const timeFormatted = useMemo(() => {
    return currentTime.toLocaleTimeString('id-ID', { hour12: false }) + ' WIB';
  }, [currentTime]);

  const dateFormatted = useMemo(() => {
    return currentTime.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [currentTime]);

  // Styling Warna Jam Digital Real-time
  const clockStyles = useMemo(() => {
    switch (clockColor) {
      case 'RED':
        return {
          text: tvTheme === 'DARK' ? 'text-rose-500' : 'text-rose-600',
          glow: tvTheme === 'DARK' ? 'drop-shadow-[0_0_14px_rgba(244,63,94,0.6)]' : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.1)]',
          label: 'Merah LED',
          dotBg: 'bg-rose-500'
        };
      case 'CYAN':
        return {
          text: tvTheme === 'DARK' ? 'text-cyan-400' : 'text-cyan-700',
          glow: tvTheme === 'DARK' ? 'drop-shadow-[0_0_14px_rgba(34,211,238,0.5)]' : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.1)]',
          label: 'Cyan Neon',
          dotBg: 'bg-cyan-400'
        };
      case 'AMBER':
        return {
          text: tvTheme === 'DARK' ? 'text-amber-400' : 'text-amber-600',
          glow: tvTheme === 'DARK' ? 'drop-shadow-[0_0_14px_rgba(251,191,36,0.5)]' : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.1)]',
          label: 'Kuning Amber',
          dotBg: 'bg-amber-400'
        };
      case 'EMERALD':
      default:
        return {
          text: tvTheme === 'DARK' ? 'text-emerald-400' : 'text-emerald-600',
          glow: tvTheme === 'DARK' ? 'drop-shadow-[0_0_14px_rgba(52,211,153,0.5)]' : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.1)]',
          label: 'Hijau Emerald',
          dotBg: 'bg-emerald-400'
        };
    }
  }, [clockColor, tvTheme]);

  const isCompact = tvLayoutMode === 'COMPACT_GRID' && internalWorkstations.length > 3;

  return (
    <div 
      ref={containerRef}
      className={`relative min-h-screen ${
        isFullscreen ? 'overflow-y-auto' : ''
      } w-full flex flex-col justify-between overflow-x-hidden font-sans select-none transition-colors duration-300 ${
        tvTheme === 'DARK'
          ? 'bg-slate-950 text-slate-100'
          : 'bg-slate-100 text-slate-900'
      } ${
        isFullscreen ? 'p-2 sm:p-2.5 xl:p-3' : 'p-2 sm:p-2.5 xl:p-3.5'
      }`}
      style={{
        backgroundImage: tvTheme === 'DARK'
          ? 'radial-gradient(ellipse at 50% 0%, #1e1b4b 0%, #090d16 65%, #020617 100%)'
          : 'radial-gradient(ellipse at 50% 0%, #e0e7ff 0%, #f1f5f9 65%, #ffffff 100%)'
      }}
    >
      {/* ========================================================================= */}
      {/* 1. HEADER UTAMA LAYAR TV WORKSHOP (HIGH CONTRAST & BIG CLOCK)            */}
      {/* ========================================================================= */}
      <header className={`shrink-0 rounded-2xl xl:rounded-3xl border shadow-xl p-2.5 sm:p-3 xl:px-4 xl:py-3 mb-2 xl:mb-2.5 backdrop-blur-xl transition-colors duration-300 ${
        tvTheme === 'DARK'
          ? 'bg-slate-900/90 border-slate-800/90'
          : 'bg-white/95 border-slate-200 shadow-slate-200/80'
      }`}>
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2.5 xl:gap-3">
          
          {/* Sisi Kiri: Branding AL HIJAZ & Live Indicator */}
          <div className="flex items-center gap-2.5 xl:gap-3 min-w-0">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 xl:h-12 xl:w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white shadow-xl shadow-indigo-950/70 shrink-0">
              <Tv className="h-5 w-5 xl:h-6 xl:w-6 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className={`text-base sm:text-lg 2xl:text-xl font-black tracking-wider uppercase whitespace-nowrap ${
                  tvTheme === 'DARK' ? 'text-white' : 'text-slate-900'
                }`}>
                  AL HIJAZ GARMENT <span className="text-indigo-500 font-extrabold text-sm sm:text-base 2xl:text-lg font-mono">GARMENT OS</span>
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[11px] font-black text-emerald-500 shadow-sm whitespace-nowrap">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  LIVE ANDON BOARD
                </span>
              </div>
              <p className={`text-[11px] xl:text-xs font-medium mt-0.5 truncate ${
                tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
              }`}>
                Monitor Progres Meja Produksi, Alokasi SPK Penjahit & Target Deadline Harian
              </p>
            </div>
          </div>

          {/* Sisi Tengah: KPI Ringkas Khusus TV */}
          <div className="order-3 xl:order-2 w-full xl:w-auto grid grid-cols-2 sm:grid-cols-4 gap-1.5 xl:gap-2 shrink-0">
            <div className={`rounded-2xl border px-2.5 xl:px-3 py-1.5 text-center shadow-sm transition-colors ${
              tvTheme === 'DARK' ? 'bg-slate-800/80 border-slate-700/70 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
              }`}>Meja Aktif</span>
              <span className={`text-sm sm:text-base xl:text-lg font-black font-mono whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-indigo-400' : 'text-indigo-600'
              }`}>
                {workshopMetrics.activeWorkstations} <span className="text-xs text-slate-400 font-normal">/ {workshopMetrics.totalWorkstations}</span>
              </span>
            </div>

            <div className={`rounded-2xl border px-2.5 xl:px-3 py-1.5 text-center shadow-sm transition-colors ${
              tvTheme === 'DARK' ? 'bg-slate-800/80 border-slate-700/70 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
              }`}>SPK Berjalan</span>
              <span className={`text-sm sm:text-base xl:text-lg font-black font-mono whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-cyan-400' : 'text-cyan-600'
              }`}>
                {workshopMetrics.totalSpkCount} <span className="text-xs text-slate-400 font-normal">SPK</span>
              </span>
            </div>

            <div className={`rounded-2xl border px-2.5 xl:px-3 py-1.5 text-center shadow-sm transition-colors ${
              tvTheme === 'DARK' ? 'bg-slate-800/80 border-slate-700/70 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-amber-400' : 'text-amber-600'
              }`}>Total WIP</span>
              <span className={`text-sm sm:text-base xl:text-lg font-black font-mono whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-amber-400' : 'text-amber-600'
              }`}>
                {workshopMetrics.totalWipPcs} <span className="text-xs text-slate-400 font-normal">Pcs</span>
              </span>
            </div>

            <div className={`rounded-2xl border px-2.5 xl:px-3 py-1.5 text-center shadow-sm transition-colors ${
              tvTheme === 'DARK' ? 'bg-slate-800/80 border-slate-700/70 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-emerald-400' : 'text-emerald-600'
              }`}>Beres Sabtu Ini</span>
              <span className={`text-sm sm:text-base xl:text-lg font-black font-mono whitespace-nowrap ${
                tvTheme === 'DARK' ? 'text-emerald-400' : 'text-emerald-600'
              }`}>
                {workshopMetrics.totalDonePcs} <span className="text-xs text-slate-400 font-normal">Pcs</span>
              </span>
            </div>
          </div>

          {/* Sisi Kanan: Jam Digital & Pengaturan Multi-Meja & Tombol Warna/Tema */}
          <div className="order-2 xl:order-3 w-full md:w-auto flex items-center justify-between md:justify-end gap-2.5 xl:gap-3 shrink-0 ml-auto xl:ml-0">
            {/* Jam Digital Realtime (Klik untuk ganti warna jam!) */}
            <div 
              onClick={handleCycleClockColor}
              className="text-left md:text-right cursor-pointer group select-none transition-transform hover:scale-105 shrink-0"
              title={`Klik jam ini untuk ganti warna! (Saat ini: ${clockStyles.label})`}
            >
              <div className={`text-lg sm:text-xl xl:text-2xl 2xl:text-3xl font-black font-mono tracking-wider transition-all duration-300 leading-none whitespace-nowrap ${clockStyles.text} ${clockStyles.glow}`}>
                {timeFormatted}
              </div>
              <div className="flex items-center justify-start md:justify-end gap-2 mt-1 flex-wrap">
                <span className={`text-[11px] xl:text-xs font-semibold whitespace-nowrap ${
                  tvTheme === 'DARK' ? 'text-slate-300' : 'text-slate-600'
                }`}>
                  {dateFormatted}
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border whitespace-nowrap ${
                  tvTheme === 'DARK'
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}>
                  {clockStyles.label}
                </span>
              </div>
            </div>

            {/* Tombol Kontrol Layar TV */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* TOMBOL PENGGANTI WARNA JAM */}
              <button
                type="button"
                onClick={handleCycleClockColor}
                className={`flex items-center gap-1.5 h-9 xl:h-10 px-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer shadow-sm ${
                  tvTheme === 'DARK'
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                }`}
                title={`Ganti Warna Jam (Klik untuk pilih: Hijau, Merah, Cyan, Amber)`}
              >
                <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${clockStyles.dotBg}`} />
                <span className="hidden 2xl:inline font-mono whitespace-nowrap">Warna Jam</span>
              </button>

              {/* TOMBOL PENGGANTI TEMA (GELAP / TERANG) */}
              <button
                type="button"
                onClick={handleToggleTheme}
                className={`flex items-center justify-center h-9 w-9 xl:h-10 xl:w-10 rounded-2xl border transition-all cursor-pointer shadow-sm shrink-0 ${
                  tvTheme === 'DARK'
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300 hover:text-white'
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700 hover:text-slate-900'
                }`}
                title={tvTheme === 'DARK' ? 'Coba Tema Terang (Putih)' : 'Kembali ke Tema Gelap (Hitam - Rekomendasi Pabrik)'}
              >
                {tvTheme === 'DARK' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* PENGATURAN JIKA MEJA > 3 */}
              {internalWorkstations.length > 3 && (
                <div className={`flex items-center gap-1 p-1 rounded-2xl border ${
                  tvTheme === 'DARK' ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
                }`}>
                  <button
                    type="button"
                    onClick={() => setTvLayoutMode(prev => prev === 'CAROUSEL' ? 'COMPACT_GRID' : 'CAROUSEL')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition-colors ${
                      tvTheme === 'DARK'
                        ? 'bg-slate-900 hover:bg-slate-700 text-slate-200'
                        : 'bg-white hover:bg-slate-50 text-slate-700 shadow-sm'
                    }`}
                    title={tvLayoutMode === 'CAROUSEL' ? 'Ganti ke Mode Grid (Semua Meja 1 Layar)' : 'Ganti ke Mode Slide (3 Meja per Halaman)'}
                  >
                    <LayoutGrid className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="hidden sm:inline whitespace-nowrap">
                      {tvLayoutMode === 'CAROUSEL' ? 'Mode Slide' : 'Mode Semua Meja'}
                    </span>
                  </button>

                  {tvLayoutMode === 'CAROUSEL' && totalPages > 1 && (
                    <div className={`flex items-center gap-1 pl-1 border-l ${
                      tvTheme === 'DARK' ? 'border-slate-700' : 'border-slate-300'
                    }`}>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentSlidePage(prev => (prev - 1 + totalPages) % totalPages);
                          setRotateSecondsRemaining(ROTATE_INTERVAL_SEC);
                        }}
                        className={`p-1.5 rounded-lg transition-colors ${
                          tvTheme === 'DARK' ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-200 text-slate-700'
                        }`}
                        title="Halaman Sebelumnya"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsAutoRotate(prev => !prev)}
                        className={`p-1.5 rounded-lg text-xs font-bold ${isAutoRotate ? 'text-emerald-500' : 'text-slate-400'}`}
                        title={isAutoRotate ? 'Jeda Rotasi Slide' : 'Lanjutkan Rotasi Slide'}
                      >
                        {isAutoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentSlidePage(prev => (prev + 1) % totalPages);
                          setRotateSecondsRemaining(ROTATE_INTERVAL_SEC);
                        }}
                        className={`p-1.5 rounded-lg transition-colors ${
                          tvTheme === 'DARK' ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-200 text-slate-700'
                        }`}
                        title="Halaman Berikutnya"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>

                      <span className={`text-[11px] font-mono font-bold px-1.5 ${
                        tvTheme === 'DARK' ? 'text-indigo-400' : 'text-indigo-600'
                      }`}>
                        {currentSlidePage + 1}/{totalPages}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={reloadData}
                className={`flex items-center justify-center h-9 w-9 xl:h-10 xl:w-10 rounded-2xl border transition-all cursor-pointer shadow-sm shrink-0 ${
                  tvTheme === 'DARK'
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700 hover:text-slate-900'
                }`}
                title="Segarkan Data Realtime"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
              </button>

              <a
                href="/tv-jadwal-jahit"
                className={`flex items-center gap-1.5 h-9 xl:h-10 px-3 xl:px-3.5 rounded-2xl border font-bold text-xs shadow-sm transition-all shrink-0 whitespace-nowrap ${
                  tvTheme === 'DARK'
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-cyan-300'
                    : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
                }`}
                title="Buka Jadwal Kalender Meja Jahit"
              >
                <Calendar className="h-4 w-4 shrink-0 text-cyan-400" />
                <span className="hidden sm:inline">Jadwal Meja Jahit</span>
              </a>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex items-center gap-1.5 h-9 xl:h-10 px-3 xl:px-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/30 text-white font-bold text-xs shadow-lg shadow-indigo-950/40 transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
                title="Layar Penuh TV (Shortcut: Tekan F)"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">Keluar</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">Layar Penuh (F)</span>
                  </>
                )}
              </button>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className={`flex items-center justify-center h-9 w-9 xl:h-10 xl:w-10 rounded-2xl border transition-all cursor-pointer shadow-sm shrink-0 ${
                    tvTheme === 'DARK'
                      ? 'bg-rose-950/60 hover:bg-rose-900/80 border-rose-700/60 text-rose-300 hover:text-white'
                      : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-600 hover:text-rose-700'
                  }`}
                  title="Tutup Mode Layar TV (Esc)"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* PROGRESS BAR ROTASI HALAMAN (HANYA AKTIF SAAT MEJA > 3 DALAM MODE CAROUSEL) */}
        {tvLayoutMode === 'CAROUSEL' && totalPages > 1 && isAutoRotate && (
          <div className={`w-full h-1 rounded-full mt-2.5 overflow-hidden ${
            tvTheme === 'DARK' ? 'bg-slate-800/80' : 'bg-slate-200'
          }`}>
            <div 
              className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full transition-all duration-1000 ease-linear"
              style={{
                width: `${((ROTATE_INTERVAL_SEC - rotateSecondsRemaining) / ROTATE_INTERVAL_SEC) * 100}%`
              }}
            />
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. GRID KARTU MEJA PRODUKSI & SPK AKTIF (BODY UTAMA MONITOR TV)          */}
      {/* ========================================================================= */}
      <main className="flex-1 min-h-0 flex flex-col justify-between mb-2 xl:mb-2.5">
        {displayedWorkstations.length === 0 ? (
          <div className={`flex-1 flex flex-col items-center justify-center rounded-3xl border p-12 text-center ${
            tvTheme === 'DARK' ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <Tv className="h-16 w-16 text-slate-400 mb-4 animate-bounce" />
            <h2 className={`text-2xl font-black ${tvTheme === 'DARK' ? 'text-white' : 'text-slate-900'}`}>
              Belum Ada Meja Produksi Terdaftar
            </h2>
            <p className="text-slate-400 text-sm mt-1 max-w-md">
              Silakan tambahkan meja kerja di menu Ruang Produksi atau tugaskan SPK baru untuk menampilkan progres live di layar TV.
            </p>
          </div>
        ) : (
          <div className={`grid grid-cols-1 ${
            isCompact
              ? displayedWorkstations.length === 4 
                ? 'md:grid-cols-2 gap-3' 
                : displayedWorkstations.length <= 6
                  ? 'md:grid-cols-2 lg:grid-cols-3 gap-2.5 xl:gap-3'
                  : 'md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5'
              : displayedWorkstations.length === 1 
                ? 'max-w-4xl mx-auto w-full' 
                : displayedWorkstations.length === 2 
                  ? 'md:grid-cols-2 gap-3 xl:gap-4' 
                  : 'md:grid-cols-2 lg:grid-cols-3 gap-3 xl:gap-4'
          } items-stretch content-stretch flex-1 w-full`}>
            {displayedWorkstations.map((ws) => {
              const load = calculateWorkstationLoad(ws, internalAllocations);
              const active = load.activeAllocation;
              const queued = load.queuedAllocations;
              const activeMockup = resolveMockupUrl(active);
              const matchedOrder = active 
                ? internalOrders.find(o => o.spkNumber === active.spkNumber || (active.orderId && o.id === active.orderId)) 
                : null;
              const parsedSizes = active ? parseJobSizes(active, matchedOrder) : [];
              const deadlineStatus = active ? getDeadlineStatus(active.targetDeadline) : null;

              return (
                <div
                  key={ws.id}
                  className={`min-w-0 rounded-2xl xl:rounded-3xl border-2 flex flex-col justify-between overflow-hidden transition-all duration-300 ${
                    active 
                      ? tvTheme === 'DARK'
                        ? 'bg-slate-900/95 border-indigo-500/60 shadow-2xl shadow-indigo-950/60' 
                        : 'bg-white border-indigo-500 shadow-xl shadow-indigo-100'
                      : tvTheme === 'DARK'
                        ? 'bg-slate-900/60 border-slate-800/80 shadow-lg'
                        : 'bg-white/80 border-slate-200 shadow-sm'
                  }`}
                >
                  {/* HEADER KARTU MEJA */}
                  <div className={`shrink-0 p-2.5 xl:p-3 lg:min-h-[72px] xl:min-h-[76px] border-b flex items-center justify-between gap-2 ${
                    isCompact ? 'p-2.5 lg:min-h-[64px]' : ''
                  } ${
                    tvTheme === 'DARK'
                      ? 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-slate-800/90'
                      : 'bg-gradient-to-r from-slate-50 via-indigo-50/40 to-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 xl:h-11 xl:w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-sm xl:text-base shrink-0 shadow-lg border border-indigo-400/30">
                        {getOperatorInitials(ws.operatorName, ws.name)}
                      </div>
                      <div className="min-w-0">
                        {/* Judul Meja Lengkap dengan wrapping terkontrol */}
                        <h2 className={`font-black text-sm xl:text-base 2xl:text-lg leading-tight break-words line-clamp-2 ${
                          tvTheme === 'DARK' ? 'text-white' : 'text-slate-900'
                        }`}>
                          {ws.name}
                        </h2>
                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className="text-[11px] xl:text-xs font-bold text-indigo-500 truncate">
                            PJ: {ws.operatorName}
                          </span>
                          <span className={`text-[11px] hidden 2xl:inline truncate ${
                            tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            &bull; {ws.specialty}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 xl:flex-row xl:items-center xl:gap-1.5 shrink-0">
                      <MejaOrnamentBadge
                        stage={active?.stage || (ws.stageCategory !== 'ALL' ? ws.stageCategory : undefined)}
                        nameOrStage={active ? undefined : ws.name}
                        isHeaderActive={Boolean(active)}
                        variant="column-header"
                      />
                      {active ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-black text-emerald-500 shadow-sm whitespace-nowrap">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          AKTIF DI MESIN
                        </span>
                      ) : (
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                          tvTheme === 'DARK'
                            ? 'bg-slate-800 border-slate-700 text-slate-400'
                            : 'bg-slate-100 border-slate-200 text-slate-500'
                        }`}>
                          STANDBY KOSONG
                        </span>
                      )}
                    </div>
                  </div>

                  {/* KONTEN UTAMA: DETAIL SPK AKTIF */}
                  <div className={`p-2.5 sm:p-3 xl:p-3.5 flex-1 flex flex-col justify-between gap-2 xl:gap-2.5 ${isCompact ? 'p-2 xl:p-2.5 gap-2' : ''}`}>
                    {active ? (
                      <div className="flex-1 flex flex-col justify-between gap-2 xl:gap-2.5">
                        {/* 1. MOCKUP PREVIEW & IDENTITAS SPK */}
                        <div className={`flex items-stretch gap-2.5 xl:gap-3.5 shrink-0 ${
                          isCompact ? '' : 'lg:min-h-[124px] xl:min-h-[152px] 2xl:min-h-[180px]'
                        }`}>
                          {/* Visual Mockup Preview Besar (Frame Bersih Beresolusi Tinggi) */}
                          <div 
                            className={`relative rounded-2xl border-2 p-1.5 shadow-md shrink-0 self-start overflow-hidden group cursor-pointer transition-all duration-300 hover:border-indigo-400 ${
                              tvTheme === 'DARK' 
                                ? 'bg-slate-950/80 border-slate-700/80 shadow-indigo-950/40' 
                                : 'bg-slate-50 border-slate-200 shadow-slate-200/60'
                            } ${
                              isCompact 
                                ? 'w-24 h-24 xl:w-28 xl:h-28' 
                                : 'w-28 h-28 sm:w-32 sm:h-32 md:w-32 md:h-32 lg:w-28 lg:h-28 xl:w-36 xl:h-36 2xl:w-44 2xl:h-44'
                            }`}
                            style={{
                              aspectRatio: '1 / 1'
                            }}
                            onClick={() => {
                              if (activeMockup) {
                                setSelectedZoomMockup({ url: activeMockup, title: `${active.spkNumber} - ${active.itemModel}` });
                              }
                            }}
                            title="Klik untuk Perbesar Mockup Layar Penuh (Zoom HD)"
                          >
                            {activeMockup ? (
                              <AutoWhiteMockupImage
                                src={activeMockup}
                                alt={active.itemModel}
                                className="h-full w-full object-contain transition-transform group-hover:scale-105"
                              />
                            ) : (
                              <div className={`flex h-full w-full flex-col items-center justify-center rounded-xl ${
                                tvTheme === 'DARK' ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'
                              }`}>
                                <Shirt className="h-9 w-9 mb-1" />
                                <span className="text-[10px] font-bold">Tanpa Mockup</span>
                              </div>
                            )}

                            {/* Badge Indikator Gambar */}
                            <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-900/85 text-white px-1.5 py-0.5 text-[9px] font-bold font-mono tracking-wider backdrop-blur-sm flex items-center gap-1 shadow-sm pointer-events-none">
                              <ImageIcon className="h-3 w-3 text-indigo-400" />
                              <span>MOCKUP HD</span>
                            </span>

                            <div className="absolute bottom-1.5 right-1.5 rounded-md bg-indigo-600/90 text-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                              Klik Zoom
                            </div>
                          </div>

                          {/* Data Nomor SPK, Model & Pemesan */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                <span className={`text-[10px] xl:text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg border ${
                                  tvTheme === 'DARK'
                                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30'
                                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                }`}>
                                  {active.stageLabel}
                                </span>
                              </div>

                              <div className={`text-sm sm:text-base xl:text-lg 2xl:text-xl font-black font-mono tracking-tight leading-tight truncate ${
                                tvTheme === 'DARK' ? 'text-cyan-300' : 'text-indigo-950'
                              }`}>
                                {active.spkNumber}
                              </div>

                              <h3 className={`text-sm sm:text-base xl:text-lg font-extrabold leading-snug mt-0.5 truncate ${
                                tvTheme === 'DARK' ? 'text-white' : 'text-slate-900'
                              }`}>
                                {active.customerName}
                              </h3>

                              <p className={`text-xs xl:text-sm font-semibold leading-snug truncate ${
                                tvTheme === 'DARK' ? 'text-slate-300' : 'text-slate-600'
                              }`}>
                                {active.itemModel}
                              </p>
                            </div>

                            {/* Catatan Khusus SPK jika ada */}
                            {active.notes && (
                              <div className={`rounded-xl border px-2 py-1 text-[11px] leading-snug font-medium flex items-start gap-1.5 mt-1.5 ${
                                tvTheme === 'DARK'
                                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                                  : 'bg-amber-50 border-amber-300 text-amber-900'
                              }`}>
                                <ArrowRightLeft className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                                <div className="line-clamp-2 min-w-0">
                                  <span className={`font-bold ${
                                    tvTheme === 'DARK' ? 'text-amber-300' : 'text-amber-700'
                                  }`}>Catatan: </span>
                                  {active.notes}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 2. DUAL KPI COMMAND PANEL: TARGET DEADLINE & TOTAL KUANTITI */}
                        <div className="grid grid-cols-2 gap-2 xl:gap-2.5 shrink-0 items-stretch">
                          {/* KPI 1: BATAS TARGET SELESAI */}
                          <div className={`rounded-2xl p-2.5 xl:p-3 border-2 flex flex-col justify-between shadow-sm ${
                            deadlineStatus 
                              ? deadlineStatus.badgeClass 
                              : tvTheme === 'DARK' 
                                ? 'bg-slate-800/80 border-slate-700/80 text-white' 
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}>
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 opacity-90 truncate">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                Target Deadline
                              </span>
                              {deadlineStatus && (
                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase shrink-0 ${deadlineStatus.pillClass}`}>
                                  {deadlineStatus.isUrgent ? 'URGENT' : 'ON TRACK'}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs xl:text-sm font-black leading-tight truncate">
                                {active.targetDeadline ? formatIndoDayDate(active.targetDeadline) : 'Standar Workshop'}
                              </div>
                              {deadlineStatus && (
                                <div className="mt-0.5 text-[10px] xl:text-[11px] font-black uppercase tracking-wide truncate">
                                  {deadlineStatus.label}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* KPI 2: TARGET KUANTITI */}
                          <div className={`rounded-2xl p-2.5 xl:p-3 border-2 flex flex-col justify-between shadow-sm ${
                            tvTheme === 'DARK'
                              ? 'bg-slate-800/80 border-slate-700/80 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}>
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 truncate ${
                                tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
                              }`}>
                                <Layers className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                                Total Kuantiti
                              </span>
                              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md border shrink-0 ${
                                tvTheme === 'DARK'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}>
                                ALOKASI
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between gap-1 flex-wrap">
                              <div className={`text-2xl xl:text-3xl 2xl:text-4xl font-black font-mono leading-none ${
                                tvTheme === 'DARK' ? 'text-amber-400' : 'text-amber-600'
                              }`}>
                                {active.qtyPcs}
                              </div>
                              <span className={`text-[10px] xl:text-xs font-bold uppercase tracking-wider whitespace-nowrap ${
                                tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
                              }`}>
                                Pcs Dikerjakan
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 3. RINCIAN UKURAN / SIZE BREAKDOWN MATRIX (FLEX-1 MENGISI RUANG SECARA PROPORSIONAL) */}
                        <div className={`rounded-2xl border-2 p-2.5 xl:p-3 flex-1 min-h-0 flex flex-col justify-between ${
                          tvTheme === 'DARK'
                            ? 'bg-slate-800/50 border-slate-700/70'
                            : 'bg-slate-50/80 border-slate-200 shadow-sm'
                        }`}>
                          <div>
                            <div className={`flex items-center justify-between gap-2 border-b pb-1.5 mb-2 ${
                              tvTheme === 'DARK' ? 'border-slate-700/70' : 'border-slate-200'
                            }`}>
                              <span className={`text-[11px] xl:text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 truncate ${
                                tvTheme === 'DARK' ? 'text-slate-300' : 'text-slate-700'
                              }`}>
                                <Sliders className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                                Rincian Ukuran (Size Breakdown)
                              </span>
                              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 whitespace-nowrap ${
                                tvTheme === 'DARK'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}>
                                {parsedSizes.length > 0 ? `${parsedSizes.length} Ukuran Terdaftar` : 'Standar'}
                              </span>
                            </div>

                            {/* Matrix Grid Ukuran */}
                            {parsedSizes.length > 0 ? (
                              <div className={`grid gap-1.5 xl:gap-2 ${
                                parsedSizes.length <= 3
                                  ? 'grid-cols-3'
                                  : parsedSizes.length === 4
                                    ? 'grid-cols-2 xl:grid-cols-4'
                                    : 'grid-cols-3 xl:grid-cols-6'
                              }`}>
                                {parsedSizes.map((sz, idx) => (
                                  <div
                                    key={idx}
                                    className={`rounded-xl border p-1.5 xl:p-2 flex flex-col items-center justify-center text-center shadow-sm transition-transform hover:scale-105 ${
                                      tvTheme === 'DARK'
                                        ? 'bg-slate-900 border-slate-700 text-white'
                                        : 'bg-white border-slate-200 text-slate-800'
                                    }`}
                                  >
                                    <span className={`text-[11px] xl:text-xs font-black font-mono ${
                                      tvTheme === 'DARK' ? 'text-indigo-400' : 'text-indigo-600'
                                    }`}>
                                      {sz.size}
                                    </span>
                                    <span className={`text-sm xl:text-base 2xl:text-lg font-black font-mono mt-0.5 ${
                                      tvTheme === 'DARK' ? 'text-amber-400' : 'text-slate-900'
                                    }`}>
                                      {sz.qty || active.qtyPcs}
                                    </span>
                                    <span className="text-[9px] font-semibold text-slate-400 uppercase">
                                      Pcs
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className={`rounded-xl border p-2.5 flex items-center justify-between text-xs font-mono font-bold ${
                                tvTheme === 'DARK' ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                              }`}>
                                <span>{active.sizeBreakdown || `${active.qtyPcs} Pcs (All Size / Standar)`}</span>
                                <span className="text-indigo-500">100% Standar</span>
                              </div>
                            )}
                          </div>

                          {/* Strip Standar Mutu Operasional di Dasar Box Ukuran */}
                          <div className={`mt-2 pt-2 border-t flex items-center justify-between gap-2 text-[10px] xl:text-[11px] flex-wrap ${
                            tvTheme === 'DARK' ? 'border-slate-700/70 text-slate-400' : 'border-slate-200 text-slate-500'
                          }`}>
                            <span className="flex items-center gap-1.5 font-bold whitespace-nowrap">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                              Standar Kualitas AL HIJAZ:
                            </span>
                            <span className="font-semibold italic">
                              Utamakan kerapihan stik & ketepatan pola
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* KONDISI MEJA STANDBY / KOSONG */
                      <div className={`flex-1 flex flex-col items-center justify-center p-6 text-center rounded-2xl border-2 border-dashed ${
                        tvTheme === 'DARK'
                          ? 'bg-slate-800/40 border-slate-700/70'
                          : 'bg-slate-50 border-slate-200'
                      }`}>
                        <div className={`h-14 w-14 rounded-3xl flex items-center justify-center mb-3 shadow-inner ${
                          tvTheme === 'DARK' ? 'bg-slate-800 text-slate-400' : 'bg-indigo-50 text-indigo-500'
                        }`}>
                          <Shirt className="h-7 w-7" />
                        </div>
                        <h4 className={`text-base font-black ${
                          tvTheme === 'DARK' ? 'text-white' : 'text-slate-900'
                        }`}>
                          Meja Standby Kosong
                        </h4>
                        <p className={`text-xs mt-1 max-w-xs ${
                          tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                          Belum ada SPK aktif di mesin ini. Operator siap menerima tugas pengerjaan baru dari Ruang Produksi.
                        </p>
                      </div>
                    )}

                    {/* 4. ANTREAN BERIKUTNYA (UP NEXT) */}
                    <div className={`border-t pt-2 mt-0 shrink-0 ${
                      tvTheme === 'DARK' ? 'border-slate-800' : 'border-slate-200'
                    }`}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className={`font-bold uppercase tracking-wider flex items-center gap-1.5 text-[11px] ${
                          tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-600'
                        }`}>
                          <Layers className="h-3.5 w-3.5 text-indigo-500" />
                          Antrean Berikutnya:
                        </span>
                        <span className={`font-mono font-bold px-2 py-0.5 rounded-md text-[10px] border ${
                          queued.length > 0
                            ? tvTheme === 'DARK'
                              ? 'text-cyan-300 bg-cyan-950/60 border-cyan-800/60'
                              : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                            : tvTheme === 'DARK'
                              ? 'text-slate-400 bg-slate-800/60 border-slate-700/60'
                              : 'text-slate-500 bg-slate-100 border-slate-200'
                        }`}>
                          {queued.length} SPK Menunggu
                        </span>
                      </div>

                      {queued.length > 0 ? (
                        <div className="space-y-1.5">
                          {queued.slice(0, 2).map((q, qIdx) => (
                            <div 
                              key={q.id}
                              className={`rounded-xl border px-3 py-1.5 flex items-center justify-between text-xs transition-colors shadow-sm ${
                                tvTheme === 'DARK'
                                  ? 'bg-slate-800/70 border-slate-700/70 hover:border-slate-600'
                                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="min-w-0 pr-2">
                                <div className={`font-mono font-black truncate text-[11px] ${
                                  tvTheme === 'DARK' ? 'text-cyan-300' : 'text-indigo-950'
                                }`}>
                                  #{qIdx + 1} {q.spkNumber}
                                </div>
                                <div className={`font-medium truncate text-[10px] ${
                                  tvTheme === 'DARK' ? 'text-slate-300' : 'text-slate-600'
                                }`}>
                                  {q.customerName} &bull; {q.itemModel}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className={`font-mono font-black block text-xs ${
                                  tvTheme === 'DARK' ? 'text-amber-400' : 'text-amber-600'
                                }`}>
                                  {q.qtyPcs} Pcs
                                </span>
                                <span className={`text-[9px] font-bold ${
                                  tvTheme === 'DARK' ? 'text-slate-400' : 'text-slate-500'
                                }`}>
                                  {formatIndoDayDate(q.targetDeadline).split(',')[0]}
                                </span>
                              </div>
                            </div>
                          ))}
                          {queued.length > 2 && (
                            <div className="text-center text-[10px] text-slate-400 font-bold py-0.5">
                              + {queued.length - 2} SPK lainnya dalam antrean
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className={`rounded-xl border border-dashed px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] ${
                          tvTheme === 'DARK'
                            ? 'bg-slate-900/40 border-slate-800 text-slate-400'
                            : 'bg-slate-50/60 border-slate-200 text-slate-500'
                        }`}>
                          <span className="flex items-center gap-1.5 min-w-0 truncate">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            <span className="truncate">Meja Standby Siap Antrean Berikutnya</span>
                          </span>
                          <span className="font-mono text-[10px] font-bold text-slate-400 shrink-0">0 Menunggu</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ========================================================================= */}
      {/* 3. FOOTER RUNNING TICKER WORKSHOP (TEKS BERJALAN INFORMASI & MOTIVASI)   */}
      {/* ========================================================================= */}
      <footer className={`shrink-0 rounded-2xl border p-2 xl:p-2.5 shadow-xl backdrop-blur-md overflow-hidden flex items-center gap-3 transition-colors duration-300 ${
        tvTheme === 'DARK'
          ? 'bg-slate-900/90 border-slate-800/80 text-slate-200'
          : 'bg-white/95 border-slate-200 shadow-slate-200/80 text-slate-800'
      }`}>
        <div className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-2.5 py-1 text-[11px] xl:text-xs font-black text-white shrink-0 shadow-md">
          <Bell className="h-3.5 w-3.5 animate-bounce" />
          <span>INFO WORKSHOP</span>
        </div>

        {/* Running Marquee Text */}
        <div className="flex-1 overflow-hidden relative">
          <div className="animate-marquee whitespace-nowrap flex items-center gap-10 text-xs font-bold">
            <span className="flex items-center gap-2 text-indigo-500">
              <Sparkles className="h-4 w-4 text-amber-500" />
              AL HIJAZ GARMENT WORKSHOP &bull; Utamakan Kerapihan Stik, Ketepatan Obras & Kebersihan Baju!
            </span>
            <span className="text-slate-400">&bull;</span>
            <span className="flex items-center gap-2 text-emerald-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Periksa kelengkapan jumlah potongan kain (size breakdown) sebelum mulai menjahit.
            </span>
            <span className="text-slate-400">&bull;</span>
            <span className="flex items-center gap-2 text-amber-500">
              <Flame className="h-4 w-4 text-amber-500" />
              Prioritaskan SPK dengan label TARGET HARI INI dan BESOK SELESAI agar pengiriman tepat waktu.
            </span>
            <span className="text-slate-400">&bull;</span>
            <span className="flex items-center gap-2 text-cyan-500">
              <Scissors className="h-4 w-4 text-cyan-500" />
              Setor hasil jahitan selesai setiap hari Sabtu untuk pencairan Slip Gaji Sabtuan.
            </span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 text-[10px] text-slate-400 shrink-0 font-mono">
          <span>Auto-Sync: 8s</span>
          <span>&bull;</span>
          <span>{lastRefreshedAt.toLocaleTimeString('id-ID')}</span>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* MODAL ZOOM MOCKUP HD (JIKA TUKANG INGIN MELIHAT DETAIL DESAIN BAJU)      */}
      {/* ========================================================================= */}
      {selectedZoomMockup && (
        <div 
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 p-6 backdrop-blur-md"
          onClick={() => setSelectedZoomMockup(null)}
        >
          <div 
            className="relative max-w-4xl w-full rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl flex flex-col items-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="text-lg font-black text-white">{selectedZoomMockup.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedZoomMockup(null)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[75vh] w-full flex items-center justify-center bg-white rounded-2xl p-4 overflow-hidden">
              <AutoWhiteMockupImage
                src={selectedZoomMockup.url}
                alt={selectedZoomMockup.title}
                className="max-h-[70vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* CSS Animasi Marquee Ticker */}
      <style jsx>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          display: inline-flex;
          animation: marquee 35s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};
