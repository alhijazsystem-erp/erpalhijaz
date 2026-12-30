'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Printer,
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
  QuotationOrderNature,
  QuotationSizeEntry,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import { formatRupiah } from '@/lib/utils';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';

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

const INPUT_BASE =
  'w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50/60 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-400 focus:outline-hidden transition-colors';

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
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('alhijaz_custom_categories_v1') : null;
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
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
            { id: 'sz-ALL', label: 'All Size', qty: 0 },
          ];
    return {
      ...initialItem,
      orderNature: initialItem.orderNature || 'NEW',
      ownerApprovalStatus: initialItem.ownerApprovalStatus || 'DRAFT',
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
      colorMatrix:
        initialItem.colorMatrix && initialItem.colorMatrix.length > 0
          ? initialItem.colorMatrix
          : [
              {
                id: 'cm-1',
                colorName: initialItem.colorBreakdown || '',
                sizes: Object.fromEntries(defaultSizes.map((s) => [s.label, Number(s.qty) || 0])),
              },
            ],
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
  const [companyInfo, setCompanyInfo] = useState<{ name: string; address: string }>({
    name: 'CV. ALHIJAZ BERKAH BERSAMA',
    address: 'Bojong, Kec. Karangtengah, Kabupaten Cianjur, Jawa Barat 43281',
  });
  const printAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success || !json?.settings?.company) return;
        const c = json.settings.company;
        setCompanyInfo({
          name: c.name || 'CV. ALHIJAZ BERKAH BERSAMA',
          address: c.address || 'Bojong, Kec. Karangtengah, Kabupaten Cianjur, Jawa Barat 43281',
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

  const allCategoryOptions = useMemo(() => {
    const base = [...BUYER_ORDER_CATEGORY_OPTIONS, ...customCategories];
    if (draft.category && !base.includes(draft.category)) {
      base.push(draft.category);
    }
    return Array.from(new Set(base));
  }, [customCategories, draft.category]);

  const handleSaveCustomCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) {
      setIsAddingCategory(false);
      return;
    }
    if (!allCategoryOptions.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      const next = [...customCategories, trimmed];
      setCustomCategories(next);
      try {
        localStorage.setItem('alhijaz_custom_categories_v1', JSON.stringify(next));
      } catch {}
    }
    setDraft((p) => ({ ...p, category: trimmed as BuyerOrderCategory }));
    setNewCategoryInput('');
    setIsAddingCategory(false);
  };

  const sizeTotal = useMemo(
    () => (draft.customSizes || []).reduce((sum, s) => sum + (Number(s.qty) || 0), 0),
    [draft.customSizes]
  );

  const syncMatrixDraft = (
    nextMatrix: { id: string; colorName: string; sizes: Record<string, number> }[],
    nextSizesList: QuotationSizeEntry[]
  ) => {
    const updatedSizes = nextSizesList.map((sz) => ({
      ...sz,
      qty: nextMatrix.reduce((sum, row) => sum + (Number(row.sizes?.[sz.label]) || 0), 0),
    }));
    const grandTotal = updatedSizes.reduce((sum, s) => sum + (Number(s.qty) || 0), 0);
    const colorSummary = nextMatrix
      .filter((r) => r.colorName.trim())
      .map((r) => {
        const rowSum = updatedSizes.reduce((sum, s) => sum + (Number(r.sizes?.[s.label]) || 0), 0);
        return rowSum > 0 ? `${r.colorName.trim()} (${rowSum})` : r.colorName.trim();
      })
      .join(', ');

    setDraft((p) => ({
      ...p,
      colorMatrix: nextMatrix,
      customSizes: updatedSizes,
      colorBreakdown: colorSummary || p.colorBreakdown,
      estimatedQty: grandTotal > 0 ? grandTotal : p.estimatedQty,
      updatedAt: new Date().toISOString(),
    }));
  };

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
      setValidationError(`Mohon lengkapi ${missing.join(' dan ')} terlebih dahulu.`);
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

    const nextOrderNature = draft.orderNature || 'NEW';
    const nextOwnerStatus =
      nextOrderNature === 'REPEAT'
        ? 'APPROVED_OWNER'
        : !draft.ownerApprovalStatus || draft.ownerApprovalStatus === 'DRAFT'
          ? 'WAITING_OWNER'
          : draft.ownerApprovalStatus;

    const finalItem: QuotationWaitingListItem = {
      ...draft,
      orderNature: nextOrderNature,
      ownerApprovalStatus: nextOwnerStatus,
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
    @page { size: A4 portrait; margin: 10mm 12mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 0; color: #0f172a; font-size: 10px; line-height: 1.35; background: #ffffff; }
    .hdr { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
    .hdr img { height: 42px !important; max-height: 42px !important; width: auto !important; object-fit: contain; flex-shrink: 0; }
    .hdr-title { font-size: 14px; font-weight: 800; letter-spacing: -0.01em; color: #0f172a; }
    .hdr-sub { font-size: 9.5px; color: #475569; margin-top: 2px; }
    .doc-title-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px; font-weight: 800; margin-bottom: 8px; }
    .grid.grid-cols-12 { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); row-gap: 2px; font-size: 10px; margin-bottom: 8px; padding: 0 2px; }
    .col-span-3 { grid-column: span 3 / span 3; font-weight: 600; color: #334155; }
    .col-span-9 { grid-column: span 9 / span 9; color: #0f172a; }
    .sec-bar { background: #e2e8f0 !important; color: #0f172a; font-weight: 700; padding: 4px 8px; margin: 8px 0 5px; font-size: 10px; border-left: 3px solid #0f172a; page-break-after: avoid; break-after: avoid; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    th, td { border: 1px solid #475569; padding: 3.5px 6px; font-size: 9.5px; vertical-align: top; }
    th { background: #e2e8f0 !important; font-weight: 700; text-align: center; color: #0f172a; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .font-semibold { font-weight: 600; }
    .font-bold { font-weight: 700; }
    .w-8 { width: 28px; }
    .w-24 { width: 78px; }
    .w-28 { width: 105px; }
    .meta-notes { font-size: 9.5px; margin-bottom: 8px; padding: 0 2px; line-height: 1.45; }
    .rincian-sec { break-inside: avoid; page-break-inside: avoid; margin-bottom: 6px; }
    .rincian-sec table { margin-bottom: 0; }
    .rincian-sec td { border-color: #cbd5e1; padding: 2.5px 5px; font-size: 9.5px; }
    .chk { display: inline-flex; align-items: center; gap: 4px; }
    .box { display: inline-block; width: 11px; height: 11px; border: 1px solid #0f172a; text-align: center; line-height: 10px; font-size: 9px; font-weight: 700; }
    .photos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
    .photos img { width: 105px; height: 105px; object-fit: cover; border: 1px solid #cbd5e1; border-radius: 4px; }
    .sign { display: flex; justify-content: space-between; margin-top: 18px; padding-top: 8px; break-inside: avoid; page-break-inside: avoid; }
    .sign-col { width: 40%; text-align: center; font-size: 10px; }
    .sign-space { height: 48px; }
    .sign-line { border-top: 1px solid #0f172a; padding-top: 4px; font-weight: 600; }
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
      <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
        <div className="bg-slate-50/80 px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
          <h4 className="font-semibold text-slate-800 text-[13px]">{SECTION_LABELS[secKey]}</h4>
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
            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="h-3 w-3" /> Tambah
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {section.items.map((row: CmtChecklistRow) => (
            <div key={row.id} className="px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-50/60">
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
                className="flex-1 min-w-0 h-8 px-2 rounded-md border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white text-[12.5px] text-slate-700 focus:outline-hidden"
              />
              {/* Segmented Control Lembut: Buyer / Garment */}
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/70 shrink-0">
                {(['Buyer', 'Garment'] as const).map((opt) => {
                  const active = row.handler === opt;
                  return (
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
                      className={`px-2.5 h-6 rounded-md text-[11px] font-semibold cursor-pointer transition-all ${
                        active
                          ? opt === 'Buyer'
                            ? 'bg-white text-sky-700 shadow-xs ring-1 ring-slate-200'
                            : 'bg-white text-orange-700 shadow-xs ring-1 ring-slate-200'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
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
                className="p-1 text-slate-300 hover:text-rose-600 cursor-pointer transition-colors"
                title="Hapus baris"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="p-2.5 bg-slate-50/50 border-t border-slate-100">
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
            className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-400 focus:outline-hidden"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Clean, Calm Enterprise Modal Header */}
        <div className="bg-white border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">
                {isNew ? 'Quotation Baru' : draft.quotationNo}
              </span>
              <span>&bull;</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                Rev #{draft.revisionNo || 1}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 font-medium border border-orange-200/70">
                {draft.businessModel || 'CMT'}
              </span>
              <span className="hidden sm:inline text-slate-400">|</span>
              <span className="hidden sm:inline font-medium text-slate-600">
                {totalOrderQtyAllRows.toLocaleString('id-ID')} Pcs &bull;{' '}
                {formatRupiah(totalContractValueAllRows)}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              Form Penawaran &amp; Perjanjian Pekerjaan CMT
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Calm Numbered Stepper */}
        <div className="bg-slate-50/80 border-b border-slate-200 px-5 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { num: 1 as WizardStep, label: 'Buyer & Artikel' },
            { num: 2 as WizardStep, label: 'Harga, Reject & Bayar' },
            { num: 3 as WizardStep, label: 'Rincian Pengerjaan' },
            { num: 4 as WizardStep, label: 'Output Form CMT' },
          ].map((s, idx) => {
            const active = step === s.num;
            const passed = step > s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${
                      active
                        ? 'bg-orange-600 text-white'
                        : passed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {passed ? <Check className="h-3 w-3" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </button>
                {idx < 3 && <div className="h-px w-4 bg-slate-200 shrink-0 hidden sm:block" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Modal Body — Soft Surface & Generous Breathing Room */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/50">
          {validationError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {draft.ownerApprovalStatus === 'REVISE_PRICE_OWNER' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold">
                  Revisi Harga dari Owner: {formatRupiah(draft.ownerRevisedPrice || 0)}/pcs
                </div>
                {draft.ownerApprovalNote && (
                  <div className="text-amber-800 mt-0.5">Catatan Owner: {draft.ownerApprovalNote}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    unitPrice: p.ownerRevisedPrice || p.unitPrice,
                    ownerApprovalStatus: 'WAITING_OWNER',
                    revisionNo: (p.revisionNo || 1) + 1,
                    buyerApproval: 'PENDING',
                  }))
                }
                className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
              >
                Terapkan Harga Revisi &amp; Ajukan Ulang
              </button>
            </div>
          )}

          {draft.ownerApprovalStatus === 'REJECTED_OWNER' && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold">Quotation Ditolak oleh Owner</div>
                {draft.ownerApprovalNote && (
                  <div className="text-rose-700 mt-0.5">Alasan: {draft.ownerApprovalNote}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    ownerApprovalStatus: 'WAITING_OWNER',
                    revisionNo: (p.revisionNo || 1) + 1,
                    buyerApproval: 'PENDING',
                  }))
                }
                className="h-8 px-3 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Ajukan Ulang ke Owner
              </button>
            </div>
          )}

          {/* STEP 1: BUYER, ARTIKEL, WARNA & SIZE */}
          {step === 1 && (
            <div className="space-y-5">
              {/* Data Buyer */}
              <section className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Informasi Factory / Buyer</h3>
                    <p className="text-xs text-slate-500">
                      Pilih dari database buyer atau isi data baru di bawah.
                    </p>
                  </div>
                  {buyerProfiles.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => handleSelectExistingBuyer(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium text-xs focus:bg-white focus:border-slate-400 focus:outline-hidden"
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Factory / Buyer <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={draft.buyerName}
                      onChange={(e) => {
                        setValidationError(null);
                        setDraft((p) => ({ ...p, buyerName: e.target.value }));
                      }}
                      placeholder="Nama PT / Brand / Owner"
                      className={`${INPUT_BASE} font-medium ${
                        validationError && !draft.buyerName.trim()
                          ? 'border-rose-400 bg-rose-50/30'
                          : ''
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      No. HP / WhatsApp
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={draft.buyerPhone || ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          buyerPhone: e.target.value.replace(/\D/g, ''),
                        }))
                      }
                      placeholder="08xxxxxxxxxx (hanya angka)"
                      className={`${INPUT_BASE} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">Alamat</label>
                    <input
                      type="text"
                      value={draft.buyerAddress || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, buyerAddress: e.target.value }))}
                      placeholder="Alamat lengkap buyer"
                      className={INPUT_BASE}
                    />
                  </div>
                </div>

                {!buyerExistsInMaster && draft.buyerName.trim() && (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50/70 border border-emerald-200/80 px-3 py-1.5 rounded-lg cursor-pointer">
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
              </section>

              {/* Detail Artikel & Jadwal */}
              <section className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
                <div className="pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">
                    Detail Penawaran, Artikel &amp; Jadwal
                  </h3>
                  <p className="text-xs text-slate-500">
                    Nomor quotation, model bisnis, daftar artikel, warna, dan rincian size.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      No. Quotation
                    </label>
                    <input
                      type="text"
                      value={draft.quotationNo}
                      onChange={(e) => setDraft((p) => ({ ...p, quotationNo: e.target.value }))}
                      className={`${INPUT_BASE} font-mono font-semibold`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">Model</label>
                    <select
                      value={draft.businessModel || 'CMT'}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, businessModel: e.target.value as 'CMT' | 'FOB' }))
                      }
                      className={`${INPUT_BASE} font-medium`}
                    >
                      <option value="CMT">CMT (Makloon)</option>
                      <option value="FOB">FOB (Full Order)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Berlaku Sampai
                    </label>
                    <input
                      type="date"
                      value={draft.validUntil || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, validUntil: e.target.value }))}
                      className={INPUT_BASE}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Est. Bahan Masuk
                    </label>
                    <input
                      type="date"
                      value={draft.fabricInHouseDate || ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, fabricInHouseDate: e.target.value }))
                      }
                      className={INPUT_BASE}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Tipe Order
                    </label>
                    <select
                      value={draft.orderNature || 'NEW'}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          orderNature: e.target.value as QuotationOrderNature,
                        }))
                      }
                      className={`${INPUT_BASE} font-semibold`}
                    >
                      <option value="NEW">Order Baru (Wajib ACC Owner)</option>
                      <option value="REPEAT">Repeat Order</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Status Buyer
                    </label>
                    <select
                      value={draft.buyerApproval}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          buyerApproval: e.target.value as QuotationApprovalStatus,
                        }))
                      }
                      className={`${INPUT_BASE} font-semibold`}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="APPROVED">APPROVED (ACC)</option>
                      <option value="REVISION">PENGAJUAN ULANG</option>
                      <option value="REJECTED">DITOLAK / BATAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Nama Pekerjaan / Artikel #1 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={draft.articleName}
                      onChange={(e) => {
                        setValidationError(null);
                        setDraft((p) => ({ ...p, articleName: e.target.value }));
                      }}
                      placeholder="Contoh: Gamis Twill Series A"
                      className={`${INPUT_BASE} font-medium ${
                        validationError && !draft.articleName.trim()
                          ? 'border-rose-400 bg-rose-50/30'
                          : ''
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Brand / Label
                    </label>
                    <input
                      type="text"
                      value={draft.brandName}
                      onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
                      className={INPUT_BASE}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Kategori
                    </label>
                    {isAddingCategory ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          placeholder="Nama kategori baru..."
                          value={newCategoryInput}
                          onChange={(e) => setNewCategoryInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveCustomCategory();
                            } else if (e.key === 'Escape') {
                              setIsAddingCategory(false);
                              setNewCategoryInput('');
                            }
                          }}
                          className={INPUT_BASE}
                        />
                        <button
                          type="button"
                          onClick={handleSaveCustomCategory}
                          className="h-9 px-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold cursor-pointer shrink-0"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingCategory(false);
                            setNewCategoryInput('');
                          }}
                          className="h-9 px-2 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs cursor-pointer shrink-0"
                        >
                          &times;
                        </button>
                      </div>
                    ) : (
                      <select
                        value={draft.category}
                        onChange={(e) => {
                          if (e.target.value === '__ADD_CUSTOM__') {
                            setIsAddingCategory(true);
                            setNewCategoryInput('');
                            return;
                          }
                          setDraft((p) => ({
                            ...p,
                            category: e.target.value as BuyerOrderCategory,
                          }));
                        }}
                        className={INPUT_BASE}
                      >
                        {allCategoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="__ADD_CUSTOM__">+ Tambah Kategori Sendiri...</option>
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Jumlah / QTY (Pcs)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.estimatedQty}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, estimatedQty: Number(e.target.value) || 0 }))
                      }
                      className={`${INPUT_BASE} font-mono font-semibold`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Harga Penawaran (Rp/Pcs)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.unitPrice}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, unitPrice: Number(e.target.value) || 0 }))
                      }
                      className={`${INPUT_BASE} font-mono font-semibold`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Est Turun Job
                    </label>
                    <input
                      type="date"
                      value={draft.estTurunJob || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, estTurunJob: e.target.value }))}
                      className={INPUT_BASE}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Date Line (Kirim)
                    </label>
                    <input
                      type="date"
                      value={draft.targetDeliveryDate}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, targetDeliveryDate: e.target.value }))
                      }
                      className={INPUT_BASE}
                    />
                  </div>
                </div>

                {/* Extra Articles */}
                {(draft.extraArticles || []).map((row: QuotationArticleRow, idx: number) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-2 sm:grid-cols-8 gap-2 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200"
                  >
                    <input
                      type="text"
                      placeholder={`Artikel #${idx + 2}`}
                      value={row.articleName}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).map((x) =>
                            x.id === row.id ? { ...x, articleName: e.target.value } : x
                          ),
                        }))
                      }
                      className="col-span-2 h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium"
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
                      className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs"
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
                      className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs"
                    >
                      {allCategoryOptions.map((c) => (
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
                      className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-mono text-right"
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
                      className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-mono text-right"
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
                      className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          extraArticles: (p.extraArticles || []).filter((x) => x.id !== row.id),
                        }))
                      }
                      className="h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3">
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
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Baris Artikel
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">WL / Booking Line:</span>
                    <input
                      type="text"
                      value={draft.bookingLine}
                      onChange={(e) => setDraft((p) => ({ ...p, bookingLine: e.target.value }))}
                      className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Sales / PIC:</span>
                    <select
                      value={draft.salesName || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, salesName: e.target.value }))}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden cursor-pointer"
                    >
                      <option value="">-- Pilih Sales --</option>
                      {getOfficialEmployees()
                        .filter((e) => (e.division === 'marketing' || e.division === 'digital_marketing') && e.status !== 'NONAKTIF')
                        .map((emp) => (
                          <option key={emp.id} value={emp.fullName}>
                            {emp.fullName}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* Matrix Rincian Warna × Size + Foto */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-800">
                        Rincian Order Warna &times; Size{' '}
                        <span className="text-orange-700 font-bold">
                          (Total: {sizeTotal.toLocaleString('id-ID')} Pcs)
                        </span>
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Isi qty per warna dan ukuran agar jelas setiap warna dapat size apa saja.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Tambah size (3XL, 4XL)..."
                        value={newSizeLabel}
                        onChange={(e) => setNewSizeLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newSizeLabel.trim()) {
                            e.preventDefault();
                            const lbl = newSizeLabel.trim().toUpperCase();
                            const currentSizes = draft.customSizes || [];
                            if (!currentSizes.some((s) => s.label.toUpperCase() === lbl)) {
                              syncMatrixDraft(draft.colorMatrix || [], [
                                ...currentSizes,
                                { id: `sz-${Date.now()}`, label: lbl, qty: 0 },
                              ]);
                            }
                            setNewSizeLabel('');
                          }
                        }}
                        className="w-36 h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50/60 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newSizeLabel.trim()) return;
                          const lbl = newSizeLabel.trim().toUpperCase();
                          const currentSizes = draft.customSizes || [];
                          if (!currentSizes.some((s) => s.label.toUpperCase() === lbl)) {
                            syncMatrixDraft(draft.colorMatrix || [], [
                              ...currentSizes,
                              { id: `sz-${Date.now()}`, label: lbl, qty: 0 },
                            ]);
                          }
                          setNewSizeLabel('');
                        }}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="h-3 w-3" /> Size
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMatrix = [
                            ...(draft.colorMatrix || []),
                            { id: `cm-${Date.now()}`, colorName: '', sizes: {} },
                          ];
                          syncMatrixDraft(nextMatrix, draft.customSizes || []);
                        }}
                        className="h-8 px-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" /> Warna
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 font-semibold">
                          <th className="py-2 px-2.5 border-r border-slate-200 min-w-[140px]">Warna</th>
                          {(draft.customSizes || []).map((sz) => (
                            <th key={sz.id} className="py-2 px-1.5 border-r border-slate-200 text-center min-w-[66px]">
                              <div className="inline-flex items-center gap-1">
                                <span>{sz.label}</span>
                                {(draft.customSizes || []).length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextSizes = (draft.customSizes || []).filter((x) => x.id !== sz.id);
                                      syncMatrixDraft(draft.colorMatrix || [], nextSizes);
                                    }}
                                    title={`Hapus kolom ${sz.label}`}
                                    className="text-slate-400 hover:text-rose-600 font-bold cursor-pointer"
                                  >
                                    &times;
                                  </button>
                                )}
                              </div>
                            </th>
                          ))}
                          <th className="py-2 px-2.5 border-r border-slate-200 text-right w-20">Total</th>
                          <th className="py-2 px-1.5 text-center w-9"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/80">
                        {(draft.colorMatrix || []).map((row) => {
                          const rowSum = (draft.customSizes || []).reduce(
                            (sum, s) => sum + (Number(row.sizes?.[s.label]) || 0),
                            0
                          );
                          return (
                            <tr key={row.id} className="even:bg-slate-50/60 divide-x divide-slate-200/80">
                              <td className="p-1.5">
                                <input
                                  type="text"
                                  placeholder="Contoh: Hitam, Sage..."
                                  value={row.colorName}
                                  onChange={(e) => {
                                    const nextMatrix = (draft.colorMatrix || []).map((r) =>
                                      r.id === row.id ? { ...r, colorName: e.target.value } : r
                                    );
                                    syncMatrixDraft(nextMatrix, draft.customSizes || []);
                                  }}
                                  className="w-full h-7 px-2 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800"
                                />
                              </td>
                              {(draft.customSizes || []).map((sz) => (
                                <td key={sz.id} className="p-1">
                                  <input
                                    type="number"
                                    min={0}
                                    value={row.sizes?.[sz.label] ?? 0}
                                    onChange={(e) => {
                                      const val = Number(e.target.value) || 0;
                                      const nextMatrix = (draft.colorMatrix || []).map((r) =>
                                        r.id === row.id
                                          ? { ...r, sizes: { ...(r.sizes || {}), [sz.label]: val } }
                                          : r
                                      );
                                      syncMatrixDraft(nextMatrix, draft.customSizes || []);
                                    }}
                                    className="w-full h-7 px-1 rounded-md border border-slate-200 bg-white text-right font-mono font-semibold text-xs text-slate-800"
                                  />
                                </td>
                              ))}
                              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900 bg-slate-50/70">
                                {rowSum.toLocaleString('id-ID')}
                              </td>
                              <td className="p-1 text-center">
                                {(draft.colorMatrix || []).length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextMatrix = (draft.colorMatrix || []).filter((r) => r.id !== row.id);
                                      syncMatrixDraft(nextMatrix, draft.customSizes || []);
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                    title="Hapus warna"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-100/90 border-t border-slate-300 font-bold text-slate-800 divide-x divide-slate-200">
                          <td className="py-2 px-2.5">Total per Size</td>
                          {(draft.customSizes || []).map((sz) => (
                            <td key={sz.id} className="py-2 px-1.5 text-right font-mono">
                              {(Number(sz.qty) || 0).toLocaleString('id-ID')}
                            </td>
                          ))}
                          <td className="py-2 px-2.5 text-right font-mono text-orange-700">
                            {sizeTotal.toLocaleString('id-ID')}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">

                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Foto Detail Produk
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors">
                        <Camera className="h-3.5 w-3.5 text-slate-500" />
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
                            className="h-9 w-9 object-cover rounded-lg border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                detailPhotos: (p.detailPhotos || []).filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute -top-1.5 -right-1.5 bg-slate-800 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] cursor-pointer"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* STEP 2: HARGA, MARGIN INTERNAL, REJECT & PEMBAYARAN */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Guardrail Internal */}
              <section className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-slate-500" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Kontrol Margin Internal &amp; Catatan Revisi
                      </h3>
                      <p className="text-xs text-slate-500">
                        Data ini hanya untuk internal Sales &amp; Owner (tidak ikut tercetak ke Buyer).
                      </p>
                    </div>
                  </div>
                  {isBelowHpp ? (
                    <span className="px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                      Harga di Bawah HPP
                    </span>
                  ) : isBelowMinPrice ? (
                    <span className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                      Di Bawah Harga Min Owner
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                      Margin Aman
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Est. HPP / Pcs (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.estHppPerPcs ?? 0}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, estHppPerPcs: Number(e.target.value) || 0 }))
                      }
                      className={`${INPUT_BASE} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Harga Min Owner (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.minPricePerPcs ?? 0}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, minPricePerPcs: Number(e.target.value) || 0 }))
                      }
                      className={`${INPUT_BASE} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Alasan Revisi / Alasan Ditolak
                    </label>
                    <input
                      type="text"
                      placeholder="Misal: Buyer minta nego Rp 19.000 / Slot line penuh..."
                      value={draft.revisionReason || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, revisionReason: e.target.value }))}
                      className={INPUT_BASE}
                    />
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <section className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
                    Kesepakatan Produk Rijekt
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Rijekt Barang Jadi (Harga)
                      </label>
                      <input
                        type="text"
                        value={agreement.rejectJadiPrice}
                        onChange={(e) =>
                          updateAgreement((p) => ({ ...p, rejectJadiPrice: e.target.value }))
                        }
                        className={INPUT_BASE}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Instruksi
                      </label>
                      <input
                        type="text"
                        value={agreement.rejectJadiInstruction}
                        onChange={(e) =>
                          updateAgreement((p) => ({ ...p, rejectJadiInstruction: e.target.value }))
                        }
                        className={INPUT_BASE}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Rijekt Tidak Jadi (Harga)
                      </label>
                      <input
                        type="text"
                        value={agreement.rejectTidakJadiPrice}
                        onChange={(e) =>
                          updateAgreement((p) => ({ ...p, rejectTidakJadiPrice: e.target.value }))
                        }
                        className={INPUT_BASE}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Instruksi
                      </label>
                      <input
                        type="text"
                        value={agreement.rejectTidakJadiInstruction}
                        onChange={(e) =>
                          updateAgreement((p) => ({
                            ...p,
                            rejectTidakJadiInstruction: e.target.value,
                          }))
                        }
                        className={INPUT_BASE}
                      />
                    </div>
                  </div>
                </section>

                <section className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
                    System Pembayaran &amp; Catatan
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      System Pembayaran
                    </label>
                    <input
                      type="text"
                      value={agreement.paymentSystem}
                      onChange={(e) =>
                        updateAgreement((p) => ({ ...p, paymentSystem: e.target.value }))
                      }
                      className={`${INPUT_BASE} font-medium`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Instruksi Khusus
                    </label>
                    <input
                      type="text"
                      value={agreement.paymentSpecialInstruction}
                      onChange={(e) =>
                        updateAgreement((p) => ({ ...p, paymentSpecialInstruction: e.target.value }))
                      }
                      placeholder="Catatan pembayaran / termin khusus..."
                      className={INPUT_BASE}
                    />
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* STEP 3: RINCIAN PENGERJAAN (SEIMBANG 2 KOLOM TANPA RUANG KOSONG) */}
          {step === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div className="space-y-5">
                {renderChecklistEditor('persiapan')}
                {renderChecklistEditor('proses')}
                {renderChecklistEditor('delivery')}
              </div>
              <div>{renderChecklistEditor('bahanBaku')}</div>
            </div>
          )}

          {/* STEP 4: OUTPUT FORM PERJANJIAN PEKERJAAN CMT */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
                <span className="text-xs font-medium text-slate-600">
                  Preview dokumen resmi siap cetak atau simpan PDF.
                </span>
                <button
                  type="button"
                  onClick={handlePrintCmtForm}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Download PDF</span>
                </button>
              </div>

              <div
                ref={printAreaRef}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900 shadow-2xs max-w-[210mm] mx-auto"
              >
                <div className="hdr flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
                  <div>
                    <div className="hdr-title text-base sm:text-lg font-extrabold tracking-tight">
                      {companyInfo.name}
                    </div>
                    <div className="hdr-sub text-[11px] text-slate-600">{companyInfo.address}</div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/alhijaz-logo.png"
                    alt="Alhijaz Berkah Bersama"
                    className="h-10 w-auto object-contain"
                  />
                </div>

                <div className="doc-title-row flex flex-wrap items-center justify-between gap-2 font-extrabold text-xs sm:text-sm mb-2">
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

                {draft.colorMatrix && draft.colorMatrix.some((r) => r.colorName.trim()) && (
                  <div className="mb-3">
                    <div className="sec-bar bg-slate-200 font-bold px-2 py-1 text-[11px] mb-1">
                      Rincian Warna &times; Size
                    </div>
                    <table className="w-full border-collapse border border-slate-700 text-[10px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-700 p-1 text-left">Warna</th>
                          {activeSizesList.map((s) => (
                            <th key={s.id} className="border border-slate-700 p-1 text-center">{s.label}</th>
                          ))}
                          <th className="border border-slate-700 p-1 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {draft.colorMatrix
                          .filter((r) => r.colorName.trim())
                          .map((r) => {
                            const rSum = activeSizesList.reduce((sum, s) => sum + (Number(r.sizes?.[s.label]) || 0), 0);
                            return (
                              <tr key={r.id}>
                                <td className="border border-slate-700 p-1 font-semibold">{r.colorName}</td>
                                {activeSizesList.map((s) => (
                                  <td key={s.id} className="border border-slate-700 p-1 text-center font-mono">
                                    {Number(r.sizes?.[s.label]) || 0}
                                  </td>
                                ))}
                                <td className="border border-slate-700 p-1 text-right font-mono font-bold">
                                  {rSum}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="meta-notes text-[11px] mb-3 px-1 space-y-0.5">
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
                    <div key={secKey} className="rincian-sec mb-3">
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

        {/* Clean Modal Footer */}
        <div className="border-t border-slate-200 bg-white px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as WizardStep)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer transition-colors"
              >
                Tutup
              </button>
            )}
            {!isNew && (
              <button
                type="button"
                onClick={handleCreateRevision}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Revisi (#{(draft.revisionNo || 1) + 1})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as WizardStep)}
                className="h-9 px-5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <span>{step === 3 ? 'Output Form CMT' : 'Selanjutnya'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSubmitSave}
                className="h-9 px-5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs transition-colors"
              >
                <Check className="h-4 w-4" />
                <span>Simpan ke Database</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
