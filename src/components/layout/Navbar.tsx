'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { 
  Bell, 
  Search, 
  Sparkles, 
  Shirt, 
  UserCheck, 
  Plus, 
  QrCode,
  CheckCircle2,
  PhoneCall,
  Layers,
  ArrowRight,
  Download,
  ExternalLink,
  Camera,
  HeartHandshake,
  Calculator,
  PanelLeftClose,
  PanelLeftOpen,
  Truck,
  MessageSquare,
  Menu,
  Headphones,
  Music,
  Smartphone,
  LogOut,
  Upload,
  RotateCcw,
  X,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  ChevronDown
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { 
  ArmeyOfficialEmployee, 
  getOfficialEmployees, 
  getCurrentLoggedInEmployee,
  INITIAL_OFFICIAL_EMPLOYEES,
  updateEmployeeAvatar,
  syncOfficialEmployeesFromServer
} from '@/lib/officialEmployeesData';
import { PwaInstallModal } from '@/components/common/PwaInstallModal';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';
import { GlobalNotificationCenter } from '@/components/notifications/GlobalNotificationCenter';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  currentEmployee?: ArmeyOfficialEmployee;
  onSelectEmployee?: (employee: ArmeyOfficialEmployee) => void;
  onUpdateAvatar?: (newAvatarUrl: string) => void;
  onOpenNewOrder: () => void;
  onOpenBarcodeScanner: () => void;
  onOpenAttendance: () => void;
  onOpenSedekah?: () => void;
  onOpenFabricCalc?: () => void;
  onOpenShippingLabel?: () => void;
  onOpenWhatsAppGateway?: () => void;
  pendingTasksCount?: number;
  onOpenRelayPipeline?: () => void;
  onToggleSidebar?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleMobileMenu?: () => void;
  onLogout?: () => void;
  realtimeStatus?: 'connected' | 'connecting' | 'disconnected';
  isManualSyncing?: boolean;
  onFastSync?: () => void;
  orders?: any[];
  overtimeRequests?: any[];
  kasbonRequests?: any[];
  reimburseRequests?: any[];
  onNavigateToTab?: (tab: string) => void;
  onSelectOrder?: (order: any) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  currentEmployee,
  onSelectEmployee,
  onUpdateAvatar,
  onOpenNewOrder,
  onOpenBarcodeScanner,
  onOpenAttendance,
  onOpenSedekah,
  onOpenFabricCalc,
  onOpenShippingLabel,
  onOpenWhatsAppGateway,
  pendingTasksCount = 0,
  onOpenRelayPipeline,
  onToggleSidebar,
  isSidebarCollapsed = false,
  onToggleMobileMenu,
  onLogout,
  realtimeStatus = 'connected',
  isManualSyncing = false,
  onFastSync,
  orders = [],
  overtimeRequests = [],
  kasbonRequests = [],
  reimburseRequests = [],
  onNavigateToTab,
  onSelectOrder,
}) => {
  const [isLoginModalOpen, setIsLoginModalOpen] = React.useState(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = React.useState(false);
  const [loginUsername, setLoginUsername] = React.useState('');
  const [loginPassword, setLoginPassword] = React.useState('');
  const [loginError, setLoginError] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [selectedTargetEmployee, setSelectedTargetEmployee] = React.useState<ArmeyOfficialEmployee | null>(null);
  const passwordInputRef = React.useRef<HTMLInputElement | null>(null);
  const [officialEmployees, setOfficialEmployees] = React.useState<ArmeyOfficialEmployee[]>(() => getOfficialEmployees());
  const [searchQuery, setSearchQuery] = React.useState('');

  // Dropdown Profil User Popover State & Ref
  const [isProfileMenuOpen, setIsProfileMenuOpen] = React.useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = React.useState(false);
  const profileMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!isLogoutConfirmOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLogoutConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLogoutConfirmOpen]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Listener untuk membuka panduan pasang PWA dari menu Sidebar
  React.useEffect(() => {
    const handleOpenPwa = () => setIsPwaModalOpen(true);
    window.addEventListener('armey_open_pwa_modal', handleOpenPwa);
    return () => window.removeEventListener('armey_open_pwa_modal', handleOpenPwa);
  }, []);

  // Ganti Foto Profil State & Refs
  const [isAvatarModalOpen, setIsAvatarModalOpen] = React.useState(false);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [isAvatarCameraActive, setIsAvatarCameraActive] = React.useState(false);
  const [avatarCameraError, setAvatarCameraError] = React.useState<string | null>(null);
  const [isSavingAvatar, setIsSavingAvatar] = React.useState(false);

  const avatarVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const avatarStreamRef = React.useRef<MediaStream | null>(null);
  const avatarFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const stopAvatarCamera = React.useCallback(() => {
    if (avatarStreamRef.current) {
      avatarStreamRef.current.getTracks().forEach((track) => track.stop());
      avatarStreamRef.current = null;
    }
    if (avatarVideoRef.current) {
      avatarVideoRef.current.srcObject = null;
    }
    setIsAvatarCameraActive(false);
  }, []);

  const startAvatarCamera = async () => {
    setAvatarCameraError(null);
    try {
      stopAvatarCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      avatarStreamRef.current = stream;
      if (avatarVideoRef.current) {
        avatarVideoRef.current.srcObject = stream;
        avatarVideoRef.current.play().catch(() => {});
      }
      setIsAvatarCameraActive(true);
    } catch (err: any) {
      console.error('Camera access error:', err);
      setAvatarCameraError('Kamera tidak dapat diakses atau izin ditolak. Silakan gunakan tombol unggah foto dari file.');
    }
  };

  const captureAvatarCamera = () => {
    if (!avatarVideoRef.current) return;
    const video = avatarVideoRef.current;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const size = Math.min(vw, vh);
    const startX = (vw - size) / 2;
    const startY = (vh - size) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, startX, startY, size, size, 0, 0, 256, 256);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      setAvatarPreview(dataUrl);
      stopAvatarCamera();
    }
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (JPG, PNG, WebP)!');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const img = new Image();
        img.onload = () => {
          const size = Math.min(img.width, img.height);
          const startX = (img.width - size) / 2;
          const startY = (img.height - size) / 2;
          const canvas = document.createElement('canvas');
          canvas.width = 256;
          canvas.height = 256;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, startX, startY, size, size, 0, 0, 256, 256);
            const optimized = canvas.toDataURL('image/jpeg', 0.82);
            setAvatarPreview(optimized);
          } else {
            setAvatarPreview(reader.result as string);
          }
          stopAvatarCamera();
        };
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAvatar = async () => {
    if (!avatarPreview || !activeUser) return;
    setIsSavingAvatar(true);
    try {
      await updateEmployeeAvatar(activeUser.id, avatarPreview);
      if (onUpdateAvatar) {
        onUpdateAvatar(avatarPreview);
      }
      stopAvatarCamera();
      setIsAvatarModalOpen(false);
      setAvatarPreview(null);
      alert('✓ Foto profil divisi berhasil diperbarui dan tersimpan permanen!');
    } catch (err) {
      console.error('Failed to update avatar:', err);
      alert('Gagal menyimpan foto profil.');
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const handleCloseAvatarModal = () => {
    stopAvatarCamera();
    setAvatarPreview(null);
    setAvatarCameraError(null);
    setIsAvatarModalOpen(false);
  };

  React.useEffect(() => {
    const handleUpdate = () => {
      setOfficialEmployees(getOfficialEmployees());
    };
    handleUpdate();
    syncOfficialEmployeesFromServer().then((fresh) => {
      if (fresh && fresh.length > 0) {
        setOfficialEmployees(fresh);
      }
    });

    window.addEventListener('armey-employees-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('armey-employees-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [isLoginModalOpen]);

  const activeUser = currentEmployee || getCurrentLoggedInEmployee(currentRole);

  const handleSelectEmployeeForLogin = (emp: ArmeyOfficialEmployee) => {
    setSelectedTargetEmployee(emp);
    setLoginUsername(emp.username);
    setLoginPassword('');
    setLoginError('');
    setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 120);
  };

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const trimmedUser = loginUsername.trim().toLowerCase();
    const trimmedPass = loginPassword.trim();

    if (!trimmedUser) {
      setLoginError('Silakan pilih salah satu akun divisi di bawah atau masukkan username!');
      return;
    }
    if (!trimmedPass) {
      setLoginError('Wajib memasukkan password untuk masuk ke divisi ini demi keamanan data!');
      passwordInputRef.current?.focus();
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'password',
          username: trimmedUser,
          password: trimmedPass,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.success && json?.employee) {
        const found = json.employee;
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem('armey_session_authenticated', 'true');
            sessionStorage.setItem('armey_authenticated_employee_id', found.id);
            sessionStorage.setItem('armey_auth_division', found.division);
          } catch (err) {
            console.warn(err);
          }
        }
        if (onSelectEmployee) {
          onSelectEmployee(found);
        } else {
          onRoleChange(found.division);
        }
        setIsLoginModalOpen(false);
        setLoginUsername('');
        setLoginPassword('');
        setSelectedTargetEmployee(null);
      } else {
        setLoginError(
          json?.message || `Password salah untuk akun @${trimmedUser}! Akses divisi ditolak demi keamanan data.`
        );
        passwordInputRef.current?.focus();
      }
    } catch (err) {
      console.error('Login error:', err);
      setLoginError('Gagal masuk. Silakan coba kembali.');
    }
  };
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 sm:px-4 md:px-6 backdrop-blur-md">
      {/* Brand & Sidebar Collapse / Mobile Toggle */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
        {/* Mobile Hamburger Toggle (HP) */}
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleMobileMenu();
            }}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            title="Buka Menu Lengkap ERP"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        {/* Desktop Sidebar Toggle (PC/Tablet) */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`hidden md:flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer shrink-0 ${
              isSidebarCollapsed
                ? 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100/80'
                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
            title={isSidebarCollapsed ? 'Buka Menu Sidebar (Tampilkan Navigasi)' : 'Slide Sidebar ke Kiri (Perluas Tampilan Layar)'}
          >
            {isSidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}

        <div className="hidden sm:block h-5 w-px bg-slate-200/90" />

        {/* Logo Resmi ALHIJAZ & Identitas ERP */}
        <div className="flex items-center gap-2 sm:gap-3 select-none min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/alhijaz-logo.png"
            alt="ALHIJAZ — Menebarkan Keanggunan"
            className="h-6 sm:h-10 w-auto object-contain shrink-0"
          />
          <div className="hidden sm:block h-6 w-px bg-slate-200/90 shrink-0" />
          <div className="hidden sm:flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-bold tracking-tight text-slate-900">
                GARMENT
              </span>
              <span className="inline-flex items-center rounded-md bg-orange-50 border border-orange-200 px-1.5 py-0.5 text-[10.5px] font-bold text-orange-700 uppercase tracking-wider leading-none">
                ERP
              </span>
            </div>
            <span className="text-xs font-normal text-slate-500 leading-none mt-1 truncate">
              Sistem Manajemen Produksi &amp; Bisnis
            </span>
          </div>
        </div>
      </div>

      {/* Sisi Kanan: Toolbar Terpadu Sejajar */}
      <div className="flex items-center justify-end gap-1 sm:gap-2 shrink-0">
        {/* Tombol Utama: + Order Baru */}
        <button
          onClick={onOpenNewOrder}
          className="h-8 sm:h-9 flex items-center gap-1 sm:gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-2 sm:px-4 text-xs sm:text-sm font-semibold shadow-2xs transition-all cursor-pointer active:scale-[0.98] shrink-0"
          title="Buat Order / SPK Baru"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white shrink-0" />
          <span className="sm:hidden">Order</span>
          <span className="hidden sm:inline">Order Baru</span>
        </button>

        {/* Indikator Status Cloud Sync & Fast-Sync Manual Button */}
        <button
          onClick={onFastSync}
          disabled={isManualSyncing}
          className={`h-8 sm:h-9 flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 rounded-xl border text-xs font-medium transition-all cursor-pointer shrink-0 ${
            realtimeStatus === 'connected'
              ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-emerald-300'
              : realtimeStatus === 'connecting'
              ? 'bg-amber-50/80 border-amber-200 text-amber-800 hover:bg-amber-100/80'
              : 'bg-rose-50/80 border-rose-200 text-rose-800 hover:bg-rose-100/80'
          }`}
          title={
            realtimeStatus === 'connected'
              ? 'Terhubung Cloud Realtime. Klik untuk sinkronisasi manual.'
              : realtimeStatus === 'connecting'
              ? 'Sedang menghubungkan ke server realtime... Klik untuk coba lagi.'
              : 'Terputus dari cloud realtime. Klik untuk sinkronisasi sekarang.'
          }
        >
          <span
            className={`flex h-2 w-2 rounded-full shrink-0 ${
              realtimeStatus === 'connected'
                ? 'bg-emerald-500 ring-3 ring-emerald-500/20'
                : realtimeStatus === 'connecting'
                ? 'bg-amber-500 ring-3 ring-amber-500/20'
                : 'bg-rose-500 ring-3 ring-rose-500/20'
            }`}
          />
          <span className="hidden sm:inline text-xs font-medium text-slate-700">
            {realtimeStatus === 'connected' ? 'Live Cloud' : realtimeStatus === 'connecting' ? 'Menghubungkan...' : 'Offline'}
          </span>
          <RotateCcw className={`h-3.5 w-3.5 shrink-0 text-slate-400 ${isManualSyncing ? 'animate-spin text-emerald-600' : ''}`} />
        </button>

        {/* Pemutar Musik Kerja Santai (Ikon Minimalis) */}
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('armey_open_music_player'));
            }
          }}
          className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          title="Musik Kerja Santai"
        >
          <Headphones className="h-4 w-4" />
        </button>

        {/* Pusat Notifikasi Realtime (Pengajuan HRD, Deadline, Estafet & ACC Desain) */}
        <GlobalNotificationCenter
          currentRole={currentRole}
          currentEmployee={currentEmployee}
          orders={orders}
          overtimeRequests={overtimeRequests}
          kasbonRequests={kasbonRequests}
          reimburseRequests={reimburseRequests}
          onNavigateToTab={onNavigateToTab}
          onSelectOrder={onSelectOrder}
        />

        <div className="hidden sm:block h-5 w-px bg-slate-200/90 mx-0.5" />

        {/* Profil Pengguna Terpadu (Single Dropdown Popover) */}
        <div className="relative shrink-0" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="h-8 sm:h-9 flex items-center gap-1 sm:gap-2 pl-1 pr-1.5 sm:pl-1.5 sm:pr-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer group select-none"
            title="Menu Akun & Profil"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
              alt={activeUser?.fullName || 'User Avatar'}
              className="h-6 w-6 rounded-full object-cover ring-1 ring-slate-200 group-hover:ring-orange-500 transition-all shrink-0"
            />
            <div className="text-left hidden md:flex flex-col justify-center min-w-0">
              <p className="text-xs font-semibold text-slate-800 leading-none truncate max-w-[165px]">
                {activeUser ? activeUser.fullName : 'Pengguna Sistem'}
              </p>
              <p className="text-[10px] text-slate-500 font-medium leading-none capitalize mt-0.5 truncate max-w-[165px]">
                {currentRole === 'owner' ? 'Owner / Direktur' : currentRole.replace('_', ' ')}
              </p>
            </div>
            <ChevronDown className={`h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 transition-transform duration-200 shrink-0 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Popover Dropdown Menu */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Header Info Akun */}
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center gap-3">
                <img
                  src={activeUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                  alt={activeUser?.fullName || 'User'}
                  className="h-10 w-10 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {activeUser ? activeUser.fullName : 'Pengguna Sistem'}
                  </p>
                  <span className="inline-block text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.2 rounded mt-0.5 capitalize">
                    {currentRole === 'owner' ? 'Direktur / Owner' : `Divisi ${currentRole.replace('_', ' ')}`}
                  </span>
                </div>
              </div>

              {/* Menu Aksi */}
              <div className="p-1 space-y-0.5 text-xs font-medium text-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    setAvatarPreview(null);
                    setIsAvatarCameraActive(false);
                    setAvatarCameraError(null);
                    setIsAvatarModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <Camera className="h-4 w-4 text-slate-500" />
                  <span>Ganti Foto Profil</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    setIsLoginModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-slate-500" />
                  <span>Ganti Akun / Pindah Divisi</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onOpenAttendance();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <span>Absensi Face ID (Maps)</span>
                </button>

                <div className="border-t border-slate-100 my-1" />

                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setIsLogoutConfirmOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer font-semibold"
                  >
                    <LogOut className="h-4 w-4 text-rose-500" />
                    <span>Keluar (Logout Akun)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL: PWA INSTALL GUIDE UNTUK ANDROID, IPHONE & PC */}
      <PwaInstallModal isOpen={isPwaModalOpen} onClose={() => setIsPwaModalOpen(false)} />

      {/* MODAL: LOGIN / GANTI AKUN KARYAWAN RESMI AL HIJAZ (NON-CUTOFF & BERSIH) */}
      {isLoginModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsLoginModalOpen(false)}
        >
          <div 
            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. FIXED HEADER */}
            <div className="shrink-0 p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white relative">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase tracking-wider border border-indigo-400/30">
                      ERP Authentication & Workstation
                    </span>
                    <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white mt-1">
                    Ganti Akun & Divisi Kerja
                  </h3>
                  <p className="text-xs text-slate-300">
                    Beralih stasiun kerja atau masuk dengan hak akses resmi masing-masing divisi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(false)}
                  className="rounded-xl p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 text-base font-bold"
                  title="Tutup Modal"
                >
                  ✕
                </button>
              </div>

              {/* SECURITY NOTICE BADGE */}
              <div className="mt-3.5 p-2 rounded-2xl bg-slate-800/80 border border-slate-700/60 text-xs flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="text-slate-200 text-[11px] leading-tight">
                  <b>Akses Terproteksi RBAC:</b> Perpindahan stasiun divisi wajib memverifikasi <b>Username & Password</b> resmi masing-masing karyawan.
                </span>
              </div>
            </div>

            {/* 2. SCROLLABLE BODY (Strictly Password-Protected) */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4 bg-slate-50/60">
              {/* Form Input Kredensial Resmi */}
              <form onSubmit={handleManualLogin} className="space-y-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-xl bg-indigo-50 text-indigo-700">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-slate-900 block">
                        Verifikasi Akun Divisi
                      </span>
                      <p className="text-[10px] text-slate-500">
                        Pilih kartu akun di bawah atau ketik username, lalu masukkan password.
                      </p>
                    </div>
                  </div>
                  {selectedTargetEmployee && (
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200">
                      <img 
                        src={selectedTargetEmployee.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} 
                        alt="Avatar" 
                        className="h-4 w-4 rounded-full object-cover"
                      />
                      <span className="text-[10px] font-bold text-indigo-900">
                        {selectedTargetEmployee.fullName}
                      </span>
                    </div>
                  )}
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                    
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Username ERP Divisi:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: owner_alhijaz, produksi_alhijaz"
                      value={loginUsername}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLoginUsername(val);
                        const match = officialEmployees.find(u => u.username.toLowerCase() === val.toLowerCase().trim());
                        setSelectedTargetEmployee(match || null);
                      }}
                      className="w-full font-mono rounded-xl border border-slate-300 p-2.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Password Resmi:
                    </label>
                    <div className="relative">
                      <input
                        ref={passwordInputRef}
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Masukkan password akun"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full font-mono rounded-xl border border-slate-300 p-2.5 pr-10 text-xs bg-white text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <span className="text-[10px] text-amber-700 flex items-center gap-1 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>Password wajib diverifikasi demi keamanan data operasional.</span>
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs shadow-md cursor-pointer transition-all flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Verifikasi & Masuk Divisi</span>
                  </button>
                </div>
              </form>

              {/* Pemilih Akun Cepat (Klik untuk mengisi username & fokus ke password) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Pilih Akun Divisi Tujuan:
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Klik kartu untuk memilih akun (wajib isi password)
                  </span>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari divisi, nama karyawan, atau jabatan (contoh: bambang, potong, jahit)..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-slate-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold p-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Employee Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {officialEmployees
                    .filter((emp) => {
                      if (!emp || !emp.id) return false;
                      if (!searchQuery.trim()) return true;
                      const q = searchQuery.toLowerCase().trim();
                      const isOwnerKeyword = q.includes('owner') || q.includes('direktur') || q.includes('ceo') || q.includes('bos') || q.includes('pimpinan');
                      if (isOwnerKeyword && emp.division === 'owner') return true;

                      const name = (emp.fullName || (emp as any).name || '').toLowerCase();
                      const div = (emp.division || (emp as any).role || '').toLowerCase();
                      const pos = (emp.position || '').toLowerCase();
                      const user = (emp.username || '').toLowerCase();

                      return name.includes(q) || div.includes(q) || pos.includes(q) || user.includes(q);
                    })
                    .map((emp) => {
                      if (!emp || !emp.id) return null;
                      const isCurrentActive = activeUser?.id === emp.id;
                      const isSelected = selectedTargetEmployee?.id === emp.id || loginUsername.toLowerCase().trim() === emp.username.toLowerCase();
                      const isOwner = emp.division === 'owner';
                      const empName = emp.fullName || (emp as any).name || 'Staff Al Hijaz';
                      const empPos = emp.position || 'Staf Operasional';
                      const empDiv = (emp.division === 'purchasing' || emp.division === 'shipping') 
                        ? 'Purchasing & Shipping' 
                        : (emp.division || (emp as any).role || 'operasional');
                      const empUser = emp.username || emp.id;

                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => handleSelectEmployeeForLogin(emp)}
                          className={`group relative flex items-center gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/90 shadow-sm ring-2 ring-indigo-500/30'
                              : isOwner
                              ? 'border-amber-300 bg-amber-50/50 hover:border-amber-400 hover:bg-amber-50/80 shadow-2xs'
                              : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/80 hover:shadow-2xs'
                          }`}
                        >
                          <div className="relative shrink-0">
                            <img
                              src={emp.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80'}
                              alt={empName}
                              className={`h-11 w-11 rounded-full object-cover border-2 transition-transform group-hover:scale-105 ${
                                isOwner ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200'
                              }`}
                            />
                            {isOwner && (
                              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-xs border border-white" title="Owner / Direktur Utama">
                                <UserCheck className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-black text-xs block truncate transition-colors ${
                                isOwner ? 'text-amber-950 group-hover:text-amber-800' : 'text-slate-900 group-hover:text-indigo-900'
                              }`}>
                                {empName}
                              </span>
                            </div>
                            <p className={`text-[10px] truncate leading-tight mt-0.5 ${
                              isOwner ? 'text-amber-800/80 font-medium' : 'text-slate-500'
                            }`}>
                              {empPos}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${
                                isOwner
                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                  : 'bg-indigo-100 text-indigo-800 border-indigo-200/60'
                              }`}>
                                {isOwner ? (
                                  <>
                                    <UserCheck className="h-3 w-3 text-amber-700" />
                                    <span>DIREKSI / OWNER</span>
                                  </>
                                ) : (
                                  <span>Divisi {empDiv}</span>
                                )}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                @{empUser}
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-1">
                            {isCurrentActive && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-black border border-emerald-300">
                                Aktif
                              </span>
                            )}
                            <span className="text-slate-400 group-hover:text-indigo-600 font-bold text-xs">
                              {isSelected ? '✓' : '→'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Referensi Kredensial untuk Pengujian Internal */}
              <div className="bg-slate-100/90 rounded-2xl p-3 border border-slate-200 space-y-1.5 text-xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  ℹ️ Format Kredensial ERP:
                </span>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Setiap akun divisi memiliki username format <code className="bg-white px-1 py-0.5 rounded border border-slate-300 font-mono">nama_divisi</code> dan dilindungi password masing-masing akun. Masukkan password dengan benar untuk beralih stasiun kerja.
                </p>
              </div>
            </div>

            {/* 3. FIXED FOOTER */}
            <div className="shrink-0 p-3 sm:p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-600 w-full sm:w-auto">
                <span className="text-[11px] font-bold text-slate-400">Akun Aktif:</span>
                {activeUser && (
                  <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200">
                    <img
                      src={activeUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                      alt={activeUser.fullName || (activeUser as any).name || 'Pengguna'}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    <span className="font-bold text-slate-900 text-xs truncate max-w-[130px] sm:max-w-[180px]">
                      {activeUser.fullName || (activeUser as any).name || 'Pengguna'}
                    </span>
                    <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      {(activeUser.division === 'purchasing' || activeUser.division === 'shipping') 
                        ? 'Purchasing & Shipping' 
                        : (activeUser.division || (activeUser as any).role || 'Divisi')}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsLoginModalOpen(false)}
                className="w-full sm:w-auto px-5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
              >
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL GANTI FOTO PROFIL KARYAWAN */}
      {isAvatarModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-600/30 border border-indigo-400/30 text-indigo-300">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black">Ganti Foto Profil Karyawan</h3>
                  <p className="text-[11px] text-slate-300">
                    {activeUser ? activeUser.fullName : 'Pengguna'} &bull; {(currentRole === 'purchasing' || currentRole === 'shipping') ? 'DIVISI PURCHASING & SHIPPING' : `Divisi ${currentRole.toUpperCase()}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseAvatarModal}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              {/* Photo Preview Centerpiece */}
              <div className="flex flex-col items-center justify-center text-center">
                <div className="relative group">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-indigo-500 shadow-xl bg-slate-100 flex items-center justify-center">
                    <img
                      src={avatarPreview || activeUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                      alt="Preview Foto Profil"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {avatarPreview && (
                    <span className="absolute bottom-1 right-1 bg-emerald-600 text-white p-1.5 rounded-full shadow-md border-2 border-white" title="Foto Baru Siap Disimpan">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-2 font-medium">
                  {avatarPreview ? 'Preview foto baru (siap disimpan)' : 'Foto profil saat ini'}
                </p>
              </div>

              {/* Live Camera Viewfinder when camera active */}
              <div className={`space-y-2 ${isAvatarCameraActive ? 'block' : 'hidden'}`}>
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video border-2 border-indigo-500 shadow-inner flex items-center justify-center">
                  <video
                    ref={avatarVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  <div className="absolute top-2 left-2 bg-rose-600/90 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                    KAMERA AKTIF
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={captureAvatarCamera}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
                  >
                    <Camera className="h-4 w-4" />
                    Ambil Foto Sekarang (Snap)
                  </button>
                  <button
                    type="button"
                    onClick={stopAvatarCamera}
                    className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer transition-all"
                  >
                    Batal Kamera
                  </button>
                </div>
              </div>

              {avatarCameraError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {avatarCameraError}
                </div>
              )}

              {/* Upload & Camera Buttons */}
              {!isAvatarCameraActive && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="file"
                    ref={avatarFileInputRef}
                    accept="image/*"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarFileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 text-indigo-900 font-bold text-xs cursor-pointer transition-all hover:border-indigo-400"
                  >
                    <Upload className="h-4 w-4 text-indigo-600" />
                    <span>Unggah dari File</span>
                  </button>

                  <button
                    type="button"
                    onClick={startAvatarCamera}
                    className="flex items-center justify-center gap-2 p-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs shadow-xs cursor-pointer transition-all hover:border-slate-300"
                  >
                    <Camera className="h-4 w-4 text-emerald-600" />
                    <span>Ambil Lewat Kamera</span>
                  </button>
                </div>
              )}

              {avatarPreview && !isAvatarCameraActive && (
                <div className="flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setAvatarPreview(null)}
                    className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Kembalikan ke Foto Semula
                  </button>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCloseAvatarModal}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveAvatar}
                disabled={!avatarPreview || isSavingAvatar}
                className={`px-5 py-2 rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer ${
                  avatarPreview && !isSavingAvatar
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isSavingAvatar ? 'Menyimpan...' : 'Simpan Foto Profil'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG KONFIRMASI LOGOUT (PORTAL KE BODY AGAR TIDAK TERPOTONG BACKDROP-BLUR HEADER) */}
      {isLogoutConfirmOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setIsLogoutConfirmOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="navbar-logout-dialog-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
                  <LogOut className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 id="navbar-logout-dialog-title" className="text-sm font-bold text-slate-900">
                    Konfirmasi Logout
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Apakah Anda yakin ingin keluar dari sesi akun ERP ini? Anda perlu login kembali untuk mengakses dashboard.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsLogoutConfirmOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsLogoutConfirmOpen(false);
                    if (onLogout) onLogout();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Ya, Logout
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
};
