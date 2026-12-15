'use client';

import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  X, 
  Scissors, 
  Boxes, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';

interface FabricYieldCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyCalculation?: (result: any) => void;
}

// Data Konsumsi Kain Standar Konveksi (kg per potong pakaian)
const GARMENT_PATTERNS: Record<string, { name: string; baseConsumptionKg: number; standardWaste: number; desc: string }> = {
  kaos_pendek: { name: 'Kaos Oblong Lengan Pendek', baseConsumptionKg: 0.22, standardWaste: 4.5, desc: 'Pola standar distro, rib leher 1:1' },
  kaos_panjang: { name: 'Kaos Lengan Panjang (Rib)', baseConsumptionKg: 0.28, standardWaste: 5.0, desc: 'Pola badan + lengan panjang + rib manset' },
  polo_shirt: { name: 'Polo Shirt Lacoste Wangki', baseConsumptionKg: 0.32, standardWaste: 5.5, desc: 'Badan Lacoste + kerah rajut + manset' },
  hoodie_zipper: { name: 'Hoodie / Jaket Zipper Fleece', baseConsumptionKg: 0.65, standardWaste: 6.0, desc: 'Badan fleece + topi kupluk ganda + saku kangguru' },
  kemeja_pdl: { name: 'Kemeja PDL / PDH Drill', baseConsumptionKg: 0.45, standardWaste: 5.0, desc: 'Kain American Drill + 2 kantong dada + lidah pundak' },
  jersey_sublim: { name: 'Jersey Olahraga Dryfit', baseConsumptionKg: 0.20, standardWaste: 4.0, desc: 'Dryfit Milano/Bintik, sublimasi full-print' },
};

// Data Harga Rata-Rata Bahan Baku per Kg di Bandung (Sentra Cigondewah / Tamim)
const FABRIC_PRICES: Record<string, { name: string; pricePerKg: number; rollWeightKg: number }> = {
  combed_30s: { name: 'Cotton Combed 30s Reaktif', pricePerKg: 118000, rollWeightKg: 25 },
  combed_24s: { name: 'Cotton Combed 24s Reaktif', pricePerKg: 122000, rollWeightKg: 25 },
  lacoste_cvc: { name: 'CVC Pique Lacoste 24s', pricePerKg: 128000, rollWeightKg: 25 },
  fleece_cotton: { name: 'Cotton Fleece 280-300 Gsm', pricePerKg: 135000, rollWeightKg: 25 },
  baby_terry: { name: 'Baby Terry Premium', pricePerKg: 130000, rollWeightKg: 25 },
  drill_american: { name: 'American Drill 1919 (Yard)', pricePerKg: 38000, rollWeightKg: 30 }, // per meter/yard
  dryfit_milano: { name: 'Dryfit Milano / Brazil', pricePerKg: 88000, rollWeightKg: 25 },
};

export const FabricYieldCalculatorModal: React.FC<FabricYieldCalculatorModalProps> = ({
  isOpen,
  onClose,
  onApplyCalculation,
}) => {
  const [selectedGarment, setSelectedGarment] = useState<string>('kaos_pendek');
  const [selectedFabric, setSelectedFabric] = useState<string>('combed_30s');
  
  // Breakdown Ukuran
  const [sizes, setSizes] = useState<{ [key: string]: number }>({
    S: 12,
    M: 36,
    L: 48,
    XL: 24,
    XXL: 12,
  });

  const [customPricePerKg, setCustomPricePerKg] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const garmentInfo = GARMENT_PATTERNS[selectedGarment] || GARMENT_PATTERNS.kaos_pendek;
  const fabricInfo = FABRIC_PRICES[selectedFabric] || FABRIC_PRICES.combed_30s;

  const totalQty = Object.values(sizes).reduce((acc, q) => acc + (q || 0), 0);

  // Kalkulasi Hasil Yield Kain (Selalu dipanggil di atas sebelum early return agar tidak melanggar aturan Hooks)
  const calculation = useMemo(() => {
    // Rasio pengali per ukuran terhadap size M (standar):
    // S: 0.92, M: 1.0, L: 1.08, XL: 1.18, XXL: 1.30
    const sizeWeights: Record<string, number> = {
      S: 0.92,
      M: 1.0,
      L: 1.08,
      XL: 1.18,
      XXL: 1.30,
    };

    let netKgNeeded = 0;
    Object.entries(sizes).forEach(([size, qty]) => {
      const weightFactor = sizeWeights[size] || 1.0;
      netKgNeeded += (qty || 0) * garmentInfo.baseConsumptionKg * weightFactor;
    });

    // Tambahkan faktor waste pemotongan (perca ujung gelaran & toleransi sudut)
    const wastePercent = garmentInfo.standardWaste; // e.g. 4.5%
    const grossKgNeeded = netKgNeeded * (1 + wastePercent / 100);

    const priceKg = customPricePerKg ? parseInt(customPricePerKg.replace(/\D/g, ''), 10) || fabricInfo.pricePerKg : fabricInfo.pricePerKg;

    const totalFabricCost = grossKgNeeded * priceKg;
    const costPerPiece = totalQty > 0 ? Math.round(totalFabricCost / totalQty) : 0;
    const rollsNeeded = Math.ceil(grossKgNeeded / fabricInfo.rollWeightKg);
    const wasteKg = grossKgNeeded - netKgNeeded;

    return {
      totalQty,
      netKgNeeded: Math.round(netKgNeeded * 10) / 10,
      grossKgNeeded: Math.ceil(grossKgNeeded),
      wasteKg: Math.round(wasteKg * 10) / 10,
      wastePercent,
      priceKg,
      totalFabricCost: Math.round(totalFabricCost),
      costPerPiece,
      rollsNeeded,
    };
  }, [sizes, garmentInfo, fabricInfo, customPricePerKg, totalQty]);

  const handleCopySummary = () => {
    const text = `📋 *REKOMENDASI PEMBELIAN KAIN AL HIJAZ GARMENT*\n` +
      `• Model: ${garmentInfo.name}\n` +
      `• Bahan: ${fabricInfo.name}\n` +
      `• Total Pesanan: ${totalQty} Pcs (S:${sizes.S || 0}, M:${sizes.M || 0}, L:${sizes.L || 0}, XL:${sizes.XL || 0}, XXL:${sizes.XXL || 0})\n` +
      `--------------------------------\n` +
      `⚖️ *Kebutuhan Kain Bersih*: ${calculation.netKgNeeded} Kg\n` +
      `📦 *Rekomendasi Beli (Safety Margin ${calculation.wastePercent}%)*: *${calculation.grossKgNeeded} Kg* (~${calculation.rollsNeeded} Roll)\n` +
      `💵 *Estimasi Biaya Bahan Total*: *${formatRupiah(calculation.totalFabricCost)}*\n` +
      `🏷️ *HPP Kain per Potong*: *${formatRupiah(calculation.costPerPiece)} / pcs*\n\n` +
      `Dihitung otomatis via AI Fabric Yield Calculator ERP AL HIJAZ.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl rounded-3xl bg-white border border-slate-100 shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="h-2 w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 shrink-0" />

        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Modal Title */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white font-black shadow-md shadow-indigo-600/25">
                <Calculator className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full inline-block">
                  Smart Pattern & Yield Optimizer
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">
                  AI Kalkulator Kebutuhan Bahan Kain
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form Pemilihan Pakaian & Kain */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Jenis Model Pakaian:</label>
              <select
                value={selectedGarment}
                onChange={(e) => setSelectedGarment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
              >
                {Object.entries(GARMENT_PATTERNS).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.name} (~{item.baseConsumptionKg} kg/pc)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Jenis Bahan Kain:</label>
              <select
                value={selectedFabric}
                onChange={(e) => setSelectedFabric(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
              >
                {Object.entries(FABRIC_PRICES).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.name} ({formatRupiah(item.pricePerKg)}/kg)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Input Size Breakdown */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5 text-indigo-600" />
                <span>Rincian Jumlah Potong per Ukuran (Size Breakdown):</span>
              </span>
              <span className="text-xs font-black text-indigo-900 bg-indigo-100 px-2 py-0.5 rounded-full">
                Total: {totalQty} Pcs
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-1">
              {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <div key={sz} className="text-center">
                  <span className="text-[10px] font-bold text-slate-500 block mb-1">Size {sz}</span>
                  <input
                    type="number"
                    min="0"
                    value={sizes[sz] || 0}
                    onChange={(e) => setSizes({ ...sizes, [sz]: parseInt(e.target.value, 10) || 0 })}
                    className="w-full text-center rounded-xl border border-slate-300 py-1.5 font-black text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Kartu Hasil Rekomendasi AI */}
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 p-4 text-white space-y-3 shadow-lg">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-black tracking-wide text-white uppercase">
                  Hasil Rekomendasi Belanja Bahan
                </span>
              </div>
              <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                Toleransi Waste: {calculation.wastePercent}% (Aman & Presisi)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="bg-white/10 rounded-xl p-2.5">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Wajib Beli</span>
                <p className="text-xl font-black text-amber-300 mt-0.5">
                  {calculation.grossKgNeeded} <span className="text-xs text-white">Kg</span>
                </p>
                <span className="text-[9px] text-slate-300">~{calculation.rollsNeeded} Roll Kain</span>
              </div>

              <div className="bg-white/10 rounded-xl p-2.5">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Pola Bersih</span>
                <p className="text-xl font-black text-white mt-0.5">
                  {calculation.netKgNeeded} <span className="text-xs text-white">Kg</span>
                </p>
                <span className="text-[9px] text-emerald-400">Perca: ~{calculation.wasteKg} Kg</span>
              </div>

              <div className="bg-white/10 rounded-xl p-2.5">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Estimasi HPP/Pc</span>
                <p className="text-xl font-black text-emerald-400 mt-0.5">
                  {formatRupiah(calculation.costPerPiece)}
                </p>
                <span className="text-[9px] text-slate-300">Biaya kain/potong</span>
              </div>

              <div className="bg-white/10 rounded-xl p-2.5">
                <span className="text-[9px] text-slate-400 uppercase font-bold block">Total Biaya Bahan</span>
                <p className="text-xl font-black text-indigo-200 mt-0.5">
                  {formatRupiah(calculation.totalFabricCost)}
                </p>
                <span className="text-[9px] text-slate-300">Modal Kain</span>
              </div>
            </div>

            <p className="text-[10px] text-slate-300 leading-relaxed italic border-t border-white/10 pt-2">
              💡 <b>Catatan Meja Potong:</b> Menghitung kebutuhan riil dengan toleransi perca {calculation.wastePercent}%. Membantu divisi Purchasing membeli kain dengan presisi tanpa risiko bahan kurang di tengah jalan.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Tersalin!' : 'Salin Rekomendasi'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onApplyCalculation) onApplyCalculation(calculation);
                alert(`Hasil kalkulasi ${calculation.grossKgNeeded} Kg bahan kain berhasil disinkronkan.`);
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer text-center"
            >
              Terapkan ke SPK / Purchasing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
