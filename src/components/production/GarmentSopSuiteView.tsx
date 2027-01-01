'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Factory,
  FileSignature,
  Calculator,
  Scissors,
  Gauge,
  PackageCheck,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldAlert,
  Clock,
  Users,
  Printer,
  QrCode,
  RefreshCw,
  Layers,
  Check,
  X,
  ClipboardCheck,
  Sparkles,
  Box,
  ArrowLeft,
  ArrowRight,
  Wand2,
} from 'lucide-react';
import {
  ActivityOperationItem,
  calculateLineBalancing,
  computePermakStrikeMap,
  FinishingPackingRecord,
  GarmentSopOrder,
  GarmentSopStatePayload,
  generateDefaultActivityTemplates,
  HourlyLineLogRecord,
  INITIAL_GARMENT_SOP_DATA,
  OrderBusinessModel,
  OrderCategory,
  PraCuttingCheckRecord,
  QcPermakRecord,
  SampleEngineeringRecord,
} from '@/lib/garmentSopTypes';
import {
  createInitialMassProductionDossier,
  MassProductionDossier,
} from '@/lib/massProductionFormsTypes';
import {
  CmtPrepFlowRecord,
  createInitialCmtPrepFlow,
} from '@/lib/cmtPrepFlowTypes';
import { CommercialFixOrderRecord } from '@/lib/commercialFixOrderTypes';
import {
  CommercialBrandMaster,
  CommercialBuyerProfile,
  CommercialSupplierProfile,
  CustomerArMonitoringItem,
} from '@/lib/commercialMasterTypes';
import { TechnicalHppSheetRecord } from '@/lib/technicalHppTypes';
import { StyleMasterRecord } from '@/lib/styleMasterTypes';
import { MassProductionFormsSuite } from './MassProductionFormsSuite';
import { CmtPrepFlowTracker } from './CmtPrepFlowTracker';
import { CommercialFixOrderView } from './CommercialFixOrderView';
import { CommercialMasterDatabaseView } from './CommercialMasterDatabaseView';
import { TechnicalHppSpreadsheetView } from './TechnicalHppSpreadsheetView';
import { StyleMasterPpicView } from './StyleMasterPpicView';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';

export type SopTabId = 'fix_order' | 'buyer_supplier_master' | 'technical_hpp' | 'style_master_ppic' | 'order_cmt' | 'sample_balancing' | 'cutting_loading' | 'line_qc' | 'finishing_gudang' | 'mass_production_forms';

interface GarmentSopSuiteViewProps {
  currentRole: UserRole;
  operatorName?: string;
  initialTab?: SopTabId;
  standaloneMassProd?: boolean;
  onOpenMassProductionForms?: () => void;
}

const MACHINE_OPTIONS = [
  'Jarum 1 (Single Needle)',
  'Jarum 1 (Sepatu Sebelah)',
  'Obras Benang 4',
  'Obras Benang 5',
  'Kam / Overdeck',
  'Lubang & Pasang Kancing',
  'Bartack / Kansai',
];

const HOUR_SLOTS = [
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
  '16:00 - 17:00',
];

export const GarmentSopSuiteView: React.FC<GarmentSopSuiteViewProps> = ({
  currentRole,
  operatorName = 'Manajemen Produksi',
  initialTab,
  standaloneMassProd = false,
  onOpenMassProductionForms,
}) => {
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(INITIAL_GARMENT_SOP_DATA);
  const [activeTab, setActiveTab] = useState<SopTabId>(initialTab || 'style_master_ppic');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(INITIAL_GARMENT_SOP_DATA.orders[0]?.id || '');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Modals
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [isCmtPrintOpen, setIsCmtPrintOpen] = useState(false);
  const [isSackLabelPrintOpen, setIsSackLabelPrintOpen] = useState(false);

  // New Order Form State
  const [newOrder, setNewOrder] = useState({
    buyerName: '',
    brandName: '',
    buyerPhone: '',
    productName: '',
    productCategory: 'Gamis / Dress',
    orderCategory: 'NEW' as OrderCategory,
    businessModel: 'CMT' as OrderBusinessModel,
    estimatedQty: 500,
    dueDate: '2026-12-30',
    estManPower: 10,
    estTargetPerDay: 150,
    hppPerPcs: 15000,
    minPricePerPcs: 18000,
    normalPricePerPcs: 22000,
    negotiatedPricePerPcs: 19500,
    kelengkapanBuyer: 'Kain Utama & Hangtag',
    kelengkapanKita: 'Benang, Pola, Jahit & Packing',
    ujiSampleAsli: false,
    ujiPolaSample: false,
    ujiSpesifikasi: false,
    ujiKain: false,
    ujiAccesories: false,
    cmtNotes: '',
  });

  // New Activity Operation Form
  const [newOp, setNewOp] = useState({
    operationName: '',
    machineType: MACHINE_OPTIONS[0],
    observedSeconds: 60,
    assignedOperator: '',
  });

  // New Hourly Log Form
  const [newHourly, setNewHourly] = useState({
    hourSlot: HOUR_SLOTS[0],
    processName: '',
    operatorName: '',
    targetQty: 30,
    actualQty: 28,
    issueNote: '',
    coachingAction: '',
  });

  // New QC Permak Form
  const [newPermak, setNewPermak] = useState({
    lineName: 'Line A',
    processName: '',
    operatorName: '',
    defectType: '',
    reworkQty: 2,
    karuTrained: true,
    reworkPassed: false,
  });

  const lastLocalMutationAtRef = React.useRef<number>(0);
  const isSavingRef = React.useRef<boolean>(false);

  // Load initial & realtime data from /api/garment-sop with stale-response guard
  useEffect(() => {
    let mounted = true;
    const fetchLatestSop = () => {
      if (isSavingRef.current) return;
      const startedAt = Date.now();
      fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!mounted || !json?.success || !json?.data) return;
          if (lastLocalMutationAtRef.current > startedAt || isSavingRef.current) return;
          setSopData(json.data);
          if (json.data.orders?.length > 0) {
            setSelectedOrderId((prev) =>
              json.data.orders.some((o: GarmentSopOrder) => o.id === prev)
                ? prev
                : json.data.orders[0].id
            );
          }
        })
        .catch((err) => console.warn('Gagal memuat data SOP Garment:', err))
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    };

    fetchLatestSop();
    const handleRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.type === 'GARMENT_SOP_UPDATE' || detail.type === 'DB_MUTATED') {
        fetchLatestSop();
      }
    };
    const handleFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchLatestSop();
      }
    };
    window.addEventListener('alhijaz-realtime-event', handleRealtime);
    window.addEventListener('focus', handleFocus);
    return () => {
      mounted = false;
      window.removeEventListener('alhijaz-realtime-event', handleRealtime);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Persist changes to server
  const persistSopData = async (nextData: GarmentSopStatePayload, noticeText?: string) => {
    lastLocalMutationAtRef.current = Date.now();
    isSavingRef.current = true;
    setSopData(nextData);
    setIsSaving(true);
    try {
      const res = await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextData),
      });
      if (res.ok) {
        setSaveNotice(noticeText || 'Tersimpan otomatis ke database Al Hijaz');
        setTimeout(() => setSaveNotice(null), 2800);
      }
    } catch (err) {
      console.warn('Gagal sinkronisasi SOP Garment:', err);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const selectedOrder = useMemo(
    () => sopData.orders.find((o) => o.id === selectedOrderId) || sopData.orders[0] || null,
    [sopData.orders, selectedOrderId]
  );

  const orderActivities = useMemo(
    () => sopData.activities.filter((a) => a.orderId === selectedOrder?.id),
    [sopData.activities, selectedOrder?.id]
  );

  const selectedFixOrder = useMemo(
    () => (selectedOrder ? sopData.commercialFixOrders?.[selectedOrder.id] : undefined),
    [sopData.commercialFixOrders, selectedOrder]
  );

  const selectedLinkedQuotation = useMemo(() => {
    if (!selectedOrder) return undefined;
    return (sopData.quotationItems || []).find(
      (q) =>
        q.convertedToPoCode === selectedOrder.code ||
        (selectedFixOrder?.quotationRefNo && q.quotationNo === selectedFixOrder.quotationRefNo)
    );
  }, [sopData.quotationItems, selectedOrder, selectedFixOrder]);

  const selectedSample: SampleEngineeringRecord = useMemo(() => {
    const found = sopData.samples.find((s) => s.orderId === selectedOrder?.id);
    if (found) return found;
    return {
      id: `smp-${selectedOrder?.id || 'default'}`,
      orderId: selectedOrder?.id || '',
      sampleCode: `SMP-${selectedOrder?.code || 'NEW'}`,
      patternNotes: '',
      revisionCount: 0,
      salesStatus: 'PENDING',
      buyerStatus: 'PENDING',
      workingHoursPerDay: 8,
      targetOutputPerDay: selectedOrder?.estTargetPerDay || 200,
      selectedLineName: 'Line A — Jahit Utama',
      spvProduksiNotes: '',
      spvLineBriefingDone: false,
      karuPanelPrepared: false,
      helperToolsPrepared: false,
    };
  }, [sopData.samples, selectedOrder]);

  const selectedPraCutting: PraCuttingCheckRecord = useMemo(() => {
    const found = sopData.praCuttingChecks.find((p) => p.orderId === selectedOrder?.id);
    if (found) return found;
    return {
      id: `pracut-${selectedOrder?.id || 'default'}`,
      orderId: selectedOrder?.id || '',
      panelListText: 'Badan Depan, Badan Belakang, Lengan, Kerah, Manset',
      colorVariants: 'Sesuai PO',
      sizePackSpec: 'S, M, L, XL, XXL',
      patternSpreadChecked: false,
      shortageSeverity: 'LENGKAP',
      shortageResolution: '',
      fabricColorQtyMatch: false,
      markerPrintedAndComplete: false,
      rollShadeSeparated: false,
      bundleCount: 0,
      cuttingOutputQty: 0,
      cuttingRecapNotes: '',
      bundleNumberingVerified: false,
      loadingShortageReported: '',
      accessoriesSeparatedBySize: false,
      accessoriesRackLocation: 'Rak Loading A1',
      licinPanelQty: 0,
    };
  }, [sopData.praCuttingChecks, selectedOrder]);

  const selectedFinishing: FinishingPackingRecord = useMemo(() => {
    const found = sopData.finishingPackings.find((f) => f.orderId === selectedOrder?.id);
    if (found) return found;
    return {
      id: `fp-${selectedOrder?.id || 'default'}`,
      orderId: selectedOrder?.id || '',
      businessModel: selectedOrder?.businessModel || 'CMT',
      accessoriesQty: 0,
      buangBenangQty: 0,
      setrikaQty: 0,
      lipatPlastikQty: 0,
      brandPoBarcode: '',
      distributorName: '',
      rackLocation: 'Rak Gudang Utama',
      sackCode: `KRG-${selectedOrder?.code || '001'}`,
      sackBuyerOrDistributor: selectedOrder?.buyerName || '',
      sackSizeBreakdown: 'S/M/L/XL',
      sackColor: 'Assorted',
      sackTotalQty: 0,
      readyForShipment: false,
    };
  }, [sopData.finishingPackings, selectedOrder]);

  const balancingSummary = useMemo(
    () =>
      calculateLineBalancing(
        orderActivities,
        selectedSample.targetOutputPerDay,
        selectedSample.workingHoursPerDay
      ),
    [orderActivities, selectedSample.targetOutputPerDay, selectedSample.workingHoursPerDay]
  );

  const orderHourlyLogs = useMemo(
    () => sopData.hourlyLogs.filter((h) => h.orderId === selectedOrder?.id),
    [sopData.hourlyLogs, selectedOrder?.id]
  );

  const orderPermaks = useMemo(
    () => sopData.qcPermaks.filter((q) => q.orderId === selectedOrder?.id),
    [sopData.qcPermaks, selectedOrder?.id]
  );

  const permakStrikeList = useMemo(
    () => computePermakStrikeMap(orderPermaks),
    [orderPermaks]
  );

  const criticalStrikeCount = useMemo(
    () => permakStrikeList.filter((s) => s.mustReplaceOperator).length,
    [permakStrikeList]
  );

  // Updaters
  const updateSelectedOrder = (patch: Partial<GarmentSopOrder>, notice?: string) => {
    if (!selectedOrder) return;
    const updatedOrders = sopData.orders.map((o) => {
      if (o.id !== selectedOrder.id) return o;
      const merged = { ...o, ...patch };
      // Enforce Harga Minimal Guardrail otomatis saat harga berubah
      if (
        patch.negotiatedPricePerPcs !== undefined ||
        patch.minPricePerPcs !== undefined
      ) {
        if (merged.negotiatedPricePerPcs < merged.minPricePerPcs) {
          merged.status = 'REJECTED_BELOW_MIN';
        } else if (merged.status === 'REJECTED_BELOW_MIN') {
          merged.status = 'OFFERED_TO_BUYER';
        }
      }
      return merged;
    });
    persistSopData({ ...sopData, orders: updatedOrders }, notice);
  };

  const upsertSample = (patch: Partial<SampleEngineeringRecord>, notice?: string) => {
    if (!selectedOrder) return;
    const nextSample: SampleEngineeringRecord = { ...selectedSample, ...patch, orderId: selectedOrder.id };
    const exists = sopData.samples.some((s) => s.orderId === selectedOrder.id);
    const nextSamples = exists
      ? sopData.samples.map((s) => (s.orderId === selectedOrder.id ? nextSample : s))
      : [...sopData.samples, nextSample];
    persistSopData({ ...sopData, samples: nextSamples }, notice);
  };

  const upsertPraCutting = (patch: Partial<PraCuttingCheckRecord>, notice?: string) => {
    if (!selectedOrder) return;
    const nextItem: PraCuttingCheckRecord = { ...selectedPraCutting, ...patch, orderId: selectedOrder.id };
    const exists = sopData.praCuttingChecks.some((p) => p.orderId === selectedOrder.id);
    const nextList = exists
      ? sopData.praCuttingChecks.map((p) => (p.orderId === selectedOrder.id ? nextItem : p))
      : [...sopData.praCuttingChecks, nextItem];
    persistSopData({ ...sopData, praCuttingChecks: nextList }, notice);
  };

  const upsertFinishing = (patch: Partial<FinishingPackingRecord>, notice?: string) => {
    if (!selectedOrder) return;
    const nextItem: FinishingPackingRecord = { ...selectedFinishing, ...patch, orderId: selectedOrder.id };
    const exists = sopData.finishingPackings.some((f) => f.orderId === selectedOrder.id);
    const nextList = exists
      ? sopData.finishingPackings.map((f) => (f.orderId === selectedOrder.id ? nextItem : f))
      : [...sopData.finishingPackings, nextItem];
    persistSopData({ ...sopData, finishingPackings: nextList }, notice);
  };

  const handleCreateNewOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrder.buyerName.trim() || !newOrder.productName.trim()) return;
    const id = `sop-ord-${Date.now()}`;
    const prefix = newOrder.businessModel === 'CMT' ? 'CMT-AHG' : 'BRD-AHG';
    const seq = String(sopData.orders.length + 1).padStart(3, '0');
    const isBelowMin = newOrder.negotiatedPricePerPcs < newOrder.minPricePerPcs;

    const created: GarmentSopOrder = {
      id,
      code: `${prefix}-2026-${seq}`,
      buyerName: newOrder.buyerName.trim(),
      productName: newOrder.productName.trim(),
      orderCategory: newOrder.orderCategory,
      businessModel: newOrder.businessModel,
      estimatedQty: Number(newOrder.estimatedQty) || 100,
      dueDate: newOrder.dueDate,
      estManPower: Number(newOrder.estManPower) || 8,
      estTargetPerDay: Number(newOrder.estTargetPerDay) || 150,
      hppPerPcs: Number(newOrder.hppPerPcs) || 0,
      minPricePerPcs: Number(newOrder.minPricePerPcs) || 0,
      normalPricePerPcs: Number(newOrder.normalPricePerPcs) || 0,
      negotiatedPricePerPcs: Number(newOrder.negotiatedPricePerPcs) || 0,
      status: isBelowMin ? 'REJECTED_BELOW_MIN' : 'OFFERED_TO_BUYER',
      cmtAgreementNo: `PJK-${prefix}/${seq}`,
      cmtNotes: newOrder.cmtNotes.trim(),
      buyerFabricReceived: false,
      buyerAccessoriesReceived: false,
      createdAt: new Date().toISOString(),
    };

    const nextOrders = [created, ...sopData.orders];
    const defaultOps = generateDefaultActivityTemplates(id, created.productName);
    const initPrepFlow: CmtPrepFlowRecord = {
      ...createInitialCmtPrepFlow(created),
      kelengkapanBuyer: newOrder.kelengkapanBuyer.trim() || 'Kain Utama & Hangtag',
      kelengkapanKita: newOrder.kelengkapanKita.trim() || 'Benang, Pola, Jahit & Packing',
      ujiSampleAsli: newOrder.ujiSampleAsli,
      ujiPolaSample: newOrder.ujiPolaSample,
      ujiSpesifikasi: newOrder.ujiSpesifikasi,
      ujiKain: newOrder.ujiKain,
      ujiAccesories: newOrder.ujiAccesories,
    };
    const initDossier = createInitialMassProductionDossier(created);
    initDossier.brand = newOrder.brandName.trim() || created.buyerName;
    initDossier.categori = newOrder.productCategory.trim() || 'Gamis / Dress';
    initDossier.f02.phone = newOrder.buyerPhone.trim();
    initDossier.f02.instruksiKhususUmum = newOrder.cmtNotes.trim();

    setSelectedOrderId(id);
    setIsNewOrderOpen(false);
    setNewOrder({
      buyerName: '',
      brandName: '',
      buyerPhone: '',
      productName: '',
      productCategory: 'Gamis / Dress',
      orderCategory: 'NEW',
      businessModel: 'CMT',
      estimatedQty: 500,
      dueDate: '2026-12-30',
      estManPower: 10,
      estTargetPerDay: 150,
      hppPerPcs: 15000,
      minPricePerPcs: 18000,
      normalPricePerPcs: 22000,
      negotiatedPricePerPcs: 19500,
      kelengkapanBuyer: 'Kain Utama & Hangtag',
      kelengkapanKita: 'Benang, Pola, Jahit & Packing',
      ujiSampleAsli: false,
      ujiPolaSample: false,
      ujiSpesifikasi: false,
      ujiKain: false,
      ujiAccesories: false,
      cmtNotes: '',
    });
    persistSopData(
      {
        ...sopData,
        orders: nextOrders,
        activities: [...sopData.activities, ...defaultOps],
        cmtPrepFlows: { ...(sopData.cmtPrepFlows || {}), [id]: initPrepFlow },
        massProductionDossiers: { ...(sopData.massProductionDossiers || {}), [id]: initDossier },
      },
      `Order ${created.code}, Alur Persiapan & 14 Form Produksi Massal berhasil dibuat`
    );
  };

  const handleLoadTemplateActivities = () => {
    if (!selectedOrder) return;
    const defaultOps = generateDefaultActivityTemplates(selectedOrder.id, selectedOrder.productName);
    persistSopData(
      { ...sopData, activities: [...sopData.activities, ...defaultOps] },
      `Template ${defaultOps.length} proses jahit untuk "${selectedOrder.productName}" ditambahkan`
    );
  };

  const goToSopTab = (tab: SopTabId) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newOp.operationName.trim()) return;
    const item: ActivityOperationItem = {
      id: `act-${Date.now()}`,
      orderId: selectedOrder.id,
      operationName: newOp.operationName.trim(),
      machineType: newOp.machineType,
      observedSeconds: Math.max(1, Number(newOp.observedSeconds) || 30),
      assignedOperator: newOp.assignedOperator.trim(),
    };
    setNewOp({ operationName: '', machineType: MACHINE_OPTIONS[0], observedSeconds: 60, assignedOperator: '' });
    persistSopData({ ...sopData, activities: [...sopData.activities, item] }, 'Operasi jahit ditambahkan ke Activity List');
  };

  const handleDeleteActivity = (actId: string) => {
    persistSopData(
      { ...sopData, activities: sopData.activities.filter((a) => a.id !== actId) },
      'Operasi dihapus dari Activity List'
    );
  };

  const handleAddHourlyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newHourly.processName.trim() || !newHourly.operatorName.trim()) return;
    const item: HourlyLineLogRecord = {
      id: `hl-${Date.now()}`,
      orderId: selectedOrder.id,
      date: new Date().toISOString().slice(0, 10),
      hourSlot: newHourly.hourSlot,
      lineName: selectedSample.selectedLineName || 'Line A',
      processName: newHourly.processName.trim(),
      operatorName: newHourly.operatorName.trim(),
      targetQty: Math.max(1, Number(newHourly.targetQty) || 30),
      actualQty: Math.max(0, Number(newHourly.actualQty) || 0),
      issueNote: newHourly.issueNote.trim(),
      coachingAction: newHourly.coachingAction.trim(),
    };
    setNewHourly((prev) => ({ ...prev, issueNote: '', coachingAction: '' }));
    persistSopData({ ...sopData, hourlyLogs: [item, ...sopData.hourlyLogs] }, 'Catatan Target Per Jam tersimpan');
  };

  const handleAddQcPermak = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newPermak.operatorName.trim() || !newPermak.processName.trim() || !newPermak.defectType.trim()) return;
    const item: QcPermakRecord = {
      id: `qcp-${Date.now()}`,
      orderId: selectedOrder.id,
      date: new Date().toISOString().slice(0, 10),
      lineName: newPermak.lineName.trim() || 'Line A',
      processName: newPermak.processName.trim(),
      operatorName: newPermak.operatorName.trim(),
      defectType: newPermak.defectType.trim(),
      reworkQty: Math.max(1, Number(newPermak.reworkQty) || 1),
      karuTrained: newPermak.karuTrained,
      reworkPassed: newPermak.reworkPassed,
    };
    setNewPermak((prev) => ({ ...prev, defectType: '' }));
    persistSopData({ ...sopData, qcPermaks: [item, ...sopData.qcPermaks] }, 'Log Form Permak QC berhasil dicatat');
  };

  const canEditPrices = ['owner', 'admin'].includes(currentRole);

  return (
    <div className="space-y-5 pb-20 print:pb-0 print:space-y-0">
      {/* HEADER BAR AL HIJAZ SOP FACTORY SUITE (atau Compact Bar jika Mode Mandiri 14 Form) */}
      {standaloneMassProd ? (
        <div className="rounded-2xl bg-[#2A1810] px-5 py-4 text-white shadow-sm border border-[#3D251A] flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-500/20 border border-orange-400/30 text-orange-300 text-[11px] font-bold">
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>PRODUKSI MASSAL DIGITAL (14 FORMULIR)</span>
              </span>
              {saveNotice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-xs font-bold animate-in fade-in">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{saveNotice}</span>
                </span>
              )}
              {isSaving && (
                <span className="inline-flex items-center gap-1 text-xs text-orange-300">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Menyimpan...
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Form Produksi Massal (14 SOP)
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <select
              value={selectedOrder?.id || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 min-w-[240px]"
            >
              {sopData.orders.map((ord) => (
                <option key={ord.id} value={ord.id} className="text-slate-900 bg-white">
                  [{ord.businessModel} • {ord.orderCategory}] {ord.code} — {ord.productName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setIsNewOrderOpen(true)}
              className="h-10 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Order / CMT Baru</span>
            </button>
          </div>
        </div>
      ) : (
      <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-2xs print:hidden space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold">
                <Factory className="h-3.5 w-3.5" />
                <span>PERSIAPAN &amp; PPIC GARMENT</span>
              </span>
              {selectedOrder && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                    selectedFixOrder?.offerStatus === 'PENAWARAN_FIX'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {selectedFixOrder?.offerStatus === 'PENAWARAN_FIX' ? 'Fix PO Terkunci ✓' : 'Persiapan PO'}
                </span>
              )}
              {selectedOrder && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                    selectedSample.buyerStatus === 'ACC'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  Sample: {selectedSample.buyerStatus === 'ACC' ? 'ACC ✓' : selectedSample.buyerStatus || 'Belum ACC'}
                </span>
              )}
              {saveNotice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-semibold animate-in fade-in">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{saveNotice}</span>
                </span>
              )}
              {isSaving && (
                <span className="inline-flex items-center gap-1 text-xs text-orange-600 font-medium">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Menyimpan...
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              Alur Persiapan Produksi, BOM &amp; SOP CMT
            </h1>
            <p className="text-xs text-slate-500 max-w-3xl">
              Data PO dari Marketing (Fix Order &amp; Sample ACC) otomatis masuk di sini untuk pengecekan bahan, aksesoris, pola, line balancing, pra-cutting, hingga finishing.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <select
              value={selectedOrder?.id || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 text-xs sm:text-[13px] font-semibold focus:outline-none focus:border-[#2A1810] min-w-[260px]"
            >
              {sopData.orders.map((ord) => {
                const isFix = sopData.commercialFixOrders?.[ord.id]?.offerStatus === 'PENAWARAN_FIX';
                const isSampleAcc = sopData.samples.find((s) => s.orderId === ord.id)?.buyerStatus === 'ACC';
                return (
                  <option key={ord.id} value={ord.id} className="text-slate-900 bg-white">
                    {ord.code} — {ord.buyerName} • {ord.productName} ({isFix ? 'Fix PO' : 'Persiapan'}{isSampleAcc ? ' • Sample ACC' : ''})
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => setIsNewOrderOpen(true)}
              className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="Buat SPK Manual (Jika tidak lewat Quotation Marketing)"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>SPK Manual</span>
            </button>
          </div>
        </div>

        {/* KPI RINGKAS */}
        {selectedOrder && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[11px] text-slate-500 font-medium block">Model &amp; Qty PO</span>
              <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                {selectedOrder.businessModel} &bull; {selectedOrder.estimatedQty.toLocaleString('id-ID')} Pcs
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[11px] text-slate-500 font-medium block">Total SMV / Man Power</span>
              <span className="text-sm font-bold text-orange-700 mt-0.5 block">
                {balancingSummary.totalSmvMinutes} mnt &bull; {balancingSummary.recommendedOperators} Org
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[11px] text-slate-500 font-medium block">Cutting &amp; Loading</span>
              <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                {selectedPraCutting.cuttingOutputQty.toLocaleString('id-ID')} Pcs ({selectedPraCutting.bundleCount} Bundle)
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[11px] text-slate-500 font-medium block">Status QC 3x Strike</span>
              <span className={`text-sm font-bold mt-0.5 block ${criticalStrikeCount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {criticalStrikeCount > 0 ? `${criticalStrikeCount} Operator Ganti!` : 'Aman (0 Strike)'}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[11px] text-slate-500 font-medium block">Siap Packing / Kirim</span>
              <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                {selectedFinishing.lipatPlastikQty.toLocaleString('id-ID')} Pcs
              </span>
            </div>
          </div>
        )}
      </div>
      )}

      {/* NAVIGATION TABS SESUAI URUTAN PERSIAPAN, PPIC & PRODUKSI */}
      {!standaloneMassProd && (
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs print:hidden">
        {[
          { id: 'style_master_ppic', label: '1. Cek Bahan & Aksesoris', icon: Layers },
          { id: 'technical_hpp', label: '2. Costing & HPP', icon: Calculator },
          { id: 'sample_balancing', label: '3. Sample & Line Balancing', icon: Calculator },
          { id: 'cutting_loading', label: '4. Pra-Cutting & Loading', icon: Scissors },
          { id: 'line_qc', label: '5. Target/Jam & QC', icon: Gauge, badge: criticalStrikeCount },
          { id: 'finishing_gudang', label: '6. Finishing & Gudang', icon: PackageCheck },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as SopTabId)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#2A1810] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-orange-300' : 'text-slate-400'}`} />
              <span>{t.label}</span>
              {t.badge !== undefined && t.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      )}

      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
          Memuat data alur produksi Al Hijaz...
        </div>
      ) : !selectedOrder ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
          Belum ada order SOP pabrik. Klik <b>Order / CMT Baru</b> di kanan atas untuk memulai.
        </div>
      ) : (
        <>
          {/* TRACKER VISUAL 9 TAHAP ALUR PERSIAPAN PRODUKSI CMT (Disembunyikan di tab 1 agar fokus tabel Bahan & Aksesoris) */}
          {!standaloneMassProd && activeTab !== 'style_master_ppic' && (
          <CmtPrepFlowTracker
            selectedOrder={selectedOrder}
            flow={sopData.cmtPrepFlows?.[selectedOrder.id]}
            isSaving={isSaving}
            onJumpToTab={(t) => {
              if (t === 'mass_production_forms' && onOpenMassProductionForms) {
                onOpenMassProductionForms();
              } else {
                setActiveTab(t);
              }
            }}
            onSaveFlow={(nextFlow: CmtPrepFlowRecord, notice?: string) =>
              persistSopData(
                {
                  ...sopData,
                  cmtPrepFlows: {
                    ...(sopData.cmtPrepFlows || {}),
                    [selectedOrder.id]: nextFlow,
                  },
                },
                notice
              )
            }
          />
          )}

          {/* ===================================================================== */}
          {/* TAB 0: PENAWARAN, REVISI FIX & FIX ORDER (COMMERCIAL & MERCHANDISING) */}
          {/* ===================================================================== */}
          {!standaloneMassProd && activeTab === 'fix_order' && (
            <CommercialFixOrderView
              selectedOrder={selectedOrder}
              record={sopData.commercialFixOrders?.[selectedOrder.id]}
              isSaving={isSaving}
              onSaveRecord={(nextRec: CommercialFixOrderRecord, notice?: string) =>
                persistSopData(
                  {
                    ...sopData,
                    commercialFixOrders: {
                      ...(sopData.commercialFixOrders || {}),
                      [selectedOrder.id]: nextRec,
                    },
                  },
                  notice
                )
              }
            />
          )}

          {/* ===================================================================== */}
          {/* TAB 0B: MASTER DATABASE BUYER & SUPPLIER (COMMERCIAL XMIND)           */}
          {/* ===================================================================== */}
          {!standaloneMassProd && activeTab === 'buyer_supplier_master' && (
            <CommercialMasterDatabaseView
              buyerProfiles={sopData.buyerProfiles}
              brandMasters={sopData.brandMasters}
              supplierProfiles={sopData.supplierProfiles}
              arMonitoringItems={sopData.arMonitoringItems}
              isSaving={isSaving}
              onSaveMaster={(
                nextBuyers: CommercialBuyerProfile[],
                nextSuppliers: CommercialSupplierProfile[],
                notice?: string,
                nextBrands?: CommercialBrandMaster[],
                nextAr?: CustomerArMonitoringItem[]
              ) =>
                persistSopData(
                  {
                    ...sopData,
                    buyerProfiles: nextBuyers,
                    supplierProfiles: nextSuppliers,
                    ...(nextBrands !== undefined ? { brandMasters: nextBrands } : {}),
                    ...(nextAr !== undefined ? { arMonitoringItems: nextAr } : {}),
                  },
                  notice
                )
              }
            />
          )}

          {/* ===================================================================== */}
          {/* TAB 0D: STYLE MASTER (SINGLE SOURCE OF TRUTH), BOM & PPIC CAPACITY    */}
          {/* ===================================================================== */}
          {!standaloneMassProd && activeTab === 'style_master_ppic' && (
            <StyleMasterPpicView
              selectedOrder={selectedOrder}
              record={sopData.styleMasters?.[selectedOrder.id]}
              fixOrder={selectedFixOrder}
              linkedQuotation={selectedLinkedQuotation}
              defaultSmvMinutes={balancingSummary.totalSmvMinutes || 13}
              isSaving={isSaving}
              onSaveStyleMaster={(nextStyle: StyleMasterRecord, notice?: string) =>
                persistSopData(
                  {
                    ...sopData,
                    styleMasters: {
                      ...(sopData.styleMasters || {}),
                      [selectedOrder.id]: nextStyle,
                    },
                  },
                  notice
                )
              }
            />
          )}

          {/* ===================================================================== */}
          {/* TAB 0C: KALKULATOR HPP PENAWARAN AWAL (TECHNICAL DEPT SPREADSHEET)     */}
          {/* ===================================================================== */}
          {!standaloneMassProd && activeTab === 'technical_hpp' && (
            <TechnicalHppSpreadsheetView
              selectedOrder={selectedOrder}
              sheets={sopData.technicalHppSheets}
              isSaving={isSaving}
              onSaveSheets={(nextSheets: TechnicalHppSheetRecord[], notice?: string) =>
                persistSopData(
                  {
                    ...sopData,
                    technicalHppSheets: nextSheets,
                  },
                  notice
                )
              }
              onApplyToOfferAndOrder={(hppVal, offerVal) => {
                const updatedOrders = sopData.orders.map((o) =>
                  o.id === selectedOrder.id
                    ? { ...o, hppPerPcs: hppVal, negotiatedPricePerPcs: offerVal }
                    : o
                );
                const existingFix = sopData.commercialFixOrders?.[selectedOrder.id];
                persistSopData(
                  {
                    ...sopData,
                    orders: updatedOrders,
                    commercialFixOrders: existingFix
                      ? {
                          ...(sopData.commercialFixOrders || {}),
                          [selectedOrder.id]: { ...existingFix, priceCmtOrSample: offerVal },
                        }
                      : sopData.commercialFixOrders,
                  },
                  `HPP (${formatRupiah(hppVal)}) & Harga Penawaran (${formatRupiah(offerVal)}) diterapkan ke Order ${selectedOrder.code}`
                );
              }}
            />
          )}

          {/* ===================================================================== */}
          {/* TAB 1: ORDER NEW vs EXISTING, HARGA MINIMAL & PERJANJIAN CMT           */}
          {/* ===================================================================== */}
          {activeTab === 'order_cmt' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Kiri: Detail Order & Guardrail Harga Minimal */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                        {selectedOrder.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                        selectedOrder.orderCategory === 'NEW'
                          ? 'bg-orange-50 text-orange-700 border border-orange-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}>
                        Produk {selectedOrder.orderCategory === 'NEW' ? 'NEW (Butuh Sample & HPP)' : 'EXISTING (Repeat Order)'}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-1.5">
                      {selectedOrder.productName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Buyer: <b className="text-slate-800">{selectedOrder.buyerName}</b> &bull; Qty: <b>{selectedOrder.estimatedQty} Pcs</b> &bull; Duedate: <b>{selectedOrder.dueDate}</b>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCmtPrintOpen(true)}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5 text-orange-600" />
                    <span>Form Perjanjian CMT</span>
                  </button>
                </div>

                {/* Alert Aturan PDF 1: Harga Nego < Harga Minimal => ORDER DITOLAK */}
                {selectedOrder.negotiatedPricePerPcs < selectedOrder.minPricePerPcs ? (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                    <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-extrabold text-rose-900">
                        ORDER DITOLAK OTOMATIS (Harga Negosiasi &lt; Harga Minimal Owner)
                      </p>
                      <p className="text-rose-700">
                        Sesuai SOP Penerimaan Order Al Hijaz (PDF Hal. 1–2), harga deal Sales ({formatRupiah(selectedOrder.negotiatedPricePerPcs)}/pcs) berada di bawah batas <b>Harga Minimal</b> ({formatRupiah(selectedOrder.minPricePerPcs)}/pcs). Tidak dapat diteruskan ke PPIC.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <p className="font-extrabold text-emerald-900">
                        Harga Memenuhi Batas Minimal — Siap Terbit Form CMT &amp; Jadwal PPIC
                      </p>
                      <p className="text-emerald-800">
                        Margin di atas HPP: <b>{formatRupiah(selectedOrder.negotiatedPricePerPcs - selectedOrder.hppPerPcs)}/pcs</b> &bull; Estimasi Nilai Kontrak: <b>{formatRupiah(selectedOrder.negotiatedPricePerPcs * selectedOrder.estimatedQty)}</b>
                      </p>
                    </div>
                  </div>
                )}

                {/* Grid Parameter HPP & Harga Minimal vs Normal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      HPP Produksi / Pcs (Kalkulator Owner)
                    </label>
                    <input
                      type="number"
                      disabled={!canEditPrices}
                      value={selectedOrder.hppPerPcs}
                      onChange={(e) => updateSelectedOrder({ hppPerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold text-slate-900 disabled:opacity-70"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Harga Minimal Owner / Pcs <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      disabled={!canEditPrices}
                      value={selectedOrder.minPricePerPcs}
                      onChange={(e) => updateSelectedOrder({ minPricePerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-xl border border-amber-300 bg-amber-50/50 font-mono font-bold text-amber-950 disabled:opacity-70"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Harga Normal / Pcs
                    </label>
                    <input
                      type="number"
                      disabled={!canEditPrices}
                      value={selectedOrder.normalPricePerPcs}
                      onChange={(e) => updateSelectedOrder({ normalPricePerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold text-slate-900 disabled:opacity-70"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Harga Negosiasi Final Sales / Pcs
                    </label>
                    <input
                      type="number"
                      value={selectedOrder.negotiatedPricePerPcs}
                      onChange={(e) => updateSelectedOrder({ negotiatedPricePerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-slate-900 focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Estimasi Produksi (Orang & Target) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Estimasi Kebutuhan Orang</label>
                    <input
                      type="number"
                      value={selectedOrder.estManPower}
                      onChange={(e) => updateSelectedOrder({ estManPower: Number(e.target.value) || 1 })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Target Produksi / Hari</label>
                    <input
                      type="number"
                      value={selectedOrder.estTargetPerDay}
                      onChange={(e) => updateSelectedOrder({ estTargetPerDay: Number(e.target.value) || 1 })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">No. Perjanjian CMT / PO</label>
                    <input
                      type="text"
                      value={selectedOrder.cmtAgreementNo}
                      onChange={(e) => updateSelectedOrder({ cmtAgreementNo: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Kanan: Checklist Bahan Buyer & Penyerahan ke PPIC */}
              <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xs flex flex-col justify-between">
                <div className="space-y-4">
                  <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5 flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                    <span>Serah Terima Bahan Buyer &amp; Penjadwalan PPIC</span>
                  </h3>

                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50/70 cursor-pointer hover:bg-slate-100/70">
                      <div>
                        <span className="font-bold text-slate-900 block">Bahan Kain dari Buyer Diterima</span>
                        <span className="text-[11px] text-slate-500">Sales meminta &amp; memastikan rol kain tiba di gudang</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={selectedOrder.buyerFabricReceived}
                        onChange={(e) => updateSelectedOrder({ buyerFabricReceived: e.target.checked })}
                        className="h-4 w-4 accent-emerald-600"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50/70 cursor-pointer hover:bg-slate-100/70">
                      <div>
                        <span className="font-bold text-slate-900 block">Aksesoris dari Buyer Diterima</span>
                        <span className="text-[11px] text-slate-500">Kancing, resleting, hangtag, label brand lengkap</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={selectedOrder.buyerAccessoriesReceived}
                        onChange={(e) => updateSelectedOrder({ buyerAccessoriesReceived: e.target.checked })}
                        className="h-4 w-4 accent-emerald-600"
                      />
                    </label>
                  </div>

                  <div className="text-xs">
                    <label className="block font-bold text-slate-700 mb-1">Tanggal Jadwal Produksi (PPIC)</label>
                    <input
                      type="date"
                      value={selectedOrder.ppicScheduledDate || ''}
                      onChange={(e) => updateSelectedOrder({ ppicScheduledDate: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>

                  <div className="text-xs">
                    <label className="block font-bold text-slate-700 mb-1">Catatan Kesepakatan Pekerjaan CMT</label>
                    <textarea
                      rows={3}
                      value={selectedOrder.cmtNotes}
                      onChange={(e) => updateSelectedOrder({ cmtNotes: e.target.value })}
                      placeholder="Rincian kesepakatan pekerjaan CMT, toleransi susut, pengiriman bahan..."
                      className="w-full p-3 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedOrder.negotiatedPricePerPcs < selectedOrder.minPricePerPcs}
                  onClick={() =>
                    updateSelectedOrder(
                      { status: 'APPROVED_TO_PPIC' },
                      `Form CMT ${selectedOrder.cmtAgreementNo} diteruskan ke PPIC untuk dijadwalkan`
                    )
                  }
                  className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>
                    {selectedOrder.status === 'APPROVED_TO_PPIC'
                      ? 'Sudah Terjadwal di PPIC (Perbarui Data)'
                      : 'Kirim Form CMT ke PPIC & Jadwalkan Produksi'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 2: SAMPLE ENGINEERING, ACTIVITY LIST & KALKULATOR LINE BALANCING   */}
          {/* ===================================================================== */}
          {activeTab === 'sample_balancing' && (
            <div className="space-y-5">
              {/* Approval Sample Loop & Persiapan Line */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-extrabold text-slate-900">Alur Persetujuan Sample</h3>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                      Revisi ke-{selectedSample.revisionCount}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">Cek Sample Sales</span>
                      <div className="flex gap-1.5">
                        {(['ACC', 'REVISI'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              upsertSample({
                                salesStatus: st,
                                revisionCount: st === 'REVISI' ? selectedSample.revisionCount + 1 : selectedSample.revisionCount,
                              })
                            }
                            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                              selectedSample.salesStatus === st
                                ? st === 'ACC'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-rose-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">Cek Sample Buyer</span>
                      <div className="flex gap-1.5">
                        {(['ACC', 'REVISI'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              upsertSample({
                                buyerStatus: st,
                                revisionCount: st === 'REVISI' ? selectedSample.revisionCount + 1 : selectedSample.revisionCount,
                              })
                            }
                            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                              selectedSample.buyerStatus === st
                                ? st === 'ACC'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-rose-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="block font-bold text-slate-700 mb-1">Catatan Pola &amp; Activity List Sample</label>
                    <textarea
                      rows={2}
                      value={selectedSample.patternNotes}
                      onChange={(e) => upsertSample({ patternNotes: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                      placeholder="Catatan khusus pada pola saat pembuatan sample..."
                    />
                  </div>

                  {/* Checklist Persiapan Sewing (SPV Line, Karu, Helper) */}
                  <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                    <p className="font-bold text-slate-700">Persiapan Produksi Sewing (SPV Line, Karu, Helper)</p>
                    {[
                      { key: 'spvLineBriefingDone', label: 'SPV Line: Tata Mesin & Briefing Operator Sesuai Keahlian' },
                      { key: 'karuPanelPrepared', label: 'Karu: Panel Sudah Disiapkan per Proses di Meja Jahit' },
                      { key: 'helperToolsPrepared', label: 'Helper: Benang & Jarum Siap di Atas Meja Operator' },
                    ].map((chk) => (
                      <label key={chk.key} className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean((selectedSample as any)[chk.key])}
                          onChange={(e) => upsertSample({ [chk.key]: e.target.checked })}
                          className="h-4 w-4 accent-emerald-600"
                        />
                        <span className="text-[11px] font-medium text-slate-700">{chk.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Kanan: Kalkulator Line Balancing + Output Kebutuhan Orang & Mesin */}
                <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-emerald-600" />
                        <span>Kalkulator Line Balancing &amp; Layouting</span>
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Input observasi waktu (detik) dari Form Activity List untuk hitung otomatis Man Power &amp; Mesin.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
                      Efisiensi Line: {balancingSummary.estimatedEfficiencyPercent}%
                    </span>
                  </div>

                  {/* Parameter Balancing */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Target Output / Hari (Pcs)</label>
                      <input
                        type="number"
                        value={selectedSample.targetOutputPerDay}
                        onChange={(e) => upsertSample({ targetOutputPerDay: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-300 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jam Kerja Efektif / Hari</label>
                      <input
                        type="number"
                        value={selectedSample.workingHoursPerDay}
                        onChange={(e) => upsertSample({ workingHoursPerDay: Math.max(1, Number(e.target.value) || 8) })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-300 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nama Line Produksi</label>
                      <input
                        type="text"
                        value={selectedSample.selectedLineName}
                        onChange={(e) => upsertSample({ selectedLineName: e.target.value })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-300 font-semibold"
                      />
                    </div>
                  </div>

                  {/* Hasil Kalkulasi Otomatis */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-900 text-white">
                      <span className="text-[10px] text-slate-400 block">Kebutuhan Operator</span>
                      <span className="text-lg font-black text-emerald-400">{balancingSummary.recommendedOperators} Orang</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Total SMV Jahit</span>
                      <span className="text-base font-extrabold text-slate-900">{balancingSummary.totalSmvSeconds} dtk ({balancingSummary.totalSmvMinutes}m)</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Takt Time / Pcs</span>
                      <span className="text-base font-extrabold text-slate-900">{balancingSummary.taktTimeSeconds} dtk</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                      <span className="text-[10px] text-amber-800 block">Target / Jam Line</span>
                      <span className="text-base font-extrabold text-amber-950">{balancingSummary.targetPerHour} Pcs/jam</span>
                    </div>
                  </div>

                  {/* Kebutuhan Mesin per Jenis */}
                  {balancingSummary.machineSummary.length > 0 && (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">Rincian Kebutuhan Mesin (Form Layout Perencanaan Progress)</span>
                        <span className="text-[11px] text-rose-600 font-semibold">
                          Bottleneck: {balancingSummary.bottleneckOp} ({balancingSummary.bottleneckSeconds} dtk)
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {balancingSummary.machineSummary.map((m) => (
                          <span
                            key={m.machineType}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800"
                          >
                            {m.machineType}: <b className="text-emerald-700">{m.operatorsNeeded} unit</b> ({m.totalSeconds} dtk)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Form Activity List Table & Add Form */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Layers className="h-4 w-4 text-emerald-600" />
                    <span>Form Activity List — Uraian Proses Jahit &amp; Observasi Waktu</span>
                  </h3>
                  {orderActivities.length === 0 && (
                    <button
                      type="button"
                      onClick={handleLoadTemplateActivities}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>Isi Template Proses Jahit ({selectedOrder.productName})</span>
                    </button>
                  )}
                </div>

                <form onSubmit={handleAddActivity} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                  <input
                    type="text"
                    required
                    placeholder="Nama proses jahit (cth: Obras Sambung Bahu)"
                    value={newOp.operationName}
                    onChange={(e) => setNewOp({ ...newOp, operationName: e.target.value })}
                    className="sm:col-span-4 h-9 px-3 rounded-xl border border-slate-200"
                  />
                  <select
                    value={newOp.machineType}
                    onChange={(e) => setNewOp({ ...newOp, machineType: e.target.value })}
                    className="sm:col-span-3 h-9 px-3 rounded-xl border border-slate-200"
                  >
                    {MACHINE_OPTIONS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="Detik"
                    value={newOp.observedSeconds}
                    onChange={(e) => setNewOp({ ...newOp, observedSeconds: Number(e.target.value) || 1 })}
                    className="sm:col-span-2 h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Operator ditunjuk"
                    value={newOp.assignedOperator}
                    onChange={(e) => setNewOp({ ...newOp, assignedOperator: e.target.value })}
                    className="sm:col-span-2 h-9 px-3 rounded-xl border border-slate-200"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-1 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center cursor-pointer"
                    title="Tambah Operasi"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                        <th className="py-2 pr-3">No</th>
                        <th className="py-2 pr-3">Proses Jahit (Activity)</th>
                        <th className="py-2 pr-3">Jenis Mesin</th>
                        <th className="py-2 pr-3">Waktu Observasi</th>
                        <th className="py-2 pr-3">Operator Line</th>
                        <th className="py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orderActivities.map((act, idx) => (
                        <tr key={act.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 pr-3 font-mono text-slate-400">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-bold text-slate-900">{act.operationName}</td>
                          <td className="py-2.5 pr-3 text-slate-600">{act.machineType}</td>
                          <td className="py-2.5 pr-3 font-mono font-bold text-emerald-700">{act.observedSeconds} detik</td>
                          <td className="py-2.5 pr-3 text-slate-700">{act.assignedOperator || '-'}</td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteActivity(act.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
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
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 3: PRA-CUTTING ADMIN PRODUKSI, CUTTING ANTI-SHADING & LOADING      */}
          {/* ===================================================================== */}
          {activeTab === 'cutting_loading' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Kolom 1: Admin Produksi (Pengecekan Pola, Panel, Size Pack) */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5">
                  1. Admin Produksi (Pra-Cutting)
                </h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Form Kelengkapan Panel (Dari Sample)</label>
                    <textarea
                      rows={2}
                      value={selectedPraCutting.panelListText}
                      onChange={(e) => upsertPraCutting({ panelListText: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Form Color Sample (Varian Warna)</label>
                    <input
                      type="text"
                      value={selectedPraCutting.colorVariants}
                      onChange={(e) => upsertPraCutting({ colorVariants: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Form Spesifikasi (Size Pack)</label>
                    <input
                      type="text"
                      value={selectedPraCutting.sizePackSpec}
                      onChange={(e) => upsertPraCutting({ sizePackSpec: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPraCutting.patternSpreadChecked}
                      onChange={(e) => upsertPraCutting({ patternSpreadChecked: e.target.checked })}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span className="font-semibold text-slate-800">Pola Sudah Digelar &amp; Dicocokkan dengan List Panel</span>
                  </label>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Status Kelengkapan Pola &amp; Panel</label>
                    <select
                      value={selectedPraCutting.shortageSeverity}
                      onChange={(e) => upsertPraCutting({ shortageSeverity: e.target.value as any })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-semibold"
                    >
                      <option value="LENGKAP">Lengkap 100% — Lanjut Proses Cutting</option>
                      <option value="MINOR_INTERNAL">Kurang Minor — Tim Cutting Buat Panel Sendiri</option>
                      <option value="MAJOR_BUYER">Kurang Besar — Sales Info Buyer Lengkapi Pola</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Kolom 2: SPV Cutting & Recap Progresif Cutting */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5">
                  2. SPV Cutting &amp; Anti-Shading Rol
                </h3>
                <div className="space-y-2.5 text-xs">
                  {[
                    { key: 'fabricColorQtyMatch', label: 'Bahan Kain Sesuai Warna & Jumlah (Jika kurang, lapor PPIC)' },
                    { key: 'markerPrintedAndComplete', label: 'Print Marker & Cek Kelengkapan Marker Selesai' },
                    { key: 'rollShadeSeparated', label: 'Penyekatan Warna Setiap 1 Rol Kain (Cegah Shading) + Pemberat' },
                  ].map((chk) => (
                    <label key={chk.key} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean((selectedPraCutting as any)[chk.key])}
                        onChange={(e) => upsertPraCutting({ [chk.key]: e.target.checked })}
                        className="h-4 w-4 mt-0.5 accent-emerald-600"
                      />
                      <span className="font-medium text-slate-800">{chk.label}</span>
                    </label>
                  ))}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jumlah Bundle (Ikat)</label>
                      <input
                        type="number"
                        value={selectedPraCutting.bundleCount}
                        onChange={(e) => upsertPraCutting({ bundleCount: Number(e.target.value) || 0 })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Output Potong (Pcs)</label>
                      <input
                        type="number"
                        value={selectedPraCutting.cuttingOutputQty}
                        onChange={(e) => upsertPraCutting({ cuttingOutputQty: Number(e.target.value) || 0 })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold text-emerald-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Form Recap Proses &amp; Progresif Cutting</label>
                    <textarea
                      rows={2}
                      value={selectedPraCutting.cuttingRecapNotes}
                      onChange={(e) => upsertPraCutting({ cuttingRecapNotes: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Kolom 3: Area Loading Panel & Licin Panel */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5">
                  3. Area Loading Panel, Aksesoris &amp; Licin
                </h3>
                <div className="space-y-3 text-xs">
                  <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPraCutting.bundleNumberingVerified}
                      onChange={(e) => upsertPraCutting({ bundleNumberingVerified: e.target.checked })}
                      className="h-4 w-4 mt-0.5 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-800">
                      Bedah Bundle, Numbering &amp; Hitung Jumlah Kain per Bundle Tepat
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPraCutting.accessoriesSeparatedBySize}
                      onChange={(e) => upsertPraCutting({ accessoriesSeparatedBySize: e.target.checked })}
                      className="h-4 w-4 mt-0.5 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-800">
                      Control Accessories: Dipisah ke Plastik &amp; Baskom per Size/Jenis
                    </span>
                  </label>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Lokasi Rak Loading &amp; Baskom Aksesoris</label>
                    <input
                      type="text"
                      value={selectedPraCutting.accessoriesRackLocation}
                      onChange={(e) => upsertPraCutting({ accessoriesRackLocation: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Licin Panel / Setrika Panel (Form Target Harian - Pcs)</label>
                    <input
                      type="number"
                      value={selectedPraCutting.licinPanelQty}
                      onChange={(e) => upsertPraCutting({ licinPanelQty: Number(e.target.value) || 0 })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold text-orange-600"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Catatan Selisih Panel ke Tim Cutting (Jika Ada)</label>
                    <input
                      type="text"
                      placeholder="Kosongkan jika seluruh bundle tepat..."
                      value={selectedPraCutting.loadingShortageReported}
                      onChange={(e) => upsertPraCutting({ loadingShortageReported: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 4: TARGET OUTPUT PER JAM (SPV LINE) & QC IN-LINE 3x STRIKE RULE    */}
          {/* ===================================================================== */}
          {activeTab === 'line_qc' && (
            <div className="space-y-5">
              {/* Alert Papan 3x Permak Wajib Ganti Operator */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <ShieldAlert className={`h-4 w-4 ${criticalStrikeCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`} />
                    <span>Monitor Aturan Standar QC In-Line: Maksimal 3x Permak per Proses</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    SOP Hal. 6: Jika pada proses yang sama terjadi 3x permak setelah pelatihan Karu, operator wajib diganti.
                  </span>
                </div>

                {permakStrikeList.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">Belum ada catatan permak QC untuk order ini.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {permakStrikeList.map((st) => (
                      <div
                        key={st.key}
                        className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${
                          st.mustReplaceOperator
                            ? 'bg-rose-50 border-rose-300 text-rose-950'
                            : 'bg-amber-50/60 border-amber-200 text-amber-950'
                        }`}
                      >
                        <div className="text-xs space-y-0.5 min-w-0">
                          <p className="font-extrabold truncate">{st.operatorName}</p>
                          <p className="text-[11px] opacity-80 truncate">{st.processName} ({st.lineName})</p>
                          <p className="text-[11px] font-semibold">Total Rework: {st.totalReworkQty} Pcs</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black ${
                              st.mustReplaceOperator
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-500 text-slate-950'
                            }`}
                          >
                            {st.strikeCount}x Permak
                          </span>
                          {st.mustReplaceOperator && (
                            <span className="block text-[10px] font-extrabold text-rose-700 mt-1">
                              WAJIB GANTI OPERATOR!
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Kiri: Form Target Per Jam (SPV Line) */}
                <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <Clock className="h-4 w-4 text-emerald-600" />
                    <span>SPV Line — Form Target Output Per Jam</span>
                  </h3>

                  <form onSubmit={handleAddHourlyLog} className="grid grid-cols-2 gap-2.5 text-xs">
                    <select
                      value={newHourly.hourSlot}
                      onChange={(e) => setNewHourly({ ...newHourly, hourSlot: e.target.value })}
                      className="h-9 px-2.5 rounded-xl border border-slate-200 font-semibold"
                    >
                      {HOUR_SLOTS.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Nama Operator"
                      value={newHourly.operatorName}
                      onChange={(e) => setNewHourly({ ...newHourly, operatorName: e.target.value })}
                      className="h-9 px-3 rounded-xl border border-slate-200"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Proses Jahit"
                      value={newHourly.processName}
                      onChange={(e) => setNewHourly({ ...newHourly, processName: e.target.value })}
                      className="col-span-2 h-9 px-3 rounded-xl border border-slate-200"
                    />
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Target / Jam</label>
                      <input
                        type="number"
                        value={newHourly.targetQty}
                        onChange={(e) => setNewHourly({ ...newHourly, targetQty: Number(e.target.value) || 0 })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Hasil Aktual</label>
                      <input
                        type="number"
                        value={newHourly.actualQty}
                        onChange={(e) => setNewHourly({ ...newHourly, actualQty: Number(e.target.value) || 0 })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Kendala & Arahan SPV Line (jika target kurang)"
                      value={newHourly.issueNote}
                      onChange={(e) => setNewHourly({ ...newHourly, issueNote: e.target.value })}
                      className="col-span-2 h-9 px-3 rounded-xl border border-slate-200"
                    />
                    <button
                      type="submit"
                      className="col-span-2 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                    >
                      + Catat Pencapaian Jam Ini
                    </button>
                  </form>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {orderHourlyLogs.map((log) => {
                      const met = log.actualQty >= log.targetQty;
                      return (
                        <div key={log.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">
                              {log.hourSlot} &bull; {log.operatorName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                met ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {log.actualQty} / {log.targetQty} Pcs {met ? '✓' : '(Evaluasi 1 Jam)'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">{log.processName}</p>
                          {(log.issueNote || log.coachingAction) && (
                            <p className="text-[11px] text-amber-800 bg-amber-50 px-2 py-1 rounded-lg">
                              {log.issueNote} {log.coachingAction ? `→ ${log.coachingAction}` : ''}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Kanan: Form Permak QC In-Line */}
                <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <span>QC In-Line — Form Permak &amp; Pelatihan Karu</span>
                  </h3>

                  <form onSubmit={handleAddQcPermak} className="grid grid-cols-2 gap-2.5 text-xs">
                    <input
                      type="text"
                      required
                      placeholder="Nama Operator (cth: Teh Rina)"
                      value={newPermak.operatorName}
                      onChange={(e) => setNewPermak({ ...newPermak, operatorName: e.target.value })}
                      className="h-9 px-3 rounded-xl border border-slate-200"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Proses Jahit (cth: Pasang Resleting)"
                      value={newPermak.processName}
                      onChange={(e) => setNewPermak({ ...newPermak, processName: e.target.value })}
                      className="h-9 px-3 rounded-xl border border-slate-200"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Jenis Permak / Cacat Jahitan"
                      value={newPermak.defectType}
                      onChange={(e) => setNewPermak({ ...newPermak, defectType: e.target.value })}
                      className="h-9 px-3 rounded-xl border border-slate-200"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Jml Pcs Permak"
                      value={newPermak.reworkQty}
                      onChange={(e) => setNewPermak({ ...newPermak, reworkQty: Number(e.target.value) || 1 })}
                      className="h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                    <label className="col-span-2 flex items-center gap-2 px-2 py-1 text-[11px] font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newPermak.karuTrained}
                        onChange={(e) => setNewPermak({ ...newPermak, karuTrained: e.target.checked })}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <span>Karu sudah memberi contoh &amp; pelatihan ulang kepada operator</span>
                    </label>
                    <button
                      type="submit"
                      className="col-span-2 h-9 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold cursor-pointer"
                    >
                      + Catat Temuan Form Permak
                    </button>
                  </form>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {orderPermaks.map((qcp) => (
                      <div key={qcp.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">
                            {qcp.operatorName} &bull; <span className="text-amber-700">{qcp.reworkQty} Pcs Permak</span>
                          </p>
                          <p className="text-[11px] text-slate-600">{qcp.processName} — {qcp.defectType}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                          qcp.karuTrained ? 'bg-orange-50 text-orange-700 border border-orange-200' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {qcp.karuTrained ? 'Dilatih Karu' : 'Pending Karu'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 5: FINISHING 4 TAHAP & GUDANG PO DISTRIBUTOR / PACKING KARUNG      */}
          {/* ===================================================================== */}
          {activeTab === 'finishing_gudang' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Kiri: 4 Tahap Finishing Berjenjang */}
              <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xs">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>Finishing 4 Tahap Berjenjang (Target Harian &amp; Jam)</span>
                </h3>

                <div className="space-y-3 text-xs">
                  {[
                    { key: 'accessoriesQty', label: '1. Pemasangan Aksesoris (Kancing/Tali/Label)', val: selectedFinishing.accessoriesQty },
                    { key: 'buangBenangQty', label: '2. Buang Benang (Form Target Per Jam)', val: selectedFinishing.buangBenangQty },
                    { key: 'setrikaQty', label: '3. Setrika / Steam & Cek Kotor (Form Target Per Jam)', val: selectedFinishing.setrikaQty },
                    { key: 'lipatPlastikQty', label: '4. Lipat, Masuk Plastik & Form Hasil Packing', val: selectedFinishing.lipatPlastikQty },
                  ].map((st) => {
                    const pct = selectedOrder.estimatedQty > 0
                      ? Math.min(100, Math.round((st.val / selectedOrder.estimatedQty) * 100))
                      : 0;
                    return (
                      <div key={st.key} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="font-bold text-slate-800">{st.label}</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              value={st.val}
                              onChange={(e) => upsertFinishing({ [st.key]: Math.max(0, Number(e.target.value) || 0) })}
                              className="w-24 h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-mono font-bold text-right"
                            />
                            <span className="text-[11px] font-bold text-emerald-700 w-10 text-right">{pct}%</span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Kanan: Pemilahan Brand (Scan PO Distributor) vs CMT (Karung & Label) */}
              <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xs flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <Box className="h-4 w-4 text-emerald-600" />
                      <span>Gudang: Pemilahan Produk Brand vs CMT</span>
                    </h3>
                    <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                      {(['CMT', 'BRAND'] as const).map((bm) => (
                        <button
                          key={bm}
                          type="button"
                          onClick={() => upsertFinishing({ businessModel: bm })}
                          className={`px-3 py-1 rounded-md cursor-pointer ${
                            selectedFinishing.businessModel === bm ? 'bg-slate-900 text-white' : 'text-slate-600'
                          }`}
                        >
                          {bm === 'BRAND' ? 'Produk Brand' : 'Produk CMT'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedFinishing.businessModel === 'BRAND' ? (
                    <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-3 text-xs">
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <QrCode className="h-4 w-4 text-orange-600" />
                        <span>Alur Produk Brand: Scan Barcode PO per Distributor</span>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Barcode / Nomor PO Distributor</label>
                        <input
                          type="text"
                          placeholder="Scan atau ketik kode PO Distributor..."
                          value={selectedFinishing.brandPoBarcode}
                          onChange={(e) => upsertFinishing({ brandPoBarcode: e.target.value })}
                          className="w-full h-10 px-3 rounded-xl border border-orange-300 bg-white font-mono font-bold text-slate-900"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Nama Distributor Tujuan</label>
                          <input
                            type="text"
                            value={selectedFinishing.distributorName}
                            onChange={(e) => upsertFinishing({ distributorName: e.target.value })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Area Rak Penyimpanan Distributor</label>
                          <input
                            type="text"
                            value={selectedFinishing.rackLocation}
                            onChange={(e) => upsertFinishing({ rackLocation: e.target.value })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-emerald-950">
                          Alur Produk CMT: Ikat Tali &amp; Packing ke Karung Berlabel
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsSackLabelPrintOpen(true)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Cetak Label Karung</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Kode Karung</label>
                          <input
                            type="text"
                            value={selectedFinishing.sackCode}
                            onChange={(e) => upsertFinishing({ sackCode: e.target.value })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Total Qty dalam Karung (Pcs)</label>
                          <input
                            type="number"
                            value={selectedFinishing.sackTotalQty}
                            onChange={(e) => upsertFinishing({ sackTotalQty: Number(e.target.value) || 0 })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Nama Buyer / Distributor pada Label</label>
                          <input
                            type="text"
                            value={selectedFinishing.sackBuyerOrDistributor}
                            onChange={(e) => upsertFinishing({ sackBuyerOrDistributor: e.target.value })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Rincian Size (S / M / L / XL)</label>
                          <input
                            type="text"
                            value={selectedFinishing.sackSizeBreakdown}
                            onChange={(e) => upsertFinishing({ sackSizeBreakdown: e.target.value })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Warna Produk</label>
                          <input
                            type="text"
                            value={selectedFinishing.sackColor}
                            onChange={(e) => upsertFinishing({ sackColor: e.target.value })}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <label className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                    <div>
                      <span className="text-xs font-extrabold text-slate-900 block">
                        Status Gudang: Siap Dilakukan Pengiriman
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Dicatat pada Form Hasil Packing oleh {operatorName}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedFinishing.readyForShipment}
                      onChange={(e) => upsertFinishing({ readyForShipment: e.target.checked })}
                      className="h-5 w-5 accent-emerald-600"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 6: DOKUMEN & FORMULIR PRODUKSI MASSAL DIGITAL (14 FORM PDF) */}
          {/* ============================================================== */}
          {(standaloneMassProd || activeTab === 'mass_production_forms') && (
            <MassProductionFormsSuite
              selectedOrder={selectedOrder}
              dossier={sopData.massProductionDossiers?.[selectedOrder.id]}
              sopActivities={orderActivities}
              isSaving={isSaving}
              onSaveDossier={(nextDossier: MassProductionDossier, notice?: string) =>
                persistSopData(
                  {
                    ...sopData,
                    massProductionDossiers: {
                      ...(sopData.massProductionDossiers || {}),
                      [selectedOrder.id]: nextDossier,
                    },
                  },
                  notice
                )
              }
            />
          )}

          {/* GUIDED STEP-BY-STEP FOOTER NAVIGATION (Hanya di mode Alur Persiapan & SOP CMT) */}
          {!standaloneMassProd && (() => {
            const stepsOrder: Array<{ id: SopTabId; short: string; nextHint: string }> = [
              { id: 'style_master_ppic', short: '1. Kapasitas PPIC & BOM', nextHint: 'Cek kapasitas line, deadline, & kebutuhan BOM sebelum lanjut ke Costing' },
              { id: 'technical_hpp', short: '2. Costing & HPP', nextHint: 'Lanjut hitung SMV, Man Power & Mesin di Sample & Line Balancing' },
              { id: 'sample_balancing', short: '3. Sample & Line Balancing', nextHint: 'Lanjut pengecekan pola, cutting anti-shading & area loading' },
              { id: 'cutting_loading', short: '4. Pra-Cutting & Loading', nextHint: 'Lanjut input output per jam SPV Line & QC 3x Strike' },
              { id: 'line_qc', short: '5. Target/Jam & QC', nextHint: 'Lanjut ke 4 tahap Finishing & Packing Gudang' },
              { id: 'finishing_gudang', short: '6. Finishing & Gudang', nextHint: 'Seluruh alur Persiapan & SOP Pabrik untuk PO ini selesai' },
            ];
            const idx = stepsOrder.findIndex((s) => s.id === activeTab);
            const prevStep = idx > 0 ? stepsOrder[idx - 1] : null;
            const nextStep = idx >= 0 && idx < stepsOrder.length - 1 ? stepsOrder[idx + 1] : null;

            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs print:hidden">
                <div className="flex items-center gap-3">
                  {prevStep && (
                    <button
                      type="button"
                      onClick={() => goToSopTab(prevStep.id)}
                      className="h-10 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Kembali: {prevStep.short}</span>
                    </button>
                  )}
                  <div className="text-xs">
                    <span className="font-extrabold text-slate-900 block">
                      Step {idx + 1} dari {stepsOrder.length}
                    </span>
                    <span className="text-[11px] text-slate-500">{stepsOrder[idx]?.nextHint}</span>
                  </div>
                </div>

                {nextStep ? (
                  <button
                    type="button"
                    onClick={() => goToSopTab(nextStep.id)}
                    className="h-10 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-[0.99] shrink-0"
                  >
                    <span>Lanjut ke {nextStep.short}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      upsertFinishing(
                        { readyForShipment: true },
                        `Order ${selectedOrder.code} ditandai Siap Pengiriman!`
                      )
                    }
                    className={`h-10 px-5 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all shrink-0 ${
                      selectedFinishing.readyForShipment
                        ? 'bg-emerald-50 border border-emerald-300 text-emerald-800'
                        : 'bg-orange-600 hover:bg-orange-700 text-white'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>
                      {selectedFinishing.readyForShipment
                        ? 'Order Sudah Siap Pengiriman ✓'
                        : 'Selesaikan & Tandai Siap Pengiriman ✓'}
                    </span>
                  </button>
                )}
              </div>
            );
          })()}
        </>
      )}

      {/* MODAL BUAT ORDER / CMT BARU (DETAIL & TERHUBUNG KE ALUR PERSIAPAN + 14 FORM) */}
      {isNewOrderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header Dark Espresso */}
            <div className="bg-[#2A1810] px-6 py-4 text-white flex items-center justify-between shrink-0">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300 block">
                  ALUR PESANAN MASUK • SINKRON PERSIAPAN &amp; 14 FORM MASSAL
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Tambah Order Baru (Alur New / Existing &amp; CMT)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewOrderOpen(false)}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewOrder} className="p-6 space-y-5 text-xs overflow-y-auto">
              {/* 1. IDENTITAS ORDER & BUYER */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#2A1810] text-white font-bold text-[10px]">1</span>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide">Identitas Order, Buyer &amp; Artikel</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kategori Produk</label>
                    <select
                      value={newOrder.orderCategory}
                      onChange={(e) => setNewOrder({ ...newOrder, orderCategory: e.target.value as OrderCategory })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-semibold bg-white"
                    >
                      <option value="NEW">Produk NEW (Perlu Sample &amp; HPP)</option>
                      <option value="EXISTING">Produk EXISTING (Repeat Order)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Model Pekerjaan</label>
                    <select
                      value={newOrder.businessModel}
                      onChange={(e) => setNewOrder({ ...newOrder, businessModel: e.target.value as OrderBusinessModel })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-semibold bg-white"
                    >
                      <option value="CMT">CMT (Bahan dari Buyer)</option>
                      <option value="BRAND">Produk Brand / Distributor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nama Buyer / Distributor *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: PT Busana Syariah"
                      value={newOrder.buyerName}
                      onChange={(e) => setNewOrder({ ...newOrder, buyerName: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brand / Label</label>
                    <input
                      type="text"
                      placeholder="Kosongkan jika sama dg Buyer"
                      value={newOrder.brandName}
                      onChange={(e) => setNewOrder({ ...newOrder, brandName: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">No. HP / WhatsApp Buyer</label>
                    <input
                      type="text"
                      placeholder="0812xxxx"
                      value={newOrder.buyerPhone}
                      onChange={(e) => setNewOrder({ ...newOrder, buyerPhone: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Nama Artikel / Produk *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Gamis Twill Premium Series B"
                      value={newOrder.productName}
                      onChange={(e) => setNewOrder({ ...newOrder, productName: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kategori Pakaian</label>
                    <input
                      type="text"
                      placeholder="Gamis / Kemeja / Tunik"
                      value={newOrder.productCategory}
                      onChange={(e) => setNewOrder({ ...newOrder, productCategory: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* 2. KUANTITAS, JADWAL & ESTIMASI LINE */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#2A1810] text-white font-bold text-[10px]">2</span>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide">Kuantitas, Jadwal &amp; Estimasi Kapasitas Line</h4>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Estimasi Qty (Pcs)</label>
                    <input
                      type="number"
                      min={1}
                      value={newOrder.estimatedQty}
                      onChange={(e) => setNewOrder({ ...newOrder, estimatedQty: Number(e.target.value) || 1 })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Duedate Pengiriman</label>
                    <input
                      type="date"
                      value={newOrder.dueDate}
                      onChange={(e) => setNewOrder({ ...newOrder, dueDate: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Est. Manpower (Org)</label>
                    <input
                      type="number"
                      min={1}
                      value={newOrder.estManPower}
                      onChange={(e) => setNewOrder({ ...newOrder, estManPower: Number(e.target.value) || 1 })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Est. Target / Hari (Pcs)</label>
                    <input
                      type="number"
                      min={1}
                      value={newOrder.estTargetPerDay}
                      onChange={(e) => setNewOrder({ ...newOrder, estTargetPerDay: Number(e.target.value) || 1 })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* 3. STRUKTUR HARGA & GUARDRAIL MARGIN */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#2A1810] text-white font-bold text-[10px]">3</span>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide">Struktur HPP, Harga Minimal &amp; Penawaran</h4>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">HPP / Pcs (Rp)</label>
                    <input
                      type="number"
                      value={newOrder.hppPerPcs}
                      onChange={(e) => setNewOrder({ ...newOrder, hppPerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-amber-800 mb-1">Harga Min (Rp)</label>
                    <input
                      type="number"
                      value={newOrder.minPricePerPcs}
                      onChange={(e) => setNewOrder({ ...newOrder, minPricePerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-9 px-2.5 rounded-xl border border-amber-300 bg-amber-50/40 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Harga Normal (Rp)</label>
                    <input
                      type="number"
                      value={newOrder.normalPricePerPcs}
                      onChange={(e) => setNewOrder({ ...newOrder, normalPricePerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-emerald-800 mb-1">Harga Nego / Deal (Rp)</label>
                    <input
                      type="number"
                      value={newOrder.negotiatedPricePerPcs}
                      onChange={(e) => setNewOrder({ ...newOrder, negotiatedPricePerPcs: Number(e.target.value) || 0 })}
                      className="w-full h-9 px-2.5 rounded-xl border border-emerald-300 bg-emerald-50/30 font-mono font-bold"
                    />
                  </div>
                </div>

                {/* Live Guardrail & Contract Preview */}
                {(() => {
                  const totalContract = (newOrder.estimatedQty || 0) * (newOrder.negotiatedPricePerPcs || 0);
                  const marginPerPcs = (newOrder.negotiatedPricePerPcs || 0) - (newOrder.hppPerPcs || 0);
                  const estDays = Math.ceil((newOrder.estimatedQty || 0) / Math.max(1, newOrder.estTargetPerDay || 1));
                  const belowMin = newOrder.negotiatedPricePerPcs < newOrder.minPricePerPcs;
                  return (
                    <div
                      className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                        belowMin
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-orange-50/70 border-orange-200 text-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <span>Total Nilai Kontrak: <b>{formatRupiah(totalContract)}</b></span>
                        <span>Margin/Pcs: <b className={marginPerPcs >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{formatRupiah(marginPerPcs)}</b></span>
                        <span>Estimasi Lama Jahit: <b>{estDays} Hari Kerja</b></span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${belowMin ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
                        {belowMin ? '⚠ Di Bawah Harga Minimal' : '✓ Harga Aman'}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* 4. KELENGKAPAN BUYER VS GARMENT & UJI SAMPLE AWAL */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#2A1810] text-white font-bold text-[10px]">4</span>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide">Kelengkapan Buyer vs Garment &amp; Uji Sample Awal</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kelengkapan Dihandle Buyer</label>
                    <input
                      type="text"
                      value={newOrder.kelengkapanBuyer}
                      onChange={(e) => setNewOrder({ ...newOrder, kelengkapanBuyer: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kelengkapan Dihandle Kita (Garment)</label>
                    <input
                      type="text"
                      value={newOrder.kelengkapanKita}
                      onChange={(e) => setNewOrder({ ...newOrder, kelengkapanKita: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { key: 'ujiSampleAsli' as const, label: 'Sample Asli' },
                    { key: 'ujiPolaSample' as const, label: 'Pola Sample' },
                    { key: 'ujiSpesifikasi' as const, label: 'Spesifikasi' },
                    { key: 'ujiKain' as const, label: 'Kain Sample' },
                    { key: 'ujiAccesories' as const, label: 'Accesories' },
                  ].map((chk) => (
                    <label
                      key={chk.key}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-white"
                    >
                      <input
                        type="checkbox"
                        checked={newOrder[chk.key]}
                        onChange={(e) => setNewOrder({ ...newOrder, [chk.key]: e.target.checked })}
                        className="h-4 w-4 accent-[#C7603E] cursor-pointer"
                      />
                      <span className="font-semibold text-slate-700">{chk.label}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Catatan Khusus / Instruksi CMT</label>
                  <textarea
                    rows={2}
                    placeholder="Contoh: Kualitas jahitan halus, benang sesuai warna kain, packing per 20 pcs..."
                    value={newOrder.cmtNotes}
                    onChange={(e) => setNewOrder({ ...newOrder, cmtNotes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewOrderOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shadow-sm cursor-pointer"
                >
                  Simpan Order SOP &amp; Buat Dossier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW / CETAK FORM PERJANJIAN PEKERJAAN CMT */}
      {isCmtPrintOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/alhijaz-logo.png"
                  alt="ALHIJAZ"
                  className="h-9 w-auto object-contain shrink-0"
                />
                <div className="border-l border-slate-200 pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 block">
                    CV AL HIJAZ GARMENT INDONESIA
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-slate-900">
                    FORM PERJANJIAN PEKERJAAN ({selectedOrder.businessModel})
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCmtPrintOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Nomor Perjanjian:</span>
                <span className="font-mono font-bold text-slate-900">{selectedOrder.cmtAgreementNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pihak Buyer / Pemberi Kerja:</span>
                <span className="font-bold text-slate-900">{selectedOrder.buyerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Artikel &amp; Kategori:</span>
                <span className="font-bold text-slate-900">{selectedOrder.productName} ({selectedOrder.orderCategory})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Quantity &amp; Target Duedate:</span>
                <span className="font-bold text-slate-900">{selectedOrder.estimatedQty.toLocaleString('id-ID')} Pcs &bull; {selectedOrder.dueDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Harga Disepakati / Pcs:</span>
                <span className="font-mono font-extrabold text-emerald-700">{formatRupiah(selectedOrder.negotiatedPricePerPcs)}</span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500 block mb-0.5">Catatan Kesepakatan Bahan &amp; Aksesoris:</span>
                <p className="font-medium text-slate-800">{selectedOrder.cmtNotes || '-'}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-4 w-4 text-emerald-400" />
                <span>Cetak Form CMT</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW / CETAK LABEL KARUNG */}
      {isSackLabelPrintOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-900">Preview Label Packing Karung (PDF Hal. 18)</h3>
              <button
                type="button"
                onClick={() => setIsSackLabelPrintOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-2 border-slate-900 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/alhijaz-logo.png"
                  alt="ALHIJAZ"
                  className="h-7 w-auto object-contain"
                />
                <span className="font-mono font-black bg-[#663300] text-white px-2 py-0.5 rounded">
                  {selectedFinishing.sackCode}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-500 block">Buyer / Distributor Tujuan</span>
                <span className="text-sm font-black text-slate-900">{selectedFinishing.sackBuyerOrDistributor}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-500 block">Artikel / SPK</span>
                <span className="font-bold text-slate-800">{selectedOrder.productName} ({selectedOrder.code})</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-300">
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Warna</span>
                  <span className="font-bold">{selectedFinishing.sackColor}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Total Qty</span>
                  <span className="font-black text-base">{selectedFinishing.sackTotalQty} Pcs</span>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-300">
                <span className="text-[10px] uppercase text-slate-500 block">Rincian Size</span>
                <span className="font-mono font-bold">{selectedFinishing.sackSizeBreakdown}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-4 w-4 text-emerald-400" />
                <span>Cetak Label Karung</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
