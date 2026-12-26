'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Save,
  Printer,
  Plus,
  Trash2,
  Lock,
  Unlock,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  FileText,
  Layers,
  Wallet,
  ClipboardCheck,
  Send,
} from 'lucide-react';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';
import { QuotationWaitingListItem } from '@/lib/commercialMasterTypes';
import {
  ColorSizeMatrixRow,
  CommercialFixOrderRecord,
  createInitialCommercialFixOrder,
} from '@/lib/commercialFixOrderTypes';
import { formatRupiah } from '@/lib/utils';

type FixOrderTab = 1 | 2 | 3 | 4;

interface FixOrderModalProps {
  order: GarmentSopOrder;
  record?: CommercialFixOrderRecord;
  sourceQuotation?: QuotationWaitingListItem;
  initialTab?: FixOrderTab;
  isSaving?: boolean;
  isOwnerOrAdmin?: boolean;
  onClose: () => void;
  onSave: (nextRec: CommercialFixOrderRecord, notice: string) => void;
}

const BASE_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

export const FixOrderModal: React.FC<FixOrderModalProps> = ({
  order,
  record,
  sourceQuotation,
  initialTab = 1,
  isSaving = false,
  isOwnerOrAdmin = false,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = useState<FixOrderTab>(initialTab);
  const buildMergedDraft = () => {
    const base = record ? { ...record } : createInitialCommercialFixOrder(order);
    if (sourceQuotation) {
      const agreedPrice =
        Number(sourceQuotation.ownerRevisedPrice || sourceQuotation.unitPrice) || base.priceCmtOrSample;
      return {
        ...base,
        quotationRefNo: sourceQuotation.quotationNo || base.quotationRefNo,
        buyerPhone: sourceQuotation.buyerPhone || base.buyerPhone,
        brandName: sourceQuotation.brandName || base.brandName || sourceQuotation.buyerName,
        priceCmtOrSample: agreedPrice,
        datelineMassalOrSample:
          sourceQuotation.targetDeliveryDate || base.datelineMassalOrSample || order.dueDate,
      };
    }
    return base;
  };
  const [draft, setDraft] = useState<CommercialFixOrderRecord>(buildMergedDraft);
  const [newSizeInput, setNewSizeInput] = useState('');
  const [companyInfo, setCompanyInfo] = useState({
    name: 'CV. ALHIJAZ BERKAH BERSAMA',
    address: 'Bojong, Kec. Karangtengah, Kabupaten Cianjur, Jawa Barat 43281',
  });
  const printAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(buildMergedDraft());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, record, sourceQuotation]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json?.data) {
          setCompanyInfo({
            name: json.data.companyName || 'CV. ALHIJAZ BERKAH BERSAMA',
            address:
              json.data.companyAddress ||
              'Bojong, Kec. Karangtengah, Kabupaten Cianjur, Jawa Barat 43281',
          });
        }
      })
      .catch(() => {});
  }, []);

  const isLocked = draft.offerStatus === 'PENAWARAN_FIX';

  const customSizes = useMemo(() => draft.customSizeLabels || [], [draft.customSizeLabels]);
  const matrixRows: ColorSizeMatrixRow[] = useMemo(
    () => draft.colorSizeMatrix || [],
    [draft.colorSizeMatrix]
  );

  const rowTotal = (row: ColorSizeMatrixRow) => {
    const baseSum =
      (Number(row.S) || 0) +
      (Number(row.M) || 0) +
      (Number(row.L) || 0) +
      (Number(row.XL) || 0) +
      (Number(row.XXL) || 0);
    const customSum = customSizes.reduce(
      (s, lbl) => s + (Number(row.customSizes?.[lbl]) || 0),
      0
    );
    return baseSum + customSum;
  };

  const matrixGrandTotal = useMemo(
    () => matrixRows.reduce((sum, r) => sum + rowTotal(r), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matrixRows, customSizes]
  );

  const targetQtyTotal = useMemo(() => {
    if (matrixGrandTotal > 0) return matrixGrandTotal;
    return order.estimatedQty || 0;
  }, [matrixGrandTotal, order.estimatedQty]);

  const subtotalNilai = targetQtyTotal * (Number(draft.priceCmtOrSample) || 0);
  const taxAmount = Math.round((subtotalNilai * (Number(draft.taxPercent) || 0)) / 100);
  const grandTotalNilai = subtotalNilai + taxAmount + (Number(draft.additionalCost) || 0);

  const handleAddCustomSize = () => {
    const clean = newSizeInput.trim().toUpperCase();
    if (!clean) return;
    if ((BASE_SIZES as readonly string[]).includes(clean) || customSizes.includes(clean)) {
      setNewSizeInput('');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      customSizeLabels: [...(prev.customSizeLabels || []), clean],
    }));
    setNewSizeInput('');
  };

  const handleAddMatrixRow = () => {
    setDraft((prev) => ({
      ...prev,
      colorSizeMatrix: [
        ...(prev.colorSizeMatrix || []),
        {
          id: `clr-${Date.now()}`,
          colorName: `Warna ${(prev.colorSizeMatrix || []).length + 1}`,
          S: 0,
          M: 0,
          L: 0,
          XL: 0,
          XXL: 0,
          customSizes: {},
        },
      ],
    }));
  };

  const handleSaveDraft = (customNotice?: string) => {
    const nextRec: CommercialFixOrderRecord = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    onSave(nextRec, customNotice || `Fix Order ${draft.codePo} berhasil disimpan`);
  };

  const handleLockAndSendPpic = () => {
    const nextRec: CommercialFixOrderRecord = {
      ...draft,
      offerStatus: 'PENAWARAN_FIX',
      sentToPpicAt: draft.sentToPpicAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextRec);
    onSave(nextRec, `Fix Order ${draft.codePo} DIKUNCI & dikirim ke antrean PPIC!`);
  };

  const handleUnlockRevision = () => {
    const nextRec: CommercialFixOrderRecord = {
      ...draft,
      offerStatus: 'REVISI_NEGOSIASI',
      offerRevisionNo: (draft.offerRevisionNo || 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextRec);
    onSave(nextRec, `Fix Order ${draft.codePo} dibuka untuk revisi #${nextRec.offerRevisionNo}`);
  };

  const handlePrintPo = () => {
    if (!printAreaRef.current) return;
    const html = printAreaRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=900,height=1100');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Fix Order / PO Resmi - ${draft.codePo}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 12mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 0; color: #0f172a; font-size: 10px; line-height: 1.35; background: #fff; }
    .hdr { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
    .hdr img { height: 42px !important; max-height: 42px !important; width: auto !important; object-fit: contain; }
    .hdr-title { font-size: 14px; font-weight: 800; }
    .hdr-sub { font-size: 9.5px; color: #475569; margin-top: 2px; }
    .doc-title-row { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 800; margin-bottom: 8px; }
    .sec-bar { background: #e2e8f0 !important; font-weight: 700; padding: 4px 8px; margin: 8px 0 5px; font-size: 10px; border-left: 3px solid #0f172a; }
    .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 16px; font-size: 10px; margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    th, td { border: 1px solid #475569; padding: 3.5px 6px; font-size: 9.5px; }
    th { background: #e2e8f0 !important; font-weight: 700; text-align: center; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-bold { font-weight: 700; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sign { display: flex; justify-content: space-between; margin-top: 20px; break-inside: avoid; }
    .sign-col { width: 30%; text-align: center; font-size: 10px; }
    .sign-space { height: 48px; }
    .sign-line { border-top: 1px solid #0f172a; padding-top: 4px; font-weight: 600; }
  </style>
</head>
<body>${html}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const tabs: Array<{ id: FixOrderTab; label: string; icon: React.ReactNode }> = [
    { id: 1, label: '1. Ringkasan PO & Jadwal', icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
    { id: 2, label: '2. Matrix Warna × Size', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 3, label: '3. DP, Bahan & PPIC', icon: <Wallet className="h-3.5 w-3.5" /> },
    { id: 4, label: '4. Output PO (A4 PDF)', icon: <FileText className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-bold text-[#2A1810]">{draft.codePo}</span>
              {draft.quotationRefNo && (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                  Ref: {draft.quotationRefNo}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                  isLocked
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isLocked ? 'Terkunci • Dikirim ke PPIC' : 'Draft / Persiapan PO'}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              Detail Fix Order — {order.productName} ({order.buyerName})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step / Tab Bar */}
        <div className="bg-slate-50/80 border-b border-slate-200 px-5 sm:px-6 py-2.5 flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2A1810] text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#FAF9F7] text-[13px]">
          {tab === 1 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <span>Ringkasan PO &amp; Jadwal</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" /> Mutlak Sesuai ACC Owner
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Identitas Buyer, Brand, Harga Deal, dan Deadline Kirim diambil mutlak dari Quotation yang sudah di-ACC Owner dan tidak dapat diubah di tahap Fix Order.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-500">Estimasi Nilai PO</div>
                  <div className="text-base font-extrabold text-emerald-700">
                    {formatRupiah(grandTotalNilai)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nomor PO Internal (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={draft.codePo}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 font-mono font-semibold text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Buyer / Factory (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={sourceQuotation?.buyerName || order.buyerName || '-'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 font-semibold text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">No. HP / WhatsApp Buyer (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={draft.buyerPhone || '-'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 font-mono text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Brand / Label (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={draft.brandName || '-'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Harga ACC Owner / Pcs (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={formatRupiah(draft.priceCmtOrSample || 0)}
                    className="w-full h-9 px-3 rounded-lg border border-emerald-200 bg-emerald-50/70 font-bold text-emerald-800 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Deadline Kirim (Terkunci)</label>
                  <input
                    type="date"
                    readOnly
                    disabled
                    value={draft.datelineMassalOrSample || ''}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nomor PO Buyer (Opsional)</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={draft.customerPoNumber || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, customerPoNumber: e.target.value }))}
                    placeholder="PO resmi dari buyer..."
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal PO</label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={draft.poDate || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, poDate: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Ref. Quotation (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={draft.quotationRefNo || order.cmtAgreementNo || '-'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 font-mono text-slate-700 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan Khusus PO / Produksi</label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={draft.generalNote || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, generalNote: e.target.value }))}
                  placeholder="Instruksi khusus jahit, kemasan, atau pengiriman..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                />
              </div>
            </div>
          )}

          {tab === 2 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900">Matrix Order Quantity (Warna &times; Size)</h3>
                  <p className="text-xs text-slate-500">
                    Isi jumlah per warna &amp; ukuran. Bisa tambah Big Size (3XL, 4XL, All Size) sesuai kebutuhan PO.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isLocked && (
                    <>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={newSizeInput}
                          onChange={(e) => setNewSizeInput(e.target.value)}
                          placeholder="Big size (3XL)..."
                          className="h-8 w-32 px-2.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomSize}
                          className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          + Size
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddMatrixRow}
                        className="h-8 px-3 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Tambah Warna
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#3B261C] text-white">
                      <th className="py-2.5 px-3">Warna</th>
                      {BASE_SIZES.map((sz) => (
                        <th key={sz} className="py-2.5 px-2 text-center w-16">{sz}</th>
                      ))}
                      {customSizes.map((sz) => (
                        <th key={sz} className="py-2.5 px-2 text-center w-16">
                          <span>{sz}</span>
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-right w-20">Total</th>
                      {!isLocked && <th className="py-2.5 px-2 w-10"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {matrixRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={BASE_SIZES.length + customSizes.length + (isLocked ? 2 : 3)}
                          className="py-8 text-center text-slate-400"
                        >
                          Belum ada baris warna. Klik <b>+ Tambah Warna</b> untuk mengisi matrix cutting.
                        </td>
                      </tr>
                    ) : (
                      matrixRows.map((row, idx) => (
                        <tr key={row.id} className="even:bg-slate-50/70">
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              disabled={isLocked}
                              value={row.colorName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraft((p) => ({
                                  ...p,
                                  colorSizeMatrix: (p.colorSizeMatrix || []).map((r, i) =>
                                    i === idx ? { ...r, colorName: val } : r
                                  ),
                                }));
                              }}
                              className="w-full h-8 px-2 rounded border border-slate-300 bg-white font-medium disabled:bg-slate-100"
                            />
                          </td>
                          {BASE_SIZES.map((sz) => (
                            <td key={sz} className="py-2 px-1.5">
                              <input
                                type="number"
                                min={0}
                                disabled={isLocked}
                                value={row[sz] || 0}
                                onChange={(e) => {
                                  const num = Math.max(0, Number(e.target.value) || 0);
                                  setDraft((p) => ({
                                    ...p,
                                    colorSizeMatrix: (p.colorSizeMatrix || []).map((r, i) =>
                                      i === idx ? { ...r, [sz]: num } : r
                                    ),
                                  }));
                                }}
                                className="w-full h-8 px-1.5 rounded border border-slate-300 bg-white text-center font-mono disabled:bg-slate-100"
                              />
                            </td>
                          ))}
                          {customSizes.map((sz) => (
                            <td key={sz} className="py-2 px-1.5">
                              <input
                                type="number"
                                min={0}
                                disabled={isLocked}
                                value={row.customSizes?.[sz] || 0}
                                onChange={(e) => {
                                  const num = Math.max(0, Number(e.target.value) || 0);
                                  setDraft((p) => ({
                                    ...p,
                                    colorSizeMatrix: (p.colorSizeMatrix || []).map((r, i) =>
                                      i === idx
                                        ? {
                                            ...r,
                                            customSizes: { ...(r.customSizes || {}), [sz]: num },
                                          }
                                        : r
                                    ),
                                  }));
                                }}
                                className="w-full h-8 px-1.5 rounded border border-slate-300 bg-white text-center font-mono disabled:bg-slate-100"
                              />
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                            {rowTotal(row).toLocaleString('id-ID')}
                          </td>
                          {!isLocked && (
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    colorSizeMatrix: (p.colorSizeMatrix || []).filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                                }
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold border-t border-slate-300">
                      <td className="py-2.5 px-3">Grand Total Matrix</td>
                      <td colSpan={BASE_SIZES.length + customSizes.length} className="py-2.5 px-3 text-right text-slate-600">
                        Total Qty Seluruh Warna &amp; Size:
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                        {matrixGrandTotal.toLocaleString('id-ID')} Pcs
                      </td>
                      {!isLocked && <td></td>}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {tab === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* DP Buyer */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2">
                    Status Pembayaran DP Buyer
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Status DP</label>
                    <select
                      disabled={isLocked}
                      value={draft.dpStatus || 'BELUM'}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          dpStatus: e.target.value as 'BELUM' | 'DP_MASUK' | 'LUNAS',
                        }))
                      }
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                    >
                      <option value="BELUM">Belum Ada DP</option>
                      <option value="DP_MASUK">DP Sudah Masuk</option>
                      <option value="LUNAS">Sudah Lunas</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Nominal DP (Rp)</label>
                      <input
                        type="number"
                        disabled={isLocked}
                        value={draft.dpAmount || 0}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, dpAmount: Number(e.target.value) || 0 }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Bayar DP</label>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={draft.dpPaidDate || ''}
                        onChange={(e) => setDraft((p) => ({ ...p, dpPaidDate: e.target.value }))}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Bahan Masuk */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2">
                    Status Bahan &amp; Aksesoris Masuk
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Status Bahan</label>
                      <select
                        disabled={isLocked}
                        value={draft.fabricStatus || 'BELUM_MASUK'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            fabricStatus: e.target.value as 'BELUM_MASUK' | 'PARSIAL' | 'LENGKAP',
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                      >
                        <option value="BELUM_MASUK">Belum Masuk</option>
                        <option value="PARSIAL">Masuk Sebagian (Parsial)</option>
                        <option value="LENGKAP">Lengkap Siap Cutting</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Bahan Masuk</label>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={draft.fabricInDate || ''}
                        onChange={(e) => setDraft((p) => ({ ...p, fabricInDate: e.target.value }))}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan Kelengkapan Bahan</label>
                    <input
                      type="text"
                      disabled={isLocked}
                      value={draft.fabricNotes || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, fabricNotes: e.target.value }))}
                      placeholder="Contoh: Kain 12 roll masuk, resleting menyusul..."
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Gerbang Kirim ke PPIC */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    {isLocked ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Lock className="h-4 w-4 text-[#C45D27]" />
                    )}
                    <span>
                      {isLocked
                        ? 'Fix Order Sudah Dikunci & Diteruskan ke PPIC'
                        : 'Kunci Fix Order & Kirim ke Antrean PPIC'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isLocked
                      ? `Dikirim ke PPIC pada ${draft.sentToPpicAt ? new Date(draft.sentToPpicAt).toLocaleString('id-ID') : '-'}.`
                      : 'Pastikan Matrix Warna × Size, DP, dan status bahan sudah sesuai sebelum dikirim ke tim PPIC & Produksi.'}
                  </p>
                </div>
                {!isLocked ? (
                  <button
                    type="button"
                    onClick={handleLockAndSendPpic}
                    className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Kunci &amp; Kirim ke PPIC</span>
                  </button>
                ) : isOwnerOrAdmin ? (
                  <button
                    type="button"
                    onClick={handleUnlockRevision}
                    className="h-9 px-3.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span>Buka Kunci (Revisi)</span>
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {tab === 4 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between max-w-[210mm] mx-auto">
                <span className="text-xs text-slate-500">
                  Format Dokumen Resmi Fix Order / PO (A4 Portrait)
                </span>
                <button
                  type="button"
                  onClick={handlePrintPo}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Download PDF (A4)</span>
                </button>
              </div>

              <div
                ref={printAreaRef}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900 shadow-2xs max-w-[210mm] mx-auto"
              >
                <div className="hdr flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
                  <div>
                    <div className="hdr-title text-base font-extrabold">{companyInfo.name}</div>
                    <div className="hdr-sub text-[11px] text-slate-600">{companyInfo.address}</div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/alhijaz-logo.png"
                    alt="Alhijaz Berkah Bersama"
                    className="h-10 w-auto object-contain"
                  />
                </div>

                <div className="doc-title-row flex items-center justify-between font-extrabold text-sm mb-3">
                  <span>
                    FORM FIX ORDER / PURCHASE ORDER ({draft.incoterm || 'CMT'}) &bull;{' '}
                    <span className="font-mono">{draft.codePo}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">
                    Deadline Kirim: {draft.datelineMassalOrSample || '-'}
                  </span>
                </div>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  Informasi Buyer &amp; Ringkasan PO
                </div>
                <div className="info-grid grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] mb-3">
                  <div><b>Buyer:</b> {order.buyerName}</div>
                  <div><b>Ref. Quotation:</b> {draft.quotationRefNo || '-'}</div>
                  <div><b>Brand:</b> {draft.brandName || '-'}</div>
                  <div><b>No. PO Buyer:</b> {draft.customerPoNumber || '-'}</div>
                  <div><b>Artikel:</b> {order.productName}</div>
                  <div><b>Harga Deal:</b> {formatRupiah(draft.priceCmtOrSample)} / pcs</div>
                  <div><b>Total Qty:</b> {targetQtyTotal.toLocaleString('id-ID')} Pcs</div>
                  <div><b>Total Nilai PO:</b> {formatRupiah(grandTotalNilai)}</div>
                </div>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  Matrix Warna &times; Size
                </div>
                <table className="w-full border-collapse border border-slate-700 text-[11px] mb-3">
                  <thead>
                    <tr className="bg-slate-200">
                      <th className="border border-slate-700 p-1.5 text-left">Warna</th>
                      {BASE_SIZES.map((sz) => (
                        <th key={sz} className="border border-slate-700 p-1.5 text-center">{sz}</th>
                      ))}
                      {customSizes.map((sz) => (
                        <th key={sz} className="border border-slate-700 p-1.5 text-center">{sz}</th>
                      ))}
                      <th className="border border-slate-700 p-1.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={BASE_SIZES.length + customSizes.length + 2}
                          className="border border-slate-700 p-2 text-center text-slate-500"
                        >
                          Total Estimasi Order: {targetQtyTotal.toLocaleString('id-ID')} Pcs
                        </td>
                      </tr>
                    ) : (
                      matrixRows.map((row) => (
                        <tr key={row.id}>
                          <td className="border border-slate-700 p-1.5 font-semibold">{row.colorName}</td>
                          {BASE_SIZES.map((sz) => (
                            <td key={sz} className="border border-slate-700 p-1.5 text-center font-mono">
                              {row[sz] || 0}
                            </td>
                          ))}
                          {customSizes.map((sz) => (
                            <td key={sz} className="border border-slate-700 p-1.5 text-center font-mono">
                              {row.customSizes?.[sz] || 0}
                            </td>
                          ))}
                          <td className="border border-slate-700 p-1.5 text-right font-mono font-bold">
                            {rowTotal(row).toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  Status DP, Bahan &amp; Catatan
                </div>
                <div className="info-grid grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] mb-4">
                  <div>
                    <b>Status DP:</b> {draft.dpStatus || 'BELUM'} ({formatRupiah(draft.dpAmount || 0)})
                  </div>
                  <div>
                    <b>Status Bahan:</b> {draft.fabricStatus || 'BELUM_MASUK'} (Tgl: {draft.fabricInDate || '-'})
                  </div>
                  <div className="col-span-2">
                    <b>Catatan:</b> {draft.generalNote || draft.fabricNotes || '-'}
                  </div>
                </div>

                <div className="sign flex justify-between mt-8 pt-4 text-[11px]">
                  <div className="sign-col w-40 text-center">
                    <div className="font-bold">Sales / Marketing</div>
                    <div className="sign-space h-14"></div>
                    <div className="sign-line border-t border-slate-800 pt-1">( ...................... )</div>
                  </div>
                  <div className="sign-col w-40 text-center">
                    <div className="font-bold">PPIC / Produksi</div>
                    <div className="sign-space h-14"></div>
                    <div className="sign-line border-t border-slate-800 pt-1">( ...................... )</div>
                  </div>
                  <div className="sign-col w-40 text-center">
                    <div className="font-bold">Owner / Direktur</div>
                    <div className="sign-space h-14"></div>
                    <div className="sign-line border-t border-slate-800 pt-1">( ...................... )</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-white px-5 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div>
            {tab > 1 ? (
              <button
                type="button"
                onClick={() => setTab((t) => (t - 1) as FixOrderTab)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Sebelumnya
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {tab < 4 && (
              <button
                type="button"
                onClick={() => setTab((t) => (t + 1) as FixOrderTab)}
                className="h-9 px-4 rounded-lg bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Selanjutnya</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {!isLocked && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSaveDraft()}
                className="h-9 px-4 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Simpan Fix Order</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
