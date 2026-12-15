'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  FileSignature,
  Palette,
  FlaskConical,
  LayoutGrid,
  ListChecks,
  Layers,
  Ruler,
  Scissors,
  BarChart2,
  Clock,
  Package,
  Boxes,
  Wrench,
  Plus,
  Trash2,
  Printer,
  Download,
  Save,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  FileSpreadsheet,
} from 'lucide-react';
import { ActivityOperationItem, GarmentSopOrder } from '@/lib/garmentSopTypes';
import {
  createEmptySizeBoolMap,
  createEmptySizeNumberMap,
  createEmptySpecSizeMap,
  createInitialMassProductionDossier,
  MASS_PRODUCTION_FORM_META,
  MassProductionDossier,
  MassProductionFormId,
  MP_SIZES,
  MpSizeKey,
} from '@/lib/massProductionFormsTypes';
import { formatRupiah } from '@/lib/utils';

interface MassProductionFormsSuiteProps {
  selectedOrder: GarmentSopOrder;
  dossier?: MassProductionDossier;
  sopActivities?: ActivityOperationItem[];
  onSaveDossier: (nextDossier: MassProductionDossier, notice?: string) => void;
  isSaving?: boolean;
}

const FORM_ICONS: Record<MassProductionFormId, React.ComponentType<{ className?: string }>> = {
  f01_ceklist_persiapan: CheckSquare,
  f02_perjanjian_cmt: FileSignature,
  f03_color_sample: Palette,
  f04_pengujian_kain: FlaskConical,
  f05_layout_progres: LayoutGrid,
  f06_activity_list: ListChecks,
  f07_checklist_panel: Layers,
  f08_spesifikasi_grading: Ruler,
  f09_progresif_cutting: Scissors,
  f10_recap_cutting: BarChart2,
  f11_target_per_jam: Clock,
  f12_kebutuhan_accessories: Package,
  f13_loading_accessories: Boxes,
  f14_qc_perbaikan: Wrench,
};

const HOUR_COLS_F11 = ['08', '09', '10', '11', '12', '14', '15', '16', '17', '18'];
const HOUR_COLS_F14 = ['08.00', '09.00', '10.00', '11.00', '12.00', '14.00', '15.00', '16.00', '17.00'];

const GROUP_LABELS: Array<{ id: 'PRA_PRODUKSI' | 'CUTTING_SPEC' | 'SEWING_QC'; label: string }> = [
  { id: 'PRA_PRODUKSI', label: 'Pra-Produksi & Sample (01–04)' },
  { id: 'CUTTING_SPEC', label: 'Engineering, Pola & Cutting (05–10)' },
  { id: 'SEWING_QC', label: 'Sewing, Aksesoris & QC (11–14)' },
];

function sumRecordNumbers(rec: Record<MpSizeKey, number>): number {
  return MP_SIZES.reduce((acc, s) => acc + (Number(rec[s]) || 0), 0);
}

type ActiveSheetTab = MassProductionFormId | 'hasil_akhir';

const PrintSheetBanner: React.FC<{
  code: string;
  title: string;
  draft: MassProductionDossier;
}> = ({ code, title, draft }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b-2 border-[#2A1810]">
    <div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
        CV. ALHIJAZ BERKAH BERSAMA • LEMBAR KONTROL #{code}
      </span>
      <h3 className="text-lg font-bold text-slate-900 uppercase tracking-tight">{title}</h3>
    </div>
    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
      <span>Artikel: <b className="text-slate-900">{draft.namaArtikel}</b></span>
      <span>Buyer/Brand: <b className="text-slate-900">{draft.buyer || '-'} / {draft.brand || '-'}</b></span>
      <span>Qty: <b className="text-slate-900">{draft.estQty.toLocaleString('id-ID')} Pcs</b></span>
      <span>Deadline: <b className="text-slate-900">{draft.dateline}</b></span>
    </div>
  </div>
);

export const MassProductionFormsSuite: React.FC<MassProductionFormsSuiteProps> = ({
  selectedOrder,
  dossier,
  sopActivities = [],
  onSaveDossier,
  isSaving = false,
}) => {
  const [activeForm, setActiveForm] = useState<ActiveSheetTab>('f01_ceklist_persiapan');
  const [draft, setDraft] = useState<MassProductionDossier>(() =>
    dossier ? dossier : createInitialMassProductionDossier(selectedOrder)
  );
  const [dirty, setDirty] = useState(false);
  const [printAllMode, setPrintAllMode] = useState(false);

  useEffect(() => {
    setDraft(dossier ? dossier : createInitialMassProductionDossier(selectedOrder));
    setDirty(false);
  }, [selectedOrder.id, dossier]);

  const updateDraft = (updater: (prev: MassProductionDossier) => MassProductionDossier) => {
    setDraft((prev) => {
      const next = updater(prev);
      return { ...next, updatedAt: new Date().toISOString() };
    });
    setDirty(true);
  };

  const handleSaveNow = (notice?: string) => {
    onSaveDossier(draft, notice || `Formulir Produksi Massal (${selectedOrder.code}) tersimpan`);
    setDirty(false);
  };

  const verifiedList = draft.verifiedForms || [];
  const verifiedSet = useMemo(() => new Set<MassProductionFormId>(verifiedList), [verifiedList]);
  const verifiedCount = verifiedSet.size;

  const activeIndex = useMemo(
    () => (activeForm === 'hasil_akhir' ? MASS_PRODUCTION_FORM_META.length : MASS_PRODUCTION_FORM_META.findIndex((m) => m.id === activeForm)),
    [activeForm]
  );

  const toggleFormVerified = (formId: MassProductionFormId, forceValue?: boolean) => {
    updateDraft((prev) => {
      const current = new Set<MassProductionFormId>(prev.verifiedForms || []);
      const nextVal = forceValue !== undefined ? forceValue : !current.has(formId);
      if (nextVal) current.add(formId);
      else current.delete(formId);
      return { ...prev, verifiedForms: Array.from(current) };
    });
  };

  const handleVerifyAndNext = () => {
    if (activeForm === 'hasil_akhir') return;
    const currentSet = new Set<MassProductionFormId>(draft.verifiedForms || []);
    currentSet.add(activeForm);
    const nextDraft: MassProductionDossier = {
      ...draft,
      verifiedForms: Array.from(currentSet),
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextDraft);
    setDirty(false);
    const meta = MASS_PRODUCTION_FORM_META.find((m) => m.id === activeForm);
    onSaveDossier(nextDraft, `Bagian ${meta?.code || ''} (${meta?.title || ''}) ditandai benar & tersimpan`);

    const nextIdx = activeIndex + 1;
    if (nextIdx < MASS_PRODUCTION_FORM_META.length) {
      setActiveForm(MASS_PRODUCTION_FORM_META[nextIdx].id);
    } else {
      setActiveForm('hasil_akhir');
    }
    if (typeof window !== 'undefined') {
      document.getElementById('printable-mass-prod')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePrevStep = () => {
    if (activeForm === 'hasil_akhir') {
      setActiveForm(MASS_PRODUCTION_FORM_META[MASS_PRODUCTION_FORM_META.length - 1].id);
      return;
    }
    if (activeIndex > 0) {
      setActiveForm(MASS_PRODUCTION_FORM_META[activeIndex - 1].id);
    }
  };

  const handlePrintAllPages = () => {
    setPrintAllMode(true);
    const cleanup = () => {
      setPrintAllMode(false);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 120);
  };

  const f01CompletedCount = useMemo(
    () => draft.f01Rows.filter((r) => r.checked).length,
    [draft.f01Rows]
  );

  const f05TotalMenpower = useMemo(() => {
    const m = draft.f05.menpower;
    return (
      (Number(m.sewing) || 0) +
      (Number(m.helper) || 0) +
      (Number(m.spvKaru) || 0) +
      (Number(m.qc) || 0) +
      (Number(m.buangBenang) || 0) +
      (Number(m.pasangAccesories) || 0) +
      (Number(m.steam) || 0) +
      (Number(m.packing) || 0)
    );
  }, [draft.f05.menpower]);

  const f06TotalMinutes = useMemo(
    () => draft.f06Rows.reduce((s, r) => s + (Number(r.observasiMenit) || 0), 0),
    [draft.f06Rows]
  );

  const f02TotalValue = useMemo(
    () => draft.f02.jobs.reduce((s, j) => s + (Number(j.qty) || 0) * (Number(j.harga) || 0), 0),
    [draft.f02.jobs]
  );

  const f03FilledSlots = useMemo(
    () => draft.f03Combos.reduce((s, c) => s + c.slots.filter((sl) => sl.namaWarna.trim() || sl.codeBahan.trim()).length, 0),
    [draft.f03Combos]
  );

  const f09TotalCut = useMemo(
    () => draft.f09.rows.reduce((s, r) => s + sumRecordNumbers(r.hasil), 0),
    [draft.f09.rows]
  );

  const f10TotalTarget = useMemo(
    () => draft.f10.rows.reduce((s, r) => s + sumRecordNumbers(r.target), 0),
    [draft.f10.rows]
  );

  const f10TotalActual = useMemo(
    () => draft.f10.rows.reduce((s, r) => s + sumRecordNumbers(r.actual), 0),
    [draft.f10.rows]
  );

  const f11TotalOutput = useMemo(
    () => draft.f11Rows.reduce((s, r) => s + r.hours.reduce((a, b) => a + (Number(b) || 0), 0), 0),
    [draft.f11Rows]
  );

  const f12KurangCount = useMemo(
    () => draft.f12.rows.filter((r) => (Number(r.stokGudang) || 0) + (Number(r.actual) || 0) - (Number(r.kebutuhan) || 0) < 0).length,
    [draft.f12.rows]
  );

  const f13TotalQty = useMemo(
    () => draft.f13.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
    [draft.f13.rows]
  );

  const f14TotalRework = useMemo(
    () => draft.f14.rows.reduce((s, r) => s + r.hours.reduce((a, b) => a + (Number(b) || 0), 0), 0),
    [draft.f14.rows]
  );

  const handleExportAllCsv = () => {
    const lines: string[][] = [];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    lines.push(['=== REKAPITULASI LENGKAP 14 FORM PRODUKSI MASSAL ===']);
    lines.push(['Order', selectedOrder.code, 'Artikel', draft.namaArtikel, 'Buyer', draft.buyer, 'Brand', draft.brand, 'Est QTY', String(draft.estQty), 'Deadline', draft.dateline, 'PIC', draft.pic, 'Bagian Terverifikasi', `${verifiedCount}/14`]);
    lines.push([]);
    lines.push(['=== 01. CEKLIST PERSIAPAN ===']);
    lines.push(['No', 'Kategori', 'Item', 'Deskripsi', 'Ceklist', 'Catatan', 'Approval']);
    draft.f01Rows.forEach((r) => lines.push([String(r.no), r.category, r.item, r.description, r.checked ? 'YA' : 'TIDAK', r.notes, r.approved ? 'APPROVED' : 'PENDING']));
    lines.push([]);
    lines.push(['=== 02. PERJANJIAN CMT ===']);
    lines.push(['Nama Pekerjaan', 'Brand/Label', 'Kategori', 'Qty', 'Harga', 'Total', 'Est Turun', 'Deadline']);
    draft.f02.jobs.forEach((j) => lines.push([j.namaPekerjaan, j.brandLabel, j.categori, String(j.qty), String(j.harga), String((Number(j.qty) || 0) * (Number(j.harga) || 0)), j.estTurunJob, j.dateLine]));
    lines.push([]);
    lines.push(['=== 06. ACTIVITY LIST ===']);
    lines.push(['Act Code', 'Activity', 'Satuan', 'Observasi Menit', 'Mesin', 'Catatan']);
    draft.f06Rows.forEach((r) => lines.push([r.actCode, r.activity, r.satuanPengukur, String(r.observasiMenit), r.penggunaanMesin, r.catetan]));
    lines.push([]);
    lines.push(['=== 09. PROGRESIF CUTTING ===']);
    lines.push(['Nama Warna', 'Kode Bahan', 'Yard', 'Rasio', 'Layer', ...MP_SIZES, 'Total', 'Sisa Kain']);
    draft.f09.rows.forEach((r) => lines.push([r.namaWarna, r.kodeBahan, String(r.yard), r.rasio, String(r.jumlahLayer), ...MP_SIZES.map((s) => String(r.hasil[s] || 0)), String(sumRecordNumbers(r.hasil)), String(r.sisaKain)]));
    lines.push([]);
    lines.push(['=== 11. TARGET PER JAM ===']);
    lines.push(['No', 'Proses', 'Operator', 'Target/Hari', 'Target/Jam', ...HOUR_COLS_F11.map((h) => `Jam ${h}`), 'Total']);
    draft.f11Rows.forEach((r, idx) => lines.push([String(idx + 1), r.proses, r.namaOperator, String(r.targetPerHari), String(r.targetPerJam), ...r.hours.map(String), String(r.hours.reduce((a, b) => a + (Number(b) || 0), 0))]));
    lines.push([]);
    lines.push(['=== 12. KEBUTUHAN AKSESORIS ===']);
    lines.push(['No', 'Nama Kelengkapan', 'Kebutuhan', 'Actual', 'Stok Gudang', 'Selisih', 'Keterangan']);
    draft.f12.rows.forEach((r, idx) => lines.push([String(idx + 1), r.namaKelengkapan, String(r.kebutuhan), String(r.actual), String(r.stokGudang), String((Number(r.stokGudang) || 0) + (Number(r.actual) || 0) - (Number(r.kebutuhan) || 0)), r.keterangan]));
    lines.push([]);
    lines.push(['=== 14. QC PERBAIKAN / JAM ===']);
    lines.push(['No', 'Operator', 'Keterangan', ...HOUR_COLS_F14, 'Total']);
    draft.f14.rows.forEach((r, idx) => lines.push([String(idx + 1), r.operator, r.keterangan, ...r.hours.map(String), String(r.hours.reduce((a, b) => a + (Number(b) || 0), 0))]));

    const csv = lines.map((row) => row.map(esc).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedOrder.code}-LENGKAP-14-FORM.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportActiveCsv = () => {
    const lines: string[][] = [];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    if (activeForm === 'f01_ceklist_persiapan') {
      lines.push(['No', 'Kategori Proses', 'Item', 'Deskripsi', 'Ceklist', 'Catatan', 'Approval']);
      draft.f01Rows.forEach((r) =>
        lines.push([String(r.no), r.category, r.item, r.description, r.checked ? 'YA' : 'TIDAK', r.notes, r.approved ? 'APPROVED' : 'PENDING'])
      );
    } else if (activeForm === 'f06_activity_list') {
      lines.push(['Act Code', 'Activity', 'Satuan Pengukur', 'Observasi (Menit)', 'Penggunaan Mesin', 'Catetan']);
      draft.f06Rows.forEach((r) =>
        lines.push([r.actCode, r.activity, r.satuanPengukur, String(r.observasiMenit), r.penggunaanMesin, r.catetan])
      );
    } else if (activeForm === 'f09_progresif_cutting') {
      lines.push(['Nama Warna', 'Kode Bahan', 'Yard', 'Rasio', 'Layer', ...MP_SIZES, 'Total', 'Sisa Kain']);
      draft.f09.rows.forEach((r) =>
        lines.push([r.namaWarna, r.kodeBahan, String(r.yard), r.rasio, String(r.jumlahLayer), ...MP_SIZES.map((s) => String(r.hasil[s] || 0)), String(sumRecordNumbers(r.hasil)), String(r.sisaKain)])
      );
    } else if (activeForm === 'f11_target_per_jam') {
      lines.push(['No', 'Proses', 'Nama Operator', 'Target/Hari', 'Target/Jam', ...HOUR_COLS_F11.map((h) => `Jam ${h}`), 'Total']);
      draft.f11Rows.forEach((r, idx) =>
        lines.push([String(idx + 1), r.proses, r.namaOperator, String(r.targetPerHari), String(r.targetPerJam), ...r.hours.map(String), String(r.hours.reduce((a, b) => a + (Number(b) || 0), 0))])
      );
    } else if (activeForm === 'f12_kebutuhan_accessories') {
      lines.push(['No', 'Nama Kelengkapan & Accessories', 'Kebutuhan', 'Actual', 'Stok Gudang', 'Selisih', 'Keterangan']);
      draft.f12.rows.forEach((r, idx) =>
        lines.push([String(idx + 1), r.namaKelengkapan, String(r.kebutuhan), String(r.actual), String(r.stokGudang), String((Number(r.stokGudang) || 0) + (Number(r.actual) || 0) - (Number(r.kebutuhan) || 0)), r.keterangan])
      );
    } else if (activeForm === 'hasil_akhir') {
      handleExportAllCsv();
      return;
    } else {
      lines.push(['Formulir', activeForm, 'Artikel', draft.namaArtikel, 'Buyer', draft.buyer, 'Est QTY', String(draft.estQty)]);
    }

    const csv = lines.map((row) => row.map(esc).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedOrder.code}-${activeForm}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeMeta =
    activeForm === 'hasil_akhir'
      ? { id: 'hasil_akhir' as const, code: 'FINAL', title: 'Hasil Akhir & Rekapitulasi 14 Form' }
      : MASS_PRODUCTION_FORM_META.find((m) => m.id === activeForm)!;

  return (
    <div className="space-y-4">
      {/* TOP BAR: Dossier Header + Action Buttons */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-[#2A1810] text-white text-xs font-bold">
                14 FORMULIR DIGITAL PRODUKSI MASSAL
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-orange-50 text-orange-800 border border-orange-200 text-xs font-semibold">
                {f01CompletedCount}/{draft.f01Rows.length} Persiapan Selesai
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold ${
                  verifiedCount === MASS_PRODUCTION_FORM_META.length
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {verifiedCount}/14 Bagian Terverifikasi
              </span>
              {dirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold">
                  Perubahan Belum Disimpan
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1.5">
              Digitalisasi Template Produksi Massal — {draft.namaArtikel}
            </h2>
            <p className="text-xs text-slate-500">
              Seluruh 14 lembar kontrol manual terhubung dalam satu dossier SPK dan tersimpan otomatis ke database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportActiveCsv}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak Halaman Ini</span>
            </button>
            <button
              type="button"
              onClick={handlePrintAllPages}
              className="h-9 px-3 rounded-xl border border-[#2A1810] bg-[#2A1810] hover:bg-[#3B2014] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-orange-300" />
              <span>Download Semua (14 PDF)</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveNow()}
              className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
            >
              {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{dirty ? 'Simpan Perubahan' : 'Tersimpan'}</span>
            </button>
          </div>
        </div>

        {/* Shared Header Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Nama Artikel</label>
            <input
              type="text"
              value={draft.namaArtikel}
              onChange={(e) => updateDraft((p) => ({ ...p, namaArtikel: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Buyer</label>
            <input
              type="text"
              value={draft.buyer}
              onChange={(e) => updateDraft((p) => ({ ...p, buyer: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Brand</label>
            <input
              type="text"
              value={draft.brand}
              onChange={(e) => updateDraft((p) => ({ ...p, brand: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Est QTY</label>
            <input
              type="number"
              value={draft.estQty}
              onChange={(e) => updateDraft((p) => ({ ...p, estQty: Math.max(0, Number(e.target.value) || 0) }))}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tanggal</label>
            <input
              type="date"
              value={draft.tanggal}
              onChange={(e) => updateDraft((p) => ({ ...p, tanggal: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Deadline</label>
            <input
              type="date"
              value={draft.dateline}
              onChange={(e) => updateDraft((p) => ({ ...p, dateline: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">PIC</label>
            <input
              type="text"
              value={draft.pic}
              onChange={(e) => updateDraft((p) => ({ ...p, pic: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
            />
          </div>
        </div>

        {/* 14-Form Selector Grouped by Workflow Stage */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          {GROUP_LABELS.map((grp) => (
            <div key={grp.id} className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 w-full sm:w-56 shrink-0">
                {grp.label}:
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {MASS_PRODUCTION_FORM_META.filter((m) => m.group === grp.id).map((m) => {
                  const Icon = FORM_ICONS[m.id];
                  const isActive = activeForm === m.id;
                  const isDone = verifiedSet.has(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveForm(m.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-[#2A1810] text-white border-[#2A1810] shadow-xs'
                          : isDone
                          ? 'bg-emerald-50/70 text-emerald-900 border-emerald-300 hover:bg-emerald-100/70'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300 hover:bg-orange-50/50'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-orange-300' : isDone ? 'text-emerald-600' : 'text-orange-600'}`} />
                      <span className="font-mono text-[11px] opacity-75">{m.code}</span>
                      <span>{m.title}</span>
                      {isDone && (
                        <CheckCircle2 className={`h-3.5 w-3.5 ${isActive ? 'text-emerald-400' : 'text-emerald-600'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {/* Pill 15: Hasil Akhir & Download Semua Halaman */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-800 w-full sm:w-56 shrink-0">
              Finalisasi &amp; Rekapitulasi:
            </span>
            <button
              type="button"
              onClick={() => setActiveForm('hasil_akhir')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                activeForm === 'hasil_akhir'
                  ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                  : 'bg-orange-50 text-orange-900 border-orange-300 hover:bg-orange-100'
              }`}
            >
              <Award className={`h-3.5 w-3.5 ${activeForm === 'hasil_akhir' ? 'text-white' : 'text-orange-600'}`} />
              <span>★ Hasil Akhir &amp; Download Semua ({verifiedCount}/14)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ACTIVE PRINTABLE DIGITAL SHEET */}
      <div
        id="printable-mass-prod"
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xs space-y-4 overflow-x-auto print:border-0 print:shadow-none print:p-0 print:overflow-visible"
      >
        {/* Sheet Header (Single View) */}
        {!printAllMode && (
          <PrintSheetBanner code={activeMeta.code} title={activeMeta.title} draft={draft} />
        )}

        {/* FORM 01: CEKLIST PERSIAPAN */}
        {(activeForm === 'f01_ceklist_persiapan' || printAllMode) && (
          <div className="space-y-3 mp-print-page">
            {printAllMode && <PrintSheetBanner code="01" title="Ceklist Persiapan" draft={draft} />}
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#2A1810] text-white">
                  <th className="border border-slate-400 px-2.5 py-2 w-10 text-center">No</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">Kategori Proses</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">Item</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">Deskripsi</th>
                  <th className="border border-slate-400 px-2 py-2 text-center w-20">Ceklist</th>
                  <th className="border border-slate-400 px-3 py-2 text-left">Catatan</th>
                  <th className="border border-slate-400 px-2 py-2 text-center w-28">Approval</th>
                </tr>
              </thead>
              <tbody>
                {draft.f01Rows.map((row) => (
                  <tr key={row.id} className={row.checked ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                    <td className="border border-slate-300 px-2 py-1.5 text-center font-bold">{row.no}</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">{row.category}</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">{row.item}</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600">{row.description}</td>
                    <td className="border border-slate-300 px-2 py-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={row.checked}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f01Rows: p.f01Rows.map((r) => (r.id === row.id ? { ...r, checked: e.target.checked } : r)),
                          }))
                        }
                        className="h-4 w-4 accent-[#C7603E] cursor-pointer"
                      />
                    </td>
                    <td className="border border-slate-300 px-1.5 py-1">
                      <input
                        type="text"
                        value={row.notes}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f01Rows: p.f01Rows.map((r) => (r.id === row.id ? { ...r, notes: e.target.value } : r)),
                          }))
                        }
                        placeholder="Catatan..."
                        className="w-full px-2 py-1 text-xs bg-transparent focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            f01Rows: p.f01Rows.map((r) => (r.id === row.id ? { ...r, approved: !r.approved } : r)),
                          }))
                        }
                        className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          row.approved
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-orange-100 hover:text-orange-800'
                        }`}
                      >
                        {row.approved ? 'Approved' : 'Pending'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* FORM 02: FORM PERJANJIAN PEKERJAAN CMT */}
        {(activeForm === 'f02_perjanjian_cmt' || printAllMode) && (
          <div className="space-y-5 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="02" title="Perjanjian CMT" draft={draft} />}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Factory / Buyer</label>
                <input
                  type="text"
                  value={draft.f02.factoryBuyer}
                  onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, factoryBuyer: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={draft.f02.phone}
                  onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, phone: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Alamat</label>
                <input
                  type="text"
                  value={draft.f02.alamat}
                  onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, alamat: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Kota &amp; Tanggal TTD</label>
                <input
                  type="text"
                  value={draft.f02.kotaTanggal}
                  onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, kotaTanggal: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>
            </div>

            {/* Tabel Pekerjaan */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 uppercase">Daftar Pekerjaan CMT</h4>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      f02: {
                        ...p.f02,
                        jobs: [
                          ...p.f02.jobs,
                          { id: `job-${Date.now()}`, namaPekerjaan: '', brandLabel: p.brand, categori: p.categori, qty: 0, harga: 0, estTurunJob: p.tanggal, dateLine: p.dateline },
                        ],
                      },
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Baris
                </button>
              </div>
              <table className="w-full border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="border border-slate-300 px-2 py-1.5 w-10">No</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Nama Pekerjaan</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Brand/Label</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Categori</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Jumlah/QTY</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Harga (Rp)</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Total Nilai</th>
                    <th className="border border-slate-300 px-2 py-1.5">Est Turun Job</th>
                    <th className="border border-slate-300 px-2 py-1.5">Dateline</th>
                    <th className="border border-slate-300 px-2 py-1.5 w-10 print:hidden"></th>
                  </tr>
                </thead>
                <tbody>
                  {draft.f02.jobs.map((job, idx) => (
                    <tr key={job.id}>
                      <td className="border border-slate-300 px-2 py-1 text-center font-bold">{idx + 1}</td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="text"
                          value={job.namaPekerjaan}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, namaPekerjaan: e.target.value } : j)) },
                            }))
                          }
                          className="w-full px-1.5 py-1"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="text"
                          value={job.brandLabel}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, brandLabel: e.target.value } : j)) },
                            }))
                          }
                          className="w-full px-1.5 py-1"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="text"
                          value={job.categori}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, categori: e.target.value } : j)) },
                            }))
                          }
                          className="w-full px-1.5 py-1"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="number"
                          value={job.qty}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, qty: Number(e.target.value) || 0 } : j)) },
                            }))
                          }
                          className="w-20 text-right px-1.5 py-1 font-bold"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="number"
                          value={job.harga}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, harga: Number(e.target.value) || 0 } : j)) },
                            }))
                          }
                          className="w-24 text-right px-1.5 py-1 font-bold"
                        />
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-right font-bold text-orange-900">
                        {formatRupiah((Number(job.qty) || 0) * (Number(job.harga) || 0))}
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="date"
                          value={job.estTurunJob}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, estTurunJob: e.target.value } : j)) },
                            }))
                          }
                          className="px-1 py-1"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="date"
                          value={job.dateLine}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f02: { ...p.f02, jobs: p.f02.jobs.map((j) => (j.id === job.id ? { ...j, dateLine: e.target.value } : j)) },
                            }))
                          }
                          className="px-1 py-1"
                        />
                      </td>
                      <td className="border border-slate-300 text-center print:hidden">
                        {draft.f02.jobs.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                f02: { ...p.f02, jobs: p.f02.jobs.filter((j) => j.id !== job.id) },
                              }))
                            }
                            className="text-rose-500 hover:text-rose-700 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kesepakatan Produk Riject & Pembayaran */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="border border-slate-300 rounded-xl p-3 space-y-2">
                <h4 className="font-bold text-slate-900">Kesepakatan Produk Reject</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-600 block mb-0.5">1. Reject Barang Jadi (Harga)</label>
                    <input
                      type="number"
                      value={draft.f02.rejectJadiHarga}
                      onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, rejectJadiHarga: Number(e.target.value) || 0 } }))}
                      className="w-full rounded border border-slate-300 px-2 py-1 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-600 block mb-0.5">Instruksi Reject Barang Jadi</label>
                    <input
                      type="text"
                      value={draft.f02.rejectJadiInstruksi}
                      onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, rejectJadiInstruksi: e.target.value } }))}
                      className="w-full rounded border border-slate-300 px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-600 block mb-0.5">2. Reject Tidak Jadi (Harga)</label>
                    <input
                      type="number"
                      value={draft.f02.rejectTidakJadiHarga}
                      onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, rejectTidakJadiHarga: Number(e.target.value) || 0 } }))}
                      className="w-full rounded border border-slate-300 px-2 py-1 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-600 block mb-0.5">Instruksi Reject Tidak Jadi</label>
                    <input
                      type="text"
                      value={draft.f02.rejectTidakJadiInstruksi}
                      onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, rejectTidakJadiInstruksi: e.target.value } }))}
                      className="w-full rounded border border-slate-300 px-2 py-1"
                    />
                  </div>
                </div>
              </div>

              <div className="border border-slate-300 rounded-xl p-3 space-y-2">
                <h4 className="font-bold text-slate-900">Sistem Pembayaran &amp; Catatan</h4>
                <div>
                  <label className="font-semibold text-slate-600 block mb-0.5">Sistem Pembayaran</label>
                  <input
                    type="text"
                    value={draft.f02.sistemPembayaran}
                    onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, sistemPembayaran: e.target.value } }))}
                    className="w-full rounded border border-slate-300 px-2 py-1 font-semibold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-0.5">Instruksi Khusus</label>
                  <input
                    type="text"
                    value={draft.f02.instruksiKhususUmum}
                    onChange={(e) => updateDraft((p) => ({ ...p, f02: { ...p.f02, instruksiKhususUmum: e.target.value } }))}
                    className="w-full rounded border border-slate-300 px-2 py-1"
                  />
                </div>
              </div>
            </div>

            {/* Rincian Pengerjaan Buyer vs Garment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['Persiapan', 'Bahan Baku', 'Proses', 'Delivery'] as const).map((sec) => (
                <div key={sec} className="border border-slate-300 rounded-xl p-3 space-y-2">
                  <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1">{sec}</h4>
                  <div className="space-y-1.5">
                    {draft.f02.details
                      .filter((d) => d.section === sec)
                      .map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2">
                          <span className="text-slate-700">&rsaquo; {item.label}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            {(['Buyer', 'Garment'] as const).map((party) => (
                              <label key={party} className="inline-flex items-center gap-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={item.providedBy === party}
                                  onChange={() =>
                                    updateDraft((p) => ({
                                      ...p,
                                      f02: {
                                        ...p.f02,
                                        details: p.f02.details.map((d) =>
                                          d.id === item.id ? { ...d, providedBy: d.providedBy === party ? '' : party } : d
                                        ),
                                      },
                                    }))
                                  }
                                  className="h-3.5 w-3.5 accent-[#C7603E]"
                                />
                                <span className={item.providedBy === party ? 'font-bold text-orange-800' : 'text-slate-500'}>
                                  {party}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                  <input
                    type="text"
                    value={draft.f02.sectionNotes[sec] || ''}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        f02: { ...p.f02, sectionNotes: { ...p.f02.sectionNotes, [sec]: e.target.value } },
                      }))
                    }
                    placeholder={`Instruksi khusus ${sec.toLowerCase()}...`}
                    className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 mt-1"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FORM 03: COLOR SAMPLE */}
        {(activeForm === 'f03_color_sample' || printAllMode) && (
          <div className="space-y-3 mp-print-page">
            {printAllMode && <PrintSheetBanner code="03" title="Color Sample" draft={draft} />}
            <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-[#2A1810] text-white">
                <th className="border border-slate-400 px-2 py-2 w-10">No</th>
                <th className="border border-slate-400 px-2 py-2 w-28">Keterangan</th>
                {[1, 2, 3, 4, 5, 6, 7].map((b) => (
                  <th key={b} className="border border-slate-400 px-2 py-2">Bahan {b}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {draft.f03Combos.map((combo, cIdx) => (
                <React.Fragment key={combo.comboNo}>
                  <tr className="bg-orange-50/30">
                    <td rowSpan={2} className="border border-slate-300 px-2 py-2 text-center font-bold">
                      {combo.comboNo}.
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 font-semibold text-slate-700">
                      Nama Warna (Combo {combo.comboNo})
                    </td>
                    {combo.slots.map((slot, sIdx) => (
                      <td key={sIdx} className="border border-slate-300 p-1">
                        <input
                          type="text"
                          value={slot.namaWarna}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f03Combos: p.f03Combos.map((c, idx) =>
                                idx === cIdx
                                  ? { ...c, slots: c.slots.map((sl, j) => (j === sIdx ? { ...sl, namaWarna: e.target.value } : sl)) }
                                  : c
                              ),
                            }))
                          }
                          placeholder="Warna..."
                          className="w-full px-1.5 py-1 bg-white rounded border border-slate-200"
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2 py-1.5 font-semibold text-slate-500">
                      Code Bahan
                    </td>
                    {combo.slots.map((slot, sIdx) => (
                      <td key={sIdx} className="border border-slate-300 p-1">
                        <input
                          type="text"
                          value={slot.codeBahan}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f03Combos: p.f03Combos.map((c, idx) =>
                                idx === cIdx
                                  ? { ...c, slots: c.slots.map((sl, j) => (j === sIdx ? { ...sl, codeBahan: e.target.value } : sl)) }
                                  : c
                              ),
                            }))
                          }
                          placeholder="Kode..."
                          className="w-full px-1.5 py-1 font-mono bg-slate-50 rounded border border-slate-200"
                        />
                      </td>
                    ))}
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {/* FORM 04: LAPORAN PENGUJIAN KAIN */}
        {(activeForm === 'f04_pengujian_kain' || printAllMode) && (
          <div className="space-y-4 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="04" title="Pengujian Kain" draft={draft} />}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Tanggal Uji</label>
                <input
                  type="date"
                  value={draft.f04.tanggal}
                  onChange={(e) => updateDraft((p) => ({ ...p, f04: { ...p.f04, tanggal: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Nama Pemeriksa</label>
                <input
                  type="text"
                  value={draft.f04.namaPemeriksa}
                  onChange={(e) => updateDraft((p) => ({ ...p, f04: { ...p.f04, namaPemeriksa: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Supplier</label>
                <input
                  type="text"
                  value={draft.f04.supplier}
                  onChange={(e) => updateDraft((p) => ({ ...p, f04: { ...p.f04, supplier: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                />
              </div>
            </div>

            {/* Panduan Metode A, B, C, D */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                ['A. Ukur Lebar Kain', '1. Ukur lebar dari pinggir A ke B. 2. Beri spare 1–1.5 cm dari lubang jarum. 3. Catat lebar bersih marker.'],
                ['B. Uji Susut Kain', '1. Potong 30x20 cm. 2. Cuci & rendam 30 mnt deterjen. 3. Bilas, peras, jemur. 4. Setrika & ukur ulang susut P/L.'],
                ['C. Uji Boing / Serat Miring', '1. Sobek arah lebar 20x148 cm. 2. Gelar simetris di meja. 3. Analisa jalur serat: Lurus (Aman) vs Melengkung (Boing).'],
                ['D. Keseragaman / Shading / Lot', '1. Konfirmasi supplier beda lot. 2. Sampling acak roll warna sama. 3. Verifikasi kode barcode roll kain.'],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-xl border border-slate-200 bg-orange-50/40 p-3">
                  <h5 className="font-bold text-[#2A1810]">{title}</h5>
                  <p className="text-slate-600 mt-1 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx}>
                  <label className="block font-semibold text-slate-600 mb-1">Nama Bahan {idx + 1}</label>
                  <input
                    type="text"
                    value={draft.f04.bahanNames[idx]}
                    onChange={(e) =>
                      updateDraft((p) => {
                        const nextNames = [...p.f04.bahanNames] as [string, string, string, string];
                        nextNames[idx] = e.target.value;
                        return { ...p, f04: { ...p.f04, bahanNames: nextNames } };
                      })
                    }
                    placeholder={`Bahan ${idx + 1}...`}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                  />
                </div>
              ))}
            </div>

            <table className="w-full border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#2A1810] text-white">
                  <th className="border border-slate-400 px-2 py-2 w-10">No</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Jenis Uji Tes</th>
                  <th className="border border-slate-400 px-2 py-2 w-16">Metode</th>
                  <th className="border border-slate-400 px-2 py-2">{draft.f04.bahanNames[0] || 'Bahan 1'}</th>
                  <th className="border border-slate-400 px-2 py-2">{draft.f04.bahanNames[1] || 'Bahan 2'}</th>
                  <th className="border border-slate-400 px-2 py-2">{draft.f04.bahanNames[2] || 'Bahan 3'}</th>
                  <th className="border border-slate-400 px-2 py-2">{draft.f04.bahanNames[3] || 'Bahan 4'}</th>
                  <th className="border border-slate-400 px-2 py-2">Ket</th>
                </tr>
              </thead>
              <tbody>
                {draft.f04.tests.map((row) => (
                  <tr key={row.no}>
                    <td className="border border-slate-300 px-2 py-1.5 text-center font-bold">{row.no}</td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">{row.jenisUji}</td>
                    <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-orange-800">{row.metode}</td>
                    {(['bahan1', 'bahan2', 'bahan3', 'bahan4', 'ket'] as const).map((field) => (
                      <td key={field} className="border border-slate-300 p-1">
                        <input
                          type="text"
                          value={row[field]}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f04: {
                                ...p.f04,
                                tests: p.f04.tests.map((t) => (t.no === row.no ? { ...t, [field]: e.target.value } : t)),
                              },
                            }))
                          }
                          className="w-full px-1.5 py-1"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Kesimpulan Pengujian Kain</label>
              <textarea
                rows={3}
                value={draft.f04.kesimpulan}
                onChange={(e) => updateDraft((p) => ({ ...p, f04: { ...p.f04, kesimpulan: e.target.value } }))}
                placeholder="Catat hasil kesimpulan QC kain (layak potong / butuh relaksasi / klaim supplier)..."
                className="w-full rounded-xl border border-slate-300 p-2.5"
              />
            </div>
          </div>
        )}

        {/* FORM 05: LAYOUT PERENCANAAN PROGRES BARU */}
        {(activeForm === 'f05_layout_progres' || printAllMode) && (
          <div className="space-y-3 mp-print-page">
            {printAllMode && <PrintSheetBanner code="05" title="Layout Progres" draft={draft} />}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            <div className="lg:col-span-4 space-y-3">
              <div className="rounded-xl border border-slate-300 p-3 space-y-2 bg-slate-50">
                <h4 className="font-bold text-slate-900">Target &amp; Identitas Line</h4>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-500">Target</label>
                    <input
                      type="text"
                      value={draft.f05.target}
                      onChange={(e) => updateDraft((p) => ({ ...p, f05: { ...p.f05, target: e.target.value } }))}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500">Line</label>
                    <input
                      type="text"
                      value={draft.f05.line}
                      onChange={(e) => updateDraft((p) => ({ ...p, f05: { ...p.f05, line: e.target.value } }))}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500">Produk</label>
                    <input
                      type="text"
                      value={draft.f05.namaProduk}
                      onChange={(e) => updateDraft((p) => ({ ...p, f05: { ...p.f05, namaProduk: e.target.value } }))}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-300 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900">Total Menpower</h4>
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-900 font-bold">
                    {f05TotalMenpower} Org
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['sewing', 'Sewing'],
                      ['helper', 'Helper'],
                      ['spvKaru', 'SPV, Karu Line'],
                      ['qc', 'QC'],
                      ['buangBenang', 'Buang Benang'],
                      ['pasangAccesories', 'Pasang Accesories'],
                      ['steam', 'Steam'],
                      ['packing', 'Packing'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between gap-2 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                      <span className="text-slate-700">{label}</span>
                      <input
                        type="number"
                        min={0}
                        value={draft.f05.menpower[key]}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f05: { ...p.f05, menpower: { ...p.f05.menpower, [key]: Number(e.target.value) || 0 } },
                          }))
                        }
                        className="w-12 text-right font-bold bg-white border border-slate-300 rounded px-1 py-0.5"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-300 p-3 space-y-1.5">
                <h4 className="font-bold text-slate-900">Mesin yang Diperlukan (1–8)</h4>
                {draft.f05.machines.map((m, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-5 font-bold text-slate-500">{idx + 1}.</span>
                    <input
                      type="text"
                      value={m}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          f05: { ...p.f05, machines: p.f05.machines.map((x, j) => (j === idx ? e.target.value : x)) },
                        }))
                      }
                      className="flex-1 rounded border border-slate-200 px-2 py-1"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={draft.f05.qcLeftNote}
                  onChange={(e) => updateDraft((p) => ({ ...p, f05: { ...p.f05, qcLeftNote: e.target.value } }))}
                  className="text-center font-bold py-2 rounded-lg border border-slate-300 bg-orange-50 text-orange-900"
                />
                <input
                  type="text"
                  value={draft.f05.qcRightNote}
                  onChange={(e) => updateDraft((p) => ({ ...p, f05: { ...p.f05, qcRightNote: e.target.value } }))}
                  className="text-center font-bold py-2 rounded-lg border border-slate-300 bg-orange-50 text-orange-900"
                />
              </div>

              <table className="w-full border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th className="border border-slate-400 px-1.5 py-1.5 w-8">No</th>
                    <th className="border border-slate-400 px-2 py-1.5">Kiri (Actual / Jam / Day)</th>
                    <th className="border border-slate-400 px-2 py-1.5 w-28">Meja Alur</th>
                    <th className="border border-slate-400 px-2 py-1.5">Kanan (Actual / Jam / Day)</th>
                    <th className="border border-slate-400 px-1.5 py-1.5 w-8">No</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.f05.stations.map((st) => (
                    <tr key={st.stationNo} className="hover:bg-slate-50">
                      <td className="border border-slate-300 text-center font-bold bg-slate-100">{st.stationNo}</td>
                      <td className="border border-slate-300 p-1">
                        <div className="grid grid-cols-3 gap-1">
                          <input
                            placeholder="Act"
                            value={st.leftActual}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, leftActual: e.target.value } : s)) },
                              }))
                            }
                            className="border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                          />
                          <input
                            placeholder="Jam"
                            value={st.leftJam}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, leftJam: e.target.value } : s)) },
                              }))
                            }
                            className="border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                          />
                          <input
                            placeholder="Day"
                            value={st.leftDay}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, leftDay: e.target.value } : s)) },
                              }))
                            }
                            className="border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                          />
                        </div>
                      </td>
                      <td className="border border-slate-300 p-1 bg-orange-50/30">
                        <input
                          value={st.alurNote}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, alurNote: e.target.value } : s)) },
                            }))
                          }
                          className="w-full text-center font-semibold bg-transparent px-1 py-0.5"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <div className="grid grid-cols-3 gap-1">
                          <input
                            placeholder="Act"
                            value={st.rightActual}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, rightActual: e.target.value } : s)) },
                              }))
                            }
                            className="border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                          />
                          <input
                            placeholder="Jam"
                            value={st.rightJam}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, rightJam: e.target.value } : s)) },
                              }))
                            }
                            className="border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                          />
                          <input
                            placeholder="Day"
                            value={st.rightDay}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f05: { ...p.f05, stations: p.f05.stations.map((s) => (s.stationNo === st.stationNo ? { ...s, rightDay: e.target.value } : s)) },
                              }))
                            }
                            className="border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                          />
                        </div>
                      </td>
                      <td className="border border-slate-300 text-center font-bold bg-slate-100">{st.stationNo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        )}

        {/* FORM 06: ACTIVITI LIST */}
        {(activeForm === 'f06_activity_list' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="06" title="Activity List" draft={draft} />}
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-lg bg-orange-50 text-orange-900 border border-orange-200 font-bold">
                  Total Observasi: {f06TotalMinutes.toFixed(2)} Menit
                </span>
                {sopActivities.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        f06Rows: sopActivities.map((a, idx) => ({
                          id: `mpact-sync-${idx + 1}`,
                          actCode: `ACT-${String(idx + 1).padStart(2, '0')}`,
                          activity: a.operationName,
                          satuanPengukur: 'Menit/Pcs',
                          observasiMenit: Number(((a.observedSeconds || 0) / 60).toFixed(2)),
                          penggunaanMesin: a.machineType,
                          catetan: a.assignedOperator ? `Operator: ${a.assignedOperator}` : '',
                        })),
                      }))
                    }
                    className="px-3 py-1 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-900 font-semibold cursor-pointer"
                  >
                    Tarik dari Line Balancing ({sopActivities.length} Proses)
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f06Rows: [
                      ...p.f06Rows,
                      {
                        id: `mpact-${Date.now()}`,
                        actCode: `ACT-${String(p.f06Rows.length + 1).padStart(2, '0')}`,
                        activity: '',
                        satuanPengukur: 'Menit/Pcs',
                        observasiMenit: 1,
                        penggunaanMesin: 'Jarum 1',
                        catetan: '',
                      },
                    ],
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Activity
              </button>
            </div>

            <table className="w-full border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#2A1810] text-white">
                  <th className="border border-slate-400 px-2 py-2 w-24">Act Code</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Activity</th>
                  <th className="border border-slate-400 px-2 py-2 w-28">Satuan Pengukur</th>
                  <th className="border border-slate-400 px-2 py-2 w-32">Observasi (Menit)</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Penggunaan Mesin</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Catetan</th>
                  <th className="border border-slate-400 w-10 print:hidden"></th>
                </tr>
              </thead>
              <tbody>
                {draft.f06Rows.map((row) => (
                  <tr key={row.id}>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.actCode}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f06Rows: p.f06Rows.map((r) => (r.id === row.id ? { ...r, actCode: e.target.value } : r)),
                          }))
                        }
                        className="w-full font-mono font-bold text-center px-1 py-1"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.activity}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f06Rows: p.f06Rows.map((r) => (r.id === row.id ? { ...r, activity: e.target.value } : r)),
                          }))
                        }
                        className="w-full px-1.5 py-1 font-semibold"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.satuanPengukur}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f06Rows: p.f06Rows.map((r) => (r.id === row.id ? { ...r, satuanPengukur: e.target.value } : r)),
                          }))
                        }
                        className="w-full px-1.5 py-1 text-center"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="number"
                        step="0.1"
                        value={row.observasiMenit}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f06Rows: p.f06Rows.map((r) => (r.id === row.id ? { ...r, observasiMenit: Number(e.target.value) || 0 } : r)),
                          }))
                        }
                        className="w-full px-1.5 py-1 text-right font-bold"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.penggunaanMesin}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f06Rows: p.f06Rows.map((r) => (r.id === row.id ? { ...r, penggunaanMesin: e.target.value } : r)),
                          }))
                        }
                        className="w-full px-1.5 py-1"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.catetan}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f06Rows: p.f06Rows.map((r) => (r.id === row.id ? { ...r, catetan: e.target.value } : r)),
                          }))
                        }
                        className="w-full px-1.5 py-1"
                      />
                    </td>
                    <td className="border border-slate-300 text-center print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({ ...p, f06Rows: p.f06Rows.filter((r) => r.id !== row.id) }))
                        }
                        className="text-rose-500 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* FORM 07: CHECKLIST PANEL */}
        {(activeForm === 'f07_checklist_panel' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="07" title="Checklist Panel" draft={draft} />}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Pattern Maker</label>
                <input
                  value={draft.f07.patternMaker}
                  onChange={(e) => updateDraft((p) => ({ ...p, f07: { ...p.f07, patternMaker: e.target.value } }))}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Rasio</label>
                <input
                  value={draft.f07.rasio}
                  onChange={(e) => updateDraft((p) => ({ ...p, f07: { ...p.f07, rasio: e.target.value } }))}
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Bahan 1</label>
                <input
                  value={draft.f07.bahanNames[0]}
                  onChange={(e) =>
                    updateDraft((p) => {
                      const b = [...p.f07.bahanNames] as [string, string, string, string];
                      b[0] = e.target.value;
                      return { ...p, f07: { ...p.f07, bahanNames: b } };
                    })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div className="flex items-end justify-end print:hidden">
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      f07: {
                        ...p.f07,
                        rows: [
                          ...p.f07.rows,
                          { id: `pnl-${Date.now()}`, panel: '', position: '', bundels: 0, jumlah: 0, checks: createEmptySizeBoolMap() },
                        ],
                      },
                    }))
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Panel
                </button>
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#2A1810] text-white">
                  <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-10">No</th>
                  <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left">Panel</th>
                  <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left">Position</th>
                  <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Bundels</th>
                  <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Jumlah</th>
                  <th colSpan={7} className="border border-slate-400 px-2 py-1">Checklist Size</th>
                  <th rowSpan={2} className="border border-slate-400 w-9 print:hidden"></th>
                </tr>
                <tr className="bg-[#3B2014] text-white">
                  {MP_SIZES.map((s) => (
                    <th key={s} className="border border-slate-400 px-2 py-1 w-10">{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {draft.f07.rows.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="border border-slate-300 text-center font-bold">{idx + 1}</td>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.panel}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f07: { ...p.f07, rows: p.f07.rows.map((r) => (r.id === row.id ? { ...r, panel: e.target.value } : r)) },
                          }))
                        }
                        className="w-full px-1.5 py-1 font-semibold"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        value={row.position}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f07: { ...p.f07, rows: p.f07.rows.map((r) => (r.id === row.id ? { ...r, position: e.target.value } : r)) },
                          }))
                        }
                        className="w-full px-1.5 py-1"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="number"
                        value={row.bundels}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f07: { ...p.f07, rows: p.f07.rows.map((r) => (r.id === row.id ? { ...r, bundels: Number(e.target.value) || 0 } : r)) },
                          }))
                        }
                        className="w-full text-right px-1.5 py-1 font-bold"
                      />
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="number"
                        value={row.jumlah}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            f07: { ...p.f07, rows: p.f07.rows.map((r) => (r.id === row.id ? { ...r, jumlah: Number(e.target.value) || 0 } : r)) },
                          }))
                        }
                        className="w-full text-right px-1.5 py-1 font-bold"
                      />
                    </td>
                    {MP_SIZES.map((s) => (
                      <td key={s} className="border border-slate-300 text-center">
                        <input
                          type="checkbox"
                          checked={row.checks[s]}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f07: {
                                ...p.f07,
                                rows: p.f07.rows.map((r) =>
                                  r.id === row.id ? { ...r, checks: { ...r.checks, [s]: e.target.checked } } : r
                                ),
                              },
                            }))
                          }
                          className="h-3.5 w-3.5 accent-[#C7603E] cursor-pointer"
                        />
                      </td>
                    ))}
                    <td className="border border-slate-300 text-center print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({ ...p, f07: { ...p.f07, rows: p.f07.rows.filter((r) => r.id !== row.id) } }))
                        }
                        className="text-rose-500 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* FORM 08: SPESIFIKASI (SPEK | POLA | ACTUAL PER SIZE) */}
        {(activeForm === 'f08_spesifikasi_grading' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="08" title="Spesifikasi Ukur" draft={draft} />}
            <div className="flex justify-end print:hidden">
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f08: {
                      ...p.f08,
                      rows: [...p.f08.rows, { id: `spc-${Date.now()}`, deskripsi: '', sizes: createEmptySpecSizeMap() }],
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Bagian Ukur
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th rowSpan={2} className="border border-slate-400 px-2.5 py-2 text-left min-w-[160px]">DESKRIPSI UKUR</th>
                    {MP_SIZES.map((s) => (
                      <th key={s} colSpan={3} className="border border-slate-400 px-1 py-1 text-center">{s}</th>
                    ))}
                    <th rowSpan={2} className="border border-slate-400 w-8 print:hidden"></th>
                  </tr>
                  <tr className="bg-[#3B2014] text-white text-[10px]">
                    {MP_SIZES.map((s) => (
                      <React.Fragment key={s}>
                        <th className="border border-slate-400 px-1 py-1">SPEK</th>
                        <th className="border border-slate-400 px-1 py-1">POLA</th>
                        <th className="border border-slate-400 px-1 py-1">ACT</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {draft.f08.rows.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-slate-300 p-1">
                        <input
                          value={row.deskripsi}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f08: { ...p.f08, rows: p.f08.rows.map((r) => (r.id === row.id ? { ...r, deskripsi: e.target.value } : r)) },
                            }))
                          }
                          className="w-full px-1.5 py-1 font-semibold"
                        />
                      </td>
                      {MP_SIZES.map((s) => {
                        const cell = row.sizes[s];
                        const spekN = parseFloat(cell.spek);
                        const actN = parseFloat(cell.actual);
                        const warnDiff = !isNaN(spekN) && !isNaN(actN) && Math.abs(actN - spekN) > 1.5;
                        return (
                          <React.Fragment key={s}>
                            {(['spek', 'pola', 'actual'] as const).map((field) => (
                              <td key={field} className={`border border-slate-300 p-0.5 ${warnDiff && field === 'actual' ? 'bg-rose-100' : ''}`}>
                                <input
                                  value={cell[field]}
                                  onChange={(e) =>
                                    updateDraft((p) => ({
                                      ...p,
                                      f08: {
                                        ...p.f08,
                                        rows: p.f08.rows.map((r) =>
                                          r.id === row.id
                                            ? { ...r, sizes: { ...r.sizes, [s]: { ...r.sizes[s], [field]: e.target.value } } }
                                            : r
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-11 text-center px-0.5 py-1 text-[11px]"
                                />
                              </td>
                            ))}
                          </React.Fragment>
                        );
                      })}
                      <td className="border border-slate-300 text-center print:hidden">
                        <button
                          type="button"
                          onClick={() => updateDraft((p) => ({ ...p, f08: { ...p.f08, rows: p.f08.rows.filter((r) => r.id !== row.id) } }))}
                          className="text-rose-500 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Catatan Spesifikasi &amp; Toleransi</label>
              <textarea
                rows={2}
                value={draft.f08.catetan}
                onChange={(e) => updateDraft((p) => ({ ...p, f08: { ...p.f08, catetan: e.target.value } }))}
                placeholder="Catatan grading pola..."
                className="w-full rounded-xl border border-slate-300 p-2"
              />
            </div>
          </div>
        )}

        {/* FORM 09: PROGRESIF CUTTING */}
        {(activeForm === 'f09_progresif_cutting' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="09" title="Progresif Cutting" draft={draft} />}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex flex-wrap gap-2">
                <input
                  value={draft.f09.type}
                  onChange={(e) => updateDraft((p) => ({ ...p, f09: { ...p.f09, type: e.target.value } }))}
                  placeholder="Type Artikel..."
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold"
                />
                <input
                  value={draft.f09.bahan}
                  onChange={(e) => updateDraft((p) => ({ ...p, f09: { ...p.f09, bahan: e.target.value } }))}
                  placeholder="Nama Bahan Kain..."
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f09: {
                      ...p.f09,
                      rows: [
                        ...p.f09.rows,
                        { id: `cut-${Date.now()}`, namaWarna: '', kodeBahan: '', yard: 0, rasio: '', jumlahLayer: 0, hasil: createEmptySizeNumberMap(), sisaKain: 0 },
                      ],
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Baris Potong
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left">Nama Warna</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5">Kode Bahan</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-16">Yard</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-24">Rasio</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-16">Layer</th>
                    <th colSpan={8} className="border border-slate-400 px-2 py-1">Hasil Cutting (Pcs)</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Sisa Kain</th>
                    <th rowSpan={2} className="border border-slate-400 w-8 print:hidden"></th>
                  </tr>
                  <tr className="bg-[#3B2014] text-white">
                    {MP_SIZES.map((s) => (
                      <th key={s} className="border border-slate-400 px-1.5 py-1">{s}</th>
                    ))}
                    <th className="border border-slate-400 px-2 py-1 bg-orange-700">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.f09.rows.map((row) => {
                    const total = sumRecordNumbers(row.hasil);
                    return (
                      <tr key={row.id}>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.namaWarna}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f09: { ...p.f09, rows: p.f09.rows.map((r) => (r.id === row.id ? { ...r, namaWarna: e.target.value } : r)) },
                              }))
                            }
                            className="w-full px-1.5 py-1 font-semibold"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.kodeBahan}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f09: { ...p.f09, rows: p.f09.rows.map((r) => (r.id === row.id ? { ...r, kodeBahan: e.target.value } : r)) },
                              }))
                            }
                            className="w-full px-1 py-1 font-mono"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            type="number"
                            value={row.yard}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f09: { ...p.f09, rows: p.f09.rows.map((r) => (r.id === row.id ? { ...r, yard: Number(e.target.value) || 0 } : r)) },
                              }))
                            }
                            className="w-full text-right px-1 py-1"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.rasio}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f09: { ...p.f09, rows: p.f09.rows.map((r) => (r.id === row.id ? { ...r, rasio: e.target.value } : r)) },
                              }))
                            }
                            className="w-full text-center px-1 py-1"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            type="number"
                            value={row.jumlahLayer}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f09: { ...p.f09, rows: p.f09.rows.map((r) => (r.id === row.id ? { ...r, jumlahLayer: Number(e.target.value) || 0 } : r)) },
                              }))
                            }
                            className="w-full text-right px-1 py-1 font-bold"
                          />
                        </td>
                        {MP_SIZES.map((s) => (
                          <td key={s} className="border border-slate-300 p-0.5">
                            <input
                              type="number"
                              value={row.hasil[s]}
                              onChange={(e) =>
                                updateDraft((p) => ({
                                  ...p,
                                  f09: {
                                    ...p.f09,
                                    rows: p.f09.rows.map((r) =>
                                      r.id === row.id ? { ...r, hasil: { ...r.hasil, [s]: Number(e.target.value) || 0 } } : r
                                    ),
                                  },
                                }))
                              }
                              className="w-12 text-right px-1 py-1 font-semibold"
                            />
                          </td>
                        ))}
                        <td className="border border-slate-300 px-2 py-1 text-right font-bold bg-orange-50 text-orange-900">
                          {total}
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            type="number"
                            value={row.sisaKain}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f09: { ...p.f09, rows: p.f09.rows.map((r) => (r.id === row.id ? { ...r, sisaKain: Number(e.target.value) || 0 } : r)) },
                              }))
                            }
                            className="w-full text-right px-1 py-1"
                          />
                        </td>
                        <td className="border border-slate-300 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => updateDraft((p) => ({ ...p, f09: { ...p.f09, rows: p.f09.rows.filter((r) => r.id !== row.id) } }))}
                            className="text-rose-500 p-1"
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
        )}

        {/* FORM 10: RECAP PROSES CUTTING */}
        {(activeForm === 'f10_recap_cutting' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="10" title="Recap Cutting" draft={draft} />}
            <div className="flex justify-end print:hidden">
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f10: {
                      ...p.f10,
                      rows: [
                        ...p.f10.rows,
                        { id: `rec-${Date.now()}`, namaWarna: '', target: createEmptySizeNumberMap(), actual: createEmptySizeNumberMap() },
                      ],
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Warna
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-8">No</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left min-w-[130px]">Nama Warna</th>
                    {MP_SIZES.map((s) => (
                      <th key={s} colSpan={2} className="border border-slate-400 px-1 py-1 text-center">{s}</th>
                    ))}
                    <th colSpan={2} className="border border-slate-400 px-2 py-1 text-center bg-orange-700">TOTAL</th>
                    <th rowSpan={2} className="border border-slate-400 w-8 print:hidden"></th>
                  </tr>
                  <tr className="bg-[#3B2014] text-white text-[10px]">
                    {[...MP_SIZES, 'TOT'].map((s) => (
                      <React.Fragment key={s}>
                        <th className="border border-slate-400 px-1 py-1">TGT</th>
                        <th className="border border-slate-400 px-1 py-1">ACT</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {draft.f10.rows.map((row, idx) => {
                    const totT = sumRecordNumbers(row.target);
                    const totA = sumRecordNumbers(row.actual);
                    return (
                      <tr key={row.id}>
                        <td className="border border-slate-300 text-center font-bold">{idx + 1}</td>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.namaWarna}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f10: { ...p.f10, rows: p.f10.rows.map((r) => (r.id === row.id ? { ...r, namaWarna: e.target.value } : r)) },
                              }))
                            }
                            className="w-full px-1.5 py-1 font-semibold"
                          />
                        </td>
                        {MP_SIZES.map((s) => (
                          <React.Fragment key={s}>
                            <td className="border border-slate-300 p-0.5">
                              <input
                                type="number"
                                value={row.target[s]}
                                onChange={(e) =>
                                  updateDraft((p) => ({
                                    ...p,
                                    f10: {
                                      ...p.f10,
                                      rows: p.f10.rows.map((r) =>
                                        r.id === row.id ? { ...r, target: { ...r.target, [s]: Number(e.target.value) || 0 } } : r
                                      ),
                                    },
                                  }))
                                }
                                className="w-11 text-right px-1 py-1 text-[11px]"
                              />
                            </td>
                            <td className="border border-slate-300 p-0.5 bg-orange-50/30">
                              <input
                                type="number"
                                value={row.actual[s]}
                                onChange={(e) =>
                                  updateDraft((p) => ({
                                    ...p,
                                    f10: {
                                      ...p.f10,
                                      rows: p.f10.rows.map((r) =>
                                        r.id === row.id ? { ...r, actual: { ...r.actual, [s]: Number(e.target.value) || 0 } } : r
                                      ),
                                    },
                                  }))
                                }
                                className="w-11 text-right px-1 py-1 text-[11px] font-bold"
                              />
                            </td>
                          </React.Fragment>
                        ))}
                        <td className="border border-slate-300 px-1.5 py-1 text-right font-bold">{totT}</td>
                        <td className="border border-slate-300 px-1.5 py-1 text-right font-bold bg-orange-50 text-orange-900">{totA}</td>
                        <td className="border border-slate-300 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => updateDraft((p) => ({ ...p, f10: { ...p.f10, rows: p.f10.rows.filter((r) => r.id !== row.id) } }))}
                            className="text-rose-500 p-1"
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
            <textarea
              rows={2}
              value={draft.f10.catetan}
              onChange={(e) => updateDraft((p) => ({ ...p, f10: { ...p.f10, catetan: e.target.value } }))}
              placeholder="Catatan rekap proses cutting..."
              className="w-full rounded-xl border border-slate-300 p-2"
            />
          </div>
        )}

        {/* FORM 11: TARGET PER JAM */}
        {(activeForm === 'f11_target_per_jam' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="11" title="Target Per Jam" draft={draft} />}
            <div className="flex justify-end print:hidden">
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f11Rows: [
                      ...p.f11Rows,
                      { id: `tpj-${Date.now()}`, proses: '', namaOperator: '', targetPerHari: 240, targetPerJam: 24, hours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
                    ],
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Baris Operator
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-8">No</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left min-w-[140px]">Proses</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left min-w-[130px]">Nama Operator</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Target/Hari</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Target/Jam</th>
                    <th colSpan={11} className="border border-slate-400 px-2 py-1">Output Jam</th>
                    <th rowSpan={2} className="border border-slate-400 w-8 print:hidden"></th>
                  </tr>
                  <tr className="bg-[#3B2014] text-white">
                    {HOUR_COLS_F11.map((h) => (
                      <th key={h} className="border border-slate-400 px-1 py-1">{h}</th>
                    ))}
                    <th className="border border-slate-400 px-2 py-1 bg-orange-700">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.f11Rows.map((row, idx) => {
                    const rowTot = row.hours.reduce((a, b) => a + (Number(b) || 0), 0);
                    return (
                      <tr key={row.id}>
                        <td className="border border-slate-300 text-center font-bold">{idx + 1}</td>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.proses}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f11Rows: p.f11Rows.map((r) => (r.id === row.id ? { ...r, proses: e.target.value } : r)),
                              }))
                            }
                            className="w-full px-1 py-1 font-semibold"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.namaOperator}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f11Rows: p.f11Rows.map((r) => (r.id === row.id ? { ...r, namaOperator: e.target.value } : r)),
                              }))
                            }
                            className="w-full px-1 py-1"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            type="number"
                            value={row.targetPerHari}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f11Rows: p.f11Rows.map((r) => (r.id === row.id ? { ...r, targetPerHari: Number(e.target.value) || 0 } : r)),
                              }))
                            }
                            className="w-16 text-right px-1 py-1 font-bold"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            type="number"
                            value={row.targetPerJam}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f11Rows: p.f11Rows.map((r) => (r.id === row.id ? { ...r, targetPerJam: Number(e.target.value) || 0 } : r)),
                              }))
                            }
                            className="w-14 text-right px-1 py-1 font-bold"
                          />
                        </td>
                        {row.hours.map((val, hIdx) => {
                          const belowTarget = val > 0 && row.targetPerJam > 0 && val < row.targetPerJam;
                          return (
                            <td key={hIdx} className={`border border-slate-300 p-0.5 ${belowTarget ? 'bg-rose-50' : ''}`}>
                              <input
                                type="number"
                                value={val}
                                onChange={(e) =>
                                  updateDraft((p) => ({
                                    ...p,
                                    f11Rows: p.f11Rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, hours: r.hours.map((hv, j) => (j === hIdx ? Number(e.target.value) || 0 : hv)) }
                                        : r
                                    ),
                                  }))
                                }
                                className="w-10 text-right px-0.5 py-1 text-[11px]"
                              />
                            </td>
                          );
                        })}
                        <td className={`border border-slate-300 px-2 py-1 text-right font-bold ${rowTot >= row.targetPerHari && row.targetPerHari > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-orange-50 text-orange-900'}`}>
                          {rowTot}
                        </td>
                        <td className="border border-slate-300 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => updateDraft((p) => ({ ...p, f11Rows: p.f11Rows.filter((r) => r.id !== row.id) }))}
                            className="text-rose-500 p-1"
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
        )}

        {/* FORM 12: KEBUTUHAN KELENGKAPAN & ACCESSORIES */}
        {(activeForm === 'f12_kebutuhan_accessories' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="12" title="Kebutuhan Aksesoris" draft={draft} />}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex flex-wrap gap-3">
                <div>
                  <label className="font-semibold text-slate-500 mr-1.5">QTY Produksi:</label>
                  <input
                    type="number"
                    value={draft.f12.qtyProduksi}
                    onChange={(e) => updateDraft((p) => ({ ...p, f12: { ...p.f12, qtyProduksi: Number(e.target.value) || 0 } }))}
                    className="w-24 rounded border border-slate-300 bg-white px-2 py-1 font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-500 mr-1.5">Tanggal Diterima:</label>
                  <input
                    type="date"
                    value={draft.f12.tanggalDiterima}
                    onChange={(e) => updateDraft((p) => ({ ...p, f12: { ...p.f12, tanggalDiterima: e.target.value } }))}
                    className="rounded border border-slate-300 bg-white px-2 py-1"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f12: {
                      ...p.f12,
                      rows: [...p.f12.rows, { id: `acc-${Date.now()}`, namaKelengkapan: '', kebutuhan: p.f12.qtyProduksi, actual: 0, stokGudang: 0, keterangan: '' }],
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Aksesoris
              </button>
            </div>

            <table className="w-full border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#2A1810] text-white">
                  <th className="border border-slate-400 px-2 py-2 w-10">No</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Nama Kelengkapan &amp; Accessories</th>
                  <th className="border border-slate-400 px-2 py-2 w-24">Kebutuhan</th>
                  <th className="border border-slate-400 px-2 py-2 w-24">Actual</th>
                  <th className="border border-slate-400 px-2 py-2 w-24">Stok Gudang</th>
                  <th className="border border-slate-400 px-2 py-2 w-24">Status</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Keterangan</th>
                  <th className="border border-slate-400 w-8 print:hidden"></th>
                </tr>
              </thead>
              <tbody>
                {draft.f12.rows.map((row, idx) => {
                  const diff = (Number(row.actual) || 0) + (Number(row.stokGudang) || 0) - (Number(row.kebutuhan) || 0);
                  return (
                    <tr key={row.id}>
                      <td className="border border-slate-300 text-center font-bold">{idx + 1}.</td>
                      <td className="border border-slate-300 p-1">
                        <input
                          value={row.namaKelengkapan}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f12: { ...p.f12, rows: p.f12.rows.map((r) => (r.id === row.id ? { ...r, namaKelengkapan: e.target.value } : r)) },
                            }))
                          }
                          className="w-full px-1.5 py-1 font-semibold"
                        />
                      </td>
                      {(['kebutuhan', 'actual', 'stokGudang'] as const).map((field) => (
                        <td key={field} className="border border-slate-300 p-1">
                          <input
                            type="number"
                            value={row[field]}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f12: { ...p.f12, rows: p.f12.rows.map((r) => (r.id === row.id ? { ...r, [field]: Number(e.target.value) || 0 } : r)) },
                              }))
                            }
                            className="w-full text-right px-1.5 py-1 font-bold"
                          />
                        </td>
                      ))}
                      <td className="border border-slate-300 text-center font-bold">
                        <span className={`px-2 py-0.5 rounded text-[11px] ${diff >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {diff >= 0 ? `Cukup (+${diff})` : `Kurang (${diff})`}
                        </span>
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          value={row.keterangan}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f12: { ...p.f12, rows: p.f12.rows.map((r) => (r.id === row.id ? { ...r, keterangan: e.target.value } : r)) },
                            }))
                          }
                          className="w-full px-1.5 py-1"
                        />
                      </td>
                      <td className="border border-slate-300 text-center print:hidden">
                        <button
                          type="button"
                          onClick={() => updateDraft((p) => ({ ...p, f12: { ...p.f12, rows: p.f12.rows.filter((r) => r.id !== row.id) } }))}
                          className="text-rose-500 p-1"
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
        )}

        {/* FORM 13: DATA LOADING DAN CONTROL ACCESORIES */}
        {(activeForm === 'f13_loading_accessories' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="13" title="Loading & Control Acc" draft={draft} />}
            <div className="flex justify-between items-center print:hidden">
              <span className="text-slate-600">
                Total Qty Loading: <b className="text-orange-900">{draft.f13.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0)} Pcs</b>
              </span>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f13: {
                      ...p.f13,
                      rows: [
                        ...p.f13.rows,
                        { id: `ld-${Date.now()}`, colorSeri: `B.${p.f13.rows.length + 1}`, noUrut: p.f13.rows.length + 1, bundelSize: 'M', qty: 0, accChecks: p.f13.accHeaders.map(() => false) },
                      ],
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Bundel
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Color Seri</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-12">No</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-24">Bundel Size</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 w-20">Qty</th>
                    <th colSpan={draft.f13.accHeaders.length} className="border border-slate-400 px-2 py-1">Ceklist Accesories</th>
                    <th rowSpan={2} className="border border-slate-400 w-8 print:hidden"></th>
                  </tr>
                  <tr className="bg-[#3B2014] text-white">
                    {draft.f13.accHeaders.map((hdr, hIdx) => (
                      <th key={hIdx} className="border border-slate-400 p-0.5">
                        <input
                          value={hdr}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f13: { ...p.f13, accHeaders: p.f13.accHeaders.map((x, j) => (j === hIdx ? e.target.value : x)) },
                            }))
                          }
                          className="w-16 bg-transparent text-center text-[11px] font-semibold text-white focus:bg-white/10 rounded px-1"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {draft.f13.rows.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-slate-300 p-1">
                        <input
                          value={row.colorSeri}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f13: { ...p.f13, rows: p.f13.rows.map((r) => (r.id === row.id ? { ...r, colorSeri: e.target.value } : r)) },
                            }))
                          }
                          className="w-full text-center font-bold"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="number"
                          value={row.noUrut}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f13: { ...p.f13, rows: p.f13.rows.map((r) => (r.id === row.id ? { ...r, noUrut: Number(e.target.value) || 0 } : r)) },
                            }))
                          }
                          className="w-full text-center"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          value={row.bundelSize}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f13: { ...p.f13, rows: p.f13.rows.map((r) => (r.id === row.id ? { ...r, bundelSize: e.target.value } : r)) },
                            }))
                          }
                          className="w-full text-center font-semibold"
                        />
                      </td>
                      <td className="border border-slate-300 p-1">
                        <input
                          type="number"
                          value={row.qty}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              f13: { ...p.f13, rows: p.f13.rows.map((r) => (r.id === row.id ? { ...r, qty: Number(e.target.value) || 0 } : r)) },
                            }))
                          }
                          className="w-full text-right font-bold px-1"
                        />
                      </td>
                      {row.accChecks.map((checked, cIdx) => (
                        <td key={cIdx} className="border border-slate-300 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f13: {
                                  ...p.f13,
                                  rows: p.f13.rows.map((r) =>
                                    r.id === row.id
                                      ? { ...r, accChecks: r.accChecks.map((cv, j) => (j === cIdx ? e.target.checked : cv)) }
                                      : r
                                  ),
                                },
                              }))
                            }
                            className="h-3.5 w-3.5 accent-[#C7603E] cursor-pointer"
                          />
                        </td>
                      ))}
                      <td className="border border-slate-300 text-center print:hidden">
                        <button
                          type="button"
                          onClick={() => updateDraft((p) => ({ ...p, f13: { ...p.f13, rows: p.f13.rows.filter((r) => r.id !== row.id) } }))}
                          className="text-rose-500 p-1"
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
        )}

        {/* FORM 14: QC PERBAIKAN / REWORK PER JAM */}
        {(activeForm === 'f14_qc_perbaikan' || printAllMode) && (
          <div className="space-y-3 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="14" title="QC Perbaikan / Jam" draft={draft} />}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex flex-wrap gap-3">
                <div>
                  <label className="font-semibold text-slate-500 mr-1.5">Hari &amp; Tanggal:</label>
                  <input
                    type="date"
                    value={draft.f14.hariTanggal}
                    onChange={(e) => updateDraft((p) => ({ ...p, f14: { ...p.f14, hariTanggal: e.target.value } }))}
                    className="rounded border border-slate-300 bg-white px-2 py-1"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-500 mr-1.5">Nama QC:</label>
                  <input
                    value={draft.f14.namaQc}
                    onChange={(e) => updateDraft((p) => ({ ...p, f14: { ...p.f14, namaQc: e.target.value } }))}
                    className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    f14: {
                      ...p.f14,
                      rows: [...p.f14.rows, { id: `qcr-${Date.now()}`, operator: '', keterangan: '', hours: [0, 0, 0, 0, 0, 0, 0, 0, 0] }],
                    },
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer print:hidden"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Operator
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left min-w-[130px]">Operator</th>
                    <th rowSpan={2} className="border border-slate-400 px-2 py-1.5 text-left min-w-[180px]">Keterangan / Category Perbaikan</th>
                    <th colSpan={10} className="border border-slate-400 px-2 py-1">Jam Perbaikan QC</th>
                    <th rowSpan={2} className="border border-slate-400 w-8 print:hidden"></th>
                  </tr>
                  <tr className="bg-[#3B2014] text-white">
                    {HOUR_COLS_F14.map((h) => (
                      <th key={h} className="border border-slate-400 px-1 py-1 text-[11px]">{h}</th>
                    ))}
                    <th className="border border-slate-400 px-2 py-1 bg-rose-700">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.f14.rows.map((row) => {
                    const tot = row.hours.reduce((a, b) => a + (Number(b) || 0), 0);
                    return (
                      <tr key={row.id}>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.operator}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f14: { ...p.f14, rows: p.f14.rows.map((r) => (r.id === row.id ? { ...r, operator: e.target.value } : r)) },
                              }))
                            }
                            className="w-full px-1.5 py-1 font-semibold"
                          />
                        </td>
                        <td className="border border-slate-300 p-1">
                          <input
                            value={row.keterangan}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                f14: { ...p.f14, rows: p.f14.rows.map((r) => (r.id === row.id ? { ...r, keterangan: e.target.value } : r)) },
                              }))
                            }
                            className="w-full px-1.5 py-1"
                          />
                        </td>
                        {row.hours.map((val, hIdx) => (
                          <td key={hIdx} className={`border border-slate-300 p-0.5 ${val >= 3 ? 'bg-rose-100' : ''}`}>
                            <input
                              type="number"
                              value={val}
                              onChange={(e) =>
                                updateDraft((p) => ({
                                  ...p,
                                  f14: {
                                    ...p.f14,
                                    rows: p.f14.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, hours: r.hours.map((hv, j) => (j === hIdx ? Number(e.target.value) || 0 : hv)) }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              className="w-11 text-right px-1 py-1"
                            />
                          </td>
                        ))}
                        <td className={`border border-slate-300 px-2 py-1 text-right font-bold ${tot >= 3 ? 'bg-rose-100 text-rose-800' : 'bg-slate-50 text-slate-800'}`}>
                          {tot}
                        </td>
                        <td className="border border-slate-300 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => updateDraft((p) => ({ ...p, f14: { ...p.f14, rows: p.f14.rows.filter((r) => r.id !== row.id) } }))}
                            className="text-rose-500 p-1"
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
        )}

        {/* FORM 15 (HASIL AKHIR): RINGKASAN EKSEKUTIF & DOWNLOAD SEMUA HALAMAN */}
        {(activeForm === 'hasil_akhir' || printAllMode) && (
          <div className="space-y-5 text-xs mp-print-page">
            {printAllMode && <PrintSheetBanner code="FINAL" title="Hasil Akhir & Rekapitulasi 14 Form" draft={draft} />}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className={`rounded-xl border p-3.5 ${verifiedCount === 14 ? 'bg-emerald-50 border-emerald-300' : 'bg-orange-50 border-orange-200'}`}>
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Status Kelengkapan</span>
                <span className={`text-xl font-black mt-0.5 block ${verifiedCount === 14 ? 'text-emerald-700' : 'text-orange-800'}`}>
                  {verifiedCount} / 14 Bagian
                </span>
                <span className="text-[11px] text-slate-600 block mt-0.5">
                  {verifiedCount === 14 ? 'Semua formulir terverifikasi siap produksi' : 'Lanjutkan verifikasi tiap form'}
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Nilai Kontrak CMT (F02)</span>
                <span className="text-lg font-black text-slate-900 mt-0.5 block">{formatRupiah(f02TotalValue)}</span>
                <span className="text-[11px] text-slate-600 block mt-0.5">{draft.f02.jobs.length} pekerjaan terdaftar</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Cutting &amp; Output Jam</span>
                <span className="text-lg font-black text-slate-900 mt-0.5 block">
                  {f10TotalActual.toLocaleString('id-ID')} / {f10TotalTarget.toLocaleString('id-ID')} Pcs
                </span>
                <span className="text-[11px] text-slate-600 block mt-0.5">
                  Progresif Cut: {f09TotalCut.toLocaleString('id-ID')} • Output Jam: {f11TotalOutput.toLocaleString('id-ID')} Pcs
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">Aksesoris &amp; QC Rework</span>
                <span className="text-lg font-black text-slate-900 mt-0.5 block">
                  {f14TotalRework.toLocaleString('id-ID')} Pcs Rework
                </span>
                <span className="text-[11px] text-slate-600 block mt-0.5">
                  {f12KurangCount > 0 ? `${f12KurangCount} aksesoris masih kurang` : 'Semua stok aksesoris cukup'}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-[#2A1810] text-white">
                    <th className="border border-slate-400 px-2.5 py-2 w-12 text-center">No</th>
                    <th className="border border-slate-400 px-3 py-2 text-left">Bagian Formulir</th>
                    <th className="border border-slate-400 px-3 py-2 text-left">Ringkasan Data Terisi</th>
                    <th className="border border-slate-400 px-3 py-2 text-center w-36">Status</th>
                    <th className="border border-slate-400 px-2.5 py-2 text-center w-28 print:hidden">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {MASS_PRODUCTION_FORM_META.map((m) => {
                    const isDone = verifiedSet.has(m.id);
                    let summaryText = '';
                    if (m.id === 'f01_ceklist_persiapan') summaryText = `${f01CompletedCount} / ${draft.f01Rows.length} item persiapan dicentang`;
                    else if (m.id === 'f02_perjanjian_cmt') summaryText = `${draft.f02.jobs.length} job CMT • Total ${formatRupiah(f02TotalValue)}`;
                    else if (m.id === 'f03_color_sample') summaryText = `${f03FilledSlots} slot warna & kode bahan terisi`;
                    else if (m.id === 'f04_pengujian_kain') summaryText = `Kesimpulan: ${draft.f04.kesimpulan || '-'}`;
                    else if (m.id === 'f05_layout_progres') summaryText = `Target ${draft.f05.target || '-'} • ${f05TotalMenpower} Manpower • ${draft.f05.machines.filter(Boolean).length} Mesin`;
                    else if (m.id === 'f06_activity_list') summaryText = `${draft.f06Rows.length} proses • Total ${f06TotalMinutes.toFixed(1)} menit`;
                    else if (m.id === 'f07_checklist_panel') summaryText = `${draft.f07.rows.length} panel pola (${draft.f07.patternMaker || '-'})`;
                    else if (m.id === 'f08_spesifikasi_grading') summaryText = `${draft.f08.rows.length} titik ukur size grading`;
                    else if (m.id === 'f09_progresif_cutting') summaryText = `Total potong ${f09TotalCut.toLocaleString('id-ID')} pcs`;
                    else if (m.id === 'f10_recap_cutting') summaryText = `Actual ${f10TotalActual.toLocaleString('id-ID')} vs Target ${f10TotalTarget.toLocaleString('id-ID')} pcs`;
                    else if (m.id === 'f11_target_per_jam') summaryText = `${draft.f11Rows.length} operator • Total ${f11TotalOutput.toLocaleString('id-ID')} pcs`;
                    else if (m.id === 'f12_kebutuhan_accessories') summaryText = `${draft.f12.rows.length} item (${f12KurangCount} kurang)`;
                    else if (m.id === 'f13_loading_accessories') summaryText = `${draft.f13.rows.length} bundel • Total ${f13TotalQty.toLocaleString('id-ID')} pcs`;
                    else if (m.id === 'f14_qc_perbaikan') summaryText = `${draft.f14.rows.length} operator • Total ${f14TotalRework.toLocaleString('id-ID')} rework`;

                    return (
                      <tr key={m.id} className={isDone ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                        <td className="border border-slate-300 px-2 py-1.5 text-center font-mono font-bold">{m.code}</td>
                        <td className="border border-slate-300 px-3 py-1.5 font-semibold text-slate-900">{m.title}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-slate-700">{summaryText}</td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isDone ? '✓ Sudah Benar' : 'Belum Ditandai'}
                          </span>
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => setActiveForm(m.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#2A1810] hover:bg-[#3B2014] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Buka / Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Download &amp; Cetak Dossier Lengkap (Semua 14 Halaman)</h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pilih &ldquo;Save as PDF&rdquo; pada dialog cetak untuk menyimpan seluruh 14 formulir + ringkasan akhir dalam 1 file PDF.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportAllCsv}
                  className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  <span>Download Rekap Lengkap (.CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintAllPages}
                  className="h-10 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Download Semua Halaman (PDF)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SEQUENTIAL WIZARD STEPPER FOOTER */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={activeForm === 'f01_ceklist_persiapan'}
            onClick={handlePrevStep}
            className="h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Sebelumnya</span>
          </button>
          <div className="text-xs">
            <span className="font-bold text-slate-900 block">
              {activeForm === 'hasil_akhir'
                ? `Hasil Akhir (${verifiedCount}/14 Bagian Terverifikasi)`
                : `Bagian ${activeIndex + 1} dari 14: ${activeMeta.title}`}
            </span>
            <span className="text-[11px] text-slate-500">
              {activeForm === 'hasil_akhir'
                ? 'Silakan download seluruh halaman PDF atau kembali ke bagian tertentu untuk revisi'
                : 'Pastikan data bagian ini sudah benar sebelum lanjut ke bagian berikutnya'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeForm !== 'hasil_akhir' ? (
            <>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={verifiedSet.has(activeForm)}
                  onChange={(e) => toggleFormVerified(activeForm, e.target.checked)}
                  className="h-4 w-4 accent-emerald-600 cursor-pointer"
                />
                <span>Tandai Sudah Benar</span>
              </label>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleVerifyAndNext}
                className="h-10 px-4 rounded-xl bg-[#2A1810] hover:bg-[#3B2014] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Check className="h-4 w-4 text-emerald-400" />
                <span>
                  {activeIndex === MASS_PRODUCTION_FORM_META.length - 1
                    ? 'Sudah Benar, Simpan & Lihat Hasil Akhir'
                    : 'Sudah Benar, Simpan & Lanjut'}
                </span>
                <ArrowRight className="h-4 w-4 text-orange-300" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handlePrintAllPages}
              className="h-10 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Download / Cetak Semua Halaman (14 PDF)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
