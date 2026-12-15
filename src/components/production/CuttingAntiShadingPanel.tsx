'use client';

import React, { useMemo, useState } from 'react';
import {
  Scissors,
  CheckCircle2,
  Printer,
  Layers,
  Plus,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Package,
  ClipboardList,
} from 'lucide-react';
import {
  CuttingBundleItem,
  CuttingRollShadeItem,
  GarmentSopOrder,
  PraCuttingCheckRecord,
} from '@/lib/garmentSopTypes';

interface CuttingAntiShadingPanelProps {
  selectedOrder: GarmentSopOrder;
  record: PraCuttingCheckRecord;
  onPatchRecord: (patch: Partial<PraCuttingCheckRecord>, notice?: string) => void;
}

export const CuttingAntiShadingPanel: React.FC<CuttingAntiShadingPanelProps> = ({
  selectedOrder,
  record,
  onPatchRecord,
}) => {
  const rollShades = useMemo(() => record.cuttingRollShades || [], [record.cuttingRollShades]);
  const bundles = useMemo(() => record.cuttingBundles || [], [record.cuttingBundles]);

  const [newRoll, setNewRoll] = useState({
    rollCode: `ROL-${String(rollShades.length + 1).padStart(3, '0')}`,
    colorLot: 'Emerald Green',
    shadeGrade: 'LOT A' as CuttingRollShadeItem['shadeGrade'],
    fabricMeters: 50,
  });

  const [newBundle, setNewBundle] = useState({
    rollCode: rollShades[0]?.rollCode || 'ROL-001',
    partName: 'Full Set Pola (Depan+Belakang+Lengan)',
    size: 'M',
    colorName: rollShades[0]?.colorLot || 'Emerald Green',
    qtyPcs: 50,
  });

  const handleAddRoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoll.rollCode.trim()) return;
    const item: CuttingRollShadeItem = {
      id: `roll-${Date.now()}`,
      rollCode: newRoll.rollCode.trim().toUpperCase(),
      colorLot: newRoll.colorLot.trim() || '-',
      shadeGrade: newRoll.shadeGrade,
      fabricMeters: Math.max(1, Number(newRoll.fabricMeters) || 0),
      separated: true,
    };
    const nextRolls = [...rollShades, item];
    onPatchRecord(
      {
        cuttingRollShades: nextRolls,
        rollShadeSeparated: nextRolls.every((r) => r.separated),
      },
      `Sekat warna roll ${item.rollCode} (${item.shadeGrade}) tersimpan`
    );
    setNewRoll({
      rollCode: `ROL-${String(nextRolls.length + 1).padStart(3, '0')}`,
      colorLot: newRoll.colorLot,
      shadeGrade: 'LOT A',
      fabricMeters: 50,
    });
  };

  const toggleRollSeparated = (rollId: string) => {
    const nextRolls = rollShades.map((r) => (r.id === rollId ? { ...r, separated: !r.separated } : r));
    onPatchRecord(
      {
        cuttingRollShades: nextRolls,
        rollShadeSeparated: nextRolls.length > 0 && nextRolls.every((r) => r.separated),
      },
      'Status sekat roll anti-shading diperbarui'
    );
  };

  const deleteRoll = (rollId: string) => {
    const nextRolls = rollShades.filter((r) => r.id !== rollId);
    onPatchRecord({
      cuttingRollShades: nextRolls,
      rollShadeSeparated: nextRolls.length > 0 ? nextRolls.every((r) => r.separated) : record.rollShadeSeparated,
    });
  };

  const handleAddBundle = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Number(newBundle.qtyPcs) || 1);
    const item: CuttingBundleItem = {
      id: `bnd-${Date.now()}`,
      bundleNo: `BND-${String(bundles.length + 1).padStart(3, '0')}`,
      rollCode: newBundle.rollCode.trim() || 'ROL-001',
      partName: newBundle.partName.trim() || 'Full Set',
      size: newBundle.size,
      colorName: newBundle.colorName.trim() || '-',
      qtyPcs: qty,
      tied: true,
    };
    const nextBundles = [...bundles, item];
    const totalFromBundles = nextBundles.reduce((sum, b) => sum + b.qtyPcs, 0);
    onPatchRecord(
      {
        cuttingBundles: nextBundles,
        bundleCount: nextBundles.length,
        cuttingOutputQty: Math.max(totalFromBundles, record.cuttingOutputQty),
      },
      `Bundle ${item.bundleNo} (${qty} pcs) diikat per pola/size/warna`
    );
  };

  const toggleBundleTied = (bundleId: string) => {
    const nextBundles = bundles.map((b) => (b.id === bundleId ? { ...b, tied: !b.tied } : b));
    onPatchRecord({ cuttingBundles: nextBundles }, 'Status ikat bundle diperbarui');
  };

  const deleteBundle = (bundleId: string) => {
    const nextBundles = bundles.filter((b) => b.id !== bundleId);
    const totalFromBundles = nextBundles.reduce((sum, b) => sum + b.qtyPcs, 0);
    onPatchRecord({
      cuttingBundles: nextBundles,
      bundleCount: nextBundles.length,
      cuttingOutputQty: totalFromBundles,
    });
  };

  const progressPercent = useMemo(() => {
    const est = Math.max(1, selectedOrder.estimatedQty || 1);
    return Math.min(100, Math.round((record.cuttingOutputQty / est) * 100));
  }, [record.cuttingOutputQty, selectedOrder.estimatedQty]);

  const remainingQty = Math.max(0, (selectedOrder.estimatedQty || 0) - (record.cuttingOutputQty || 0));

  return (
    <div className="space-y-5">
      {/* 1. CEK KESESUAIAN BAHAN KE PPIC & KONTROL PRINT/KELENGKAPAN MARKER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-orange-600" />
              <h4 className="text-sm font-bold text-slate-900">1. Cek Kesesuaian Bahan ke PPIC</h4>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                selectedOrder.buyerFabricReceived
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              PPIC Kain: {selectedOrder.buyerFabricReceived ? 'Diterima ✓' : 'Pending'}
            </span>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs">
            <span className="font-semibold text-slate-800">
              Cek Kesesuaian Jenis, Warna &amp; Qty Kain dengan Data PPIC
            </span>
            <input
              type="checkbox"
              checked={Boolean(record.ppicMaterialVerified)}
              onChange={(e) =>
                onPatchRecord({ ppicMaterialVerified: e.target.checked }, 'Verifikasi bahan ke PPIC disimpan')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs">
            <span className="font-semibold text-slate-800">Qty &amp; Warna Kain Fisik Sesuai PO/SPK</span>
            <input
              type="checkbox"
              checked={record.fabricColorQtyMatch}
              onChange={(e) =>
                onPatchRecord({ fabricColorQtyMatch: e.target.checked }, 'Kesesuaian qty & warna disimpan')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Laporan Selisih Bahan ke PPIC (Jika Ada)
            </label>
            <input
              type="text"
              value={record.fabricDiscrepancyNote || ''}
              onChange={(e) => onPatchRecord({ fabricDiscrepancyNote: e.target.value })}
              placeholder="Kosongkan jika kain sesuai 100% dengan PPIC..."
              className="erp-input text-xs"
            />
          </div>
        </div>

        {/* 2. KONTROL PRINT & KELENGKAPAN MARKER */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Scissors className="h-4 w-4 text-orange-600" />
            <h4 className="text-sm font-bold text-slate-900">2. Kontrol Print &amp; Kelengkapan Marker</h4>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs">
            <span className="font-semibold text-slate-800">Print Marker Utama Sudah Keluar &amp; Sesuai Rasio</span>
            <input
              type="checkbox"
              checked={record.markerPrintedAndComplete}
              onChange={(e) =>
                onPatchRecord({ markerPrintedAndComplete: e.target.checked }, 'Status print marker disimpan')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs">
            <span className="font-semibold text-slate-800">
              Seluruh Komponen Pola Marker Lengkap (Sesuai Pra-Cutting)
            </span>
            <input
              type="checkbox"
              checked={Boolean(record.markerPolaComplete)}
              onChange={(e) =>
                onPatchRecord({ markerPolaComplete: e.target.checked }, 'Kelengkapan pola marker disimpan')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Panjang Marker / Lebar Kain &amp; Efisiensi Gelaran
            </label>
            <input
              type="text"
              value={record.markerLengthNote || ''}
              onChange={(e) => onPatchRecord({ markerLengthNote: e.target.value })}
              placeholder="Contoh: Lebar 150cm • Panjang Marker 6.4m • Ratio S(1):M(2):L(2):XL(1)"
              className="erp-input text-xs"
            />
          </div>
        </div>
      </div>

      {/* 3. PENYEKATAN WARNA PER 1 ROL KAIN (ANTI-SHADING) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                3. Penyekatan Warna per 1 Rol Kain (Anti-Shading Lot)
              </h4>
              <p className="text-xs text-slate-500">
                Catat setiap rol kain &amp; beri sekat kertas pemisah antar rol agar warna shading tidak tercampur.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={record.rollShadeSeparated}
              onChange={(e) =>
                onPatchRecord({ rollShadeSeparated: e.target.checked }, 'Status sekat anti-shading diperbarui')
              }
              className="h-4 w-4 accent-orange-600"
            />
            <span>Anti-Shading Semua Rol Aman</span>
          </label>
        </div>

        <form
          onSubmit={handleAddRoll}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 print:hidden"
        >
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Kode 1 Rol Kain</label>
            <input
              type="text"
              required
              value={newRoll.rollCode}
              onChange={(e) => setNewRoll({ ...newRoll, rollCode: e.target.value })}
              className="erp-input text-xs font-mono font-bold"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Warna / Nama Kain</label>
            <input
              type="text"
              value={newRoll.colorLot}
              onChange={(e) => setNewRoll({ ...newRoll, colorLot: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Grade Shading</label>
            <select
              value={newRoll.shadeGrade}
              onChange={(e) =>
                setNewRoll({ ...newRoll, shadeGrade: e.target.value as CuttingRollShadeItem['shadeGrade'] })
              }
              className="erp-input text-xs font-bold"
            >
              <option value="LOT A">LOT A</option>
              <option value="LOT B">LOT B</option>
              <option value="LOT C">LOT C</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Panjang (Mtr/Yrd)</label>
            <input
              type="number"
              min={1}
              value={newRoll.fabricMeters}
              onChange={(e) => setNewRoll({ ...newRoll, fabricMeters: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
              title="Tambah Rol Anti-Shading"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Kode Rol</th>
                <th className="px-3.5 py-2.5">Warna / Kain</th>
                <th className="px-3.5 py-2.5">Shade Lot</th>
                <th className="px-3.5 py-2.5 text-right">Panjang</th>
                <th className="px-3.5 py-2.5">Penyekatan per 1 Rol</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rollShades.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2 font-mono font-bold text-orange-700">{r.rollCode}</td>
                  <td className="px-3.5 py-2 font-semibold text-slate-900">{r.colorLot}</td>
                  <td className="px-3.5 py-2">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-[10px]">
                      {r.shadeGrade}
                    </span>
                  </td>
                  <td className="px-3.5 py-2 text-right font-semibold">{r.fabricMeters}</td>
                  <td className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => toggleRollSeparated(r.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold border cursor-pointer ${
                        r.separated
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {r.separated ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                      {r.separated ? 'Sekat Terpasang ✓' : 'Belum Disekat'}
                    </button>
                  </td>
                  <td className="px-3.5 py-2 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() => deleteRoll(r.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {rollShades.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-5 text-center text-slate-500">
                    Belum ada log rol kain. Input setiap rol di atas untuk penyekatan anti-shading.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. PENGIKATAN BUNDLE PER POLA / SIZE / WARNA */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                4. Pengikatan Bundle per Pola / Size / Warna
              </h4>
              <p className="text-xs text-slate-500">
                Setiap hasil potong diikat terpisah per bagian pola, size, dan warna asal rol kain sebelum masuk Loading.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-bold">
            Total {bundles.length} Bundle Terdata
          </span>
        </div>

        <form
          onSubmit={handleAddBundle}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 print:hidden"
        >
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Asal Rol</label>
            <input
              type="text"
              value={newBundle.rollCode}
              onChange={(e) => setNewBundle({ ...newBundle, rollCode: e.target.value })}
              className="erp-input text-xs font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bagian Pola / Panel</label>
            <input
              type="text"
              required
              value={newBundle.partName}
              onChange={(e) => setNewBundle({ ...newBundle, partName: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Size</label>
            <select
              value={newBundle.size}
              onChange={(e) => setNewBundle({ ...newBundle, size: e.target.value })}
              className="erp-input text-xs font-bold"
            >
              {['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'All Size'].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Warna</label>
            <input
              type="text"
              value={newBundle.colorName}
              onChange={(e) => setNewBundle({ ...newBundle, colorName: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Qty</label>
            <input
              type="number"
              min={1}
              value={newBundle.qtyPcs}
              onChange={(e) => setNewBundle({ ...newBundle, qtyPcs: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
              title="Ikat Bundle Baru"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">No. Bundle</th>
                <th className="px-3.5 py-2.5">Asal Rol</th>
                <th className="px-3.5 py-2.5">Bagian Pola</th>
                <th className="px-3.5 py-2.5">Size &amp; Warna</th>
                <th className="px-3.5 py-2.5 text-right">Qty (Pcs)</th>
                <th className="px-3.5 py-2.5">Ikatan Bundle</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bundles.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2 font-mono font-bold text-orange-700">{b.bundleNo}</td>
                  <td className="px-3.5 py-2 font-mono font-semibold text-slate-700">{b.rollCode}</td>
                  <td className="px-3.5 py-2 font-semibold text-slate-900">{b.partName}</td>
                  <td className="px-3.5 py-2 text-slate-700">
                    <span className="font-bold text-slate-900">{b.size}</span> &bull; {b.colorName}
                  </td>
                  <td className="px-3.5 py-2 text-right font-bold">{b.qtyPcs} pcs</td>
                  <td className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => toggleBundleTied(b.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold border cursor-pointer ${
                        b.tied
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {b.tied ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                      {b.tied ? 'Terikat Rapi ✓' : 'Belum Diikat'}
                    </button>
                  </td>
                  <td className="px-3.5 py-2 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() => deleteBundle(b.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {bundles.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-5 text-center text-slate-500">
                    Belum ada bundle tercatat. Tambahkan bundle potongan di atas agar sinkron ke area Loading.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. FORM RECAP PROSES & PROGRESIF CUTTING */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">5. Form Recap Proses &amp; Progresif Cutting</h4>
              <p className="text-xs text-slate-500">
                Rekapitulasi progres pemotongan order {selectedOrder.code} &bull; Sinkron ke Loading &amp; Production List.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer print:hidden"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Form Recap Cutting
          </button>
        </div>

        {/* Progresif Bar */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700">
              Progresif Cutting: {record.cuttingOutputQty.toLocaleString('id-ID')} /{' '}
              {selectedOrder.estimatedQty.toLocaleString('id-ID')} Pcs
            </span>
            <span className="font-black text-orange-700">
              {progressPercent}% Selesai (Sisa: {remainingQty.toLocaleString('id-ID')} Pcs)
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-600 rounded-full transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Total Output Cutting (Pcs)</label>
            <input
              type="number"
              min={0}
              value={record.cuttingOutputQty}
              onChange={(e) =>
                onPatchRecord({ cuttingOutputQty: Number(e.target.value) || 0 }, 'Output cutting diperbarui')
              }
              className="erp-input font-mono font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Total Jumlah Bundle</label>
            <input
              type="number"
              min={0}
              value={record.bundleCount}
              onChange={(e) =>
                onPatchRecord({ bundleCount: Number(e.target.value) || 0 }, 'Jumlah bundle diperbarui')
              }
              className="erp-input font-mono font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              Catatan Form Recap Cutting, Susut Kain &amp; Sisa Kain
            </label>
            <textarea
              rows={2}
              value={record.cuttingRecapNotes}
              onChange={(e) => onPatchRecord({ cuttingRecapNotes: e.target.value })}
              placeholder="Contoh: Susut 1.5%, sisa perca diamankan, siap serah terima ke area Loading..."
              className="erp-input"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
