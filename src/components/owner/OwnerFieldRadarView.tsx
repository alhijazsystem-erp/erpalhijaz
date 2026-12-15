'use client';

import React, { useState, useEffect } from 'react';
import { 
  Navigation, 
  MapPin, 
  Users, 
  RefreshCw, 
  Clock, 
  Building2, 
  Truck, 
  ShoppingBag, 
  ExternalLink, 
  Search, 
  Filter, 
  Activity,
  Layers,
  Palette,
  ShieldCheck,
  Video,
  Sparkles
} from 'lucide-react';
import { UserRole } from '@/lib/types';

interface FieldLocation {
  id: string;
  employeeId: string;
  employeeName: string;
  division: string;
  position?: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  activityLabel?: string;
  timestamp: string;
  updatedAt: number;
  isInsideWorkshop?: boolean;
  hasLivePing?: boolean;
}

interface OwnerFieldRadarViewProps {
  currentRole: UserRole;
}

const DIVISION_TABS = [
  { id: 'all', label: 'Semua Tim' },
  { id: 'produksi', label: 'Produksi' },
  { id: 'purchasing', label: 'Purchasing' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'desain', label: 'Desain' },
  { id: 'admin', label: 'Admin / Finance' },
  { id: 'content', label: 'Konten' },
  { id: 'owner', label: 'Owner' },
];

export const OwnerFieldRadarView: React.FC<OwnerFieldRadarViewProps> = ({ currentRole }) => {
  const [locations, setLocations] = useState<FieldLocation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [selectedStaff, setSelectedStaff] = useState<FieldLocation | null>(null);

  const fetchLocations = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/field-tracking');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setLocations(json.data);
          if (json.data.length > 0 && !selectedStaff) {
            setSelectedStaff(json.data[0]);
          } else if (selectedStaff) {
            // Update selectedStaff dengan data terbaru
            const updated = json.data.find((d: FieldLocation) => d.employeeId === selectedStaff.employeeId);
            if (updated) setSelectedStaff(updated);
          }
        }
      }
    } catch (e) {
      console.warn('Gagal fetch GPS radar:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 25000); // Polling update setiap 25 detik
    return () => clearInterval(interval);
  }, []);

  const filteredLocations = locations.filter((loc) => {
    if (divisionFilter !== 'all') {
      const div = (loc.division || '').toLowerCase();
      const pos = (loc.position || '').toLowerCase();

      if (divisionFilter === 'shipping') {
        if (!div.includes('shipping') && !pos.includes('shipping') && !pos.includes('kurir')) return false;
      } else if (divisionFilter === 'purchasing') {
        if (!div.includes('purchasing') && !pos.includes('purchasing') && !pos.includes('bahan')) return false;
      } else if (divisionFilter === 'marketing') {
        if (!div.includes('marketing') && !pos.includes('marketing') && !pos.includes('sales')) return false;
      } else if (divisionFilter === 'produksi') {
        if (!div.includes('produksi') && !pos.includes('produksi')) return false;
      } else if (divisionFilter === 'desain') {
        if (!div.includes('desain') && !pos.includes('desain') && !pos.includes('grafis')) return false;
      } else if (divisionFilter === 'admin') {
        if (!div.includes('admin') && !pos.includes('admin') && !pos.includes('keuangan')) return false;
      } else if (divisionFilter === 'content') {
        if (!div.includes('content') && !pos.includes('konten') && !pos.includes('model')) return false;
      } else if (divisionFilter === 'owner') {
        if (!div.includes('owner') && !pos.includes('ceo') && !pos.includes('direktur')) return false;
      } else if (div !== divisionFilter) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        loc.employeeName.toLowerCase().includes(q) ||
        loc.division.toLowerCase().includes(q) ||
        (loc.position || '').toLowerCase().includes(q) ||
        (loc.activityLabel || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Hitung ringkasan
  const liveCount = locations.filter((l) => l.hasLivePing).length;
  const outsideCount = locations.filter((l) => l.hasLivePing && !l.isInsideWorkshop).length;
  const insideWorkshopCount = locations.filter((l) => l.isInsideWorkshop).length;

  return (
    <div className="space-y-6">
      {/* Header Banner Radar */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                <Navigation className="h-5 w-5 animate-pulse" />
              </span>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                  Radar Patroli GPS & Posisi Tim Lapangan
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs px-2.5 py-0.5 font-bold flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    Live Stealth Radar
                  </span>
                </h1>
                <p className="text-xs text-indigo-200">
                  Pemantauan posisi terkini kepala produksi, purchasing (belanja bahan), kurir shipping, sales marketing, dan seluruh staf AL HIJAZ
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchLocations}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Posisi</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Bar */}
        <div className="relative z-10 mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-indigo-900/60">
          <div className="bg-slate-800/70 rounded-xl p-3 border border-indigo-800/40">
            <div className="text-[11px] text-indigo-300 font-semibold flex items-center gap-1">
              <Users className="h-3 w-3" /> Total Karyawan
            </div>
            <div className="text-xl font-black text-white mt-0.5">
              {locations.length} <span className="text-xs text-indigo-300 font-normal">Staf</span>
            </div>
          </div>

          <div className="bg-slate-800/70 rounded-xl p-3 border border-indigo-800/40">
            <div className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
              <Activity className="h-3 w-3" /> GPS Aktif Live
            </div>
            <div className="text-xl font-black text-emerald-300 mt-0.5">
              {liveCount} <span className="text-xs text-slate-300 font-normal">Online</span>
            </div>
          </div>

          <div className="bg-slate-800/70 rounded-xl p-3 border border-indigo-800/40">
            <div className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
              <Truck className="h-3 w-3" /> Tugas Luar / Mobile
            </div>
            <div className="text-xl font-black text-amber-300 mt-0.5">
              {outsideCount} <span className="text-xs text-slate-300 font-normal">Karyawan</span>
            </div>
          </div>

          <div className="bg-slate-800/70 rounded-xl p-3 border border-indigo-800/40">
            <div className="text-[11px] text-purple-300 font-semibold flex items-center gap-1">
              <Building2 className="h-3 w-3" /> Area Workshop
            </div>
            <div className="text-xl font-black text-purple-300 mt-0.5">
              {insideWorkshopCount} <span className="text-xs text-slate-300 font-normal">Staf</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Daftar Karyawan & Peta Live */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Daftar Karyawan Lapangan (5 Kolom) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-indigo-600" />
                Daftar Staf Lapangan & Divisi ({filteredLocations.length})
              </h3>
            </div>

            {/* Filter & Search */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama karyawan, jabatan, divisi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* Tabs Divisi Lengkap */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {DIVISION_TABS.map((div) => {
                  const isActive = divisionFilter === div.id;
                  return (
                    <button
                      key={div.id}
                      type="button"
                      onClick={() => setDivisionFilter(div.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {div.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* List Karyawan */}
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredLocations.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <MapPin className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="font-bold">Tidak ada staf di kategori ini</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Silakan pilih tab &quot;Semua Tim&quot; untuk melihat seluruh karyawan AL HIJAZ.
                  </p>
                </div>
              ) : (
                filteredLocations.map((loc) => {
                  const isSelected = selectedStaff?.employeeId === loc.employeeId;
                  const minutesAgo = loc.updatedAt ? Math.round((Date.now() - loc.updatedAt) / 60000) : 999;

                  return (
                    <div
                      key={loc.id}
                      onClick={() => setSelectedStaff(loc)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-xs ring-1 ring-indigo-500'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-black text-slate-900 leading-snug">
                              {loc.employeeName}
                            </h4>
                            {loc.hasLivePing && (
                              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="GPS Online" />
                            )}
                          </div>
                          <p className="text-[10px] font-bold text-indigo-700">
                            {loc.position || `Divisi ${loc.division.toUpperCase()}`}
                          </p>
                        </div>

                        {/* Status Badge */}
                        {loc.hasLivePing ? (
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                            loc.isInsideWorkshop
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                          }`}>
                            {loc.isInsideWorkshop ? '🏢 Di Workshop' : '🛵 Tugas Luar'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
                            ⚪ Standby
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        <span className="truncate max-w-[200px] text-slate-600 font-medium">
                          📍 {loc.activityLabel || 'Standby Workshop'}
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-slate-400">
                          {loc.hasLivePing
                            ? minutesAgo <= 1 ? 'Baru saja' : `${minutesAgo} mnt lalu`
                            : 'Belum buka HP'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Peta Titik Posisi Terkini (7 Kolom) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-rose-600" />
                  Peta Titik Posisi Terkini
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedStaff 
                    ? `Memantau: ${selectedStaff.employeeName} (${selectedStaff.position || selectedStaff.division})`
                    : 'Pilih staf untuk melihat detail koordinat'}
                </p>
              </div>

              {selectedStaff && (
                <a
                  href={`https://www.google.com/maps?q=${selectedStaff.latitude},${selectedStaff.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Buka di Google Maps</span>
                </a>
              )}
            </div>

            {/* Tampilan Peta Interaktif / Embedded OpenStreetMap */}
            {selectedStaff ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden border border-slate-300 aspect-video bg-slate-100 shadow-inner">
                  <iframe
                    title="Live Location Map"
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    scrolling="no"
                    marginHeight={0}
                    marginWidth={0}
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedStaff.longitude - 0.01}%2C${selectedStaff.latitude - 0.01}%2C${selectedStaff.longitude + 0.01}%2C${selectedStaff.latitude + 0.01}&layer=mapnik&marker=${selectedStaff.latitude}%2C${selectedStaff.longitude}`}
                    className="w-full h-full"
                  />
                  <div className="absolute top-2 left-2 bg-slate-900/85 backdrop-blur-xs text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${selectedStaff.hasLivePing ? 'bg-emerald-400 animate-ping' : 'bg-slate-400'}`} />
                    <span>{selectedStaff.employeeName} ({selectedStaff.position || selectedStaff.division})</span>
                  </div>
                </div>

                {/* Detail Panel Kartu Koordinat */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Latitude</span>
                    <span className="font-mono font-bold text-slate-800">{selectedStaff.latitude.toFixed(5)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Longitude</span>
                    <span className="font-mono font-bold text-slate-800">{selectedStaff.longitude.toFixed(5)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Status Sinyal</span>
                    <span className={`font-mono font-bold ${selectedStaff.hasLivePing ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {selectedStaff.hasLivePing ? `Live GPS (±${selectedStaff.accuracy}m)` : 'Standby (Workshop)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Waktu Terakhir</span>
                    <span className="font-mono font-bold text-slate-700">
                      {selectedStaff.updatedAt
                        ? `${new Date(selectedStaff.updatedAt).toLocaleTimeString('id-ID')} WIB`
                        : 'Belum Aktif'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400 aspect-video flex flex-col items-center justify-center">
                <MapPin className="h-10 w-10 text-slate-300 mb-2" />
                <p className="text-xs font-bold text-slate-600">Pilih salah satu karyawan di sebelah kiri</p>
                <p className="text-[10px] text-slate-400 mt-1">Koordinat dan rute posisi akan langsung ditampilkan di peta</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
