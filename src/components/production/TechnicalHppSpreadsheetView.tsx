'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';
import {
  computeHppRowPerPcs,
  createInitialTechnicalHppSheet,
  HPP_CATEGORY_LABELS,
  HppCostCategory,
  TechnicalHppSheetRecord,
} from '@/lib/technicalHppTypes';
import { formatRupiah } from '@/lib/utils';

interface TechnicalHppSpreadsheetViewProps {
  selectedOrder: GarmentSopOrder;
  sheets?: TechnicalHppSheetRecord[];
  isSaving?: boolean;
  onSaveSheets: (nextSheets: TechnicalHppSheetRecord[], notice?: string) => void;
  onApplyToOfferAndOrder: (hppPerPcs: number, suggestedOfferPrice: number) => void;
}

export const TechnicalHppSpreadsheetView: React.FC<TechnicalHppSpreadsheetViewProps> = ({
  selectedOrder,
  sheets,
  isSaving = false,
  onSaveSheets,
  onApplyToOfferAndOrder,
}) => {
  const [allSheets, setAllSheets] = useState<TechnicalHppSheetRecord[]>(() => {
    const existing = (sheets || []).filter((s) => s.orderId === selectedOrder.id);
    return existing.length > 0 ? sheets || [] : [createInitialTechnicalHppSheet(selectedOrder), ...(sheets || [])];
  });
  const [dirty, setDirty] = useState(false);

  const orderSheets = useMemo(
    () => allSheets.filter((s) => s.orderId === selectedOrder.id),
    [allSheets, selectedOrder.id]
  );

  const [selectedSheetId, setSelectedSheetId] = useState<string>(orderSheets[0]?.id || '');

  useEffect(() => {
    if (sheets) {
      const matching = sheets.filter((s) => s.orderId === selectedOrder.id);
      if (matching.length > 0) {
        setAllSheets(sheets);
        setSelectedSheetId(matching[0].id);
      } else {
        const init = createInitialTechnicalHppSheet(selectedOrder);
        setAllSheets([init, ...sheets]);
        setSelectedSheetId(init.id);
      }
      setDirty(false);
    }
  }, [selectedOrder.id, sheets]);

  const activeSheet = useMemo(
    () => orderSheets.find((s) => s.id === selectedSheetId) || orderSheets[0] || null,
    [orderSheets, selectedSheetId]
  );

  const updateActiveSheet = (updater: (s: TechnicalHppSheetRecord) => TechnicalHppSheetRecord) => {
    if (!activeSheet) return;
    setAllSheets((prev) =>
      prev.map((s) => (s.id === activeSheet.id ? { ...updater(s), updatedAt: new Date().toISOString() } : s))
    );
    setDirty(true);
  };

  const handleCreateNewSheet = () => {
    const seq = orderSheets.length + 1;
    const created = createInitialTechnicalHppSheet(selectedOrder);
    created.id = `hpp-${selectedOrder.id}-${Date.now()}`;
    created.sheetCode = `HPP-${selectedOrder.code}-V${seq}`;
    setAllSheets((prev) => [created, ...prev]);
    setSelectedSheetId(created.id);
    setDirty(true);
  };

  const categoryTotals = useMemo(() => {
    const totals: Record<HppCostCategory, number> = {
      BAHAN_BAKU: 0,
      AKSESORIS: 0,
      JASA_CMT: 0,
      FINISHING_PACKING: 0,
      OVERHEAD_LAIN: 0,
    };
    if (!activeSheet) return totals;
    activeSheet.items.forEach((it) => {
      totals[it.category] += computeHppRowPerPcs(it);
    });
    return totals;
  }, [activeSheet]);

  const totalHppPerPcs = useMemo(
    () => Object.values(categoryTotals).reduce((a, b) => a + b, 0),
    [categoryTotals]
  );

  const suggestedOfferPrice = useMemo(() => {
    const margin = Number(activeSheet?.targetMarginPercent) || 0;
    return Math.round(totalHppPerPcs * (1 + margin / 100));
  }, [totalHppPerPcs, activeSheet?.targetMarginPercent]);

  const profitPerPcs = suggestedOfferPrice - totalHppPerPcs;

  const handleExportCsv = () => {
    if (!activeSheet) return;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows: string[][] = [
      ['KALKULATOR HPP PENAWARAN AWAL (TECHNICAL DEPT)', activeSheet.sheetCode],
      ['Artikel', activeSheet.articleName, 'Buyer', activeSheet.buyerName, 'Est Qty', String(activeSheet.estQty)],
      [],
      ['No', 'Kategori', 'Nama Item / Material', 'Pemakaian/Pcs', 'Satuan', 'Harga Satuan (Rp)', 'Waste (%)', 'Subtotal/Pcs (Rp)', 'Total Proyek (Rp)', 'Keterangan'],
    ];
    activeSheet.items.forEach((it, idx) => {
      const sub = computeHppRowPerPcs(it);
      rows.push([
        String(idx + 1),
        HPP_CATEGORY_LABELS[it.category],
        it.itemName,
        String(it.consumptionPerPcs),
        it.unit,
        String(it.unitPrice),
        String(it.wastePercent),
        String(sub),
        String(sub * activeSheet.estQty),
        it.notes,
      ]);
    });
    rows.push([]);
    rows.push(['TOTAL HPP / PCS', String(totalHppPerPcs)]);
    rows.push([`HARGA PENAWARAN (Margin ${activeSheet.targetMarginPercent}%)`, String(suggestedOfferPrice)]);

    const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSheet.sheetCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeSheet) return null;

  return (
    <div id="printable-mass-prod" className="space-y-4 text-xs">
      {/* Header Controls */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#2A1810] text-white text-[11px] font-bold">
                TECHNICAL DEPT • KALKULATOR HPP SPREADSHEET
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
                  activeSheet.status === 'FINAL_COSTING'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-amber-50 text-amber-800 border-amber-300'
                }`}
              >
                {activeSheet.status === 'FINAL_COSTING' ? 'Final Costing' : 'Draft Penawaran (Belum Fix)'}
              </span>
              {dirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                  Perubahan Belum Disimpan
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
              Simulasi HPP &amp; Penawaran Konsumen — {activeSheet.articleName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeSheet.id}
              onChange={(e) => setSelectedSheetId(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono font-bold"
            >
              {orderSheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sheetCode}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCreateNewSheet}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Versi HPP Baru
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Export Excel (.CSV)</span>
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
              onClick={() => {
                onSaveSheets(allSheets, `Sheet HPP "${activeSheet.sheetCode}" tersimpan ke database`);
                setDirty(false);
              }}
              className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{dirty ? 'Simpan ke Database' : 'Tersimpan'}</span>
            </button>
          </div>
        </div>

        {/* Sheet Metadata & Simulasi Harga */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Kode Sheet HPP</label>
              <input
                type="text"
                value={activeSheet.sheetCode}
                onChange={(e) => updateActiveSheet((s) => ({ ...s, sheetCode: e.target.value }))}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Est Qty (Pcs)</label>
              <input
                type="number"
                min={1}
                value={activeSheet.estQty}
                onChange={(e) => updateActiveSheet((s) => ({ ...s, estQty: Number(e.target.value) || 1 }))}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Target Margin (%)</label>
              <input
                type="number"
                min={0}
                value={activeSheet.targetMarginPercent}
                onChange={(e) => updateActiveSheet((s) => ({ ...s, targetMarginPercent: Number(e.target.value) || 0 }))}
                className="w-full h-8 px-2.5 rounded-lg border border-orange-300 bg-orange-50/40 font-mono font-bold text-orange-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Status Costing</label>
              <select
                value={activeSheet.status}
                onChange={(e) =>
                  updateActiveSheet((s) => ({
                    ...s,
                    status: e.target.value as 'DRAFT_PENAWARAN' | 'FINAL_COSTING',
                  }))
                }
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-semibold"
              >
                <option value="DRAFT_PENAWARAN">Draft Penawaran</option>
                <option value="FINAL_COSTING">Final Costing</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#2A1810] text-white p-4 flex flex-col justify-between gap-2">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] text-orange-300 uppercase font-bold block">Total HPP / Pcs</span>
                <span className="text-base font-black">{formatRupiah(totalHppPerPcs)}</span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-300 uppercase font-bold block">Harga Penawaran</span>
                <span className="text-base font-black text-emerald-300">{formatRupiah(suggestedOfferPrice)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-300 uppercase font-bold block">Est. Profit / Pcs</span>
                <span className="text-base font-black">{formatRupiah(profitPerPcs)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onApplyToOfferAndOrder(totalHppPerPcs, suggestedOfferPrice)}
              className="w-full h-8 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Terapkan ke Penawaran &amp; Order CMT</span>
            </button>
          </div>
        </div>
      </div>

      {/* SPREADSHEET TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-3 overflow-x-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-orange-600" />
              <span>Rincian Komponen HPP (Gaya Spreadsheet)</span>
            </h3>
            <span className="text-[11px] text-slate-500">
              Total Proyek ({activeSheet.estQty.toLocaleString('id-ID')} Pcs): HPP{' '}
              <b>{formatRupiah(totalHppPerPcs * activeSheet.estQty)}</b> • Penawaran{' '}
              <b className="text-emerald-700">{formatRupiah(suggestedOfferPrice * activeSheet.estQty)}</b>
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              updateActiveSheet((s) => ({
                ...s,
                items: [
                  ...s.items,
                  {
                    id: `hi-${Date.now()}`,
                    category: 'AKSESORIS',
                    itemName: '',
                    consumptionPerPcs: 1,
                    unit: 'Pcs',
                    unitPrice: 0,
                    wastePercent: 0,
                    notes: '',
                  },
                ],
              }))
            }
            className="px-3 py-1.5 rounded-xl bg-[#2A1810] text-white font-bold flex items-center gap-1 cursor-pointer print:hidden"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Baris Biaya
          </button>
        </div>

        <table className="w-full border-collapse border border-slate-300">
          <thead>
            <tr className="bg-[#2A1810] text-white">
              <th className="border border-slate-400 px-2 py-1.5 w-8 text-center">No</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left min-w-[160px]">Kategori Biaya</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left min-w-[200px]">Nama Item / Material</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-20">Pemakaian</th>
              <th className="border border-slate-400 px-2 py-1.5 w-20">Satuan</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-28">Harga Satuan</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-16">Waste %</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-28">Subtotal / Pcs</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-32">Total x Qty</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left min-w-[140px]">Keterangan</th>
              <th className="border border-slate-400 w-8 print:hidden"></th>
            </tr>
          </thead>
          <tbody>
            {activeSheet.items.map((it, idx) => {
              const sub = computeHppRowPerPcs(it);
              const totalProject = sub * (Number(activeSheet.estQty) || 0);
              return (
                <tr key={it.id} className="hover:bg-slate-50/70">
                  <td className="border border-slate-300 px-2 py-1 text-center font-mono font-bold">{idx + 1}</td>
                  <td className="border border-slate-300 p-1">
                    <select
                      value={it.category}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) =>
                            x.id === it.id ? { ...x, category: e.target.value as HppCostCategory } : x
                          ),
                        }))
                      }
                      className="w-full px-1.5 py-1 font-semibold bg-transparent"
                    >
                      {Object.entries(HPP_CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>{lbl}</option>
                      ))}
                    </select>
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="text"
                      value={it.itemName}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) => (x.id === it.id ? { ...x, itemName: e.target.value } : x)),
                        }))
                      }
                      className="w-full px-1.5 py-1 font-semibold"
                    />
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="number"
                      step="0.01"
                      value={it.consumptionPerPcs}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) =>
                            x.id === it.id ? { ...x, consumptionPerPcs: Number(e.target.value) || 0 } : x
                          ),
                        }))
                      }
                      className="w-full px-1.5 py-1 text-right font-mono"
                    />
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="text"
                      value={it.unit}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) => (x.id === it.id ? { ...x, unit: e.target.value } : x)),
                        }))
                      }
                      className="w-full px-1.5 py-1 text-center"
                    />
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="number"
                      value={it.unitPrice}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) =>
                            x.id === it.id ? { ...x, unitPrice: Number(e.target.value) || 0 } : x
                          ),
                        }))
                      }
                      className="w-full px-1.5 py-1 text-right font-mono"
                    />
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="number"
                      value={it.wastePercent}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) =>
                            x.id === it.id ? { ...x, wastePercent: Number(e.target.value) || 0 } : x
                          ),
                        }))
                      }
                      className="w-full px-1.5 py-1 text-right font-mono"
                    />
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right font-mono font-bold bg-slate-50 text-slate-900">
                    {formatRupiah(sub)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right font-mono font-bold bg-orange-50/40 text-orange-900">
                    {formatRupiah(totalProject)}
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="text"
                      value={it.notes}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.map((x) => (x.id === it.id ? { ...x, notes: e.target.value } : x)),
                        }))
                      }
                      className="w-full px-1.5 py-1"
                    />
                  </td>
                  <td className="border border-slate-300 text-center print:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSheet((s) => ({
                          ...s,
                          items: s.items.filter((x) => x.id !== it.id),
                        }))
                      }
                      className="text-rose-500 p-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-[#FAF6F3] font-bold">
              <td colSpan={7} className="border border-slate-300 px-3 py-2 text-right uppercase text-slate-700">
                TOTAL HPP PRODUKSI / PCS
              </td>
              <td className="border border-slate-300 px-2 py-2 text-right font-mono text-slate-900">
                {formatRupiah(totalHppPerPcs)}
              </td>
              <td className="border border-slate-300 px-2 py-2 text-right font-mono text-orange-800">
                {formatRupiah(totalHppPerPcs * activeSheet.estQty)}
              </td>
              <td colSpan={2} className="border border-slate-300 px-2 py-2 text-slate-500">
                Margin {activeSheet.targetMarginPercent}% → {formatRupiah(suggestedOfferPrice)}/pcs
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Category Breakdown Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
          {(Object.entries(HPP_CATEGORY_LABELS) as Array<[HppCostCategory, string]>).map(([k, lbl]) => (
            <div key={k} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-500 block truncate">{lbl}</span>
              <span className="font-mono font-bold text-slate-900">{formatRupiah(categoryTotals[k])}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
