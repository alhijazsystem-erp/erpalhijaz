'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { PublicTrackingView } from '@/components/tracking/PublicTrackingView';
import { MockOrder } from '@/lib/mockData';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  Clock,
  Truck,
  Scissors,
  Shirt,
  Sparkles,
  Phone,
  MessageCircle,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  FileText,
  ChevronRight,
  Package,
  Layers,
  MapPin,
  ExternalLink,
  Zap,
  Building2
} from 'lucide-react';
import Link from 'next/link';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';
import { fetchOrderForTracking } from '@/actions/orders';

interface GeneralTrackingClientProps {
  initialOrders: MockOrder[];
}

interface RecentTrackedItem {
  id: string;
  spkNumber: string;
  customerName: string;
  productType?: string;
  updatedAt?: string;
}

function TrackingContent({ initialOrders }: GeneralTrackingClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [availableOrders, setAvailableOrders] = useState<MockOrder[]>(initialOrders);
  const [selectedId, setSelectedId] = useState<string>('');
  const [inputQuery, setInputQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [recentTracked, setRecentTracked] = useState<RecentTrackedItem[]>([]);

  // 1. Sinkronisasi order dari localStorage & URL param
  useEffect(() => {
    try {
      const stored = localStorage.getItem('armey_client_submitted_orders');
      if (stored) {
        const clientOrders: MockOrder[] = JSON.parse(stored);
        const combined = [...clientOrders, ...initialOrders];
        const seen = new Set<string>();
        const deduped = combined.filter((o) => {
          const key = o.spkNumber || o.id;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setAvailableOrders(deduped);
      }

      // Ambil recent tracked
      const rec = localStorage.getItem('armey_recent_tracked_orders');
      if (rec) {
        setRecentTracked(JSON.parse(rec));
      }
    } catch {
      // fallback
    }

    // Cek query parameter URL (misal: /track?q=SPK-xxx atau /track?id=xxx)
    const paramQ = searchParams?.get('q') || searchParams?.get('id');
    if (paramQ) {
      setInputQuery(paramQ);
      executeSearch(paramQ);
    }
  }, [searchParams, initialOrders]);

  // Simpan ke Recent Tracked
  const saveToRecent = (order: MockOrder) => {
    try {
      const item: RecentTrackedItem = {
        id: order.id,
        spkNumber: order.spkNumber || order.id,
        customerName: order.customerName || 'Pelanggan AL HIJAZ',
        productType: order.productType || 'Pakaian Custom',
        updatedAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      };
      const existingRaw = localStorage.getItem('armey_recent_tracked_orders');
      const existing: RecentTrackedItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const filtered = existing.filter((x) => x.spkNumber !== item.spkNumber && x.id !== item.id);
      const updated = [item, ...filtered].slice(0, 5);
      setRecentTracked(updated);
      localStorage.setItem('armey_recent_tracked_orders', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  // Helper pencarian order
  const executeSearch = async (queryText: string) => {
    const clean = queryText.trim().toLowerCase();
    if (!clean) return;

    setIsSearching(true);
    setSearchError(null);

    const cleanNorm = clean.replace(/[^a-z0-9]/g, '');
    const cleanDigits = clean.replace(/\D/g, '');

    // Cari di availableOrders lokal dulu
    const localMatch = availableOrders.find((o) => {
      const oIdNorm = (o.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const spkNorm = (o.spkNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const quotNorm = (o.quotationNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const phoneDigits = (o.customerPhone || '').replace(/\D/g, '');
      const isPhone = cleanDigits.length >= 4 && (phoneDigits.includes(cleanDigits) || cleanDigits.includes(phoneDigits));
      const isName = clean.length >= 4 && (o.customerName || '').toLowerCase().includes(clean);

      return (
        o.id.toLowerCase() === clean ||
        oIdNorm === cleanNorm ||
        (o.spkNumber && o.spkNumber.toLowerCase() === clean) ||
        spkNorm === cleanNorm ||
        (cleanNorm.length >= 3 && spkNorm.endsWith(cleanNorm)) ||
        (o.quotationNumber && o.quotationNumber.toLowerCase() === clean) ||
        quotNorm === cleanNorm ||
        isPhone ||
        isName
      );
    });

    if (localMatch) {
      setSelectedId(localMatch.spkNumber || localMatch.id);
      saveToRecent(localMatch);
      setIsSearching(false);
      return;
    }

    // Jika tidak ditemukan di memory lokal, fetch ke server action
    try {
      const serverMatch = await fetchOrderForTracking(clean);
      if (serverMatch) {
        setAvailableOrders((prev) => [serverMatch, ...prev]);
        setSelectedId(serverMatch.spkNumber || serverMatch.id);
        saveToRecent(serverMatch);
        setIsSearching(false);
        return;
      }
    } catch (err) {
      console.error('Error fetching order for tracking:', err);
    }

    // Jika benar-benar tidak ditemukan
    setIsSearching(false);
    setSearchError(
      `Pesanan dengan kata kunci "${queryText}" tidak ditemukan. Pastikan Nomor SPK, Nomor Invoice, atau Nomor WhatsApp yang Anda masukkan sudah sesuai saat konfirmasi pemesanan.`
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(inputQuery);
  };

  // Order yang sedang aktif dilacak
  const selectedOrder = useMemo(() => {
    if (!selectedId) return null;
    return availableOrders.find((o) => o.spkNumber === selectedId || o.id === selectedId) || null;
  }, [selectedId, availableOrders]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* HEADER UTAMA TRACKING */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 py-3 shadow-xl">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <Link href="/katalog" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
              <ArmeyAppLogo size="sm" showBadge={false} />
              <div>
                <h1 className="text-sm font-black tracking-tight text-white leading-tight flex items-center gap-1.5">
                  AL <span className="text-amber-400">HIJAZ</span>
                  <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-[9px] text-indigo-300 font-bold uppercase border border-indigo-500/30">
                    Live Tracking
                  </span>
                </h1>
                <p className="text-[10px] text-slate-400">Portal Pelacakan Produksi & Ekspedisi Resmi</p>
              </div>
            </Link>
          </div>

          {/* Quick Header Search saat order sedang ditampilkan */}
          {selectedOrder && (
            <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder="Lacak No. SPK lain..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
              >
                {isSearching ? '...' : 'Cari'}
              </button>
            </form>
          )}

          {/* Navigasi Katalog & Kontak */}
          <div className="flex items-center gap-2">
            <Link
              href="/katalog"
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-xs"
            >
              Katalog Produk
            </Link>

            <a
              href="https://wa.me/6283173103143?text=Halo%20Admin%20ARMEY%20Custom%2C%20saya%20ingin%20tanya%20status%20pesanan%20saya"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-all shadow-xs"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bantuan CS</span>
            </a>
          </div>
        </div>
      </header>

      {/* KONDISI 1: JIKA ORDER SEDANG DITAMPILKAN */}
      {selectedOrder ? (
        <div className="flex-1">
          {/* Sub-bar Kembali ke Pencarian */}
          <div className="bg-slate-900/80 border-b border-slate-800 px-4 py-2.5">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedId('');
                  setInputQuery('');
                  setSearchError(null);
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 text-indigo-400" />
                <span>← Lacak Pesanan Lain</span>
              </button>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Sedang melacak:</span>
                <span className="font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                  {selectedOrder.spkNumber || selectedOrder.id}
                </span>
                <span className="text-slate-300 hidden sm:inline">({selectedOrder.customerName})</span>
              </div>
            </div>
          </div>

          <main className="max-w-6xl mx-auto p-4 sm:p-6">
            <PublicTrackingView
              key={selectedId}
              targetOrderId={selectedId}
              initialOrder={selectedOrder}
            />
          </main>
        </div>
      ) : (
        /* KONDISI 2: TAMPILAN AWAL LANDING PORTAL TRACKING MANDIRI */
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-10">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
              <span>Transparansi 100% Produksi Garment & Konveksi AL HIJAZ</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight max-w-2xl mx-auto leading-tight">
              Lacak Progres Pesanan & <span className="bg-gradient-to-r from-amber-400 via-indigo-300 to-pink-400 bg-clip-text text-transparent">Resi Pengiriman</span> Anda
            </h2>

            <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
              Pantau tahapan pengerjaan seragam dan merchandise Anda secara real-time dari meja potong kain, sablon/bordir, hingga paket tiba di alamat tujuan.
            </p>
          </div>

          {/* Form Pencarian Utama */}
          <div className="max-w-2xl mx-auto">
            <form
              onSubmit={handleSearchSubmit}
              className="bg-slate-900/90 border border-slate-700/90 rounded-3xl p-3 sm:p-4 shadow-2xl backdrop-blur-md space-y-3"
            >
              <div className="relative flex items-center">
                <Search className="absolute left-4 h-5 w-5 text-indigo-400 shrink-0" />
                <input
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder="Masukkan No. SPK / Invoice / No. WhatsApp Pemesan..."
                  className="w-full pl-12 pr-28 sm:pr-32 py-3.5 bg-slate-950 border border-slate-800 rounded-2xl text-sm sm:text-base text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-medium"
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  className="absolute right-2 px-4 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-black text-xs sm:text-sm shadow-lg shadow-indigo-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isSearching ? 'Mencari...' : 'Lacak Pesanan'}
                </button>
              </div>

              {/* Tips & Contoh */}
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 px-2 gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-slate-500 font-semibold">Format pencarian:</span>
                  <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-amber-300">SPK-202610-001</span>
                  <span>atau</span>
                  <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-emerald-300">08123456789</span>
                </div>
                <span className="text-slate-500">Cek pesan WA saat konfirmasi DP</span>
              </div>
            </form>

            {/* Error Message Alert */}
            {searchError && (
              <div className="mt-4 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs space-y-2 animate-in fade-in duration-200">
                <p className="font-bold flex items-center gap-1.5">
                  <HelpCircle className="h-4 w-4 text-rose-400" />
                  Pesanan Belum Ditemukan
                </p>
                <p className="leading-relaxed text-slate-300">{searchError}</p>
                <div className="pt-1 flex items-center gap-2">
                  <a
                    href={`https://wa.me/6283173103143?text=${encodeURIComponent(
                      `Halo Admin AL HIJAZ GARMENT, saya mencari pesanan saya dengan nomor/kontak: ${inputQuery}, namun belum muncul di sistem tracking. Mohon bantuannya ya.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Tanyakan ke CS via WhatsApp</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* RIWAYAT PESANAN TERAKHIR (JIKA PERNAH LACAK DI PERANGKAT INI) */}
          {recentTracked.length > 0 && (
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" />
                  Pesanan Terakhir yang Anda Lacak:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('armey_recent_tracked_orders');
                    setRecentTracked([]);
                  }}
                  className="text-slate-500 hover:text-slate-300 underline text-[11px]"
                >
                  Bersihkan Riwayat
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recentTracked.map((item) => (
                  <button
                    key={item.spkNumber}
                    type="button"
                    onClick={() => {
                      setInputQuery(item.spkNumber);
                      executeSearch(item.spkNumber);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800 hover:border-indigo-500/50 text-left transition-all cursor-pointer shadow-sm group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-black text-amber-400 group-hover:text-amber-300">
                        {item.spkNumber}
                      </span>
                      <span className="text-[10px] text-slate-500">{item.updatedAt}</span>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{item.customerName}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.productType}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4 PILAR TRANSPARANSI PRODUKSI AL HIJAZ */}
          <div className="space-y-4 pt-4 border-t border-slate-900">
            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-white">Standar Estafet Produksi Workshop AL HIJAZ</h3>
              <p className="text-xs text-slate-400">Setiap pesanan melewati 10 tahapan kontrol kualitas ketat</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <FileText className="h-4 w-4" />
                </div>
                <h4 className="text-xs font-bold text-white">1. ACC Desain & SPK Online</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Periksa mockup visual resolusi tinggi dan tekan tombol persetujuan digital sebelum kain dipotong.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Scissors className="h-4 w-4" />
                </div>
                <h4 className="text-xs font-bold text-white">2. Meja Potong & Pola</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Bahan kain bersertifikat dipotong sesuai pola ukuran standar distro atau request khusus Anda.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center">
                  <Shirt className="h-4 w-4" />
                </div>
                <h4 className="text-xs font-bold text-white">3. Sablon, Bordir & Jahit</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Foto bukti pengerjaan bordir komputer dan jahitan rantai diunggah berkala oleh mandor workshop.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Truck className="h-4 w-4" />
                </div>
                <h4 className="text-xs font-bold text-white">4. QC & Resi Ekspedisi</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Pembersihan benang, steam uap, packing rapi, dan nomor resi kurir dapat langsung disalin dan dilacak.
                </p>
              </div>
            </div>
          </div>

          {/* KEAMANAN TRANSAKSI & REKENING RESMI */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-400/10 text-amber-400 border border-amber-400/20 shrink-0">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Keamanan Transaksi & Rekening Resmi Pembayaran</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                  Pembayaran hanya sah ke rekening resmi <b>Bank BCA: 2833-303-856</b> atas nama <b>AL HIJAZ GARMENT</b>.
                </p>
              </div>
            </div>

            <a
              href="https://wa.me/6283173103143"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors shrink-0 whitespace-nowrap"
            >
              Konfirmasi Pembayaran
            </a>
          </div>
        </main>
      )}

      {/* FOOTER MINI */}
      <footer className="border-t border-slate-800/80 bg-slate-950 px-4 py-4 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} <span className="font-semibold text-slate-300">PT AKSELARASI LANGKAH DIGITAL</span>. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-4 text-slate-400 font-medium">
            <Link href="/katalog" className="hover:text-white transition-colors">
              Katalog Produk
            </Link>
            <span>•</span>
            <a
              href="https://wa.me/6283173103143"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              Customer Care
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function GeneralTrackingClient({ initialOrders }: GeneralTrackingClientProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-400 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold tracking-wide">Memuat Portal Tracking AL HIJAZ...</p>
        </div>
      }
    >
      <TrackingContent initialOrders={initialOrders} />
    </Suspense>
  );
}
