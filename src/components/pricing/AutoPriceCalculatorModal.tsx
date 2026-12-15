'use client';

import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  X, 
  Shirt, 
  Check, 
  Copy, 
  Share2, 
  Percent, 
  DollarSign, 
  Sparkles, 
  ArrowRight, 
  PlusCircle,
  HelpCircle,
  Layers,
  Phone
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';

interface AutoPriceCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyToNewOrder?: (data: {
    productType: string;
    fabricType: string;
    totalQty: number;
    basePricePerPcs: number;
    totalPrice: number;
    notes?: string;
  }) => void;
}

interface ProductPreset {
  id: string;
  name: string;
  fabricName: string;
  baseHppMaterial: number;
  baseSewingCost: number;
}

const PRODUCT_PRESETS: ProductPreset[] = [
  {
    id: 'kaos_combed',
    name: 'Kaos Oblong Custom',
    fabricName: 'Cotton Combed 24s Reaktif Premium',
    baseHppMaterial: 32000,
    baseSewingCost: 8000,
  },
  {
    id: 'polo_cvc',
    name: 'Polo Shirt Wangki',
    fabricName: 'Lacoste CVC 24s Pique',
    baseHppMaterial: 42000,
    baseSewingCost: 12000,
  },
  {
    id: 'kemeja_drill',
    name: 'Kemeja PDH / PDL / Korsa',
    fabricName: 'Japan Drill Original / American Drill 1919',
    baseHppMaterial: 55000,
    baseSewingCost: 25000,
  },
  {
    id: 'jaket_hoodie',
    name: 'Jaket Hoodie / Zipper',
    fabricName: 'Cotton Fleece Tebal 280-300 Gsm',
    baseHppMaterial: 68000,
    baseSewingCost: 28000,
  },
  {
    id: 'rompi_lapangan',
    name: 'Rompi Lapangan / Tactical',
    fabricName: 'Ripstop Tornado / Japan Drill + Furing',
    baseHppMaterial: 48000,
    baseSewingCost: 20000,
  },
  {
    id: 'jersey_dryfit',
    name: 'Jersey Printing Olahraga',
    fabricName: 'Dryfit Milano / Brazil Premium',
    baseHppMaterial: 36000,
    baseSewingCost: 10000,
  },
];

const APPLICATION_PRESETS = [
  { id: 'none', name: 'Polos (Tanpa Sablon/Bordir)', cost: 0 },
  { id: 'dtf_1', name: 'Sablon DTF 1 Titik (A4 Dada/Punggung)', cost: 10000 },
  { id: 'dtf_2', name: 'Sablon DTF 2 Titik (Logo Dada + A3 Punggung)', cost: 18000 },
  { id: 'bordir_2', name: 'Bordir Komputer Tajima (Dada Kiri + Punggung)', cost: 15000 },
  { id: 'bordir_4', name: 'Bordir Komputer Lengkap (Dada Kiri, Kanan, Lengan, Punggung)', cost: 23000 },
];

export const AutoPriceCalculatorModal: React.FC<AutoPriceCalculatorModalProps> = ({
  isOpen,
  onClose,
  onApplyToNewOrder,
}) => {
  const [selectedProduct, setSelectedProduct] = useState<string>(PRODUCT_PRESETS[0].id);
  const [qty, setQty] = useState<number>(36);
  const [selectedApp, setSelectedApp] = useState<string>('dtf_2');
  
  // Fitur Tambahan
  const [isLongSleeve, setIsLongSleeve] = useState(false);
  const [hasLining, setHasLining] = useState(false);
  const [hasReflector, setHasReflector] = useState(false);
  const [hasTwoColors, setHasTwoColors] = useState(false);
  const [jumboRatio, setJumboRatio] = useState<number>(0); // Berapa pcs ukuran XXL/3XL

  // Margin Keuntungan (Markup)
  const [marginPercent, setMarginPercent] = useState<number>(30);
  const [copied, setCopied] = useState(false);
  const [consumerPhone, setConsumerPhone] = useState('');

  const currentPreset = useMemo(() => {
    return PRODUCT_PRESETS.find((p) => p.id === selectedProduct) || PRODUCT_PRESETS[0];
  }, [selectedProduct]);

  const currentApp = useMemo(() => {
    return APPLICATION_PRESETS.find((a) => a.id === selectedApp) || APPLICATION_PRESETS[0];
  }, [selectedApp]);

  // Kalkulasi HPP & Harga Jual Otomatis
  const calculation = useMemo(() => {
    const validQty = Math.max(1, Number(qty) || 1);

    // Diskon skala kuantiti produksi
    let qtyDiscount = 0;
    if (validQty >= 100) {
      qtyDiscount = 6000;
    } else if (validQty >= 50) {
      qtyDiscount = 3000;
    } else if (validQty < 24) {
      qtyDiscount = -4000; // Surcharge order sedikit (di bawah 2 lusin)
    }

    // Tambahan fitur per pcs
    let addonPerPcs = 0;
    if (isLongSleeve) addonPerPcs += 7000;
    if (hasLining) addonPerPcs += 12000;
    if (hasReflector) addonPerPcs += 8000;
    if (hasTwoColors) addonPerPcs += 5000;

    // Surcharge jumbo
    const jumboSurchargeTotal = jumboRatio * 5000;
    const jumboSurchargePerPcs = Math.round(jumboSurchargeTotal / validQty);

    // HPP Material + Jahit + Aplikasi + Addon
    const hppPerPcs = Math.max(
      20000,
      currentPreset.baseHppMaterial +
      currentPreset.baseSewingCost +
      currentApp.cost +
      addonPerPcs +
      jumboSurchargePerPcs -
      qtyDiscount
    );

    // Harga Jual Standar = HPP / (1 - margin)
    const marginDec = Math.min(0.6, Math.max(0.1, marginPercent / 100));
    const rawSellingPrice = hppPerPcs / (1 - marginDec);

    // Pembulatan ke ribuan terdekat (misal Rp 85.000 bukan Rp 84.812)
    const sellingPricePerPcs = Math.ceil(rawSellingPrice / 1000) * 1000;

    // Harga Khusus Reseller (Margin hemat ~15%)
    const resellerPricePerPcs = Math.ceil((hppPerPcs / 0.85) / 1000) * 1000;

    const totalPrice = sellingPricePerPcs * validQty;
    const totalHpp = hppPerPcs * validQty;
    const grossProfit = totalPrice - totalHpp;
    const actualMarginPct = Math.round((grossProfit / totalPrice) * 100);

    return {
      hppPerPcs,
      sellingPricePerPcs,
      resellerPricePerPcs,
      totalPrice,
      totalHpp,
      grossProfit,
      actualMarginPct,
      validQty,
    };
  }, [currentPreset, currentApp, qty, isLongSleeve, hasLining, hasReflector, hasTwoColors, jumboRatio, marginPercent]);

  // Generate Teks Penawaran WhatsApp Resmi AL HIJAZ GARMENT
  const quotationText = useMemo(() => {
    return `*PENAWARAN RESMI PEMBUATAN PAKAIAN CUSTOM - AL HIJAZ GARMENT*
-------------------------------------------------------
Halo Kak, terima kasih sudah menghubungi *AL HIJAZ GARMENT*. Berikut rincian estimasi harga pesanan pakaian seragam custom:

👕 *Produk:* ${currentPreset.name}
🧵 *Bahan Kain:* ${currentPreset.fabricName}
📦 *Jumlah Pesanan:* ${calculation.validQty} Pcs
🎨 *Aplikasi:* ${currentApp.name}
${isLongSleeve ? '• Variasi Lengan Panjang\n' : ''}${hasLining ? '• Menggunakan Lapisan Furing Dalam\n' : ''}${hasReflector ? '• Scotlight Reflektor 3M Safety\n' : ''}${hasTwoColors ? '• Kombinasi 2 Warna Bahan Kain\n' : ''}
💰 *HARGA ESTIMASI RESMI:*
👉 *${formatRupiah(calculation.sellingPricePerPcs)} / pcs*
Total Investasi (${calculation.validQty} pcs): *${formatRupiah(calculation.totalPrice)}*

✨ *Keuntungan Produksi di AL HIJAZ GARMENT:*
1. Free Pembuatan Desain Mockup 3D
2. Free Packing Plastik Polybag Tiap Pcs
3. Jahitan Rapi Standar Garment & Obras Kuat
4. Jaminan Garansi Retur Jika Cacat Produksi

Siap kami jadwalkan antrean produksi, Kak! Ada yang ingin didiskusikan mengenai ukuran atau bahan? 🙏`;
  }, [currentPreset, currentApp, calculation, isLongSleeve, hasLining, hasReflector, hasTwoColors]);

  const handleCopyQuotation = () => {
    navigator.clipboard.writeText(quotationText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendViaWa = () => {
    if (!consumerPhone.trim()) {
      alert('Masukkan nomor WhatsApp konsumen terlebih dahulu!');
      return;
    }
    const link = createWhatsAppDirectLink(consumerPhone, quotationText);
    window.open(link, '_blank');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden font-sans text-slate-800">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                <span>Kalkulator HPP & Harga Jual Otomatis</span>
                <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase">
                  Sales Quoter
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Hitung harga jual presisi dengan margin aman untuk Tim Marketing, Admin & Owner
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Modal (2 Kolom: Parameter Input & Hasil Hitungan) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* KOLOM KIRI: FORM PARAMETER PRODUKSI (7 Kolom) */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* 1. Pilih Kategori Pakaian */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                1. Pilih Jenis Pakaian & Bahan Utama
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRODUCT_PRESETS.map((p) => {
                  const active = selectedProduct === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProduct(p.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-xs ring-1 ring-indigo-500'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 text-slate-700'
                      }`}
                    >
                      <span className={`text-xs font-bold block ${active ? 'text-indigo-950' : 'text-slate-800'}`}>
                        {p.name}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate mt-0.5">
                        {p.fabricName.split(' ')[0]} {p.fabricName.split(' ')[1]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Jumlah Qty & Aplikasi Sablon/Bordir */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  2. Jumlah Pesanan (Pcs)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">Pcs</span>
                </div>
                <div className="flex gap-1.5 mt-1.5">
                  {[24, 36, 50, 100, 200].map((quickQty) => (
                    <button
                      key={quickQty}
                      type="button"
                      onClick={() => setQty(quickQty)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${qty === quickQty ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-100 text-slate-600 border-slate-200'}`}
                    >
                      {quickQty}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                  3. Margin Keuntungan (Markup)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[20, 25, 30, 35].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMarginPercent(m)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        marginPercent === m
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {m}%
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  {marginPercent <= 20 ? 'Tender / Harga Miring' : marginPercent === 30 ? 'Margin Sehat Rekomendasi' : 'Margin Retail Eksklusif'}
                </p>
              </div>
            </div>

            {/* 3. Aplikasi Sablon / Bordir */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                4. Aplikasi Sablon & Bordir Komputer
              </label>
              <select
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {APPLICATION_PRESETS.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} {app.cost > 0 ? `(+${formatRupiah(app.cost)})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Fitur Tambahan & Variasi Jahit */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                5. Variasi & Tambahan Jahitan
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLongSleeve}
                    onChange={(e) => setIsLongSleeve(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Lengan Panjang (+7k)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasTwoColors}
                    onChange={(e) => setHasTwoColors(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Kombinasi 2 Warna (+5k)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasLining}
                    onChange={(e) => setHasLining(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Furing Dalam (+12k)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasReflector}
                    onChange={(e) => setHasReflector(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Scotlight Reflektor (+8k)</span>
                </label>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: HASIL HARGA JUAL & QUOTATION (5 Kolom) */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 shadow-lg border border-indigo-900/60">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
                  Rekomendasi Harga Jual
                </span>
                <span className="text-xs bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Margin {calculation.actualMarginPct}%
                </span>
              </div>

              {/* Harga Jual per Pcs */}
              <div className="mt-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                <span className="text-xs text-slate-400 block">Harga Jual Resmi ke Konsumen:</span>
                <div className="text-2xl sm:text-3xl font-black text-amber-300 mt-0.5 tracking-tight">
                  {formatRupiah(calculation.sellingPricePerPcs)}
                  <span className="text-xs text-slate-400 font-medium ml-1">/ pcs</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300 mt-2 pt-2 border-t border-white/10">
                  <span>Total Nilai Omzet ({calculation.validQty} pcs):</span>
                  <b className="text-white font-black">{formatRupiah(calculation.totalPrice)}</b>
                </div>
              </div>

              {/* Rincian Finansial & HPP */}
              <div className="mt-3 space-y-1.5 text-xs text-slate-300 p-3 rounded-2xl bg-black/20 border border-white/5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Modal HPP per pcs:</span>
                  <span className="font-bold text-slate-200">{formatRupiah(calculation.hppPerPcs)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Estimasi Gross Profit:</span>
                  <span className="font-bold text-emerald-400">+{formatRupiah(calculation.grossProfit)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Harga Khusus Reseller:</span>
                  <span className="font-bold text-sky-300">{formatRupiah(calculation.resellerPricePerPcs)} / pcs</span>
                </div>
              </div>
            </div>

            {/* Aksi Share WhatsApp */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleCopyQuotation}
                className="w-full py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Teks Penawaran Berhasil Disalin!' : 'Salin Format Penawaran WhatsApp'}</span>
              </button>

              <div className="flex gap-2">
                <input
                  type="tel"
                  placeholder="0812xxxxxxxx"
                  value={consumerPhone}
                  onChange={(e) => setConsumerPhone(e.target.value)}
                  className="w-full rounded-xl bg-white/10 border border-white/20 p-2 text-xs text-white placeholder-slate-400 font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSendViaWa}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shrink-0 flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Kirim WA</span>
                </button>
              </div>

              {onApplyToNewOrder && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyToNewOrder({
                      productType: currentPreset.name,
                      fabricType: currentPreset.fabricName,
                      totalQty: calculation.validQty,
                      basePricePerPcs: calculation.sellingPricePerPcs,
                      totalPrice: calculation.totalPrice,
                      notes: `${currentApp.name}${isLongSleeve ? ', Lengan Panjang' : ''}${hasLining ? ', Pakai Furing' : ''}`,
                    });
                    onClose();
                  }}
                  className="w-full py-2 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-indigo-400/30 transition-all cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Gunakan untuk Buat SPK Baru</span>
                </button>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
