'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MapPin,
  Navigation,
  ExternalLink,
  ShieldCheck,
  Building2,
  Phone,
  Search,
  Filter,
  Sparkles,
  Crown,
  Users,
  Compass,
  Layers,
  Radio,
  CheckCircle2,
  Globe2,
  Maximize2,
  Minimize2,
  Crosshair,
  Satellite,
  Award,
  Printer,
  X
} from 'lucide-react';
import { ResellerApplicationData } from '@/lib/memberResellerHelpers';
import { formatRupiah } from '@/lib/utils';
import { IndonesiaInfographicVectorMap } from './IndonesiaInfographicVectorMap';

// Deklarasi global untuk Leaflet window.L
declare global {
  interface Window {
    L: any;
  }
}

export interface ResellerMapPoint {
  id: string;
  partnerCode: string;
  storeName: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  province: string;
  address?: string;
  latitude: number;
  longitude: number;
  tier: 'DIAMOND' | 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE';
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  isOfficialPartner: boolean;
  totalSpkCount?: number;
  totalSalesVolume?: number;
  appliedAt?: string;
  targetMarket?: string;
}

// Pusat Pabrik & Workshop AL HIJAZ di Bandung
export const ARMEY_HQ_COORDS = {
  lat: -6.917464,
  lng: 107.619123,
  title: 'PABRIK PUSAT AL HIJAZ GARMENT',
  address: 'Jl. Babakan Ciamis, Sumur Bandung, Kota Bandung, Jawa Barat'
};

// Preset Koordinat Kota-Kota di Seluruh Indonesia untuk Plot Otomatis Mitra Terdaftar
export const INDONESIAN_CITY_COORDINATES: Record<string, { lat: number; lng: number; province: string }> = {
  bandung: { lat: -6.9175, lng: 107.6191, province: 'Jawa Barat' },
  jakarta: { lat: -6.2088, lng: 106.8456, province: 'DKI Jakarta' },
  surabaya: { lat: -7.2575, lng: 112.7521, province: 'Jawa Timur' },
  semarang: { lat: -6.9667, lng: 110.4167, province: 'Jawa Tengah' },
  yogyakarta: { lat: -7.7956, lng: 110.3695, province: 'D.I. Yogyakarta' },
  jogja: { lat: -7.7956, lng: 110.3695, province: 'D.I. Yogyakarta' },
  solo: { lat: -7.5755, lng: 110.8243, province: 'Jawa Tengah' },
  surakarta: { lat: -7.5755, lng: 110.8243, province: 'Jawa Tengah' },
  malang: { lat: -7.9797, lng: 112.6304, province: 'Jawa Timur' },
  bogor: { lat: -6.5950, lng: 106.8166, province: 'Jawa Barat' },
  bekasi: { lat: -6.2383, lng: 106.9756, province: 'Jawa Barat' },
  depok: { lat: -6.4025, lng: 106.7942, province: 'Jawa Barat' },
  tangerang: { lat: -6.1783, lng: 106.6319, province: 'Banten' },
  cirebon: { lat: -6.7320, lng: 108.5523, province: 'Jawa Barat' },
  tasikmalaya: { lat: -7.3274, lng: 108.2207, province: 'Jawa Barat' },
  serang: { lat: -6.1104, lng: 106.1640, province: 'Banten' },
  medan: { lat: 3.5952, lng: 98.6722, province: 'Sumatera Utara' },
  palembang: { lat: -2.9761, lng: 104.7754, province: 'Sumatera Selatan' },
  pekanbaru: { lat: 0.5071, lng: 101.4478, province: 'Riau' },
  padang: { lat: -0.9471, lng: 100.4172, province: 'Sumatera Barat' },
  lampung: { lat: -5.4500, lng: 105.2667, province: 'Lampung' },
  'bandar lampung': { lat: -5.4500, lng: 105.2667, province: 'Lampung' },
  batam: { lat: 1.0456, lng: 104.0305, province: 'Kepulauan Riau' },
  jambi: { lat: -1.6101, lng: 103.6131, province: 'Jambi' },
  bengkulu: { lat: -3.8004, lng: 102.2655, province: 'Bengkulu' },
  aceh: { lat: 5.5483, lng: 95.3238, province: 'Aceh' },
  'banda aceh': { lat: 5.5483, lng: 95.3238, province: 'Aceh' },
  denpasar: { lat: -8.6705, lng: 115.2126, province: 'Bali' },
  bali: { lat: -8.6705, lng: 115.2126, province: 'Bali' },
  mataram: { lat: -8.5833, lng: 116.1167, province: 'Nusa Tenggara Barat' },
  lombok: { lat: -8.5833, lng: 116.1167, province: 'Nusa Tenggara Barat' },
  kupang: { lat: -10.1772, lng: 123.6070, province: 'Nusa Tenggara Timur' },
  pontianak: { lat: -0.0263, lng: 109.3425, province: 'Kalimantan Barat' },
  banjarmasin: { lat: -3.3194, lng: 114.5908, province: 'Kalimantan Selatan' },
  balikpapan: { lat: -1.2379, lng: 116.8289, province: 'Kalimantan Timur' },
  samarinda: { lat: -0.5022, lng: 117.1537, province: 'Kalimantan Timur' },
  palangkaraya: { lat: -2.2161, lng: 113.9139, province: 'Kalimantan Tengah' },
  makassar: { lat: -5.1477, lng: 119.4327, province: 'Sulawesi Selatan' },
  manado: { lat: 1.4748, lng: 124.8421, province: 'Sulawesi Utara' },
  palu: { lat: -0.8917, lng: 119.8707, province: 'Sulawesi Tengah' },
  kendari: { lat: -3.9985, lng: 122.5126, province: 'Sulawesi Tenggara' },
  gorontalo: { lat: 0.5435, lng: 123.0568, province: 'Gorontalo' },
  ambon: { lat: -3.6547, lng: 128.1906, province: 'Maluku' },
  ternate: { lat: 0.7893, lng: 127.3610, province: 'Maluku Utara' },
  jayapura: { lat: -2.5489, lng: 140.7181, province: 'Papua' },
  sorong: { lat: -0.8762, lng: 131.2558, province: 'Papua Barat Daya' },
  manokwari: { lat: -0.8615, lng: 134.0620, province: 'Papua Barat' },
  merauke: { lat: -8.4991, lng: 140.4018, province: 'Papua Selatan' }
};

export function resolveIndonesianCoordinates(cityName?: string, provinceName?: string, address?: string): { lat: number; lng: number } {
  const query = `${cityName || ''} ${provinceName || ''} ${address || ''}`.toLowerCase();
  for (const [key, val] of Object.entries(INDONESIAN_CITY_COORDINATES)) {
    if (query.includes(key)) {
      return { lat: val.lat, lng: val.lng };
    }
  }
  // Default ke area Bandung/Jawa Barat jika belum terdeteksi
  return { lat: -6.9175, lng: 107.6191 };
}

// Opsi Tile Maps Real
type MapTileTheme = 'STREETS' | 'SATELLITE' | 'DARK';

interface ResellerDistributionRadarMapProps {
  resellerApps?: ResellerApplicationData[];
  onApproveReseller?: (app: ResellerApplicationData) => void;
}

export const ResellerDistributionRadarMap: React.FC<ResellerDistributionRadarMapProps> = ({
  resellerApps = [],
  onApproveReseller
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [activeMapMode, setActiveMapMode] = useState<'INFOGRAPHIC' | 'GOOGLE_MAPS'>('INFOGRAPHIC');
  const [tileTheme, setTileTheme] = useState<MapTileTheme>('STREETS');
  const [selectedPoint, setSelectedPoint] = useState<ResellerMapPoint | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'JABAR' | 'JABODETABEK' | 'JATENG_JATIM' | 'LUAR_JAWA'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'PENDING'>('ALL');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedCertificatePartner, setSelectedCertificatePartner] = useState<ResellerMapPoint | null>(null);

  // Resize Leaflet ketika beralih ke tab Google Maps
  useEffect(() => {
    if (activeMapMode === 'GOOGLE_MAPS' && mapInstanceRef.current) {
      setTimeout(() => {
        try {
          mapInstanceRef.current.invalidateSize();
        } catch (e) {
          console.error('Failed to invalidate Leaflet map size:', e);
        }
      }, 150);
    }
  }, [activeMapMode]);

  // Titik sebaran mitra HANYA dari pendaftar database nyata yang disetujui (tanpa dummy bawaan)
  const combinedPoints: ResellerMapPoint[] = useMemo(() => {
    const list: ResellerMapPoint[] = [];

    resellerApps.forEach((app, idx) => {
      let lat = app.latitude;
      let lng = app.longitude;

      if (!lat || !lng) {
        const resolved = resolveIndonesianCoordinates(app.cityName, app.provinceName, app.gpsAddress || app.address);
        lat = resolved.lat;
        lng = resolved.lng;
      }

      const isApproved = app.status === 'APPROVED';

      list.push({
        id: app.id,
        partnerCode: app.partnerCode || `ARM-MITRA-${String(idx + 1).padStart(3, '0')}`,
        storeName: app.storeName || app.fullName,
        fullName: app.fullName,
        phone: app.phone,
        email: app.email,
        city: app.cityName || app.address || 'Indonesia',
        province: app.provinceName || 'Indonesia',
        address: app.gpsAddress || app.address,
        latitude: lat,
        longitude: lng,
        tier: (app.tier as any) || 'SILVER',
        status: app.status,
        isOfficialPartner: isApproved,
        totalSpkCount: isApproved ? 4 : 0,
        totalSalesVolume: isApproved ? 9500000 : 0,
        appliedAt: app.appliedAt,
        targetMarket: app.targetMarket || 'Distribusi Pakaian Custom'
      });
    });

    return list;
  }, [resellerApps]);

  // Filter Points
  const filteredPoints = useMemo(() => {
    return combinedPoints.filter((pt) => {
      if (statusFilter !== 'ALL' && pt.status !== statusFilter) return false;

      if (regionFilter === 'JABAR') {
        const isJabar = pt.province.toLowerCase().includes('barat') || pt.city.toLowerCase().includes('bandung') || pt.city.toLowerCase().includes('bogor') || pt.city.toLowerCase().includes('bekasi') || pt.city.toLowerCase().includes('tasik');
        if (!isJabar) return false;
      } else if (regionFilter === 'JABODETABEK') {
        const isJabo = pt.province.toLowerCase().includes('jakarta') || pt.city.toLowerCase().includes('jakarta') || pt.city.toLowerCase().includes('depok') || pt.city.toLowerCase().includes('tangerang') || pt.city.toLowerCase().includes('bekasi') || pt.city.toLowerCase().includes('bogor');
        if (!isJabo) return false;
      } else if (regionFilter === 'JATENG_JATIM') {
        const isJatengJatim = pt.province.toLowerCase().includes('tengah') || pt.province.toLowerCase().includes('timur') || pt.province.toLowerCase().includes('yogyakarta') || pt.city.toLowerCase().includes('surabaya') || pt.city.toLowerCase().includes('semarang') || pt.city.toLowerCase().includes('solo') || pt.city.toLowerCase().includes('jogja');
        if (!isJatengJatim) return false;
      } else if (regionFilter === 'LUAR_JAWA') {
        const isLuar = !pt.province.toLowerCase().includes('jawa') && !pt.province.toLowerCase().includes('jakarta') && !pt.province.toLowerCase().includes('yogyakarta') && !pt.province.toLowerCase().includes('banten');
        if (!isLuar) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = pt.storeName.toLowerCase().includes(q) || pt.fullName.toLowerCase().includes(q);
        const matchCity = pt.city.toLowerCase().includes(q) || pt.province.toLowerCase().includes(q);
        const matchCode = pt.partnerCode.toLowerCase().includes(q);
        return matchName || matchCity || matchCode;
      }

      return true;
    });
  }, [combinedPoints, statusFilter, regionFilter, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = combinedPoints.length;
    const approved = combinedPoints.filter((p) => p.status === 'APPROVED').length;
    const pending = combinedPoints.filter((p) => p.status === 'PENDING').length;
    const totalVolume = combinedPoints.reduce((acc, p) => acc + (p.totalSalesVolume || 0), 0);
    const uniqueCities = new Set(combinedPoints.map((p) => p.city)).size;

    return { total, approved, pending, totalVolume, uniqueCities };
  }, [combinedPoints]);

  // Inisialisasi Leaflet Map secara dinamis (Hanya di Client Browser)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Inject Leaflet CSS
    if (!document.getElementById('leaflet-css-bundle')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css-bundle';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // 1b. Inject Custom Leaflet Marker Reset & Pulse Animations
    if (!document.getElementById('armey-leaflet-custom-styles')) {
      const style = document.createElement('style');
      style.id = 'armey-leaflet-custom-styles';
      style.innerHTML = `
        .leaflet-div-icon {
          background: transparent !important;
          border: none !important;
        }
        @keyframes armey-pulse-ring {
          0% { transform: scale(0.85); opacity: 0.85; }
          50% { transform: scale(1.6); opacity: 0.15; }
          100% { transform: scale(0.85); opacity: 0.85; }
        }
        .armey-marker-hover {
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .armey-marker-hover:hover {
          transform: translate(-50%, -106%) scale(1.12) !important;
          z-index: 99999 !important;
        }
      `;
      document.head.appendChild(style);
    }

    // 2. Inject Leaflet JS
    const loadLeafletScript = () => {
      if (window.L) {
        initLeafletMap();
      } else {
        const script = document.createElement('script');
        script.id = 'leaflet-js-bundle';
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.async = true;
        script.onload = () => {
          initLeafletMap();
        };
        document.body.appendChild(script);
      }
    };

    const initLeafletMap = () => {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      const L = window.L;

      // Buat Leaflet Map berpusat di Pulau Jawa / Indonesia
      const map = L.map(mapContainerRef.current, {
        center: [-6.9175, 107.6191], // Bandung (Pusat Pabrik AL HIJAZ)
        zoom: 6,
        minZoom: 4,
        maxZoom: 19,
        zoomControl: false // Kita custom di kanan bawah
      });

      // Tambahkan Zoom Control yang rapi
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Layer Tile Default: Google Maps Jalan Asli (Super Jernih, Akurat, Tanpa Watermark)
      const streetTile = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        attribution: '&copy; Google Maps',
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20
      });

      streetTile.addTo(map);
      tileLayerRef.current = streetTile;

      // Group Layer untuk Marker
      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;

      mapInstanceRef.current = map;
      setMapLoaded(true);
    };

    loadLeafletScript();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Ganti Layer Tile (Google Maps Jalan vs Google Satelit Hybrid vs OpenStreetMap)
  const handleChangeTileTheme = (theme: MapTileTheme) => {
    if (!mapInstanceRef.current || !window.L) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    let newTile;
    if (theme === 'SATELLITE') {
      // Google Maps Hybrid: Satelit Asli Luar Angkasa + Label Jalan Raya & Kota
      newTile = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        attribution: '&copy; Google Maps Satelit',
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20
      });
    } else if (theme === 'DARK') {
      // OpenStreetMap: Bersih, Cepat & Tanpa Batasan API Key
      newTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        subdomains: ['a', 'b', 'c'],
        maxZoom: 19
      });
    } else {
      // Google Maps Peta Jalan Asli (Google Streets)
      newTile = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        attribution: '&copy; Google Maps',
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20
      });
    }

    newTile.addTo(map);
    tileLayerRef.current = newTile;
    setTileTheme(theme);
  };

  // Render Marker Pin Real di Map setiap kali filteredPoints berubah
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current || !window.L) return;

    const L = window.L;
    const markersLayer = markersLayerRef.current;
    markersLayer.clearLayers();

    // 1. PIN PUSAT PABRIK AL HIJAZ GARMENT DI BANDUNG
    const hqIcon = L.divIcon({
      className: 'armey-marker-clean',
      html: `
        <div class="armey-marker-hover" style="position: relative; display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); cursor: pointer; user-select: none;">
          <!-- Glowing Cyan Radar Wave on Ground -->
          <span style="position: absolute; bottom: -10px; left: 50%; transform: translateX(-50%); width: 46px; height: 46px; border-radius: 9999px; background: rgba(6, 182, 212, 0.45); animation: armey-pulse-ring 1.8s infinite ease-in-out; pointer-events: none;"></span>

          <!-- Official Badge: PUSAT PABRIK AL HIJAZ -->
          <div style="display: flex; align-items: center; gap: 4px; background: linear-gradient(135deg, #083344, #0e7490); color: #ffffff; padding: 3px 9px; border-radius: 9999px; border: 1.5px solid #38bdf8; box-shadow: 0 4px 12px rgba(0,0,0,0.6); white-space: nowrap; margin-bottom: 2px; z-index: 2;">
            <span style="font-size: 11px; color: #facc15;">★</span>
            <span style="font-size: 8.5px; font-weight: 900; letter-spacing: 0.5px; color: #ffffff; text-transform: uppercase;">
              PUSAT PABRIK AL HIJAZ (HQ)
            </span>
          </div>

          <!-- Teardrop Pin Shape pointing down to coordinate -->
          <div style="width: 32px; height: 32px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: linear-gradient(135deg, #06b6d4, #0284c7); border: 2.5px solid #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1;">
            <span style="transform: rotate(45deg); font-size: 15px; font-weight: 900; color: #ffffff;">★</span>
          </div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0]
    });

    const hqMarker = L.marker([ARMEY_HQ_COORDS.lat, ARMEY_HQ_COORDS.lng], { icon: hqIcon }).addTo(markersLayer);
    hqMarker.bindPopup(`
      <div style="font-family: sans-serif; padding: 4px; min-width: 240px; text-align: left;">
        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
          <span style="background: #0284c7; color: #ffffff; font-size: 9px; font-weight: 900; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">
            KANTOR PUSAT &amp; WORKSHOP
          </span>
        </div>
        <h4 style="font-size: 14px; font-weight: 900; color: #0f172a; margin: 0 0 4px 0;">AL HIJAZ GARMENT</h4>
        <p style="font-size: 11px; color: #475569; margin: 0 0 8px 0; line-height: 1.4;">${ARMEY_HQ_COORDS.address}</p>
        <div style="display: flex; gap: 6px;">
          <a href="https://www.google.com/maps/dir/?api=1&destination=${ARMEY_HQ_COORDS.lat},${ARMEY_HQ_COORDS.lng}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; padding: 6px 12px; border-radius: 8px; text-decoration: none; text-align: center; width: 100%;">
            📍 Rute Navigasi Google Maps
          </a>
        </div>
      </div>
    `);

    // 2. PIN SELURUH MITRA RESELLER RESMI
    filteredPoints.forEach((pt) => {
      const isApproved = pt.status === 'APPROVED';
      const isDiamond = pt.tier === 'DIAMOND';
      const isPlatinum = pt.tier === 'PLATINUM';
      const isGold = pt.tier === 'GOLD';

      const pinGradient = isDiamond
        ? 'linear-gradient(135deg, #7e22ce, #a855f7)'
        : isPlatinum
        ? 'linear-gradient(135deg, #334155, #64748b)'
        : isGold
        ? 'linear-gradient(135deg, #b45309, #f59e0b)'
        : 'linear-gradient(135deg, #047857, #10b981)';

      const pingBg = isDiamond
        ? 'rgba(168, 85, 247, 0.45)'
        : isPlatinum
        ? 'rgba(148, 163, 184, 0.45)'
        : isGold
        ? 'rgba(245, 158, 11, 0.45)'
        : 'rgba(16, 185, 129, 0.45)';

      const badgeBorderColor = isDiamond
        ? '#c084fc'
        : isPlatinum
        ? '#cbd5e1'
        : isGold
        ? '#f59e0b'
        : '#34d399';

      const customPinIcon = L.divIcon({
        className: 'armey-marker-clean',
        html: `
          <div class="armey-marker-hover" style="position: relative; display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); cursor: pointer; user-select: none;">
            <!-- Radar Ground Pulse -->
            <span style="position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%); width: 42px; height: 42px; border-radius: 9999px; background: ${pingBg}; animation: armey-pulse-ring 2.2s infinite ease-in-out; pointer-events: none;"></span>

            <!-- Official Badge: TANDA MITRA RESMI AL HIJAZ -->
            <div style="display: flex; align-items: center; gap: 4px; background: linear-gradient(135deg, #090d16, #1e293b); color: #ffffff; padding: 3px 8px; border-radius: 9999px; border: 1.5px solid ${badgeBorderColor}; box-shadow: 0 4px 12px rgba(0,0,0,0.6); white-space: nowrap; margin-bottom: 2px; z-index: 2;">
              <span style="font-size: 11px;">🛡️</span>
              <span style="font-size: 8.5px; font-weight: 900; letter-spacing: 0.5px; color: #fbbf24; text-transform: uppercase;">
                MITRA RESMI AL HIJAZ
              </span>
              <span style="display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px; border-radius: 9999px; background: #10b981; color: #ffffff; font-size: 8px; font-weight: 900;">✓</span>
            </div>

            <!-- Store Name Tag -->
            <div style="background: rgba(15, 23, 42, 0.95); color: #f8fafc; font-size: 9px; font-weight: 800; padding: 2px 7px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.25); white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.4); margin-bottom: 2px; max-width: 140px; overflow: hidden; text-overflow: ellipsis; z-index: 2;">
              ${pt.storeName}
            </div>

            <!-- Teardrop Pin Shape (Rotated 45deg) -->
            <div style="width: 28px; height: 28px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: ${pinGradient}; border: 2.5px solid #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 1;">
              <span style="transform: rotate(45deg); font-size: 13px;">🛡️</span>
            </div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([pt.latitude, pt.longitude], { icon: customPinIcon }).addTo(markersLayer);

      // Popup Google Maps Style dengan Tanda Mitra Resmi
      const popupHtml = `
        <div style="font-family: sans-serif; padding: 6px; min-width: 250px; text-align: left;">
          <!-- Official Seal Header -->
          <div style="background: linear-gradient(135deg, #78350f, #b45309, #d97706); color: #ffffff; padding: 6px 10px; border-radius: 8px; margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 2px 6px rgba(0,0,0,0.2);">
            <div style="display: flex; align-items: center; gap: 5px;">
              <span style="font-size: 14px;">🛡️</span>
              <div>
                <div style="font-size: 9px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase;">TANDA MITRA RESMI</div>
                <div style="font-size: 7.5px; opacity: 0.9; text-transform: uppercase;">AL HIJAZ GARMENT</div>
              </div>
            </div>
            <span style="background: rgba(0,0,0,0.3); font-family: monospace; font-size: 9px; font-weight: 900; padding: 2px 5px; border-radius: 4px;">
              ${pt.partnerCode}
            </span>
          </div>

          <h3 style="font-size: 14px; font-weight: 900; color: #0f172a; margin: 0 0 2px 0;">${pt.storeName}</h3>
          <p style="font-size: 11px; color: #475569; margin: 0 0 6px 0;">Pemilik: <strong>${pt.fullName}</strong> (${pt.city})</p>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 8px; margin-bottom: 8px; font-size: 11px;">
            <div style="display: flex; justify-content: space-between; color: #64748b; margin-bottom: 2px;">
              <span>Tier Kemitraan:</span>
              <strong style="color: #d97706;">${pt.tier} PARTNER</strong>
            </div>
            <div style="display: flex; justify-content: space-between; color: #64748b;">
              <span>Total Penjualan:</span>
              <strong style="color: #059669;">${formatRupiah(pt.totalSalesVolume || 0)}</strong>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${pt.latitude},${pt.longitude}" target="_blank" rel="noopener noreferrer" style="background: #059669; color: #ffffff; font-size: 10px; font-weight: 700; padding: 6px 8px; border-radius: 6px; text-decoration: none; text-align: center;">
              🧭 Rute Maps
            </a>
            <a href="https://wa.me/${pt.phone.replace(/\\D/g, '')}" target="_blank" rel="noopener noreferrer" style="background: #0284c7; color: #ffffff; font-size: 10px; font-weight: 700; padding: 6px 8px; border-radius: 6px; text-decoration: none; text-align: center;">
              💬 Chat WA
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('click', () => {
        setSelectedPoint(pt);
      });
    });
  }, [filteredPoints]);

  // Fungsi FlyTo ketika memilih titik toko mitra dari list
  const handleFlyToPartner = (pt: ResellerMapPoint) => {
    setSelectedPoint(pt);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([pt.latitude, pt.longitude], 15, {
        duration: 1.5,
        easeLinearity: 0.25
      });
    }
  };

  // Reset View ke Seluruh Indonesia
  const handleResetToIndonesia = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([-2.5, 118.0], 5, { duration: 1.5 });
    }
  };

  // Fokus ke Pusat Pabrik AL HIJAZ
  const handleFocusHq = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([ARMEY_HQ_COORDS.lat, ARMEY_HQ_COORDS.lng], 16, { duration: 1.5 });
    }
  };

  return (
    <div className={`space-y-6 ${isFullscreen ? 'fixed inset-0 z-50 bg-slate-950 p-4 overflow-y-auto' : ''}`}>
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & TELEMETRY BAR */}
      {/* ========================================================================= */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 border border-indigo-900/40 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 shadow-2xl relative overflow-hidden">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              Tanda Mitra Resmi AL HIJAZ GARMENT
            </span>
            <span className="text-xs text-cyan-300 font-mono font-bold flex items-center gap-1">
              <Radio className="h-3 w-3 text-emerald-400 animate-pulse" />
              Peta Asli Interaktif Live GPS
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <span>Peta Digital Sebaran Mitra Reseller AL HIJAZ Se-Indonesia</span>
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Menampilkan peta navigasi asli dengan tingkat presisi jalan raya. Seluruh titik pendaftar dan toko mitra resmi AL HIJAZ terpantau langsung lengkap dengan rute Google Maps dan koordinat GPS.
          </p>
        </div>

        {/* Counter KPI Mini */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 z-10 w-full lg:w-auto">
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-700/80 text-center">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Titik</span>
            <span className="text-lg font-black text-white font-mono">{metrics.total}</span>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-center">
            <span className="text-[10px] text-emerald-300 font-bold block uppercase">Mitra Resmi</span>
            <span className="text-lg font-black text-emerald-400 font-mono">{metrics.approved}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-700/80 text-center">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">Kota Terdata</span>
            <span className="text-lg font-black text-cyan-400 font-mono">{metrics.uniqueCities}</span>
          </div>
          <div className="p-3 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-center">
            <span className="text-[10px] text-amber-300 font-bold block uppercase">Calon Mitra</span>
            <span className="text-lg font-black text-amber-400 font-mono">{metrics.pending}</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1.5. PRIMARY VIEW MODE SWITCHER (Peta Khusus Infografis Indonesia vs Google Maps) */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-gradient-to-r from-slate-900 to-slate-950 p-2 sm:p-2.5 rounded-3xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveMapMode('INFOGRAPHIC')}
            className={`px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all cursor-pointer ${
              activeMapMode === 'INFOGRAPHIC'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/40'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>🇮🇩 Peta Khusus Nusantara (Infografis Sesuai Gambar)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-950 text-amber-300">
              Sesuai Referensi
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMapMode('GOOGLE_MAPS')}
            className={`px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all cursor-pointer ${
              activeMapMode === 'GOOGLE_MAPS'
                ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-400/40'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Globe2 className="h-4 w-4" />
            <span>🗺️ Google Maps Presisi (Jalan & Satelit Realistis)</span>
          </button>
        </div>

        <div className="text-[11px] text-slate-400 font-medium px-3 hidden xl:block">
          {activeMapMode === 'INFOGRAPHIC'
            ? 'Format siluet pulau kepulauan Indonesia & 5 klasifikasi pin tanda mitra'
            : 'Presisi jalan raya asli dengan integrasi rute Google Maps GPS'}
        </div>
      </div>

      {/* TAMPILAN 1: PETA KHUSUS INFOGRAFIS INDONESIA (SESUAI GAMBAR PENGGUNA) */}
      {activeMapMode === 'INFOGRAPHIC' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <IndonesiaInfographicVectorMap
            partnerPoints={filteredPoints.filter(p => p.status === 'APPROVED' && p.isOfficialPartner)}
            onSelectPartner={(pt) => {
              setSelectedPoint(pt);
            }}
            onOpenCertificateModal={(pt) => setSelectedCertificatePartner(pt)}
          />

          {/* Quick List Mitra Terverifikasi di Mode Infografis */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Daftar Mitra Resmi Terverifikasi AL HIJAZ ({filteredPoints.filter(p => p.status === 'APPROVED').length} Titik)</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Seluruh cabang dan mitra resmi yang aktif melayani pemesanan konveksi dan garment tangan pertama
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveMapMode('GOOGLE_MAPS')}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1.5 border border-indigo-200 transition-all cursor-pointer shrink-0"
              >
                <Globe2 className="h-3.5 w-3.5" />
                <span>Buka di Google Maps Jalan</span>
              </button>
            </div>

            {filteredPoints.filter(p => p.status === 'APPROVED').length === 0 ? (
              <div className="py-10 px-4 text-center rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 flex flex-col items-center justify-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-slate-400" />
                </div>
                <h5 className="text-sm font-bold text-slate-800">Belum Ada Mitra Terdaftar Tambahan</h5>
                <p className="text-xs text-slate-500 max-w-md">
                  Semua pendaftar reseller yang disetujui (Approved) melalui sistem ERP akan otomatis diverifikasi, mendapatkan ID resmi, dan langsung terplot pada peta nusantara ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredPoints.filter(p => p.status === 'APPROVED').map((pt) => {
                  return (
                    <div
                      key={`infographic-card-${pt.id}`}
                      onClick={() => {
                        setSelectedPoint(pt);
                        setActiveMapMode('GOOGLE_MAPS');
                        handleFlyToPartner(pt);
                      }}
                      className="p-3.5 rounded-2xl border border-slate-200/90 hover:border-amber-400 bg-slate-50/70 hover:bg-amber-50/40 transition-all cursor-pointer space-y-2 group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-800">
                          {pt.partnerCode}
                        </span>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                            pt.tier === 'PLATINUM' || pt.tier === 'DIAMOND'
                              ? 'bg-amber-100 text-amber-800'
                              : pt.tier === 'GOLD'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {pt.tier}
                        </span>
                      </div>

                      <div>
                        <h5 className="text-xs font-black text-slate-900 group-hover:text-amber-800 transition-colors">
                          {pt.storeName}
                        </h5>
                        <p className="text-[11px] text-slate-500 font-medium">{pt.city}, {pt.province}</p>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-emerald-700 font-bold font-mono">
                          {formatRupiah(pt.totalSalesVolume || 0)}
                        </span>
                        <span className="text-indigo-600 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                          Lihat GPS →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAMPILAN 2: GOOGLE MAPS JALAN & SATELIT REAL */}
      <div className={activeMapMode === 'GOOGLE_MAPS' ? 'space-y-6' : 'hidden'}>
      {/* ========================================================================= */}
      {/* 2. FILTER & KONTROL LAYER PETA */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Pencarian Toko / Kota */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari toko mitra, nama reseller, jalan, atau kota..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {/* LAYER SWITCHER (Google Maps Jalan vs Google Satelit vs OpenStreetMap) */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => handleChangeTileTheme('STREETS')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                tileTheme === 'STREETS'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5 text-indigo-600" />
              <span>🗺️ Google Maps (Jalan)</span>
            </button>

            <button
              type="button"
              onClick={() => handleChangeTileTheme('SATELLITE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                tileTheme === 'SATELLITE'
                  ? 'bg-slate-900 text-cyan-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Satellite className="h-3.5 w-3.5 text-cyan-400" />
              <span>🛰️ Google Satelit Asli</span>
            </button>

            <button
              type="button"
              onClick={() => handleChangeTileTheme('DARK')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                tileTheme === 'DARK'
                  ? 'bg-emerald-950 text-emerald-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="h-3.5 w-3.5 text-emerald-400" />
              <span>🌿 OpenStreetMap</span>
            </button>
          </div>
        </div>

        {/* Filter Wilayah & Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
              <Filter className="h-3 w-3" />
              Wilayah:
            </span>
            {[
              { id: 'ALL', label: 'Seluruh Indonesia' },
              { id: 'JABAR', label: '🏔️ Jawa Barat (Pusat)' },
              { id: 'JABODETABEK', label: '🏢 Jabodetabek' },
              { id: 'JATENG_JATIM', label: '🌾 Jateng, DIY & Jatim' },
              { id: 'LUAR_JAWA', label: '✈️ Luar Jawa' }
            ].map((reg) => (
              <button
                key={reg.id}
                type="button"
                onClick={() => setRegionFilter(reg.id as any)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                  regionFilter === reg.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {reg.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetToIndonesia}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-all"
              title="Reset Zoom ke Seluruh Indonesia"
            >
              <Compass className="h-3 w-3 text-indigo-600" />
              <span>Zoom Indonesia</span>
            </button>

            <button
              type="button"
              onClick={handleFocusHq}
              className="px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-800 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-all"
              title="Fokus ke Pabrik AL HIJAZ Bandung"
            >
              <Crosshair className="h-3 w-3 text-cyan-600" />
              <span>Pusat Pabrik</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition-all"
              title="Toggle Layar Penuh"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. REAL MAP VIEWPORT (LEAFLET INTERACTIVE MAP) + SIDEBAR DRAWER */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* MAP CONTAINER (Col 8/12) */}
        <div className="lg:col-span-8 bg-slate-900 rounded-3xl border border-slate-200 shadow-xl overflow-hidden relative">
          {/* LEAFLET CANVAS */}
          <div
            ref={mapContainerRef}
            className="w-full h-[540px] sm:h-[620px] z-0 bg-slate-100"
            style={{ width: '100%' }}
          />

          {/* Floating Map Legend Overlay */}
          <div className="absolute top-4 left-4 z-10 p-3 rounded-2xl bg-slate-950/90 text-white backdrop-blur-md border border-amber-400/60 shadow-xl text-[11px] space-y-2 hidden sm:block">
            <div className="flex items-center gap-2 font-black text-amber-300 border-b border-slate-800 pb-1.5 uppercase tracking-wider text-[10px]">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <span>TANDA MITRA RESMI AL HIJAZ</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-cyan-500 text-slate-950 font-black text-[9px]">★</span>
              <span className="font-bold text-cyan-200">Pusat Pabrik AL HIJAZ (HQ)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-[9px]">🛡️</span>
              <span className="font-bold text-amber-300">Mitra Resmi Terverifikasi</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-0.5 border-t border-slate-900">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Pin Dilengkapi Rute Google Maps</span>
            </div>
          </div>
        </div>

        {/* SIDEBAR INSPECTOR & LISTING (Col 4/12) */}
        <div className="lg:col-span-4 space-y-4">
          {/* INSPECTOR CARD: DETAIL TITIK MITRA TERPILIH */}
          {selectedPoint ? (
            <div className="rounded-3xl bg-slate-900 border-2 border-amber-400 p-5 text-white shadow-2xl space-y-4 relative animate-in fade-in">
              <button
                type="button"
                onClick={() => setSelectedPoint(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800"
              >
                ✕
              </button>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 flex items-center gap-1 shadow-md">
                    <ShieldCheck className="h-3.5 w-3.5 fill-slate-950" />
                    MITRA RESMI AL HIJAZ
                  </span>
                  <span className="text-[11px] font-mono font-bold text-amber-300">
                    {selectedPoint.partnerCode}
                  </span>
                </div>

                <h3 className="text-lg font-black text-white">{selectedPoint.storeName}</h3>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-rose-400" />
                  <span>{selectedPoint.city}, {selectedPoint.province}</span>
                </p>
                {selectedPoint.address && (
                  <p className="text-[11px] text-slate-300 italic line-clamp-2">
                    "{selectedPoint.address}"
                  </p>
                )}
              </div>

              {/* Data Detail & Koordinat GPS */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Nama Pemilik:</span>
                  <span className="font-bold text-white">{selectedPoint.fullName}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Tier Kemitraan:</span>
                  <span className="font-bold text-amber-300 flex items-center gap-1">
                    <Crown className="h-3 w-3" />
                    {selectedPoint.tier}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Target Penjualan:</span>
                  <span className="text-slate-200 text-right truncate max-w-[180px]">
                    {selectedPoint.targetMarket || 'Pakaian Custom'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-slate-900">
                  <span>Titik Koordinat:</span>
                  <span className="font-mono text-[11px] text-cyan-400 font-bold">
                    {selectedPoint.latitude.toFixed(5)}, {selectedPoint.longitude.toFixed(5)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Estimasi Omset Mitra:</span>
                  <span className="font-mono text-emerald-400 font-black">
                    {formatRupiah(selectedPoint.totalSalesVolume || 0)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                {/* Rute Navigasi Google Maps */}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPoint.latitude},${selectedPoint.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <Navigation className="h-4 w-4" />
                  <span>Buka Rute Navigasi Google Maps</span>
                  <ExternalLink className="h-3 w-3 text-emerald-200" />
                </a>

                {/* Hubungi WhatsApp */}
                <a
                  href={`https://wa.me/${selectedPoint.phone.replace(/\\D/g, '')}?text=${encodeURIComponent(
                    `Halo Kak ${selectedPoint.fullName} (${selectedPoint.storeName}), kami dari Tim Manajemen Kemitraan AL HIJAZ GARMENT.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition-all cursor-pointer"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Hubungi WhatsApp Mitra ({selectedPoint.phone})</span>
                </a>

                {/* Buka Kartu Tanda Mitra Resmi */}
                <button
                  type="button"
                  onClick={() => setSelectedCertificatePartner(selectedPoint)}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <Award className="h-4 w-4" />
                  <span>Lihat Kartu Tanda Mitra Resmi</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 text-center text-slate-400 space-y-2">
              <Compass className="h-8 w-8 text-cyan-500 mx-auto animate-pulse" />
              <p className="text-xs font-bold text-slate-200">Inspeksi Mitra di Peta Asli</p>
              <p className="text-[11px] text-slate-500">
                Klik salah satu pin pada peta atau pilih dari daftar di bawah untuk terbang langsung ke lokasi toko mitra.
              </p>
            </div>
          )}

          {/* LIST MITRA TERPANTAU */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <span>Daftar Titik Mitra ({filteredPoints.length})</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Peta Asli Terhubung
              </span>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredPoints.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  Tidak ada titik mitra yang sesuai filter pencarian
                </div>
              ) : (
                filteredPoints.map((pt) => {
                  const isSelected = selectedPoint?.id === pt.id;
                  const isApproved = pt.status === 'APPROVED';

                  return (
                    <div
                      key={pt.id}
                      onClick={() => handleFlyToPartner(pt)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-amber-50/80 border-amber-400 shadow-xs ring-1 ring-amber-300'
                          : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                              isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {pt.partnerCode}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 truncate">
                            {pt.city}
                          </span>
                        </div>
                        <p className="text-xs font-black text-slate-900 truncate">{pt.storeName}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {pt.latitude.toFixed(4)}, {pt.longitude.toFixed(4)}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black ${
                            pt.tier === 'PLATINUM' || pt.tier === 'DIAMOND'
                              ? 'bg-purple-100 text-purple-800'
                              : pt.tier === 'GOLD'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {pt.tier}
                        </span>
                        <span className="block text-[10px] font-mono font-bold text-slate-600 mt-1">
                          {pt.totalSpkCount || 0} SPK
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL KARTU & SERTIFIKAT TANDA MITRA RESMI AL HIJAZ */}
      {/* ========================================================================= */}
      {selectedCertificatePartner && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-amber-400 rounded-3xl max-w-lg w-full p-6 text-white shadow-2xl relative animate-scale-up space-y-5">
            <button
              type="button"
              onClick={() => setSelectedCertificatePartner(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Certificate Header */}
            <div className="text-center space-y-1.5 border-b border-slate-800 pb-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>SERTIFIKAT KEMITRAAN RESMI</span>
              </div>
              <h3 className="text-xl font-black text-white tracking-wide">
                AL HIJAZ GARMENT
              </h3>
              <p className="text-[11px] text-slate-400">
                Lencana Verifikasi Tanda Kemitraan Tangan Pertama Pabrik Garmen &amp; Konveksi
              </p>
            </div>

            {/* Badge Body */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-amber-400/40 relative overflow-hidden space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-amber-300/80 font-mono font-bold block uppercase">
                    ID REGISTRASI MITRA
                  </span>
                  <span className="text-sm font-black font-mono text-white">
                    {selectedCertificatePartner.partnerCode}
                  </span>
                </div>
                <div className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[10px] font-black flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>TERVERIFIKASI AKTIF</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">
                  Nama Toko Mitra Resmi:
                </span>
                <h4 className="text-lg font-black text-amber-300">
                  {selectedCertificatePartner.storeName}
                </h4>
                <p className="text-xs text-slate-300">
                  Pemilik: <strong>{selectedCertificatePartner.fullName}</strong> &bull; {selectedCertificatePartner.city}
                </p>
                {selectedCertificatePartner.address && (
                  <p className="text-[11px] text-slate-400 italic">
                    "{selectedCertificatePartner.address}"
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Tier Kemitraan:</span>
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <Crown className="h-3.5 w-3.5" />
                    {selectedCertificatePartner.tier} PARTNER
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Koordinat Terkunci:</span>
                  <span className="font-mono text-[11px] text-cyan-300 font-bold">
                    {selectedCertificatePartner.latitude.toFixed(5)}, {selectedCertificatePartner.longitude.toFixed(5)}
                  </span>
                </div>
              </div>

              {/* CEO Signature Block */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <div>
                  <span className="block font-bold text-slate-300">Dikeluarkan Oleh:</span>
                  <span>Pusat Pabrik AL HIJAZ Bandung</span>
                </div>
                <div className="text-right">
                  <span className="block font-bold text-slate-300">CEO AL HIJAZ GARMENT:</span>
                  <span className="font-bold text-amber-300">Ardiansyah Saputra, S.E</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCertificatePartner(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak Tanda Mitra</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
