'use client';

import React, { useState, useMemo } from 'react';
import {
  Calculator,
  X,
  Shirt,
  Check,
  Sparkles,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
  Clock,
  Layers,
  ChevronRight,
  Info,
  Package,
  Award
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { calculateDynamicOrderHpp } from '@/lib/hppCalculationEngine';

interface WebsiteQuickEstimatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Preset Model Pilihan Favorit Konsumen & Institusi
const CATALOG_PRESETS = [
  {
    id: 'kemeja_pdh',
    name: 'Kemeja PDH / PDL / Workshirt',
    category: 'KONVEKSI' as const,
    badge: 'Best Seller Kampus & BUMN',
    defaultFabric: 'Japan Drill Original (Verlando / Taipan)',
    supportedFabrics: [
      { name: 'Japan Drill Original (Verlando / Taipan)', note: 'Standar seragam premium, tebal, tidak luntur' },
      { name: 'American Drill 1919 Grade-A', note: 'Kuat, terjangkau, serat drill tegas' },
      { name: 'Nagata Drill Premium Lembut', note: 'Katun lebih banyak, adem & jatuh di badan' },
      { name: 'Ripstop Tornado Tactical', note: 'Anti robek motif kotak untuk lapangan/outdoor' },
    ],
    defaultQty: 50,
    defaultBordir: 4,
    defaultSablon: 'none',
    desc: 'Cocok untuk seragam kantor, ormawa kampus, himpunan, kemeja angkatan, dan komunitas.',
  },
  {
    id: 'jaket_varsity',
    name: 'Jaket Varsity Angkatan (Fleece x Leather)',
    category: 'KONVEKSI' as const,
    badge: 'Favorit SMA & BEM',
    defaultFabric: 'Cotton Fleece 280-330 GSM + Lengan Oscar',
    supportedFabrics: [
      { name: 'Cotton Fleece 280-330 GSM + Lengan Oscar', note: 'Bodi fleece tebal, lengan oscar leather sintetis lembut' },
      { name: 'Full Heavy Cotton Fleece 330 GSM', note: '100% full cotton fleece tebal & hangat' },
      { name: 'Taslan Milky Waterproof', note: 'Bahan jaket outdoor anti air & angin' },
    ],
    defaultQty: 60,
    defaultBordir: 3,
    defaultSablon: 'none',
    desc: 'Jaket ikonik sekolah, angkatan kuliah, dan komunitas dengan rib kerah garis premium.',
  },
  {
    id: 'jaket_hoodie',
    name: 'Jaket Hoodie / Zipper Kelas',
    category: 'KONVEKSI' as const,
    badge: 'Favorit Kelas',
    defaultFabric: 'Cotton Fleece Tebal 280-300 GSM',
    supportedFabrics: [
      { name: 'Cotton Fleece Tebal 280-300 GSM', note: 'Bulu halus dalam, hangat & nyaman dipakai harian' },
      { name: 'Baby Terry Katun Adem', note: 'Tekstur handuk lembut tidak panas di iklim tropis' },
    ],
    defaultQty: 40,
    defaultBordir: 1,
    defaultSablon: 'dtf_2',
    desc: 'Hoodie jumper atau zipper kantong kangaroo dengan tali serut katun & ujung besi.',
  },
  {
    id: 'kaos_combed',
    name: 'Kaos Event / Angkatan (T-Shirt)',
    category: 'KONVEKSI' as const,
    badge: 'Kualitas Distro',
    defaultFabric: 'Cotton Combed 24s Reaktif OEKO-TEX',
    supportedFabrics: [
      { name: 'Cotton Combed 24s Reaktif OEKO-TEX', note: 'Ketebalan pas, menyerap keringat, standar clothing' },
      { name: 'Cotton Combed 30s Super Adem', note: 'Lebih tipis dan lentur, sangat adem' },
      { name: 'Cotton Bamboo 30s Anti-Bakteri', note: 'Serat bambu alami, hypoallergenic & sejuk' },
    ],
    defaultQty: 100,
    defaultBordir: 0,
    defaultSablon: 'dtf_2',
    desc: 'Jahitan rantai pundak standar ekspor, rib leher spandek tidak mudah melar.',
  },
  {
    id: 'polo_shirt',
    name: 'Polo Shirt Wangky Bordir',
    category: 'KONVEKSI' as const,
    badge: 'Semi-Formal & Kasual',
    defaultFabric: 'Lacoste CVC 24s Pique Premium',
    supportedFabrics: [
      { name: 'Lacoste CVC 24s Pique Premium', note: 'Pori-pori pique rapi, adem, tidak berbulu' },
      { name: 'Lacoste Katun 20s Pique', note: 'Lebih tebal dan kokoh berwibawa' },
      { name: 'Dryfit Pique Olahraga', note: 'Khusus jersey polo olahraga golf / tenis' },
    ],
    defaultQty: 50,
    defaultBordir: 2,
    defaultSablon: 'none',
    desc: 'Kerah rajut katun tebal tidak melipat, belahan samping rapi bertulang bartek.',
  },
  {
    id: 'jas_almamater',
    name: 'Jas Almamater Kampus & Sekolah',
    category: 'KONVEKSI' as const,
    badge: 'Institusi & Kampus',
    defaultFabric: 'High Twist Elegan + Furing Dormeuil',
    supportedFabrics: [
      { name: 'High Twist Elegan + Furing Dormeuil', note: 'Mengkilap elegan, tidak kusut, berkelas' },
      { name: 'American Drill 1919 Furing Penuh', note: 'Kuat tahan lama untuk seragam tahunan' },
      { name: 'Nagata Drill Furing Penuh', note: 'Katun lembut berkualitas tinggi' },
    ],
    defaultQty: 100,
    defaultBordir: 2,
    defaultSablon: 'none',
    desc: 'Lengkap dengan kancing kuningan timbul berlogo, bantalan pundak busa, dan saku paspol.',
  },
  {
    id: 'rompi_lapangan',
    name: 'Rompi Lapangan / Tactical / Vest KKN',
    category: 'KONVEKSI' as const,
    badge: 'Outdoor & Relawan',
    defaultFabric: 'Ripstop Tornado + Furing Jaring',
    supportedFabrics: [
      { name: 'Ripstop Tornado + Furing Jaring', note: 'Bahan kotak kuat anti sobek + jaring hawa adem' },
      { name: 'Japan Drill + Furing Jaring', note: 'Tampilan formal semi-militer rapi' },
    ],
    defaultQty: 40,
    defaultBordir: 3,
    defaultSablon: 'none',
    desc: 'Banyak kantong fungsional dengan sleting YKK, tempat pulpen, dan pengatur pinggang.',
  },
  {
    id: 'jersey_sublim',
    name: 'Jersey Printing Sublim Full-Custom',
    category: 'SUBLIME' as const,
    badge: 'Full Printing Bebas Warna',
    defaultFabric: 'Dryfit Milano Anti-UV Premium',
    supportedFabrics: [
      { name: 'Dryfit Milano Anti-UV Premium', note: 'Motif zigzag halus, cepat kering, warna tajam' },
      { name: 'Dryfit Benzema Sisik Halus', note: 'Pori sisik heksagonal menyerap keringat maksimal' },
      { name: 'Dryfit Brazil Pori Halus', note: 'Elastis dan lentur untuk sepakbola / futsal' },
    ],
    defaultQty: 24,
    defaultBordir: 0,
    defaultSablon: 'none',
    desc: 'Tinta sublime Epson Original bersertifikat Jepang tidak luntur dan aman di kulit.',
  },
];

export const WebsiteQuickEstimatorModal: React.FC<WebsiteQuickEstimatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [selectedProductId, setSelectedProductId] = useState<string>('kemeja_pdh');
  const [selectedFabric, setSelectedFabric] = useState<string>('Japan Drill Original (Verlando / Taipan)');
  const [qty, setQty] = useState<number>(50);

  // Kustomisasi Bordir & Sablon
  const [embroideryPoints, setEmbroideryPoints] = useState<number>(4);
  const [hasBackLargeEmbroidery, setHasBackLargeEmbroidery] = useState<boolean>(false);
  const [screenPrintOption, setScreenPrintOption] = useState<'none' | 'dtf_1' | 'dtf_2' | 'plastisol'>('none');
  const [isLongSleeve, setIsLongSleeve] = useState<boolean>(false);
  const [hasReflector, setHasReflector] = useState<boolean>(false);

  // Ambil data produk terpilih
  const currentProduct = useMemo(() => {
    return CATALOG_PRESETS.find((p) => p.id === selectedProductId) || CATALOG_PRESETS[0];
  }, [selectedProductId]);

  // Saat ganti produk, sesuaikan default fabric & bordir
  const handleSelectProduct = (productId: string) => {
    const prod = CATALOG_PRESETS.find((p) => p.id === productId);
    if (prod) {
      setSelectedProductId(productId);
      setSelectedFabric(prod.defaultFabric);
      setQty(prod.defaultQty);
      setEmbroideryPoints(prod.defaultBordir);
      setScreenPrintOption(prod.defaultSablon as any);
      setHasBackLargeEmbroidery(false);
      setIsLongSleeve(false);
      setHasReflector(false);
    }
  };

  // Kalkulasi HPP Riil di background secara internal (tidak diperlihatkan ke user)
  const calculationResult = useMemo(() => {
    const decorationsList: { technique: string; pointsOrMeterCount: number }[] = [];
    if (embroideryPoints > 0) {
      decorationsList.push({
        technique: 'BORDIR_TITIK',
        pointsOrMeterCount: embroideryPoints,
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

    const hpp = calculateDynamicOrderHpp({
      category: currentProduct.category,
      productName: currentProduct.name,
      qty: Math.max(1, Number(qty) || 1),
      fabricOrMediaName: selectedFabric,
      sewingType: 'INTERNAL',
      decorations: decorationsList,
      isLongSleeve,
      hasLining: false,
      hasReflector,
      hasTwoColors: false,
    });

    // Formula Harga Jual Resmi Pabrik (Retail Margin Target ~30% untuk skala aman)
    // Harga dibulatkan ke kelipatan Rp 1.000 atau Rp 5.000 terdekat
    const targetMarginRatio = 0.30;
    const baseSellingPrice = hpp.estimatedHppPerUnit / (1 - targetMarginRatio);
    const roundedSellingPrice = Math.ceil(baseSellingPrice / 1000) * 1000;
    const totalOrderEstimate = roundedSellingPrice * Math.max(1, Number(qty) || 1);

    // Estimasi lead time pengerjaan
    let leadTimeDays = '10 - 14 Hari Kerja';
    if (qty <= 50) leadTimeDays = '7 - 10 Hari Kerja';
    else if (qty > 300) leadTimeDays = '14 - 21 Hari Kerja';

    return {
      hpp,
      sellingPricePerPcs: roundedSellingPrice,
      totalOrderEstimate,
      leadTimeDays,
    };
  }, [
    currentProduct,
    selectedFabric,
    qty,
    embroideryPoints,
    hasBackLargeEmbroidery,
    screenPrintOption,
    isLongSleeve,
    hasReflector,
  ]);

  if (!isOpen) return null;

  // Generate WhatsApp Message
  const waPhone = '6282125633154'; // CS AL HIJAZ DIGITAMA NUSANTARA
  const waMessage = encodeURIComponent(
    `Halo Admin AL HIJAZ GARMENT, saya ingin konsultasi harga dari *Quick Estimator Website*:\n\n` +
    `*Produk:* ${currentProduct.name}\n` +
    `*Bahan Kain:* ${selectedFabric}\n` +
    `*Jumlah Pesanan:* ${qty} Pcs\n` +
    `*Aplikasi Desain:* ` +
    (embroideryPoints > 0 ? `Bordir Komputer Tajima ${embroideryPoints} Titik` : '') +
    (hasBackLargeEmbroidery ? ' + Bordir Punggung Besar' : '') +
    (screenPrintOption !== 'none' ? ` + Sablon ${screenPrintOption.toUpperCase()}` : '') +
    (isLongSleeve ? ' + Lengan Panjang' : '') +
    (hasReflector ? ' + Scotlight Reflector' : '') +
    `\n*Estimasi Harga Satuan:* ${formatRupiah(calculationResult.sellingPricePerPcs)} / pcs\n` +
    `*Total Estimasi:* ${formatRupiah(calculationResult.totalOrderEstimate)}\n\n` +
    `Mohon info ketersediaan slot produksi dan cara pengiriman desain mock up. Terima kasih!`
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* MODAL HEADER */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/60 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/20">
              <Calculator className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white tracking-tight">
                  Quick Price Estimator
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  Resmi CV AL HIJAZ GARMENT INDONESIA
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Hitung estimasi transparan harga seragam & apparel Anda secara instan dalam 5 detik
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6 flex-1 text-slate-200">
          {/* LANGKAH 1: PILIH PRODUK */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">1</span>
                Pilih Model Apparel / Seragam
              </label>
              <span className="text-[11px] text-amber-400 font-bold">
                {CATALOG_PRESETS.length} Model Pilihan Tersedia
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CATALOG_PRESETS.map((prod) => {
                const isSelected = selectedProductId === prod.id;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => handleSelectProduct(prod.id)}
                    className={`p-3 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-white shadow-md shadow-amber-500/10 ring-2 ring-amber-500/40'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-slate-700/80 text-slate-300">
                          {prod.category}
                        </span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-amber-400" />}
                      </div>
                      <div className="text-xs font-bold leading-snug line-clamp-2">
                        {prod.name}
                      </div>
                    </div>
                    <span className="text-[10px] text-amber-400/90 font-medium mt-2">
                      {prod.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LANGKAH 2: PILIH BAHAN BAKU & KUANTITAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-800">
            {/* Pilihan Kain */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">2</span>
                Pilih Jenis Bahan Kain
              </label>

              <div className="space-y-2">
                {currentProduct.supportedFabrics.map((fab) => {
                  const isSelected = selectedFabric === fab.name;
                  return (
                    <div
                      key={fab.name}
                      onClick={() => setSelectedFabric(fab.name)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-indigo-500/15 border-indigo-500 text-white shadow-xs'
                          : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{fab.name}</span>
                        {isSelected && <Check className="h-4 w-4 text-indigo-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{fab.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Jumlah Pesanan (Qty) & Preset */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">3</span>
                Jumlah Pesanan (Pcs)
              </label>

              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={12}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-600 text-lg font-black text-white focus:outline-none focus:border-amber-500 text-center"
                  />
                  <span className="text-xs font-black text-slate-400 uppercase">Pcs</span>
                </div>

                {/* Preset Chips */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[24, 36, 50, 100, 200, 500].map((presetVal) => (
                    <button
                      key={presetVal}
                      type="button"
                      onClick={() => setQty(presetVal)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        qty === presetVal
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'bg-slate-700/70 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {presetVal} pcs
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>Semakin banyak kuantitas pesanan, semakin hemat harga per pcs karena efisiensi potongan kain pabrik.</span>
                </p>
              </div>
            </div>
          </div>

          {/* LANGKAH 4: APLIKASI BORDIR & SPESIFIKASI */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">4</span>
              Kustomisasi Bordir & Aplikasi Logo
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Jumlah Titik Bordir */}
              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                <span className="text-xs font-bold text-slate-300 block">Titik Bordir Komputer Tajima</span>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setEmbroideryPoints(pts)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        embroideryPoints === pts
                          ? 'bg-amber-500 text-slate-950 font-black'
                          : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {pts === 0 ? 'Polos' : `${pts} ttk`}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] text-slate-400 block">
                  Contoh kemeja: Dada kiri, dada kanan, lengan kanan, leher belakang (4 titik).
                </span>
              </div>

              {/* Sablon DTF / Plastisol */}
              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                <span className="text-xs font-bold text-slate-300 block">Sablon Digital / Screen Print</span>
                <select
                  value={screenPrintOption}
                  onChange={(e) => setScreenPrintOption(e.target.value as any)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="none">Tanpa Sablon</option>
                  <option value="dtf_1">Sablon DTF 1 Sisi (Depan / Belakang)</option>
                  <option value="dtf_2">Sablon DTF 2 Sisi (Depan + Belakang A3)</option>
                  <option value="plastisol">Sablon Manual Plastisol High-Density</option>
                </select>
                <span className="text-[10px] text-slate-400 block">
                  Sablon DTF Full Colour resolusi tinggi atau Plastisol manual awet.
                </span>
              </div>

              {/* Opsi Tambahan */}
              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                <span className="text-xs font-bold text-slate-300 block">Fitur Tambahan Model</span>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLongSleeve}
                      onChange={(e) => setIsLongSleeve(e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <span>Lengan Panjang</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasBackLargeEmbroidery}
                      onChange={(e) => setHasBackLargeEmbroidery(e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <span>Bordir Punggung Ukuran Besar</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasReflector}
                      onChange={(e) => setHasReflector(e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <span>Pita Scotlight Reflector Safety</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* KOTAK HASIL ESTIMASI HARGA OTOMATIS */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-indigo-950/80 via-slate-950 to-slate-900 border-2 border-amber-500/50 shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 inline-block mb-2">
                  ✓ Estimasi Harga Resmi Pabrik
                </span>
                <div className="text-xs text-slate-400">Harga Satuan Rekomendasi:</div>
                <div className="text-3xl sm:text-4xl font-black text-amber-400 tracking-tight flex items-baseline gap-2">
                  <span>{formatRupiah(calculationResult.sellingPricePerPcs)}</span>
                  <span className="text-sm font-semibold text-slate-400">/ pcs</span>
                </div>
              </div>

              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-800 pt-3 sm:pt-0 sm:pl-6">
                <div className="text-xs text-slate-400">Total Estimasi Pesanan ({qty} pcs):</div>
                <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {formatRupiah(calculationResult.totalOrderEstimate)}
                </div>
                <div className="text-xs text-indigo-300 font-medium flex items-center gap-1.5 sm:justify-end mt-1">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Estimasi Pengerjaan: {calculationResult.leadTimeDays}</span>
                </div>
              </div>
            </div>

            {/* Benefit Terjamin */}
            <div className="pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Gratis Sampel Pre-Production*</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Garansi 100% Retur Jika Cacat</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Gratis Jasa Bantuan Desain/Mockup</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Award className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Packing Plastik Rapi Tiap Pcs</span>
              </div>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 sm:p-5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            *Harga estimasi belum termasuk ongkos kirim ekspedisi dari workshop Kota Bandung.
          </p>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors cursor-pointer w-1/3 sm:w-auto"
            >
              Tutup
            </button>
            <a
              href={`https://wa.me/${waPhone}?text=${waMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-black shadow-lg shadow-emerald-500/20 transition-all cursor-pointer active:scale-95"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Kunci Harga Ini via WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
