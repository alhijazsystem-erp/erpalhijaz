'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Footer } from '@/components/layout/Footer';
import { 
  Shirt, 
  Palette, 
  Scissors, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Camera, 
  Upload, 
  Search, 
  Phone, 
  FileText, 
  Printer, 
  ChevronRight, 
  LogOut, 
  Send, 
  Maximize2, 
  X, 
  Layers, 
  TrendingUp, 
  Coins, 
  Building2, 
  ShieldCheck,
  Truck,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { uploadFileToServer } from '@/lib/uploadService';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { INITIAL_PRODUCTION_PARTNERS, MakloonTaskItem } from '@/lib/partnerData';

interface TaskViewItem {
  task: MakloonTaskItem;
  orderInfo: {
    orderId: string;
    spkNumber: string;
    productType: string;
    fabricType: string;
    fabricColor: string;
    sleeveType?: string;
    totalQty: number;
    sizes: { size: string; qty: number }[];
    deadline: string;
    mockupUrl?: string;
    designPlacements?: any;
    notes?: string;
    customerMasked: string;
    orderDate?: string;
    orderStatus: string;
  };
}

export const PartnerPortalClient: React.FC = () => {
  const [phoneInput, setPhoneInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [authenticatedPhone, setAuthenticatedPhone] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlPhone = urlParams.get('phone');
      const urlToken = urlParams.get('token');
      if (urlPhone) return urlPhone;
      if (urlToken) return `token:${urlToken}`;
      return localStorage.getItem('armey_partner_auth_phone') || '';
    }
    return '';
  });

  const [partnerInfo, setPartnerInfo] = useState<any>(null);
  const [tasks, setTasks] = useState<TaskViewItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'COMPLETED' | 'INVOICES'>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State Detail SPK
  const [selectedTaskView, setSelectedTaskView] = useState<TaskViewItem | null>(null);
  const [previewMockupUrl, setPreviewMockupUrl] = useState<string | null>(null);

  // Modal Upload Bukti Sampel
  const [isUploadingSample, setIsUploadingSample] = useState(false);
  const [sampleFile, setSampleFile] = useState<File | null>(null);
  const [sampleNotes, setSampleNotes] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);

  // Load Data Tugas Mitra
  const fetchTasks = async (query: string) => {
    setIsLoading(true);
    try {
      let url = '/api/mitra?';
      if (query.startsWith('token:')) {
        url += `token=${encodeURIComponent(query.replace('token:', ''))}`;
      } else {
        url += `phone=${encodeURIComponent(query)}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setPartnerInfo(data.partner);
        setTasks(data.tasks || []);
      }
    } catch (err) {
      console.error('Gagal mengambil data mitra:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authenticatedPhone) {
      fetchTasks(authenticatedPhone);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_partner_auth_phone', authenticatedPhone);
      }
    }
  }, [authenticatedPhone]);

  // Handler Login Form
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phoneInput.trim();
    if (!clean) return;
    setAuthenticatedPhone(clean);
  };

  const handleDemoLogin = (p: typeof INITIAL_PRODUCTION_PARTNERS[0]) => {
    setAuthenticatedPhone(p.phone);
  };

  const handleLogout = () => {
    setAuthenticatedPhone('');
    setPartnerInfo(null);
    setTasks([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('armey_partner_auth_phone');
    }
  };

  // Handler Aksi Mitra
  const handleConfirmReceive = async (taskItem: TaskViewItem) => {
    if (!confirm(`Konfirmasi bahan kain untuk ${taskItem.orderInfo.spkNumber} telah tiba di workshop Anda?`)) return;
    try {
      const res = await fetch('/api/mitra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm_receive',
          orderId: taskItem.orderInfo.orderId,
          taskId: taskItem.task.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('✅ Konfirmasi berhasil! Tim AL HIJAZ telah menerima sinyal bahwa bahan sudah Anda terima.');
        fetchTasks(authenticatedPhone);
        if (selectedTaskView) {
          setSelectedTaskView(prev => prev ? {
            ...prev,
            task: { ...prev.task, status: 'RECEIVED_BY_PARTNER', receivedAt: new Date().toISOString() }
          } : null);
        }
      }
    } catch (e: any) {
      alert(`Gagal: ${e.message}`);
    }
  };

  const handleUploadSampleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskView || !sampleFile) {
      alert('Pilih foto sampel proofing terlebih dahulu!');
      return;
    }

    setUploadLoading(true);
    try {
      const up = await uploadFileToServer(sampleFile, 'proofs');
      if (!up.success) throw new Error(up.error || 'Gagal unggah foto sampel');

      const res = await fetch('/api/mitra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload_sample',
          orderId: selectedTaskView.orderInfo.orderId,
          taskId: selectedTaskView.task.id,
          proofPhotoUrl: up.url,
          proofNotes: sampleNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('📸 Foto sampel berhasil diunggah! Tim Desain & QC AL HIJAZ akan segera memeriksa hasil fisik.');
        setIsUploadingSample(false);
        setSampleFile(null);
        setSampleNotes('');
        fetchTasks(authenticatedPhone);
      }
    } catch (err: any) {
      alert(`Gagal: ${err.message}`);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleCompleteTask = async (taskItem: TaskViewItem) => {
    if (!confirm(`Tandai pengerjaan ${taskItem.orderInfo.spkNumber} telah SELESAI dan dikirim balik ke workshop AL HIJAZ?`)) return;
    try {
      const res = await fetch('/api/mitra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete_task',
          orderId: taskItem.orderInfo.orderId,
          taskId: taskItem.task.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('🚚 Pengerjaan berhasil ditandai selesai! Terima kasih atas kerjasamanya.');
        fetchTasks(authenticatedPhone);
        if (selectedTaskView) {
          setSelectedTaskView(prev => prev ? {
            ...prev,
            task: { ...prev.task, status: 'COMPLETED_DELIVERED', completedAt: new Date().toISOString() }
          } : null);
        }
      }
    } catch (e: any) {
      alert(`Gagal: ${e.message}`);
    }
  };

  // Filter Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const isCompleted = ['QC_ACCEPTED', 'REJECTED'].includes(t.task.status);
      if (activeTab === 'ACTIVE' && isCompleted) return false;
      if (activeTab === 'COMPLETED' && !isCompleted) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSpk = t.orderInfo.spkNumber.toLowerCase().includes(q);
        const matchProd = t.orderInfo.productType.toLowerCase().includes(q);
        const matchFabric = t.orderInfo.fabricType.toLowerCase().includes(q);
        return matchSpk || matchProd || matchFabric;
      }
      return true;
    });
  }, [tasks, activeTab, searchQuery]);

  // Metrics
  const metrics = useMemo(() => {
    const activeList = tasks.filter(t => !['QC_ACCEPTED', 'REJECTED'].includes(t.task.status));
    const completedList = tasks.filter(t => t.task.status === 'QC_ACCEPTED');
    const totalActiveQty = activeList.reduce((acc, curr) => acc + (curr.task.totalQty || 0), 0);
    const totalActiveCost = activeList.reduce((acc, curr) => acc + (curr.task.totalCost || 0), 0);
    const totalPaidCost = completedList
      .filter(t => t.task.paymentStatus === 'PAID')
      .reduce((acc, curr) => acc + (curr.task.totalCost || 0), 0);
    const totalPendingPayout = completedList
      .filter(t => t.task.paymentStatus !== 'PAID')
      .reduce((acc, curr) => acc + (curr.task.totalCost || 0), 0);

    return {
      activeCount: activeList.length,
      completedCount: completedList.length,
      totalActiveQty,
      totalActiveCost,
      totalPaidCost,
      totalPendingPayout,
    };
  }, [tasks]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & BRANDING                                                  */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-amber-400 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Shirt className="h-5 w-5 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base sm:text-lg tracking-tight text-white">
                  AL HIJAZ GARMENT
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-400/30">
                  Portal Mitra
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Garment Apparel OS &bull; Lembar Kerja & Progres Makloon Produksi
              </p>
            </div>
          </div>

          {authenticatedPhone && (
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="text-right hidden sm:block">
                <span className="text-xs font-bold text-white block truncate max-w-[180px]">
                  {partnerInfo?.name || 'Mitra Produksi'}
                </span>
                <span className="text-[10px] text-indigo-400 font-mono">
                  {partnerInfo?.phone || authenticatedPhone}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border border-slate-700 hover:border-rose-800 transition-all text-xs font-bold cursor-pointer"
                title="Keluar Akun Mitra"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ganti Akun</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. BODY CONTENT                                                           */}
      {/* ========================================================================= */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">

        {/* JIKA BELUM LOGIN / BELUM TERDETEKSI */}
        {!authenticatedPhone ? (
          <div className="max-w-md mx-auto my-12 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-1">
                <Layers className="h-8 w-8" />
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Portal Mitra Produksi AL HIJAZ
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                Akses lembar SPK digital, mockup HD, panduan ukuran, dan laporkan progres pengerjaan maklon Anda langsung ke workshop pusat.
              </p>
            </div>

            {/* Form Login No. WA */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Masukkan Nomor WhatsApp Mitra</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 08122334455"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 font-mono"
                  />
                  <p className="text-[10px] text-slate-500">
                    Masukkan nomor WhatsApp yang telah didaftarkan oleh tim AL HIJAZ.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg shadow-indigo-600/30 transition-all active:scale-95 cursor-pointer"
                >
                  <span>Masuk ke Lembar Kerja Mitra</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Quick Demo Test Logins */}
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 block text-center uppercase tracking-wider">
                  Atau Coba Akun Demo Mitra:
                </span>
                <div className="space-y-1.5">
                  {INITIAL_PRODUCTION_PARTNERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleDemoLogin(p)}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-950/70 hover:bg-indigo-950/30 border border-slate-800 hover:border-indigo-600 text-xs text-left transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {p.category === 'SABLON_DTF' && <Palette className="h-4 w-4 text-orange-400 shrink-0" />}
                        {p.category === 'BORDIR_KOMPUTER' && <Shirt className="h-4 w-4 text-indigo-400 shrink-0" />}
                        {p.category === 'CMT_JAHIT' && <Scissors className="h-4 w-4 text-emerald-400 shrink-0" />}
                        <div className="min-w-0">
                          <span className="font-bold text-slate-200 block truncate group-hover:text-white">
                            {p.name}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">{p.phone}</span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-600 group-hover:text-indigo-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* JIKA SUDAH AUTHENTICATED */
          <div className="space-y-6">

            {/* Dashboard Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/50 to-slate-900 border border-slate-800 p-5 sm:p-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {partnerInfo?.category === 'SABLON_DTF' ? 'Mitra Sablon' : partnerInfo?.category === 'BORDIR_KOMPUTER' ? 'Mitra Bordir' : 'Mitra Jahit CMT'}
                    </span>
                    <span className="text-xs text-slate-400">&bull;</span>
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> Mitra Resmi Terverifikasi
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {partnerInfo?.name || 'Workshop Mitra Produksi'}
                  </h1>
                  <p className="text-xs text-slate-400">
                    PIC: <b className="text-slate-200">{partnerInfo?.picName || 'Penanggung Jawab'}</b> &bull; No. WA: <span className="font-mono text-slate-300">{partnerInfo?.phone || authenticatedPhone}</span>
                  </p>
                </div>

                {/* Quick Refresh */}
                <button
                  type="button"
                  onClick={() => fetchTasks(authenticatedPhone)}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all cursor-pointer self-start sm:self-auto"
                >
                  <Sparkles className={`h-3.5 w-3.5 text-amber-400 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>{isLoading ? 'Menyinkron...' : 'Perbarui Status'}</span>
                </button>
              </div>

              {/* Metrik Statistik Mitra */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800/80">
                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                    SPK Berjalan
                  </span>
                  <span className="text-xl sm:text-2xl font-black font-mono text-amber-400">
                    {metrics.activeCount} <span className="text-xs font-normal text-slate-400">SPK</span>
                  </span>
                </div>

                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                    Total Volume
                  </span>
                  <span className="text-xl sm:text-2xl font-black font-mono text-indigo-300">
                    {metrics.totalActiveQty} <span className="text-xs font-normal text-slate-400">Pcs</span>
                  </span>
                </div>

                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                    Nilai Maklon Berjalan
                  </span>
                  <span className="text-lg sm:text-xl font-black font-mono text-emerald-400 truncate block">
                    {formatRupiah(metrics.totalActiveCost)}
                  </span>
                </div>

                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                    Selesai & Lolos QC
                  </span>
                  <span className="text-xl sm:text-2xl font-black font-mono text-white">
                    {metrics.completedCount} <span className="text-xs font-normal text-slate-400">SPK</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Tabs Navigasi & Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('ACTIVE')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    activeTab === 'ACTIVE'
                      ? 'bg-indigo-600 text-white shadow-xs font-black'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Tugas Berjalan ({metrics.activeCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('COMPLETED')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    activeTab === 'COMPLETED'
                      ? 'bg-indigo-600 text-white shadow-xs font-black'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Riwayat Selesai ({metrics.completedCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('INVOICES')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    activeTab === 'INVOICES'
                      ? 'bg-indigo-600 text-white shadow-xs font-black'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5 text-amber-400" />
                  <span>Rekap Keuangan</span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Cari SPK atau produk..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 w-full sm:w-60"
                />
              </div>
            </div>

            {/* TAB 1 & 2: DAFTAR KARTU TUGAS SPK */}
            {activeTab !== 'INVOICES' && (
              <div className="space-y-3">
                {filteredTasks.length === 0 ? (
                  <div className="p-12 text-center rounded-3xl bg-slate-900/40 border border-slate-800/80 space-y-3">
                    <div className="inline-flex p-3 rounded-full bg-slate-800/80 text-slate-500">
                      <Shirt className="h-6 w-6" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-300">
                      Tidak Ada SPK {activeTab === 'ACTIVE' ? 'Aktif Saat Ini' : 'Riwayat Selesai'}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {activeTab === 'ACTIVE'
                        ? 'Belum ada penugasan maklon baru dari workshop AL HIJAZ untuk nomor WhatsApp ini.'
                        : 'Belum ada riwayat pesanan yang telah selesai dan lolos QC.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredTasks.map((item) => {
                      const { task, orderInfo } = item;
                      const isPendingReceive = task.status === 'PENDING_DELIVERY';
                      const isReceived = task.status === 'RECEIVED_BY_PARTNER' || task.status === 'IN_PROGRESS';
                      const isProofing = task.status === 'PROOFING_SENT';
                      const isDelivered = task.status === 'COMPLETED_DELIVERED';
                      const isAccepted = task.status === 'QC_ACCEPTED';

                      return (
                        <div
                          key={task.id}
                          className="bg-slate-900 rounded-3xl border border-slate-800 hover:border-slate-700 p-4 sm:p-5 shadow-xl space-y-4 transition-all flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            {/* Card Header: SPK Number & Status Badge */}
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-sm font-black text-indigo-400">
                                    {orderInfo.spkNumber}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                                    {orderInfo.totalQty} Pcs
                                  </span>
                                </div>
                                <h3 className="text-sm font-black text-white mt-1">
                                  {orderInfo.productType}
                                </h3>
                              </div>

                              {/* Status Badge */}
                              <div className="shrink-0 text-right">
                                {isPendingReceive && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                                    <Clock className="h-3 w-3" /> Menunggu Bahan
                                  </span>
                                )}
                                {isReceived && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-300 border border-blue-500/30">
                                    <Scissors className="h-3 w-3" /> Sedang Dikerjakan
                                  </span>
                                )}
                                {isProofing && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-300 border border-purple-500/30">
                                    <Camera className="h-3 w-3" /> Sampel Diunggah
                                  </span>
                                )}
                                {isDelivered && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-500/10 text-orange-300 border border-orange-500/30">
                                    <Truck className="h-3 w-3" /> Menunggu QC
                                  </span>
                                )}
                                {isAccepted && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                                    <CheckCircle2 className="h-3 w-3" /> Lolos QC AL HIJAZ
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Info Bahan & Spesifikasi */}
                            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-1.5">
                              <div className="flex justify-between text-slate-400">
                                <span>Bahan / Kain:</span>
                                <span className="font-bold text-slate-200">{orderInfo.fabricType} ({orderInfo.fabricColor})</span>
                              </div>
                              <div className="flex justify-between text-slate-400">
                                <span>Target Deadline:</span>
                                <span className="font-bold text-amber-400 font-mono">{orderInfo.deadline}</span>
                              </div>
                              <div className="flex justify-between text-slate-400">
                                <span>Ongkos Maklon:</span>
                                <span className="font-bold text-emerald-400 font-mono">
                                  {formatRupiah(task.totalCost)} ({formatRupiah(task.ratePerUnit)}/pcs)
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Tombol Aksi di Kartu */}
                          <div className="space-y-2 pt-2 border-t border-slate-800/80">
                            {/* Tombol Utama Interaktif Berdasarkan Status */}
                            {isPendingReceive && (
                              <button
                                type="button"
                                onClick={() => handleConfirmReceive(item)}
                                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Konfirmasi Bahan Telah Diterima</span>
                              </button>
                            )}

                            {isReceived && (
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTaskView(item);
                                    setIsUploadingSample(true);
                                  }}
                                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                                >
                                  <Camera className="h-3.5 w-3.5" />
                                  <span>Unggah Sampel</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCompleteTask(item)}
                                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                                >
                                  <Truck className="h-3.5 w-3.5" />
                                  <span>Selesai & Kirim</span>
                                </button>
                              </div>
                            )}

                            {isProofing && (
                              <button
                                type="button"
                                onClick={() => handleCompleteTask(item)}
                                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                <span>Sampel Oke &rarr; Tandai Selesai Dikirim</span>
                              </button>
                            )}

                            {/* Tombol Lihat Detail Lembar SPK */}
                            <button
                              type="button"
                              onClick={() => setSelectedTaskView(item)}
                              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5 text-indigo-400" />
                              <span>Lihat Mockup HD & Lembar Kerja SPK</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: REKAP KEUANGAN & PEMBAYARAN */}
            {activeTab === 'INVOICES' && (
              <div className="space-y-4">
                <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div>
                      <h3 className="text-base font-black text-white">
                        Rekapitulasi Tagihan & Pencairan Ongkos Maklon
                      </h3>
                      <p className="text-xs text-slate-400">
                        Daftar hak pembayaran atas pekerjaan yang telah diserahkan ke AL HIJAZ GARMENT.
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                        <tr>
                          <th className="p-3">No. SPK</th>
                          <th className="p-3">Produk</th>
                          <th className="p-3">Kategori</th>
                          <th className="p-3 text-right">Qty</th>
                          <th className="p-3 text-right">Tarif</th>
                          <th className="p-3 text-right">Total Tagihan</th>
                          <th className="p-3 text-center">Status Bayar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {tasks.map(({ task, orderInfo }) => (
                          <tr key={task.id} className="hover:bg-slate-800/40">
                            <td className="p-3 font-bold text-indigo-400">{orderInfo.spkNumber}</td>
                            <td className="p-3 font-sans text-slate-200">{orderInfo.productType}</td>
                            <td className="p-3 font-sans text-slate-400">{task.category}</td>
                            <td className="p-3 text-right">{task.totalQty}</td>
                            <td className="p-3 text-right">{formatRupiah(task.ratePerUnit)}</td>
                            <td className="p-3 text-right font-black text-emerald-400">{formatRupiah(task.totalCost)}</td>
                            <td className="p-3 text-center">
                              {task.paymentStatus === 'PAID' ? (
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  LUNAS / CAIR
                                </span>
                              ) : task.status === 'QC_ACCEPTED' ? (
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  SIAP DITRANSFER
                                </span>
                              ) : (
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-800 text-slate-400">
                                  PROSES KERJA
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

      </main>

      {/* ========================================================================= */}
      {/* 3. MODAL DETAIL LEMBAR KERJA SPK MITRA                                    */}
      {/* ========================================================================= */}
      {selectedTaskView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6 my-auto max-h-[92vh] overflow-y-auto scrollbar-thin">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-base font-black text-indigo-400">
                    {selectedTaskView.orderInfo.spkNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Kategori: {selectedTaskView.task.category}
                  </span>
                </div>
                <h2 className="text-lg font-black text-white mt-1">
                  {selectedTaskView.orderInfo.productType} ({selectedTaskView.orderInfo.totalQty} Pcs)
                </h2>
                <p className="text-xs text-slate-400">
                  Konsumen: <span className="text-slate-300 font-bold">{selectedTaskView.orderInfo.customerMasked}</span> &bull; Target Selesai: <span className="text-amber-400 font-mono font-bold">{selectedTaskView.orderInfo.deadline}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTaskView(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mockup Preview Visual */}
            {selectedTaskView.orderInfo.mockupUrl && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Palette className="h-4 w-4 text-amber-400" />
                  <span>Visual Mockup & Desain Acuan</span>
                </span>
                <div className="relative rounded-2xl bg-slate-950 border border-slate-800 p-2 overflow-hidden flex items-center justify-center max-h-72">
                  <img
                    src={selectedTaskView.orderInfo.mockupUrl}
                    alt="Mockup SPK"
                    className="max-h-68 object-contain rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewMockupUrl(selectedTaskView.orderInfo.mockupUrl || null)}
                    className="absolute bottom-4 right-4 p-2 rounded-xl bg-slate-900/90 hover:bg-indigo-600 text-white border border-slate-700 transition-all cursor-pointer shadow-lg"
                    title="Perbesar Resolusi HD"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Rincian Ukuran / Size Breakdown */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Scissors className="h-4 w-4 text-indigo-400" />
                <span>Rincian Pembagian Ukuran (Size Breakdown)</span>
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {selectedTaskView.orderInfo.sizes.map((s, idx) => (
                  <div key={idx} className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[11px] font-bold text-slate-400 block uppercase">
                      Size {s.size}
                    </span>
                    <span className="text-lg font-black font-mono text-white">
                      {s.qty} <span className="text-[10px] font-normal text-slate-400">Pcs</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spesifikasi Kain & Catatan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  Spesifikasi Kain & Warna
                </span>
                <p className="font-bold text-white text-sm">
                  {selectedTaskView.orderInfo.fabricType}
                </p>
                <p className="text-slate-400">
                  Warna Bahan: <b className="text-slate-200">{selectedTaskView.orderInfo.fabricColor}</b>
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  Nilai Ongkos Maklon
                </span>
                <p className="font-bold text-emerald-400 font-mono text-sm">
                  {formatRupiah(selectedTaskView.task.totalCost)}
                </p>
                <p className="text-slate-400">
                  Tarif Satuan: <span className="font-mono text-slate-300">{formatRupiah(selectedTaskView.task.ratePerUnit)}</span> / pcs
                </p>
              </div>
            </div>

            {/* Instruksi Khusus */}
            {selectedTaskView.orderInfo.notes && (
              <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-900/30 text-xs space-y-1">
                <span className="font-bold text-amber-300 block">Catatan Instruksi dari AL HIJAZ:</span>
                <p className="text-amber-100/90 leading-relaxed">
                  {selectedTaskView.orderInfo.notes}
                </p>
              </div>
            )}

            {/* Foto Bukti Sampel Jika Sudah Diunggah */}
            {selectedTaskView.task.proofPhotoUrl && (
              <div className="p-3.5 rounded-2xl bg-purple-950/20 border border-purple-900/30 text-xs space-y-2">
                <span className="font-bold text-purple-300 block">Foto Sampel Proofing yang Diunggah:</span>
                <img
                  src={selectedTaskView.task.proofPhotoUrl}
                  alt="Bukti Sampel"
                  className="max-h-48 rounded-xl object-contain bg-slate-950 p-1 border border-slate-800"
                />
                {selectedTaskView.task.proofNotes && (
                  <p className="text-purple-200 italic">"{selectedTaskView.task.proofNotes}"</p>
                )}
              </div>
            )}

            {/* Footer Modal */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-xs text-slate-500 font-mono">
                ID Task: {selectedTaskView.task.id}
              </span>
              <button
                type="button"
                onClick={() => setSelectedTaskView(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                Tutup Lembar Kerja
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODAL UNGGAH SAMPEL PROOFING                                           */}
      {/* ========================================================================= */}
      {isUploadingSample && selectedTaskView && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-purple-400" />
                <h3 className="text-sm font-black text-white">Unggah Sampel Proofing</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadingSample(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSampleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Pilih Foto Sampel (Kamera / Galeri HP)</label>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  required
                  onChange={(e) => setSampleFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-600 file:text-white hover:file:bg-purple-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Catatan Sampel untuk AL HIJAZ</label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Sablon proofing 1 pcs sudah di-press, mohon dicek warna dan posisinya."
                  value={sampleNotes}
                  onChange={(e) => setSampleNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUploadingSample(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploadLoading}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadLoading ? 'Mengunggah...' : 'Kirim Foto Sampel'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. LIGHTBOX MODAL MOCKUP HD FULLSCREEN                                    */}
      {/* ========================================================================= */}
      {previewMockupUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-4 animate-in fade-in duration-200"
          style={{ zIndex: 99999 }}
          onClick={() => setPreviewMockupUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[92vh] w-full bg-slate-900 rounded-3xl p-4 sm:p-6 shadow-2xl border border-slate-800 flex flex-col items-center justify-center z-[101]"
            style={{ zIndex: 100000 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800 mb-3 text-white">
              <span className="font-bold text-sm">Visual Mockup Resolusi Penuh</span>
              <button
                type="button"
                onClick={() => setPreviewMockupUrl(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 max-h-[75vh] w-full flex items-center justify-center overflow-auto p-2">
              <img
                src={previewMockupUrl}
                alt="Mockup HD"
                className="max-h-[72vh] max-w-full object-contain rounded-2xl shadow-2xl bg-slate-950"
              />
            </div>
          </div>
        </div>
      )}

      <Footer variant="dark" className="mt-10" />
    </div>
  );
};
