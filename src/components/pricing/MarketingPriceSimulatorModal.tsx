'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  X,
  Shirt,
  Check,
  Copy,
  Percent,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Layers,
  Award,
  FileText,
  Phone,
  Factory,
  Users,
  User,
  Info
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { calculateDynamicOrderHpp } from '@/lib/hppCalculationEngine';
import { getStoredMasterData } from '@/lib/masterDataService';
import { ARMEY_COMPANY_INFO } from '@/components/marketing/MarketingCanvassingHunterView';

interface MarketingPriceSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  onOpenProposalModal?: (customData?: any) => void;
  onApplyToNewOrder?: (data: {
    productType: string;
    fabricType: string;
    totalQty: number;
    basePricePerPcs: number;
    totalPrice: number;
    notes?: string;
  }) => void;
}

// Preset Tipe Produk Standar Industri Konveksi AL HIJAZ
const APPAREL_PRODUCTS = [
  {
    id: 'kemeja_pdh',
    name: 'Kemeja PDH / PDL / Workshirt',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Japan Drill Original (Verlando / Taipan)',
    supportedFabrics: [
      'Japan Drill Original (Verlando / Taipan)',
      'American Drill 1919 Grade-A',
      'Nagata Drill Premium Lembut',
      'Ripstop Tornado Tactical',
      'Baby Canvas Katun'
    ],
    defaultQty: 50,
  },
  {
    id: 'jaket_varsity',
    name: 'Jaket Varsity Angkatan (Fleece x Leather)',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Cotton Fleece 280-330 GSM + Lengan Oscar',
    supportedFabrics: [
      'Cotton Fleece 280-330 GSM + Lengan Oscar',
      'Full Heavy Cotton Fleece 330 GSM',
      'Taslan Milky Waterproof',
      'Micro Despo Windbreaker'
    ],
    defaultQty: 100,
  },
  {
    id: 'jaket_hoodie',
    name: 'Jaket Hoodie / Zipper Kelas',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Cotton Fleece Tebal 280-300 GSM',
    supportedFabrics: [
      'Cotton Fleece Tebal 280-300 GSM',
      'Baby Terry Katun Adem',
      'Taslan Waterproof Furing Polar'
    ],
    defaultQty: 50,
  },
  {
    id: 'kaos_combed',
    name: 'Kaos Event / Angkatan (T-Shirt)',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Cotton Combed 24s Reaktif OEKO-TEX',
    supportedFabrics: [
      'Cotton Combed 24s Reaktif OEKO-TEX',
      'Cotton Combed 30s Super Adem',
      'Cotton Bamboo 30s Anti-Bakteri',
      'Heavyweight Cotton 16s Vintage'
    ],
    defaultQty: 100,
  },
  {
    id: 'polo_shirt',
    name: 'Polo Shirt Wangky Bordir',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Lacoste CVC 24s Pique Premium',
    supportedFabrics: [
      'Lacoste CVC 24s Pique Premium',
      'Lacoste Katun 20s Pique',
      'Dryfit Pique Olahraga'
    ],
    defaultQty: 36,
  },
  {
    id: 'jas_almamater',
    name: 'Jas Almamater Kampus & Sekolah',
    category: 'KONVEKSI' as const,
    defaultFabric: 'High Twist Elegan + Furing Dormeuil',
    supportedFabrics: [
      'High Twist Elegan + Furing Dormeuil',
      'American Drill 1919 Furing Penuh',
      'Nagata Drill Furing Penuh'
    ],
    defaultQty: 100,
  },
  {
    id: 'rompi_lapangan',
    name: 'Rompi Lapangan / Tactical / Vest KKN',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Ripstop Tornado + Furing Jaring',
    supportedFabrics: [
      'Ripstop Tornado + Furing Jaring',
      'Japan Drill + Furing Jaring',
      'Taslan Waterproof Outdoor'
    ],
    defaultQty: 40,
  },
  {
    id: 'setelan_olahraga',
    name: 'Setelan Olahraga Siswa (Training & Baju)',
    category: 'KONVEKSI' as const,
    defaultFabric: 'Atasan Dryfit + Celana Lotto Tebal',
    supportedFabrics: [
      'Atasan Dryfit + Celana Lotto Tebal',
      'Atasan TC Katun + Celana Diadora Tebal',
      'Atasan Dryfit Milano + Celana Adidas Poly'
    ],
    defaultQty: 100,
  },
  {
    id: 'jersey_sublim',
    name: 'Jersey Printing Sublim Full-Custom',
    category: 'SUBLIME' as const,
    defaultFabric: 'Dryfit Milano Anti-UV Premium',
    supportedFabrics: [
      'Dryfit Milano Anti-UV Premium',
      'Dryfit Benzema Sisik Halus',
      'Dryfit Brazil Pori Halus'
    ],
    defaultQty: 24,
  },
];

export const MarketingPriceSimulatorModal: React.FC<MarketingPriceSimulatorModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  onOpenProposalModal,
  onApplyToNewOrder,
}) => {
  const isOwnerOrAdmin = ['owner', 'admin'].includes(currentRole);

  // State Input Simulasi
  const [selectedProductId, setSelectedProductId] = useState<string>('kemeja_pdh');
  const [selectedFabric, setSelectedFabric] = useState<string>('Japan Drill Original (Verlando / Taipan)');
  const [sewingMode, setSewingMode] = useState<'INTERNAL' | 'MAKLON'>('INTERNAL');
  const [customMaklonCost, setCustomMaklonCost] = useState<number>(0);
  
  // Aplikasi Bordir & Sablon
  const [embroideryPointCount, setEmbroideryPointCount] = useState<number>(4); // Default 4 titik bordir kemeja
  const [hasBackLargeEmbroidery, setHasBackLargeEmbroidery] = useState<boolean>(false);
  const [screenPrintOption, setScreenPrintOption] = useState<'none' | 'dtf_1' | 'dtf_2' | 'plastisol'>('none');
  
  // Fitur Tambahan
  const [isLongSleeve, setIsLongSleeve] = useState<boolean>(false);
  const [hasLining, setHasLining] = useState<boolean>(false);
  const [hasReflector, setHasReflector] = useState<boolean>(false);
  const [hasTwoColors, setHasTwoColors] = useState<boolean>(false);
  const [jumboCount, setJumboCount] = useState<number>(0);

  // Kuantitas & Input Harga Penawaran Marketing
  const [qty, setQty] = useState<number>(100);
  const [sellingPriceInput, setSellingPriceInput] = useState<number>(165000); // Default input Rp 165.000

  // State Sensor HPP (Hanya Owner/Admin yang bisa toggle buka)
  const [revealHppToAdmin, setRevealHppToAdmin] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  // Sinkronisasi pilihan bahan saat ganti produk
  const currentProduct = useMemo(() => {
    return APPAREL_PRODUCTS.find((p) => p.id === selectedProductId) || APPAREL_PRODUCTS[0];
  }, [selectedProductId]);

  useEffect(() => {
    setSelectedFabric(currentProduct.defaultFabric);
    // Sesuaikan default penawaran awal yang wajar
    if (selectedProductId === 'kemeja_pdh') {
      setSellingPriceInput(165000);
      setEmbroideryPointCount(4);
      setScreenPrintOption('none');
    } else if (selectedProductId === 'jaket_varsity') {
      setSellingPriceInput(220000);
      setEmbroideryPointCount(3);
      setScreenPrintOption('none');
    } else if (selectedProductId === 'kaos_combed') {
      setSellingPriceInput(65000);
      setEmbroideryPointCount(0);
      setScreenPrintOption('dtf_2');
    } else if (selectedProductId === 'jas_almamater') {
      setSellingPriceInput(135000);
      setEmbroideryPointCount(2);
      setScreenPrintOption('none');
    } else {
      setSellingPriceInput(120000);
    }
  }, [selectedProductId]);

  // Kalkulasi HPP Riil Pabrik dari Master Data Terpusat
  const hppResult = useMemo(() => {
    const decorationsList: { technique: string; pointsOrMeterCount: number }[] = [];
    
    if (embroideryPointCount > 0) {
      decorationsList.push({
        technique: 'BORDIR_TITIK',
        pointsOrMeterCount: embroideryPointCount,
      });
    }

    if (hasBackLargeEmbroidery) {
      decorationsList.push({
        technique: 'BORDIR_PUNGGUNG_BESAR',
        pointsOrMeterCount: 1,
      });
    }

    if (screenPrintOption === 'dtf_1') {
      decorationsList.push({ technique: 'DTF_1', pointsOrMeterCount: 1 });
    } else if (screenPrintOption === 'dtf_2') {
      decorationsList.push({ technique: 'DTF_2', pointsOrMeterCount: 1 });
    } else if (screenPrintOption === 'plastisol') {
      decorationsList.push({ technique: 'PLASTISOL', pointsOrMeterCount: 1 });
    }

    return calculateDynamicOrderHpp({
      category: currentProduct.category,
      productName: currentProduct.name,
      qty: Math.max(1, Number(qty) || 1),
      fabricOrMediaName: selectedFabric,
      sewingType: sewingMode,
      customMaklonSewingCost: customMaklonCost > 0 ? customMaklonCost : undefined,
      decorations: decorationsList,
      isLongSleeve,
      hasLining,
      hasReflector,
      hasTwoColors,
      jumboPcsCount: Number(jumboCount) || 0,
    });
  }, [
    currentProduct,
    selectedFabric,
    sewingMode,
    customMaklonCost,
    embroideryPointCount,
    hasBackLargeEmbroidery,
    screenPrintOption,
    isLongSleeve,
    hasLining,
    hasReflector,
    hasTwoColors,
    jumboCount,
    qty,
  ]);

  // Perhitungan Persentase Laba Berdasarkan Input Harga Jual Marketing
  const pricingAnalysis = useMemo(() => {
    const price = Number(sellingPriceInput) || 0;
    const hpp = hppResult.estimatedHppPerUnit;
    const totalOrderQty = Math.max(1, Number(qty) || 1);

    if (price <= 0) {
      return {
        marginPercent: 0,
        profitPerPcs: 0,
        totalRevenue: 0,
        totalProfit: 0,
        commissionPercent: 0,
        totalCommission: 0,
        statusLevel: 'DANGER' as const,
        statusBadge: 'Harga Belum Diisi',
        badgeColor: 'bg-slate-100 text-slate-700 border-slate-300',
        floorPrice: Math.ceil((hpp / 0.85) / 1000) * 1000,
      };
    }

    const profitPerPcs = price - hpp;
    const marginPercent = Math.round((profitPerPcs / price) * 100);
    const totalRevenue = price * totalOrderQty;
    const totalProfit = profitPerPcs * totalOrderQty;

    // Batas Aman & Persentase Komisi
    // Margin >= 30% : Komisi 3% (Hijau Sangat Sehat)
    // Margin 20% - 29% : Komisi 2% (Biru Sehat)
    // Margin 10% - 19% : Komisi 0% (Kuning Tipis)
    // Margin < 10% : Komisi 0% (Merah Kritis)
    let commissionPercent = 0;
    let statusLevel: 'EXCELLENT' | 'HEALTHY' | 'WARNING' | 'DANGER' = 'DANGER';
    let statusBadge = '';
    let badgeColor = '';

    if (marginPercent >= 30) {
      commissionPercent = 3.0;
      statusLevel = 'EXCELLENT';
      statusBadge = `SANGAT SEHAT & TARGET TERCAPAI (${marginPercent}%)`;
      badgeColor = 'bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/30';
    } else if (marginPercent >= 20) {
      commissionPercent = 2.0;
      statusLevel = 'HEALTHY';
      statusBadge = `MEMENUHI STANDAR SOP (${marginPercent}%)`;
      badgeColor = 'bg-blue-600 text-white border-blue-400 shadow-blue-500/30';
    } else if (marginPercent >= 10) {
      commissionPercent = 0;
      statusLevel = 'WARNING';
      statusBadge = `MARGIN SANGAT TERTIPIS (${marginPercent}%)`;
      badgeColor = 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/30';
    } else {
      commissionPercent = 0;
      statusLevel = 'DANGER';
      statusBadge = `PERINGATAN KRITIS: LABA HANYA ${marginPercent}%!`;
      badgeColor = 'bg-rose-600 text-white border-rose-400 shadow-rose-600/40 animate-pulse';
    }

    const totalCommission = Math.round((totalRevenue * commissionPercent) / 100);
    const floorPrice = Math.ceil((hpp / 0.80) / 1000) * 1000; // Harga batas margin 20%

    return {
      marginPercent,
      profitPerPcs,
      totalRevenue,
      totalProfit,
      commissionPercent,
      totalCommission,
      statusLevel,
      statusBadge,
      badgeColor,
      floorPrice,
    };
  }, [sellingPriceInput, hppResult.estimatedHppPerUnit, qty]);

  // Generate Teks WhatsApp Penawaran Konsumen
  const quotationWhatsAppText = useMemo(() => {
    return `*PENAWARAN RESMI APPAREL & SERAGAM - AL HIJAZ GARMENT*
--------------------------------------------------------------------------------
Halo Bapak/Ibu / Rekan Panitia, terima kasih telah menghubungi *AL HIJAZ GARMENT*.
Berikut kami sampaikan rincian estimasi resmi untuk rencana pesanan:

👕 *Item Produk:* ${currentProduct.name}
🧵 *Bahan Kain Pilihan:* ${selectedFabric}
📦 *Kuantitas Pesanan:* ${qty} Pcs
🎨 *Aplikasi Dekorasi:*
${embroideryPointCount > 0 ? `• Bordir Komputer Presisi (${embroideryPointCount} Titik Logo & Identitas)\n` : ''}${hasBackLargeEmbroidery ? '• Bordir Punggung Besar Belakang\n' : ''}${screenPrintOption !== 'none' ? `• Sablon Kualitas Distro (${screenPrintOption.toUpperCase()})\n` : ''}${isLongSleeve ? '• Variasi Pola Lengan Panjang\n' : ''}${hasLining ? '• Lapisan Furing Dalam Penuh\n' : ''}${hasReflector ? '• Scotlight Reflektor Safety 3M\n' : ''}${hasTwoColors ? '• Kombinasi 2 Warna Bahan Kain\n' : ''}
💰 *HARGA PENAWARAN RESMI:*
👉 *${formatRupiah(Number(sellingPriceInput) || 0)} / pcs*
Total Investasi (${qty} pcs): *${formatRupiah(pricingAnalysis.totalRevenue)}*

✨ *FASILITAS KEMITRAAN RESMI DARI PABRIK:*
1. GRATIS Pembuatan Desain Mockup Visual 3D
2. GRATIS Paket Sampel Fisik Bahan Kain & Fitting Size
3. Jahitan Rapi Standar Garment Bergaransi 100% Ganti Baru
4. Legalitas Berbadan Hukum Lengkap (AL HIJAZ GARMENT - NIB: 2009220008007)

Alamat Workshop: Jl. Kp baru no 38, Kel Cigending, RT/RW 003/005 Kec. Ujung Berung Kota Bandung
Hotline Sales: 0821-2563-3154 / +62 831-7310-3143

Siap kami jadwalkan pengantaran sampel dan antrean produksi pabrik ya kak! 🙏`;
  }, [
    currentProduct.name,
    selectedFabric,
    qty,
    embroideryPointCount,
    hasBackLargeEmbroidery,
    screenPrintOption,
    isLongSleeve,
    hasLining,
    hasReflector,
    hasTwoColors,
    sellingPriceInput,
    pricingAnalysis.totalRevenue,
  ]);

  const isHardLocked = !isOwnerOrAdmin && pricingAnalysis.marginPercent < 15;

  const handleCopyQuotationText = () => {
    if (isHardLocked) {
      alert('⛔ PERINGATAN KERAS MARKETING!\n\nHarga yang Anda masukkan menghasilkan estimasi laba di bawah 15% (kritis/berisiko kerugian produksi pabrik).\n\nSilakan naikkan harga jual atau konsultasikan terlebih dahulu dengan Owner sebelum memberikan penawaran ini ke konsumen.');
      return;
    }
    navigator.clipboard.writeText(quotationWhatsAppText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
    alert('✓ Teks penawaran resmi berhasil disalin ke clipboard! Siap dipaste ke WhatsApp konsumen.');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl rounded-3xl bg-slate-50 border border-slate-200/90 shadow-2xl overflow-hidden flex flex-col max-h-[94vh] my-auto">
        
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-4 sm:px-6 text-white flex items-center justify-between shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md border border-white/20">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Kalkulator Harga Jual & Simulasi Laba Penawaran
                </h2>
                {isOwnerOrAdmin ? (
                  <span className="rounded-full bg-amber-500/25 text-amber-300 border border-amber-400/30 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1">
                    <User className="h-3 w-3 text-amber-300" />
                    <span>Mode Owner / Admin</span>
                  </span>
                ) : (
                  <span className="rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-400" />
                    Penjualan Marketing
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Kalkulasi Margin Laba Otomatis Berdasarkan Arsitektur Biaya Produksi &bull; {ARMEY_COMPANY_INFO.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => setRevealHppToAdmin(!revealHppToAdmin)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  revealHppToAdmin
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-xs'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                }`}
                title="Tampilkan atau sembunyikan rincian HPP riil produksi khusus Owner/Admin"
              >
                {revealHppToAdmin ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                <span>{revealHppToAdmin ? 'HPP Riil: Tampil' : 'HPP Riil: Tersembunyi'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body Modal */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">

          {/* ========================================================================= */}
          {/* BANNER STATUS KELAYAKAN MARGIN HASIL SIMULASI                              */}
          {/* ========================================================================= */}
          <div className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all ${pricingAnalysis.badgeColor}`}>
            <div className="flex items-start gap-3.5">
              {pricingAnalysis.statusLevel === 'EXCELLENT' ? (
                <div className="p-2 rounded-xl bg-white/20 text-white shrink-0">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              ) : pricingAnalysis.statusLevel === 'HEALTHY' ? (
                <div className="p-2 rounded-xl bg-white/20 text-white shrink-0">
                  <Check className="h-6 w-6" />
                </div>
              ) : pricingAnalysis.statusLevel === 'WARNING' ? (
                <div className="p-2 rounded-xl bg-slate-950/20 text-slate-950 shrink-0">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              ) : (
                <div className="p-2 rounded-xl bg-white/25 text-white shrink-0">
                  <ShieldAlert className="h-6 w-6" />
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black tracking-wider uppercase opacity-90">
                    Hasil Simulasi Penawaran:
                  </span>
                  <span className="font-black text-sm sm:text-base">
                    {pricingAnalysis.statusBadge}
                  </span>
                </div>
                <p className="text-xs mt-1 opacity-95 leading-relaxed">
                  {pricingAnalysis.statusLevel === 'EXCELLENT' &&
                    'Margin keuntungan sangat sehat di atas standar SOP! Marketing berhak atas bonus komisi penuh dan penawaran sangat direkomendasikan untuk langsung diterbitkan.'}
                  {pricingAnalysis.statusLevel === 'HEALTHY' &&
                    'Margin memenuhi standar minimum SOP (20% - 29%). Penawaran aman dan layak closing dengan komisi marketing 2%.'}
                  {pricingAnalysis.statusLevel === 'WARNING' &&
                    'Perhatian: Margin penawaran mepet (10% - 19%). Tidak ada bonus komisi sales untuk pesanan ini dan dilarang memberikan diskon tambahan.'}
                  {pricingAnalysis.statusLevel === 'DANGER' &&
                    'PERINGATAN: Harga jual terlalu murah sehingga laba kotor di bawah 10%! Berisiko kerugian produksi. Dilarang menerbitkan penawaran ini tanpa persetujuan Owner!'}
                </p>
              </div>
            </div>

            {/* Stat Ringkas Nilai Laba & Komisi */}
            <div className="flex items-center gap-3 shrink-0 bg-black/15 p-3 rounded-xl border border-white/10 backdrop-blur-xs">
              <div className="text-center px-2">
                <span className="text-[10px] font-bold uppercase opacity-80 block">Persentase Laba</span>
                <span className="text-lg sm:text-xl font-black font-mono">
                  {pricingAnalysis.marginPercent}%
                </span>
              </div>
              <div className="h-8 w-px bg-white/20" />
              <div className="text-center px-2">
                <span className="text-[10px] font-bold uppercase opacity-80 block">Bonus Komisi</span>
                <span className="text-base sm:text-lg font-black font-mono">
                  {pricingAnalysis.commissionPercent > 0 ? `${pricingAnalysis.commissionPercent}%` : 'Rp 0'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* ========================================================================= */}
            {/* KOLOM KIRI (7/12): INPUT PARAMETER PESANAN (PRODUK, KAIN, JAHIT, BORDIR)  */}
            {/* ========================================================================= */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                  <Shirt className="h-4 w-4 text-indigo-600" />
                  <span>1. Tentukan Produk & Spesifikasi Kain</span>
                </h3>
                <span className="text-[11px] font-bold text-slate-500">
                  Rasio: {hppResult.consumptionMetersOrKg} {hppResult.consumptionMetersOrKg < 1 ? 'Kg' : 'Meter'} / pcs
                </span>
              </div>

              {/* Pilihan Produk */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Model / Jenis Apparel Pakaian:
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  {APPAREL_PRODUCTS.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pilihan Bahan Kain Riil */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilihan Bahan Baku Kain Resmi:
                </label>
                <select
                  value={selectedFabric}
                  onChange={(e) => setSelectedFabric(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  {currentProduct.supportedFabrics.map((fab) => (
                    <option key={fab} value={fab}>
                      {fab}
                    </option>
                  ))}
                </select>
              </div>

              {/* METODE PRODUKSI JAHIT: INTERNAL VS MAKLON LUAR */}
              <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Factory className="h-4 w-4 text-indigo-600" />
                    <span>Metode Produksi Jahit:</span>
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-indigo-700 border border-indigo-200">
                    Opsi Kapasitas Pabrik
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSewingMode('INTERNAL')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      sewingMode === 'INTERNAL'
                        ? 'bg-white border-indigo-600 shadow-xs ring-1 ring-indigo-500'
                        : 'bg-white/60 border-slate-200 hover:bg-white text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                      <span>Jahit Internal AL HIJAZ</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Upah borongan operator in-house
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSewingMode('MAKLON')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      sewingMode === 'MAKLON'
                        ? 'bg-white border-indigo-600 shadow-xs ring-1 ring-indigo-500'
                        : 'bg-white/60 border-slate-200 hover:bg-white text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-900">
                      <span>Maklon Jahit Luar (CMT)</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Sub-kon mitra luar saat overload
                    </span>
                  </button>
                </div>

                {sewingMode === 'MAKLON' && isOwnerOrAdmin && (
                  <div className="pt-2 flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600 shrink-0">
                      Tarif Maklon Jahit CMT (Rp/pcs):
                    </span>
                    <input
                      type="number"
                      placeholder="Standar sistem"
                      value={customMaklonCost || ''}
                      onChange={(e) => setCustomMaklonCost(Number(e.target.value) || 0)}
                      className="w-32 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-900"
                    />
                  </div>
                )}
              </div>

              {/* APLIKASI BORDIR KOMPUTER & SABLON */}
              <div className="space-y-3 pt-1">
                <span className="font-black text-xs text-slate-900 block">
                  2. Aplikasi Bordir Komputer Tajima & Sablon
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Bordir Titik */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">Jumlah Titik Bordir:</span>
                      <span className="text-[10px] font-extrabold text-indigo-600">
                        {embroideryPointCount} Titik
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2, 3, 4, 5, 6].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setEmbroideryPointCount(num)}
                          className={`flex-1 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            embroideryPointCount === num
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-500 block">
                      {embroideryPointCount === 4
                        ? '✓ Dada Kiri, Dada Kanan, Lengan Kiri & Lengan Kanan'
                        : embroideryPointCount > 0
                        ? `Rp ${formatRupiah(embroideryPointCount * 4000)} per pcs`
                        : 'Tanpa bordir (Polos)'}
                    </span>
                  </div>

                  {/* Sablon Alternatif */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <span className="font-bold text-slate-800 block">Aplikasi Sablon:</span>
                    <select
                      value={screenPrintOption}
                      onChange={(e) => setScreenPrintOption(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-900"
                    >
                      <option value="none">Tanpa Sablon</option>
                      <option value="dtf_1">Sablon DTF 1 Titik (A4)</option>
                      <option value="dtf_2">Sablon DTF 2 Titik (Dada + A3)</option>
                      <option value="plastisol">Sablon Manual Plastisol</option>
                    </select>
                    <span className="text-[10px] text-slate-500 block">
                      Cat oven curing tahan cuci sikat
                    </span>
                  </div>
                </div>

                {/* Checklist Bordir Punggung & Variasi */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasBackLargeEmbroidery}
                      onChange={(e) => setHasBackLargeEmbroidery(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span className="text-[11px] font-bold text-slate-800">+ Bordir Punggung</span>
                  </label>

                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLongSleeve}
                      onChange={(e) => setIsLongSleeve(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span className="text-[11px] font-bold text-slate-800">Lengan Panjang</span>
                  </label>

                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasLining}
                      onChange={(e) => setHasLining(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span className="text-[11px] font-bold text-slate-800">Furing Dalam</span>
                  </label>

                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasReflector}
                      onChange={(e) => setHasReflector(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span className="text-[11px] font-bold text-slate-800">Scotlight 3M</span>
                  </label>
                </div>
              </div>

              {/* Kuantitas Pesanan */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="w-1/2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jumlah Pesanan (Qty Pcs):
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value) || 1)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="w-1/2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jumlah Ukuran Jumbo (XXL/3XL):
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={jumboCount}
                    onChange={(e) => setJumboCount(Number(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* KOLOM KANAN (5/12): INPUT HARGA PENAWARAN & SENSOR HPP PABRIK             */}
            {/* ========================================================================= */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* KOTAK INPUT HARGA JUAL PENAWARAN (FITUR YANG DIMINTA USER) */}
              <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white rounded-2xl p-5 shadow-lg border border-indigo-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-300 tracking-wider uppercase flex items-center gap-1.5">
                    <DollarSign className="h-4 w-4" />
                    <span>3. Masukkan Harga Jual Penawaran</span>
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Live Simulator
                  </span>
                </div>

                <div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-black text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      step="1000"
                      value={sellingPriceInput}
                      onChange={(e) => setSellingPriceInput(Number(e.target.value) || 0)}
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-white text-slate-950 font-black text-xl sm:text-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/50 shadow-inner"
                      placeholder="Contoh: 165000"
                    />
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Ketik nominal harga jual per pcs yang ingin ditawarkan ke konsumen.
                  </span>
                </div>

                {/* Quick Preset Buttons (165rb, 145rb, 125rb, 110rb) */}
                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 block">Coba Simulasi Cepat:</span>
                  <div className="grid grid-cols-4 gap-1.5 text-xs font-mono font-bold">
                    <button
                      type="button"
                      onClick={() => setSellingPriceInput(165000)}
                      className="py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 transition-colors"
                    >
                      165 Ribu
                    </button>
                    <button
                      type="button"
                      onClick={() => setSellingPriceInput(145000)}
                      className="py-1 rounded bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-500/30 transition-colors"
                    >
                      145 Ribu
                    </button>
                    <button
                      type="button"
                      onClick={() => setSellingPriceInput(125000)}
                      className="py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30 transition-colors"
                    >
                      125 Ribu
                    </button>
                    <button
                      type="button"
                      onClick={() => setSellingPriceInput(110000)}
                      className="py-1 rounded bg-slate-800 hover:bg-slate-700 text-rose-400 border border-rose-500/30 transition-colors"
                    >
                      110 Ribu
                    </button>
                  </div>
                </div>

                {/* Rekomendasi Batas Bawah Harga Jual Pabrik */}
                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">Rekomendasi Harga Jual Pabrik:</span>
                  <span className="font-black text-amber-300 font-mono text-sm">
                    {formatRupiah(hppResult.recommendedBasePricePerUnit)} / pcs
                  </span>
                </div>
              </div>

              {/* RINCIAN HPP RIIL PABRIK (HANYA MUNCUL JIKA OWNER/ADMIN MEMBUKA AKSES) */}
              {isOwnerOrAdmin && revealHppToAdmin && (
                <div className="bg-white rounded-2xl border border-amber-300 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                    <span className="font-black text-xs text-slate-900 flex items-center gap-1.5">
                      <Unlock className="h-3.5 w-3.5 text-amber-600" />
                      <span>Rincian HPP Riil Pabrik (Mode Owner):</span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Khusus Internal
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-300 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Total HPP Riil Per Pcs:</span>
                      <span className="font-black text-sm text-slate-950 font-mono">
                        {formatRupiah(hppResult.estimatedHppPerUnit)}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
                      <div className="flex justify-between text-slate-600">
                        <span>• Bahan Kain:</span>
                        <span className="font-bold font-mono">{formatRupiah(hppResult.rawMaterialCost)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>• Ongkos Potong:</span>
                        <span className="font-bold font-mono">{formatRupiah(hppResult.cuttingCost)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>• Ongkos Jahit ({hppResult.sewingModeUsed}):</span>
                        <span className="font-bold font-mono">{formatRupiah(hppResult.sewingCost)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>• Bordir / Sablon:</span>
                        <span className="font-bold font-mono">{formatRupiah(hppResult.decorationCost)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>• Aksesoris & Finishing:</span>
                        <span className="font-bold font-mono">{formatRupiah(hppResult.accessoryCost + hppResult.finishingQcCost)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>• Overhead Workshop:</span>
                        <span className="font-bold font-mono">{formatRupiah(hppResult.overheadCost)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ESTIMASI KOMISI SALES & TOTAL PROYEKSI */}
              <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-emerald-900 flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-emerald-600" />
                    <span>Estimasi Bonus Komisi Marketing:</span>
                  </span>
                  <span className="font-black text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {pricingAnalysis.commissionPercent}% Cair
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-emerald-800">Total Komisi Pesanan ({qty} pcs):</span>
                  <span className="font-black text-base text-emerald-950 font-mono">
                    {formatRupiah(pricingAnalysis.totalCommission)}
                  </span>
                </div>
                <span className="text-[10px] text-emerald-700 block">
                  💡 Komisi dihitung otomatis dan cair bertahap saat konsumen melakukan pembayaran DP & pelunasan SPK.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Modal Action Buttons */}
        <div className="bg-white border-t border-slate-200 p-3 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>
              Harga Penawaran: <b>{formatRupiah(Number(sellingPriceInput) || 0)} / pcs</b> &bull; Laba: <b className="text-slate-900">{pricingAnalysis.marginPercent}%</b>
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Tombol Salin Teks WhatsApp */}
            <button
              type="button"
              onClick={handleCopyQuotationText}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 border border-slate-300 cursor-pointer active:scale-95 transition-all"
            >
              {copiedText ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedText ? 'Teks Tersalin!' : 'Salin Teks WA'}</span>
            </button>

            {/* Tombol Buat Surat Penawaran Resmi */}
            {onOpenProposalModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProposalModal({
                    potentialProducts: `${currentProduct.name} (${selectedFabric})`,
                    estimatedQty: `${qty} Pcs`,
                    materialSpec: selectedFabric,
                    finishingSpec: `Bordir Komputer Tajima (${embroideryPointCount} Titik) + Finishing Steam Uap Garment`,
                  });
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Buat Surat Penawaran A4</span>
              </button>
            )}

            {/* Tombol Terapkan ke Order Baru */}
            {onApplyToNewOrder && (
              isHardLocked ? (
                <button
                  type="button"
                  onClick={() => {
                    alert('⛔ DILARANG CLOSING ORDER!\n\nHarga penawaran ini menghasilkan margin laba di bawah 15% (berisiko boncos / tekor modal pabrik).\n\nSistem secara otomatis mengunci pembuatan SPK untuk harga ini demi melindungi profitabilitas workshop.\n\nSilakan naikkan harga jual atau konsultasikan langsung dengan Owner AL HIJAZ GARMENT.');
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all animate-pulse"
                  title="Dilarang Closing: Margin Laba < 15% (Risiko Boncos). Wajib Approval Owner!"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Terkunci (Margin &lt; 15% Boncos)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onApplyToNewOrder({
                      productType: currentProduct.name,
                      fabricType: selectedFabric,
                      totalQty: qty,
                      basePricePerPcs: Number(sellingPriceInput) || 0,
                      totalPrice: pricingAnalysis.totalRevenue,
                      notes: `Simulasi Laba: ${pricingAnalysis.marginPercent}% (Jahit: ${sewingMode}, Bordir: ${embroideryPointCount} titik).`,
                    });
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Input ke Pesanan Baru</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
