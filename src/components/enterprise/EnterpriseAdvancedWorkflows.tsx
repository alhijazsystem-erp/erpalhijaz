'use client';

import React, { useState } from 'react';
import { 
  Cpu, 
  Layers, 
  Wrench, 
  Calculator, 
  FolderArchive, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  Download, 
  Sparkles, 
  Shirt, 
  FileCode,
  DollarSign
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';

interface EnterpriseAdvancedWorkflowsProps {
  currentRole: UserRole;
}

export const EnterpriseAdvancedWorkflows: React.FC<EnterpriseAdvancedWorkflowsProps> = ({ currentRole }) => {
  const [activeTab, setActiveTab] = useState<'BOM' | 'MAINTENANCE' | 'CRM' | 'DAM'>('BOM');

  // State BOM Calculator
  const [bomProduct, setBomProduct] = useState<'KAOS' | 'POLO' | 'HOODIE' | 'KEMEJA'>('KAOS');
  const [bomQty, setBomQty] = useState<number>(100);
  const [targetMargin, setTargetMargin] = useState<number>(35); // 35% margin

  // State CRM Tender Calculator
  const [tenderClient, setTenderClient] = useState('PT Pertamina Patra Niaga');
  const [tenderQty, setTenderQty] = useState<number>(500);
  const [bidPricePerPcs, setBidPricePerPcs] = useState<number>(145000); // 145rb/pcs
  const [costPerPcs, setCostPerPcs] = useState<number>(92000); // HPP 92rb

  // BOM Specs
  const BOM_SPECS: Record<string, { fabricKgPerPcs: number; fabricName: string; fabricPriceKg: number; trimsCost: number; laborCost: number; maklonCost: number }> = {
    KAOS: { fabricKgPerPcs: 0.25, fabricName: 'Cotton Combed 30s Reaktif', fabricPriceKg: 118000, trimsCost: 2500, laborCost: 7500, maklonCost: 9000 },
    POLO: { fabricKgPerPcs: 0.35, fabricName: 'Lacoste Pique CVC 24s', fabricPriceKg: 125000, trimsCost: 4500, laborCost: 11000, maklonCost: 12000 },
    HOODIE: { fabricKgPerPcs: 0.65, fabricName: 'Cotton Fleece 280 Gsm', fabricPriceKg: 135000, trimsCost: 9500, laborCost: 16000, maklonCost: 14000 },
    KEMEJA: { fabricKgPerPcs: 0.40, fabricName: 'American Drill 1919 Original', fabricPriceKg: 110000, trimsCost: 8000, laborCost: 18000, maklonCost: 15000 },
  };

  const selectedSpec = BOM_SPECS[bomProduct];
  const fabricCostPerPcs = Math.round(selectedSpec.fabricKgPerPcs * selectedSpec.fabricPriceKg);
  const totalCostPerPcs = fabricCostPerPcs + selectedSpec.trimsCost + selectedSpec.laborCost + selectedSpec.maklonCost;
  const totalProjectHpp = totalCostPerPcs * bomQty;
  const recommendedSellingPrice = Math.round(totalCostPerPcs / (1 - targetMargin / 100));
  const estimatedProfit = (recommendedSellingPrice - totalCostPerPcs) * bomQty;

  // Tender CRM Calculations
  const tenderTotalRevenue = tenderQty * bidPricePerPcs;
  const tenderTotalHpp = tenderQty * costPerPcs;
  const tenderGrossProfit = tenderTotalRevenue - tenderTotalHpp;
  const tenderPphFinal = Math.round(tenderTotalRevenue * 0.005);
  const tenderNetProfit = tenderGrossProfit - tenderPphFinal;
  const tenderMarginPercent = ((tenderNetProfit / (tenderTotalRevenue || 1)) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Enterprise Workflows: BOM Otomatis, Pemeliharaan Mesin & CRM Tender
            </h2>
            <span className="rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2.5 py-0.5">
              Standar Industri
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Perangkat lunak tingkat lanjut untuk memprediksi kebutuhan material garmen, menjadwalkan servis preventif mesin, dan mengoptimalkan margin tender.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('BOM')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'BOM' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🧵 Automated BOM
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('MAINTENANCE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'MAINTENANCE' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ⚙️ Mesin & Perawatan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CRM')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'CRM' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📊 Kalkulator Tender
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DAM')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'DAM' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🎨 Design DAM
          </button>
        </div>
      </div>

      {/* MODULE 1: AUTOMATED BILL OF MATERIALS (BOM) */}
      {activeTab === 'BOM' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Shirt className="h-4 w-4 text-indigo-600" />
                  <span>Kalkulator Otomatis Bill of Materials (BOM) Garment</span>
                </h3>
                <p className="text-xs text-slate-500">Hitung otomatis konsumsi kain roll, trims kancing, benang, dan upah sebelum SPK naik cetak.</p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={bomProduct}
                  onChange={(e) => setBomProduct(e.target.value as any)}
                  className="rounded-xl border border-slate-300 p-2 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  <option value="KAOS">Kaos Oblong (Combed 30s)</option>
                  <option value="POLO">Polo Shirt (Lacoste Pique)</option>
                  <option value="HOODIE">Jaket Hoodie (Cotton Fleece)</option>
                  <option value="KEMEJA">Kemeja PDH / PBL (American Drill)</option>
                </select>

                <div className="flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-500 font-semibold">Qty:</span>
                  <input
                    type="number"
                    min="12"
                    value={bomQty}
                    onChange={(e) => setBomQty(Number(e.target.value) || 12)}
                    className="w-16 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs font-bold text-slate-900 text-center"
                  />
                  <span className="text-xs text-slate-500 font-semibold">Pcs</span>
                </div>
              </div>
            </div>

            {/* Rincian Komponen BOM */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Kategori Komponen</th>
                    <th className="p-3">Nama Spesifikasi Material</th>
                    <th className="p-3 text-center">Konsumsi / Pcs</th>
                    <th className="p-3 text-center">Kebutuhan Total ({bomQty} pcs)</th>
                    <th className="p-3 text-right">Biaya / Pcs</th>
                    <th className="p-3 text-right">Subtotal Biaya</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 font-bold text-indigo-900">Bahan Baku Utama</td>
                    <td className="p-3">{selectedSpec.fabricName}</td>
                    <td className="p-3 text-center font-mono font-semibold">{selectedSpec.fabricKgPerPcs} Kg</td>
                    <td className="p-3 text-center font-mono font-bold text-slate-900">{(selectedSpec.fabricKgPerPcs * bomQty).toFixed(1)} Kg ({Math.ceil((selectedSpec.fabricKgPerPcs * bomQty) / 25)} Roll)</td>
                    <td className="p-3 text-right font-mono">{formatRupiah(fabricCostPerPcs)}</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(fabricCostPerPcs * bomQty)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-indigo-900">Aksesoris & Packaging</td>
                    <td className="p-3">Rib leher, Benang Astra, Hangtag, Polybag tebal sablon</td>
                    <td className="p-3 text-center font-mono">1 Set</td>
                    <td className="p-3 text-center font-mono font-bold text-slate-900">{bomQty} Set</td>
                    <td className="p-3 text-right font-mono">{formatRupiah(selectedSpec.trimsCost)}</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(selectedSpec.trimsCost * bomQty)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-indigo-900">Tenaga Kerja Langsung</td>
                    <td className="p-3">Upah Potong Presisi, Jahit Rantai, Overdeck, QC & Steam</td>
                    <td className="p-3 text-center font-mono">1 Pcs</td>
                    <td className="p-3 text-center font-mono font-bold text-slate-900">{bomQty} Pcs</td>
                    <td className="p-3 text-right font-mono">{formatRupiah(selectedSpec.laborCost)}</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(selectedSpec.laborCost * bomQty)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-indigo-900">Maklon Sablon / Bordir</td>
                    <td className="p-3">Sablon DTF High-Density / Bordir Komputer 2 Titik</td>
                    <td className="p-3 text-center font-mono">2 Posisi</td>
                    <td className="p-3 text-center font-mono font-bold text-slate-900">{bomQty * 2} Cetakan</td>
                    <td className="p-3 text-right font-mono">{formatRupiah(selectedSpec.maklonCost)}</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(selectedSpec.maklonCost * bomQty)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Summary Box Rekomendasi Harga Jual & Profit */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total HPP Produksi</span>
                <p className="text-xl font-black text-rose-700 mt-1">{formatRupiah(totalProjectHpp)}</p>
                <span className="text-[10px] text-slate-500 font-medium">HPP per Pcs: {formatRupiah(totalCostPerPcs)}</span>
              </div>

              <div className="rounded-2xl bg-indigo-50 p-4 border border-indigo-200">
                <span className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider block">Harga Jual Disarankan (Margin {targetMargin}%)</span>
                <p className="text-xl font-black text-indigo-950 mt-1">{formatRupiah(recommendedSellingPrice)} / pcs</p>
                <span className="text-[10px] text-indigo-700 font-medium">Omzet Proyek: {formatRupiah(recommendedSellingPrice * bomQty)}</span>
              </div>

              <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Estimasi Keuntungan Bersih</span>
                <p className="text-xl font-black text-emerald-600 mt-1">{formatRupiah(estimatedProfit)}</p>
                <span className="text-[10px] text-emerald-700 font-medium">Margin Bersih ~{targetMargin}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: MACHINE MAINTENANCE LOG */}
      {activeTab === 'MAINTENANCE' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-indigo-600" />
                  <span>Jadwal Perawatan & Kondisi Mesin Workshop</span>
                </h3>
                <p className="text-xs text-slate-500">Pemeliharaan preventif mencegah downtime produksi dan menjamin umur mesin hingga 10+ tahun.</p>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                4 Mesin Beroperasi Optimal
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Mesin Bordir Komputer Tajima (12 Kepala)</span>
                  <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Perlu Pelumasan</span>
                </div>
                <p className="text-xs text-slate-600 font-medium">Jadwal Servis: 28 September 2026 &bull; Teknisi: Mas Doni (Tajima Service)</p>
                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">Tindakan: Cek tension benang 12 jarum, bersihkan debu kain di rotary hook, beri oli White Oil.</p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Mesin Sablon DTF All-in-One Dual Head XP600</span>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">✓ Normal Prima</span>
                </div>
                <p className="text-xs text-slate-600 font-medium">Head Cleaning Harian: Pukul 08:00 & 17:00 WIB &bull; Operator: Kang Asep</p>
                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">Tindakan: Nozzle check rutin, sirkulasi tinta putih bebas endapan, pembersihan wiper blade.</p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Lini Mesin Jahit High-Speed Juki DDL-8700 (10 Unit)</span>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">✓ Normal Prima</span>
                </div>
                <p className="text-xs text-slate-600 font-medium">Jadwal Ganti Oli Bak: 15 Oktober 2026 &bull; PIC: Bu Nina</p>
                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">Tindakan: Pemeriksaan gigi feed dog, timing looper mesin obras, dan ketajaman gunting potong benang.</p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Mesin Potong Vertikal 8 Inch KM Japan (Meja Potong)</span>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">✓ Normal Prima</span>
                </div>
                <p className="text-xs text-slate-600 font-medium">Asah Pisau: Setiap 30 Roll Kain &bull; Operator: Andi Pratama</p>
                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">Tindakan: Penggantian sabuk asah amril, pembersihan debu kain di ventilasi motor dinamo.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 3: CRM LEADS & TENDER MARGIN CALCULATOR */}
      {activeTab === 'CRM' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                <span>Simulasi Profit & Margin Tender Korporasi / BUMN</span>
              </h3>
              <p className="text-xs text-slate-500">Hitung kelayakan penawaran tender pengadaan seragam dengan mempertimbangkan pajak dan margin minimum aman.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Instansi / Klien Tender:</label>
                <input
                  type="text"
                  value={tenderClient}
                  onChange={(e) => setTenderClient(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Volume Pesanan Tender (Pcs):</label>
                <input
                  type="number"
                  min="50"
                  value={tenderQty}
                  onChange={(e) => setTenderQty(Number(e.target.value) || 50)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Harga Penawaran per Pcs (IDR):</label>
                <input
                  type="number"
                  step="1000"
                  value={bidPricePerPcs}
                  onChange={(e) => setBidPricePerPcs(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 font-medium text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nilai Kontrak Tender</span>
                <p className="text-xl font-black text-slate-900 mt-1">{formatRupiah(tenderTotalRevenue)}</p>
                <span className="text-[10px] text-slate-500 font-medium">{tenderQty} Pcs @ {formatRupiah(bidPricePerPcs)}</span>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total HPP Produksi</span>
                <p className="text-xl font-black text-rose-700 mt-1">{formatRupiah(tenderTotalHpp)}</p>
                <span className="text-[10px] text-slate-500 font-medium">HPP @ {formatRupiah(costPerPcs)}</span>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estimasi Pajak PPh</span>
                <p className="text-xl font-black text-slate-700 mt-1">{formatRupiah(tenderPphFinal)}</p>
                <span className="text-[10px] text-slate-400 font-medium">PPh Final 0.5%</span>
              </div>

              <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Laba Bersih Tender</span>
                <p className="text-xl font-black text-emerald-600 mt-1">{formatRupiah(tenderNetProfit)}</p>
                <span className="text-[10px] text-emerald-700 font-black">Net Margin: {tenderMarginPercent}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 4: DESIGN ASSET MANAGEMENT (DAM) */}
      {activeTab === 'DAM' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <FolderArchive className="h-4 w-4 text-pink-600" />
                  <span>Design Asset Management (DAM) & Master Vector Repository</span>
                </h3>
                <p className="text-xs text-slate-500">Pustaka pola cutting CAD/CAM, font apparel resmi, dan master file CDR/AI siap pakai.</p>
              </div>
              <button
                type="button"
                onClick={() => alert('Fitur upload aset desain master vector ke cloud repository.')}
                className="px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs"
              >
                + Upload Master File
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2 hover:border-pink-300 transition-all">
                <div className="flex items-center gap-2">
                  <FileCode className="h-5 w-5 text-pink-600" />
                  <span className="font-bold text-slate-900">Pola Kaos Standar SNI 2026.CDR</span>
                </div>
                <p className="text-[11px] text-slate-500">Size S, M, L, XL, XXL, 3XL dengan toleransi rib leher 2.5cm.</p>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">14.2 MB &bull; CorelDRAW v24</span>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 space-y-2 hover:border-pink-300 transition-all">
                <div className="flex items-center gap-2">
                  <FileCode className="h-5 w-5 text-indigo-600" />
                  <span className="font-bold text-slate-900">Koleksi Font Jersey Sport Varsity.OTF</span>
                </div>
                <p className="text-[11px] text-slate-500">20 Font nomor punggung dan nama dada standar jersey futsal/basket.</p>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">8.5 MB &bull; OpenType</span>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 space-y-2 hover:border-pink-300 transition-all">
                <div className="flex items-center gap-2">
                  <FileCode className="h-5 w-5 text-amber-600" />
                  <span className="font-bold text-slate-900">Template Mockup Kemeja 3D PSD.PSD</span>
                </div>
                <p className="text-[11px] text-slate-500">Smart object Photoshop dengan lipatan realistis dan tekstur drill.</p>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">48.0 MB &bull; Photoshop 3D</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
