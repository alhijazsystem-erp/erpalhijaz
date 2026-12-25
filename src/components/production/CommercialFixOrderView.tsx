'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Save,
  RefreshCw,
  CheckCircle2,
  Lock,
  RotateCcw,
  Upload,
  Crosshair,
  Camera,
  AlertTriangle,
  Truck,
  Printer,
} from 'lucide-react';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';
import {
  ColorSizeMatrixRow,
  CommercialFixOrderRecord,
  createInitialCommercialFixOrder,
  FIX_ORDER_PROCESS_OPTIONS,
  OfferStatus,
  PoIncoterm,
  PoPaymentTerms,
  PoPriority,
  StyleGender,
} from '@/lib/commercialFixOrderTypes';
import { formatRupiah } from '@/lib/utils';

interface CommercialFixOrderViewProps {
  selectedOrder: GarmentSopOrder;
  record?: CommercialFixOrderRecord;
  isSaving?: boolean;
  onSaveRecord: (nextRecord: CommercialFixOrderRecord, notice?: string) => void;
}

async function compressImageFileToDataUrl(file: File, maxDim = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal memuat file'));
    reader.readAsDataURL(file);
  });
}

export const CommercialFixOrderView: React.FC<CommercialFixOrderViewProps> = ({
  selectedOrder,
  record,
  isSaving = false,
  onSaveRecord,
}) => {
  const [draft, setDraft] = useState<CommercialFixOrderRecord>(() =>
    record ? record : createInitialCommercialFixOrder(selectedOrder)
  );
  const [dirty, setDirty] = useState(false);
  const [pinMode, setPinMode] = useState(true);
  const sketchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft(record ? record : createInitialCommercialFixOrder(selectedOrder));
    setDirty(false);
  }, [selectedOrder.id, record]);

  const updateDraft = (updater: (prev: CommercialFixOrderRecord) => CommercialFixOrderRecord) => {
    setDraft((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
    setDirty(true);
  };

  const handleSave = (notice?: string, overrideRecord?: CommercialFixOrderRecord) => {
    const payload = overrideRecord || draft;
    onSaveRecord(payload, notice || `Penawaran & Fix Order (${payload.codePo}) tersimpan`);
    setDirty(false);
  };

  const handleReviseOffer = () => {
    const nextRev = (draft.offerRevisionNo || 1) + 1;
    const nextRecord: CommercialFixOrderRecord = {
      ...draft,
      offerStatus: 'REVISI_NEGOSIASI',
      offerRevisionNo: nextRev,
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextRecord);
    handleSave(`Revisi Penawaran #${nextRev} dibuat & tersimpan`, nextRecord);
  };

  const handleLockFixOffer = () => {
    const nextRecord: CommercialFixOrderRecord = {
      ...draft,
      offerStatus: 'PENAWARAN_FIX',
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextRecord);
    handleSave(`Penawaran Fix (${nextRecord.codePo} Rev #${nextRecord.offerRevisionNo}) dikunci & tersimpan!`, nextRecord);
  };

  const targetQtyTotal = useMemo(() => {
    const t = draft.targetQty;
    return (
      (Number(t.S) || 0) +
      (Number(t.M) || 0) +
      (Number(t.L) || 0) +
      (Number(t.XL) || 0) +
      (Number(t.XXL) || 0) +
      (Number(t.allSize) || 0)
    );
  }, [draft.targetQty]);

  const matrixRows: ColorSizeMatrixRow[] = useMemo(() => draft.colorSizeMatrix || [], [draft.colorSizeMatrix]);

  const matrixTotals = useMemo(() => {
    return matrixRows.reduce(
      (acc, r) => {
        acc.S += Number(r.S) || 0;
        acc.M += Number(r.M) || 0;
        acc.L += Number(r.L) || 0;
        acc.XL += Number(r.XL) || 0;
        acc.XXL += Number(r.XXL) || 0;
        return acc;
      },
      { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }
    );
  }, [matrixRows]);

  const matrixGrandTotal =
    matrixTotals.S + matrixTotals.M + matrixTotals.L + matrixTotals.XL + matrixTotals.XXL;

  const subtotalValue = targetQtyTotal * (draft.priceCmtOrSample || 0);
  const taxValue = Math.round(subtotalValue * ((Number(draft.taxPercent) || 0) / 100));
  const totalPoValue = subtotalValue + taxValue + (Number(draft.additionalCost) || 0);

  const handleSketchClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pinMode || !draft.sketchImageUrl || !sketchContainerRef.current) return;
    const rect = sketchContainerRef.current.getBoundingClientRect();
    const xPercent = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    const nextNumber = draft.sketchPins.length > 0 ? Math.max(...draft.sketchPins.map((p) => p.number)) + 1 : 1;
    updateDraft((prev) => ({
      ...prev,
      sketchPins: [
        ...prev.sketchPins,
        {
          id: `pin-${Date.now()}`,
          number: nextNumber,
          xPercent: Math.round(xPercent * 10) / 10,
          yPercent: Math.round(yPercent * 10) / 10,
          label: `Titik #${nextNumber}`,
          specValue: '',
        },
      ],
    }));
  };

  const toggleProcess = (proc: string) => {
    updateDraft((prev) => {
      const exists = prev.selectedProcesses.includes(proc);
      return {
        ...prev,
        selectedProcesses: exists
          ? prev.selectedProcesses.filter((p) => p !== proc)
          : [...prev.selectedProcesses, proc],
      };
    });
  };

  const statusBadgeMap: Record<OfferStatus, { label: string; cls: string }> = {
    DRAFT_PENAWARAN: { label: 'Draft Penawaran', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
    REVISI_NEGOSIASI: { label: `Revisi Negosiasi (Rev #${draft.offerRevisionNo})`, cls: 'bg-amber-50 text-amber-800 border-amber-300' },
    PENAWARAN_FIX: { label: `✓ Penawaran FIX (Rev #${draft.offerRevisionNo})`, cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  };

  return (
    <div id="printable-mass-prod" className="space-y-5 text-xs">
      {/* TOP COMMERCIAL BAR: STATUS PENAWARAN, REVISI & PENAWARAN FIX */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#2A1810] text-white text-[11px] font-bold">
                COMMERCIAL &amp; MERCHANDISING
              </span>
              <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusBadgeMap[draft.offerStatus].cls}`}>
                {statusBadgeMap[draft.offerStatus].label}
              </span>
              {dirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                  Perubahan Belum Disimpan
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
              Form Penawaran, Perjanjian Kerja &amp; Fix Order — {selectedOrder.productName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleReviseOffer}
              className="h-9 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Revisi Penawaran</span>
            </button>
            <button
              type="button"
              onClick={handleLockFixOffer}
              className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kunci Penawaran Fix</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave()}
              className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{dirty ? 'Simpan Fix Order' : 'Tersimpan'}</span>
            </button>
          </div>
        </div>

        {/* IDENTITAS BUYER, DETAIL ORDER & TARGET PRODUKSI */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Identitas & Detail Order */}
          <div className="lg:col-span-8 space-y-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 uppercase tracking-wide">1. Identitas Buyer &amp; Detail Fix Order</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Code PO / Order</label>
                <input
                  type="text"
                  value={draft.codePo}
                  onChange={(e) => updateDraft((p) => ({ ...p, codePo: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Code Buyer</label>
                <input
                  type="text"
                  value={draft.buyerCode}
                  onChange={(e) => updateDraft((p) => ({ ...p, buyerCode: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">No. HP Buyer</label>
                <input
                  type="text"
                  value={draft.buyerPhone}
                  onChange={(e) => updateDraft((p) => ({ ...p, buyerPhone: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Nama Sales</label>
                <input
                  type="text"
                  placeholder="PIC Sales..."
                  value={draft.salesName}
                  onChange={(e) => updateDraft((p) => ({ ...p, salesName: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Brand</label>
                <input
                  type="text"
                  value={draft.brandName}
                  onChange={(e) => updateDraft((p) => ({ ...p, brandName: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Type Order</label>
                <select
                  value={draft.typeOrder}
                  onChange={(e) => updateDraft((p) => ({ ...p, typeOrder: e.target.value as 'Repeat' | 'New' | 'Sample' }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="New">New</option>
                  <option value="Repeat">Repeat</option>
                  <option value="Sample">Sample</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={draft.category}
                  onChange={(e) => updateDraft((p) => ({ ...p, category: e.target.value as CommercialFixOrderRecord['category'] }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {['Gamis', 'Jaket', 'Kemeja', 'One set', 'Celana', 'Lainnya'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Dateline Kirim</label>
                <input
                  type="date"
                  value={draft.datelineMassalOrSample}
                  onChange={(e) => updateDraft((p) => ({ ...p, datelineMassalOrSample: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Customer PO No.</label>
                <input
                  type="text"
                  placeholder="PO dari Buyer..."
                  value={draft.customerPoNumber || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, customerPoNumber: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tanggal PO</label>
                <input
                  type="date"
                  value={draft.poDate || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, poDate: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Incoterm</label>
                <select
                  value={draft.incoterm || 'CMT'}
                  onChange={(e) => updateDraft((p) => ({ ...p, incoterm: e.target.value as PoIncoterm }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="CMT">CMT</option>
                  <option value="FOB">FOB</option>
                  <option value="CIF">CIF</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Payment Terms</label>
                <select
                  value={draft.paymentTerms || 'DP_50'}
                  onChange={(e) => updateDraft((p) => ({ ...p, paymentTerms: e.target.value as PoPaymentTerms }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="DP_50">DP 50% + Pelunasan</option>
                  <option value="COD">COD</option>
                  <option value="NET_30">Net 30</option>
                  <option value="NET_60">Net 60</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Priority</label>
                <select
                  value={draft.priority || 'NORMAL'}
                  onChange={(e) => updateDraft((p) => ({ ...p, priority: e.target.value as PoPriority }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Gender</label>
                <select
                  value={draft.gender || 'Women'}
                  onChange={(e) => updateDraft((p) => ({ ...p, gender: e.target.value as StyleGender }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Kids">Kids</option>
                  <option value="Unisex">Unisex</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Season</label>
                <input
                  type="text"
                  placeholder="Lebaran / All Season"
                  value={draft.season || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, season: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Year</label>
                <input
                  type="text"
                  value={draft.year || String(new Date().getFullYear())}
                  onChange={(e) => updateDraft((p) => ({ ...p, year: e.target.value }))}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Unit Price (Rp / Pcs)</label>
                <input
                  type="number"
                  value={draft.priceCmtOrSample}
                  onChange={(e) => updateDraft((p) => ({ ...p, priceCmtOrSample: Number(e.target.value) || 0 }))}
                  className="w-full h-9 px-3 rounded-xl border border-emerald-300 bg-emerald-50/40 font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tax / PPN (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.taxPercent ?? 0}
                  onChange={(e) => updateDraft((p) => ({ ...p, taxPercent: Number(e.target.value) || 0 }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Biaya Tambahan (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.additionalCost ?? 0}
                  onChange={(e) => updateDraft((p) => ({ ...p, additionalCost: Number(e.target.value) || 0 }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Catatan Revisi Penawaran</label>
                <input
                  type="text"
                  placeholder="Misal: Rev #2..."
                  value={draft.offerRevisionNote}
                  onChange={(e) => updateDraft((p) => ({ ...p, offerRevisionNote: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Target Produksi per Size */}
          <div className="lg:col-span-4 space-y-3 bg-orange-50/50 p-4 rounded-2xl border border-orange-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">2. Target Produksi (Est Qty)</h3>
              <span className="px-2 py-0.5 rounded-lg bg-[#2A1810] text-white font-mono font-bold">
                Total: {targetQtyTotal.toLocaleString('id-ID')} Pcs
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['S', 'M', 'L', 'XL', 'XXL', 'allSize'] as const).map((sz) => (
                <div key={sz}>
                  <label className="block font-bold text-slate-700 mb-1">{sz === 'allSize' ? 'All Size' : `Size ${sz}`}</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.targetQty[sz]}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        targetQty: { ...p.targetQty, [sz]: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold text-right"
                  />
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-orange-200 space-y-1 text-slate-700">
              <div className="flex items-center justify-between text-xs">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold">{formatRupiah(subtotalValue)}</span>
              </div>
              {(taxValue > 0 || (draft.additionalCost || 0) > 0) && (
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Tax ({draft.taxPercent || 0}%) + Tambahan:</span>
                  <span className="font-mono">{formatRupiah(taxValue + (Number(draft.additionalCost) || 0))}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-semibold">Total PO Value:</span>
                <b className="text-sm text-orange-800">{formatRupiah(totalPoValue)}</b>
              </div>
            </div>
          </div>
        </div>

        {/* MATRIX ORDER QUANTITY (WARNA × SIZE) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                2B. Matrix Order Quantity (Warna &times; Size)
              </h3>
              <p className="text-[11px] text-slate-500">
                Breakdown warna &times; ukuran sesuai standar PO Garment (Black, White, Navy, dll &times; S–XXL).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    targetQty: {
                      ...p.targetQty,
                      S: matrixTotals.S,
                      M: matrixTotals.M,
                      L: matrixTotals.L,
                      XL: matrixTotals.XL,
                      XXL: matrixTotals.XXL,
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg border border-orange-300 bg-orange-50 text-orange-800 font-semibold text-xs hover:bg-orange-100 cursor-pointer"
              >
                Sinkronkan Matrix ({matrixGrandTotal.toLocaleString('id-ID')} Pcs) ke Target Qty
              </button>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    colorSizeMatrix: [
                      ...(p.colorSizeMatrix || []),
                      { id: `mtx-${Date.now()}`, colorName: 'Warna Baru', S: 0, M: 0, L: 0, XL: 0, XXL: 0 },
                    ],
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Warna
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="text-left p-2 font-bold">Warna / Colorway</th>
                  {(['S', 'M', 'L', 'XL', 'XXL'] as const).map((sz) => (
                    <th key={sz} className="text-right p-2 font-bold w-20">{sz}</th>
                  ))}
                  <th className="text-right p-2 font-bold w-24">Total</th>
                  <th className="w-10 p-2 print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matrixRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-4 text-center text-slate-400">
                      Belum ada baris warna. Klik &ldquo;Tambah Warna&rdquo; untuk mengisi matrix.
                    </td>
                  </tr>
                ) : (
                  matrixRows.map((row) => {
                    const rowSum =
                      (Number(row.S) || 0) +
                      (Number(row.M) || 0) +
                      (Number(row.L) || 0) +
                      (Number(row.XL) || 0) +
                      (Number(row.XXL) || 0);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={row.colorName}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                colorSizeMatrix: (p.colorSizeMatrix || []).map((r) =>
                                  r.id === row.id ? { ...r, colorName: e.target.value } : r
                                ),
                              }))
                            }
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 font-semibold"
                          />
                        </td>
                        {(['S', 'M', 'L', 'XL', 'XXL'] as const).map((sz) => (
                          <td key={sz} className="p-1.5">
                            <input
                              type="number"
                              min={0}
                              value={row[sz]}
                              onChange={(e) =>
                                updateDraft((p) => ({
                                  ...p,
                                  colorSizeMatrix: (p.colorSizeMatrix || []).map((r) =>
                                    r.id === row.id ? { ...r, [sz]: Number(e.target.value) || 0 } : r
                                  ),
                                }))
                              }
                              className="w-full h-8 px-2 rounded-lg border border-slate-200 text-right font-mono"
                            />
                          </td>
                        ))}
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {rowSum.toLocaleString('id-ID')}
                        </td>
                        <td className="p-1.5 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                colorSizeMatrix: (p.colorSizeMatrix || []).filter((r) => r.id !== row.id),
                              }))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            title="Hapus warna"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="bg-orange-50/70 border-t border-orange-200 font-bold text-slate-900">
                  <td className="p-2">Grand Total Matrix</td>
                  <td className="p-2 text-right font-mono">{matrixTotals.S.toLocaleString('id-ID')}</td>
                  <td className="p-2 text-right font-mono">{matrixTotals.M.toLocaleString('id-ID')}</td>
                  <td className="p-2 text-right font-mono">{matrixTotals.L.toLocaleString('id-ID')}</td>
                  <td className="p-2 text-right font-mono">{matrixTotals.XL.toLocaleString('id-ID')}</td>
                  <td className="p-2 text-right font-mono">{matrixTotals.XXL.toLocaleString('id-ID')}</td>
                  <td className="p-2 text-right font-mono text-orange-800">{matrixGrandTotal.toLocaleString('id-ID')} Pcs</td>
                  <td className="print:hidden"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* POIN HANDLING KONDISIONAL (+) & FOTO DETAIL PRODUK */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-2.5 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                3. Poin Handling Aksesoris / Bahan Baku (Kondisional +)
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    conditionalHandlingPoints: [
                      ...p.conditionalHandlingPoints,
                      { id: `hp-${Date.now()}`, label: '', handler: 'Kondisional', note: '' },
                    ],
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Poin
              </button>
            </div>
            <div className="space-y-2">
              {draft.conditionalHandlingPoints.map((hp) => (
                <div key={hp.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Item / Kebutuhan..."
                    value={hp.label}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        conditionalHandlingPoints: p.conditionalHandlingPoints.map((x) =>
                          x.id === hp.id ? { ...x, label: e.target.value } : x
                        ),
                      }))
                    }
                    className="col-span-5 h-8 px-2.5 rounded-lg border border-slate-200"
                  />
                  <select
                    value={hp.handler}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        conditionalHandlingPoints: p.conditionalHandlingPoints.map((x) =>
                          x.id === hp.id ? { ...x, handler: e.target.value as 'Buyer' | 'Garment' | 'Kondisional' } : x
                        ),
                      }))
                    }
                    className="col-span-3 h-8 px-2 rounded-lg border border-slate-200 font-semibold"
                  >
                    <option value="Buyer">Dihandle Buyer</option>
                    <option value="Garment">Dihandle Garment</option>
                    <option value="Kondisional">Kondisional</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Keterangan..."
                    value={hp.note}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        conditionalHandlingPoints: p.conditionalHandlingPoints.map((x) =>
                          x.id === hp.id ? { ...x, note: e.target.value } : x
                        ),
                      }))
                    }
                    className="col-span-3 h-8 px-2.5 rounded-lg border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        conditionalHandlingPoints: p.conditionalHandlingPoints.filter((x) => x.id !== hp.id),
                      }))
                    }
                    className="col-span-1 text-rose-500 flex justify-center cursor-pointer print:hidden"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2.5 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">4. Foto Detail Produk</h3>
              <label className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (!files.length) return;
                    const urls = await Promise.all(files.slice(0, 4).map((f) => compressImageFileToDataUrl(f)));
                    updateDraft((p) => ({ ...p, productDetailPhotos: [...p.productDetailPhotos, ...urls] }));
                  }}
                />
              </label>
            </div>
            {draft.productDetailPhotos.length === 0 ? (
              <div className="h-24 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-400">
                Belum ada foto detail produk
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {draft.productDetailPhotos.map((src, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 h-24 bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Detail ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          productDetailPhotos: p.productDetailPhotos.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer print:hidden"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SPESIFIKASI + EDITOR SKETSA ANNOTASI NOMOR (PENGGANTI PANAH LANGSUNG DI APLIKASI) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              5. Spesifikasi &amp; Editor Sketsa Penanda Nomor (Pengganti Arah Panah)
            </h3>
            <p className="text-[11px] text-slate-500">
              Upload gambar sketsa/pola lalu klik langsung pada gambar untuk menaruh nomor (1, 2, 3...) beserta keterangannya tanpa aplikasi ke-2.
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            {draft.sketchImageUrl && (
              <button
                type="button"
                onClick={() => setPinMode((v) => !v)}
                className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer border ${
                  pinMode ? 'bg-[#2A1810] text-white border-[#2A1810]' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5 text-orange-300" />
                <span>{pinMode ? 'Mode Klik Tambah Nomor: AKTIF' : 'Mode Klik: Nonaktif'}</span>
              </button>
            )}
            <label className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Gambar Sketsa</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = await compressImageFileToDataUrl(file, 1100, 0.8);
                  updateDraft((p) => ({ ...p, sketchImageUrl: url }));
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6">
            {!draft.sketchImageUrl ? (
              <div className="h-64 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-500 p-4 text-center">
                <Camera className="h-8 w-8 text-slate-400 mb-2" />
                <span className="font-semibold">Upload sketsa baju / panduan spesifikasi di kanan atas</span>
                <span className="text-[11px] text-slate-400 mt-1">Setelah diupload, cukup klik area sketsa untuk memberi pin nomor 1, 2, 3...</span>
              </div>
            ) : (
              <div
                ref={sketchContainerRef}
                onClick={handleSketchClick}
                className={`relative rounded-2xl border border-slate-300 overflow-hidden bg-slate-50 select-none ${
                  pinMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={draft.sketchImageUrl} alt="Sketsa Spesifikasi" className="w-full max-h-[420px] object-contain mx-auto" />
                {draft.sketchPins.map((pin) => (
                  <div
                    key={pin.id}
                    style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                    title={`${pin.number}. ${pin.label}: ${pin.specValue}`}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-orange-600 text-white font-black text-[11px] flex items-center justify-center shadow-md ring-2 ring-white"
                  >
                    {pin.number}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Panduan Spesifikasi Buyer</label>
              <textarea
                rows={2}
                placeholder="Arahan spesifikasi umum dari buyer..."
                value={draft.specGuideText}
                onChange={(e) => updateDraft((p) => ({ ...p, specGuideText: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="bg-[#2A1810] text-white px-3 py-2 font-bold flex items-center justify-between">
                <span>Daftar Keterangan Nomor Sketsa ({draft.sketchPins.length} Titik)</span>
                {draft.sketchPins.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateDraft((p) => ({ ...p, sketchPins: [] }))}
                    className="text-[11px] text-orange-300 hover:text-white cursor-pointer print:hidden"
                  >
                    Reset Semua Pin
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {draft.sketchPins.length === 0 ? (
                  <div className="p-4 text-center text-slate-400">
                    Belum ada pin nomor. Klik di atas gambar sketsa untuk menambahkan nomor.
                  </div>
                ) : (
                  draft.sketchPins.map((pin) => (
                    <div key={pin.id} className="p-2 grid grid-cols-12 gap-2 items-center">
                      <span className="col-span-1 w-6 h-6 rounded-full bg-orange-600 text-white font-bold flex items-center justify-center">
                        {pin.number}
                      </span>
                      <input
                        type="text"
                        placeholder="Bagian (misal: Lebar Dada)"
                        value={pin.label}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            sketchPins: p.sketchPins.map((x) => (x.id === pin.id ? { ...x, label: e.target.value } : x)),
                          }))
                        }
                        className="col-span-5 h-8 px-2 rounded-lg border border-slate-200 font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="Spek / Catatan (misal: 54 cm)"
                        value={pin.specValue}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            sketchPins: p.sketchPins.map((x) => (x.id === pin.id ? { ...x, specValue: e.target.value } : x)),
                          }))
                        }
                        className="col-span-5 h-8 px-2 rounded-lg border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            sketchPins: p.sketchPins.filter((x) => x.id !== pin.id),
                          }))
                        }
                        className="col-span-1 text-rose-500 flex justify-center cursor-pointer print:hidden"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DETAIL AKSESORIS PER PCS + LAMPIRAN KRITIKAL PROSES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Detail Aksesoris */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              6. Detail Aksesoris (Pemakaian / Pcs &amp; Foto)
            </h3>
            <button
              type="button"
              onClick={() =>
                updateDraft((p) => ({
                  ...p,
                  accessories: [
                    ...p.accessories,
                    { id: `acc-${Date.now()}`, name: '', qtyPerPcs: '1 Pcs', handler: 'Buyer', note: '', photoUrl: '' },
                  ],
                }))
              }
              className="px-2.5 py-1 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Aksesoris
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#2A1810] text-white">
                  <th className="border border-slate-400 px-2 py-1.5 text-left">Nama Aksesoris</th>
                  <th className="border border-slate-400 px-2 py-1.5 w-24">Qty / Pcs</th>
                  <th className="border border-slate-400 px-2 py-1.5 w-28">Tanggungan</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left">Keterangan</th>
                  <th className="border border-slate-400 px-2 py-1.5 w-24 text-center">Foto</th>
                  <th className="border border-slate-400 w-8 print:hidden"></th>
                </tr>
              </thead>
              <tbody>
                {draft.accessories.map((acc) => (
                  <tr key={acc.id}>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="text"
                        value={acc.name}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            accessories: p.accessories.map((x) => (x.id === acc.id ? { ...x, name: e.target.value } : x)),
                          }))
                        }
                        className="w-full px-1.5 py-1 font-semibold"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="text"
                        value={acc.qtyPerPcs}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            accessories: p.accessories.map((x) => (x.id === acc.id ? { ...x, qtyPerPcs: e.target.value } : x)),
                          }))
                        }
                        className="w-full px-1.5 py-1 text-center font-mono"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <select
                        value={acc.handler}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            accessories: p.accessories.map((x) =>
                              x.id === acc.id ? { ...x, handler: e.target.value as 'Garment' | 'Buyer' } : x
                            ),
                          }))
                        }
                        className="w-full px-1 py-1 font-semibold"
                      >
                        <option value="Buyer">Buyer</option>
                        <option value="Garment">Garment</option>
                      </select>
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="text"
                        placeholder="Misal: Pakai karet yg ekonomis"
                        value={acc.note}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            accessories: p.accessories.map((x) => (x.id === acc.id ? { ...x, note: e.target.value } : x)),
                          }))
                        }
                        className="w-full px-1.5 py-1"
                      />
                    </td>
                    <td className="border border-slate-300 p-1 text-center">
                      {acc.photoUrl ? (
                        <div className="flex items-center justify-center gap-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={acc.photoUrl} alt={acc.name} className="w-9 h-9 rounded object-cover border" />
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                accessories: p.accessories.map((x) => (x.id === acc.id ? { ...x, photoUrl: '' } : x)),
                              }))
                            }
                            className="text-rose-500 print:hidden cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer print:hidden">
                          <Camera className="h-3 w-3" />
                          <span>Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await compressImageFileToDataUrl(file, 600, 0.7);
                              updateDraft((p) => ({
                                ...p,
                                accessories: p.accessories.map((x) => (x.id === acc.id ? { ...x, photoUrl: url } : x)),
                              }));
                            }}
                          />
                        </label>
                      )}
                    </td>
                    <td className="border border-slate-300 text-center print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            accessories: p.accessories.filter((x) => x.id !== acc.id),
                          }))
                        }
                        className="text-rose-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lampiran Kritikal Proses */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              7. Lampiran Kritikal Proses (+)
            </h3>
            <button
              type="button"
              onClick={() =>
                updateDraft((p) => ({
                  ...p,
                  criticalAttachments: [
                    ...p.criticalAttachments,
                    { id: `crit-${Date.now()}`, title: 'Kritikal Tambahan', photoUrl: '', note: '' },
                  ],
                }))
              }
              className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Kritikal
            </button>
          </div>
          <div className="space-y-2.5">
            {draft.criticalAttachments.map((crit) => (
              <div key={crit.id} className="p-3 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={crit.title}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        criticalAttachments: p.criticalAttachments.map((x) =>
                          x.id === crit.id ? { ...x, title: e.target.value } : x
                        ),
                      }))
                    }
                    className="flex-1 h-8 px-2.5 rounded-lg border border-rose-200 bg-white font-bold text-rose-950"
                  />
                  <label className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 font-semibold flex items-center gap-1 cursor-pointer print:hidden">
                    <Camera className="h-3.5 w-3.5 text-rose-600" />
                    <span>Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await compressImageFileToDataUrl(file, 700, 0.72);
                        updateDraft((p) => ({
                          ...p,
                          criticalAttachments: p.criticalAttachments.map((x) =>
                            x.id === crit.id ? { ...x, photoUrl: url } : x
                          ),
                        }));
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        criticalAttachments: p.criticalAttachments.filter((x) => x.id !== crit.id),
                      }))
                    }
                    className="text-rose-500 p-1 cursor-pointer print:hidden"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {crit.photoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={crit.photoUrl} alt={crit.title} className="w-full max-h-36 object-contain rounded-xl border border-rose-200 bg-white" />
                )}
                <input
                  type="text"
                  placeholder="Catatan kritikal proses..."
                  value={crit.note}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      criticalAttachments: p.criticalAttachments.map((x) =>
                        x.id === crit.id ? { ...x, note: e.target.value } : x
                      ),
                    }))
                  }
                  className="w-full h-8 px-2.5 rounded-lg border border-rose-200 bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CHECKLIST PROSES, KESEPAKATAN REJECT & ATURAN DELIVERY PARSIAL */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2.5">
            8. Cakupan Proses Produksi
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {FIX_ORDER_PROCESS_OPTIONS.map((proc) => {
              const checked = draft.selectedProcesses.includes(proc);
              return (
                <label
                  key={proc}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer ${
                    checked ? 'bg-orange-50 border-orange-300 text-slate-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleProcess(proc)}
                    className="h-4 w-4 accent-[#C7603E] cursor-pointer"
                  />
                  <span>{proc}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-2.5">
            <input
              type="text"
              placeholder="Pilihan proses lain (jika ada)..."
              value={draft.customProcessNote}
              onChange={(e) => updateDraft((p) => ({ ...p, customProcessNote: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          {/* Kesepakatan Reject */}
          <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>9. Kesepakatan Produk Reject</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Reject Jadi</label>
                <input
                  type="text"
                  value={draft.rejectJadiRule}
                  onChange={(e) => updateDraft((p) => ({ ...p, rejectJadiRule: e.target.value }))}
                  className="w-full h-8 px-2.5 rounded-lg border border-amber-200 bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Reject Tidak Jadi</label>
                <input
                  type="text"
                  value={draft.rejectTidakJadiRule}
                  onChange={(e) => updateDraft((p) => ({ ...p, rejectTidakJadiRule: e.target.value }))}
                  className="w-full h-8 px-2.5 rounded-lg border border-amber-200 bg-white font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Aturan Delivery */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              <Truck className="h-4 w-4 text-orange-600" />
              <span>10. Kesepakatan Delivery &amp; Pengiriman Parsial</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Bahan Baku</label>
                <select
                  value={draft.deliveryRawHandler}
                  onChange={(e) => updateDraft((p) => ({ ...p, deliveryRawHandler: e.target.value as 'Buyer' | 'Garment' }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-semibold"
                >
                  <option value="Buyer">Dihandle Buyer</option>
                  <option value="Garment">Dihandle Garment</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Barang Jadi</label>
                <select
                  value={draft.deliveryFinishedHandler}
                  onChange={(e) => updateDraft((p) => ({ ...p, deliveryFinishedHandler: e.target.value as 'Buyer' | 'Garment' }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-semibold"
                >
                  <option value="Garment">Dihandle Garment</option>
                  <option value="Buyer">Dihandle Buyer</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Maks. Parsial Garment</label>
                <input
                  type="number"
                  min={0}
                  value={draft.deliveryPartialMaxGarment}
                  onChange={(e) => updateDraft((p) => ({ ...p, deliveryPartialMaxGarment: Number(e.target.value) || 0 }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono font-bold text-center"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-600">
              *Jika pengiriman parsial, maksimal Garment hanya melakukan <b>{draft.deliveryPartialMaxGarment} kali</b>; selebihnya menjadi tanggungan Buyer.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Ex-Factory Date</label>
                <input
                  type="date"
                  value={draft.exFactoryDate || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, exFactoryDate: e.target.value }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Shipment Date</label>
                <input
                  type="date"
                  value={draft.shipmentDate || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, shipmentDate: e.target.value }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Delivery Date (Tiba)</label>
                <input
                  type="date"
                  value={draft.deliveryDate || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, deliveryDate: e.target.value }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Ship To (Alamat Tujuan)</label>
                <input
                  type="text"
                  placeholder="Gudang / Alamat tujuan pengiriman..."
                  value={draft.shipToAddress || ''}
                  onChange={(e) => updateDraft((p) => ({ ...p, shipToAddress: e.target.value }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Link Google Maps / Lampiran PO Buyer</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="https://maps.google.com/..."
                    value={draft.shipToMapLink || ''}
                    onChange={(e) => updateDraft((p) => ({ ...p, shipToMapLink: e.target.value }))}
                    className="flex-1 h-8 px-2 rounded-lg border border-slate-200 bg-white"
                  />
                  <label className="h-8 px-2.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="h-3 w-3" />
                    <span>{draft.buyerPoAttachmentName ? 'Ganti PO' : 'Upload PO'}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.type.startsWith('image/')) {
                          const dataUrl = await compressImageFileToDataUrl(file);
                          updateDraft((p) => ({
                            ...p,
                            buyerPoAttachmentUrl: dataUrl,
                            buyerPoAttachmentName: file.name,
                          }));
                        } else {
                          const reader = new FileReader();
                          reader.onload = () => {
                            updateDraft((p) => ({
                              ...p,
                              buyerPoAttachmentUrl: String(reader.result || ''),
                              buyerPoAttachmentName: file.name,
                            }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                {draft.buyerPoAttachmentName && (
                  <p className="text-[10px] text-emerald-700 font-semibold mt-0.5 truncate">
                    Terlampir: {draft.buyerPoAttachmentName}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">11. Kolom Catatan Produksi</label>
          <input
            type="text"
            placeholder="Misal: Size M didulukan produksi..."
            value={draft.generalNote}
            onChange={(e) => updateDraft((p) => ({ ...p, generalNote: e.target.value }))}
            className="w-full h-9 px-3 rounded-xl border border-slate-200"
          />
        </div>
      </div>
    </div>
  );
};
