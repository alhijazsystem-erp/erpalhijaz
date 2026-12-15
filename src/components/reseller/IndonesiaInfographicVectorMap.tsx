'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MapPin,
  Building2,
  Phone,
  ShieldCheck,
  Award,
  Sparkles,
  ExternalLink,
  Search,
  Filter,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  X,
  Compass,
  ArrowRight
} from 'lucide-react';
import { INDONESIA_PROVINCES_SVG } from '@/lib/indonesiaMapSvgData';
import { ResellerMapPoint, ARMEY_HQ_COORDS } from './ResellerDistributionRadarMap';
import { formatRupiah } from '@/lib/utils';

// Koordinat batas Indonesia untuk proyeksi SVG (viewBox 0 0 1000 400)
const MIN_LNG = 95.0;
const MAX_LNG = 141.2;
const MIN_LAT = -11.1;
const MAX_LAT = 6.2;
const SVG_WIDTH = 1000;
const SVG_HEIGHT = 400;

export function projectLngLatToSvg(lng: number, lat: number): [number, number] {
  // Proyeksi mercator sederhana yang presisi untuk pulau-pulau Indonesia
  const clampedLng = Math.max(MIN_LNG, Math.min(MAX_LNG, lng));
  const clampedLat = Math.max(MIN_LAT, Math.min(MAX_LAT, lat));
  const x = ((clampedLng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * SVG_WIDTH;
  const y = ((MAX_LAT - clampedLat) / (MAX_LAT - MIN_LAT)) * SVG_HEIGHT;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

// Titik Wilayah Ekspansi / Kuota Kemitraan Terbuka (To be Available)
// Melengkapi seluruh kepulauan Indonesia sesuai referensi gambar pengguna
export interface AvailableExpansionCity {
  id: string;
  cityName: string;
  island: string;
  latitude: number;
  longitude: number;
  openQuota: number;
  labelPosition?: 'top' | 'bottom' | 'left' | 'right';
  targetSegment: string;
}

export const STRATEGIC_EXPANSION_CITIES: AvailableExpansionCity[] = [
  {
    id: 'exp-aceh',
    cityName: 'Banda Aceh',
    island: 'Sumatera',
    latitude: 5.5483,
    longitude: 95.3238,
    openQuota: 3,
    labelPosition: 'top',
    targetSegment: 'Kaos Dakwah, Kemeja PDH Instansi Aceh'
  },
  {
    id: 'exp-pekanbaru',
    cityName: 'Pekanbaru',
    island: 'Sumatera',
    latitude: 0.5071,
    longitude: 101.4478,
    openQuota: 4,
    labelPosition: 'top',
    targetSegment: 'Seragam Perusahaan Sawit & Migas Riau'
  },
  {
    id: 'exp-padang',
    cityName: 'Padang',
    island: 'Sumatera',
    latitude: -0.9471,
    longitude: 100.4172,
    openQuota: 2,
    labelPosition: 'bottom',
    targetSegment: 'Apparel Kampus & Komunitas Minang'
  },
  {
    id: 'exp-batam',
    cityName: 'Batam',
    island: 'Kepulauan Riau',
    latitude: 1.0456,
    longitude: 104.0305,
    openQuota: 5,
    labelPosition: 'top',
    targetSegment: 'Polo Shirt Industri & Ekspor Singapura'
  },
  {
    id: 'exp-jambi',
    cityName: 'Jambi',
    island: 'Sumatera',
    latitude: -1.6101,
    longitude: 103.6131,
    openQuota: 2,
    labelPosition: 'bottom',
    targetSegment: 'Kaos Event & Seragam Komunitas Jambi'
  },
  {
    id: 'exp-palembang',
    cityName: 'Palembang',
    island: 'Sumatera',
    latitude: -2.9761,
    longitude: 104.7754,
    openQuota: 4,
    labelPosition: 'right',
    targetSegment: 'Jersey Olahraga & Merchandise Kuliner'
  },
  {
    id: 'exp-bengkulu',
    cityName: 'Bengkulu',
    island: 'Sumatera',
    latitude: -3.8004,
    longitude: 102.2655,
    openQuota: 2,
    labelPosition: 'left',
    targetSegment: 'Kemeja PDH Mahasiswa & Komunitas Pantai'
  },
  {
    id: 'exp-lampung',
    cityName: 'Bandar Lampung',
    island: 'Sumatera',
    latitude: -5.4500,
    longitude: 105.2667,
    openQuota: 3,
    labelPosition: 'bottom',
    targetSegment: 'Kaos Distro & Jaket Touring'
  },
  {
    id: 'exp-pontianak',
    cityName: 'Pontianak',
    island: 'Kalimantan',
    latitude: -0.0263,
    longitude: 109.3425,
    openQuota: 3,
    labelPosition: 'left',
    targetSegment: 'Seragam Perkebunan & Komunitas Khatulistiwa'
  },
  {
    id: 'exp-palangkaraya',
    cityName: 'Palangkaraya',
    island: 'Kalimantan',
    latitude: -2.2161,
    longitude: 113.9139,
    openQuota: 2,
    labelPosition: 'top',
    targetSegment: 'Apparel Pemda & Komunitas Dayak Modern'
  },
  {
    id: 'exp-banjarmasin',
    cityName: 'Banjarmasin',
    island: 'Kalimantan',
    latitude: -3.3194,
    longitude: 114.5908,
    openQuota: 4,
    labelPosition: 'bottom',
    targetSegment: 'Jersey Futsal & Kemeja Bisnis Batubara'
  },
  {
    id: 'exp-samarinda',
    cityName: 'Samarinda',
    island: 'Kalimantan',
    latitude: -0.5022,
    longitude: 117.1537,
    openQuota: 4,
    labelPosition: 'right',
    targetSegment: 'Pakaian Dinas Lapangan & Rompi IKN Proyek'
  },
  {
    id: 'exp-manado',
    cityName: 'Manado',
    island: 'Sulawesi',
    latitude: 1.4748,
    longitude: 124.8421,
    openQuota: 3,
    labelPosition: 'right',
    targetSegment: 'Kaos Pariwisata Bunaken & Jersey Gereja'
  },
  {
    id: 'exp-palu',
    cityName: 'Palu',
    island: 'Sulawesi',
    latitude: -0.8917,
    longitude: 119.8707,
    openQuota: 2,
    labelPosition: 'left',
    targetSegment: 'Merchandise Komunitas & Kaos Sablon Premium'
  },
  {
    id: 'exp-kendari',
    cityName: 'Kendari',
    island: 'Sulawesi',
    latitude: -3.9985,
    longitude: 122.5126,
    openQuota: 3,
    labelPosition: 'bottom',
    targetSegment: 'Seragam Pertambangan Nikel & Kaos Event'
  },
  {
    id: 'exp-mataram',
    cityName: 'Mataram (Lombok)',
    island: 'Nusa Tenggara',
    latitude: -8.5833,
    longitude: 116.1167,
    openQuota: 3,
    labelPosition: 'bottom',
    targetSegment: 'Merchandise Event Mandalika MotoGP & Hotel'
  },
  {
    id: 'exp-kupang',
    cityName: 'Kupang (NTT)',
    island: 'Nusa Tenggara',
    latitude: -10.1772,
    longitude: 123.6070,
    openQuota: 2,
    labelPosition: 'bottom',
    targetSegment: 'Kemeja Tenun Kombinasi & Kaos Rohani'
  },
  {
    id: 'exp-ambon',
    cityName: 'Ambon (Maluku)',
    island: 'Maluku',
    latitude: -3.6547,
    longitude: 128.1906,
    openQuota: 2,
    labelPosition: 'top',
    targetSegment: 'Apparel Komunitas Musik & Pariwisata Pantai'
  },
  {
    id: 'exp-sorong',
    cityName: 'Sorong',
    island: 'Papua',
    latitude: -0.8762,
    longitude: 131.2558,
    openQuota: 2,
    labelPosition: 'top',
    targetSegment: 'Pariwisata Raja Ampat & Seragam Maritim'
  },
  {
    id: 'exp-jayapura',
    cityName: 'Jayapura',
    island: 'Papua',
    latitude: -2.5489,
    longitude: 140.7181,
    openQuota: 3,
    labelPosition: 'left',
    targetSegment: 'Jersey Olahraga Papua & Jaket Komunitas'
  }
];

// Kategori Pin sesuai Gambar Referensi Pengguna
export type PinCategory =
  | 'OFFICE_REP'   // 🔴 Merah: Kantor Pusat Pabrik AL HIJAZ HQ (Bandung)
  | 'BRANCH_OFFICE'// 🟡 Kuning/Oranye: Mitra Platinum & Diamond
  | 'SITE_SUPPORT' // 🟢 Hijau: Mitra Gold Terverifikasi
  | 'SERVICE_POINT'// 🔵 Biru: Mitra Silver & Bronze
  | 'AVAILABLE';   // ⚪ Abu-abu: Kuota Kemitraan Terbuka (Wilayah Ekspansi)

export interface InfographicPin {
  id: string;
  title: string;
  subtitle: string;
  category: PinCategory;
  city: string;
  latitude: number;
  longitude: number;
  partnerCode?: string;
  tier?: string;
  status?: string;
  address?: string;
  phone?: string;
  quota?: number;
  salesVolume?: number;
  rawPartner?: ResellerMapPoint;
}

interface IndonesiaInfographicVectorMapProps {
  partnerPoints: ResellerMapPoint[];
  onSelectPartner?: (point: ResellerMapPoint) => void;
  onOpenCertificateModal?: (point: ResellerMapPoint) => void;
}

export const IndonesiaInfographicVectorMap: React.FC<IndonesiaInfographicVectorMapProps> = ({
  partnerPoints,
  onSelectPartner,
  onOpenCertificateModal
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedPin, setSelectedPin] = useState<InfographicPin | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<PinCategory | 'ALL'>('ALL');
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [hoveredPin, setHoveredPin] = useState<InfographicPin | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // State Interaktif Zoom & Pan
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchStartRef = useRef<{ x: number; y: number; dist: number }>({ x: 0, y: 0, dist: 0 });

  // Toggle Wilayah Ekspansi Bawaan (Default: OFF, sehingga HANYA mitra resmi terdaftar nyata yang bertanda)
  const [showExpansionCities, setShowExpansionCities] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [targetJoinCity, setTargetJoinCity] = useState<string | null>(null);

  // Wheel Zoom Listener non-passive agar mencegah scroll halaman saat zoom peta
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setZoomLevel((prev) => {
        const next = Math.max(0.75, Math.min(prev + delta, 5.0));
        return Math.round(next * 100) / 100;
      });
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', onWheel);
    };
  }, []);

  // Mouse Drag Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input, select, .interactive-pin')) {
      return;
    }
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch Handlers (HP & Tablet)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      touchStartRef.current = {
        x: e.touches[0].clientX - panOffset.x,
        y: e.touches[0].clientY - panOffset.y,
        dist: 0
      };
    } else if (e.touches.length === 2) {
      touchStartRef.current.dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      setPanOffset({
        x: e.touches[0].clientX - touchStartRef.current.x,
        y: e.touches[0].clientY - touchStartRef.current.y
      });
    } else if (e.touches.length === 2 && touchStartRef.current.dist > 0) {
      const newDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const diff = (newDist - touchStartRef.current.dist) * 0.005;
      setZoomLevel((prev) => Math.max(0.75, Math.min(prev + diff, 5.0)));
      touchStartRef.current.dist = newDist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Double click untuk zoom in
  const handleDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input, select, .interactive-pin')) {
      return;
    }
    setZoomLevel((prev) => Math.min(prev + 0.6, 5.0));
  };

  // Navigasi Cepat Kepulauan Nusantara
  const jumpToRegion = (region: 'ALL' | 'SUMATERA' | 'JAWA_BALI' | 'KALIMANTAN' | 'SULAWESI' | 'PAPUA_MALUKU') => {
    switch (region) {
      case 'SUMATERA':
        setZoomLevel(2.2);
        setPanOffset({ x: 230, y: 30 });
        break;
      case 'JAWA_BALI':
        setZoomLevel(2.5);
        setPanOffset({ x: 170, y: -130 });
        break;
      case 'KALIMANTAN':
        setZoomLevel(2.2);
        setPanOffset({ x: 80, y: 10 });
        break;
      case 'SULAWESI':
        setZoomLevel(2.3);
        setPanOffset({ x: -120, y: 0 });
        break;
      case 'PAPUA_MALUKU':
        setZoomLevel(2.2);
        setPanOffset({ x: -340, y: -10 });
        break;
      case 'ALL':
      default:
        setZoomLevel(1);
        setPanOffset({ x: 0, y: 0 });
        break;
    }
  };

  // Ubah partnerPoints + HQ + Expansion Cities menjadi unified InfographicPins
  const allPins = useMemo<InfographicPin[]>(() => {
    const list: InfographicPin[] = [];

    // 1. 🔴 OFFICE REPRESENTATIVE: KANTOR PUSAT PABRIK AL HIJAZ HQ (BANDUNG)
    list.push({
      id: 'armey-hq-pin',
      title: 'PABRIK PUSAT AL HIJAZ HQ',
      subtitle: 'Kantor Pusat & Konveksi Terpadu',
      category: 'OFFICE_REP',
      city: 'Bandung (Pusat)',
      latitude: ARMEY_HQ_COORDS.lat,
      longitude: ARMEY_HQ_COORDS.lng,
      partnerCode: 'ARM-HQ-001',
      tier: 'DIAMOND',
      status: 'APPROVED',
      address: ARMEY_HQ_COORDS.address,
      phone: '0821-2563-3154'
    });

    // 2. MITRA-MITRA RESMI TERDAFTAR NYATA (Hanya yang berstatus APPROVED)
    partnerPoints.forEach((p) => {
      let category: PinCategory = 'SERVICE_POINT';
      if (p.tier === 'DIAMOND' || p.tier === 'PLATINUM') {
        category = 'BRANCH_OFFICE'; // 🟡 Kuning/Oranye
      } else if (p.tier === 'GOLD') {
        category = 'SITE_SUPPORT';  // 🟢 Hijau
      } else {
        category = 'SERVICE_POINT'; // 🔵 Biru
      }

      list.push({
        id: `pin-${p.id}`,
        title: p.storeName,
        subtitle: `Mitra ${p.tier} Terverifikasi`,
        category,
        city: p.city,
        latitude: p.latitude,
        longitude: p.longitude,
        partnerCode: p.partnerCode,
        tier: p.tier,
        status: p.status,
        address: p.address,
        phone: p.phone,
        salesVolume: p.totalSalesVolume,
        rawPartner: p
      });
    });

    // 3. ⚪ WILAYAH EKSPANSI / KUOTA TERBUKA (HANYA DITAMPILKAN JIKA DIAKTIFKAN OLEH ADMIN)
    if (showExpansionCities) {
      STRATEGIC_EXPANSION_CITIES.forEach((exp) => {
        // Cek apakah kota ini sudah memiliki mitra aktif
        const hasActive = partnerPoints.some((p) =>
          p.city.toLowerCase().includes(exp.cityName.toLowerCase()) ||
          exp.cityName.toLowerCase().includes(p.city.toLowerCase())
        );

        if (!hasActive) {
          list.push({
            id: `pin-${exp.id}`,
            title: `Kuota Mitra ${exp.cityName}`,
            subtitle: `Wilayah Ekspansi Prioritas`,
            category: 'AVAILABLE',
            city: exp.cityName,
            latitude: exp.latitude,
            longitude: exp.longitude,
            quota: exp.openQuota,
            address: `Target Kuota: ${exp.openQuota} Slot Eksklusif Mitra Resmi (${exp.targetSegment})`
          });
        }
      });
    }

    return list;
  }, [partnerPoints, showExpansionCities]);

  // Filter Pins berdasarkan kategori dan search query
  const filteredPins = useMemo(() => {
    return allPins.filter((pin) => {
      if (activeCategoryFilter !== 'ALL' && pin.category !== activeCategoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          pin.title.toLowerCase().includes(q) ||
          pin.city.toLowerCase().includes(q) ||
          (pin.partnerCode && pin.partnerCode.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [allPins, activeCategoryFilter, searchQuery]);

  // Statistik Kategori untuk Indikator Legend
  const counts = useMemo(() => {
    return {
      officeRep: allPins.filter((p) => p.category === 'OFFICE_REP').length,
      branchOffice: allPins.filter((p) => p.category === 'BRANCH_OFFICE').length,
      siteSupport: allPins.filter((p) => p.category === 'SITE_SUPPORT').length,
      servicePoint: allPins.filter((p) => p.category === 'SERVICE_POINT').length,
      available: allPins.filter((p) => p.category === 'AVAILABLE').length
    };
  }, [allPins]);

  // Handler Zoom & Reset
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.35, 5.0));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.35, 0.75));
  const handleResetZoom = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // Konfigurasi Warna Pin Sesuai Gambar Referensi Pengguna
  const getPinColorConfig = (category: PinCategory) => {
    switch (category) {
      case 'OFFICE_REP':
        return {
          fill: '#ef4444',        // Merah
          glow: 'rgba(239, 68, 68, 0.4)',
          textColor: 'text-red-700',
          badgeBg: 'bg-red-500',
          label: 'Office Representative (Pusat)'
        };
      case 'BRANCH_OFFICE':
        return {
          fill: '#f59e0b',        // Kuning / Oranye Emas
          glow: 'rgba(245, 158, 11, 0.4)',
          textColor: 'text-amber-700',
          badgeBg: 'bg-amber-500',
          label: 'Branch Office (Mitra Utama)'
        };
      case 'SITE_SUPPORT':
        return {
          fill: '#10b981',        // Hijau
          glow: 'rgba(16, 185, 129, 0.4)',
          textColor: 'text-emerald-700',
          badgeBg: 'bg-emerald-500',
          label: 'Site Support (Mitra Gold)'
        };
      case 'SERVICE_POINT':
        return {
          fill: '#0284c7',        // Biru
          glow: 'rgba(2, 132, 199, 0.4)',
          textColor: 'text-sky-700',
          badgeBg: 'bg-sky-500',
          label: 'Service Point (Mitra Silver/Bronze)'
        };
      case 'AVAILABLE':
      default:
        return {
          fill: '#64748b',        // Abu-abu / Putih berbingkai
          glow: 'rgba(100, 116, 139, 0.25)',
          textColor: 'text-slate-600',
          badgeBg: 'bg-slate-400',
          label: 'To be Available (Kuota Terbuka)'
        };
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden flex flex-col relative transition-all">
      {/* ========================================================================= */}
      {/* 1. HEADER KONTROL & PENCARIAN INFOGRAFIS */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-600 text-white flex items-center gap-1 shadow-xs">
                <Compass className="h-3 w-3" />
                Peta Vektor Resmi Nusantara
              </span>
              <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
                Hanya Menandai Mitra Resmi Terdaftar Aktif di Seluruh Wilayah
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>Infografis Geografis Kemitraan CV AL HIJAZ GARMENT INDONESIA</span>
            </h3>
          </div>

          {/* Toolbar & Filter Interaktif */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search box mini */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kota / cabang..."
                className="pl-8 pr-3 py-1.5 bg-slate-100 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 w-36 sm:w-44 transition-all"
              />
            </div>

            {/* Tombol Zoom in / Zoom out / Zoom Level % / Reset */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={handleZoomOut}
                title="Perkecil Peta (-)"
                className="p-1.5 hover:bg-white rounded-lg text-slate-700 transition-all cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                title="Reset ke Ukuran Asli 100%"
                className="px-2 py-0.5 text-[11px] font-black font-mono text-slate-700 hover:text-indigo-600 cursor-pointer"
              >
                {Math.round(zoomLevel * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                title="Perbesar Peta (+)"
                className="p-1.5 hover:bg-white rounded-lg text-slate-700 transition-all cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                title="Reset Posisi & Tampilan"
                className="p-1.5 hover:bg-white rounded-lg text-slate-700 transition-all cursor-pointer border-l border-slate-200"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 1B. SHORTCUT PULAU-PULAU BESAR NUSANTARA */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs pt-1 border-t border-slate-100 scrollbar-thin">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 pr-1">Fokus Pulau:</span>
          <button
            type="button"
            onClick={() => jumpToRegion('ALL')}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] shrink-0 transition-all cursor-pointer ${
              zoomLevel === 1 && panOffset.x === 0
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            🇮🇩 Seluruh Nusantara
          </button>
          <button
            type="button"
            onClick={() => jumpToRegion('SUMATERA')}
            className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 shrink-0 transition-all cursor-pointer"
          >
            Pulau Sumatera
          </button>
          <button
            type="button"
            onClick={() => jumpToRegion('JAWA_BALI')}
            className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 shrink-0 transition-all cursor-pointer"
          >
            Jawa & Bali
          </button>
          <button
            type="button"
            onClick={() => jumpToRegion('KALIMANTAN')}
            className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 shrink-0 transition-all cursor-pointer"
          >
            Kalimantan
          </button>
          <button
            type="button"
            onClick={() => jumpToRegion('SULAWESI')}
            className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 shrink-0 transition-all cursor-pointer"
          >
            Sulawesi
          </button>
          <button
            type="button"
            onClick={() => jumpToRegion('PAPUA_MALUKU')}
            className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 shrink-0 transition-all cursor-pointer"
          >
            Maluku & Papua
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. AREA KANVAS SVG PETA INDONESIA SILUET GELAP DI ATAS LATAR BERSIH */}
      {/* ========================================================================= */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDoubleClick={handleDoubleClick}
        className={`relative w-full bg-slate-50/50 select-none overflow-hidden border-y border-slate-200/80 transition-colors ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ minHeight: '460px', height: '540px' }}
      >
        {/* Subtle Map Grid lines for architectural feel */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)',
            backgroundSize: '40px 40px'
          }}
        />

        {/* Info pill on top-left of canvas */}
        <div className="absolute top-3 left-3 z-20 pointer-events-none">
          <div className="px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-sm text-[11px] text-slate-600 font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>🖱️ Geser mouse untuk menggeser peta • Scroll untuk zoom • Klik pin untuk rincian mitra</span>
          </div>
        </div>

        {/* SVG Map Container dengan Transform Pan & Zoom Lancar */}
        <div
          className="w-full h-full flex items-center justify-center p-2 sm:p-4 pointer-events-auto"
          style={{
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          <svg
            viewBox="0 0 1000 400"
            className="w-full h-auto max-h-[580px] drop-shadow-md"
            style={{ overflow: 'visible' }}
          >
            <defs>
              {/* Drop shadow filter untuk pin penanda */}
              <filter id="pin-drop-shadow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.35" />
              </filter>

              {/* HQ Pulse Animation Glow */}
              <radialGradient id="hq-pulse-gradient">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* 2A. SILUET PULAU-PULAU INDONESIA (Navy Slate #1e293b sesuai gambar referensi pengguna) */}
            <g className="indonesia-archipelago">
              {INDONESIA_PROVINCES_SVG.map((prov) => {
                const isHovered = hoveredProvince === prov.name;
                return (
                  <path
                    key={prov.id}
                    d={prov.path}
                    fill={isHovered ? '#334155' : '#1e293b'}
                    stroke="#475569"
                    strokeWidth="0.65"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    className="transition-colors duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredProvince(prov.name)}
                    onMouseLeave={() => setHoveredProvince(null)}
                  >
                    <title>{prov.name} - Wilayah Kemitraan AL HIJAZ GARMENT</title>
                  </path>
                );
              })}
            </g>

            {/* 2B. RADAR / PULSE EFEK UNTUK PUSAT PABRIK AL HIJAZ DI BANDUNG */}
            {allPins.filter((p) => p.category === 'OFFICE_REP').map((hq) => {
              const [x, y] = projectLngLatToSvg(hq.longitude, hq.latitude);
              return (
                <g key={`hq-pulse-${hq.id}`} pointerEvents="none">
                  <circle cx={x} cy={y - 12} r="22" fill="url(#hq-pulse-gradient)" opacity="0.45">
                    <animate attributeName="r" values="10;28;10" dur="2.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.7;0.1;0.7" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={x} cy={y - 12} r="14" fill="none" stroke="#ef4444" strokeWidth="1.2" opacity="0.6">
                    <animate attributeName="r" values="6;20;6" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                </g>
              );
            })}

            {/* 2C. PIN TEARDROP DAN LABEL KOTA MITRA RESMI TERDAFTAR */}
            <g className="pins-and-labels">
              {filteredPins.map((pin) => {
                const [x, y] = projectLngLatToSvg(pin.longitude, pin.latitude);
                const colorConfig = getPinColorConfig(pin.category);
                const isHq = pin.category === 'OFFICE_REP';
                const isAvailable = pin.category === 'AVAILABLE';
                const isSelected = selectedPin?.id === pin.id;
                const isHovered = hoveredPin?.id === pin.id;

                // Hitung posisi label kota agar tidak tabrakan
                let labelDx = 11;
                let labelDy = -9;
                let textAnchor: 'start' | 'middle' | 'end' = 'start';

                // Penyesuaian khusus kota-kota pinggir peta
                if (pin.city.includes('Jayapura') || pin.city.includes('Merauke') || pin.city.includes('Manado') || pin.city.includes('Samarinda')) {
                  labelDx = -11;
                  textAnchor = 'end';
                }
                if (pin.city.includes('Banda Aceh')) {
                  labelDx = 0;
                  labelDy = -22;
                  textAnchor = 'middle';
                }
                if (pin.city.includes('Kupang') || pin.city.includes('Mataram')) {
                  labelDx = 0;
                  labelDy = 15;
                  textAnchor = 'middle';
                }

                return (
                  <g
                    key={pin.id}
                    className="cursor-pointer interactive-pin group"
                    transform={`translate(${x}, ${y})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPin(pin);
                      if (pin.rawPartner && onSelectPartner) {
                        onSelectPartner(pin.rawPartner);
                      }
                    }}
                    onMouseEnter={() => setHoveredPin(pin)}
                    onMouseLeave={() => setHoveredPin(null)}
                  >
                    {/* Shadow / Glow Pin */}
                    <ellipse
                      cx="0"
                      cy="0"
                      rx={isHq ? "6" : "4.5"}
                      ry={isHq ? "2.5" : "2"}
                      fill="rgba(15, 23, 42, 0.45)"
                    />

                    {/* PIN TEARDROP BENTUK PRESISI */}
                    <g
                      transform={isSelected || isHovered ? 'scale(1.28) translate(0, -2)' : 'scale(1)'}
                      className="transition-transform duration-150"
                      filter="url(#pin-drop-shadow)"
                    >
                      {/* Badan Teardrop Pin */}
                      <path
                        d="M 0 0 C -4 -5, -8 -9, -8 -15 C -8 -20, -4 -24, 0 -24 C 4 -24, 8 -20, 8 -15 C 8 -9, 4 -5, 0 0 Z"
                        fill={colorConfig.fill}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />

                      {/* Lingkaran Putih di Bagian Kepala Pin */}
                      <circle
                        cx="0"
                        cy="-15"
                        r={isHq ? "4" : isAvailable ? "3" : "3.5"}
                        fill="#ffffff"
                      />

                      {/* Titik Tengah untuk HQ atau Diamond */}
                      {isHq && (
                        <circle cx="0" cy="-15" r="2" fill="#ef4444" />
                      )}
                      {pin.category === 'BRANCH_OFFICE' && (
                        <circle cx="0" cy="-15" r="1.8" fill="#f59e0b" />
                      )}
                    </g>

                    {/* LABEL NAMA KOTA BOLD DENGAN BACKDROP HALUS (SESUAI GAMBAR) */}
                    <g transform={`translate(${labelDx}, ${labelDy})`} pointerEvents="none">
                      {/* Backdrop semi-transparan putih agar label selalu terbaca jelas */}
                      <rect
                        x={textAnchor === 'middle' ? -35 : textAnchor === 'end' ? -75 : -4}
                        y="-10"
                        width={pin.city.length * 6.5 + 10}
                        height="15"
                        rx="4"
                        fill="#ffffff"
                        fillOpacity="0.9"
                        stroke="#e2e8f0"
                        strokeWidth="0.5"
                      />
                      <text
                        x={0}
                        y="0"
                        textAnchor={textAnchor}
                        fontSize={isHq ? "10.5" : "8.5"}
                        fontWeight={isHq ? "900" : "800"}
                        fill={isHq ? "#991b1b" : isAvailable ? "#475569" : "#0f172a"}
                        className="font-sans tracking-tight"
                      >
                        {pin.city}
                      </text>
                    </g>

                    {/* TOOLTIP FLOATING SVG PRESISI TEPAT DI ATAS PIN */}
                    {isHovered && (
                      <g transform="translate(0, -32)" pointerEvents="none" className="animate-in fade-in duration-100">
                        <rect
                          x="-65"
                          y="-18"
                          width="130"
                          height="22"
                          rx="6"
                          fill="#0f172a"
                          fillOpacity="0.95"
                          stroke="#334155"
                          strokeWidth="0.8"
                        />
                        <text
                          x="0"
                          y="-4"
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="bold"
                          fill="#ffffff"
                        >
                          {pin.city}: {pin.title.length > 18 ? pin.title.substring(0, 18) + '...' : pin.title}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BOTTOM LEGEND (PERSIS SESUAI 5 INDIKATOR PADA GAMBAR PENGGUNA) */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-5 border-t border-slate-200/90 bg-white">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
              Klasifikasi Titik & Jaringan Kemitraan:
            </span>
            <p className="text-xs text-slate-600 font-medium">
              Klik salah satu filter kategori di bawah untuk menyorot sebaran khusus pada peta:
            </p>
          </div>

          {/* 5 Indikator Lingkaran Warna Sesuai Gambar User */}
          <div className="flex items-center flex-wrap gap-2.5 sm:gap-3">
            {/* 1. 🔴 Office Representative */}
            <button
              type="button"
              onClick={() => setActiveCategoryFilter((prev) => (prev === 'OFFICE_REP' ? 'ALL' : 'OFFICE_REP'))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                activeCategoryFilter === 'OFFICE_REP'
                  ? 'bg-red-50 border-red-500 text-red-800 shadow-xs ring-2 ring-red-400/30'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-red-300'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-white shadow-xs shrink-0" />
              <span>Office Representative</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-100 text-red-800 font-black">
                {counts.officeRep}
              </span>
            </button>

            {/* 2. 🟡 Branch Office */}
            <button
              type="button"
              onClick={() => setActiveCategoryFilter((prev) => (prev === 'BRANCH_OFFICE' ? 'ALL' : 'BRANCH_OFFICE'))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                activeCategoryFilter === 'BRANCH_OFFICE'
                  ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs ring-2 ring-amber-400/30'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-amber-300'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-white shadow-xs shrink-0" />
              <span>Branch Office</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-black">
                {counts.branchOffice}
              </span>
            </button>

            {/* 3. 🟢 Site Support */}
            <button
              type="button"
              onClick={() => setActiveCategoryFilter((prev) => (prev === 'SITE_SUPPORT' ? 'ALL' : 'SITE_SUPPORT'))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                activeCategoryFilter === 'SITE_SUPPORT'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-xs ring-2 ring-emerald-400/30'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-300'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-xs shrink-0" />
              <span>Site Support</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-black">
                {counts.siteSupport}
              </span>
            </button>

            {/* 4. 🔵 Service Point */}
            <button
              type="button"
              onClick={() => setActiveCategoryFilter((prev) => (prev === 'SERVICE_POINT' ? 'ALL' : 'SERVICE_POINT'))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                activeCategoryFilter === 'SERVICE_POINT'
                  ? 'bg-sky-50 border-sky-500 text-sky-900 shadow-xs ring-2 ring-sky-400/30'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-sky-500 border-2 border-white shadow-xs shrink-0" />
              <span>Service Point</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-100 text-sky-800 font-black">
                {counts.servicePoint}
              </span>
            </button>

            {/* 5. ⚪ Kuota Ekspansi Wilayah Baru (Bawaan Opsional) */}
            <button
              type="button"
              onClick={() => {
                setShowExpansionCities((prev) => !prev);
                if (showExpansionCities && activeCategoryFilter === 'AVAILABLE') {
                  setActiveCategoryFilter('ALL');
                }
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                showExpansionCities
                  ? 'bg-slate-200 border-slate-500 text-slate-900 shadow-xs ring-2 ring-slate-400/30'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-400'
              }`}
              title="Aktifkan untuk melihat rekomendasi kuota ekspansi wilayah baru"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-slate-400 border-2 border-white shadow-xs shrink-0" />
              <span>{showExpansionCities ? 'Sembunyikan Kuota Ekspansi' : '+ Tampilkan Kuota Ekspansi'}</span>
              {showExpansionCities && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-300 text-slate-800 font-black">
                  {counts.available}
                </span>
              )}
            </button>

            {activeCategoryFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setActiveCategoryFilter('ALL')}
                className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-800 underline transition-all"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. DETAIL POPUP KETIKA PIN DIKLIK */}
      {/* ========================================================================= */}
      {selectedPin && (
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/90 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start gap-3.5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
              style={{ backgroundColor: getPinColorConfig(selectedPin.category).fill }}
            >
              {selectedPin.category === 'OFFICE_REP' ? (
                <Building2 className="h-6 w-6" />
              ) : selectedPin.category === 'AVAILABLE' ? (
                <Compass className="h-6 w-6" />
              ) : (
                <ShieldCheck className="h-6 w-6" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider text-white bg-slate-900">
                  {selectedPin.city}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider text-white ${
                    getPinColorConfig(selectedPin.category).badgeBg
                  }`}
                >
                  {getPinColorConfig(selectedPin.category).label}
                </span>
                {selectedPin.partnerCode && (
                  <span className="text-[10px] font-mono font-bold text-slate-500">
                    ID: {selectedPin.partnerCode}
                  </span>
                )}
              </div>

              <h4 className="text-base font-black text-slate-900">{selectedPin.title}</h4>
              <p className="text-xs text-slate-600 max-w-xl">{selectedPin.address || selectedPin.subtitle}</p>

              {selectedPin.salesVolume !== undefined && selectedPin.salesVolume > 0 && (
                <div className="text-xs text-emerald-700 font-bold flex items-center gap-1.5 pt-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>Akumulasi Omset Distribusi: {formatRupiah(selectedPin.salesVolume)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            {selectedPin.rawPartner && onOpenCertificateModal && (
              <button
                type="button"
                onClick={() => onOpenCertificateModal(selectedPin.rawPartner!)}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md hover:from-amber-400 hover:to-amber-500 transition-all cursor-pointer"
              >
                <Award className="h-4 w-4" />
                <span>Lihat Sertifikat Mitra</span>
              </button>
            )}

            {selectedPin.phone && (
              <a
                href={`https://wa.me/${selectedPin.phone.replace(/[^0-9]/g, '')}?text=Halo%20Mitra%20Resmi%20ARMEY%20${encodeURIComponent(selectedPin.title)}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
              >
                <Phone className="h-4 w-4" />
                <span>Hubungi WA</span>
              </a>
            )}

            {selectedPin.category === 'AVAILABLE' && (
              <button
                type="button"
                onClick={() => {
                  setTargetJoinCity(selectedPin.city);
                  setIsJoinModalOpen(true);
                }}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>Ambil Kuota Kemitraan Kota Ini</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSelectedPin(null)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-all cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL PENDAFTARAN KUOTA WILAYAH EKSPANSI */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setIsJoinModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs">
                <ShieldCheck className="h-6 w-6" />
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                  Peluang Eksklusif Kemitraan
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  Ambil Kuota Mitra Resmi di {targetJoinCity}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  Wilayah <strong>{targetJoinCity}</strong> saat ini berstatus <em>To be Available</em> dengan kuota terbatas. Jadilah pionir representasi pabrik AL HIJAZ GARMENT di kota Anda dengan margin konveksi tangan pertama.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Dukungan Kapasitas Pabrik Hingga 20.000 Pcs/Bulan</span>
                </div>
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Terdata Resmi di Peta Radar ERP & Sertifikat Kemitraan</span>
                </div>
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Gratis Katalog Swatch Kain Fisik & Akun Portal Reseller</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <a
                  href={`https://wa.me/6282125633154?text=Halo%20Admin%20Pusat%20ARMEY,%20saya%20ingin%20mengajukan%20diri%20sebagai%20Mitra%20Resmi%20untuk%20wilayah%20${encodeURIComponent(targetJoinCity || '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                >
                  <Phone className="h-4 w-4" />
                  <span>Hubungi Pusat via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsJoinModalOpen(false)}
                  className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
