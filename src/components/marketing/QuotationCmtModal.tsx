'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  Printer,
  FileText,
  Plus,
  Trash2,
  Camera,
  Check,
  UserPlus,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Users,
  Wallet,
  ClipboardCheck,
} from 'lucide-react';
import {
  BUYER_ORDER_CATEGORY_OPTIONS,
  BUYER_PAYMENT_SYSTEM_LABELS,
  BuyerOrderCategory,
  CmtAgreementData,
  CmtChecklistRow,
  CommercialBuyerProfile,
  createDefaultCmtAgreement,
  QuotationApprovalStatus,
  QuotationArticleRow,
  QuotationSizeEntry,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import { formatRupiah } from '@/lib/utils';

interface QuotationCmtModalProps {
  initialItem: QuotationWaitingListItem;
  isNew: boolean;
  buyerProfiles: CommercialBuyerProfile[];
  initialView?: 'form' | 'preview';
  isSaving?: boolean;
  onClose: () => void;
  onSave: (item: QuotationWaitingListItem, alsoAddBuyerProfile?: CommercialBuyerProfile) => void;
}

async function compressPhoto(file: File, maxDim = 800, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const r = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * r);
          h = Math.round(h * r);
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal memuat file'));
    reader.readAsDataURL(file);
  });
}

type SectionKey = 'persiapan' | 'bahanBaku' | 'proses' | 'delivery';
type WizardStep = 1 | 2 | 3 | 4;

const SECTION_LABELS: Record<SectionKey, string> = {
  persiapan: 'Persiapan',
  bahanBaku: 'Bahan Baku',
  proses: 'Proses',
  delivery: 'Delivery',
};

export const QuotationCmtModal: React.FC<QuotationCmtModalProps> = ({
  initialItem,
  isNew,
  buyerProfiles,
  initialView = 'form',
  isSaving = false,
  onClose,
  onSave,
}) => {
  const [step, setStep] = useState<WizardStep>(initialView === 'preview' ? 4 : 1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [draft, setDraft] = useState<QuotationWaitingListItem>(() => {
    const sb = initialItem.sizeBreakdown || { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
    const defaultSizes: QuotationSizeEntry[] =
      initialItem.customSizes && initialItem.customSizes.length > 0
        ? initialItem.customSizes
        : [
            { id: 'sz-S', label: 'S', qty: sb.S || 0 },
            { id: 'sz-M', label: 'M', qty: sb.M || 0 },
            { id: 'sz-L', label: 'L', qty: sb.L || 0 },
            { id: 'sz-XL', label: 'XL', qty: sb.XL || 0 },
            { id: 'sz-XXL', label: 'XXL', qty: sb.XXL || 0 },
          ];
    return {
      ...initialItem,
      revisionNo: initialItem.revisionNo || 1,
      revisionReason: initialItem.revisionReason || '',
      revisionHistory: initialItem.revisionHistory || [],
      validUntil:
        initialItem.validUntil || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      businessModel: initialItem.businessModel || 'CMT',
      fabricInHouseDate: initialItem.fabricInHouseDate || '',
      estHppPerPcs: initialItem.estHppPerPcs ?? 0,
      minPricePerPcs: initialItem.minPricePerPcs ?? 0,
      sizeBreakdown: sb,
      customSizes: defaultSizes,
      extraArticles: initialItem.extraArticles || [],
      detailPhotos:
        initialItem.detailPhotos && initialItem.detailPhotos.length > 0
          ? initialItem.detailPhotos
          : initialItem.photoUrl
            ? [initialItem.photoUrl]
            : [],
      cmtAgreement: initialItem.cmtAgreement || createDefaultCmtAgreement(),
    };
  });
  const [saveNewBuyerToMaster, setSaveNewBuyerToMaster] = useState<boolean>(true);
  const printAreaRef = useRef<HTMLDivElement | null>(null);

  const agreement: CmtAgreementData = useMemo(
    () => draft.cmtAgreement || createDefaultCmtAgreement(),
    [draft.cmtAgreement]
  );

  const buyerExistsInMaster = useMemo(
    () =>
      buyerProfiles.some(
        (b) => b.ownerName.trim().toLowerCase() === draft.buyerName.trim().toLowerCase()
      ),
    [buyerProfiles, draft.buyerName]
  );

  const totalOrderQtyAllRows = useMemo(() => {
    const extra = (draft.extraArticles || []).reduce((s, r) => s + (Number(r.qty) || 0), 0);
    return (Number(draft.estimatedQty) || 0) + extra;
  }, [draft.estimatedQty, draft.extraArticles]);

  const totalContractValueAllRows = useMemo(() => {
    const mainVal = (Number(draft.estimatedQty) || 0) * (Number(draft.unitPrice) || 0);
    const extraVal = (draft.extraArticles || []).reduce(
      (s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0),
      0
    );
    return mainVal + extraVal;
  }, [draft.estimatedQty, draft.unitPrice, draft.extraArticles]);

  const activeSizesList = useMemo(
    () => (draft.customSizes || []).filter((s) => (Number(s.qty) || 0) > 0 && s.label.trim()),
    [draft.customSizes]
  );

  const sizeTotal = useMemo(
    () => (draft.customSizes || []).reduce((sum, s) => sum + (Number(s.qty) || 0), 0),
    [draft.customSizes]
  );

  const isBelowMinPrice =
    (Number(draft.minPricePerPcs) || 0) > 0 &&
    (Number(draft.unitPrice) || 0) < (Number(draft.minPricePerPcs) || 0);

  const isBelowHpp =
    (Number(draft.estHppPerPcs) || 0) > 0 &&
    (Number(draft.unitPrice) || 0) < (Number(draft.estHppPerPcs) || 0);

  const updateAgreement = (updater: (prev: CmtAgreementData) => CmtAgreementData) => {
    setDraft((prev) => ({
      ...prev,
      cmtAgreement: updater(prev.cmtAgreement || createDefaultCmtAgreement()),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSelectExistingBuyer = (buyerId: string) => {
    const found = buyerProfiles.find((b) => b.id === buyerId);
    if (!found) return;
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      buyerName: found.ownerName,
      buyerPhone: found.ownerPhone || found.picProduksiPhone || '',
      buyerAddress: found.address || '',
      brandName: found.brands[0] || prev.brandName,
      cmtAgreement: {
        ...(prev.cmtAgreement || createDefaultCmtAgreement()),
        paymentSystem:
          found.paymentNote || BUYER_PAYMENT_SYSTEM_LABELS[found.paymentSystem] || '',
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleCreateRevision = () => {
    const currentRev = draft.revisionNo || 1;
    const nextRev = currentRev + 1;
    const snapshot = {
      rev: currentRev,
      date: new Date().toISOString().slice(0, 10),
      unitPrice: Number(draft.unitPrice) || 0,
      estimatedQty: totalOrderQtyAllRows,
      note: draft.revisionReason || 'Pengajuan ulang penawaran',
    };
    setDraft((prev) => ({
      ...prev,
      revisionNo: nextRev,
      buyerApproval: 'REVISION',
      revisionHistory: [snapshot, ...(prev.revisionHistory || [])],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSubmitSave = () => {
    const missing: string[] = [];
    if (!draft.buyerName.trim()) missing.push('Factory / Buyer');
    if (!draft.articleName.trim()) missing.push('Nama Pekerjaan / Artikel');
    if (missing.length > 0) {
      setValidationError(`Wajib isi ${missing.join(' dan ')} sebelum menyimpan ke database.`);
      setStep(1);
      return;
    }
    setValidationError(null);

    let newBuyerProfile: CommercialBuyerProfile | undefined;
    if (!buyerExistsInMaster && saveNewBuyerToMaster && draft.buyerName.trim()) {
      const seq = String(buyerProfiles.length + 1).padStart(3, '0');
      newBuyerProfile = {
        id: `byr-${Date.now()}`,
        uniqueCode: `BYR-AHG-${seq}`,
        ownerName: draft.buyerName.trim(),
        ownerPhone: draft.buyerPhone || '',
        picProduksiName: '',
        picProduksiPhone: '',
        brands: draft.brandName.trim() ? [draft.brandName.trim()] : [],
        paymentSystem: 'CUSTOM',
        paymentNote: agreement.paymentSystem || '',
        address: draft.buyerAddress || '',
        mapLat: '',
        mapLng: '',
        mapLink: '',
        orderCategories: [draft.category],
        orderHistory: [],
        updatedAt: new Date().toISOString(),
      };
    }

    const sizes = draft.customSizes || [];
    const getQtyByLabel = (lbl: string) =>
      sizes
        .filter((s) => s.label.trim().toUpperCase() === lbl)
        .reduce((sum, s) => sum + (Number(s.qty) || 0), 0);

    const finalItem: QuotationWaitingListItem = {
      ...draft,
      customSizes: sizes,
      sizeBreakdown: {
        S: getQtyByLabel('S'),
        M: getQtyByLabel('M'),
        L: getQtyByLabel('L'),
        XL: getQtyByLabel('XL'),
        XXL: getQtyByLabel('XXL'),
      },
      photoUrl: draft.detailPhotos?.[0] || draft.photoUrl || '',
      updatedAt: new Date().toISOString(),
    };
    onSave(finalItem, newBuyerProfile);
  };

  const handlePrintCmtForm = () => {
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
  <title>Form Perjanjian Pekerjaan CMT - ${draft.quotationNo} Rev #${draft.revisionNo || 1}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; }
    body { margin: 0; padding: 0; color: #111827; font-size: 11px; line-height: 1.35; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #374151; padding: 4px 6px; font-size: 10.5px; }
    th { background: #e5e7eb; font-weight: 700; text-align: center; }
    .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 10px; }
    .sec-bar { background: #e5e7eb; font-weight: 700; padding: 4px 8px; margin: 10px 0 6px; font-size: 11px; border-left: 3px solid #111827; }
    .chk { display: inline-flex; align-items: center; gap: 4px; }
    .box { display: inline-block; width: 12px; height: 12px; border: 1px solid #111827; text-align: center; line-height: 11px; font-size: 10px; font-weight: bold; }
    .photos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
    .photos img { width: 120px; height: 120px; object-fit: cover; border: 1px solid #d1d5db; border-radius: 4px; }
    .sign { display: flex; justify-content: space-between; margin-top: 24px; padding-top: 8px; }
    .sign-col { width: 42%; text-align: center; }
    .sign-space { height: 55px; }
    .sign-line { border-top: 1px solid #111827; padding-top: 4px; font-weight: 600; }
  </style>
</head>
<body>${html}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 350);
  };

  const renderChecklistEditor = (secKey: SectionKey) => {
    const section = agreement[secKey];
    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
            {SECTION_LABELS[secKey]}
          </h4>
          <button
            type="button"
            onClick={() =>
              updateAgreement((prev) => ({
                ...prev,
                [secKey]: {
                  ...prev[secKey],
                  items: [
                    ...prev[secKey].items,
                    { id: `${secKey}-${Date.now()}`, label: 'Item tambahan...', handler: 'Buyer' },
                  ],
                },
              }))
            }
            className="px-2.5 py-1 rounded-lg bg-[#2A1810] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Tambah
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {section.items.map((row: CmtChecklistRow) => (
            <div key={row.id} className="px-3 py-2 flex items-center gap-2 hover:bg-slate-50/70">
              <input
                type="text"
                value={row.label}
                onChange={(e) =>
                  updateAgreement((prev) => ({
                    ...prev,
                    [secKey]: {
                      ...prev[secKey],
                      items: prev[secKey].items.map((x) =>
                        x.id === row.id ? { ...x, label: e.target.value } : x
                      ),
                    },
                  }))
                }
                className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white text-xs text-slate-800"
              />
              <div className="flex items-center gap-1 shrink-0">
                {(['Buyer', 'Garment'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      updateAgreement((prev) => ({
                        ...prev,
                        [secKey]: {
                          ...prev[secKey],
                          items: prev[secKey].items.map((x) =>
                            x.id === row.id ? { ...x, handler: opt } : x
                          ),
                        },
                      }))
                    }
                    className={`px-2.5 h-7 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                      row.handler === opt
                        ? opt === 'Buyer'
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-orange-600 text-white border-orange-600'
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateAgreement((prev) => ({
                      ...prev,
                      [secKey]: {
                        ...prev[secKey],
                        items: prev[secKey].items.filter((x) => x.id !== row.id),
                      },
                    }))
                  }
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Hapus baris"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-2.5 bg-slate-50/70 border-t border-slate-200">
          <input
            type="text"
            placeholder={`Catatan khusus ${SECTION_LABELS[secKey]} (opsional)...`}
            value={section.specialInstruction}
            onChange={(e) =>
              updateAgreement((prev) => ({
                ...prev,
                [secKey]: { ...prev[secKey], specialInstruction: e.target.value },
              }))
            }
            className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[94vh] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#2A1810] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300">
                {isNew ? 'Penawaran Baru' : draft.quotationNo}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/15 text-white text-[10px] font-bold">
                Rev #{draft.revisionNo || 1}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-orange-600 text-white text-[10px] font-bold">
                {draft.businessModel || 'CMT'}
              </span>
              <span className="text-[11px] text-orange-100/80">
                {totalOrderQtyAllRows.toLocaleString('id-ID')} Pcs &bull;{' '}
                {formatRupiah(totalContractValueAllRows)}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold mt-0.5">
              Form Penawaran &amp; Perjanjian Pekerjaan CMT
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean 4-Step Stepper Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { num: 1 as WizardStep, label: '1. Buyer & Artikel', icon: Users },
            { num: 2 as WizardStep, label: '2. Harga, Reject & Bayar', icon: Wallet },
            { num: 3 as WizardStep, label: '3. Rincian Pengerjaan', icon: ClipboardCheck },
            { num: 4 as WizardStep, label: '4. Output Form CMT', icon: FileText },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs bg-slate-50/40">
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 font-bold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* STEP 1: BUYER, ARTIKEL, WARNA & SIZE */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Data Buyer */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                    Data Factory / Buyer
                  </h3>
                  {buyerProfiles.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => handleSelectExistingBuyer(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-orange-300 bg-orange-50 text-orange-900 font-semibold text-xs"
                    >
                      <option value="" disabled>
                        Ambil dari Database Buyer...
                      </option>
                      {buyerProfiles.map((b) => (
                        <option key={b.id} value={b.id}>
                          [{b.uniqueCode}] {b.ownerName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Factory / Buyer <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={draft.buyerName}
                      onChange={(e) => {
                        setValidationError(null);
                        setDraft((p) => ({ ...p, buyerName: e.target.value }));
                      }}
                      placeholder="Nama PT / Brand / Owner..."
                      className={`w-full h-9 px-3 rounded-xl border bg-white font-semibold ${
                        validationError && !draft.buyerName.trim()
                          ? 'border-rose-400 ring-2 ring-rose-200'
                          : 'border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp</label>
                    <input
                      type="text"
                      value={draft.buyerPhone || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, buyerPhone: e.target.value }))}
                      placeholder="08xx-xxxx-xxxx"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Alamat</label>
                    <input
                      type="text"
                      value={draft.buyerAddress || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, buyerAddress: e.target.value }))}
                      placeholder="Alamat lengkap buyer..."
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>

                {!buyerExistsInMaster && draft.buyerName.trim() && (
                  <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveNewBuyerToMaster}
                      onChange={(e) => setSaveNewBuyerToMaster(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Simpan buyer baru ini otomatis ke Master Buyer</span>
                  </label>
                )}
              </div>

              {/* Detail Artikel & Jadwal */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                  Detail Penawaran, Artikel &amp; Jadwal
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">No. Quotation</label>
                    <input
                      type="text"
                      value={draft.quotationNo}
                      onChange={(e) => setDraft((p) => ({ ...p, quotationNo: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Model</label>
                    <select
                      value={draft.businessModel || 'CMT'}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, businessModel: e.target.value as 'CMT' | 'FOB' }))
                      }
                      className="w-full h-9 px-2 rounded-xl border border-slate-200 bg-white font-bold"
                    >
                      <option value="CMT">CMT (Makloon)</option>
                      <option value="FOB">FOB (Full Order)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Berlaku Sampai</label>
                    <input
                      type="date"
                      value={draft.validUntil || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, validUntil: e.target.value }))}
                      className="w-full h-9 px-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Est. Bahan Masuk</label>
                    <input
                      type="date"
                      value={draft.fabricInHouseDate || ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, fabricInHouseDate: e.target.value }))
                      }
                      className="w-full h-9 px-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Status Buyer</label>
                    <select
                      value={draft.buyerApproval}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          buyerApproval: e.target.value as QuotationApprovalStatus,
                        }))
                      }
                      className={`w-full h-9 px-2 rounded-xl border font-bold ${
                        draft.buyerApproval === 'APPROVED'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : draft.buyerApproval === 'REJECTED'
                            ? 'bg-rose-50 border-rose-300 text-rose-700'
                            : 'bg-amber-50 border-amber-300 text-amber-800'
                      }`}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="APPROVED">APPROVED (ACC)</option>
                      <option value="REVISION">PENGAJUAN ULANG</option>
                      <option value="REJECTED">DITOLAK / BATAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
                  <div className="col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nama Pekerjaan / Artikel #1 <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={draft.articleName}
                      onChange={(e) => {
                        setValidationError(null);
                        setDraft((p) => ({ ...p, articleName: e.target.value }));
                      }}
                      placeholder="Contoh: Gamis Twill Series A..."
                      className={`w-full h-9 px-2.5 rounded-xl border font-semibold ${
                        validationError && !draft.articleName.trim()
                          ? 'border-rose-400 ring-2 ring-rose-200'
                          : 'border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Brand / Label</label>
                    <input
                      type="text"
                      value={draft.brandName}
                      onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Kategori</label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          category: e.target.value as BuyerOrderCategory,
                        }))
                      }
                      className="w-full h-9 px-2 rounded-xl border border-slate-200 bg-white"
                    >
                      {BUYER_ORDER_CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Jumlah / QTY (Pcs)</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.estimatedQty}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, estimatedQty: Number(e.target.value) || 0 }))
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Harga (Rp / Pcs)</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.unitPrice}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, unitPrice: Number(e.target.value) || 0 }))
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-emerald-300 bg-emerald-50/40 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Est Turun Job</label>
                    <input
                      type="date"
                      value={draft.estTurunJob || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, estTurunJob: e.target.value }))}
                      className="w-full h-9 px-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Date Line (Kirim)</label>
                    <input
                      type="date"
                      value={draft.targetDeliveryDate}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, targetDeliveryDate: e.target.value }))
                      }
                      className="w-full h-9 px-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                {/* Extra Articles */}
                {(draft.extraArticles || []).map((row: QuotationArticleRow, idx: number) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-2 sm:grid-cols-8 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200"
                  >
                    <input
                      type="text"
                      placeholder={`Artikel #${idx + 2}...`}
                      value={row.articleName}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id ? { ...x, articleName: e.target.value } : x
                          ),
                        }))
                      }
                      className="col-span-2 h-8 px-2 rounded-lg border border-slate-200 bg-white font-semibold"
                    />
                    <input
                      type="text"
                      placeholder="Brand"
                      value={row.brandName}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id ? { ...x, brandName: e.target.value } : x
                          ),
                        }))
                      }
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                    />
                    <select
                      value={row.category}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id
                              ? { ...x, category: e.target.value as BuyerOrderCategory }
                              : x
                          ),
                        }))
                      }
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                    >
                      {BUYER_ORDER_CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="Qty"
                      value={row.qty}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id ? { ...x, qty: Number(e.target.value) || 0 } : x
                          ),
                        }))
                      }
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono text-right"
                    />
                    <input
                      type="number"
                      placeholder="Harga"
                      value={row.unitPrice}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id ? { ...x, unitPrice: Number(e.target.value) || 0 } : x
                          ),
                        }))
                      }
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono text-right"
                    />
                    <input
                      type="date"
                      value={row.targetDeliveryDate}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id ? { ...x, targetDeliveryDate: e.target.value } : x
                          ),
                        }))
                      }
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).filter((x) => x.id !== row.id),
                        }))
                      }
                      className="h-8 flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        extraArticles: [
                          ...(p.extraArticles || []),
                          {
                            id: `art-${Date.now()}`,
                            articleName: '',
                            brandName: p.brandName,
                            category: p.category,
                            qty: 300,
                            unitPrice: p.unitPrice,
                            estTurunJob: p.estTurunJob || '',
                            targetDeliveryDate: p.targetDeliveryDate,
                          },
                        ],
                      }))
                    }
                    className="h-8 px-3 rounded-xl bg-[#2A1810] text-white font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Baris Artikel
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">WL / Booking Line:</span>
                    <input
                      type="text"
                      value={draft.bookingLine}
                      onChange={(e) => setDraft((p) => ({ ...p, bookingLine: e.target.value }))}
                      className="w-28 h-8 px-2 rounded-lg border border-slate-200 font-semibold"
                    />
                  </div>
                </div>

                {/* Warna, Size Dinamis, Foto */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
                  <div className="md:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Jumlah Order Warna
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Black (400), Sage (500)"
                      value={draft.colorBreakdown}
                      onChange={(e) => setDraft((p) => ({ ...p, colorBreakdown: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                    />
                  </div>

                  <div className="md:col-span-5 space-y-1.5">
                    <label className="block font-semibold text-slate-700">
                      Size Breakdown (Total: {sizeTotal.toLocaleString('id-ID')} Pcs)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(draft.customSizes || []).map((sz) => (
                        <div
                          key={sz.id}
                          className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 gap-1"
                        >
                          <span className="text-[11px] font-bold text-slate-700">{sz.label}</span>
                          <input
                            type="number"
                            min={0}
                            value={sz.qty}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                customSizes: (p.customSizes || []).map((x) =>
                                  x.id === sz.id ? { ...x, qty: Number(e.target.value) || 0 } : x
                                ),
                              }))
                            }
                            className="w-12 h-7 px-1 rounded-lg bg-white border border-slate-200 text-right font-mono font-bold text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                customSizes: (p.customSizes || []).filter((x) => x.id !== sz.id),
                              }))
                            }
                            className="text-slate-400 hover:text-rose-600 text-xs font-bold px-0.5 cursor-pointer"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Tambah size (3XL, 4XL, All Size)..."
                        value={newSizeLabel}
                        onChange={(e) => setNewSizeLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newSizeLabel.trim()) {
                            e.preventDefault();
                            const lbl = newSizeLabel.trim().toUpperCase();
                            setDraft((p) => ({
                              ...p,
                              customSizes: [
                                ...(p.customSizes || []),
                                { id: `sz-${Date.now()}`, label: lbl, qty: 0 },
                              ],
                            }));
                            setNewSizeLabel('');
                          }
                        }}
                        className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newSizeLabel.trim()) return;
                          const lbl = newSizeLabel.trim().toUpperCase();
                          setDraft((p) => ({
                            ...p,
                            customSizes: [
                              ...(p.customSizes || []),
                              { id: `sz-${Date.now()}`, label: lbl, qty: 0 },
                            ],
                          }));
                          setNewSizeLabel('');
                        }}
                        className="h-8 px-2.5 rounded-lg bg-[#2A1810] text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="h-3 w-3" /> Size
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Foto Detail Produk
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="h-9 px-3 rounded-xl bg-[#2A1810] text-white font-semibold flex items-center gap-1.5 cursor-pointer">
                        <Camera className="h-3.5 w-3.5" />
                        <span>Upload Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            const urls = await Promise.all(files.map((f) => compressPhoto(f)));
                            setDraft((p) => ({
                              ...p,
                              detailPhotos: [...(p.detailPhotos || []), ...urls],
                            }));
                          }}
                        />
                      </label>
                      {(draft.detailPhotos || []).map((src, idx) => (
                        <div key={idx} className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`Detail ${idx + 1}`}
                            className="h-9 w-9 object-cover rounded-lg border border-slate-300"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                detailPhotos: (p.detailPhotos || []).filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] cursor-pointer"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: HARGA, MARGIN INTERNAL, REJECT & PEMBAYARAN */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Guardrail Internal */}
              <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-amber-700" />
                    <h3 className="font-bold text-amber-950 uppercase tracking-wide">
                      Kontrol Margin Internal &amp; Catatan Revisi (Tidak Tercetak ke Buyer)
                    </h3>
                  </div>
                  {isBelowHpp ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold">
                      BAHAYA: Harga di Bawah HPP!
                    </span>
                  ) : isBelowMinPrice ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[11px] font-bold">
                      Di Bawah Harga Min Owner (Butuh ACC)
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                      Margin Aman
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-amber-900 mb-1">Est. HPP / Pcs (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.estHppPerPcs ?? 0}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, estHppPerPcs: Number(e.target.value) || 0 }))
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-amber-300 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-amber-900 mb-1">Harga Min Owner (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.minPricePerPcs ?? 0}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, minPricePerPcs: Number(e.target.value) || 0 }))
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-amber-300 bg-white font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-amber-900 mb-1">
                      Alasan Revisi / Alasan Ditolak
                    </label>
                    <input
                      type="text"
                      placeholder="Misal: Buyer minta nego Rp 19.000 / Slot line penuh..."
                      value={draft.revisionReason || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, revisionReason: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-xl border border-amber-300 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                    Kesepakatan Produk Rijekt
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Rijekt Barang Jadi (Harga)
                      </label>
                      <input
                        type="text"
                        value={agreement.rejectJadiPrice}
                        onChange={(e) =>
                          updateAgreement((p) => ({ ...p, rejectJadiPrice: e.target.value }))
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Instruksi</label>
                      <input
                        type="text"
                        value={agreement.rejectJadiInstruction}
                        onChange={(e) =>
                          updateAgreement((p) => ({ ...p, rejectJadiInstruction: e.target.value }))
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Rijekt Tidak Jadi (Harga)
                      </label>
                      <input
                        type="text"
                        value={agreement.rejectTidakJadiPrice}
                        onChange={(e) =>
                          updateAgreement((p) => ({ ...p, rejectTidakJadiPrice: e.target.value }))
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Instruksi</label>
                      <input
                        type="text"
                        value={agreement.rejectTidakJadiInstruction}
                        onChange={(e) =>
                          updateAgreement((p) => ({
                            ...p,
                            rejectTidakJadiInstruction: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <h3 className="font-bold text-slate-900 uppercase tracking-wide">
                    System Pembayaran &amp; Catatan
                  </h3>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      System Pembayaran
                    </label>
                    <input
                      type="text"
                      value={agreement.paymentSystem}
                      onChange={(e) =>
                        updateAgreement((p) => ({ ...p, paymentSystem: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Instruksi Khusus
                    </label>
                    <input
                      type="text"
                      value={agreement.paymentSpecialInstruction}
                      onChange={(e) =>
                        updateAgreement((p) => ({ ...p, paymentSpecialInstruction: e.target.value }))
                      }
                      placeholder="Catatan pembayaran / termin khusus..."
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: RINCIAN PENGERJAAN (CHECKLIST BUYER vs GARMENT) */}
          {step === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderChecklistEditor('persiapan')}
              {renderChecklistEditor('bahanBaku')}
              {renderChecklistEditor('proses')}
              {renderChecklistEditor('delivery')}
            </div>
          )}

          {/* STEP 4: OUTPUT FORM PERJANJIAN PEKERJAAN CMT */}
          {step === 4 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-2xl p-3">
                <span className="font-semibold text-orange-900">
                  Preview Surat Penawaran &amp; Perjanjian Pekerjaan CMT — siap cetak atau simpan PDF.
                </span>
                <button
                  type="button"
                  onClick={handlePrintCmtForm}
                  className="h-9 px-4 rounded-xl bg-[#2A1810] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Download PDF</span>
                </button>
              </div>

              <div
                ref={printAreaRef}
                className="bg-white border border-slate-300 rounded-xl p-6 sm:p-8 text-slate-900 shadow-xs max-w-4xl mx-auto"
              >
                <div className="hdr flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
                  <div>
                    <div className="text-base sm:text-lg font-extrabold tracking-tight">
                      CV. ALHIJAZ BERKAH BERSAMA
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Jl. Lingkat Timur, Bojong Kec. Karangtengah Cianjur
                    </div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/alhijaz-logo.png"
                    alt="Alhijaz Berkah Bersama"
                    className="h-10 w-auto object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-xs sm:text-sm mb-2">
                  <span>
                    FORM PERJANJIAN PEKERJAAN {draft.businessModel || 'CMT'} &bull;{' '}
                    <span className="font-mono font-semibold">
                      {draft.quotationNo} (Rev #{draft.revisionNo || 1})
                    </span>
                  </span>
                  {draft.validUntil && (
                    <span className="text-[11px] font-semibold text-slate-600">
                      Berlaku s/d: {draft.validUntil}
                    </span>
                  )}
                </div>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  Informasi Factory / Buyer
                </div>
                <div className="grid grid-cols-12 gap-y-1 text-[11px] mb-3 px-1">
                  <div className="col-span-3 font-semibold">Factory / Buyer</div>
                  <div className="col-span-9">: {draft.buyerName || '-'}</div>
                  <div className="col-span-3 font-semibold">Phone</div>
                  <div className="col-span-9">: {draft.buyerPhone || '-'}</div>
                  <div className="col-span-3 font-semibold">Alamat</div>
                  <div className="col-span-9">: {draft.buyerAddress || '-'}</div>
                </div>

                <table className="w-full border-collapse border border-slate-700 text-[11px] mb-3">
                  <thead>
                    <tr className="bg-slate-200">
                      <th className="border border-slate-700 p-1.5 w-8">No</th>
                      <th className="border border-slate-700 p-1.5">Nama Pekerjaan</th>
                      <th className="border border-slate-700 p-1.5">Brand/Label</th>
                      <th className="border border-slate-700 p-1.5">Categori</th>
                      <th className="border border-slate-700 p-1.5">Jumlah/QTY</th>
                      <th className="border border-slate-700 p-1.5">Harga</th>
                      <th className="border border-slate-700 p-1.5">Est Turun Job</th>
                      <th className="border border-slate-700 p-1.5">Date Line</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-700 p-1.5 text-center">1.</td>
                      <td className="border border-slate-700 p-1.5 font-semibold">
                        {draft.articleName || '-'}
                      </td>
                      <td className="border border-slate-700 p-1.5">{draft.brandName || '-'}</td>
                      <td className="border border-slate-700 p-1.5">{draft.category}</td>
                      <td className="border border-slate-700 p-1.5 text-right font-mono">
                        {draft.estimatedQty.toLocaleString('id-ID')} Pcs
                      </td>
                      <td className="border border-slate-700 p-1.5 text-right font-mono">
                        {formatRupiah(draft.unitPrice)}
                      </td>
                      <td className="border border-slate-700 p-1.5 text-center">
                        {draft.estTurunJob || '-'}
                      </td>
                      <td className="border border-slate-700 p-1.5 text-center">
                        {draft.targetDeliveryDate || '-'}
                      </td>
                    </tr>
                    {(draft.extraArticles || []).map((row, idx) => (
                      <tr key={row.id}>
                        <td className="border border-slate-700 p-1.5 text-center">{idx + 2}.</td>
                        <td className="border border-slate-700 p-1.5 font-semibold">
                          {row.articleName || '-'}
                        </td>
                        <td className="border border-slate-700 p-1.5">{row.brandName || '-'}</td>
                        <td className="border border-slate-700 p-1.5">{row.category}</td>
                        <td className="border border-slate-700 p-1.5 text-right font-mono">
                          {row.qty.toLocaleString('id-ID')} Pcs
                        </td>
                        <td className="border border-slate-700 p-1.5 text-right font-mono">
                          {formatRupiah(row.unitPrice)}
                        </td>
                        <td className="border border-slate-700 p-1.5 text-center">
                          {row.estTurunJob || '-'}
                        </td>
                        <td className="border border-slate-700 p-1.5 text-center">
                          {row.targetDeliveryDate || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="text-[11px] mb-3 px-1 space-y-0.5">
                  {draft.colorBreakdown && (
                    <div>
                      <b>Rincian Warna:</b> {draft.colorBreakdown} &bull; <b>Booking Line:</b>{' '}
                      {draft.bookingLine || '-'}
                    </div>
                  )}
                  {activeSizesList.length > 0 && (
                    <div>
                      <b>Size Dipilih:</b>{' '}
                      {activeSizesList.map((s) => `${s.label} (${s.qty})`).join(', ')}
                    </div>
                  )}
                  {draft.fabricInHouseDate && (
                    <div>
                      <b>Est. Bahan Masuk:</b> {draft.fabricInHouseDate}
                    </div>
                  )}
                </div>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  Kesepakatan Produk Rijekt
                </div>
                <table className="w-full border-collapse border border-slate-700 text-[11px] mb-3">
                  <thead>
                    <tr className="bg-slate-200">
                      <th className="border border-slate-700 p-1.5 w-8">No</th>
                      <th className="border border-slate-700 p-1.5">Kategory Rijekt</th>
                      <th className="border border-slate-700 p-1.5">Harga</th>
                      <th className="border border-slate-700 p-1.5">Instruksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-700 p-1.5 text-center">1.</td>
                      <td className="border border-slate-700 p-1.5">Rijekt Barang Jadi</td>
                      <td className="border border-slate-700 p-1.5">{agreement.rejectJadiPrice}</td>
                      <td className="border border-slate-700 p-1.5">
                        {agreement.rejectJadiInstruction}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-700 p-1.5 text-center">2.</td>
                      <td className="border border-slate-700 p-1.5">Rijekt Barang Tidak Jadi</td>
                      <td className="border border-slate-700 p-1.5">
                        {agreement.rejectTidakJadiPrice}
                      </td>
                      <td className="border border-slate-700 p-1.5">
                        {agreement.rejectTidakJadiInstruction}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  System Pembayaran dan Catatan
                </div>
                <div className="grid grid-cols-12 gap-y-1 text-[11px] mb-3 px-1">
                  <div className="col-span-3 font-semibold">System Pembayaran</div>
                  <div className="col-span-9">: {agreement.paymentSystem || '-'}</div>
                  <div className="col-span-3 font-semibold">Instruksi Khusus</div>
                  <div className="col-span-9">: {agreement.paymentSpecialInstruction || '-'}</div>
                </div>

                <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-2">
                  Rincian Pengerjaan
                </div>
                {(['persiapan', 'bahanBaku', 'proses', 'delivery'] as SectionKey[]).map(
                  (secKey) => (
                    <div key={secKey} className="mb-3">
                      <table className="w-full text-[11px] border-collapse">
                        <tbody>
                          {agreement[secKey].items.map((item, idx) => (
                            <tr key={item.id}>
                              <td className="w-28 font-semibold align-top py-0.5 pr-2">
                                {idx === 0 ? SECTION_LABELS[secKey] : ''}
                              </td>
                              <td className="py-0.5">&gt; {item.label}</td>
                              <td className="w-24 py-0.5">
                                <span className="chk inline-flex items-center gap-1">
                                  <span className="box inline-block w-3.5 h-3.5 border border-slate-800 text-center leading-3 font-bold">
                                    {item.handler === 'Buyer' ? '✓' : ''}
                                  </span>
                                  <span>Buyer</span>
                                </span>
                              </td>
                              <td className="w-24 py-0.5">
                                <span className="chk inline-flex items-center gap-1">
                                  <span className="box inline-block w-3.5 h-3.5 border border-slate-800 text-center leading-3 font-bold">
                                    {item.handler === 'Garment' ? '✓' : ''}
                                  </span>
                                  <span>Garment</span>
                                </span>
                              </td>
                            </tr>
                          ))}
                          <tr>
                            <td></td>
                            <td colSpan={3} className="pt-1 pb-1.5 border-b border-slate-300">
                              Instruksi Khusus: {agreement[secKey].specialInstruction || '-'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )
                )}

                {draft.detailPhotos && draft.detailPhotos.length > 0 && (
                  <div className="mt-3">
                    <div className="font-bold text-[11px] mb-1">Lampiran Foto Detail Produk:</div>
                    <div className="photos flex flex-wrap gap-2">
                      {draft.detailPhotos.map((src, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={i}
                          src={src}
                          alt={`Foto Detail ${i + 1}`}
                          className="w-28 h-28 object-cover border border-slate-300 rounded"
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="sign flex justify-between mt-8 pt-4 text-[11px]">
                  <div className="sign-col w-48 text-center">
                    <div className="font-bold">Garment</div>
                    <div>CV. Alhijaz Berkah Bersama</div>
                    <div className="sign-space h-14"></div>
                    <div className="sign-line border-t border-slate-800 pt-1">
                      ( ........................................ )
                    </div>
                  </div>
                  <div className="sign-col w-48 text-center">
                    <div>Cianjur, {new Date().toLocaleDateString('id-ID')}</div>
                    <div className="font-bold">Buyer,</div>
                    <div className="sign-space h-14"></div>
                    <div className="sign-line border-t border-slate-800 pt-1">
                      ( {draft.buyerName || '........................................'} )
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-200 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as WizardStep)}
                className="h-9 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
              >
                Tutup
              </button>
            )}
            {!isNew && (
              <button
                type="button"
                onClick={handleCreateRevision}
                className="h-9 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Revisi (#{(draft.revisionNo || 1) + 1})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 4 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as WizardStep)}
                className="h-9 px-4 rounded-xl bg-[#2A1810] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{step === 3 ? 'Output Form CMT' : 'Selanjutnya'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSubmitSave}
              className="h-9 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>Simpan ke Database</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
