'use client';

import React, { useMemo, useState } from 'react';
import {
  PackageCheck,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Printer,
  Boxes,
  ClipboardList,
  Sparkles,
  Flame,
} from 'lucide-react';
import {
  GarmentSopOrder,
  LicinDailyTargetItem,
  LoadingControlAccessoryItem,
  PraCuttingCheckRecord,
} from '@/lib/garmentSopTypes';

interface LoadingPanelAccessoriesWorkbenchProps {
  selectedOrder: GarmentSopOrder;
  record: PraCuttingCheckRecord;
  onPatchRecord: (patch: Partial<PraCuttingCheckRecord>, notice?: string) => void;
}

const ACCESSORIES_STORAGE_KEY = 'alhijaz_mi_accessories_v1';

export const LoadingPanelAccessoriesWorkbench: React.FC<LoadingPanelAccessoriesWorkbenchProps> = ({
  selectedOrder,
  record,
  onPatchRecord,
}) => {
  const bundles = useMemo(() => record.cuttingBundles || [], [record.cuttingBundles]);
  const controlItems = useMemo(() => record.loadingControlItems || [], [record.loadingControlItems]);
  const licinTargets = useMemo(() => record.licinDailyTargets || [], [record.licinDailyTargets]);

  const [newAcc, setNewAcc] = useState({
    accessoryName: '',
    sizeSpec: 'M / L / XL',
    qtyNeeded: selectedOrder.estimatedQty || 100,
    qtyIssued: selectedOrder.estimatedQty || 100,
    rackCode: record.accessoriesRackLocation || 'Rak A-1',
  });

  const [newLicin, setNewLicin] = useState({
    date: new Date().toISOString().slice(0, 10),
    operatorName: '',
    targetQty: 150,
    actualQty: 150,
    notes: '',
  });

  // Live bundle recount discrepancy calculation
  const discrepancyStats = useMemo(() => {
    let totalCut = 0;
    let totalRecount = 0;
    let mismatchBundles = 0;
    bundles.forEach((b) => {
      const recount = b.recountedQty !== undefined ? b.recountedQty : b.qtyPcs;
      totalCut += b.qtyPcs;
      totalRecount += recount;
      if (recount !== b.qtyPcs) mismatchBundles += 1;
    });
    return {
      totalCut,
      totalRecount,
      diff: totalRecount - totalCut,
      mismatchBundles,
    };
  }, [bundles]);

  const updateBundleRecount = (
    bundleId: string,
    patch: { numberedVerified?: boolean; recountedQty?: number; rackSlot?: string }
  ) => {
    const nextBundles = bundles.map((b) => (b.id === bundleId ? { ...b, ...patch } : b));
    const allNumbered = nextBundles.length > 0 && nextBundles.every((b) => Boolean(b.numberedVerified));
    onPatchRecord(
      {
        cuttingBundles: nextBundles,
        bundleNumberingVerified: allNumbered || record.bundleNumberingVerified,
      },
      'Data numbering & hitung ulang bundle diperbarui'
    );
  };

  const handleReportDiscrepancyToCutting = () => {
    const diffText =
      discrepancyStats.diff !== 0
        ? `Selisih hitung ulang ${discrepancyStats.mismatchBundles} bundle: Total Potong ${discrepancyStats.totalCut} pcs vs Hitung Ulang ${discrepancyStats.totalRecount} pcs (Selisih ${discrepancyStats.diff > 0 ? '+' : ''}${discrepancyStats.diff} pcs).`
        : 'Selisih panel dilaporkan dari Area Loading ke SPV Cutting untuk pengecekan ulang.';
    onPatchRecord(
      {
        loadingShortageReported: record.loadingShortageReported?.trim()
          ? record.loadingShortageReported
          : diffText,
      },
      'Laporan selisih dikirim & muncul di stasiun SPV Cutting'
    );
  };

  const handleAddControlAccessory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAcc.accessoryName.trim()) return;
    const needed = Math.max(0, Number(newAcc.qtyNeeded) || 0);
    const issued = Math.max(0, Number(newAcc.qtyIssued) || 0);
    const item: LoadingControlAccessoryItem = {
      id: `lacc-${Date.now()}`,
      accessoryName: newAcc.accessoryName.trim(),
      sizeSpec: newAcc.sizeSpec.trim() || 'All Size',
      qtyNeeded: needed,
      qtyIssued: issued,
      rackCode: newAcc.rackCode.trim() || 'Rak A-1',
      status: issued >= needed ? 'SIAP' : 'KURANG',
    };
    onPatchRecord(
      { loadingControlItems: [...controlItems, item] },
      `Aksesoris "${item.accessoryName}" ditambahkan ke Form Data Loading`
    );
    setNewAcc({
      accessoryName: '',
      sizeSpec: 'M / L / XL',
      qtyNeeded: selectedOrder.estimatedQty || 100,
      qtyIssued: selectedOrder.estimatedQty || 100,
      rackCode: record.accessoriesRackLocation || 'Rak A-1',
    });
  };

  const handlePullFromInventory = async () => {
    try {
      let list: any[] = [];
      try {
        const res = await fetch(`/api/operations-sync?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const payload = json?.data ?? json;
          if (Array.isArray(payload?.accessories)) {
            list = payload.accessories;
            try {
              localStorage.setItem(ACCESSORIES_STORAGE_KEY, JSON.stringify(list));
            } catch {}
          }
        }
      } catch {}

      if (list.length === 0) {
        const raw = localStorage.getItem(ACCESSORIES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) list = parsed;
        }
      }

      if (!Array.isArray(list) || list.length === 0) return;
      const existingNames = new Set(controlItems.map((c) => c.accessoryName.toLowerCase()));
      const pulled: LoadingControlAccessoryItem[] = list
        .filter((a: any) => !existingNames.has(String(a.name || '').toLowerCase()))
        .slice(0, 5)
        .map((a: any, idx: number) => ({
          id: `lacc-inv-${Date.now()}-${idx}`,
          accessoryName: String(a.name),
          sizeSpec: 'Sesuai SPK',
          qtyNeeded: selectedOrder.estimatedQty || 100,
          qtyIssued: selectedOrder.estimatedQty || 100,
          rackCode: record.accessoriesRackLocation || 'Rak A-1',
          status: 'SIAP' as const,
        }));
      if (pulled.length > 0) {
        onPatchRecord(
          { loadingControlItems: [...controlItems, ...pulled] },
          `${pulled.length} aksesoris ditarik dari Manage Inventory -> Accessories List`
        );
      }
    } catch {}
  };

  const handleToggleAccessoryStatus = (accId: string) => {
    const orderCycle: Record<LoadingControlAccessoryItem['status'], LoadingControlAccessoryItem['status']> = {
      SIAP: 'DISERAHKAN',
      DISERAHKAN: 'KURANG',
      KURANG: 'SIAP',
    };
    const next = controlItems.map((c) =>
      c.id === accId ? { ...c, status: orderCycle[c.status] } : c
    );
    onPatchRecord({ loadingControlItems: next }, 'Status Control Accessories diperbarui');
  };

  const handleDeleteControlAccessory = (accId: string) => {
    onPatchRecord({ loadingControlItems: controlItems.filter((c) => c.id !== accId) });
  };

  const handleAddLicinTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLicin.operatorName.trim()) return;
    const item: LicinDailyTargetItem = {
      id: `lcn-${Date.now()}`,
      date: newLicin.date,
      operatorName: newLicin.operatorName.trim(),
      targetQty: Math.max(1, Number(newLicin.targetQty) || 0),
      actualQty: Math.max(0, Number(newLicin.actualQty) || 0),
      notes: newLicin.notes.trim(),
    };
    const nextTargets = [item, ...licinTargets];
    const totalActual = nextTargets.reduce((sum, t) => sum + t.actualQty, 0);
    onPatchRecord(
      {
        licinDailyTargets: nextTargets,
        licinPanelQty: Math.max(totalActual, record.licinPanelQty),
      },
      `Target harian Licin Panel (${item.actualQty}/${item.targetQty} pcs) tersimpan`
    );
    setNewLicin({ ...newLicin, operatorName: '', notes: '' });
  };

  const handleDeleteLicin = (id: string) => {
    const nextTargets = licinTargets.filter((t) => t.id !== id);
    const totalActual = nextTargets.reduce((sum, t) => sum + t.actualQty, 0);
    onPatchRecord({ licinDailyTargets: nextTargets, licinPanelQty: totalActual });
  };

  const licinProgressPercent = useMemo(() => {
    const baseTarget = Math.max(1, record.cuttingOutputQty || selectedOrder.estimatedQty || 1);
    return Math.min(100, Math.round((record.licinPanelQty / baseTarget) * 100));
  }, [record.licinPanelQty, record.cuttingOutputQty, selectedOrder.estimatedQty]);

  return (
    <div className="space-y-5">
      {/* 1. SERAH TERIMA BUNDLE CUTTING (NUMBERING & HITUNG ULANG) + PELAPORAN SELISIH */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                1. Serah Terima Bundle Cutting (Numbering &amp; Hitung Ulang)
              </h4>
              <p className="text-xs text-slate-500">
                Verifikasi numbering tiap bundle kiriman SPV Cutting, hitung ulang qty, dan tempatkan ke rak loading.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleReportDiscrepancyToCutting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Lapor Selisih ke Cutting
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Form Loading
            </button>
          </div>
        </div>

        {/* Summary Serah Terima */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Output Cutting</span>
            <p className="text-base font-black text-slate-900 mt-0.5">{record.cuttingOutputQty} Pcs</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Bundle Terikat</span>
            <p className="text-base font-black text-slate-900 mt-0.5">
              {bundles.length > 0 ? bundles.length : record.bundleCount} Bundle
            </p>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              discrepancyStats.diff !== 0
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="block opacity-80">Selisih Hitung Ulang</span>
            <p className="text-base font-black mt-0.5">
              {bundles.length === 0
                ? '0 Pcs'
                : discrepancyStats.diff === 0
                  ? 'Klop (0 Pcs)'
                  : `${discrepancyStats.diff > 0 ? '+' : ''}${discrepancyStats.diff} Pcs`}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-800">
            <span className="block opacity-80">Rak Loading Utama</span>
            <p className="text-base font-black mt-0.5">{record.accessoriesRackLocation || 'Rak A-1'}</p>
          </div>
        </div>

        {/* Tabel Numbering & Hitung Ulang per Bundle */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Bundle</th>
                <th className="px-3.5 py-2.5">Pola / Size / Warna</th>
                <th className="px-3.5 py-2.5 text-right">Qty Cutting</th>
                <th className="px-3.5 py-2.5 text-right">Hitung Ulang</th>
                <th className="px-3.5 py-2.5">Selisih</th>
                <th className="px-3.5 py-2.5">Rak Loading</th>
                <th className="px-3.5 py-2.5">Numbering</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bundles.map((b) => {
                const recount = b.recountedQty !== undefined ? b.recountedQty : b.qtyPcs;
                const diff = recount - b.qtyPcs;
                return (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2">
                      <span className="font-mono font-bold text-orange-700">{b.bundleNo}</span>
                      <span className="block text-[10px] text-slate-400">{b.rollCode}</span>
                    </td>
                    <td className="px-3.5 py-2">
                      <span className="font-semibold text-slate-900">{b.partName}</span>
                      <span className="block text-[11px] text-slate-500">
                        Size {b.size} &bull; {b.colorName}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-right font-semibold">{b.qtyPcs} pcs</td>
                    <td className="px-3.5 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        value={recount}
                        onChange={(e) =>
                          updateBundleRecount(b.id, { recountedQty: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-16 px-2 py-1 rounded border border-slate-200 text-right font-bold text-slate-900"
                      />
                    </td>
                    <td className="px-3.5 py-2">
                      {diff === 0 ? (
                        <span className="text-emerald-700 font-bold">Klop</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                          {diff > 0 ? `+${diff}` : diff} pcs
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2">
                      <input
                        type="text"
                        value={b.rackSlot || record.accessoriesRackLocation || 'Rak A-1'}
                        onChange={(e) => updateBundleRecount(b.id, { rackSlot: e.target.value })}
                        className="w-24 px-2 py-1 rounded border border-slate-200 text-xs font-semibold"
                      />
                    </td>
                    <td className="px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => updateBundleRecount(b.id, { numberedVerified: !b.numberedVerified })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                          b.numberedVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {b.numberedVerified ? 'OK ✓' : 'Cek'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {bundles.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-5 text-center text-slate-500">
                    Belum ada detail bundle dari SPV Cutting. Anda tetap dapat memverifikasi numbering &amp; melapor selisih di bawah.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pelaporan Selisih ke Cutting & Lokasi Rak Utama */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="font-semibold text-slate-800">Penomoran (Numbering) Semua Bundle Terverifikasi</span>
            <input
              type="checkbox"
              checked={record.bundleNumberingVerified}
              onChange={(e) =>
                onPatchRecord({ bundleNumberingVerified: e.target.checked }, 'Verifikasi numbering bundle disimpan')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>
          <div className="flex items-center gap-2">
            <label className="font-semibold text-slate-700 shrink-0 text-xs">Lokasi Rak Loading:</label>
            <input
              type="text"
              value={record.accessoriesRackLocation}
              onChange={(e) => onPatchRecord({ accessoriesRackLocation: e.target.value }, 'Lokasi rak disimpan')}
              placeholder="Rak A-1"
              className="erp-input text-xs py-2"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pelaporan Selisih Panel ke SPV Cutting / Kekurangan Loading
            </label>
            <input
              type="text"
              value={record.loadingShortageReported}
              onChange={(e) => onPatchRecord({ loadingShortageReported: e.target.value })}
              placeholder="Kosongkan jika seluruh bundle lengkap, atau tulis rincian selisih size/panel..."
              className={`erp-input text-xs ${
                record.loadingShortageReported?.trim() ? 'border-rose-300 bg-rose-50/40' : ''
              }`}
            />
          </div>
        </div>
      </div>

      {/* 2. FORM DATA LOADING & CONTROL ACCESSORIES + PEMISAHAN KE RAK */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                2. Form Data Loading &amp; Control Accessories
              </h4>
              <p className="text-xs text-slate-500">
                Kontrol pemisahan aksesoris per size/warna dan penempatan rak sebelum turun ke Karu / Line Jahit.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={record.accessoriesSeparatedBySize}
                onChange={(e) =>
                  onPatchRecord(
                    { accessoriesSeparatedBySize: e.target.checked },
                    'Status pemisahan aksesoris disimpan'
                  )
                }
                className="h-4 w-4 accent-orange-600"
              />
              <span>Dipisah per Size &amp; Warna</span>
            </label>
            <button
              type="button"
              onClick={handlePullFromInventory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tarik dari Manage Inventory
            </button>
          </div>
        </div>

        <form
          onSubmit={handleAddControlAccessory}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 print:hidden"
        >
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nama Aksesoris</label>
            <input
              type="text"
              required
              value={newAcc.accessoryName}
              onChange={(e) => setNewAcc({ ...newAcc, accessoryName: e.target.value })}
              placeholder="Kancing / Resleting / Label..."
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Size / Warna</label>
            <input
              type="text"
              value={newAcc.sizeSpec}
              onChange={(e) => setNewAcc({ ...newAcc, sizeSpec: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Butuh</label>
            <input
              type="number"
              min={0}
              value={newAcc.qtyNeeded}
              onChange={(e) => setNewAcc({ ...newAcc, qtyNeeded: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Siap</label>
            <input
              type="number"
              min={0}
              value={newAcc.qtyIssued}
              onChange={(e) => setNewAcc({ ...newAcc, qtyIssued: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Rak</label>
            <input
              type="text"
              value={newAcc.rackCode}
              onChange={(e) => setNewAcc({ ...newAcc, rackCode: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
              title="Tambah Control Accessories"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Item Aksesoris</th>
                <th className="px-3.5 py-2.5">Size / Warna</th>
                <th className="px-3.5 py-2.5 text-right">Kebutuhan</th>
                <th className="px-3.5 py-2.5 text-right">Disiapkan</th>
                <th className="px-3.5 py-2.5">Rak Loading</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {controlItems.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2 font-semibold text-slate-900">{c.accessoryName}</td>
                  <td className="px-3.5 py-2 text-slate-600">{c.sizeSpec}</td>
                  <td className="px-3.5 py-2 text-right font-semibold">{c.qtyNeeded}</td>
                  <td className="px-3.5 py-2 text-right font-bold text-slate-900">{c.qtyIssued}</td>
                  <td className="px-3.5 py-2 font-mono font-semibold text-orange-700">{c.rackCode}</td>
                  <td className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAccessoryStatus(c.id)}
                      className={`px-2.5 py-0.5 rounded-lg font-bold border cursor-pointer ${
                        c.status === 'DISERAHKAN'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : c.status === 'KURANG'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200'
                      }`}
                    >
                      {c.status}
                    </button>
                  </td>
                  <td className="px-3.5 py-2 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() => handleDeleteControlAccessory(c.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {controlItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-5 text-center text-slate-500">
                    Belum ada daftar Control Accessories. Input di atas atau klik &quot;Tarik dari Manage Inventory&quot;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. LICIN PANEL (FORM TARGET HARIAN) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                3. Licin Panel — Form Target Harian (Setrika/Gosok Panel Sebelum Jahit)
              </h4>
              <p className="text-xs text-slate-500">
                Catat target &amp; hasil gosok/licin panel harian sebelum diserahterimakan ke Karu di Line Jahit.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            Total Licin: {record.licinPanelQty} Pcs ({licinProgressPercent}%)
          </span>
        </div>

        {/* Progress Bar Licin Panel */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Progres Licin Panel vs Output Cutting ({record.cuttingOutputQty || selectedOrder.estimatedQty} pcs)</span>
            <span className="font-bold text-orange-700">{licinProgressPercent}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-orange-600 rounded-full" style={{ width: `${licinProgressPercent}%` }} />
          </div>
        </div>

        <form
          onSubmit={handleAddLicinTarget}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 print:hidden"
        >
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tanggal</label>
            <input
              type="date"
              value={newLicin.date}
              onChange={(e) => setNewLicin({ ...newLicin, date: e.target.value })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Petugas Licin Panel</label>
            <input
              type="text"
              required
              value={newLicin.operatorName}
              onChange={(e) => setNewLicin({ ...newLicin, operatorName: e.target.value })}
              placeholder="Nama petugas..."
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Target Harian</label>
            <input
              type="number"
              min={1}
              value={newLicin.targetQty}
              onChange={(e) => setNewLicin({ ...newLicin, targetQty: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Aktual (Pcs)</label>
            <input
              type="number"
              min={0}
              value={newLicin.actualQty}
              onChange={(e) => setNewLicin({ ...newLicin, actualQty: Number(e.target.value) })}
              className="erp-input text-xs font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              type="text"
              value={newLicin.notes}
              onChange={(e) => setNewLicin({ ...newLicin, notes: e.target.value })}
              placeholder="Kerutan / Viselin..."
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
              title="Catat Target Harian Licin Panel"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Tanggal</th>
                <th className="px-3.5 py-2.5">Petugas</th>
                <th className="px-3.5 py-2.5 text-right">Target Harian</th>
                <th className="px-3.5 py-2.5 text-right">Aktual Licin</th>
                <th className="px-3.5 py-2.5">Capaian</th>
                <th className="px-3.5 py-2.5">Catatan</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {licinTargets.map((t) => {
                const achieved = t.actualQty >= t.targetQty;
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2 font-mono text-slate-700">{t.date}</td>
                    <td className="px-3.5 py-2 font-semibold text-slate-900">{t.operatorName}</td>
                    <td className="px-3.5 py-2 text-right text-slate-600">{t.targetQty} pcs</td>
                    <td className="px-3.5 py-2 text-right font-bold text-slate-900">{t.actualQty} pcs</td>
                    <td className="px-3.5 py-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold border ${
                          achieved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {achieved ? 'Tercapai ✓' : 'Kurang Target'}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-slate-600">{t.notes || '-'}</td>
                    <td className="px-3.5 py-2 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteLicin(t.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {licinTargets.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-4 text-center text-slate-500">
                    Belum ada log target harian Licin Panel. Input di atas untuk mencatat progres harian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Manual Override Total Licin */}
        <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
          <span className="font-semibold text-slate-700 flex items-center gap-1.5">
            <ClipboardList className="h-4 w-4 text-orange-600" /> Total Akumulasi Licin Panel (Pcs):
          </span>
          <input
            type="number"
            min={0}
            value={record.licinPanelQty}
            onChange={(e) =>
              onPatchRecord({ licinPanelQty: Number(e.target.value) || 0 }, 'Total licin panel diperbarui')
            }
            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono font-bold text-slate-900"
          />
        </div>
      </div>
    </div>
  );
};
