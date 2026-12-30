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
  ImagePlus,
  MapPin,
  Package,
  AlertTriangle,
  Hand,
  MousePointer2,
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Undo2,
  Redo2,
} from 'lucide-react';
import { GarmentSopOrder, SampleEngineeringRecord } from '@/lib/garmentSopTypes';
import { QuotationWaitingListItem } from '@/lib/commercialMasterTypes';
import {
  ColorSampleComboRow,
  ColorSizeMatrixRow,
  CommercialFixOrderRecord,
  createInitialCommercialFixOrder,
  FabricTestReport,
  SketchAnnotationPin,
} from '@/lib/commercialFixOrderTypes';
import { formatRupiah } from '@/lib/utils';

export type FixOrderTab = 1 | 2 | 3 | 4 | 5 | 6;

interface FixOrderModalProps {
  order: GarmentSopOrder;
  record?: CommercialFixOrderRecord;
  sourceQuotation?: QuotationWaitingListItem;
  sampleRecord?: SampleEngineeringRecord;
  initialTab?: FixOrderTab;
  isSaving?: boolean;
  isOwnerOrAdmin?: boolean;
  onClose: () => void;
  onSave: (nextRec: CommercialFixOrderRecord, notice: string) => void;
  onUpdateSampleStatus?: (orderId: string, nextStatus: 'PENDING' | 'REVISI' | 'ACC') => void;
  onSendToSample?: (orderId: string) => void;
}

const ALL_PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'All Size'] as const;
const CORE_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

const readImageAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const FixOrderModal: React.FC<FixOrderModalProps> = ({
  order,
  record,
  sourceQuotation,
  sampleRecord,
  initialTab = 1,
  isSaving = false,
  isOwnerOrAdmin = false,
  onClose,
  onSave,
  onUpdateSampleStatus,
  onSendToSample,
}) => {
  const [tab, setTab] = useState<FixOrderTab>(initialTab);

  const buildMergedDraft = (): CommercialFixOrderRecord => {
    const base = record ? { ...record } : createInitialCommercialFixOrder(order);
    const merged: CommercialFixOrderRecord = sourceQuotation
      ? {
          ...base,
          quotationRefNo: sourceQuotation.quotationNo || base.quotationRefNo,
          buyerPhone: sourceQuotation.buyerPhone || base.buyerPhone,
          brandName: sourceQuotation.brandName || base.brandName || sourceQuotation.buyerName,
          priceCmtOrSample:
            Number(sourceQuotation.ownerRevisedPrice || sourceQuotation.unitPrice) ||
            base.priceCmtOrSample,
          datelineMassalOrSample:
            sourceQuotation.targetDeliveryDate || base.datelineMassalOrSample || order.dueDate,
        }
      : base;

    if (!merged.activeSizeColumns || merged.activeSizeColumns.length === 0) {
      merged.activeSizeColumns = [
        'S',
        'M',
        'L',
        'XL',
        'XXL',
        ...(merged.customSizeLabels || []),
      ];
    }
    if (!merged.specTableRows || merged.specTableRows.length === 0) {
      merged.specTableRows = [
        { id: 'spec-1', no: 1, description: 'Lingkar Dada', values: {}, note: '' },
        { id: 'spec-2', no: 2, description: 'Panjang Tangan', values: {}, note: '' },
        { id: 'spec-3', no: 3, description: 'Panjang Baju / Dress', values: {}, note: '' },
      ];
    }
    return merged;
  };

  const [draft, setDraft] = useState<CommercialFixOrderRecord>(buildMergedDraft);
  const [newSizeInput, setNewSizeInput] = useState('');
  const [sketchTool, setSketchTool] = useState<'draw' | 'select' | 'hand'>('draw');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [sketchZoom, setSketchZoom] = useState<number>(1);
  const [sketchPan, setSketchPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pinPast, setPinPast] = useState<SketchAnnotationPin[][]>([]);
  const [pinFuture, setPinFuture] = useState<SketchAnnotationPin[][]>([]);
  const preDragPinsRef = useRef<SketchAnnotationPin[] | null>(null);
  const [activeStyle, setActiveStyle] = useState<{
    color: string;
    strokeWidth: 'thin' | 'medium' | 'thick';
    strokeStyle: 'solid' | 'dashed' | 'dotted';
    endCap: 'arrow' | 'dot' | 'none';
  }>({
    color: '#C45D27',
    strokeWidth: 'medium',
    strokeStyle: 'solid',
    endCap: 'arrow',
  });
  const [dragState, setDragState] = useState<{
    mode: 'new' | 'move-pin' | 'move-target' | 'pan';
    pinIndex?: number;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    panStartX?: number;
    panStartY?: number;
  } | null>(null);
  const sketchBoxRef = useRef<HTMLDivElement>(null);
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

  const activeSizes = useMemo(
    () =>
      draft.activeSizeColumns && draft.activeSizeColumns.length > 0
        ? draft.activeSizeColumns
        : ['S', 'M', 'L', 'XL', 'XXL'],
    [draft.activeSizeColumns]
  );

  const availableSizeChoices = useMemo(() => {
    const combined = [...ALL_PRESET_SIZES, ...(draft.customSizeLabels || [])];
    return Array.from(new Set(combined));
  }, [draft.customSizeLabels]);

  const matrixRows: ColorSizeMatrixRow[] = useMemo(
    () => draft.colorSizeMatrix || [],
    [draft.colorSizeMatrix]
  );

  const getCellQty = (row: ColorSizeMatrixRow, sz: string): number => {
    if ((CORE_SIZES as readonly string[]).includes(sz)) {
      return Number((row as any)[sz]) || 0;
    }
    return Number(row.customSizes?.[sz]) || 0;
  };

  const setCellQty = (row: ColorSizeMatrixRow, sz: string, val: number): ColorSizeMatrixRow => {
    if ((CORE_SIZES as readonly string[]).includes(sz)) {
      return { ...row, [sz]: val };
    }
    return { ...row, customSizes: { ...(row.customSizes || {}), [sz]: val } };
  };

  const rowTotal = (row: ColorSizeMatrixRow) =>
    activeSizes.reduce((sum, sz) => sum + getCellQty(row, sz), 0);

  const matrixGrandTotal = useMemo(
    () => matrixRows.reduce((sum, r) => sum + rowTotal(r), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matrixRows, activeSizes]
  );

  const targetQtyTotal = useMemo(
    () => (matrixGrandTotal > 0 ? matrixGrandTotal : order.estimatedQty || 0),
    [matrixGrandTotal, order.estimatedQty]
  );

  const subtotalNilai = targetQtyTotal * (Number(draft.priceCmtOrSample) || 0);
  const taxAmount = Math.round((subtotalNilai * (Number(draft.taxPercent) || 0)) / 100);
  const grandTotalNilai = subtotalNilai + taxAmount + (Number(draft.additionalCost) || 0);

  const toggleActiveSize = (sz: string) => {
    if (isLocked) return;
    setDraft((prev) => {
      const current = prev.activeSizeColumns || ['S', 'M', 'L', 'XL', 'XXL'];
      if (current.includes(sz)) {
        if (current.length <= 1) return prev;
        return { ...prev, activeSizeColumns: current.filter((x) => x !== sz) };
      }
      return { ...prev, activeSizeColumns: [...current, sz] };
    });
  };

  const handleAddCustomSize = () => {
    const clean = newSizeInput.trim();
    if (!clean) return;
    setDraft((prev) => ({
      ...prev,
      customSizeLabels: Array.from(new Set([...(prev.customSizeLabels || []), clean])),
      activeSizeColumns: Array.from(
        new Set([...(prev.activeSizeColumns || ['S', 'M', 'L', 'XL', 'XXL']), clean])
      ),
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

  const selectedPin = useMemo(
    () => (draft.sketchPins || []).find((p) => p.id === selectedPinId) || null,
    [draft.sketchPins, selectedPinId]
  );

  const currentProps = selectedPin
    ? {
        color: selectedPin.color || '#C45D27',
        strokeWidth: selectedPin.strokeWidth || 'medium',
        strokeStyle: selectedPin.strokeStyle || 'solid',
        endCap: selectedPin.endCap || 'arrow',
      }
    : activeStyle;

  const syncSpecRowsWithPins = (
    nextPins: SketchAnnotationPin[],
    prevRows: NonNullable<CommercialFixOrderRecord['specTableRows']>
  ): NonNullable<CommercialFixOrderRecord['specTableRows']> => {
    const pinRowPrefix = 'spec-pin-';
    const untouchedDefaults = new Set(['spec-1', 'spec-2', 'spec-3']);
    const existingByPinId = new Map(
      prevRows
        .filter((r) => r.id.startsWith(pinRowPrefix))
        .map((r) => [r.id.slice(pinRowPrefix.length), r])
    );
    const manualRows = prevRows.filter((r) => {
      if (r.id.startsWith(pinRowPrefix)) return false;
      if (untouchedDefaults.has(r.id) && nextPins.length > 0) {
        const hasValues = Object.values(r.values || {}).some((v) => String(v || '').trim() !== '');
        return hasValues;
      }
      return true;
    });

    const pinRows = nextPins.map((pin, idx) => {
      const existing = existingByPinId.get(pin.id);
      return {
        id: `${pinRowPrefix}${pin.id}`,
        no: idx + 1,
        description: pin.label || `Detail #${pin.number}`,
        values: existing?.values || {},
        note: existing?.note || '',
      };
    });

    return [...pinRows, ...manualRows].map((r, i) => ({ ...r, no: i + 1 }));
  };

  const pushPinsHistory = (prevPins: SketchAnnotationPin[]) => {
    setPinPast((past) => [...past.slice(-29), prevPins]);
    setPinFuture([]);
  };

  const handleUndoPins = () => {
    if (pinPast.length === 0 || isLocked) return;
    const previous = pinPast[pinPast.length - 1];
    setPinPast((past) => past.slice(0, -1));
    setPinFuture((future) => [draft.sketchPins || [], ...future]);
    setDraft((prev) => ({
      ...prev,
      sketchPins: previous,
      specTableRows: syncSpecRowsWithPins(previous, prev.specTableRows || []),
    }));
  };

  const handleRedoPins = () => {
    if (pinFuture.length === 0 || isLocked) return;
    const next = pinFuture[0];
    setPinFuture((future) => future.slice(1));
    setPinPast((past) => [...past, draft.sketchPins || []]);
    setDraft((prev) => ({
      ...prev,
      sketchPins: next,
      specTableRows: syncSpecRowsWithPins(next, prev.specTableRows || []),
    }));
  };

  const updateStyleProp = <K extends keyof typeof activeStyle>(
    key: K,
    val: (typeof activeStyle)[K]
  ) => {
    setActiveStyle((prev) => ({ ...prev, [key]: val }));
    if (selectedPinId && !isLocked) {
      pushPinsHistory(draft.sketchPins || []);
      setDraft((prev) => ({
        ...prev,
        sketchPins: (prev.sketchPins || []).map((p) =>
          p.id === selectedPinId ? { ...p, [key]: val } : p
        ),
      }));
    }
  };

  const getStrokeWidthNum = (w?: 'thin' | 'medium' | 'thick') =>
    w === 'thin' ? 0.32 : w === 'thick' ? 0.85 : 0.52;

  const getStrokeDash = (s?: 'solid' | 'dashed' | 'dotted') =>
    s === 'dashed' ? '2.2 1.4' : s === 'dotted' ? '0.6 1.2' : undefined;

  const getSketchPercent = (clientX: number, clientY: number) => {
    const el = sketchBoxRef.current;
    if (!el) return { x: 50, y: 50 };
    const rect = el.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, Math.round(((clientX - rect.left) / rect.width) * 1000) / 10));
    const y = Math.min(100, Math.max(0, Math.round(((clientY - rect.top) / rect.height) * 1000) / 10));
    return { x, y };
  };

  const handleSketchPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draft.sketchImageUrl) return;
    if (sketchTool === 'hand') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragState({
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY,
        panStartX: sketchPan.x,
        panStartY: sketchPan.y,
      });
      return;
    }
    if (sketchTool === 'select') {
      setSelectedPinId(null);
      return;
    }
    if (isLocked) return;
    const { x, y } = getSketchPercent(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({ mode: 'new', startX: x, startY: y, curX: x, curY: y });
  };

  const handleSketchPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    if (dragState.mode === 'pan') {
      setSketchPan({
        x: (dragState.panStartX || 0) + (e.clientX - dragState.startX),
        y: (dragState.panStartY || 0) + (e.clientY - dragState.startY),
      });
      return;
    }
    if (isLocked) return;
    const { x, y } = getSketchPercent(e.clientX, e.clientY);
    if (dragState.mode === 'move-pin' && dragState.pinIndex !== undefined) {
      const idx = dragState.pinIndex;
      setDraft((prev) => ({
        ...prev,
        sketchPins: (prev.sketchPins || []).map((p, i) =>
          i === idx ? { ...p, xPercent: x, yPercent: y } : p
        ),
      }));
    } else if (dragState.mode === 'move-target' && dragState.pinIndex !== undefined) {
      const idx = dragState.pinIndex;
      setDraft((prev) => ({
        ...prev,
        sketchPins: (prev.sketchPins || []).map((p, i) =>
          i === idx ? { ...p, targetXPercent: x, targetYPercent: y } : p
        ),
      }));
    } else {
      setDragState((prev) => (prev ? { ...prev, curX: x, curY: y } : null));
    }
  };

  const handleSketchPointerUp = () => {
    if (!dragState) return;
    if (dragState.mode === 'new') {
      const dist = Math.hypot(dragState.curX - dragState.startX, dragState.curY - dragState.startY);
      const nextNo = (draft.sketchPins?.length || 0) + 1;
      const newId = `pin-${Date.now()}`;
      const newPin: SketchAnnotationPin = {
        id: newId,
        number: nextNo,
        // Pin & label placed where user stops dragging; pointer/arrow points back to where drag started
        xPercent: dist >= 2 ? dragState.curX : dragState.startX,
        yPercent: dist >= 2 ? dragState.curY : dragState.startY,
        ...(dist >= 2
          ? { targetXPercent: dragState.startX, targetYPercent: dragState.startY }
          : {}),
        color: activeStyle.color,
        strokeWidth: activeStyle.strokeWidth,
        strokeStyle: activeStyle.strokeStyle,
        endCap: activeStyle.endCap,
        label: `Detail #${nextNo}`,
        specValue: '',
      };
      pushPinsHistory(draft.sketchPins || []);
      setDraft((prev) => {
        const nextPins = [...(prev.sketchPins || []), newPin];
        return {
          ...prev,
          sketchPins: nextPins,
          specTableRows: syncSpecRowsWithPins(nextPins, prev.specTableRows || []),
        };
      });
      setSelectedPinId(newId);
    } else if (
      (dragState.mode === 'move-pin' || dragState.mode === 'move-target') &&
      preDragPinsRef.current
    ) {
      pushPinsHistory(preDragPinsRef.current);
      preDragPinsRef.current = null;
    }
    setDragState(null);
  };

  const handleSaveDraft = (customNotice?: string) => {
    const nextRec: CommercialFixOrderRecord = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    onSave(nextRec, customNotice || `Fix Order ${draft.codePo} berhasil disimpan`);
  };

  const handleLockAndSendPpic = () => {
    const destLabel =
      draft.typeOrder === 'Sample' ? 'List Order Sample (PPIC)' : 'Produksi Masal (PPIC)';
    const nextRec: CommercialFixOrderRecord = {
      ...draft,
      offerStatus: 'PENAWARAN_FIX',
      sentToPpicAt: draft.sentToPpicAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextRec);
    onSave(nextRec, `Fix Order ${draft.codePo} DIKUNCI & dikirim ke ${destLabel}!`);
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

  const colorSampleCols = Math.min(7, Math.max(1, draft.colorSampleColumns || 4));
  const colorSampleRows: ColorSampleComboRow[] = draft.colorSamples || [];
  const defaultFabricTest: FabricTestReport = {
    testDate: new Date().toISOString().slice(0, 10),
    inspectorName: '',
    supplierName: '',
    fabricNames: ['', '', '', ''],
    widthTest: ['', '', '', ''],
    widthNote: '',
    shrinkageTest: ['', '', '', ''],
    shrinkageNote: '',
    bowingTest: ['', '', '', ''],
    bowingNote: '',
    shadingTest: ['', '', '', ''],
    shadingNote: '',
    conclusion: '',
  };
  const fabricTest: FabricTestReport = draft.fabricTestReport || defaultFabricTest;

  const updateFabricTest = (patch: Partial<FabricTestReport>) => {
    setDraft((p) => ({
      ...p,
      fabricTestReport: { ...(p.fabricTestReport || defaultFabricTest), ...patch },
    }));
  };

  const handleAddColorSampleCombo = () => {
    const nextNo = colorSampleRows.length + 1;
    const newCombo: ColorSampleComboRow = {
      id: `cs-${Date.now()}`,
      comboNo: nextNo,
      materials: Array.from({ length: 7 }, () => ({ colorName: '', fabricCode: '', swatchUrl: '' })),
    };
    setDraft((p) => ({
      ...p,
      colorSamples: [...(p.colorSamples || []), newCombo],
    }));
  };

  const handleColorSampleSwatchUpload = async (comboId: string, matIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readImageAsDataUrl(file);
      setDraft((p) => ({
        ...p,
        colorSamples: (p.colorSamples || []).map((c) =>
          c.id === comboId
            ? {
                ...c,
                materials: c.materials.map((m, i) => (i === matIdx ? { ...m, swatchUrl: url } : m)),
              }
            : c
        ),
      }));
    } catch {}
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
  <title>Fix Order / Tech Pack - ${draft.codePo}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 12mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 0; color: #0f172a; font-size: 10px; line-height: 1.35; background: #fff; }
    .hdr { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
    .hdr img { height: 42px !important; max-height: 42px !important; width: auto !important; object-fit: contain; }
    .hdr-title { font-size: 14px; font-weight: 800; }
    .hdr-sub { font-size: 9.5px; color: #475569; margin-top: 2px; }
    .doc-title-row { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 800; margin-bottom: 8px; }
    .sec-bar { background: #2A1810 !important; color: #fff !important; font-weight: 700; padding: 4px 8px; margin: 8px 0 5px; font-size: 10px; page-break-after: avoid; }
    .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 16px; font-size: 10px; margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    th, td { border: 1px solid #475569; padding: 3.5px 5px; font-size: 9.5px; vertical-align: top; }
    th { background: #e2e8f0 !important; font-weight: 700; text-align: center; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-bold { font-weight: 700; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sketch-wrap { position: relative; display: inline-block; max-width: 100%; margin: 4px auto 8px; text-align: center; break-inside: avoid; }
    .sketch-wrap img { max-height: 260px; width: auto; object-fit: contain; display: block; margin: 0 auto; }
    .sketch-pin { position: absolute; transform: translate(-50%, -50%); width: 18px; height: 18px; }
    .sketch-pin-num { width: 18px; height: 18px; border-radius: 9999px; color: #fff !important; font-size: 9px; font-weight: 800; display: flex; align-items: center; justify-content: center; border: 1.5px solid #fff; }
    .sketch-pin-lbl { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.95) !important; color: #0f172a !important; font-size: 8.5px; font-weight: 700; padding: 1px 5px; border-radius: 4px; border: 1px solid #cbd5e1; white-space: nowrap; }
    .sketch-pin-lbl-r { left: 100%; margin-left: 4px; }
    .sketch-pin-lbl-l { right: 100%; margin-right: 4px; }
    .acc-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 8px; break-inside: avoid; }
    .acc-card { border: 1px solid #cbd5e1; border-radius: 4px; padding: 4px; text-align: center; font-size: 9px; }
    .acc-card img { width: 100%; height: 70px; object-fit: cover; border-radius: 3px; margin-bottom: 3px; }
    .sign { display: flex; justify-content: space-between; margin-top: 18px; break-inside: avoid; }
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
    { id: 1, label: '1. Ringkasan PO (MD)', icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
    { id: 2, label: '2. Matrix Warna × Size (MD)', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 3, label: '3. Spec & Sketsa (MD/Pola)', icon: <MapPin className="h-3.5 w-3.5" /> },
    { id: 4, label: '4. Aksesoris & Kritikal (MD)', icon: <Package className="h-3.5 w-3.5" /> },
    { id: 5, label: '5. DP, Bahan & PPIC (Keu/Gudang)', icon: <Wallet className="h-3.5 w-3.5" /> },
    { id: 6, label: '6. Output PO (A4)', icon: <FileText className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-6xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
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
                  draft.typeOrder === 'Sample'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-sky-100 text-sky-800'
                }`}
              >
                {draft.typeOrder === 'Sample' ? 'Sample → List Order Sample' : `${draft.typeOrder} → Produksi Masal`}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                  isLocked ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isLocked ? 'Terkunci • Dikirim ke PPIC' : 'Draft / Persiapan PO'}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              Detail Fix Order &amp; Tech Pack — {order.productName} ({order.buyerName})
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
        <div className="bg-slate-50/80 border-b border-slate-200 px-5 sm:px-6 py-2.5 flex flex-wrap gap-1.5">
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

        {/* Gerbang Kesiapan Produksi Masal (Standar Garment Lintas Divisi) */}
        <div className="bg-[#FAF8F5] border-b border-slate-200 px-5 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#2A1810] uppercase tracking-wider text-[10px]">
              Gerbang Produksi Masal:
            </span>
            <span
              className={`px-2 py-0.5 rounded-md font-semibold border ${
                isLocked
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              1. MD/Spec: {isLocked ? 'Fix ✓' : 'Draft'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md font-semibold border ${
                sampleRecord?.buyerStatus === 'ACC'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : sampleRecord?.buyerStatus === 'REVISI'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-sky-50 text-sky-800 border-sky-200'
              }`}
            >
              2. Sample ({sampleRecord?.sampleCode || 'Belum'}):{' '}
              {!sampleRecord
                ? 'Belum Dikirim'
                : sampleRecord.buyerStatus === 'ACC'
                  ? 'ACC Buyer ✓'
                  : sampleRecord.buyerStatus === 'REVISI'
                    ? 'Revisi Sample'
                    : 'Proses / Pending'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md font-semibold border ${
                draft.dpStatus === 'LUNAS' || draft.dpStatus === 'DP_MASUK'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              3. Keuangan: {draft.dpStatus === 'LUNAS' ? 'Lunas ✓' : draft.dpStatus === 'DP_MASUK' ? 'DP Masuk ✓' : 'Belum DP'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md font-semibold border ${
                draft.fabricStatus === 'LENGKAP'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              4. Gudang: {draft.fabricStatus === 'LENGKAP' ? 'Bahan Lengkap ✓' : draft.fabricStatus === 'PARSIAL' ? 'Bahan Parsial' : 'Bahan Belum'}
            </span>
          </div>
          {!sampleRecord && onSendToSample ? (
            <button
              type="button"
              onClick={() => onSendToSample(order.id)}
              className="h-7 px-3 rounded-lg bg-[#C85A28] hover:bg-[#B44D1F] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Send className="h-3 w-3" />
              <span>Kirim ke Sample</span>
            </button>
          ) : onUpdateSampleStatus && sampleRecord ? (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-500 mr-1">Update Sample:</span>
              {(['PENDING', 'REVISI', 'ACC'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdateSampleStatus(order.id, st)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                    (sampleRecord?.buyerStatus || 'PENDING') === st
                      ? st === 'ACC'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : st === 'REVISI'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-[#2A1810] text-white border-[#2A1810]'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#FAF9F7] text-[13px]">
          {/* TAB 1: RINGKASAN PO & JADWAL */}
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
                    Identitas Buyer, Brand, Harga Deal, dan Deadline Kirim diambil mutlak dari Quotation yang sudah di-ACC Owner.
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Code &amp; Nama Buyer (Terkunci)</label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={`${draft.buyerCode ? `${draft.buyerCode} — ` : ''}${sourceQuotation?.buyerName || order.buyerName || '-'}`}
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Type Order (Rute Otomatis)</label>
                  <select
                    disabled={isLocked}
                    value={draft.typeOrder}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        typeOrder: e.target.value as 'Repeat' | 'New' | 'Sample',
                      }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-semibold disabled:bg-slate-100"
                  >
                    <option value="New">New (→ ke Produksi Masal)</option>
                    <option value="Repeat">Repeat (→ ke Produksi Masal)</option>
                    <option value="Sample">Sample (→ ke List Order Sample)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Sales</label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={draft.salesName || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, salesName: e.target.value }))}
                    placeholder="Nama PIC Sales..."
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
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

          {/* TAB 2: MATRIX WARNA × SIZE KONDISIONAL */}
          {tab === 2 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900">Matrix Order Quantity (Size Kondisional)</h3>
                  <p className="text-xs text-slate-500">
                    Centang hanya size yang dibutuhkan (misal M, L, XL saja) agar tabel Matrix &amp; Spesifikasi tetap ringkas.
                  </p>
                </div>
                {!isLocked && (
                  <button
                    type="button"
                    onClick={handleAddMatrixRow}
                    className="h-8 px-3 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Warna
                  </button>
                )}
              </div>

              {/* Conditional Size Picker */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-700 mr-1">Pilih Size Aktif:</span>
                {availableSizeChoices.map((sz) => {
                  const selected = activeSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={isLocked}
                      onClick={() => toggleActiveSize(sz)}
                      className={`h-7 px-2.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2A1810] text-white border-[#2A1810]'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {selected ? '✓ ' : ''}{sz}
                    </button>
                  );
                })}
                {!isLocked && (
                  <div className="flex items-center gap-1 ml-auto">
                    <input
                      type="text"
                      value={newSizeInput}
                      onChange={(e) => setNewSizeInput(e.target.value)}
                      placeholder="Custom (4XL)..."
                      className="h-7 w-28 px-2 rounded-md border border-slate-300 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSize}
                      className="h-7 px-2.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      + Size
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                      <th className="py-2.5 px-3">Warna</th>
                      {activeSizes.map((sz) => (
                        <th key={sz} className="py-2.5 px-2 text-center w-20">{sz}</th>
                      ))}
                      <th className="py-2.5 px-3 text-right w-20">Total</th>
                      {!isLocked && <th className="py-2.5 px-2 w-10"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {matrixRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={activeSizes.length + (isLocked ? 2 : 3)}
                          className="py-8 text-center text-slate-400"
                        >
                          Belum ada baris warna. Klik <b>+ Tambah Warna</b> untuk mengisi matrix.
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
                          {activeSizes.map((sz) => (
                            <td key={sz} className="py-2 px-1.5">
                              <input
                                type="number"
                                min={0}
                                disabled={isLocked}
                                value={getCellQty(row, sz)}
                                onChange={(e) => {
                                  const num = Math.max(0, Number(e.target.value) || 0);
                                  setDraft((p) => ({
                                    ...p,
                                    colorSizeMatrix: (p.colorSizeMatrix || []).map((r, i) =>
                                      i === idx ? setCellQty(r, sz, num) : r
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
                      <td colSpan={activeSizes.length} className="py-2.5 px-3 text-right text-slate-600">
                        Total Qty Size Aktif:
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                        {matrixGrandTotal.toLocaleString('id-ID')} Pcs
                      </td>
                      {!isLocked && <td></td>}
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* COLOR SAMPLE (Combo Warna x Bahan 1..7) */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Color Sample (Combo Warna &amp; Kode Bahan)</h4>
                    <p className="text-xs text-slate-500">
                      Tempel swatch/foto kain, isi Nama Warna &amp; Code Bahan per Combo untuk acuan Cutting, Gudang, dan Line Jahit.
                    </p>
                  </div>
                  {!isLocked && (
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center gap-1 text-xs bg-slate-100 px-2 py-1 rounded-lg border border-slate-200">
                        <span className="font-semibold text-slate-600">Jml Bahan:</span>
                        <button
                          type="button"
                          onClick={() => setDraft((p) => ({ ...p, colorSampleColumns: Math.max(1, colorSampleCols - 1) }))}
                          className="w-5 h-5 rounded bg-white border border-slate-300 font-bold text-slate-700 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold px-1">{colorSampleCols}</span>
                        <button
                          type="button"
                          onClick={() => setDraft((p) => ({ ...p, colorSampleColumns: Math.min(7, colorSampleCols + 1) }))}
                          className="w-5 h-5 rounded bg-white border border-slate-300 font-bold text-slate-700 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddColorSampleCombo}
                        className="h-8 px-3 rounded-lg bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Tambah Combo
                      </button>
                    </div>
                  )}
                </div>

                {colorSampleRows.length === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    Belum ada Color Sample. Klik <b>+ Tambah Combo</b> untuk menambahkan acuan swatch warna &amp; kode bahan.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                          <th className="py-2 px-2.5 text-left w-24 border-r border-slate-200">Combo</th>
                          {Array.from({ length: colorSampleCols }).map((_, idx) => (
                            <th key={idx} className="py-2 px-2.5 text-center border-r border-slate-200 min-w-[140px]">
                              Bahan {idx + 1}
                            </th>
                          ))}
                          {!isLocked && <th className="py-2 px-2 w-10"></th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {colorSampleRows.map((combo, cIdx) => (
                          <tr key={combo.id} className="align-top">
                            <td className="p-2.5 font-bold text-slate-800 bg-slate-50 border-r border-slate-200">
                              Combo {cIdx + 1}
                            </td>
                            {Array.from({ length: colorSampleCols }).map((_, mIdx) => {
                              const cell = combo.materials[mIdx] || { colorName: '', fabricCode: '', swatchUrl: '' };
                              return (
                                <td key={mIdx} className="p-2 border-r border-slate-200 space-y-1.5">
                                  <div className="h-14 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden relative group">
                                    {cell.swatchUrl ? (
                                      <>
                                        <img src={cell.swatchUrl} alt={`Combo ${cIdx + 1} Bahan ${mIdx + 1}`} className="w-full h-full object-cover" />
                                        {!isLocked && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDraft((p) => ({
                                                ...p,
                                                colorSamples: (p.colorSamples || []).map((c) =>
                                                  c.id === combo.id
                                                    ? {
                                                        ...c,
                                                        materials: c.materials.map((m, i) => (i === mIdx ? { ...m, swatchUrl: '' } : m)),
                                                      }
                                                    : c
                                                ),
                                              }))
                                            }
                                            className="absolute top-1 right-1 bg-white/90 text-rose-600 rounded p-0.5 opacity-0 group-hover:opacity-100 cursor-pointer"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        )}
                                      </>
                                    ) : !isLocked ? (
                                      <label className="text-[10px] text-slate-500 hover:text-[#C85A28] font-semibold cursor-pointer flex items-center gap-1">
                                        <ImagePlus className="h-3.5 w-3.5" /> Swatch
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => handleColorSampleSwatchUpload(combo.id, mIdx, e)}
                                        />
                                      </label>
                                    ) : (
                                      <span className="text-[10px] text-slate-400">-</span>
                                    )}
                                  </div>
                                  <input
                                    type="text"
                                    disabled={isLocked}
                                    value={cell.colorName}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setDraft((p) => ({
                                        ...p,
                                        colorSamples: (p.colorSamples || []).map((c) =>
                                          c.id === combo.id
                                            ? {
                                                ...c,
                                                materials: c.materials.map((m, i) => (i === mIdx ? { ...m, colorName: val } : m)),
                                              }
                                            : c
                                        ),
                                      }));
                                    }}
                                    placeholder="Nama warna..."
                                    className="w-full h-7 px-2 rounded border border-slate-300 bg-white text-[11px] disabled:bg-slate-100"
                                  />
                                  <input
                                    type="text"
                                    disabled={isLocked}
                                    value={cell.fabricCode}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setDraft((p) => ({
                                        ...p,
                                        colorSamples: (p.colorSamples || []).map((c) =>
                                          c.id === combo.id
                                            ? {
                                                ...c,
                                                materials: c.materials.map((m, i) => (i === mIdx ? { ...m, fabricCode: val } : m)),
                                              }
                                            : c
                                        ),
                                      }));
                                    }}
                                    placeholder="Code bahan..."
                                    className="w-full h-7 px-2 rounded border border-slate-300 bg-white text-[11px] font-mono disabled:bg-slate-100"
                                  />
                                </td>
                              );
                            })}
                            {!isLocked && (
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft((p) => ({
                                      ...p,
                                      colorSamples: (p.colorSamples || []).filter((c) => c.id !== combo.id),
                                    }))
                                  }
                                  className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SPESIFIKASI & PIN SKETSA */}
          {tab === 3 && (
            <div className="space-y-4">
              {/* Interactive Sketch Pin Annotator */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900">Sketsa Model, Pin Nomor &amp; Panah Penunjuk</h3>
                    <p className="text-xs text-slate-500">
                      <b>Klik &amp; tarik (drag)</b> di atas gambar untuk menaruh nomor dan menarik garis panah ke bagian baju. Geser pin atau titik ujung panah untuk menyesuaikan.
                    </p>
                  </div>
                  {!isLocked && (
                    <label className="h-8 px-3 rounded-lg bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>{draft.sketchImageUrl ? 'Ganti Sketsa' : 'Upload Sketsa'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await readImageAsDataUrl(file);
                          setDraft((p) => ({ ...p, sketchImageUrl: url }));
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Spacious FigJam-style Dot-Grid Canvas */}
                  <div className="lg:col-span-8 relative flex flex-col bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden min-h-[440px]"
                    style={{
                      backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
                      backgroundSize: '16px 16px',
                    }}
                  >
                    {/* Clean Single-Row Studio Property & Control Bar */}
                    {draft.sketchImageUrl && (
                      <div className="z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-200 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Color Swatches */}
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100/80 border border-slate-200">
                            {['#C45D27', '#0f172a', '#dc2626', '#2563eb', '#059669', '#d97706'].map(
                              (col) => (
                                <button
                                  key={col}
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() => updateStyleProp('color', col)}
                                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                                    currentProps.color === col
                                      ? 'ring-2 ring-offset-1 ring-slate-800 scale-110'
                                      : 'opacity-80 hover:opacity-100'
                                  }`}
                                  style={{ backgroundColor: col }}
                                  title={`Warna ${col}`}
                                />
                              )
                            )}
                          </div>

                          {/* Thickness Select */}
                          <select
                            disabled={isLocked}
                            value={currentProps.strokeWidth}
                            onChange={(e) =>
                              updateStyleProp(
                                'strokeWidth',
                                e.target.value as 'thin' | 'medium' | 'thick'
                              )
                            }
                            className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-semibold focus:outline-none cursor-pointer"
                            title="Ketebalan Garis"
                          >
                            <option value="thin">Garis: Tipis</option>
                            <option value="medium">Garis: Sedang</option>
                            <option value="thick">Garis: Tebal</option>
                          </select>

                          {/* Line Style Select */}
                          <select
                            disabled={isLocked}
                            value={currentProps.strokeStyle}
                            onChange={(e) =>
                              updateStyleProp(
                                'strokeStyle',
                                e.target.value as 'solid' | 'dashed' | 'dotted'
                              )
                            }
                            className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-semibold focus:outline-none cursor-pointer"
                            title="Bentuk Garis"
                          >
                            <option value="solid">Bentuk: Lurus</option>
                            <option value="dashed">Bentuk: Putus-putus</option>
                            <option value="dotted">Bentuk: Titik-titik</option>
                          </select>

                          {/* End Cap Select */}
                          <select
                            disabled={isLocked}
                            value={currentProps.endCap}
                            onChange={(e) =>
                              updateStyleProp(
                                'endCap',
                                e.target.value as 'arrow' | 'dot' | 'none'
                              )
                            }
                            className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-semibold focus:outline-none cursor-pointer"
                            title="Ujung Garis"
                          >
                            <option value="arrow">Ujung: Panah →</option>
                            <option value="dot">Ujung: Bulat ●</option>
                            <option value="none">Ujung: Polos —</option>
                          </select>
                        </div>

                        {/* Right: Undo/Redo + Zoom */}
                        <div className="flex items-center gap-1.5">
                          {!isLocked && (
                            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                              <button
                                type="button"
                                disabled={pinPast.length === 0}
                                onClick={handleUndoPins}
                                className="h-6 px-2 hover:bg-white rounded text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 text-[11px] font-medium"
                                title="Undo (Batalkan)"
                              >
                                <Undo2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={pinFuture.length === 0}
                                onClick={handleRedoPins}
                                className="h-6 px-2 hover:bg-white rounded text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 text-[11px] font-medium"
                                title="Redo (Ulangi)"
                              >
                                <Redo2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setSketchZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
                              className="h-6 w-6 flex items-center justify-center hover:bg-white rounded cursor-pointer text-slate-700"
                              title="Zoom Out"
                            >
                              <ZoomOut className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-1.5 font-mono font-semibold text-slate-700">
                              {Math.round(sketchZoom * 100)}%
                            </span>
                            <button
                              type="button"
                              onClick={() => setSketchZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
                              className="h-6 w-6 flex items-center justify-center hover:bg-white rounded cursor-pointer text-slate-700"
                              title="Zoom In"
                            >
                              <ZoomIn className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSketchZoom(1);
                                setSketchPan({ x: 0, y: 0 });
                              }}
                              className="h-6 w-6 flex items-center justify-center hover:bg-white rounded cursor-pointer text-slate-500"
                              title="Reset Zoom & Posisi"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Canvas Viewport */}
                    <div
                      onPointerDown={handleSketchPointerDown}
                      onPointerMove={handleSketchPointerMove}
                      onPointerUp={handleSketchPointerUp}
                      className={`flex-1 flex items-center justify-center p-4 overflow-hidden select-none touch-none ${
                        !draft.sketchImageUrl
                          ? ''
                          : sketchTool === 'hand'
                            ? 'cursor-grab active:cursor-grabbing'
                            : sketchTool === 'draw' && !isLocked
                              ? 'cursor-crosshair'
                              : 'cursor-default'
                      }`}
                    >
                      {draft.sketchImageUrl ? (
                        <div
                          ref={sketchBoxRef}
                          style={{
                            transform: `translate(${sketchPan.x}px, ${sketchPan.y}px) scale(${sketchZoom})`,
                            transformOrigin: 'center center',
                          }}
                          className="relative inline-block transition-transform duration-75"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={draft.sketchImageUrl}
                            alt="Sketsa Spesifikasi"
                            draggable={false}
                            className="max-h-[410px] w-auto object-contain rounded shadow-sm pointer-events-none bg-white"
                          />
                          {/* SVG Arrow Overlay */}
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="absolute inset-0 w-full h-full pointer-events-none"
                          >
                            <defs>
                              {(draft.sketchPins || []).map((pin) => {
                                const col = pin.color || '#C45D27';
                                return (
                                  <React.Fragment key={`m-${pin.id}`}>
                                    <marker
                                      id={`arr-${pin.id}`}
                                      viewBox="0 0 10 10"
                                      refX="8"
                                      refY="5"
                                      markerWidth="4.5"
                                      markerHeight="4.5"
                                      orient="auto-start-reverse"
                                    >
                                      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={col} />
                                    </marker>
                                    <marker
                                      id={`dot-${pin.id}`}
                                      viewBox="0 0 10 10"
                                      refX="5"
                                      refY="5"
                                      markerWidth="4"
                                      markerHeight="4"
                                    >
                                      <circle cx="5" cy="5" r="4" fill={col} />
                                    </marker>
                                  </React.Fragment>
                                );
                              })}
                              <marker
                                id="arr-preview"
                                viewBox="0 0 10 10"
                                refX="8"
                                refY="5"
                                markerWidth="4.5"
                                markerHeight="4.5"
                                orient="auto-start-reverse"
                              >
                                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={activeStyle.color} />
                              </marker>
                            </defs>
                            {(draft.sketchPins || []).map((pin) => {
                              if (pin.targetXPercent === undefined || pin.targetYPercent === undefined) {
                                return null;
                              }
                              const col = pin.color || '#C45D27';
                              const sw = getStrokeWidthNum(pin.strokeWidth);
                              const dash = getStrokeDash(pin.strokeStyle);
                              const endCap = pin.endCap || 'arrow';
                              const markerEnd =
                                endCap === 'arrow'
                                  ? `url(#arr-${pin.id})`
                                  : endCap === 'dot'
                                    ? `url(#dot-${pin.id})`
                                    : undefined;
                              return (
                                <g key={`arr-${pin.id}`}>
                                  <line
                                    x1={pin.xPercent}
                                    y1={pin.yPercent}
                                    x2={pin.targetXPercent}
                                    y2={pin.targetYPercent}
                                    stroke="#ffffff"
                                    strokeWidth={sw + 0.35}
                                    strokeDasharray={dash}
                                    strokeLinecap="round"
                                  />
                                  <line
                                    x1={pin.xPercent}
                                    y1={pin.yPercent}
                                    x2={pin.targetXPercent}
                                    y2={pin.targetYPercent}
                                    stroke={col}
                                    strokeWidth={sw}
                                    strokeDasharray={dash}
                                    strokeLinecap="round"
                                    markerEnd={markerEnd}
                                  />
                                </g>
                              );
                            })}
                            {dragState?.mode === 'new' &&
                              Math.hypot(dragState.curX - dragState.startX, dragState.curY - dragState.startY) >= 1 && (
                                <line
                                  x1={dragState.curX}
                                  y1={dragState.curY}
                                  x2={dragState.startX}
                                  y2={dragState.startY}
                                  stroke={activeStyle.color}
                                  strokeWidth={getStrokeWidthNum(activeStyle.strokeWidth)}
                                  strokeDasharray={getStrokeDash(activeStyle.strokeStyle) || '1.5 1'}
                                  markerEnd={activeStyle.endCap === 'arrow' ? 'url(#arr-preview)' : undefined}
                                />
                              )}
                          </svg>

                          {/* Draggable Pins & Target Handles */}
                          {(draft.sketchPins || []).map((pin, idx) => {
                            const col = pin.color || '#C45D27';
                            const isSel = selectedPinId === pin.id;
                            const labelLeft =
                              pin.targetXPercent !== undefined && pin.targetXPercent > pin.xPercent;
                            return (
                              <React.Fragment key={pin.id}>
                                <div
                                  onPointerDown={(e) => {
                                    if (sketchTool === 'hand') return;
                                    e.stopPropagation();
                                    setSelectedPinId(pin.id);
                                    if (isLocked) return;
                                    preDragPinsRef.current = draft.sketchPins || [];
                                    sketchBoxRef.current?.setPointerCapture(e.pointerId);
                                    setDragState({
                                      mode: 'move-pin',
                                      pinIndex: idx,
                                      startX: pin.xPercent,
                                      startY: pin.yPercent,
                                      curX: pin.xPercent,
                                      curY: pin.yPercent,
                                    });
                                  }}
                                  style={{
                                    left: `${pin.xPercent}%`,
                                    top: `${pin.yPercent}%`,
                                  }}
                                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 ${
                                    isLocked || sketchTool === 'hand' ? '' : 'cursor-grab active:cursor-grabbing'
                                  }`}
                                  title={`${pin.number}. ${pin.label} (Klik untuk edit gaya garis, geser untuk pindah)`}
                                >
                                  <span
                                    style={{ backgroundColor: col }}
                                    className={`w-6 h-6 rounded-full text-white text-[11px] font-extrabold flex items-center justify-center border-2 shadow-md ${
                                      isSel ? 'border-sky-400 ring-2 ring-sky-300 scale-110' : 'border-white'
                                    }`}
                                  >
                                    {pin.number}
                                  </span>
                                  {pin.label?.trim() && (
                                    <span
                                      style={{ borderColor: col }}
                                      className={`absolute top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white/95 border text-[10px] font-semibold text-slate-800 shadow-xs whitespace-nowrap pointer-events-none ${
                                        labelLeft ? 'right-full mr-1.5' : 'left-full ml-1.5'
                                      }`}
                                    >
                                      {pin.label}
                                    </span>
                                  )}
                                </div>
                                {!isLocked &&
                                  sketchTool !== 'hand' &&
                                  pin.targetXPercent !== undefined &&
                                  pin.targetYPercent !== undefined && (
                                    <div
                                      onPointerDown={(e) => {
                                        e.stopPropagation();
                                        setSelectedPinId(pin.id);
                                        preDragPinsRef.current = draft.sketchPins || [];
                                        sketchBoxRef.current?.setPointerCapture(e.pointerId);
                                        setDragState({
                                          mode: 'move-target',
                                          pinIndex: idx,
                                          startX: pin.targetXPercent!,
                                          startY: pin.targetYPercent!,
                                          curX: pin.targetXPercent!,
                                          curY: pin.targetYPercent!,
                                        });
                                      }}
                                      style={{
                                        left: `${pin.targetXPercent}%`,
                                        top: `${pin.targetYPercent}%`,
                                        borderColor: col,
                                      }}
                                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 shadow cursor-grab active:cursor-grabbing ${
                                        isSel ? 'ring-2 ring-sky-400 scale-110' : ''
                                      }`}
                                      title="Geser ujung panah"
                                    />
                                  )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center text-xs text-slate-400">
                          Belum ada gambar sketsa. Klik <b>Upload Sketsa</b> di kanan atas untuk mulai menggambar pin &amp; panah.
                        </div>
                      )}
                    </div>

                    {/* Bottom Floating FigJam-style Tool Dock */}
                    {draft.sketchImageUrl && (
                      <div className="z-20 pb-3 flex justify-center pointer-events-none">
                        <div className="pointer-events-auto inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => setSketchTool('select')}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              sketchTool === 'select'
                                ? 'bg-[#2A1810] text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                            title="Select Tool: Pilih & geser pin/panah atau ubah warna/garis"
                          >
                            <MousePointer2 className="h-3.5 w-3.5" />
                            <span>Select</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSketchTool('hand')}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              sketchTool === 'hand'
                                ? 'bg-[#2A1810] text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                            title="Hand Tool: Geser area kanvas gambar"
                          >
                            <Hand className="h-3.5 w-3.5" />
                            <span>Hand</span>
                          </button>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => setSketchTool('draw')}
                              className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                                sketchTool === 'draw'
                                  ? 'bg-[#C45D27] text-white'
                                  : 'text-slate-700 hover:bg-slate-100'
                              }`}
                              title="Draw Pin + Panah: Klik & tarik di gambar untuk membuat nomor + panah"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                              <span>Pin + Panah</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-4 space-y-2">
                    <div className="text-xs font-bold text-slate-700">
                      Keterangan Pin Nomor ({(draft.sketchPins || []).length})
                    </div>
                    <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
                      {(draft.sketchPins || []).length === 0 ? (
                        <div className="text-xs text-slate-400 p-3 rounded-lg border border-slate-200 bg-slate-50">
                          Klik di atas gambar sketsa untuk membuat pin nomor 1, 2, 3...
                        </div>
                      ) : (
                        (draft.sketchPins || []).map((pin, idx) => (
                          <div key={pin.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50">
                            <span className="w-6 h-6 rounded-full bg-[#C45D27] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {pin.number}
                            </span>
                            <input
                              type="text"
                              disabled={isLocked}
                              value={pin.label}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraft((p) => {
                                  const nextPins = (p.sketchPins || []).map((x, i) =>
                                    i === idx ? { ...x, label: val } : x
                                  );
                                  return {
                                    ...p,
                                    sketchPins: nextPins,
                                    specTableRows: syncSpecRowsWithPins(
                                      nextPins,
                                      p.specTableRows || []
                                    ),
                                  };
                                });
                              }}
                              placeholder="Contoh: Kerah shanghai 2,5 cm"
                              className="flex-1 h-7 px-2 rounded border border-slate-300 bg-white text-xs"
                            />
                            {!isLocked && (
                              <button
                                type="button"
                                onClick={() => {
                                  pushPinsHistory(draft.sketchPins || []);
                                  setDraft((p) => {
                                    const nextPins = (p.sketchPins || [])
                                      .filter((_, i) => i !== idx)
                                      .map((x, n) => ({ ...x, number: n + 1 }));
                                    return {
                                      ...p,
                                      sketchPins: nextPins,
                                      specTableRows: syncSpecRowsWithPins(
                                        nextPins,
                                        p.specTableRows || []
                                      ),
                                    };
                                  });
                                }}
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Spec Measurement Table */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">Tabel Spesifikasi Ukuran (Cm)</h3>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          specTableRows: [
                            ...(p.specTableRows || []),
                            {
                              id: `spec-${Date.now()}`,
                              no: (p.specTableRows || []).length + 1,
                              description: '',
                              values: {},
                              note: '',
                            },
                          ],
                        }))
                      }
                      className="h-7 px-2.5 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Baris
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                        <th className="py-2 px-2.5 w-10 text-center">No</th>
                        <th className="py-2 px-3">Deskripsi Ukuran</th>
                        {activeSizes.map((sz) => (
                          <th key={sz} className="py-2 px-2 text-center w-16">{sz}</th>
                        ))}
                        <th className="py-2 px-2.5 w-28">Ket</th>
                        {!isLocked && <th className="py-2 px-2 w-8"></th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(draft.specTableRows || []).map((row, idx) => (
                        <tr key={row.id} className="even:bg-slate-50/70">
                          <td className="py-1.5 px-2 text-center font-semibold">{idx + 1}.</td>
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              disabled={isLocked}
                              value={row.description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraft((p) => ({
                                  ...p,
                                  specTableRows: (p.specTableRows || []).map((r, i) =>
                                    i === idx ? { ...r, description: val } : r
                                  ),
                                }));
                              }}
                              placeholder="Nama bagian ukur..."
                              className="w-full h-7 px-2 rounded border border-slate-300 bg-white"
                            />
                          </td>
                          {activeSizes.map((sz) => (
                            <td key={sz} className="py-1.5 px-1">
                              <input
                                type="text"
                                disabled={isLocked}
                                value={row.values?.[sz] || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraft((p) => ({
                                    ...p,
                                    specTableRows: (p.specTableRows || []).map((r, i) =>
                                      i === idx
                                        ? { ...r, values: { ...(r.values || {}), [sz]: val } }
                                        : r
                                    ),
                                  }));
                                }}
                                className="w-full h-7 px-1 rounded border border-slate-300 bg-white text-center"
                              />
                            </td>
                          ))}
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              disabled={isLocked}
                              value={row.note}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraft((p) => ({
                                  ...p,
                                  specTableRows: (p.specTableRows || []).map((r, i) =>
                                    i === idx ? { ...r, note: val } : r
                                  ),
                                }));
                              }}
                              placeholder="All size / ket"
                              className="w-full h-7 px-2 rounded border border-slate-300 bg-white"
                            />
                          </td>
                          {!isLocked && (
                            <td className="py-1.5 px-1 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    specTableRows: (p.specTableRows || []).filter((_, i) => i !== idx),
                                  }))
                                }
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan Spesifikasi Jahit</label>
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    value={draft.specNotes || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, specNotes: e.target.value }))}
                    placeholder="Contoh: Bagian bordir dada harus adu manis, inner tidak boleh balapan dengan layernya..."
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AKSESORIS & KRITIKAL PROSES */}
          {tab === 4 && (
            <div className="space-y-4">
              {/* Accessories */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <h3 className="font-bold text-slate-900">Detail Accessories &amp; Packaging</h3>
                    <p className="text-xs text-slate-500">
                      Nama aksesoris, pemakaian per pcs, tanggungan (Garment/Buyer), keterangan &amp; foto detail.
                    </p>
                  </div>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          accessories: [
                            ...(p.accessories || []),
                            {
                              id: `acc-${Date.now()}`,
                              name: '',
                              qtyPerPcs: '1 pcs / item',
                              handler: 'Garment',
                              note: '',
                              photoUrl: '',
                            },
                          ],
                        }))
                      }
                      className="h-8 px-3 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Aksesoris
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {(draft.accessories || []).length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                      Belum ada daftar aksesoris. Klik <b>+ Tambah Aksesoris</b>.
                    </div>
                  ) : (
                    (draft.accessories || []).map((acc, idx) => (
                      <div
                        key={acc.id}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="md:col-span-3">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Nama Accessories</label>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={acc.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraft((p) => ({
                                ...p,
                                accessories: p.accessories.map((a, i) =>
                                  i === idx ? { ...a, name: val } : a
                                ),
                              }));
                            }}
                            placeholder="Contoh: Resleting YKK 25 cm"
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Qty / Pcs</label>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={acc.qtyPerPcs}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraft((p) => ({
                                ...p,
                                accessories: p.accessories.map((a, i) =>
                                  i === idx ? { ...a, qtyPerPcs: val } : a
                                ),
                              }));
                            }}
                            placeholder="1 pcs / item"
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Tanggungan</label>
                          <select
                            disabled={isLocked}
                            value={acc.handler}
                            onChange={(e) => {
                              const val = e.target.value as 'Garment' | 'Buyer';
                              setDraft((p) => ({
                                ...p,
                                accessories: p.accessories.map((a, i) =>
                                  i === idx ? { ...a, handler: val } : a
                                ),
                              }));
                            }}
                            className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white text-xs"
                          >
                            <option value="Garment">Garment</option>
                            <option value="Buyer">Buyer</option>
                          </select>
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Keterangan</label>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={acc.note}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraft((p) => ({
                                ...p,
                                accessories: p.accessories.map((a, i) =>
                                  i === idx ? { ...a, note: val } : a
                                ),
                              }));
                            }}
                            placeholder="Misal: Pakai karet yang murah"
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </div>
                        <div className="md:col-span-2 flex items-center justify-end gap-2">
                          {acc.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={acc.photoUrl}
                              alt={acc.name}
                              className="w-9 h-9 rounded object-cover border border-slate-300"
                            />
                          ) : null}
                          {!isLocked && (
                            <>
                              <label className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
                                <ImagePlus className="h-3.5 w-3.5" />
                                <span>Foto</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    const url = await readImageAsDataUrl(file);
                                    setDraft((p) => ({
                                      ...p,
                                      accessories: p.accessories.map((a, i) =>
                                        i === idx ? { ...a, photoUrl: url } : a
                                      ),
                                    }));
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    accessories: p.accessories.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Critical Process Attachments */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span>Lampiran Foto &amp; Catatan Kritikal Proses</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tambahkan sebanyak kebutuhan kritikal (misal: posisi bordir, stik balik, lipatan kerah).
                    </p>
                  </div>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          criticalAttachments: [
                            ...(p.criticalAttachments || []),
                            { id: `crit-${Date.now()}`, title: '', photoUrl: '', note: '' },
                          ],
                        }))
                      }
                      className="h-8 px-3 rounded-lg bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Kritikal
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(draft.criticalAttachments || []).map((crit, idx) => (
                    <div key={crit.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          disabled={isLocked}
                          value={crit.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((p) => ({
                              ...p,
                              criticalAttachments: p.criticalAttachments.map((c, i) =>
                                i === idx ? { ...c, title: val } : c
                              ),
                            }));
                          }}
                          placeholder="Judul titik kritikal..."
                          className="flex-1 h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        />
                        {!isLocked && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                criticalAttachments: p.criticalAttachments.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        disabled={isLocked}
                        value={crit.note}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((p) => ({
                            ...p,
                            criticalAttachments: p.criticalAttachments.map((c, i) =>
                              i === idx ? { ...c, note: val } : c
                            ),
                          }));
                        }}
                        placeholder="Catatan khusus bagian kritikal..."
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <div className="flex items-center gap-2">
                        {crit.photoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={crit.photoUrl}
                            alt={crit.title}
                            className="w-16 h-16 rounded object-cover border border-slate-300"
                          />
                        )}
                        {!isLocked && (
                          <label className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>{crit.photoUrl ? 'Ganti Foto' : 'Upload Foto Kritikal'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const url = await readImageAsDataUrl(file);
                                setDraft((p) => ({
                                  ...p,
                                  criticalAttachments: p.criticalAttachments.map((c, i) =>
                                    i === idx ? { ...c, photoUrl: url } : c
                                  ),
                                }));
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DP, BAHAN & PPIC */}
          {tab === 5 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              {/* LAPORAN PENGUJIAN KAIN (QC GUDANG / CUTTING) */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <h4 className="font-bold text-slate-900">Laporan Pengujian Kain (QC Gudang / Cutting)</h4>
                    <p className="text-[11px] text-slate-500">
                      Diisi setelah kain fisik tiba di gudang: cek Lebar (A), Susut (B), Boing/Serat Miring (C), dan Shading/Beda Lot (D).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Tanggal Uji</label>
                    <input
                      type="date"
                      value={fabricTest.testDate}
                      onChange={(e) => updateFabricTest({ testDate: e.target.value })}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Nama Pemeriksa</label>
                    <input
                      type="text"
                      value={fabricTest.inspectorName}
                      onChange={(e) => updateFabricTest({ inspectorName: e.target.value })}
                      placeholder="Nama QC / Gudang..."
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Supplier / Sumber Kain</label>
                    <input
                      type="text"
                      value={fabricTest.supplierName}
                      onChange={(e) => updateFabricTest({ supplierName: e.target.value })}
                      placeholder="Nama toko / supplier..."
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i}>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Nama Kain Bahan {i + 1}</label>
                      <input
                        type="text"
                        value={fabricTest.fabricNames[i]}
                        onChange={(e) => {
                          const next = [...fabricTest.fabricNames] as [string, string, string, string];
                          next[i] = e.target.value;
                          updateFabricTest({ fabricNames: next });
                        }}
                        placeholder={`Bahan ${i + 1}...`}
                        className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="py-2 px-2.5 text-left border-r border-slate-200">Jenis Uji Tes</th>
                        <th className="py-2 px-2 text-center border-r border-slate-200 w-14">Metode</th>
                        {[1, 2, 3, 4].map((n) => (
                          <th key={n} className="py-2 px-2 text-center border-r border-slate-200">Bahan {n}</th>
                        ))}
                        <th className="py-2 px-2.5 text-left">Ket</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {[
                        { no: 1, label: 'Lebar kain', method: 'A', key: 'widthTest' as const, noteKey: 'widthNote' as const, ph: '148 cm' },
                        { no: 2, label: 'Susut kain', method: 'B', key: 'shrinkageTest' as const, noteKey: 'shrinkageNote' as const, ph: '1.5%' },
                        { no: 3, label: 'Boing / serat miring', method: 'C', key: 'bowingTest' as const, noteKey: 'bowingNote' as const, ph: 'Aman / Boing' },
                        { no: 4, label: 'Keseragaman / shading / beda lot', method: 'D', key: 'shadingTest' as const, noteKey: 'shadingNote' as const, ph: 'Seragam / Lot' },
                      ].map((row) => (
                        <tr key={row.no}>
                          <td className="p-2 font-semibold text-slate-800 border-r border-slate-200">{row.no}. {row.label}</td>
                          <td className="p-2 text-center font-bold text-slate-700 border-r border-slate-200">{row.method}</td>
                          {[0, 1, 2, 3].map((i) => (
                            <td key={i} className="p-1.5 border-r border-slate-200">
                              <input
                                type="text"
                                value={fabricTest[row.key][i]}
                                onChange={(e) => {
                                  const next = [...fabricTest[row.key]] as [string, string, string, string];
                                  next[i] = e.target.value;
                                  updateFabricTest({ [row.key]: next } as Partial<FabricTestReport>);
                                }}
                                placeholder={row.ph}
                                className="w-full h-7 px-1.5 rounded border border-slate-200 text-center"
                              />
                            </td>
                          ))}
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={fabricTest[row.noteKey]}
                              onChange={(e) => updateFabricTest({ [row.noteKey]: e.target.value } as Partial<FabricTestReport>)}
                              placeholder="Catatan..."
                              className="w-full h-7 px-2 rounded border border-slate-200"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-1">Kesimpulan Pengujian Kain</label>
                  <textarea
                    rows={2}
                    value={fabricTest.conclusion}
                    onChange={(e) => updateFabricTest({ conclusion: e.target.value })}
                    placeholder="Contoh: Kain aman untuk marker lebar 148 cm, susut 1.5% sudah masuk toleransi pola, pisahkan roll Lot A dan Lot B..."
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              </div>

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
                        ? `Fix Order Terkunci & Diteruskan ke ${draft.typeOrder === 'Sample' ? 'List Order Sample' : 'Produksi Masal (PPIC)'}`
                        : `Kunci Fix Order & Kirim ke ${draft.typeOrder === 'Sample' ? 'List Order Sample' : 'Produksi Masal (PPIC)'}`}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isLocked
                      ? `Dikirim pada ${draft.sentToPpicAt ? new Date(draft.sentToPpicAt).toLocaleString('id-ID') : '-'}.`
                      : 'Pastikan Matrix, Spesifikasi Sketsa, Aksesoris, DP & Bahan sudah lengkap sebelum diteruskan ke PPIC.'}
                  </p>
                </div>
                {!isLocked ? (
                  <button
                    type="button"
                    onClick={handleLockAndSendPpic}
                    className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      Kunci &amp; Kirim ke {draft.typeOrder === 'Sample' ? 'Order Sample' : 'Produksi Masal'}
                    </span>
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

          {/* TAB 6: OUTPUT PO / TECH PACK A4 PDF */}
          {tab === 6 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between max-w-[210mm] mx-auto">
                <span className="text-xs text-slate-500">
                  Format Dokumen Resmi Fix Order &amp; Tech Pack (A4 Portrait)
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
                    FIX ORDER &amp; TECH PACK ({draft.typeOrder.toUpperCase()}) &bull;{' '}
                    <span className="font-mono">{draft.codePo}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">
                    Deadline Kirim: {draft.datelineMassalOrSample || '-'}
                  </span>
                </div>

                <div className="sec-bar bg-[#2A1810] text-white font-bold px-2 py-1 text-[11px] mb-2">
                  1. Identitas Buyer &amp; Ringkasan PO
                </div>
                <div className="info-grid grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] mb-3">
                  <div><b>Buyer:</b> {sourceQuotation?.buyerName || order.buyerName}</div>
                  <div><b>Ref. Quotation:</b> {draft.quotationRefNo || '-'}</div>
                  <div><b>Brand:</b> {draft.brandName || '-'}</div>
                  <div><b>Sales:</b> {draft.salesName || '-'}</div>
                  <div><b>Artikel:</b> {order.productName}</div>
                  <div><b>Harga Deal:</b> {formatRupiah(draft.priceCmtOrSample)} / pcs</div>
                  <div><b>Total Qty:</b> {targetQtyTotal.toLocaleString('id-ID')} Pcs</div>
                  <div><b>Total Nilai PO:</b> {formatRupiah(grandTotalNilai)}</div>
                </div>

                <div className="sec-bar bg-[#2A1810] text-white font-bold px-2 py-1 text-[11px] mb-2">
                  2. Matrix Warna &times; Size
                </div>
                <table className="w-full border-collapse border border-slate-700 text-[11px] mb-3">
                  <thead>
                    <tr className="bg-slate-200">
                      <th className="border border-slate-700 p-1.5 text-left">Warna</th>
                      {activeSizes.map((sz) => (
                        <th key={sz} className="border border-slate-700 p-1.5 text-center">{sz}</th>
                      ))}
                      <th className="border border-slate-700 p-1.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows.map((row) => (
                      <tr key={row.id}>
                        <td className="border border-slate-700 p-1.5 font-semibold">{row.colorName}</td>
                        {activeSizes.map((sz) => (
                          <td key={sz} className="border border-slate-700 p-1.5 text-center font-mono">
                            {getCellQty(row, sz)}
                          </td>
                        ))}
                        <td className="border border-slate-700 p-1.5 text-right font-mono font-bold">
                          {rowTotal(row).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="sec-bar bg-[#2A1810] text-white font-bold px-2 py-1 text-[11px] mb-2">
                  3. Spesifikasi &amp; Sketsa Model
                </div>
                {draft.sketchImageUrl && (
                  <div className="text-center mb-3">
                    <div className="sketch-wrap relative inline-block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={draft.sketchImageUrl}
                        alt="Sketsa"
                        className="max-h-[260px] w-auto object-contain mx-auto"
                      />
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      >
                        <defs>
                          {(draft.sketchPins || []).map((pin) => {
                            const col = pin.color || '#C45D27';
                            return (
                              <React.Fragment key={`pdfm-${pin.id}`}>
                                <marker
                                  id={`pdf-arr-${pin.id}`}
                                  viewBox="0 0 10 10"
                                  refX="8"
                                  refY="5"
                                  markerWidth="4.5"
                                  markerHeight="4.5"
                                  orient="auto-start-reverse"
                                >
                                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={col} />
                                </marker>
                                <marker
                                  id={`pdf-dot-${pin.id}`}
                                  viewBox="0 0 10 10"
                                  refX="5"
                                  refY="5"
                                  markerWidth="4"
                                  markerHeight="4"
                                >
                                  <circle cx="5" cy="5" r="4" fill={col} />
                                </marker>
                              </React.Fragment>
                            );
                          })}
                        </defs>
                        {(draft.sketchPins || []).map((pin) => {
                          if (pin.targetXPercent === undefined || pin.targetYPercent === undefined) {
                            return null;
                          }
                          const col = pin.color || '#C45D27';
                          const sw = getStrokeWidthNum(pin.strokeWidth);
                          const dash = getStrokeDash(pin.strokeStyle);
                          const endCap = pin.endCap || 'arrow';
                          const markerEnd =
                            endCap === 'arrow'
                              ? `url(#pdf-arr-${pin.id})`
                              : endCap === 'dot'
                                ? `url(#pdf-dot-${pin.id})`
                                : undefined;
                          return (
                            <g key={`pdf-arr-g-${pin.id}`}>
                              <line
                                x1={pin.xPercent}
                                y1={pin.yPercent}
                                x2={pin.targetXPercent}
                                y2={pin.targetYPercent}
                                stroke="#ffffff"
                                strokeWidth={sw + 0.35}
                                strokeDasharray={dash}
                              />
                              <line
                                x1={pin.xPercent}
                                y1={pin.yPercent}
                                x2={pin.targetXPercent}
                                y2={pin.targetYPercent}
                                stroke={col}
                                strokeWidth={sw}
                                strokeDasharray={dash}
                                markerEnd={markerEnd}
                              />
                            </g>
                          );
                        })}
                      </svg>
                      {(draft.sketchPins || []).map((pin) => {
                        const labelLeft =
                          pin.targetXPercent !== undefined && pin.targetXPercent > pin.xPercent;
                        return (
                          <div
                            key={pin.id}
                            style={{
                              left: `${pin.xPercent}%`,
                              top: `${pin.yPercent}%`,
                            }}
                            className="sketch-pin absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5"
                          >
                            <span
                              style={{ backgroundColor: pin.color || '#C45D27' }}
                              className="sketch-pin-num w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center border border-white"
                            >
                              {pin.number}
                            </span>
                            {pin.label?.trim() && (
                              <span
                                className={`sketch-pin-lbl ${
                                  labelLeft ? 'sketch-pin-lbl-l right-full mr-1' : 'sketch-pin-lbl-r left-full ml-1'
                                } absolute top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white/95 border border-slate-300 text-[9px] font-bold text-slate-900 whitespace-nowrap`}
                              >
                                {pin.label}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {(draft.sketchPins || []).length > 0 && (
                  <div className="text-[10px] mb-2 grid grid-cols-2 gap-x-4 gap-y-0.5">
                    {(draft.sketchPins || []).map((pin) => (
                      <div key={pin.id}>
                        <b>[{pin.number}]</b> {pin.label}
                      </div>
                    ))}
                  </div>
                )}
                {(draft.specTableRows || []).length > 0 && (
                  <table className="w-full border-collapse border border-slate-700 text-[10px] mb-3">
                    <thead>
                      <tr className="bg-slate-200">
                        <th className="border border-slate-700 p-1 w-8">No</th>
                        <th className="border border-slate-700 p-1 text-left">Deskripsi</th>
                        {activeSizes.map((sz) => (
                          <th key={sz} className="border border-slate-700 p-1 text-center">{sz}</th>
                        ))}
                        <th className="border border-slate-700 p-1 text-left">Ket</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(draft.specTableRows || []).map((row, idx) => (
                        <tr key={row.id}>
                          <td className="border border-slate-700 p-1 text-center">{idx + 1}.</td>
                          <td className="border border-slate-700 p-1">{row.description}</td>
                          {activeSizes.map((sz) => (
                            <td key={sz} className="border border-slate-700 p-1 text-center">
                              {row.values?.[sz] || '-'}
                            </td>
                          ))}
                          <td className="border border-slate-700 p-1">{row.note || ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {draft.specNotes && (
                  <div className="text-[10px] mb-3">
                    <b>Catatan Spesifikasi:</b> {draft.specNotes}
                  </div>
                )}

                {(draft.accessories || []).length > 0 && (
                  <>
                    <div className="sec-bar bg-[#2A1810] text-white font-bold px-2 py-1 text-[11px] mb-2">
                      4. Accessories &amp; Packaging
                    </div>
                    <table className="w-full border-collapse border border-slate-700 text-[10px] mb-2">
                      <thead>
                        <tr className="bg-slate-200">
                          <th className="border border-slate-700 p-1 text-left">Nama Accessories</th>
                          <th className="border border-slate-700 p-1">Qty / Pcs</th>
                          <th className="border border-slate-700 p-1">Tanggungan</th>
                          <th className="border border-slate-700 p-1 text-left">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {draft.accessories.map((a) => (
                          <tr key={a.id}>
                            <td className="border border-slate-700 p-1 font-semibold">{a.name}</td>
                            <td className="border border-slate-700 p-1 text-center">{a.qtyPerPcs}</td>
                            <td className="border border-slate-700 p-1 text-center">{a.handler}</td>
                            <td className="border border-slate-700 p-1">{a.note || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {draft.accessories.some((a) => a.photoUrl) && (
                      <div className="acc-grid grid grid-cols-4 gap-2 mb-3">
                        {draft.accessories
                          .filter((a) => a.photoUrl)
                          .map((a) => (
                            <div key={a.id} className="acc-card border border-slate-300 rounded p-1.5 text-center text-[10px]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={a.photoUrl} alt={a.name} className="w-full h-16 object-cover rounded mb-1" />
                              <div className="font-semibold">{a.name}</div>
                            </div>
                          ))}
                      </div>
                    )}
                  </>
                )}

                {(draft.criticalAttachments || []).length > 0 && (
                  <>
                    <div className="sec-bar bg-[#2A1810] text-white font-bold px-2 py-1 text-[11px] mb-2">
                      5. Lampiran Kritikal Proses
                    </div>
                    <div className="acc-grid grid grid-cols-3 gap-2 mb-3">
                      {draft.criticalAttachments.map((c) => (
                        <div key={c.id} className="acc-card border border-slate-300 rounded p-1.5 text-[10px]">
                          {c.photoUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.photoUrl} alt={c.title} className="w-full h-20 object-cover rounded mb-1" />
                          )}
                          <div className="font-bold">{c.title}</div>
                          <div className="text-slate-600">{c.note}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* COLOR SAMPLE (Cetak A4) */}
                {colorSampleRows.length > 0 && (
                  <div className="mt-4">
                    <div className="section-title bg-[#2A1810] text-white font-bold px-2.5 py-1 text-[11px]">
                      COLOR SAMPLE — {order.productName} ({draft.brandName})
                    </div>
                    <table className="w-full border-collapse text-[10px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-400 p-1 w-16">Combo</th>
                          {Array.from({ length: colorSampleCols }).map((_, idx) => (
                            <th key={idx} className="border border-slate-400 p-1 text-center">Bahan {idx + 1}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {colorSampleRows.map((combo, cIdx) => (
                          <tr key={`pdf-cs-${combo.id}`}>
                            <td className="border border-slate-400 p-1.5 font-bold text-center bg-slate-50">Combo {cIdx + 1}</td>
                            {Array.from({ length: colorSampleCols }).map((_, mIdx) => {
                              const cell = combo.materials[mIdx] || { colorName: '', fabricCode: '', swatchUrl: '' };
                              return (
                                <td key={mIdx} className="border border-slate-400 p-1 text-center align-top">
                                  {cell.swatchUrl ? (
                                    <img src={cell.swatchUrl} alt="" className="h-10 w-full object-cover mb-1 border border-slate-200" />
                                  ) : (
                                    <div className="h-10 border border-dashed border-slate-300 mb-1" />
                                  )}
                                  <div className="font-semibold">{cell.colorName || '-'}</div>
                                  <div className="text-[9px] text-slate-600 font-mono">{cell.fabricCode || '-'}</div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* LAPORAN PENGUJIAN KAIN (Cetak A4) */}
                {(fabricTest.inspectorName ||
                  fabricTest.supplierName ||
                  fabricTest.conclusion ||
                  fabricTest.fabricNames.some(Boolean) ||
                  fabricTest.widthTest.some(Boolean)) && (
                  <div className="mt-4">
                    <div className="section-title bg-[#2A1810] text-white font-bold px-2.5 py-1 text-[11px]">
                      LAPORAN PENGUJIAN KAIN
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px] border border-t-0 border-slate-400 p-2 bg-slate-50">
                      <div><b>Tanggal:</b> {fabricTest.testDate || '-'}</div>
                      <div><b>Pemeriksa:</b> {fabricTest.inspectorName || '-'}</div>
                      <div><b>Supplier:</b> {fabricTest.supplierName || '-'}</div>
                    </div>
                    <table className="w-full border-collapse text-[10px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-400 p-1 text-left">Jenis Uji Tes</th>
                          <th className="border border-slate-400 p-1 text-center w-12">Metode</th>
                          {[0, 1, 2, 3].map((i) => (
                            <th key={i} className="border border-slate-400 p-1 text-center">
                              {fabricTest.fabricNames[i] ? `B${i + 1}: ${fabricTest.fabricNames[i]}` : `Bahan ${i + 1}`}
                            </th>
                          ))}
                          <th className="border border-slate-400 p-1 text-left">Ket</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { no: 1, label: 'Lebar kain', method: 'A', key: 'widthTest' as const, noteKey: 'widthNote' as const },
                          { no: 2, label: 'Susut kain', method: 'B', key: 'shrinkageTest' as const, noteKey: 'shrinkageNote' as const },
                          { no: 3, label: 'Boing / serat miring', method: 'C', key: 'bowingTest' as const, noteKey: 'bowingNote' as const },
                          { no: 4, label: 'Keseragaman / shading / beda lot', method: 'D', key: 'shadingTest' as const, noteKey: 'shadingNote' as const },
                        ].map((r) => (
                          <tr key={r.no}>
                            <td className="border border-slate-400 p-1">{r.no}. {r.label}</td>
                            <td className="border border-slate-400 p-1 text-center font-bold">{r.method}</td>
                            {[0, 1, 2, 3].map((i) => (
                              <td key={i} className="border border-slate-400 p-1 text-center">{fabricTest[r.key][i] || '-'}</td>
                            ))}
                            <td className="border border-slate-400 p-1">{fabricTest[r.noteKey] || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="border border-t-0 border-slate-400 p-2 text-[10px]">
                      <b>Kesimpulan:</b> {fabricTest.conclusion || '-'}
                    </div>
                  </div>
                )}

                <div className="sign flex justify-between mt-8 pt-4 text-[11px]">
                  <div className="sign-col w-40 text-center">
                    <div className="font-bold">Sales / Marketing</div>
                    <div className="sign-space h-14"></div>
                    <div className="sign-line border-t border-slate-800 pt-1">
                      ( {draft.salesName || '......................'} )
                    </div>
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
            {tab < 6 && (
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
