'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Save,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Check,
} from 'lucide-react';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';
import {
  CMT_PREP_STEPS_META,
  CmtPrepFlowRecord,
  CmtPrepStepId,
  createInitialCmtPrepFlow,
} from '@/lib/cmtPrepFlowTypes';

export type PrepTargetTab =
  | 'order_cmt'
  | 'sample_balancing'
  | 'cutting_loading'
  | 'line_qc'
  | 'finishing_gudang'
  | 'mass_production_forms';

interface CmtPrepFlowTrackerProps {
  selectedOrder: GarmentSopOrder;
  flow?: CmtPrepFlowRecord;
  isSaving?: boolean;
  onSaveFlow: (nextFlow: CmtPrepFlowRecord, notice?: string) => void;
  onJumpToTab?: (tab: PrepTargetTab) => void;
}

export const CmtPrepFlowTracker: React.FC<CmtPrepFlowTrackerProps> = ({
  selectedOrder,
  flow,
  isSaving = false,
  onSaveFlow,
  onJumpToTab,
}) => {
  const [draft, setDraft] = useState<CmtPrepFlowRecord>(() =>
    flow ? flow : createInitialCmtPrepFlow(selectedOrder)
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(flow ? flow : createInitialCmtPrepFlow(selectedOrder));
    setDirty(false);
  }, [selectedOrder.id, flow]);

  const updateDraft = (updater: (prev: CmtPrepFlowRecord) => CmtPrepFlowRecord) => {
    setDraft((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
    setDirty(true);
  };

  const completedSet = useMemo(() => new Set<CmtPrepStepId>(draft.completedSteps || []), [draft.completedSteps]);
  const completedCount = completedSet.size;
  const activeMeta = CMT_PREP_STEPS_META.find((s) => s.id === draft.activeStep) || CMT_PREP_STEPS_META[0];
  const activeIdx = CMT_PREP_STEPS_META.findIndex((s) => s.id === draft.activeStep);

  const handleSave = (notice?: string) => {
    onSaveFlow(draft, notice || `Alur Persiapan CMT (${selectedOrder.code}) tersimpan`);
    setDirty(false);
  };

  const handleCompleteAndNext = () => {
    const nextCompleted = new Set<CmtPrepStepId>(draft.completedSteps || []);
    nextCompleted.add(draft.activeStep);
    const nextStep =
      activeIdx >= 0 && activeIdx < CMT_PREP_STEPS_META.length - 1
        ? CMT_PREP_STEPS_META[activeIdx + 1].id
        : draft.activeStep;

    const nextFlow: CmtPrepFlowRecord = {
      ...draft,
      completedSteps: Array.from(nextCompleted),
      activeStep: nextStep,
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextFlow);
    setDirty(false);
    onSaveFlow(nextFlow, `Tahap "${activeMeta.title}" selesai & tersimpan`);
  };

  const toggleStepDone = (stepId: CmtPrepStepId) => {
    updateDraft((prev) => {
      const s = new Set<CmtPrepStepId>(prev.completedSteps || []);
      if (s.has(stepId)) s.delete(stepId);
      else s.add(stepId);
      return { ...prev, completedSteps: Array.from(s) };
    });
  };

  const getCircleColors = (phase: 'RED' | 'YELLOW' | 'GREEN', isActive: boolean, isDone: boolean) => {
    if (isDone) {
      return isActive
        ? 'bg-emerald-600 text-white ring-4 ring-emerald-200 border-emerald-700'
        : 'bg-emerald-50 text-emerald-800 border-emerald-500';
    }
    if (phase === 'RED') {
      return isActive
        ? 'bg-rose-600 text-white ring-4 ring-rose-200 border-rose-700'
        : 'bg-rose-50 text-rose-800 border-rose-400 hover:bg-rose-100';
    }
    if (phase === 'YELLOW') {
      return isActive
        ? 'bg-amber-500 text-white ring-4 ring-amber-200 border-amber-600'
        : 'bg-amber-50 text-amber-900 border-amber-400 hover:bg-amber-100';
    }
    return isActive
      ? 'bg-emerald-600 text-white ring-4 ring-emerald-200 border-emerald-700'
      : 'bg-emerald-50 text-emerald-800 border-emerald-400 hover:bg-emerald-100';
  };

  const renderCheck = (label: string, checked: boolean, onChange: (v: boolean) => void) => (
    <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 hover:bg-white cursor-pointer text-xs">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#C7603E] cursor-pointer shrink-0"
      />
      <span className={checked ? 'font-semibold text-slate-900' : 'text-slate-700'}>{label}</span>
    </label>
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden print:hidden">
      {/* Header Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#FAF6F3] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-md bg-[#2A1810] text-white text-[11px] font-bold tracking-wide">
            FLOWCHART PERSIAPAN CMT (9 TAHAP)
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
              completedCount === 9
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-orange-50 text-orange-800 border-orange-200'
            }`}
          >
            {completedCount}/9 Tahap Selesai
          </span>
          {dirty && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
              Belum Disimpan
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave()}
            className="h-8 px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{dirty ? 'Simpan Alur' : 'Tersimpan'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span>{isExpanded ? 'Tutup Detail' : 'Buka Detail'}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* 9-Circle Mindmap Horizontal Strip */}
      <div className="px-4 py-3.5 overflow-x-auto bg-white">
        <div className="flex items-start justify-between gap-2 min-w-[820px]">
          {CMT_PREP_STEPS_META.map((step, idx) => {
            const isActive = draft.activeStep === step.id;
            const isDone = completedSet.has(step.id);
            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  onClick={() => {
                    updateDraft((p) => ({ ...p, activeStep: step.id }));
                    setIsExpanded(true);
                  }}
                  className="flex flex-col items-center text-center group w-24 shrink-0 cursor-pointer"
                >
                  <div
                    className={`relative w-12 h-12 rounded-full border-2 flex items-center justify-center font-black text-sm transition-all ${getCircleColors(
                      step.phase,
                      isActive,
                      isDone
                    )}`}
                  >
                    {isDone ? <Check className="h-5 w-5" /> : step.no}
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] font-bold leading-tight ${
                      isActive ? 'text-[#2A1810]' : 'text-slate-700 group-hover:text-orange-700'
                    }`}
                  >
                    {step.title}
                  </span>
                </button>
                {idx < CMT_PREP_STEPS_META.length - 1 && (
                  <div className="flex-1 h-0.5 bg-slate-200 mt-6 min-w-[12px]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Active Step Checklist & Input Panel */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-slate-100 bg-slate-50/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                Tahap {activeMeta.no} dari 9 • {activeMeta.shortDesc}
              </span>
              <h4 className="text-sm font-bold text-slate-900">{activeMeta.title}</h4>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onJumpToTab && (
                <button
                  type="button"
                  onClick={() => {
                    if (draft.activeStep === 'pesanan_masuk' || draft.activeStep === 'observasi' || draft.activeStep === 'approve') {
                      onJumpToTab('order_cmt');
                    } else if (draft.activeStep === 'uji_sample') {
                      onJumpToTab('sample_balancing');
                    } else {
                      onJumpToTab('mass_production_forms');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-orange-600" />
                  <span>Buka Tab / Form Terkait</span>
                </button>
              )}
            </div>
          </div>

          {/* STEP 1: PESANAN MASUK */}
          {draft.activeStep === 'pesanan_masuk' && (
            <div className="space-y-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Kelengkapan dihandle Buyer</label>
                  <input
                    type="text"
                    value={draft.kelengkapanBuyer}
                    onChange={(e) => updateDraft((p) => ({ ...p, kelengkapanBuyer: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Kelengkapan dihandle Kita (Garment)</label>
                  <input
                    type="text"
                    value={draft.kelengkapanKita}
                    onChange={(e) => updateDraft((p) => ({ ...p, kelengkapanKita: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div>
                <span className="block font-bold text-slate-700 mb-1.5">Kelengkapan Uji Sample Awal:</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {renderCheck('Sample Asli', draft.ujiSampleAsli, (v) => updateDraft((p) => ({ ...p, ujiSampleAsli: v })))}
                  {renderCheck('Pola Sample', draft.ujiPolaSample, (v) => updateDraft((p) => ({ ...p, ujiPolaSample: v })))}
                  {renderCheck('Spesifikasi', draft.ujiSpesifikasi, (v) => updateDraft((p) => ({ ...p, ujiSpesifikasi: v })))}
                  {renderCheck('Kain Sample', draft.ujiKain, (v) => updateDraft((p) => ({ ...p, ujiKain: v })))}
                  {renderCheck('Accesories', draft.ujiAccesories, (v) => updateDraft((p) => ({ ...p, ujiAccesories: v })))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: UJI SAMPLE */}
          {draft.activeStep === 'uji_sample' && (
            <div className="space-y-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {renderCheck('Trimmings & Arahan Produk Lengkap', draft.trimmingsReady, (v) => updateDraft((p) => ({ ...p, trimmingsReady: v })))}
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Estimasi Pemakaian Kain / Pcs</label>
                  <input
                    type="text"
                    placeholder="Contoh: 1.85 Yard / Pcs"
                    value={draft.estimasiPemakaianKain}
                    onChange={(e) => updateDraft((p) => ({ ...p, estimasiPemakaianKain: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Teknik Jahit per Proses</label>
                  <input
                    type="text"
                    placeholder="Contoh: Stik 1mm, Obras Benang 4"
                    value={draft.teknikJahitPerProses}
                    onChange={(e) => updateDraft((p) => ({ ...p, teknikJahitPerProses: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">HPP Pemakaian Benang / Pcs (Rp)</label>
                  <input
                    type="number"
                    value={draft.hppBenang}
                    onChange={(e) => updateDraft((p) => ({ ...p, hppBenang: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">HPP Pembelian Accesories / Pcs (Rp)</label>
                  <input
                    type="number"
                    value={draft.hppAccesories}
                    onChange={(e) => updateDraft((p) => ({ ...p, hppAccesories: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: OBSERVASI */}
          {draft.activeStep === 'observasi' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              {renderCheck('Dealing Harga Produksi OK', draft.dealingHargaOk, (v) => updateDraft((p) => ({ ...p, dealingHargaOk: v })))}
              {renderCheck('Konfirmasi Dateline OK', draft.konfirmasiDatelineOk, (v) => updateDraft((p) => ({ ...p, konfirmasiDatelineOk: v })))}
              {renderCheck('ACC Sample Klien OK', draft.accSampleOk, (v) => updateDraft((p) => ({ ...p, accSampleOk: v })))}
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Jadwal Mulai Produksi</label>
                <input
                  type="date"
                  value={draft.jadwalProduksiMulai}
                  onChange={(e) => updateDraft((p) => ({ ...p, jadwalProduksiMulai: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
          )}

          {/* STEP 4: APPROVE */}
          {draft.activeStep === 'approve' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Disetujui Oleh (PIC / Pimpinan)</label>
                <input
                  type="text"
                  placeholder="Nama Approver..."
                  value={draft.approvedBy}
                  onChange={(e) => updateDraft((p) => ({ ...p, approvedBy: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tanggal Approve</label>
                <input
                  type="date"
                  value={draft.approvedAt}
                  onChange={(e) => updateDraft((p) => ({ ...p, approvedAt: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Catatan Persetujuan</label>
                <input
                  type="text"
                  placeholder="Catatan deal / syarat..."
                  value={draft.approvalNote}
                  onChange={(e) => updateDraft((p) => ({ ...p, approvalNote: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
          )}

          {/* STEP 5: PENGECEKAN BAHAN TEXTILE */}
          {draft.activeStep === 'pengecekan_bahan' && (
            <div className="space-y-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Kedatangan (Berapa Yard)</label>
                  <input
                    type="number"
                    value={draft.kedatanganYard}
                    onChange={(e) => updateDraft((p) => ({ ...p, kedatanganYard: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Kedatangan (Berapa Roll)</label>
                  <input
                    type="number"
                    value={draft.kedatanganRoll}
                    onChange={(e) => updateDraft((p) => ({ ...p, kedatanganRoll: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Actual Yard</label>
                  <input
                    type="number"
                    value={draft.actualYard}
                    onChange={(e) => updateDraft((p) => ({ ...p, actualYard: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Lebar Kain (cm/inch)</label>
                  <input
                    type="text"
                    placeholder="Contoh: 150 cm"
                    value={draft.lebarKain}
                    onChange={(e) => updateDraft((p) => ({ ...p, lebarKain: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                {renderCheck('Bebas Shading / Belang', draft.shadingBelangOk, (v) => updateDraft((p) => ({ ...p, shadingBelangOk: v })))}
                {renderCheck('Bebas Luntur', draft.lunturOk, (v) => updateDraft((p) => ({ ...p, lunturOk: v })))}
                {renderCheck('Sesuai Kebutuhan Target', draft.kesesuaianKebutuhanOk, (v) => updateDraft((p) => ({ ...p, kesesuaianKebutuhanOk: v })))}
                <input
                  type="text"
                  placeholder="Catatan cacat kain (jika ada)..."
                  value={draft.cacatKainNote}
                  onChange={(e) => updateDraft((p) => ({ ...p, cacatKainNote: e.target.value }))}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
          )}

          {/* STEP 6: PENGECEKAN ACCESORIES */}
          {draft.activeStep === 'pengecekan_accesories' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Kebutuhan (Pcs)</label>
                <input
                  type="number"
                  value={draft.kebutuhanPcs}
                  onChange={(e) => updateDraft((p) => ({ ...p, kebutuhanPcs: Number(e.target.value) || 0 }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Kebutuhan (Yard / Meter)</label>
                <input
                  type="number"
                  value={draft.kebutuhanYardMeter}
                  onChange={(e) => updateDraft((p) => ({ ...p, kebutuhanYardMeter: Number(e.target.value) || 0 }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                />
              </div>
              {renderCheck('Kualitas Produk Acc OK', draft.kualitasProdukOk, (v) => updateDraft((p) => ({ ...p, kualitasProdukOk: v })))}
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Catatan Accesories</label>
                <input
                  type="text"
                  value={draft.catatanAccesories}
                  onChange={(e) => updateDraft((p) => ({ ...p, catatanAccesories: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
          )}

          {/* STEP 7: PENGECEKAN POLA */}
          {draft.activeStep === 'pengecekan_pola' && (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Lebar Marker</label>
                <input
                  type="text"
                  placeholder="Contoh: 148 cm"
                  value={draft.lebarMarker}
                  onChange={(e) => updateDraft((p) => ({ ...p, lebarMarker: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              {renderCheck('Spec Panel (Tinggi/Lebar) OK', draft.spesifikasiTinggiLebarOk, (v) => updateDraft((p) => ({ ...p, spesifikasiTinggiLebarOk: v })))}
              {renderCheck('Kelengkapan Panel OK', draft.kelengkapanPanelOk, (v) => updateDraft((p) => ({ ...p, kelengkapanPanelOk: v })))}
              {renderCheck('Mirror (Kiri / Kanan) OK', draft.mirrorKiriKananOk, (v) => updateDraft((p) => ({ ...p, mirrorKiriKananOk: v })))}
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Catatan Pola</label>
                <input
                  type="text"
                  value={draft.catatanPola}
                  onChange={(e) => updateDraft((p) => ({ ...p, catatanPola: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
          )}

          {/* STEP 8: MEETING PERSIAPAN */}
          {draft.activeStep === 'meeting_persiapan' && (
            <div className="space-y-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {renderCheck('Accesories Lengkap?', draft.accLengkap, (v) => updateDraft((p) => ({ ...p, accLengkap: v })))}
                {renderCheck('Bahan Lengkap?', draft.bahanLengkap, (v) => updateDraft((p) => ({ ...p, bahanLengkap: v })))}
                {renderCheck('Pola Sudah Aman?', draft.polaAman, (v) => updateDraft((p) => ({ ...p, polaAman: v })))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Prioritas Warna</label>
                  <input
                    type="text"
                    value={draft.prioritasWarna}
                    onChange={(e) => updateDraft((p) => ({ ...p, prioritasWarna: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Prioritas Size</label>
                  <input
                    type="text"
                    value={draft.prioritasSize}
                    onChange={(e) => updateDraft((p) => ({ ...p, prioritasSize: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Prioritas Jumlah Tertentu</label>
                  <input
                    type="text"
                    value={draft.prioritasJumlah}
                    onChange={(e) => updateDraft((p) => ({ ...p, prioritasJumlah: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <label className="block font-bold text-rose-900 mb-1">
                    Ketidaksesuaian Sample (Jangan Diturutin / Catatan di Area Fisik Sample):
                  </label>
                  <input
                    type="text"
                    placeholder="Catat revisi agar operator tidak meniru kesalahan sample fisik..."
                    value={draft.ketidaksesuaianSampleNote}
                    onChange={(e) => updateDraft((p) => ({ ...p, ketidaksesuaianSampleNote: e.target.value }))}
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Jalan di Line Mana</label>
                  <input
                    type="text"
                    value={draft.jalanDiLine}
                    onChange={(e) => updateDraft((p) => ({ ...p, jalanDiLine: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Target Output / Line</label>
                  <input
                    type="number"
                    value={draft.targetOutputPerLine}
                    onChange={(e) => updateDraft((p) => ({ ...p, targetOutputPerLine: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Target Output / Operator</label>
                  <input
                    type="number"
                    value={draft.targetOutputPerOperator}
                    onChange={(e) => updateDraft((p) => ({ ...p, targetOutputPerOperator: Number(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Target Delivery</label>
                  <input
                    type="date"
                    value={draft.targetDelivery}
                    onChange={(e) => updateDraft((p) => ({ ...p, targetDelivery: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Catatan Susut/Luntur &amp; Kekurangan Acc</label>
                  <input
                    type="text"
                    placeholder="Kapan kekurangan acc siap..."
                    value={draft.kekuranganAccesories}
                    onChange={(e) => updateDraft((p) => ({ ...p, kekuranganAccesories: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Strategi Pembagian Proses &amp; Finishing</label>
                  <input
                    type="text"
                    value={draft.prosesFinishingNote}
                    onChange={(e) => updateDraft((p) => ({ ...p, prosesFinishingNote: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: PRODUKSI MASAL */}
          {draft.activeStep === 'produksi_masal' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-3.5 rounded-xl border border-emerald-200">
              {renderCheck('Semua Persiapan Aman — Siap Produksi Masal!', draft.readyMassProduction, (v) =>
                updateDraft((p) => ({ ...p, readyMassProduction: v }))
              )}
              <div>
                <label className="block font-semibold text-slate-600 mb-1">PIC Lapangan Produksi Masal</label>
                <input
                  type="text"
                  value={draft.picLapangan}
                  onChange={(e) => updateDraft((p) => ({ ...p, picLapangan: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
          )}

          {/* Footer of Step */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={completedSet.has(draft.activeStep)}
                onChange={() => toggleStepDone(draft.activeStep)}
                className="h-4 w-4 accent-emerald-600 cursor-pointer"
              />
              <span>Tandai "{activeMeta.title}" Selesai</span>
            </label>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleCompleteAndNext}
              className="h-9 px-4 rounded-xl bg-[#2A1810] hover:bg-[#3B2014] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>
                {activeIdx === CMT_PREP_STEPS_META.length - 1
                  ? 'Tandai Siap Produksi Masal & Simpan'
                  : 'Selesai, Simpan & Lanjut Tahap Berikutnya'}
              </span>
              {activeIdx < CMT_PREP_STEPS_META.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-orange-300" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
