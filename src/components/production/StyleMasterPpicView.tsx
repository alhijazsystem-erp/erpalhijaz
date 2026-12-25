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
  defaultSmvMinutes?: number;
  orderQtyOverride?: number;
  isSaving?: boolean;
  onSaveStyleMaster: (nextRecord: StyleMasterRecord, notice?: string) => void;
}

export const StyleMasterPpicView: React.FC<StyleMasterPpicViewProps> = ({
  selectedOrder,
  record,
  defaultSmvMinutes = 13,
  orderQtyOverride,
  isSaving = false,
  onSaveStyleMaster,
}) => {
  const [draft, setDraft] = useState<StyleMasterRecord>(() =>
    record ? record : createInitialStyleMaster(selectedOrder, defaultSmvMinutes)
  );
  const [dirty, setDirty] = useState(false);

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
      colorway: 'All Color',
      sizeScope: 'All Size',
      consumptionPerPcs: 1,
      unit: 'Pcs',
      unitCost: 0,
      supplierHint: '',
    };
    updateDraft((p) => ({ ...p, bomItems: [...p.bomItems, newItem] }));
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-[#2A1810] text-white text-[11px] font-bold">
              MERCHANDISING &amp; PPIC GATEKEEPER
            </span>
            {dirty && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                Belum Disimpan
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
            Style Master (Single Source of Truth), BOM per Size/Warna &amp; PPIC Capacity Check
          </h2>
          <p className="text-slate-500">
            SPK Aktif: <b className="text-slate-800">{selectedOrder.code}</b> &bull; {selectedOrder.productName} &bull;{' '}
            Qty: <b className="text-orange-700">{effectiveOrderQty.toLocaleString('id-ID')} Pcs</b>
          </p>
        </div>

        <button
          type="button"
          disabled={isSaving}
          onClick={() => {
            onSaveStyleMaster(draft, `Style Master & PPIC (${draft.styleNumber}) tersimpan!`);
            setDirty(false);
          }}
          className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 self-start lg:self-auto"
        >
          {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>{dirty ? 'Simpan Style & PPIC' : 'Tersimpan'}</span>
        </button>
      </div>

      {/* SECTION 1: STYLE MASTER + PPIC CAPACITY CHECK */}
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

      {/* SECTION 2: BOM PER SIZE & PER WARNA */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-orange-600" />
            <div>
              <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                3. Bill of Materials (BOM) per Size &amp; per Warna
              </h3>
              <p className="text-[11px] text-slate-500">
                Kebutuhan material otomatis dikalikan Qty Order ({effectiveOrderQty.toLocaleString('id-ID')} Pcs) untuk dasar MRP &amp; Purchasing.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 font-bold">
              Est. Biaya BOM / Pcs: {formatRupiah(totalBomCostPerPcs)}
            </span>
            <button
              type="button"
              onClick={handleAddBomRow}
              className="h-9 px-3 rounded-xl bg-[#2A1810] text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Item BOM
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <th className="p-2 text-left">Material / Aksesoris</th>
                <th className="p-2 text-left">Kategori</th>
                <th className="p-2 text-left">Warna</th>
                <th className="p-2 text-left">Size</th>
                <th className="p-2 text-right">Kons / Pcs</th>
                <th className="p-2 text-center">Satuan</th>
                <th className="p-2 text-right">Total Kebutuhan</th>
                <th className="p-2 text-right">Harga Satuan (Rp)</th>
                <th className="p-2 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {draft.bomItems.map((item) => {
                const totalReq = (Number(item.consumptionPerPcs) || 0) * effectiveOrderQty;
                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-1.5">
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
                        className="w-44 h-8 px-2 rounded-lg border border-slate-200 font-semibold"
                      />
                    </td>
                    <td className="p-1.5">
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
                        <option value="Kain Kombinasi/Furing">Kain Kombinasi/Furing</option>
                        <option value="Aksesoris">Aksesoris</option>
                        <option value="Packing">Packing</option>
                      </select>
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={item.colorway}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id ? { ...x, colorway: e.target.value } : x
                            ),
                          }))
                        }
                        className="w-28 h-8 px-2 rounded-lg border border-slate-200"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={item.sizeScope}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id ? { ...x, sizeScope: e.target.value } : x
                            ),
                          }))
                        }
                        className="w-28 h-8 px-2 rounded-lg border border-slate-200"
                      />
                    </td>
                    <td className="p-1.5">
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
                        className="w-20 h-8 px-2 rounded-lg border border-slate-200 text-right font-mono"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) => (x.id === item.id ? { ...x, unit: e.target.value } : x)),
                          }))
                        }
                        className="w-16 h-8 px-2 rounded-lg border border-slate-200 text-center"
                      />
                    </td>
                    <td className="p-2 text-right font-mono font-bold text-orange-800">
                      {totalReq.toLocaleString('id-ID', { maximumFractionDigits: 2 })} {item.unit}
                    </td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        min={0}
                        value={item.unitCost}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.map((x) =>
                              x.id === item.id ? { ...x, unitCost: Number(e.target.value) || 0 } : x
                            ),
                          }))
                        }
                        className="w-24 h-8 px-2 rounded-lg border border-slate-200 text-right font-mono"
                      />
                    </td>
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            bomItems: p.bomItems.filter((x) => x.id !== item.id),
                          }))
                        }
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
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
    </div>
  );
};
