'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Gauge,
  Package,
} from 'lucide-react';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';
import type { CommercialFixOrderRecord } from '@/lib/commercialFixOrderTypes';
import type { QuotationWaitingListItem } from '@/lib/commercialMasterTypes';
import {
  createInitialStyleMaster,
  evaluatePpicCapacity,
  FabricTestStatus,
  PpicCapacityPlan,
  StyleBomItem,
  StyleMasterRecord,
} from '@/lib/styleMasterTypes';
import { formatRupiah } from '@/lib/utils';

interface StyleMasterPpicViewProps {
  selectedOrder: GarmentSopOrder;
  record?: StyleMasterRecord;
  fixOrder?: CommercialFixOrderRecord;
  linkedQuotation?: QuotationWaitingListItem;
  defaultSmvMinutes?: number;
  orderQtyOverride?: number;
  isSaving?: boolean;
  onSaveStyleMaster: (nextRecord: StyleMasterRecord, notice?: string) => void;
}

export const StyleMasterPpicView: React.FC<StyleMasterPpicViewProps> = ({
  selectedOrder,
  record,
  fixOrder,
  linkedQuotation,
  defaultSmvMinutes = 13,
  orderQtyOverride,
  isSaving = false,
  onSaveStyleMaster,
}) => {
  const [draft, setDraft] = useState<StyleMasterRecord>(() =>
    record ? record : createInitialStyleMaster(selectedOrder, defaultSmvMinutes)
  );
  const [dirty, setDirty] = useState(false);
  const [bomFilter, setBomFilter] = useState<'ALL' | 'BAHAN' | 'AKSESORIS' | 'BUYER' | 'GARMENT' | 'KURANG'>('ALL');
  const [deleteBomConfirm, setDeleteBomConfirm] = useState<{ id: string; name: string } | null>(null);
  const [showStyleCapacity, setShowStyleCapacity] = useState(false);

  useEffect(() => {
    setDraft(record ? record : createInitialStyleMaster(selectedOrder, defaultSmvMinutes));
    setDirty(false);
  }, [selectedOrder.id, record, defaultSmvMinutes]);

  const effectiveOrderQty = orderQtyOverride && orderQtyOverride > 0 ? orderQtyOverride : selectedOrder.estimatedQty || 0;

  const updateDraft = (updater: (prev: StyleMasterRecord) => StyleMasterRecord) => {
    setDraft((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
    setDirty(true);
  };

  const capacityEval = useMemo(
    () => evaluatePpicCapacity(effectiveOrderQty, draft.ppicCapacity),
    [effectiveOrderQty, draft.ppicCapacity]
  );

  const totalBomCostPerPcs = useMemo(
    () => draft.bomItems.reduce((sum, b) => sum + (Number(b.consumptionPerPcs) || 0) * (Number(b.unitCost) || 0), 0),
    [draft.bomItems]
  );

  const handleAddBomRow = () => {
    const newItem: StyleBomItem = {
      id: `bom-${Date.now()}`,
      materialName: 'Item Material / Aksesoris Baru',
      category: 'Aksesoris',
      provider: 'Garment',
      colorway: 'All Color',
      sizeScope: 'All Size',
      consumptionPerPcs: 1,
      unit: 'Pcs',
      unitCost: 0,
      supplierHint: '',
      readyQty: 0,
      isReadyChecked: false,
    };
    updateDraft((p) => ({ ...p, bomItems: [...p.bomItems, newItem] }));
  };

  const handleSyncFromMarketing = () => {
    const imported: StyleBomItem[] = [];
    const existingNames = new Set(draft.bomItems.map((b) => b.materialName.toLowerCase().trim()));

    // 1. Ambil aksesoris dari Fix Order
    (fixOrder?.accessories || []).forEach((acc, idx) => {
      const name = (acc.name || '').trim();
      if (!name || existingNames.has(name.toLowerCase())) return;
      existingNames.add(name.toLowerCase());
      const parsedQty = parseFloat((acc.qtyPerPcs || '1').replace(/[^\d.]/g, '')) || 1;
      imported.push({
        id: `bom-acc-${Date.now()}-${idx}`,
        materialName: name,
        category: 'Aksesoris',
        provider: acc.handler === 'Buyer' ? 'Buyer' : 'Garment',
        colorway: 'All Color',
        sizeScope: 'All Size',
        consumptionPerPcs: parsedQty,
        unit: 'Pcs',
        unitCost: 0,
        supplierHint: acc.handler === 'Buyer' ? 'Disediakan Buyer' : 'Belanja Garment',
        readyQty: 0,
        isReadyChecked: false,
        notes: acc.note || '',
      });
    });

    // 2. Ambil bahan kain dari Fabric Test Report Fix Order
    (fixOrder?.fabricTestReport?.fabricNames || []).forEach((fn, idx) => {
      const name = (fn || '').trim();
      if (!name || existingNames.has(name.toLowerCase())) return;
      existingNames.add(name.toLowerCase());
      imported.push({
        id: `bom-fab-${Date.now()}-${idx}`,
        materialName: name,
        category: idx === 0 ? 'Kain Utama' : 'Kain Kombinasi/Furing',
        provider: selectedOrder.businessModel === 'CMT' ? 'Buyer' : 'Garment',
        colorway: 'Sesuai PO',
        sizeScope: 'All Size',
        consumptionPerPcs: 1.5,
        unit: 'Yard',
        unitCost: 0,
        supplierHint: selectedOrder.businessModel === 'CMT' ? 'Disediakan Buyer' : 'Belanja Garment',
        readyQty: 0,
        isReadyChecked: false,
      });
    });

    // 3. Ambil rincian bahan baku dari Quotation CMT Agreement
    (linkedQuotation?.cmtAgreement?.bahanBaku?.items || []).forEach((row, idx) => {
      const name = (row.label || '').trim();
      if (!name || existingNames.has(name.toLowerCase())) return;
      existingNames.add(name.toLowerCase());
      imported.push({
        id: `bom-quo-${Date.now()}-${idx}`,
        materialName: name,
        category: name.toLowerCase().includes('kain') ? 'Kain Utama' : 'Aksesoris',
        provider: row.handler === 'Buyer' ? 'Buyer' : 'Garment',
        colorway: 'All Color',
        sizeScope: 'All Size',
        consumptionPerPcs: 1,
        unit: name.toLowerCase().includes('kain') ? 'Yard' : 'Pcs',
        unitCost: 0,
        supplierHint: row.handler === 'Buyer' ? 'Disediakan Buyer' : 'Belanja Garment',
        readyQty: 0,
        isReadyChecked: false,
      });
    });

    if (imported.length === 0) return;
    updateDraft((p) => ({ ...p, bomItems: [...p.bomItems, ...imported] }));
  };

  const readinessSummary = useMemo(() => {
    const bahanItems = draft.bomItems.filter(
      (b) => b.category === 'Kain Utama' || b.category === 'Kain Kombinasi/Furing'
    );
    const accItems = draft.bomItems.filter((b) => b.category === 'Aksesoris' || b.category === 'Packing');
    const isItemReady = (b: StyleBomItem) => {
      const req = (Number(b.consumptionPerPcs) || 0) * effectiveOrderQty;
      const ready = Number(b.readyQty) || 0;
      return Boolean(b.isReadyChecked) || (req > 0 && ready >= req);
    };
    const bahanReady = bahanItems.filter(isItemReady).length;
    const accReady = accItems.filter(isItemReady).length;
    const buyerCount = draft.bomItems.filter((b) => b.provider === 'Buyer').length;
    const garmentCount = draft.bomItems.filter((b) => (b.provider || 'Garment') === 'Garment').length;
    return {
      bahanTotal: bahanItems.length,
      bahanReady,
      accTotal: accItems.length,
      accReady,
      buyerCount,
      garmentCount,
    };
  }, [draft.bomItems, effectiveOrderQty]);

  const filteredBomItems = useMemo(() => {
    return draft.bomItems.filter((b) => {
      const req = (Number(b.consumptionPerPcs) || 0) * effectiveOrderQty;
      const ready = Number(b.readyQty) || 0;
      const shortage = Math.max(0, req - ready);
      if (bomFilter === 'BAHAN') return b.category === 'Kain Utama' || b.category === 'Kain Kombinasi/Furing';
      if (bomFilter === 'AKSESORIS') return b.category === 'Aksesoris' || b.category === 'Packing';
      if (bomFilter === 'BUYER') return b.provider === 'Buyer';
      if (bomFilter === 'GARMENT') return (b.provider || 'Garment') === 'Garment';
      if (bomFilter === 'KURANG') return shortage > 0 && !b.isReadyChecked;
      return true;
    });
  }, [draft.bomItems, bomFilter, effectiveOrderQty]);

  return (
    <div className="space-y-4 text-xs">
      {/* Header Fokus Kesiapan Bahan & Aksesoris */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-[#2A1810] text-white text-[11px] font-bold">
              CEKLIS PPIC — BAHAN &amp; AKSESORIS
            </span>
            {dirty && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                Belum Disimpan
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
            Daftar Bahan Baku &amp; Aksesoris: {selectedOrder.buyerName} — {selectedOrder.productName}
          </h2>
          <p className="text-slate-500">
            PO: <b className="text-slate-800">{selectedOrder.code}</b> &bull; Qty Order:{' '}
            <b className="text-orange-700">{effectiveOrderQty.toLocaleString('id-ID')} Pcs</b>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setShowStyleCapacity((v) => !v)}
            className="h-9 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
          >
            {showStyleCapacity ? 'Sembunyikan Kapasitas & Style' : 'Cek Kapasitas & Style'}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              onSaveStyleMaster(draft, `Kesiapan Bahan & Aksesoris (${selectedOrder.code}) tersimpan!`);
              setDirty(false);
            }}
            className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{dirty ? 'Simpan Kesiapan' : 'Tersimpan'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: STYLE MASTER + PPIC CAPACITY CHECK (OPSIONAL / COLLAPSED BY DEFAULT) */}
      {showStyleCapacity && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Style Master */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Layers className="h-4 w-4 text-orange-600" />
            <h3 className="font-bold text-slate-900 uppercase tracking-wide">
              1. Style Master &amp; Kesiapan Kain/Panel
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Style Number</label>
              <input
                type="text"
                value={draft.styleNumber}
                onChange={(e) => updateDraft((p) => ({ ...p, styleNumber: e.target.value }))}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Kode Kain (B.1/B.2/B.3)</label>
              <input
                type="text"
                value={draft.fabricCode}
                onChange={(e) => updateDraft((p) => ({ ...p, fabricCode: e.target.value }))}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Status Uji Kain</label>
              <select
                value={draft.fabricTestStatus}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, fabricTestStatus: e.target.value as FabricTestStatus }))
                }
                className={`w-full h-9 px-2.5 rounded-xl border font-bold ${
                  draft.fabricTestStatus === 'PASS'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : draft.fabricTestStatus === 'FAIL'
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : 'bg-amber-50 border-amber-300 text-amber-800'
                }`}
              >
                <option value="PENDING">PENDING</option>
                <option value="PASS">PASS (Lolos Uji)</option>
                <option value="CONDITIONAL">CONDITIONAL</option>
                <option value="FAIL">FAIL (Tolak/Retur)</option>
              </select>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Spesifikasi Kain &amp; Colorway</label>
              <input
                type="text"
                value={draft.fabricSpec}
                onChange={(e) => updateDraft((p) => ({ ...p, fabricSpec: e.target.value }))}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div className="col-span-2 sm:col-span-3 flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.panelCheckDone}
                  onChange={(e) => updateDraft((p) => ({ ...p, panelCheckDone: e.target.checked }))}
                  className="h-4 w-4 accent-orange-600"
                />
                <span>Cek Panel &amp; Size Chart Sudah Diverifikasi</span>
              </label>
              <span className={`text-[11px] font-bold ${draft.panelCheckDone ? 'text-emerald-700' : 'text-amber-700'}`}>
                {draft.panelCheckDone ? 'VERIFIED' : 'BELUM CEK'}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Catatan Tech Pack / Size Chart</label>
              <textarea
                rows={2}
                value={draft.sizeChartNote}
                onChange={(e) => updateDraft((p) => ({ ...p, sizeChartNote: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>
        </div>

        {/* PPIC Capacity Check */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-orange-600" />
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                2. PPIC Capacity Check &amp; Due Date Feasibility
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">Aturan Klien: Cek Muat Kapasitas</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Target Line</label>
              <select
                value={draft.ppicCapacity.assignedLine}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    ppicCapacity: {
                      ...p.ppicCapacity,
                      assignedLine: e.target.value as PpicCapacityPlan['assignedLine'],
                    },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="Line 1">Line 1</option>
                <option value="Line 2">Line 2</option>
                <option value="Line 3">Line 3</option>
                <option value="Multi-Line">Multi-Line</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Jumlah Operator</label>
              <input
                type="number"
                min={1}
                value={draft.ppicCapacity.operatorsAssigned}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    ppicCapacity: { ...p.ppicCapacity, operatorsAssigned: Number(e.target.value) || 1 },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">SMV (Menit/Pcs)</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={draft.ppicCapacity.smvMinutes}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    ppicCapacity: { ...p.ppicCapacity, smvMinutes: Number(e.target.value) || 1 },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Efisiensi (%)</label>
              <input
                type="number"
                min={10}
                max={100}
                value={draft.ppicCapacity.targetEfficiencyPercent}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    ppicCapacity: { ...p.ppicCapacity, targetEfficiencyPercent: Number(e.target.value) || 75 },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Rencana Mulai</label>
              <input
                type="date"
                value={draft.ppicCapacity.plannedStartDate}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    ppicCapacity: { ...p.ppicCapacity, plannedStartDate: e.target.value },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Due Date Buyer</label>
              <input
                type="date"
                value={draft.ppicCapacity.dueDate}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    ppicCapacity: { ...p.ppicCapacity, dueDate: e.target.value },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Verdict Banner */}
          <div
            className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
              capacityEval.isWithinDeadline
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {capacityEval.isWithinDeadline ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 flex-1">
              <div className="font-bold text-xs sm:text-sm">
                {capacityEval.isWithinDeadline
                  ? `KAPASITAS AMAN — Selesai ${capacityEval.projectedFinishDate} (Sisa ${capacityEval.gapDays} hari sebelum deadline)`
                  : `OVERLOAD / BERISIKO TELAT ${Math.abs(capacityEval.gapDays)} HARI — Estimasi selesai ${capacityEval.projectedFinishDate}`}
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                <div>
                  Output/Hari: <b>{capacityEval.dailyOutputPcs.toLocaleString('id-ID')} Pcs</b>
                </div>
                <div>
                  Butuh Waktu: <b>{capacityEval.estimatedDaysNeeded} Hari</b>
                </div>
                <div>
                  Hari Tersedia: <b>{capacityEval.availableWorkDays} Hari</b>
                </div>
              </div>
              {!capacityEval.isWithinDeadline && (
                <div className="text-[11px] font-semibold text-rose-800 pt-1 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Rekomendasi PPIC: Tambah minimal <b>+{capacityEval.recommendedExtraOperators} operator</b> atau bagi ke Multi-Line.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* SECTION 2: KESIAPAN BAHAN BAKU & AKSESORIS (ACCURATE-STYLE CEKLIS PPIC) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-orange-600" />
            <div>
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                3. Ceklis Kesiapan Bahan Baku &amp; Aksesoris (Buyer vs Garment)
              </h3>
              <p className="text-[11px] text-slate-500">
                Kebutuhan dikalikan Qty PO ({effectiveOrderQty.toLocaleString('id-ID')} Pcs). Ceklis item yang sudah ready, lihat penyedia (Buyer/Garment) &amp; sisa kurangnya.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(fixOrder || linkedQuotation) && (
              <button
                type="button"
                onClick={handleSyncFromMarketing}
                className="h-9 px-3 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Tarik dari Fix Order / Quotation
              </button>
            )}
            <button
              type="button"
              onClick={handleAddBomRow}
              className="h-9 px-3 rounded-lg bg-[#2A1810] hover:bg-black text-white font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Item
            </button>
          </div>
        </div>

        {/* Ringkasan Kesiapan Bahan & Aksesoris */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">Bahan Baku Ready</span>
            <span className="text-sm font-extrabold text-slate-900">
              {readinessSummary.bahanReady} / {readinessSummary.bahanTotal} Item
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">Aksesoris Ready</span>
            <span className="text-sm font-extrabold text-slate-900">
              {readinessSummary.accReady} / {readinessSummary.accTotal} Item
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">Penyedia (Buyer vs Garment)</span>
            <span className="text-sm font-extrabold text-slate-900">
              {readinessSummary.buyerCount} Buyer • {readinessSummary.garmentCount} Garment
            </span>
          </div>
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-3">
            <span className="text-[11px] text-orange-700 font-medium block">Est. Biaya BOM / Pcs</span>
            <span className="text-sm font-extrabold text-orange-900">{formatRupiah(totalBomCostPerPcs)}</span>
          </div>
        </div>

        {/* Filter Cepat Accurate-style */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['ALL', `Semua (${draft.bomItems.length})`],
              ['BAHAN', 'Bahan Baku'],
              ['AKSESORIS', 'Aksesoris & Packing'],
              ['BUYER', 'Penyedia: Buyer'],
              ['GARMENT', 'Penyedia: Garment'],
              ['KURANG', 'Masih Kurang'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBomFilter(key)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                bomFilter === key
                  ? 'bg-[#2A1810] text-white border-[#2A1810]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 font-semibold">
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-center">Ready</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-left">Material / Aksesoris</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-left">Jenis</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-left">Penyedia</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Kons / Pcs</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Total Butuh</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Sudah Ready</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Kurang</th>
                <th className="py-2.5 px-2.5 border-r border-slate-200 text-center">Status</th>
                <th className="py-2.5 px-2.5 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredBomItems.map((item) => {
                const totalReq = Math.ceil((Number(item.consumptionPerPcs) || 0) * effectiveOrderQty);
                const readyVal = Number(item.readyQty) || 0;
                const shortage = Math.max(0, totalReq - readyVal);
                const isChecked = Boolean(item.isReadyChecked) || (totalReq > 0 && shortage === 0);
                const provider = item.provider || 'Garment';
                return (
                  <tr key={item.id} className={isChecked ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                    <td className="p-2 border-r border-slate-200 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id
                                ? {
                                    ...x,
                                    isReadyChecked: checked,
                                    readyQty: checked && (Number(x.readyQty) || 0) === 0 ? totalReq : x.readyQty,
                                  }
                                : x
                            ),
                          }));
                        }}
                        className="h-4 w-4 accent-emerald-600 cursor-pointer"
                      />
                    </td>
                    <td className="p-1.5 border-r border-slate-200">
                      <input
                        type="text"
                        value={item.materialName}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id ? { ...x, materialName: e.target.value } : x
                            ),
                          }))
                        }
                        className="w-44 h-8 px-2 rounded-lg border border-slate-200 font-semibold text-slate-900"
                      />
                    </td>
                    <td className="p-1.5 border-r border-slate-200">
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id
                                ? { ...x, category: e.target.value as StyleBomItem['category'] }
                                : x
                            ),
                          }))
                        }
                        className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="Kain Utama">Kain Utama</option>
                        <option value="Kain Kombinasi/Furing">Furing / Kombinasi</option>
                        <option value="Aksesoris">Aksesoris</option>
                        <option value="Packing">Packing</option>
                      </select>
                    </td>
                    <td className="p-1.5 border-r border-slate-200">
                      <select
                        value={provider}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id ? { ...x, provider: e.target.value as 'Buyer' | 'Garment' } : x
                            ),
                          }))
                        }
                        className={`h-8 px-2 rounded-lg border font-bold text-[11px] ${
                          provider === 'Buyer'
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-orange-50 border-orange-200 text-orange-800'
                        }`}
                      >
                        <option value="Buyer">Buyer</option>
                        <option value="Garment">Garment</option>
                      </select>
                    </td>
                    <td className="p-1.5 border-r border-slate-200 text-right">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          value={item.consumptionPerPcs}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              bomItems: p.bomItems.map((x) =>
                                x.id === item.id ? { ...x, consumptionPerPcs: Number(e.target.value) || 0 } : x
                              ),
                            }))
                          }
                          className="w-16 h-8 px-1.5 rounded-lg border border-slate-200 text-right font-mono"
                        />
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              bomItems: p.bomItems.map((x) => (x.id === item.id ? { ...x, unit: e.target.value } : x)),
                            }))
                          }
                          className="w-14 h-8 px-1 rounded-lg border border-slate-200 text-center"
                        />
                      </div>
                    </td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {totalReq.toLocaleString('id-ID')} {item.unit}
                    </td>
                    <td className="p-1.5 border-r border-slate-200 text-right">
                      <input
                        type="number"
                        min={0}
                        value={readyVal}
                        onChange={(e) => {
                          const nextReady = Number(e.target.value) || 0;
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id
                                ? { ...x, readyQty: nextReady, isReadyChecked: nextReady >= totalReq && totalReq > 0 }
                                : x
                            ),
                          }));
                        }}
                        className="w-20 h-8 px-2 rounded-lg border border-slate-300 text-right font-mono font-bold"
                      />
                    </td>
                    <td
                      className={`p-2 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap ${
                        shortage > 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {shortage > 0 ? `-${shortage.toLocaleString('id-ID')} ${item.unit}` : '0 ✓'}
                    </td>
                    <td className="p-2 border-r border-slate-200 text-center whitespace-nowrap">
                      {isChecked || shortage === 0 ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                          Lengkap ✓
                        </span>
                      ) : readyVal > 0 ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                          Kurang Sebagian
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                          Belum Ready
                        </span>
                      )}
                    </td>
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => setDeleteBomConfirm({ id: item.id, name: item.materialName })}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        title="Hapus Item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {deleteBomConfirm && (
        <div
          className="fixed inset-0 z-[999] bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setDeleteBomConfirm(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hapus Item Material / Aksesoris?</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Apakah Anda yakin ingin menghapus &quot;{deleteBomConfirm.name}&quot; dari daftar kesiapan PO ini?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteBomConfirm(null)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  updateDraft((p) => ({
                    ...p,
                    bomItems: p.bomItems.filter((x) => x.id !== deleteBomConfirm.id),
                  }));
                  setDeleteBomConfirm(null);
                }}
                className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Ya, Yakin Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
