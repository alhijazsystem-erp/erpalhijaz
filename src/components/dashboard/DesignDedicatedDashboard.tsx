'use client';

import React, { useState, useMemo } from 'react';
import {
  Palette,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Upload,
  Share2,
  ExternalLink,
  Eye,
  EyeOff,
  ArrowRight,
  Shirt,
  Image as ImageIcon,
  Copy,
  Check,
  Phone,
  MessageSquare,
  FileText,
  Flame,
  Search,
  Filter,
  Layers,
  Zap,
  Tag,
  Lock,
  Send,
  ListTodo,
  LayoutGrid,
  Coins,
  Award,
  TrendingUp,
  Video,
  Compass,
  Printer
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import {
  calculateDesignerBonus,
  DESIGN_BONUS_RATES,
  resolveDesignCategory,
  isDesignMockupApproved,
  DesignCategoryType
} from '@/lib/designBonusService';

interface DesignDedicatedDashboardProps {
  orders: MockOrder[];
  onAdvanceRelay: (orderId: string, nextStage: WorkflowStage, notice?: string) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenRelayPipeline?: () => void;
  onOpenDesignStudio?: () => void;
  onOpenContentCreator?: () => void;
  onOpenProductCatalog?: () => void;
  onOpenInformationBoard?: () => void;
}

export const DesignDedicatedDashboard: React.FC<DesignDedicatedDashboardProps> = ({
  orders,
  onAdvanceRelay,
  onViewSpk,
  onOpenRelayPipeline,
  onOpenDesignStudio,
  onOpenContentCreator,
  onOpenProductCatalog,
  onOpenInformationBoard,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'ALL' | 'WAITING_DESIGN' | 'WAITING_APPROVAL' | 'REVISION' | 'APPROVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'TODO_LIST' | 'GRID'>('TODO_LIST');

  // Model Privasi untuk Menyembunyikan / Menampilkan Nominal Bonus
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('armey_design_bonus_privacy') === 'true';
    }
    return false;
  });

  const togglePrivacyMode = () => {
    setIsPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('armey_design_bonus_privacy', String(next));
      } catch {}
      return next;
    });
  };

  const formatPrivateBonus = (amount: number) => {
    if (isPrivacyMode) return 'Rp ••••••••';
    return formatRupiah(amount);
  };

  // Akumulasi Bonus Desain Realtime (Tersinkron dengan 24+ SPK Ter-ACC)
  const bonusSummary = useMemo(() => {
    return calculateDesignerBonus(orders, 'Fariz Arsy', 'THIS_MONTH');
  }, [orders]);

  // Kelompokkan Pesanan Berdasarkan Status Desain (Termasuk yang sudah di-ACC & masuk workshop)
  const designOrders = useMemo(() => {
    return orders.filter((o) => 
      (['WAITING_DESIGN', 'WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(o.productionStatus) ||
      Boolean(o.mockupDesign) ||
      isDesignMockupApproved(o)) && o.productionStatus !== 'WAITING_DP'
    );
  }, [orders]);

  const queueWaitingDesign = useMemo(() => {
    return orders.filter((o) => 
      !o.isCustomerAcc && 
      o.spkApprovalStatus !== 'APPROVED' && 
      !o.mockupDesign && 
      o.productionStatus === 'WAITING_DESIGN'
    );
  }, [orders]);

  const queueWaitingApproval = useMemo(() => {
    return orders.filter((o) => 
      !o.isCustomerAcc && 
      o.spkApprovalStatus !== 'APPROVED' && 
      o.designStatus !== 'APPROVED' && 
      (o.productionStatus === 'WAITING_APPROVAL' || o.designStatus === 'WAITING_APPROVAL' || (Boolean(o.mockupDesign) && o.productionStatus === 'WAITING_DESIGN'))
    );
  }, [orders]);

  const queueRevision = useMemo(() => {
    return orders.filter((o) => o.designStatus === 'REVISION' || o.spkApprovalStatus === 'REVISION_REQUESTED');
  }, [orders]);

  const queueApproved = useMemo(() => {
    return orders.filter((o) => isDesignMockupApproved(o) && o.productionStatus !== 'WAITING_DP');
  }, [orders]);

  // Filter List Sesuai Tab & Pencarian
  const filteredList = useMemo(() => {
    let list = designOrders;
    if (filterTab === 'WAITING_DESIGN') list = queueWaitingDesign;
    else if (filterTab === 'WAITING_APPROVAL') list = queueWaitingApproval;
    else if (filterTab === 'REVISION') list = queueRevision;
    else if (filterTab === 'APPROVED') list = queueApproved;

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((o) => 
      o.customerName.toLowerCase().includes(q) ||
      o.productType.toLowerCase().includes(q) ||
      (o.spkNumber && o.spkNumber.toLowerCase().includes(q)) ||
      (o.organization && o.organization.toLowerCase().includes(q))
    );
  }, [designOrders, filterTab, queueWaitingDesign, queueWaitingApproval, queueRevision, queueApproved, searchQuery]);

  const handleCopyApprovalLink = (order: MockOrder) => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/track/${order.id}`;
      navigator.clipboard.writeText(url);
      setCopiedId(order.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleSendWaNotification = (order: MockOrder) => {
    const confirmSend = window.confirm(
      `Kirim Dokumen & Tautan ACC Desain ke WhatsApp ${order.customerName}?\n\n` +
      `Nomor tujuan: ${order.customerPhone || 'Belum diisi'}\n\n` +
      `Lanjutkan pengiriman pesan via WhatsApp Gateway?`
    );
    if (!confirmSend) return;

    const trackingUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/track/${order.id}`
      : `https://www.alhijaz-management-system.com/track/${order.id}`;
    const isOrderRev = order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED';
    const currentHour = parseInt(
      new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: 'numeric',
        hour12: false,
      }).format(new Date()),
      10
    );
    const greeting = currentHour >= 4 && currentHour < 11
      ? 'Halo selamat pagi'
      : currentHour >= 11 && currentHour < 15
      ? 'Halo selamat siang'
      : currentHour >= 15 && currentHour < 18
      ? 'Halo selamat sore'
      : 'Halo selamat malam';

    const msg = isOrderRev
      ? `*AL HIJAZ GARMENT PRODUCTION*\n` +
        `*HASIL REVISI DESAIN & PERSETUJUAN (ACC) SPK*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${greeting} Kak *${order.customerName}* 👋,\n\n` +
        `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah *SELESAI DIREVISI* oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
        `📦 *DATA PESANAN*\n` +
        `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
        `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
        `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n\n` +
        `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
        `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) hasil revisi lembar desain ini.\n\n` +
        `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
        `${trackingUrl}\n\n` +
        `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi hasil revisi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Mohon kesediaannya untuk segera konfirmasi ACC agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
        `Salam hormat,\n` +
        `*AL HIJAZ GARMENT*`
      : `*AL HIJAZ GARMENT PRODUCTION*\n` +
        `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${greeting} Kak *${order.customerName}* 👋,\n\n` +
        `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
        `📦 *DATA PESANAN*\n` +
        `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
        `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
        `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n\n` +
        `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
        `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
        `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
        `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
        `${trackingUrl}\n\n` +
        `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
        `Salam hormat,\n` +
        `*AL HIJAZ GARMENT*`;

    const phone = (order.customerPhone || '').replace(/[^0-9]/g, '');
    const cleanPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const isAlreadyAcc = Boolean(order.isCustomerAcc || order.spkApprovalStatus === 'APPROVED' || order.spkApprovedAt);
      
      if (isAlreadyAcc && !isOrderRev) {
        if (map[order.id]?.productionStatus === 'WAITING_APPROVAL') {
          delete map[order.id];
        }
        if (order.spkNumber && map[order.spkNumber]?.productionStatus === 'WAITING_APPROVAL') {
          delete map[order.spkNumber];
        }
      } else {
        map[order.id] = {
          ...(map[order.id] || {}),
          _savedAt: Date.now(),
          spkNotifiedAt: formattedTimestamp,
          productionStatus: 'WAITING_APPROVAL',
          designStatus: 'WAITING_APPROVAL',
          spkApprovalStatus: 'WAITING_APPROVAL',
          currentDepartmentNotice: `📲 Tautan ACC Mockup & SPK ${isOrderRev ? 'Hasil Revisi ' : ''}telah dikirim via WhatsApp Gateway ke ${order.customerName} pada ${formattedTimestamp}.`,
        };
        if (order.spkNumber) {
          map[order.spkNumber] = map[order.id];
        }
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
    } catch (eStorage) {}

    fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: order.customerPhone,
        message: msg,
        orderId: order.id,
        stageNotice: 'ACC_SPK_NOTIFICATION',
        customerName: order.customerName,
        mediaUrl: order.mockupDesign || undefined,
      }),
    }).then((r) => r.json()).then((res) => {
      onAdvanceRelay(
        order.id,
        'WAITING_APPROVAL',
        `ACC_ALREADY_SENT_DIRECTLY: 📲 Mockup & SPK ${isOrderRev ? 'Hasil Revisi ' : ''}telah dikirim ke WhatsApp konsumen (${order.customerName}). Menunggu konfirmasi persetujuan (ACC).`
      );
      if (res.success && (res.data?.status === 'SENT' || res.data?.status === 'SIMULATED')) {
        alert(`✅ Notifikasi ACC Desain & SPK berhasil dikirim via WhatsApp Gateway ke ${order.customerName} (${order.customerPhone})!\n\nStatus pesanan otomatis dialihkan ke stasiun "Menunggu ACC Klien".`);
      } else {
        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      }
    }).catch(() => {
      onAdvanceRelay(
        order.id,
        'WAITING_APPROVAL',
        `📲 Mockup & SPK dikirim via tautan langsung WhatsApp ke ${order.customerName}. Menunggu konfirmasi persetujuan (ACC).`
      );
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner Studio Desain Kreatif */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-800 via-indigo-900 to-slate-950 p-6 sm:p-8 text-white shadow-xl border border-purple-800/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-purple-200 text-xs font-black uppercase tracking-wider border border-white/20">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              <span>Dashboard Khusus Divisi Desain Grafis • Fariz Arsy</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Studio Komando Desain, Mockup ACC & Bonus Kinerja
            </h1>
            <p className="text-xs sm:text-sm text-purple-100 max-w-2xl font-medium leading-relaxed">
              Pantau to-do list antrean mockup, kirim tautan approval ke WhatsApp konsumen, pantau catatan revisi, dan raih bonus desain setiap kali mockup berhasil di-ACC klien!
            </p>

            {/* Quick Action Buttons to Open Tabs */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {onOpenDesignStudio && (
                <button
                  type="button"
                  onClick={onOpenDesignStudio}
                  className="px-3 py-1.5 rounded-xl bg-purple-600/80 hover:bg-purple-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>Studio Mockup 3D</span>
                </button>
              )}
              {onOpenContentCreator && (
                <button
                  type="button"
                  onClick={onOpenContentCreator}
                  className="px-3 py-1.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Content Creator Studio</span>
                </button>
              )}
              {onOpenProductCatalog && (
                <button
                  type="button"
                  onClick={onOpenProductCatalog}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600/80 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Tabel Produk & Harga (121 Item)</span>
                </button>
              )}
              {onOpenInformationBoard && (
                <button
                  type="button"
                  onClick={onOpenInformationBoard}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/80 hover:bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Papan Informasi</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Metrics Badge */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center min-w-[110px]">
              <span className="text-[10px] text-purple-200 uppercase font-black block">SLA Desain</span>
              <span className="text-xl font-black text-white mt-0.5 block">&lt; 4 Jam</span>
              <span className="text-[9px] text-purple-300 block">Standar Cepat</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center min-w-[110px]">
              <span className="text-[10px] text-purple-200 uppercase font-black block">Tingkat ACC</span>
              <span className="text-xl font-black text-amber-300 mt-0.5 block">98.5%</span>
              <span className="text-[9px] text-purple-300 block">Klien Puas</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. BAROMETER BONUS DESAIN REALTIME (SINGKRON SLIP GAJI & KEUANGAN) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-indigo-900 to-slate-900 p-6 sm:p-7 text-white shadow-xl border-2 border-purple-500/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-400 text-slate-950 font-black">
                  <Coins className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 block">
                    Sistem Bonus Mockup ACC Realtime
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white">
                    Bonus Desain Terkumpul Bulan Ini
                  </h3>
                </div>
              </div>

              {/* Tombol Model Privasi (Privacy Toggle) */}
              <button
                type="button"
                onClick={togglePrivacyMode}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border shadow-sm ${
                  isPrivacyMode
                    ? 'bg-amber-400 text-slate-950 border-amber-300 ring-2 ring-amber-400/40 hover:bg-amber-300'
                    : 'bg-white/15 hover:bg-white/25 text-white border-white/20 backdrop-blur-md'
                }`}
                title={isPrivacyMode ? 'Klik untuk membuka nominal bonus' : 'Klik untuk menyembunyikan nominal bonus (Model Privasi)'}
              >
                {isPrivacyMode ? <EyeOff className="h-4 w-4 text-slate-950 shrink-0" /> : <Eye className="h-4 w-4 text-emerald-300 shrink-0" />}
                <span>{isPrivacyMode ? 'Privasi: Tersembunyi (Sensor ON)' : 'Privasi: Terlihat (Sensor OFF)'}</span>
              </button>
            </div>

            {/* Total Bonus Realtime Display */}
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                {formatPrivateBonus(bonusSummary.totalBonus)}
              </span>
              <span className="text-xs sm:text-sm font-bold text-purple-200 bg-purple-900/60 px-3 py-1 rounded-xl border border-purple-500/30">
                ✅ Dari {bonusSummary.totalAccCount} SPK Mockup Berhasil Di-ACC
              </span>
            </div>

            {/* Rincian Tarif Per Kategori */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-purple-200 flex items-center gap-1">
                    <Shirt className="h-3.5 w-3.5 text-purple-300" />
                    Mockup Konveksi
                  </span>
                  <span className="text-[10px] bg-purple-500/40 text-purple-200 font-black px-1.5 py-0.5 rounded">
                    {formatRupiah(DESIGN_BONUS_RATES.KONVEKSI.bonusAmount)} / SPK
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{bonusSummary.konveksiAccCount} SPK</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(bonusSummary.konveksiBonus)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-sky-200 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                    Mockup Sublime
                  </span>
                  <span className="text-[10px] bg-sky-500/40 text-sky-200 font-black px-1.5 py-0.5 rounded">
                    {formatRupiah(DESIGN_BONUS_RATES.SUBLIME.bonusAmount)} / SPK
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{bonusSummary.sublimeAccCount} SPK</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(bonusSummary.sublimeBonus)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                    <Tag className="h-3.5 w-3.5 text-amber-300" />
                    Mockup Percetakan
                  </span>
                  <span className="text-[10px] bg-amber-500/40 text-amber-200 font-black px-1.5 py-0.5 rounded">
                    {formatRupiah(DESIGN_BONUS_RATES.PERCETAKAN.bonusAmount)} / SPK
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{bonusSummary.percetakanAccCount} SPK</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(bonusSummary.percetakanBonus)}
                  </span>
                </div>
              </div>
            </div>

            {/* Catatan Sinkronisasi Slip Gaji & Keuangan */}
            <div className="flex items-center gap-2 text-[11px] text-purple-200/90 pt-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>
                <b>Otomatis Tersinkron:</b> Bonus langsung dijumlahkan pada <b>Slip Gaji HRD (Fariz Arsy)</b> dan tercatat di <b>Jurnal Pengeluaran Keuangan (Beban Bonus Desain)</b>.
              </span>
            </div>
          </div>

          {/* Potensi Bonus Tertunda */}
          <div className="lg:max-w-xs w-full p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex flex-col justify-between space-y-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                Potensi Bonus Antrean
              </span>
              <span className="text-2xl font-black text-amber-300 font-mono block mt-1">
                +{formatPrivateBonus(bonusSummary.potentialPendingBonus)}
              </span>
              <p className="text-[11px] text-purple-100 mt-1 leading-snug">
                Peluang bonus tambahan jika mockup yang sedang dikerjakan atau menunggu di-ACC disetujui oleh konsumen.
              </p>
            </div>

            <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs font-bold text-purple-200">
              <span>Total Antrean Desain:</span>
              <span className="font-mono text-white">{bonusSummary.totalQueueCount} SPK</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Top Metrik 4 Kartu Status Desain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Antrean Mockup Baru */}
        <div 
          onClick={() => setFilterTab('WAITING_DESIGN')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer ${
            filterTab === 'WAITING_DESIGN' ? 'bg-purple-50 border-purple-400 shadow-md ring-2 ring-purple-400/30' : 'bg-white border-slate-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-700">
              Antrean Mockup Baru
            </span>
            <div className="p-2.5 rounded-2xl bg-purple-100 text-purple-700">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-purple-950 mt-2">
            {queueWaitingDesign.length} <span className="text-sm text-purple-600 font-bold">SPK</span>
          </h3>
          <p className="text-[11px] text-purple-700 font-medium mt-1">
            Menunggu visualisasi desain 2D/3D
          </p>
        </div>

        {/* Menunggu ACC Klien */}
        <div 
          onClick={() => setFilterTab('WAITING_APPROVAL')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer ${
            filterTab === 'WAITING_APPROVAL' ? 'bg-pink-50 border-pink-400 shadow-md ring-2 ring-pink-400/30' : 'bg-white border-slate-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-pink-700">
              Menunggu ACC Klien
            </span>
            <div className="p-2.5 rounded-2xl bg-pink-100 text-pink-700">
              <Share2 className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-pink-950 mt-2">
            {queueWaitingApproval.length} <span className="text-sm text-pink-600 font-bold">Mockup</span>
          </h3>
          <p className="text-[11px] text-pink-700 font-medium mt-1">
            Link approval sudah terkirim ke konsumen
          </p>
        </div>

        {/* Revisi Masuk */}
        <div 
          onClick={() => setFilterTab('REVISION')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer ${
            filterTab === 'REVISION' ? 'bg-amber-50 border-amber-400 shadow-md ring-2 ring-amber-400/30' : 'bg-white border-slate-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
              Revisi Desain Masuk
            </span>
            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-amber-950 mt-2">
            {queueRevision.length} <span className="text-sm text-amber-600 font-bold">Permintaan</span>
          </h3>
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            Catatan revisi dari konsumen
          </p>
        </div>

        {/* Selesai Di-ACC (Bonus Cair) */}
        <div 
          onClick={() => setFilterTab('APPROVED')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer ${
            filterTab === 'APPROVED' ? 'bg-emerald-50 border-emerald-400 shadow-md ring-2 ring-emerald-400/30' : 'bg-white border-slate-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
              Desain Di-ACC (Bonus Cair)
            </span>
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-emerald-950 mt-2">
            {queueApproved.length} <span className="text-sm text-emerald-600 font-bold">SPK</span>
          </h3>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">
            Diteruskan ke Purchasing & Meja Potong
          </p>
        </div>
      </div>

      {/* 4. Controls: Toggle Mode Tampilan (Tabel To-Do List vs Grid Kartu) + Filter + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Tampilan Switcher */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode('TODO_LIST')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                viewMode === 'TODO_LIST'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListTodo className="h-3.5 w-3.5" />
              <span>Tabel To-Do List Desain</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                viewMode === 'GRID'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid Kartu Visual</span>
            </button>
          </div>

          {/* Filter Status Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              onClick={() => setFilterTab('ALL')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterTab === 'ALL' ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua ({designOrders.length})
            </button>
            <button
              onClick={() => setFilterTab('WAITING_DESIGN')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterTab === 'WAITING_DESIGN' ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Butuh Mockup ({queueWaitingDesign.length})
            </button>
            <button
              onClick={() => setFilterTab('WAITING_APPROVAL')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterTab === 'WAITING_APPROVAL' ? 'bg-pink-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Menunggu ACC ({queueWaitingApproval.length})
            </button>
            <button
              onClick={() => setFilterTab('REVISION')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterTab === 'REVISION' ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Revisi ({queueRevision.length})
            </button>
            <button
              onClick={() => setFilterTab('APPROVED')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterTab === 'APPROVED' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Di-ACC ({queueApproved.length})
            </button>
          </div>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari konsumen, no SPK, produk..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* 5A. TABEL TO-DO LIST DESAIN (REQUEST UTAMA USER) */}
      {viewMode === 'TODO_LIST' ? (
        <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ListTodo className="h-5 w-5 text-purple-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Tabel To-Do List Desain & Antrean Mockup
                </h3>
                <p className="text-[11px] text-slate-500">
                  Daftar pekerjaan desain visual yang harus diselesaikan dan status persetujuan (ACC) konsumen.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
              {filteredList.length} Item Ditampilkan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-black text-[11px] uppercase tracking-wider">
                  <th className="p-3.5">No. & SPK</th>
                  <th className="p-3.5">Konsumen & Instansi</th>
                  <th className="p-3.5">Produk & Qty</th>
                  <th className="p-3.5">Kategori Desain</th>
                  <th className="p-3.5">Status Mockup</th>
                  <th className="p-3.5 text-right">Nilai Bonus Desain</th>
                  <th className="p-3.5">Deadline</th>
                  <th className="p-3.5 text-center">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredList.map((order, idx) => {
                  const category = resolveDesignCategory(order);
                  const rule = DESIGN_BONUS_RATES[category];
                  const isApproved = isDesignMockupApproved(order);
                  const isRevision = !isApproved && (order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED');
                  const isWaitingAcc = !isApproved && !isRevision && (order.productionStatus === 'WAITING_APPROVAL' || Boolean(order.mockupDesign));
                  const isWaitingMockup = !isApproved && !isRevision && !order.mockupDesign && order.productionStatus === 'WAITING_DESIGN';

                  return (
                    <tr key={order.id} className="hover:bg-purple-50/40 transition-colors">
                      {/* No & SPK */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-400 font-mono w-5">
                            #{idx + 1}
                          </span>
                          <div>
                            <span className="font-mono font-black text-purple-700 block">
                              {order.spkNumber || order.id}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {order.orderDate || 'Baru Masuk'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Konsumen & Instansi */}
                      <td className="p-3.5">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {order.customerName}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {order.organization || 'Perorangan'}
                          </span>
                        </div>
                      </td>

                      {/* Produk & Qty */}
                      <td className="p-3.5">
                        <div>
                          <span className="font-bold text-slate-800 block">
                            {order.productType}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {order.totalQty || 1} Pcs • {order.fabricType || 'Standar'}
                          </span>
                        </div>
                      </td>

                      {/* Kategori Desain & Badge Tarif */}
                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black border ${
                          category === 'KONVEKSI'
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : category === 'SUBLIME'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {category === 'KONVEKSI' && <Shirt className="h-3 w-3" />}
                          {category === 'SUBLIME' && <Sparkles className="h-3 w-3" />}
                          {category === 'PERCETAKAN' && <Tag className="h-3 w-3" />}
                          <span>{rule.label}</span>
                        </span>
                      </td>

                      {/* Status Mockup */}
                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                          isApproved
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : isRevision
                            ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                            : isWaitingAcc
                            ? 'bg-pink-100 text-pink-800 border-pink-300'
                            : 'bg-purple-100 text-purple-800 border-purple-300'
                        }`}>
                          {isApproved ? '✅ SUDAH DI-ACC' : isRevision ? '⚠️ REVISI MASUK' : isWaitingAcc ? '⏳ MENUNGGU ACC' : '⚡ BUTUH MOCKUP'}
                        </span>
                        {isRevision && (order.revisionNotes || order.spkRevisionNotes) && (
                          <span className="block text-[10px] text-amber-700 italic max-w-xs truncate mt-0.5" title={order.revisionNotes || order.spkRevisionNotes}>
                            &quot;{order.revisionNotes || order.spkRevisionNotes}&quot;
                          </span>
                        )}
                      </td>

                      {/* Nilai Bonus Desain */}
                      <td className="p-3.5 text-right font-mono">
                        {isApproved ? (
                          <div>
                            <span className="font-black text-emerald-700 text-xs">
                              +{isPrivacyMode ? 'Rp •••••' : formatRupiah(rule.bonusAmount)}
                            </span>
                            <span className="block text-[9px] text-emerald-600 font-bold">
                              Masuk Slip Gaji ✅
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="font-bold text-amber-600 text-xs">
                              Potensi {isPrivacyMode ? 'Rp •••••' : formatRupiah(rule.bonusAmount)}
                            </span>
                            <span className="block text-[9px] text-slate-400">
                              (Menunggu ACC)
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Deadline */}
                      <td className="p-3.5 font-mono text-[11px] text-slate-600">
                        {order.deadline || 'Sesuai SPK'}
                      </td>

                      {/* Aksi Cepat */}
                      <td className="p-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewSpk(order)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                            title="Buka Dokumen SPK"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendWaNotification(order)}
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                            title="Kirim Link ACC via WA"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyApprovalLink(order)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                            title="Salin Tautan ACC Konsumen"
                          >
                            {copiedId === order.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredList.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-400 italic">
                      Tidak ada to-do list desain pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* 5B. GRID KARTU VISUAL (PREVIEW MOCKUP 2D/3D & KARTU KLIEN) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredList.map((order) => {
            const category = resolveDesignCategory(order);
            const rule = DESIGN_BONUS_RATES[category];
            const isApproved = isDesignMockupApproved(order);
            const isRevision = !isApproved && (order.designStatus === 'REVISION' || order.spkApprovalStatus === 'REVISION_REQUESTED');
            const isWaitingAcc = !isApproved && !isRevision && (order.productionStatus === 'WAITING_APPROVAL' || Boolean(order.mockupDesign));
            const isWaitingMockup = !isApproved && !isRevision && !order.mockupDesign && order.productionStatus === 'WAITING_DESIGN';

            return (
              <div
                key={order.id}
                className={`rounded-3xl border bg-white p-5 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4 ${
                  isRevision ? 'border-amber-400 ring-2 ring-amber-400/20' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  {/* Header Kartu */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-black text-purple-700 block">
                        {order.spkNumber || order.id}
                      </span>
                      <h4 className="font-black text-sm text-slate-900 leading-snug mt-0.5">
                        {order.customerName}
                      </h4>
                      <p className="text-[11px] text-slate-500">{order.organization || 'Konsumen Perorangan'}</p>
                    </div>

                    <div className="text-right space-y-1">
                      <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black border block ${
                        isApproved
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : isRevision
                          ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                          : isWaitingAcc
                          ? 'bg-pink-100 text-pink-800 border-pink-300'
                          : 'bg-purple-100 text-purple-800 border-purple-300'
                      }`}>
                        {isApproved ? 'SUDAH ACC' : isRevision ? 'REVISI MASUK' : isWaitingAcc ? 'MENUNGGU ACC' : 'BUTUH MOCKUP'}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 block">
                        Bonus: {isPrivacyMode ? 'Rp •••••' : formatRupiah(rule.bonusAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Catatan Revisi Jika Ada */}
                  {isRevision && (order.revisionNotes || order.spkRevisionNotes) && (
                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <span className="font-bold flex items-center gap-1 text-[11px] text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        Catatan Revisi dari Konsumen:
                      </span>
                      <p className="text-[11px] italic bg-white/70 p-2 rounded-xl border border-amber-100 font-medium">
                        &quot;{order.revisionNotes || order.spkRevisionNotes}&quot;
                      </p>
                    </div>
                  )}

                  {/* Spesifikasi Produk */}
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-600">Produk:</span>
                      <span className="text-slate-900">{order.productType} ({order.totalQty} Pcs)</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Kategori & Tarif:</span>
                      <span className="font-bold text-purple-700">{rule.label}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Bahan:</span>
                      <span className="font-semibold text-slate-800">{order.fabricType || 'Standar'} - {order.fabricColor || 'Warna'}</span>
                    </div>
                  </div>

                  {/* Preview Thumbnail Mockup Jika Ada */}
                  {order.mockupDesign ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 flex items-center justify-center group">
                      <img
                        src={order.mockupDesign}
                        alt="Mockup Preview"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <a
                          href={order.mockupDesign}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl bg-white text-slate-900 text-xs font-bold flex items-center gap-1 shadow-md hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Buka Full</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-dashed border-purple-200 bg-purple-50/50 text-center space-y-1">
                      <ImageIcon className="h-6 w-6 text-purple-400 mx-auto" />
                      <p className="text-[11px] font-bold text-purple-800">Mockup Visual Belum Diunggah</p>
                      <p className="text-[10px] text-purple-600">Buat visual mockup 2D/3D sesuai spesifikasi SPK</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewSpk(order)}
                      className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition-colors cursor-pointer text-center"
                    >
                      Detail SPK
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendWaNotification(order)}
                      className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                      title="Kirim Notifikasi ACC Desain ke WhatsApp Konsumen"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Kirim WA</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyApprovalLink(order)}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      title="Salin Tautan Approval Klien"
                    >
                      {copiedId === order.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Tombol Estafetkan ke Purchasing & Workshop */}
                  {isApproved ? (
                    <button
                      type="button"
                      onClick={() => {
                        onAdvanceRelay(
                          order.id, 
                          'WAITING_PURCHASING', 
                          'Desain telah disetujui konsumen (ACC). Segera siapkan bahan baku kain & aksesoris di gudang!'
                        );
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Klien Sudah ACC &rarr; Oper ke Purchasing</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <div
                      className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold text-center flex items-center justify-center gap-1.5 select-none"
                      title="Konsumen belum melakukan persetujuan resmi (ACC) via link tracking atau WhatsApp"
                    >
                      <Lock className="h-3.5 w-3.5 text-amber-600" />
                      <span>Terkunci (Menunggu ACC Konsumen)</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {filteredList.length === 0 && (
            <div className="col-span-full p-12 text-center rounded-3xl border border-dashed border-slate-300 bg-white space-y-2">
              <Palette className="h-10 w-10 text-purple-400 mx-auto" />
              <h4 className="font-black text-slate-800 text-sm">Tidak Ada Antrean Desain</h4>
              <p className="text-xs text-slate-500">Semua mockup pada kategori ini telah terselesaikan dengan sempurna!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
