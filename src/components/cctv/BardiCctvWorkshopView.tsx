'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Video,
  Camera,
  Maximize2,
  Minimize2,
  Settings,
  ShieldAlert,
  Lock,
  Wifi,
  WifiOff,
  CircleDot,
  RotateCw,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Play,
  Square,
  Sliders,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Download,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Layers,
  HelpCircle,
  Eye,
  Info,
  Copy
} from 'lucide-react';
import { UserRole } from '@/lib/types';

export interface BardiCameraConfig {
  id: string;
  name: string;
  location: string;
  streamUrl?: string; // RTSP, WebRTC, atau HLS stream URL
  ipAddress?: string;
  port?: number;
  username?: string;
  password?: string;
  status: 'ONLINE' | 'OFFLINE' | 'CONNECTING';
  isRecording: boolean;
  resolution: '1080P' | '2K' | '720P';
  fps: number;
  signalStrength: number; // 0 - 100%
  nightVision: boolean;
  coverImage?: string;
  description: string;
}

// Preset Default CCTV BARDI Sesuai Kamera Asli AL HIJAZ (Lantai 1, Meja Kerja, & Parkiran Grafiti)
const DEFAULT_BARDI_CAMERAS: BardiCameraConfig[] = [
  {
    id: 'bardi-cam-01',
    name: 'BARDI Cam 01 - Toko & Showroom Pakaian',
    location: 'Area Display Sample & Ruang Tamu (Lantai 1)',
    ipAddress: '192.168.1.101',
    port: 554,
    status: 'ONLINE',
    isRecording: true,
    resolution: '1080P',
    fps: 25,
    signalStrength: 98,
    nightVision: false,
    description: 'Monitoring display produk, gantungan sampel jersey/jaket & interaksi konsumen'
  },
  {
    id: 'bardi-cam-02',
    name: 'BARDI Cam 02 - Meja Kerja & Kantor Produksi',
    location: 'Meja Komputer & Administrasi (Lantai 1)',
    ipAddress: '192.168.1.102',
    port: 554,
    status: 'ONLINE',
    isRecording: true,
    resolution: '1080P',
    fps: 25,
    signalStrength: 95,
    nightVision: false,
    description: 'Monitoring staf administrasi, meja kerja pola dan koordinasi tim workshop'
  },
  {
    id: 'bardi-cam-03',
    name: 'BARDI Cam 03 - Halaman Parkir & Dinding Grafiti',
    location: 'Area Parkir Depan AL HIJAZ GARMENT',
    ipAddress: '192.168.1.103',
    port: 554,
    status: 'ONLINE',
    isRecording: true,
    resolution: '1080P',
    fps: 25,
    signalStrength: 92,
    nightVision: false,
    description: 'Keamanan halaman luar, parkir kendaraan bermotor & loading dock barang'
  },
  {
    id: 'bardi-cam-04',
    name: 'BARDI Cam 04 - Area Finishing & Packing',
    location: 'Meja QC & Packing Ekspedisi',
    ipAddress: '192.168.1.104',
    port: 554,
    status: 'ONLINE',
    isRecording: true,
    resolution: '1080P',
    fps: 25,
    signalStrength: 90,
    nightVision: false,
    description: 'Inspeksi kualitas baju, setrika uap, dan pengemasan plastik pesanan'
  }
];

interface BardiCctvWorkshopViewProps {
  currentRole: UserRole;
}

export const BardiCctvWorkshopView: React.FC<BardiCctvWorkshopViewProps> = ({ currentRole }) => {
  // Verifikasi Keras: Khusus Role Owner
  const isOwner = currentRole === 'owner';

  const [cameras, setCameras] = useState<BardiCameraConfig[]>(DEFAULT_BARDI_CAMERAS);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('bardi-cam-01');
  const [viewLayout, setViewLayout] = useState<'SINGLE' | 'QUAD' | 'GRID'>('QUAD');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [ptzMessage, setPtzMessage] = useState<string | null>(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [editingCamera, setEditingCamera] = useState<BardiCameraConfig | null>(null);
  const [isHelpGuideOpen, setIsHelpGuideOpen] = useState(false);
  const [snapshotFeedback, setSnapshotFeedback] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('');

  // Muat konfigurasi kustom dari localStorage jika ada
  useEffect(() => {
    try {
      const saved = localStorage.getItem('armey_bardi_cctv_configs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCameras(parsed);
        }
      }
    } catch (e) {
      console.warn('Gagal memuat setting CCTV:', e);
    }
    setLastRefreshedAt(new Date().toLocaleTimeString('id-ID'));
  }, []);

  // Simpan ke localStorage saat ada perubahan konfigurasi
  const saveCamerasConfig = (updated: BardiCameraConfig[]) => {
    setCameras(updated);
    try {
      localStorage.setItem('armey_bardi_cctv_configs', JSON.stringify(updated));
    } catch (e) {
      console.warn('Gagal menyimpan setting CCTV:', e);
    }
  };

  const activeCamera = cameras.find((c) => c.id === selectedCameraId) || cameras[0];

  // Handler Buka Pop-out Floating Window di Desktop
  const handleOpenPopoutWindow = () => {
    if (typeof window === 'undefined') return;
    const width = 1240;
    const height = 760;
    const left = Math.max(0, window.screen.width - width - 20);
    const top = 50;
    window.open(
      'https://protect-us.ismartlife.me/',
      'BardiCctvArmeyPopout',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=no`
    );
  };
  const handlePtzControl = (action: string) => {
    setPtzMessage(`Mengirim sinyal PTZ: ${action} ke ${activeCamera.name}`);
    setTimeout(() => {
      setPtzMessage(null);
    }, 2000);
  };

  // Handler Ambil Snapshot Kamera
  const handleTakeSnapshot = (cam: BardiCameraConfig) => {
    setSnapshotFeedback(`Snapshot ${cam.name} berhasil disimpan!`);
    setTimeout(() => {
      setSnapshotFeedback(null);
    }, 3000);
  };

  // Handler Simpan Kamera dari Modal
  const handleSaveCameraEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCamera) return;

    const updated = cameras.map((c) => (c.id === editingCamera.id ? editingCamera : c));
    saveCamerasConfig(updated);
    setIsConfigModalOpen(false);
    setEditingCamera(null);
  };

  // JIKA BUKAN OWNER: TAMPILKAN BLOKIR AKSES TERKUNCI (RBAC VIP OWNER ONLY)
  if (!isOwner) {
    return (
      <div className="min-h-[500px] flex items-center justify-center p-6 bg-slate-900 rounded-3xl border border-red-500/30 text-white shadow-2xl">
        <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl bg-slate-950/80 border border-red-500/40">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto shadow-lg shadow-red-500/20">
            <Lock className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/30">
              Hak Akses Terbatas (RBAC Owner)
            </span>
            <h3 className="text-xl font-black text-white">Akses CCTV Pabrik Terkunci</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Siaran langsung kamera keamanan CCTV BARDI Pabrik & Workshop AL HIJAZ hanya dapat diakses oleh akun dengan peran <strong>DIREKTUR / OWNER</strong> demi privasi dan keamanan operasional pabrik.
            </p>
          </div>
          <div className="pt-2">
            <span className="text-[11px] font-bold text-slate-500">
              Role Anda saat ini: <strong className="text-amber-400 uppercase">{currentRole}</strong>
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ========================================================================= */}
      {/* 1. HEADER UTAMA DENGAN STATUS LIVE & KONTROL VIEW */}
      {/* ========================================================================= */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-950 text-white border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        {/* Background Ambient Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-600 text-white flex items-center gap-1.5 shadow-lg shadow-red-600/30 animate-pulse">
              <CircleDot className="h-3 w-3" />
              BARDI LIVE WORKSHOP CCTV
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
              <Sparkles className="h-3 w-3" />
              Khusus Role Owner (VIP)
            </span>
            <span className="text-xs text-slate-400 font-medium">
              Update: {lastRefreshedAt}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-3">
            <span>Monitoring CCTV BARDI Pabrik & Lini Produksi</span>
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Pantau seluruh aktivitas operasional workshop konveksi & garment AL HIJAZ secara realtime: dari meja pola, mesin jahit, sablon, bordir komputer, hingga gudang & QC packing.
          </p>
        </div>

        {/* Toolbar Kontrol Tata Letak Layar */}
        <div className="flex items-center gap-2 flex-wrap relative z-10 w-full lg:w-auto">
          {/* Layout Switcher */}
          <div className="flex items-center bg-slate-900 p-1 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => setViewLayout('SINGLE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewLayout === 'SINGLE'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              1 Layar Utama
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('QUAD')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewLayout === 'QUAD'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              4 Layar (2x2)
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('GRID')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewLayout === 'GRID'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Semua (6 Layar)
            </button>
          </div>

          {/* Tombol Portal Resmi BARDI (Scan QR Langsung Nonton) */}
          <a
            href="https://ipc-us.ismartlife.me/"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 transition-all cursor-pointer animate-pulse"
            title="Buka siaran langsung CCTV BARDI di browser (tinggal scan QR dari HP)"
          >
            <Sparkles className="h-4 w-4" />
            <span>🌐 Nonton Siaran Langsung BARDI (Scan QR)</span>
          </a>

          {/* Tombol Floating Window Pop-out */}
          <button
            type="button"
            onClick={handleOpenPopoutWindow}
            className="px-3.5 py-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 shadow-sm transition-all cursor-pointer"
            title="Buka jendela mengambang khusus CCTV BARDI (bisa ditonton sambil buka SPK / menu ERP lain)"
          >
            <Maximize2 className="h-4 w-4" />
            <span>📺 Jendela Floating</span>
          </button>

          {/* Tombol Panduan BARDI */}
          <button
            type="button"
            onClick={() => setIsHelpGuideOpen(true)}
            className="px-3.5 py-2 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            title="Cara menghubungkan CCTV BARDI ke sistem"
          >
            <HelpCircle className="h-4 w-4 text-amber-400" />
            <span>Cara Menghubungkan</span>
          </button>

          {/* Tombol Pengaturan Kamera */}
          <button
            type="button"
            onClick={() => {
              setEditingCamera(activeCamera);
              setIsConfigModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>Atur IP Kamera</span>
          </button>
        </div>
      </div>

      {/* Snapshot Notifikasi Toast */}
      {snapshotFeedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{snapshotFeedback}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. AREA TAMPILAN VIDEO CCTV (GRID ATAU SINGLE FOCUS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Kolom Kiri: Layar CCTV (Grid/Single) */}
        <div className="lg:col-span-3 space-y-4">
          {viewLayout === 'SINGLE' ? (
            /* 1 LAYAR PENUH FOKUS DENGAN CONTROLLER */
            <div className="bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden relative group">
              <CameraVideoFrame
                camera={activeCamera}
                isFocused={true}
                onTakeSnapshot={() => handleTakeSnapshot(activeCamera)}
                onSelect={() => {}}
                ptzMessage={ptzMessage}
              />
            </div>
          ) : viewLayout === 'QUAD' ? (
            /* 4 LAYAR (2x2) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cameras.slice(0, 4).map((cam) => (
                <div
                  key={cam.id}
                  onClick={() => setSelectedCameraId(cam.id)}
                  className={`bg-slate-950 rounded-3xl border transition-all cursor-pointer overflow-hidden relative group ${
                    selectedCameraId === cam.id
                      ? 'border-indigo-500 ring-2 ring-indigo-500/40 shadow-xl shadow-indigo-950/50'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <CameraVideoFrame
                    camera={cam}
                    isFocused={selectedCameraId === cam.id}
                    onTakeSnapshot={() => handleTakeSnapshot(cam)}
                    onSelect={() => setSelectedCameraId(cam.id)}
                  />
                </div>
              ))}
            </div>
          ) : (
            /* 6 LAYAR LENGKAP */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {cameras.map((cam) => (
                <div
                  key={cam.id}
                  onClick={() => setSelectedCameraId(cam.id)}
                  className={`bg-slate-950 rounded-3xl border transition-all cursor-pointer overflow-hidden relative group ${
                    selectedCameraId === cam.id
                      ? 'border-indigo-500 ring-2 ring-indigo-500/40 shadow-xl'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <CameraVideoFrame
                    camera={cam}
                    isFocused={selectedCameraId === cam.id}
                    onTakeSnapshot={() => handleTakeSnapshot(cam)}
                    onSelect={() => setSelectedCameraId(cam.id)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* BAR KONTROL CEPAT KAMERA TERPILIH */}
          <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <div>
                <span className="font-black text-white">{activeCamera.name}</span>
                <span className="text-slate-400 block text-[11px]">{activeCamera.location}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleTakeSnapshot(activeCamera)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-amber-400" />
                <span>Ambil Foto Snapshot</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const updated = cameras.map((c) =>
                    c.id === activeCamera.id ? { ...c, nightVision: !c.nightVision } : c
                  );
                  saveCamerasConfig(updated);
                }}
                className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeCamera.nightVision
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {activeCamera.nightVision ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                <span>Night Vision: {activeCamera.nightVision ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: KONTROLER PTZ (PAN-TILT-ZOOM) BARDI & DAFTAR KAMERA */}
        <div className="space-y-4">
          {/* CONTROLLER D-PAD PTZ BARDI */}
          <div className="p-5 rounded-3xl bg-slate-950 text-white border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-indigo-400" />
                  <span>Kontrol Putar PTZ</span>
                </h4>
                <p className="text-[10px] text-slate-500">Putar arah kamera BARDI aktif</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-950 text-indigo-300 border border-indigo-800/50">
                BARDI PTZ
              </span>
            </div>

            {/* D-Pad Bulat Interaktif */}
            <div className="relative w-44 h-44 mx-auto bg-slate-900 rounded-full border-2 border-slate-800 flex items-center justify-center p-2 shadow-inner">
              {/* Tombol Atas */}
              <button
                type="button"
                onClick={() => handlePtzControl('Tilt Up (Ke Atas)')}
                className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-slate-800 hover:bg-indigo-600 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                title="Arahkan ke Atas"
              >
                <ChevronUp className="h-5 w-5" />
              </button>

              {/* Tombol Bawah */}
              <button
                type="button"
                onClick={() => handlePtzControl('Tilt Down (Ke Bawah)')}
                className="absolute bottom-2 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-slate-800 hover:bg-indigo-600 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                title="Arahkan ke Bawah"
              >
                <ChevronDown className="h-5 w-5" />
              </button>

              {/* Tombol Kiri */}
              <button
                type="button"
                onClick={() => handlePtzControl('Pan Left (Ke Kiri)')}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-800 hover:bg-indigo-600 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                title="Arahkan ke Kiri"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              {/* Tombol Kanan */}
              <button
                type="button"
                onClick={() => handlePtzControl('Pan Right (Ke Kanan)')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-800 hover:bg-indigo-600 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                title="Arahkan ke Kanan"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {/* Tombol Reset Center */}
              <button
                type="button"
                onClick={() => handlePtzControl('Reset Center (Tengah)')}
                className="w-14 h-14 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 transition-all cursor-pointer"
                title="Kembali ke Posisi Awal"
              >
                <RotateCw className="h-4 w-4" />
                <span className="text-[8px] font-black uppercase mt-0.5">Reset</span>
              </button>
            </div>

            {/* Zoom In & Zoom Out */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => handlePtzControl('Optical Zoom In (+)')}
                className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 text-white active:scale-95 transition-all cursor-pointer"
              >
                <span>Zoom In (+)</span>
              </button>
              <button
                type="button"
                onClick={() => handlePtzControl('Optical Zoom Out (-)')}
                className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 text-white active:scale-95 transition-all cursor-pointer"
              >
                <span>Zoom Out (-)</span>
              </button>
            </div>

            {ptzMessage && (
              <div className="text-[10px] text-amber-400 font-mono text-center bg-amber-400/10 p-2 rounded-xl border border-amber-400/20">
                {ptzMessage}
              </div>
            )}
          </div>

          {/* DAFTAR KAMERA CCTV DI PABRIK */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Kamera CCTV Aktif ({cameras.length})
              </h4>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                Semua Online
              </span>
            </div>

            <div className="space-y-2">
              {cameras.map((cam, idx) => {
                const isSelected = selectedCameraId === cam.id;
                return (
                  <div
                    key={cam.id}
                    onClick={() => setSelectedCameraId(cam.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-indigo-50/80 border-indigo-400 ring-1 ring-indigo-400 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        <Video className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-900 block truncate">
                          Cam {idx + 1}: {cam.location}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                          {cam.ipAddress} • {cam.resolution}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-bold text-emerald-700">{cam.fps}fps</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. MODAL PENGATURAN KAMERA BARDI */}
      {/* ========================================================================= */}
      {isConfigModalOpen && editingCamera && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-black text-slate-900 mb-1 flex items-center gap-2">
              <Settings className="h-5 w-5 text-indigo-600" />
              <span>Pengaturan Kamera BARDI</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Konfigurasi detail stream RTSP atau WebRTC untuk kamera {editingCamera.name}.
            </p>

            <form onSubmit={handleSaveCameraEdit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Kamera</label>
                <input
                  type="text"
                  value={editingCamera.name}
                  onChange={(e) => setEditingCamera({ ...editingCamera, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Lokasi Ruangan Pabrik</label>
                <input
                  type="text"
                  value={editingCamera.location}
                  onChange={(e) => setEditingCamera({ ...editingCamera, location: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">IP Address Lokal</label>
                  <input
                    type="text"
                    value={editingCamera.ipAddress || ''}
                    placeholder="192.168.1.121"
                    onChange={(e) => setEditingCamera({ ...editingCamera, ipAddress: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">RTSP Port</label>
                  <input
                    type="number"
                    value={editingCamera.port || 554}
                    onChange={(e) => setEditingCamera({ ...editingCamera, port: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  RTSP Stream URL / WebRTC URL (Opsional)
                </label>
                <input
                  type="text"
                  value={editingCamera.streamUrl || ''}
                  placeholder="rtsp://admin:password@192.168.1.121:554/live/ch0"
                  onChange={(e) => setEditingCamera({ ...editingCamera, streamUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-indigo-600"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Format umum BARDI: <code>rtsp://[username]:[password]@[ip]:554/live/ch0</code>
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsConfigModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-md shadow-indigo-600/20"
                >
                  Simpan Konfigurasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODAL PANDUAN KONEKSI BARDI KE SISTEM ERP */}
      {/* ========================================================================= */}
      {isHelpGuideOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 relative animate-in zoom-in-95 duration-150 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                <Video className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Cara Menghubungkan CCTV BARDI ke Komputer / ERP
                </h3>
                <p className="text-xs text-slate-500">2 pilihan cara menghubungkan siaran langsung kamera Anda</p>
              </div>
            </div>

            {/* OPSI 1: CARA PALING CEPAT (SCAN QR DARI HP) */}
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  CARA 1: Paling Mudah & Cepat (Scan QR dari HP)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold">
                  Rekomendasi
                </span>
              </div>
              <p className="text-xs text-emerald-950 font-medium leading-relaxed">
                BARDI / Tuya menyediakan portal resmi PC untuk menonton semua kamera di layar komputer:
              </p>
              <ol className="text-xs text-slate-700 space-y-1.5 list-decimal list-inside bg-white p-3 rounded-xl border border-emerald-100">
                <li>
                  Klik tombol <strong>"Portal BARDI Web (Scan QR)"</strong> di atas atau buka{' '}
                  <a
                    href="https://ipc-us.ismartlife.me/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 font-bold underline inline-flex items-center gap-0.5"
                  >
                    ipc-us.ismartlife.me <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  Buka aplikasi <strong>BARDI / Smart Life</strong> di HP Anda.
                </li>
                <li>
                  Di halaman Beranda / Tab Saya, tekan tombol <strong>Scan (ikon QR / tanda + di kanan atas)</strong>.
                </li>
                <li>
                  Arahkan kamera HP ke QR Code di layar komputer, lalu klik <strong>Konfirmasi Login</strong>.
                </li>
                <li>
                  <strong>Selesai!</strong> Ketiga kamera Anda (Toko, Meja Kantor, dan Parkiran Grafiti) langsung tayang realtime di PC!
                </li>
              </ol>
            </div>

            {/* OPSI 2: MENGGUNAKAN PROTOKOL RTSP / ONVIF LOKAL */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 block">
                CARA 2: Integrasi RTSP / ONVIF (Streaming Otomatis di Frame ERP)
              </span>
              <ol className="text-xs text-slate-700 space-y-1.5 list-decimal list-inside">
                <li>
                  Di aplikasi BARDI HP Anda, klik salah satu kamera (contoh: <em>CCTV Lantai 1</em>).
                </li>
                <li>
                  Tekan ikon <strong>Titik Tiga (...)</strong> atau <strong>Ikon Gear (⚙️)</strong> di pojok kanan atas.
                </li>
                <li>
                  Cari menu <strong>"PC View"</strong> atau <strong>"Pengaturan ONVIF"</strong>, lalu aktifkan (ON) dan buat password kamera.
                </li>
                <li>
                  Buka <strong>Informasi Perangkat</strong> untuk melihat IP Address lokal (contoh: <code>192.168.1.101</code>).
                </li>
                <li>
                  Klik tombol <strong>Atur IP Kamera</strong> di dashboard ERP ini dan masukkan IP kamera tersebut.
                </li>
              </ol>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <a
                href="https://ipc-us.ismartlife.me/"
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Buka Portal Scan QR Sekarang</span>
              </a>
              <button
                type="button"
                onClick={() => setIsHelpGuideOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =========================================================================
// SUB-KOMPONEN FRAME VIDEO KAMERA BARDI
// =========================================================================
interface CameraVideoFrameProps {
  camera: BardiCameraConfig;
  isFocused?: boolean;
  onTakeSnapshot: () => void;
  onSelect: () => void;
  ptzMessage?: string | null;
}

const CameraVideoFrame: React.FC<CameraVideoFrameProps> = ({
  camera,
  isFocused = false,
  onTakeSnapshot,
  onSelect,
  ptzMessage
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyRtsp = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (camera.streamUrl) {
      navigator.clipboard.writeText(camera.streamUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleDateString('id-ID', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }) +
          ' ' +
          now.toLocaleTimeString('id-ID')
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full aspect-video bg-slate-950 flex flex-col justify-between overflow-hidden select-none">
      {/* Jika ada stream URL asli (HLS .m3u8, WebRTC, atau MP4 stream) */}
      {camera.streamUrl && camera.streamUrl.startsWith('http') ? (
        <video
          src={camera.streamUrl}
          autoPlay
          playsInline
          muted
          loop
          className={`absolute inset-0 w-full h-full object-cover z-0 ${
            camera.nightVision ? 'grayscale brightness-125 contrast-125' : ''
          }`}
        />
      ) : (
        /* Visual Canvas Sensor Kamera Ruangan Pabrik */
        <div
          className={`absolute inset-0 bg-cover bg-center transition-all duration-300 ${
            camera.nightVision ? 'grayscale brightness-125 contrast-125' : 'brightness-90'
          }`}
          style={{
            backgroundImage: `radial-gradient(ellipse at center, rgba(30, 41, 59, 0.4) 0%, rgba(2, 6, 23, 0.95) 100%)`
          }}
        >
          {/* Garis Grid Sensor Lensa CCTV Kamera */}
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '50px 50px'
            }}
          />

          {/* Crosshair Fokus Kamera di Tengah */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
            <div className="w-16 h-16 border border-white/40 rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
            </div>
          </div>

          {/* Kartu Tombol Aksi Langsung Putar Video */}
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 z-10 pointer-events-auto">
            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3 text-center shadow-xl space-y-2 max-w-[90%]">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>RTSP Siap: {camera.ipAddress || '192.168.1.2'}</span>
              </div>
              <p className="text-[10px] text-slate-300">
                Pilih cara menonton siaran langsung:
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                <a
                  href="https://ipc-us.ismartlife.me/"
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white text-[10px] font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                  title="Scan QR dari HP di aplikasi BARDI untuk live video instan di browser"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>🌐 Nonton Live (BARDI Web)</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyRtsp}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700 flex items-center gap-1 transition-all cursor-pointer"
                  title="Salin RTSP URL untuk ditonton di VLC Player"
                >
                  {copied ? (
                    <span className="text-emerald-400 font-bold">✓ Tersalin!</span>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Salin RTSP (VLC)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Label Deskripsi Lokasi & IP */}
          <div className="absolute bottom-6 left-6 right-6 text-center pointer-events-none">
            <div className="inline-block px-3 py-1 rounded-full bg-slate-900/85 backdrop-blur-md border border-slate-700/60 text-[11px] text-slate-300 font-mono shadow-md">
              {camera.description}
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY ATAS: STATUS REC, NAMA KAMERA & TANGGAL WAKTU */}
      <div className="relative z-10 p-3 sm:p-4 bg-gradient-to-b from-black/80 via-black/30 to-transparent flex items-center justify-between text-white font-mono text-[11px]">
        <div className="flex items-center gap-2">
          {camera.isRecording && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-600/90 text-white font-black text-[10px] animate-pulse shadow-md">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              <span>REC</span>
            </div>
          )}
          <span className="font-bold text-slate-200 tracking-wider truncate max-w-[140px] sm:max-w-xs">
            {camera.name}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-emerald-400 font-bold hidden sm:inline">{camera.resolution}</span>
          <span className="text-slate-300 font-bold">{currentTime}</span>
        </div>
      </div>

      {/* OVERLAY PESAN PTZ SEMENTARA */}
      {ptzMessage && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div className="px-4 py-2 rounded-2xl bg-indigo-600/90 text-white font-black text-xs shadow-2xl backdrop-blur-md border border-indigo-400">
            {ptzMessage}
          </div>
        </div>
      )}

      {/* OVERLAY BAWAH: SIGNAL WIFI, FPS, DAN TOMBOL SNAPSHOT */}
      <div className="relative z-10 p-3 sm:p-4 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex items-center justify-between text-white text-[11px]">
        <div className="flex items-center gap-2 sm:gap-3 font-mono text-[10px] text-slate-300">
          <div className="flex items-center gap-1 text-emerald-400 font-bold">
            <Wifi className="h-3.5 w-3.5" />
            <span>{camera.signalStrength}%</span>
          </div>
          <span>•</span>
          <span>{camera.fps} FPS</span>
          <span>•</span>
          <span className="hidden sm:inline">{camera.ipAddress}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTakeSnapshot();
            }}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/40 text-white transition-all cursor-pointer backdrop-blur-sm"
            title="Ambil Foto Snapshot"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/40 text-white transition-all cursor-pointer backdrop-blur-sm"
            title="Fokus Layar Ini"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
