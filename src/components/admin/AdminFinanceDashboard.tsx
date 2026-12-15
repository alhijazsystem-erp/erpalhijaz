'use client';

import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  FileText,
  Printer,
  MessageSquare,
  QrCode,
  UserCheck,
  Package,
  Scissors,
  Palette,
  Truck,
  ShieldCheck,
  Users,
  Search,
  Filter,
  ExternalLink,
  ArrowUpRight,
  Download,
  Plus,
  Receipt,
  Layers,
  Sparkles,
  ChevronRight,
  Eye,
  Check,
  Copy,
  Calendar,
  Phone,
  BarChart3,
  Flame,
  BadgeCheck,
  Send,
  Pencil,
  Compass,
  Globe
} from 'lucide-react';
import { MockOrder, initialMarketing } from '@/lib/mockData';
import { UserRole, WorkflowStage } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';
import { downloadRosterTemplateExcel } from '@/lib/shippingCalculator';
import { syncEngine } from '@/lib/syncEngine';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { PendingEmployeeRequestsWidget } from '@/components/dashboard/PendingEmployeeRequestsWidget';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { WebsiteVisitorAnalyticsSuite } from '@/components/analytics/WebsiteVisitorAnalyticsSuite';

interface AdminFinanceDashboardProps {
  orders: MockOrder[];
  transactions: any[];
  currentRole: UserRole;
  employees?: any[];
  recentAttendances?: any[];
  onAdvanceRelay: (orderId: string, nextStage: WorkflowStage, notice: string) => void;
  onViewInvoice: (order: MockOrder) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner: (orderId?: string) => void;
  onOpenNewOrder: () => void;
  onOpenRelayPipeline: () => void;
  onOpenReceiptOcr?: () => void;
  onOpenAttendance?: () => void;
  onOpenSuratJalan?: (order?: MockOrder) => void;
  onEditOrder?: (order: MockOrder) => void;
  onNavigateTab?: (tab: string) => void;
  onRefreshFinance?: () => void;
}

type FinancialFilter = 'ALL' | 'WAITING_DP' | 'IN_PRODUCTION' | 'WAITING_PAYMENT' | 'PAID_COMPLETED';
type DivisionTab = 'ALL' | 'MARKETING' | 'DESAIN' | 'PURCHASING' | 'PRODUKSI' | 'QC_SHIPPING';
type AdminMainView = 'OVERVIEW' | 'WEB_TRAFFIC';

export const AdminFinanceDashboard: React.FC<AdminFinanceDashboardProps> = ({
  orders,
  transactions,
  currentRole,
  employees = [],
  recentAttendances = [],
  onAdvanceRelay,
  onViewInvoice,
  onViewSpk,
  onOpenBarcodeScanner,
  onOpenNewOrder,
  onOpenRelayPipeline,
  onOpenReceiptOcr,
  onOpenAttendance,
  onOpenSuratJalan,
  onEditOrder,
  onNavigateTab,
  onRefreshFinance,
}) => {
  // State Filter, View & Pencarian
  const [adminMainView, setAdminMainView] = useState<AdminMainView>('OVERVIEW');
  const [financeFilter, setFinanceFilter] = useState<FinancialFilter>('ALL');
  const [divisionFilter, setDivisionFilter] = useState<DivisionTab>('ALL');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [selectedOrderForQuickPay, setSelectedOrderForQuickPay] = useState<MockOrder | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Permintaan Bantuan Password Divisi (Notifikasi ke Admin)
  const [passwordRequests, setPasswordRequests] = useState<any[]>([]);
  const [copiedCredentialId, setCopiedCredentialId] = useState<string | null>(null);

  const fetchPasswordRequests = React.useCallback(() => {
    fetch('/api/password-requests?t=' + Date.now())
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setPasswordRequests(data.data);
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    fetchPasswordRequests();
    const unregisterSync = syncEngine.registerTask('password_requests', fetchPasswordRequests, 2);
    return () => unregisterSync();
  }, [fetchPasswordRequests]);

  const handleResolvePasswordRequest = async (id: string) => {
    try {
      const res = await fetch('/api/password-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resolve', id }),
      });
      if (res.ok) {
        setPasswordRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: 'RESOLVED' } : r))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const pendingPasswordRequests = useMemo(() => {
    return passwordRequests.filter((r) => r.status === 'PENDING');
  }, [passwordRequests]);

  // 1. Perhitungan Metrik Finansial Real-Time
  const financeMetrics = useMemo(() => {
    let totalGrossRevenue = 0;
    let totalRealizedIncome = 0;
    let totalExpenses = 0;
    let totalReceivables = 0;
    let readyToCollectCount = 0;
    let readyToCollectAmount = 0;
    let waitingDpCount = 0;
    let waitingDpAmount = 0;

    // Hitung dari transaksi kas riil
    transactions.forEach((tx) => {
      if (tx.type === 'INCOME') {
        totalRealizedIncome += tx.amount || 0;
      } else if (tx.type === 'EXPENSE') {
        totalExpenses += tx.amount || 0;
      }
    });

    // Hitung dari order aktif
    orders.forEach((ord) => {
      totalGrossRevenue += ord.totalPrice || 0;

      if (ord.paymentStatus === 'UNPAID') {
        waitingDpCount++;
        const dpVal = Math.round((ord.totalPrice || 0) * 0.5);
        waitingDpAmount += dpVal;
        totalReceivables += ord.totalPrice || 0;
      } else if (ord.paymentStatus === 'DP_PAID') {
        const remaining = Math.round((ord.totalPrice || 0) * 0.5);
        totalReceivables += remaining;

        if (ord.productionStatus === 'WAITING_FINAL_PAYMENT' || ord.productionStatus === 'QC_PACKING') {
          readyToCollectCount++;
          readyToCollectAmount += remaining;
        }
      }
    });

    const netCashBalance = totalRealizedIncome - totalExpenses;

    return {
      totalGrossRevenue,
      totalRealizedIncome,
      totalExpenses,
      netCashBalance,
      totalReceivables,
      readyToCollectCount,
      readyToCollectAmount,
      waitingDpCount,
      waitingDpAmount,
    };
  }, [orders, transactions]);

  // 2. Ringkasan Status 7 Divisi Operasional (Multi-Division Live Matrix)
  const divisionPulse = useMemo(() => {
    const marketingCount = orders.filter((o) => o.productionStatus === 'WAITING_DP').length;
    const designCount = orders.filter((o) => o.productionStatus === 'WAITING_DESIGN' || o.productionStatus === 'WAITING_APPROVAL').length;
    const purchasingCount = orders.filter((o) => o.productionStatus === 'WAITING_PURCHASING').length;
    const cuttingCount = orders.filter((o) => o.productionStatus === 'CUTTING').length;
    const appCount = orders.filter((o) => o.productionStatus === 'APPLICATION').length;
    const sewingCount = orders.filter((o) => o.productionStatus === 'SEWING').length;
    const qcCount = orders.filter((o) => o.productionStatus === 'QC_PACKING').length;
    const shippingCount = orders.filter((o) => o.productionStatus === 'WAITING_SHIPPING' || o.productionStatus === 'WAITING_FINAL_PAYMENT').length;
    const completedCount = orders.filter((o) => o.productionStatus === 'COMPLETED').length;

    return {
      marketingCount,
      designCount,
      purchasingCount,
      cuttingCount,
      appCount,
      sewingCount,
      qcCount,
      shippingCount,
      completedCount,
      totalActive: orders.length - completedCount,
    };
  }, [orders]);

  // 3. Filter Pesanan Berdasarkan Status Finansial & Divisi
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      // Filter Pencarian
      if (searchKeyword.trim()) {
        const q = searchKeyword.toLowerCase();
        const matchSpk = ord.id.toLowerCase().includes(q);
        const matchCustomer = ord.customerName.toLowerCase().includes(q);
        const matchItem = ord.productType.toLowerCase().includes(q);
        const matchPhone = (ord.customerPhone || '').includes(q);
        if (!matchSpk && !matchCustomer && !matchItem && !matchPhone) {
          return false;
        }
      }

      // Filter Finansial
      if (financeFilter === 'WAITING_DP' && ord.paymentStatus !== 'UNPAID') return false;
      if (financeFilter === 'IN_PRODUCTION' && (ord.paymentStatus !== 'DP_PAID' || ord.productionStatus === 'WAITING_FINAL_PAYMENT' || ord.productionStatus === 'COMPLETED')) return false;
      if (financeFilter === 'WAITING_PAYMENT' && ord.productionStatus !== 'WAITING_FINAL_PAYMENT') return false;
      if (financeFilter === 'PAID_COMPLETED' && ord.paymentStatus !== 'PAID') return false;

      // Filter Divisi
      if (divisionFilter === 'MARKETING' && ord.productionStatus !== 'WAITING_DP') return false;
      if (divisionFilter === 'DESAIN' && ord.productionStatus !== 'WAITING_DESIGN' && ord.productionStatus !== 'WAITING_APPROVAL') return false;
      if (divisionFilter === 'PURCHASING' && ord.productionStatus !== 'WAITING_PURCHASING') return false;
      if (divisionFilter === 'PRODUKSI' && !['CUTTING', 'APPLICATION', 'SEWING'].includes(ord.productionStatus)) return false;
      if (divisionFilter === 'QC_SHIPPING' && !['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(ord.productionStatus)) return false;

      return true;
    });
  }, [orders, financeFilter, divisionFilter, searchKeyword]);

  // Pagination State untuk Tabel Pesanan (Max 10 baris per halaman)
  const [orderPage, setOrderPage] = useState<number>(1);
  const [orderPageSize, setOrderPageSize] = useState<number>(10);

  React.useEffect(() => {
    setOrderPage(1);
  }, [financeFilter, divisionFilter, searchKeyword]);

  const paginatedOrders = useMemo(() => {
    if (orderPageSize >= 999999) return filteredOrders;
    const start = (orderPage - 1) * orderPageSize;
    return filteredOrders.slice(start, start + orderPageSize);
  }, [filteredOrders, orderPage, orderPageSize]);

  // Tindakan Cepat Salin Link / Nomor
  const handleCopy = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // WhatsApp Tagihan Otomatis
  const handleSendPaymentReminder = (order: MockOrder, type: 'DP' | 'PELUNASAN') => {
    const remaining = Math.round((order.totalPrice || 0) * 0.5);
    const amountStr = formatRupiah(type === 'DP' ? remaining : remaining);
    
    let msg = `Halo Kak ${order.customerName},\n\n`;
    if (type === 'DP') {
      msg += `Salam dari *AL HIJAZ GARMENT*! Rencana pesanan Anda (*${order.id}* - ${order.productType} sebanyak ${order.totalQty} pcs) telah kami validasi.\n\n`;
      msg += `Mohon konfirmasi pembayaran DP 50% sebesar *${amountStr}* agar tim desain & meja potong workshop kami dapat langsung memproses pesanan Anda ke tahapan produksi.\n\n`;
    } else {
      msg += `Kabar gembira! Pesanan seragam Anda (*${order.id}* - ${order.productType} sebanyak ${order.totalQty} pcs) telah selesai diproduksi dan dinyatakan *LOLOS Quality Control & Packing Finishing*!\n\n`;
      msg += `Total pelunasan sebesar *${amountStr}*. Mohon konfirmasi pelunasan agar nomor resi pengiriman dapat segera kami aktifkan dan paket diserahkan ke kurir ekspedisi.\n\n`;
    }
    msg += `Terima kasih atas kepercayaan Kakak bermitra dengan AL HIJAZ GARMENT! 🙏✨`;

    const waLink = createWhatsAppDirectLink(order.customerPhone || '083173103143', msg);
    window.open(waLink, '_blank');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* NOTIFIKASI KHUSUS PENGAJUAN KARYAWAN (REIMBURSE, KASBON & LEMBUR) */}
      <PendingEmployeeRequestsWidget 
        currentRole={currentRole} 
        onNavigateTab={onNavigateTab} 
        onRefreshFinance={onRefreshFinance} 
      />

      {/* NOTIFIKASI KHUSUS: Permintaan Bantuan / Lupa Password Divisi */}
      {pendingPasswordRequests.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-amber-500/15 border-2 border-amber-500/40 p-4 md:p-5 shadow-xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/30 animate-pulse">
                <AlertCircle className="h-6 w-6" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm md:text-base font-black text-slate-900">
                    Notifikasi Permintaan Password Divisi
                  </h3>
                  <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {pendingPasswordRequests.length} Perlu Respon
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Terdapat staf divisi yang lupa password login dan menunggu informasi password dari Admin & Keuangan.
                </p>
              </div>
            </div>

            <button
              onClick={fetchPasswordRequests}
              className="text-xs font-bold text-amber-700 hover:text-amber-900 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              Segarkan Notifikasi
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
            {pendingPasswordRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-3.5 border border-amber-200 shadow-sm flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                      Divisi: {req.division === 'purchasing' || req.division === 'shipping' ? 'Purchasing & Shipping' : req.division.toUpperCase()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {new Date(req.requestedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                    </span>
                  </div>
                  <h4 className="text-xs font-black text-slate-900 mt-1.5">{req.employeeName}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Username: <span className="font-mono font-bold text-slate-700">{req.username}</span>
                  </p>

                  {/* Kredensial Resmi untuk Admin */}
                  <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Password Resmi Divisi:</span>
                      <span className="font-mono font-black text-indigo-700 text-sm">
                        {req.passwordHint || '(Password terdaftar di database)'}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        const copyText = `Kredensial Login AL HIJAZ ERP:\nNama: ${req.employeeName}\nDivisi: ${req.division}\nUsername: ${req.username}\nPassword: ${req.passwordHint || ''}\nPortal: ${window.location.origin}`;
                        navigator.clipboard.writeText(copyText);
                        setCopiedCredentialId(req.id);
                        setTimeout(() => setCopiedCredentialId(null), 2000);
                      }}
                      className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold border border-indigo-200 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Salin Kredensial untuk Dikirim"
                    >
                      {copiedCredentialId === req.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-700 font-black">Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Tombol Aksi Admin */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `*INFORMASI PASSWORD AKUN AL HIJAZ ERP*\n\nHalo ${req.employeeName},\nBerikut kredensial login resmi Anda untuk Divisi ${req.division}:\n\n👤 Username: *${req.username}*\n🔑 Password: *${req.passwordHint || ''}*\n🌐 Portal: https://www.alhijaz-management-system.com\n\nSilakan login dan hubungi Admin jika butuh bantuan lanjutan.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black text-center flex items-center justify-center gap-1.5 shadow-sm transition-all"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Kirim via WhatsApp</span>
                  </a>

                  <button
                    onClick={() => handleResolvePasswordRequest(req.id)}
                    className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 text-slate-600 border border-slate-200 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                    title="Tandai Selesai"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Selesai</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. HEADER PUSAT KENDALI ADMIN & TOOLBAR OPERASIONAL CEPAT */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 md:p-8 text-white shadow-xl border border-slate-700/60 relative overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-500/30">
                Pusat Kendali Admin & Keuangan (Finance)
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline">•</span>
              <span className="text-xs text-slate-300 font-medium hidden sm:inline">
                Single Pane of Glass: Seluruh Divisi & Arus Kas Konsumen
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Dashboard Operasional & Keuangan Workshop
            </h1>
            <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Pantau arus kas masuk, piutang tagihan, status produksi 7 divisi, pendaftaran reseller, dan pesanan konsumen dalam satu layar terintegrasi.
            </p>
          </div>

          {/* Action Toolbar Admin 1-Klik */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Buat Order Baru */}
            <button
              onClick={onOpenNewOrder}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-emerald-600/30 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Buat Order Baru</span>
            </button>

            {/* Scan Barcode Kain */}
            <button
              onClick={() => onOpenBarcodeScanner?.()}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-600 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition-all cursor-pointer"
              title="Scan Barcode Bahan Kain & Aksesoris Gudang"
            >
              <QrCode className="h-4 w-4 text-emerald-400" />
              <span className="hidden sm:inline">Scan Barcode</span>
            </button>

            {/* Scan OCR Nota */}
            {onOpenReceiptOcr && (
              <button
                onClick={onOpenReceiptOcr}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-600 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition-all cursor-pointer"
                title="Scan OCR Foto Nota Belanja Bahan Baku"
              >
                <Receipt className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">OCR Nota</span>
              </button>
            )}

            {/* Absen Vermuk */}
            {onOpenAttendance && (
              <button
                onClick={onOpenAttendance}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-600 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition-all cursor-pointer"
                title="Presensi Wajah Biometrik & GPS Workshop"
              >
                <UserCheck className="h-4 w-4 text-indigo-400" />
                <span className="hidden sm:inline">Absen Vermuk</span>
              </button>
            )}

            {/* Bikin Surat Jalan */}
            {onOpenSuratJalan && (
              <button
                onClick={() => onOpenSuratJalan()}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-teal-800/90 hover:bg-teal-700 border border-teal-500/50 px-3.5 py-2.5 text-xs font-bold text-teal-100 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Buat & Cetak Surat Jalan Resmi Pengiriman Produk / Bahan Baku"
              >
                <FileText className="h-4 w-4 text-amber-300" />
                <span>Bikin Surat Jalan</span>
              </button>
            )}

            {/* Rantai Estafet Pipeline */}
            <button
              onClick={onOpenRelayPipeline}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer"
              title="Lihat Papan Rantai Estafet 10 Tahapan Produksi"
            >
              <Layers className="h-4 w-4" />
              <span>Rantai Estafet</span>
            </button>

            {/* Radar Canvassing (Sekolah & Kampus) */}
            {onNavigateTab && (
              <button
                onClick={() => onNavigateTab('marketing_canvassing')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer border border-emerald-400/40"
                title="Peta Radar Canvassing Sekolah, Kampus & Instansi Se-Jawa Barat"
              >
                <Compass className="h-4 w-4 text-amber-300" />
                <span>Radar Canvassing</span>
              </button>
            )}

            {/* Trafik Web (Live www.alhijaz-management-system.com) */}
            <button
              onClick={() => {
                if (onNavigateTab) {
                  onNavigateTab('web_analytics');
                } else {
                  setAdminMainView('WEB_TRAFFIC');
                }
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer border border-cyan-400/50"
              title="Pantau Trafik Web Live www.alhijaz-management-system.com"
            >
              <Globe className="h-4 w-4 text-cyan-200" />
              <span>Trafik Web (Live)</span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </button>
          </div>
        </div>

        {/* Quick Format Documents Download Sub-bar */}
        <div className="mt-6 pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Download className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-bold text-slate-300">Format Dokumen Resmi Siap Pakai:</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => downloadBlankSpkWordDoc()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-3 py-1.5 font-bold text-amber-300 transition-colors cursor-pointer"
              title="Unduh file dokumen format Word kosongan resmi AL HIJAZ GARMENT"
            >
              <FileText className="h-3.5 w-3.5 text-amber-400" />
              <span>Format Order Kosong (.DOCX)</span>
            </button>

            <button
              onClick={downloadRosterTemplateExcel}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 px-3 py-1.5 font-bold text-emerald-300 transition-colors cursor-pointer"
              title="Unduh file template Excel 24 baris dengan garis batas penuh dan judul instansi"
            >
              <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Format Excel Roster (24 Baris)</span>
            </button>

            <a
              href="/pesan"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 px-3 py-1.5 font-bold text-indigo-300 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Buka Portal Pesan Konsumen</span>
            </a>
          </div>
        </div>
      </div>

      {/* BILAH SWITCHER MODE: Operasional & Keuangan vs Trafik Web (Live) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setAdminMainView('OVERVIEW')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              adminMainView === 'OVERVIEW'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Operasional & Keuangan</span>
          </button>

          <button
            onClick={() => setAdminMainView('WEB_TRAFFIC')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              adminMainView === 'WEB_TRAFFIC'
                ? 'bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-600 text-white shadow-sm ring-1 ring-cyan-400/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Globe className="h-4 w-4 text-cyan-500" />
            <span>Trafik Web (Live www.alhijaz-management-system.com)</span>
            <span className="relative flex h-2 w-2 ml-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 pr-2 text-[11px] text-slate-500">
          <span>Mode Aktif:</span>
          <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            {adminMainView === 'OVERVIEW' ? 'Matriks SPK & Finansial' : '🌐 Real-time Beacon Analytics'}
          </span>
        </div>
      </div>

      {adminMainView === 'WEB_TRAFFIC' ? (
        <WebsiteVisitorAnalyticsSuite roleScope="ADMIN" />
      ) : (
        <>
          {/* 2. KARTU 5 PILAR KEUANGAN & TRAFIK WORKSHOP (FINANCIAL & VISITOR PULSE) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Pilar 1: Saldo Kas Likuid Bersih */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs relative overflow-hidden group hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Saldo Kas Likuid (Net)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              {formatRupiah(financeMetrics.netCashBalance)}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span className="text-emerald-600 font-bold">Total Masuk:</span> {formatRupiah(financeMetrics.totalRealizedIncome)}
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Pengeluaran:</span>
            <span className="font-bold text-rose-600">-{formatRupiah(financeMetrics.totalExpenses)}</span>
          </div>
        </div>

        {/* Pilar 2: Total Piutang Aktif Konsumen (Outstanding) */}
        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/50 via-white to-white p-5 shadow-xs relative overflow-hidden group hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">Total Piutang Konsumen</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-amber-950 tracking-tight">
              {formatRupiah(financeMetrics.totalReceivables)}
            </h3>
            <p className="text-[11px] text-amber-800 mt-1 font-medium">
              Dari {financeMetrics.waitingDpCount} pesanan baru + pelunasan
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-amber-100 flex items-center justify-between text-[11px]">
            <span className="text-amber-800">Menunggu DP 50%:</span>
            <span className="font-bold text-amber-900">{formatRupiah(financeMetrics.waitingDpAmount)}</span>
          </div>
        </div>

        {/* Pilar 3: Siap Tagih Pelunasan (Barang Beres QC) */}
        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-white p-5 shadow-xs relative overflow-hidden group hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider">Siap Tagih Pelunasan</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <BadgeCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-indigo-950 tracking-tight">
              {formatRupiah(financeMetrics.readyToCollectAmount)}
            </h3>
            <p className="text-[11px] text-indigo-700 mt-1 font-medium">
              {financeMetrics.readyToCollectCount} pesanan selesai QC, siap kirim
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-indigo-100 flex items-center justify-between text-[11px]">
            <span className="text-indigo-800">Syarat:</span>
            <span className="font-bold text-indigo-900">Pelunasan sebelum resi aktif</span>
          </div>
        </div>

        {/* Pilar 4: Total Omset Kotor Pesanan Berjalan */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs relative overflow-hidden group hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Omset Berjalan (Semua SPK)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <BarChart3 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              {formatRupiah(financeMetrics.totalGrossRevenue)}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Total {orders.length} pesanan terdaftar di sistem
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Aktif Diproduksi:</span>
            <span className="font-bold text-emerald-700">{divisionPulse.totalActive} SPK aktif</span>
          </div>
        </div>

        {/* Pilar 5: Trafik Pengunjung Live (www.alhijaz-management-system.com) */}
        <div 
          onClick={() => {
            if (onNavigateTab) {
              onNavigateTab('web_analytics');
            } else {
              setAdminMainView('WEB_TRAFFIC');
            }
          }}
          className="rounded-2xl border border-cyan-300/80 bg-gradient-to-br from-cyan-50/50 via-white to-sky-50/40 p-5 shadow-xs relative overflow-hidden group hover:border-cyan-400 transition-all cursor-pointer ring-1 ring-cyan-400/20"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-cyan-800 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-cyan-600" />
              Trafik Web (Live)
            </span>
            <span className="flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2 py-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
              100% Live
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-baseline gap-1">
              <span>Live Pulse</span>
              <span className="text-[10px] font-bold text-cyan-700 bg-cyan-100 px-1.5 py-0.5 rounded">Website</span>
            </h3>
            <p className="text-[11px] text-cyan-800 mt-1 font-semibold">
              Kunjungan www.alhijaz-management-system.com
            </p>
          </div>
          <div className="mt-3 pt-3 border-t border-cyan-100 flex items-center justify-between text-[11px]">
            <span className="text-cyan-700 font-bold">Buka Analisis:</span>
            <span className="font-extrabold text-cyan-900 flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
              Lihat Detail →
            </span>
          </div>
        </div>
      </div>

      {/* 3. URGENT ACTION DESK: TINDAKAN MENDESAK ADMIN KEUANGAN */}
      {(financeMetrics.waitingDpCount > 0 || financeMetrics.readyToCollectCount > 0) && (
        <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white">
                <Flame className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-black text-amber-950">
                Tindakan Mendesak Admin Keuangan (Urgent Action Desk)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
              {financeMetrics.waitingDpCount + financeMetrics.readyToCollectCount} Perlu Ditindaklanjuti
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Box 1: Pesanan Menunggu DP 50% */}
            {financeMetrics.waitingDpCount > 0 && (
              <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-ping" />
                    <h4 className="text-xs font-black text-amber-900">
                      {financeMetrics.waitingDpCount} Pesanan Baru Menunggu DP 50%
                    </h4>
                  </div>
                  <span className="text-xs font-bold text-amber-900 font-mono">
                    {formatRupiah(financeMetrics.waitingDpAmount)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Konsumen telah mengisi rencana order. Kirim invoice penawaran & verifikasi DP agar produksi dapat segera dipotong kainnya.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setFinanceFilter('WAITING_DP')}
                    className="flex-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 py-1.5 text-xs font-bold transition-colors cursor-pointer text-center"
                  >
                    Filter Pesanan Belum DP
                  </button>
                </div>
              </div>
            )}

            {/* Box 2: Pesanan Selesai QC Siap Tagih Pelunasan */}
            {financeMetrics.readyToCollectCount > 0 && (
              <div className="rounded-xl border border-indigo-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-indigo-500 animate-ping" />
                    <h4 className="text-xs font-black text-indigo-900">
                      {financeMetrics.readyToCollectCount} Pesanan Siap Tagih Pelunasan
                    </h4>
                  </div>
                  <span className="text-xs font-bold text-indigo-900 font-mono">
                    {formatRupiah(financeMetrics.readyToCollectAmount)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Produksi telah selesai dan lolos QC. Tagih pelunasan sisa 50% sebelum paket diserahkan ke kurir ekspedisi.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setFinanceFilter('WAITING_PAYMENT')}
                    className="flex-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 py-1.5 text-xs font-bold transition-colors cursor-pointer text-center"
                  >
                    Filter Siap Pelunasan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. OMNI-DIVISION LIVE ACTIVITY MATRIX (PANTAUAN 7 DIVISI WORKSHOP) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-600" />
              Matriks Pantauan 7 Divisi Workshop & Logistik
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Lihat beban kerja, antrean SPK, dan titik bottleneck di setiap divisi dalam satu pandangan utuh
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setDivisionFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                divisionFilter === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Semua Divisi
            </button>
            <button
              onClick={() => setDivisionFilter('MARKETING')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                divisionFilter === 'MARKETING' ? 'bg-amber-500 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Marketing
            </button>
            <button
              onClick={() => setDivisionFilter('DESAIN')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                divisionFilter === 'DESAIN' ? 'bg-purple-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Desain
            </button>
            <button
              onClick={() => setDivisionFilter('PURCHASING')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                divisionFilter === 'PURCHASING' ? 'bg-teal-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Purchasing
            </button>
            <button
              onClick={() => setDivisionFilter('PRODUKSI')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                divisionFilter === 'PRODUKSI' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Produksi
            </button>
            <button
              onClick={() => setDivisionFilter('QC_SHIPPING')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                divisionFilter === 'QC_SHIPPING' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              QC & Kirim
            </button>
          </div>
        </div>

        {/* Grid 7 Divisi */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {/* Divisi 1: Marketing & DP */}
          <div
            onClick={() => { setDivisionFilter('MARKETING'); setFinanceFilter('WAITING_DP'); }}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer ${
              divisionFilter === 'MARKETING' ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-[10px] font-black uppercase tracking-wider">1. Marketing</span>
              <Users className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.marketingCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Menunggu Tagihan DP</p>
          </div>

          {/* Divisi 2: Desain & Mockup */}
          <div
            onClick={() => setDivisionFilter('DESAIN')}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer ${
              divisionFilter === 'DESAIN' ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-purple-700">
              <span className="text-[10px] font-black uppercase tracking-wider">2. Desain</span>
              <Palette className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.designCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Mockup & Approval</p>
          </div>

          {/* Divisi 3: Purchasing & Kain */}
          <div
            onClick={() => setDivisionFilter('PURCHASING')}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer ${
              divisionFilter === 'PURCHASING' ? 'bg-teal-50 border-teal-300 ring-2 ring-teal-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-teal-700">
              <span className="text-[10px] font-black uppercase tracking-wider">3. Purchasing</span>
              <Package className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.purchasingCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Belanja Bahan Kain</p>
          </div>

          {/* Divisi 4: Cutting Meja Potong */}
          <div
            onClick={() => setDivisionFilter('PRODUKSI')}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer ${
              divisionFilter === 'PRODUKSI' ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-blue-700">
              <span className="text-[10px] font-black uppercase tracking-wider">4. Cutting</span>
              <Scissors className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.cuttingCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Pola & Meja Potong</p>
          </div>

          {/* Divisi 5: Sablon & Bordir */}
          <div
            onClick={() => setDivisionFilter('PRODUKSI')}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer ${
              divisionFilter === 'PRODUKSI' ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-indigo-700">
              <span className="text-[10px] font-black uppercase tracking-wider">5. Sablon/Bordir</span>
              <Flame className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.appCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Cetak DTF & Bordir</p>
          </div>

          {/* Divisi 6: Sewing (Jahit) */}
          <div
            onClick={() => setDivisionFilter('PRODUKSI')}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer ${
              divisionFilter === 'PRODUKSI' ? 'bg-cyan-50 border-cyan-300 ring-2 ring-cyan-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-cyan-700">
              <span className="text-[10px] font-black uppercase tracking-wider">6. Jahit (Sewing)</span>
              <Layers className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.sewingCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Perakitan Baju</p>
          </div>

          {/* Divisi 7: QC, Finishing & Kirim */}
          <div
            onClick={() => setDivisionFilter('QC_SHIPPING')}
            className={`rounded-xl p-3.5 border transition-all cursor-pointer col-span-2 sm:col-span-1 ${
              divisionFilter === 'QC_SHIPPING' ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-400/20' : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/80'
            }`}
          >
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-[10px] font-black uppercase tracking-wider">7. QC & Kirim</span>
              <Truck className="h-4 w-4" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">{divisionPulse.qcCount + divisionPulse.shippingCount}</span>
              <span className="text-[10px] text-slate-500 ml-1">SPK</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 truncate">Packing & Ekspedisi</p>
          </div>
        </div>
      </div>

      {/* 5. TABEL UTAMA PESANAN DENGAN FILTER FINANSIAL & AKSI CEPAT */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        {/* Header Tabel & Bilah Filter Cepat */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                Daftar Pesanan & Status Tagihan Konsumen
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan {filteredOrders.length} dari total {orders.length} pesanan workshop
              </p>
            </div>

            {/* Input Pencarian SPK / Konsumen */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Cari SPK, Nama, Pakaian, No WA..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:outline-none transition-colors"
              />
              {searchKeyword && (
                <button
                  onClick={() => setSearchKeyword('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Tombol Filter Status Finansial */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              onClick={() => setFinanceFilter('ALL')}
              className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                financeFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua Status ({orders.length})
            </button>

            <button
              onClick={() => setFinanceFilter('WAITING_DP')}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                financeFilter === 'WAITING_DP'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>Menunggu DP ({financeMetrics.waitingDpCount})</span>
            </button>

            <button
              onClick={() => setFinanceFilter('IN_PRODUCTION')}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                financeFilter === 'IN_PRODUCTION'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              <span>DP Lunas (Sedang Diproduksi)</span>
            </button>

            <button
              onClick={() => setFinanceFilter('WAITING_PAYMENT')}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                financeFilter === 'WAITING_PAYMENT'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-indigo-400" />
              <span>Siap Tagih Pelunasan ({financeMetrics.readyToCollectCount})</span>
            </button>

            <button
              onClick={() => setFinanceFilter('PAID_COMPLETED')}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                financeFilter === 'PAID_COMPLETED'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Lunas 100% (Selesai)</span>
            </button>
          </div>
        </div>

        {/* Tabel Data dengan Sticky Header */}
        <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 bg-white shadow-xs relative scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-20 shadow-xs">
              <tr className="sticky top-0 z-20 bg-indigo-100 text-indigo-950 font-bold uppercase tracking-wider text-[11px] border-b border-indigo-200 shadow-xs">
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950">No SPK & Tanggal</th>
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950">Pelanggan / Instansi</th>
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950">Spesifikasi Pakaian</th>
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950">Total Nilai & Status Kas</th>
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950">Posisi Divisi Saat Ini</th>
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950 text-center">Deadline</th>
                <th className="sticky top-0 z-20 bg-indigo-100 py-3.5 px-4 text-indigo-950 text-right">Aksi Admin 1-Klik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <FileText className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-xs font-semibold">Tidak ada data pesanan yang sesuai filter saat ini.</p>
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((ord) => {
                  const isUnpaid = ord.paymentStatus === 'UNPAID';
                  const isDpPaid = ord.paymentStatus === 'DP_PAID';
                  const isFullPaid = ord.paymentStatus === 'PAID';
                  const isReadyForFinal = ord.productionStatus === 'WAITING_FINAL_PAYMENT';

                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* SPK ID & Tanggal */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 text-xs">
                            {ord.id}
                          </span>
                          <button
                            onClick={() => handleCopy(ord.id, ord.id)}
                            title="Salin Nomor SPK"
                            className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                          >
                            {copiedId === ord.id ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {ord.orderDate ? formatDateIndo(ord.orderDate) : 'Hari ini'}
                        </span>
                      </td>

                      {/* Nama Pelanggan */}
                      <td className="py-3.5 px-4 align-middle">
                        <span className="font-bold text-slate-900 block truncate max-w-[160px]">
                          {ord.customerName}
                        </span>
                        <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-400">
                          <Phone className="h-3 w-3 text-slate-400" />
                          <span>{ord.customerPhone || '0831-7310-3143'}</span>
                        </div>
                      </td>

                      {/* Spesifikasi & Qty */}
                      <td className="py-3.5 px-4 align-middle">
                        <span className="font-semibold text-slate-800 block truncate max-w-[170px]">
                          {ord.productType}
                        </span>
                        <span className="text-[11px] text-indigo-600 font-bold block mt-0.5">
                          {ord.totalQty} pcs {ord.fabricType ? `• ${ord.fabricType}` : ''}
                        </span>
                      </td>

                      {/* Total Nilai & Status Pembayaran */}
                      <td className="py-3.5 px-4 align-middle">
                        <span className="font-mono font-bold text-slate-900 block">
                          {formatRupiah(ord.totalPrice || 0)}
                        </span>
                        <div className="mt-1">
                          {isUnpaid && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Menunggu DP 50%
                            </span>
                          )}
                          {isDpPaid && (
                            <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
                              isReadyForFinal
                                ? 'text-indigo-800 bg-indigo-50 border border-indigo-300 animate-pulse'
                                : 'text-blue-700 bg-blue-50 border border-blue-200'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${isReadyForFinal ? 'bg-indigo-600' : 'bg-blue-500'}`} />
                              {isReadyForFinal ? 'Siap Tagih Pelunasan' : 'DP 50% Terverifikasi'}
                            </span>
                          )}
                          {isFullPaid && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Lunas 100%
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Posisi Divisi Saat Ini */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="space-y-1">
                          <span className="inline-block text-[11px] font-black px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                            {ord.productionStatus}
                          </span>
                          <p className="text-[10px] text-slate-400 truncate max-w-[160px]">
                            {ord.currentDepartmentNotice || 'Sesuai alur standar workshop'}
                          </p>
                        </div>
                      </td>

                      {/* Deadline */}
                      <td className="py-3.5 px-4 align-middle text-center">
                        <span className="font-mono text-xs font-bold text-slate-700 block">
                          {ord.deadline}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Tenggat Kirim
                        </span>
                      </td>

                      {/* Aksi Cepat Admin 1-Klik */}
                      <td className="py-3.5 px-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* Tombol Edit Pesanan & Invoice */}
                          {onEditOrder && (
                            <button
                              onClick={() => onEditOrder(ord)}
                              className="flex items-center gap-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Edit Rincian Pesanan & Invoice"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                          )}

                          {/* Tombol Cetak Invoice Resmi */}
                          <button
                            onClick={() => onViewInvoice(ord)}
                            className="flex items-center gap-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                            title="Cetak Faktur Penawaran / Invoice Resmi Pelanggan"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Invoice</span>
                          </button>

                          {/* Tombol Cetak SPK Produksi */}
                          <button
                            onClick={() => onViewSpk(ord)}
                            className="flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                            title="Cetak SPK Instruksi Produksi Meja Potong & Sablon"
                          >
                            <FileText className="h-3.5 w-3.5 text-slate-500" />
                            <span>SPK</span>
                          </button>

                          {/* Tombol Tagih WA (Jika Unpaid atau Ready for Final) */}
                          {isUnpaid && (
                            <button
                              onClick={() => handleSendPaymentReminder(ord, 'DP')}
                              className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[11px] font-bold transition-colors shadow-2xs cursor-pointer"
                              title="Kirim Invoice & Tagihan DP 50% via WhatsApp"
                            >
                              <Send className="h-3 w-3" />
                              <span>Tagih DP</span>
                            </button>
                          )}

                          {isReadyForFinal && (
                            <button
                              onClick={() => handleSendPaymentReminder(ord, 'PELUNASAN')}
                              className="flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 text-[11px] font-bold transition-colors shadow-2xs cursor-pointer animate-bounce"
                              title="Kirim Foto QC & Tagih Pelunasan via WhatsApp"
                            >
                              <Send className="h-3 w-3" />
                              <span>Tagih Lunas</span>
                            </button>
                          )}

                          {/* Link Tracking Live */}
                          <a
                            href={`/track/${ord.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            title="Buka Halaman Pelacakan Live Konsumen"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginasi Tabel Pesanan Admin */}
        <DataTablePagination
          currentPage={orderPage}
          pageSize={orderPageSize}
          totalItems={filteredOrders.length}
          onPageChange={setOrderPage}
          onPageSizeChange={setOrderPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          itemName="Pesanan"
        />
      </div>
      </>
    )}
    </div>
  );
};
