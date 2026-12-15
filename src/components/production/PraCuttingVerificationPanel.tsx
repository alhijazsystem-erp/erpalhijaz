'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Layers,
  Palette,
  Ruler,
  Plus,
  Printer,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import { GarmentSopOrder, PraCuttingCheckRecord } from '@/lib/garmentSopTypes';

interface PraCuttingVerificationPanelProps {
  selectedOrder: GarmentSopOrder;
  record: PraCuttingCheckRecord;
  onPatchRecord: (patch: Partial<PraCuttingCheckRecord>, notice?: string) => void;
  readOnlySummary?: boolean;
}

const COMMON_PANELS = [
  'Badan Depan',
  'Badan Belakang',
  'Lengan Kiri & Kanan',
  'Kerah / Daun Kerah',
  'Manset Lengan',
  'Plaket Kancing',
  'Saku Tempel / Bobok',
  'Furing / Lapisan',
  'Tali Pinggang / Sabuk',
];

const COMMON_COLORS = [
  { name: 'Jet Black', hex: '#1E293B' },
  { name: 'Broken White', hex: '#F8FAFC' },
  { name: 'Emerald Green', hex: '#047857' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Espresso Brown', hex: '#2A1810' },
  { name: 'Terracotta', hex: '#C7603E' },
  { name: 'Dusty Rose', hex: '#BE185D' },
  { name: 'Cream Milo', hex: '#D6C7BE' },
];

export const PraCuttingVerificationPanel: React.FC<PraCuttingVerificationPanelProps> = ({
  selectedOrder,
  record,
  onPatchRecord,
  readOnlySummary = false,
}) => {
  const [customPanelInput, setCustomPanelInput] = useState('');
  const [customColorInput, setCustomColorInput] = useState('');
  const [sizeInput, setSizeInput] = useState({ size: 'M', qty: 50, ld: '104', pb: '138' });

  const currentPanels = useMemo(
    () =>
      (record.panelListText || '')
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [record.panelListText]
  );

  const currentColors = useMemo(
    () =>
      (record.colorVariants || '')
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [record.colorVariants]
  );

  const togglePanelChip = (panelName: string) => {
    if (readOnlySummary) return;
    const exists = currentPanels.some((p) => p.toLowerCase() === panelName.toLowerCase());
    const next = exists
      ? currentPanels.filter((p) => p.toLowerCase() !== panelName.toLowerCase())
      : [...currentPanels, panelName];
    onPatchRecord({ panelListText: next.join(', ') }, 'Daftar kelengkapan panel diperbarui');
  };

  const handleAddCustomPanel = () => {
    const val = customPanelInput.trim();
    if (!val || readOnlySummary) return;
    if (!currentPanels.some((p) => p.toLowerCase() === val.toLowerCase())) {
      onPatchRecord({ panelListText: [...currentPanels, val].join(', ') }, `Panel "${val}" ditambahkan`);
    }
    setCustomPanelInput('');
  };

  const toggleColorChip = (colorName: string) => {
    if (readOnlySummary) return;
    const exists = currentColors.some((c) => c.toLowerCase() === colorName.toLowerCase());
    const next = exists
      ? currentColors.filter((c) => c.toLowerCase() !== colorName.toLowerCase())
      : [...currentColors, colorName];
    onPatchRecord({ colorVariants: next.join(', ') }, 'Form Color Sample diperbarui');
  };

  const handleAddCustomColor = () => {
    const val = customColorInput.trim();
    if (!val || readOnlySummary) return;
    if (!currentColors.some((c) => c.toLowerCase() === val.toLowerCase())) {
      onPatchRecord({ colorVariants: [...currentColors, val].join(', ') }, `Warna "${val}" ditambahkan`);
    }
    setCustomColorInput('');
  };

  const handleAppendSizeSpec = () => {
    if (readOnlySummary) return;
    const line = `${sizeInput.size}: ${sizeInput.qty} pcs (LD ${sizeInput.ld}cm / PB ${sizeInput.pb}cm)`;
    const existing = (record.sizePackSpec || '').trim();
    const nextSpec = existing ? `${existing}\n${line}` : line;
    onPatchRecord({ sizePackSpec: nextSpec }, `Spesifikasi size ${sizeInput.size} ditambahkan`);
  };

  const isBlocked = record.shortageSeverity === 'MAJOR_BUYER' || !record.patternSpreadChecked;

  if (readOnlySummary) {
    return (
      <div
        className={`rounded-2xl border p-4 space-y-3 ${
          record.shortageSeverity === 'MAJOR_BUYER'
            ? 'bg-rose-50 border-rose-300'
            : record.patternSpreadChecked
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-amber-50 border-amber-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {record.shortageSeverity === 'MAJOR_BUYER' ? (
              <ShieldAlert className="h-5 w-5 text-rose-600" />
            ) : record.patternSpreadChecked ? (
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            )}
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                Hasil Verifikasi Pra-Cutting Admin Produksi — {selectedOrder.code}
              </h3>
              <p className="text-[11px] text-slate-600">
                {record.shortageSeverity === 'MAJOR_BUYER'
                  ? 'HOLD GELAR KAIN: Ditemukan kekurangan panel MAYOR dari Buyer!'
                  : record.patternSpreadChecked
                    ? 'Pola & kelengkapan panel terverifikasi — Siap gelar kain di meja potong.'
                    : 'Menunggu verifikasi pola & kelengkapan panel oleh Admin Produksi sebelum kain digelar.'}
              </p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
              record.shortageSeverity === 'LENGKAP'
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : record.shortageSeverity === 'MINOR_INTERNAL'
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-rose-100 text-rose-800 border-rose-300'
            }`}
          >
            Status Panel: {record.shortageSeverity.replace('_', ' ')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-white/80 rounded-xl p-3 border border-slate-200/80">
          <div>
            <span className="font-bold text-slate-500 block mb-0.5">Kelengkapan Panel:</span>
            <p className="font-semibold text-slate-800">{record.panelListText || 'Belum diisi'}</p>
          </div>
          <div>
            <span className="font-bold text-slate-500 block mb-0.5">Color Sample:</span>
            <p className="font-semibold text-slate-800">{record.colorVariants || 'Belum diisi'}</p>
          </div>
          <div>
            <span className="font-bold text-slate-500 block mb-0.5">Spesifikasi Size Pack:</span>
            <p className="font-semibold text-slate-800 whitespace-pre-line">
              {record.sizePackSpec || 'Belum diisi'}
            </p>
          </div>
        </div>
        {record.shortageResolution && (
          <p className="text-xs text-slate-700">
            <span className="font-bold">Catatan Kekurangan / Resolusi:</span> {record.shortageResolution}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner Gatekeeper Pra-Cutting */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
          record.shortageSeverity === 'MAJOR_BUYER'
            ? 'bg-rose-50 border-rose-300'
            : record.patternSpreadChecked
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-amber-50/70 border-amber-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
              record.shortageSeverity === 'MAJOR_BUYER'
                ? 'bg-rose-100 text-rose-700'
                : record.patternSpreadChecked
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
            }`}
          >
            {record.shortageSeverity === 'MAJOR_BUYER' ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <ClipboardCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                Pra-Cutting Gatekeeper • {selectedOrder.code}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  isBlocked ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {record.shortageSeverity === 'MAJOR_BUYER'
                  ? 'HOLD: Kekurangan Mayor'
                  : record.patternSpreadChecked
                    ? 'Siap Gelar Kain (Cutting)'
                    : 'Belum Verifikasi Pola'}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
              Verifikasi Pola &amp; Deteksi Kekurangan Panel Sebelum Kain Digelar
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Terhubung langsung ke stasiun <strong>SPV Cutting</strong>, <strong>Loading</strong>, dan{' '}
              <strong>Production List</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() =>
              onPatchRecord(
                { patternSpreadChecked: !record.patternSpreadChecked },
                !record.patternSpreadChecked
                  ? 'Pola terverifikasi siap digelar oleh SPV Cutting.'
                  : 'Verifikasi pola dibatalkan.'
              )
            }
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
              record.patternSpreadChecked
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {record.patternSpreadChecked ? 'Pola Terverifikasi ✓' : 'Klik Verifikasi Pola'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Cetak Form Pra-Cutting
          </button>
        </div>
      </div>

      {/* 3 FORM DIGITAL UTAMA PRA-CUTTING */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* FORM 1: FORM KELENGKAPAN PANEL & DETEKSI KEKURANGAN */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Layers className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">1. Form Kelengkapan Panel</h4>
              <p className="text-[11px] text-slate-500">Klik panel pola yang tersedia &amp; deteksi kekurangan</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {COMMON_PANELS.map((panel) => {
              const selected = currentPanels.some((p) => p.toLowerCase() === panel.toLowerCase());
              return (
                <button
                  key={panel}
                  type="button"
                  onClick={() => togglePanelChip(panel)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    selected
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300'
                  }`}
                >
                  {selected ? '✓ ' : '+ '}
                  {panel}
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={customPanelInput}
              onChange={(e) => setCustomPanelInput(e.target.value)}
              placeholder="Tambah panel lain..."
              className="erp-input text-xs py-2"
            />
            <button
              type="button"
              onClick={handleAddCustomPanel}
              className="px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Daftar Panel Terverifikasi
            </label>
            <textarea
              rows={2}
              value={record.panelListText}
              onChange={(e) => onPatchRecord({ panelListText: e.target.value })}
              placeholder="Contoh: Badan Depan, Badan Belakang, Lengan, Kerah, Manset..."
              className="erp-input text-xs"
            />
          </div>

          {/* Deteksi Kekurangan Panel */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-[11px] font-bold text-slate-800 uppercase tracking-wider">
              Deteksi Kekurangan Panel
            </label>
            <select
              value={record.shortageSeverity}
              onChange={(e) =>
                onPatchRecord(
                  { shortageSeverity: e.target.value as PraCuttingCheckRecord['shortageSeverity'] },
                  'Status deteksi kekurangan panel diperbarui'
                )
              }
              className={`erp-input text-xs font-bold ${
                record.shortageSeverity === 'MAJOR_BUYER'
                  ? 'border-rose-400 bg-rose-50 text-rose-800'
                  : record.shortageSeverity === 'MINOR_INTERNAL'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-emerald-300 bg-emerald-50/50 text-emerald-800'
              }`}
            >
              <option value="LENGKAP">LENGKAP — Semua Panel &amp; Kain Siap Gelar</option>
              <option value="MINOR_INTERNAL">MINOR INTERNAL — Bisa Diselesaikan Internal</option>
              <option value="MAJOR_BUYER">MAJOR BUYER — Hold Gelar Kain / Konfirmasi Buyer</option>
            </select>
            <input
              type="text"
              value={record.shortageResolution}
              onChange={(e) => onPatchRecord({ shortageResolution: e.target.value })}
              placeholder="Catatan kekurangan / solusi panel..."
              className="erp-input text-xs"
            />
          </div>
        </div>

        {/* FORM 2: FORM COLOR SAMPLE */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Palette className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">2. Form Color Sample</h4>
              <p className="text-[11px] text-slate-500">Varian warna &amp; standar swatch sebelum potong</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {COMMON_COLORS.map((clr) => {
              const selected = currentColors.some((c) => c.toLowerCase() === clr.name.toLowerCase());
              return (
                <button
                  key={clr.name}
                  type="button"
                  onClick={() => toggleColorChip(clr.name)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#2A1810] text-white border-[#2A1810]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-slate-300 shrink-0"
                    style={{ backgroundColor: clr.hex }}
                  />
                  <span className="truncate">{clr.name}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={customColorInput}
              onChange={(e) => setCustomColorInput(e.target.value)}
              placeholder="Tambah varian warna / kode kain..."
              className="erp-input text-xs py-2"
            />
            <button
              type="button"
              onClick={handleAddCustomColor}
              className="px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Daftar Varian Warna (Color Sample)
            </label>
            <textarea
              rows={3}
              value={record.colorVariants}
              onChange={(e) => onPatchRecord({ colorVariants: e.target.value })}
              placeholder="Contoh: Emerald Green (Batch A), Jet Black (Batch B), Cream..."
              className="erp-input text-xs"
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs">
            <span className="font-semibold text-slate-800">Shading / Warna Kain Sesuai Sample</span>
            <input
              type="checkbox"
              checked={record.fabricColorQtyMatch}
              onChange={(e) =>
                onPatchRecord({ fabricColorQtyMatch: e.target.checked }, 'Kesesuaian warna kain diperbarui')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>
        </div>

        {/* FORM 3: FORM SPESIFIKASI (SIZE PACK) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Ruler className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">3. Form Spesifikasi (Size Pack)</h4>
              <p className="text-[11px] text-slate-500">Breakdown rasio size &amp; ukuran standar (LD / PB)</p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1.5 items-end bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <div className="col-span-3">
              <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Size</label>
              <select
                value={sizeInput.size}
                onChange={(e) => setSizeInput({ ...sizeInput, size: e.target.value })}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white"
              >
                {['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'All Size'].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-3">
              <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Qty</label>
              <input
                type="number"
                min={1}
                value={sizeInput.qty}
                onChange={(e) => setSizeInput({ ...sizeInput, qty: Number(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">LD</label>
              <input
                type="text"
                value={sizeInput.ld}
                onChange={(e) => setSizeInput({ ...sizeInput, ld: e.target.value })}
                className="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">PB</label>
              <input
                type="text"
                value={sizeInput.pb}
                onChange={(e) => setSizeInput({ ...sizeInput, pb: e.target.value })}
                className="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
              />
            </div>
            <div className="col-span-2">
              <button
                type="button"
                onClick={handleAppendSizeSpec}
                className="w-full py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                title="Tambah baris size"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Rincian Size Pack &amp; Toleransi Ukuran
            </label>
            <textarea
              rows={5}
              value={record.sizePackSpec}
              onChange={(e) => onPatchRecord({ sizePackSpec: e.target.value })}
              placeholder={'S: 50 pcs (LD 100cm / PB 135cm)\nM: 150 pcs (LD 104cm / PB 138cm)\nL: 200 pcs...'}
              className="erp-input text-xs font-mono"
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs">
            <span className="font-semibold text-slate-800">Marker Size Pack Sudah Dicetak</span>
            <input
              type="checkbox"
              checked={record.markerPrintedAndComplete}
              onChange={(e) =>
                onPatchRecord({ markerPrintedAndComplete: e.target.checked }, 'Status marker size pack diperbarui')
              }
              className="h-4 w-4 accent-orange-600"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
