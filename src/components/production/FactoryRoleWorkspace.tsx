'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Factory,
  FileSignature,
  Gauge,
  GitMerge,
  Layers,
  PackageCheck,
  Plus,
  RefreshCw,
  Save,
  Scissors,
  ShieldAlert,
  Shirt,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  ActivityOperationItem,
  FinishingPackingRecord,
  GarmentSopOrder,
  GarmentSopStatePayload,
  HourlyLineLogRecord,
  PraCuttingCheckRecord,
  QcPermakRecord,
  SampleEngineeringRecord,
  calculateLineBalancing,
  computePermakStrikeMap,
} from '@/lib/garmentSopTypes';
import { MockOrder } from '@/lib/mockData';
import { SampleEngineeringBalancingPanel } from '@/components/orders/SampleEngineeringBalancingPanel';
import { InteractiveLineLayoutBoard } from '@/components/orders/InteractiveLineLayoutBoard';
import { PraCuttingVerificationPanel } from '@/components/production/PraCuttingVerificationPanel';
import { CuttingAntiShadingPanel } from '@/components/production/CuttingAntiShadingPanel';
import { LoadingPanelAccessoriesWorkbench } from '@/components/production/LoadingPanelAccessoriesWorkbench';
import { HourlySewingControlBoard, LineEscalationInbox } from '@/components/production/HourlySewingControlBoard';
import { QcInlinePermakBoard, QcStrikeAlertBanner } from '@/components/production/QcInlinePermakBoard';
import { FinishingFourStageWorkbench } from '@/components/production/FinishingFourStageWorkbench';

export type FactoryWorkspaceRole =
  | 'ppic'
  | 'admin_ppic'
  | 'sample_maker'
  | 'admin_produksi'
  | 'spv_cutting'
  | 'loading'
  | 'spv_produksi'
  | 'spv_line'
  | 'karu'
  | 'helper'
  | 'qc_inline'
  | 'gudang';

export interface FactoryRoleMeta {
  role: FactoryWorkspaceRole;
  shortName: string;
  dashboardTitle: string;
  updateMenuLabel: string;
  subtitle: string;
  sopTabHint: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const FACTORY_ROLE_CONFIGS: Record<FactoryWorkspaceRole, FactoryRoleMeta> = {
  ppic: {
    role: 'ppic',
    shortName: 'PPIC',
    dashboardTitle: 'Dashboard PPIC & Penjadwalan',
    updateMenuLabel: 'Update Jadwal & Bahan PPIC',
    subtitle: 'Validasi kesiapan bahan/aksesoris buyer, tanggal masuk line, dan kapasitas manpower.',
    sopTabHint: 'Tab 1: Order CMT & Jadwal PPIC',
    icon: Calendar,
  },
  admin_ppic: {
    role: 'admin_ppic',
    shortName: 'Admin PPIC',
    dashboardTitle: 'Dashboard Admin PPIC',
    updateMenuLabel: 'Update Dokumen & Form CMT',
    subtitle: 'Pengelolaan nomor perjanjian CMT, kategori produk (New/Existing), & duedate SPK.',
    sopTabHint: 'Tab 1: Administrasi Perjanjian CMT',
    icon: FileSignature,
  },
  sample_maker: {
    role: 'sample_maker',
    shortName: 'Bagian Sample',
    dashboardTitle: 'Dashboard Bagian Sample & Pola',
    updateMenuLabel: 'Update Status Sample & Pola',
    subtitle: 'Pencatatan kode sample, status ACC Sales/Buyer, revisi pola, dan breakdown proses awal.',
    sopTabHint: 'Tab 2: Sample & Line Balancing',
    icon: Sparkles,
  },
  admin_produksi: {
    role: 'admin_produksi',
    shortName: 'Admin Produksi',
    dashboardTitle: 'Dashboard Admin Produksi',
    updateMenuLabel: 'Update Target Line & SMV',
    subtitle: 'Input data operasi jahit (SMV), jam kerja line, dan target output harian per SPK.',
    sopTabHint: 'Tab 2: Line Balancing & Target',
    icon: ClipboardCheck,
  },
  spv_cutting: {
    role: 'spv_cutting',
    shortName: 'SPV Cutting',
    dashboardTitle: 'Dashboard SPV Cutting',
    updateMenuLabel: 'Update Data Pra-Cutting & Bundle',
    subtitle: 'Verifikasi pola, marker, pemisahan shade roll kain, dan pencatatan output potong/bundle.',
    sopTabHint: 'Tab 3: Pra-Cutting & Anti-Shading',
    icon: Scissors,
  },
  loading: {
    role: 'loading',
    shortName: 'Loading',
    dashboardTitle: 'Dashboard Tim Loading',
    updateMenuLabel: 'Update Loading Panel & Rak',
    subtitle: 'Verifikasi penomoran bundle, licin panel, lokasi rak aksesoris, dan laporan selisih panel.',
    sopTabHint: 'Tab 3: Area Loading & Aksesoris',
    icon: Layers,
  },
  spv_produksi: {
    role: 'spv_produksi',
    shortName: 'SPV Produksi',
    dashboardTitle: 'Dashboard SPV Produksi',
    updateMenuLabel: 'Update Kontrol & Eskalasi Line',
    subtitle: 'Pengawasan lintas stasiun produksi, briefing SPV Line, dan penanganan bottleneck.',
    sopTabHint: 'Tab 2 & 4: Pengawasan Produksi',
    icon: Factory,
  },
  spv_line: {
    role: 'spv_line',
    shortName: 'SPV Line',
    dashboardTitle: 'Dashboard SPV Line Jahit',
    updateMenuLabel: 'Input Output Line Per Jam',
    subtitle: 'Pencatatan output aktual per jam per proses, briefing line, dan tindakan koreksi cepat.',
    sopTabHint: 'Tab 4: Target Per Jam SPV Line',
    icon: Gauge,
  },
  karu: {
    role: 'karu',
    shortName: 'Karu',
    dashboardTitle: 'Dashboard Kepala Regu (Karu)',
    updateMenuLabel: 'Update Pembinaan & 3x Strike',
    subtitle: 'Persiapan panel line dan pembinaan operator yang terkena permak / QC 3x Strike.',
    sopTabHint: 'Tab 4: Pelatihan Operator (Karu)',
    icon: UserCheck,
  },
  helper: {
    role: 'helper',
    shortName: 'Helper',
    dashboardTitle: 'Dashboard Helper Line',
    updateMenuLabel: 'Update Kesiapan Alat & Panel',
    subtitle: 'Kesiapan alat bantu line, pemisahan aksesoris per size, dan kelancaran suplai panel.',
    sopTabHint: 'Tab 3: Persiapan Line & Helper',
    icon: Wrench,
  },
  qc_inline: {
    role: 'qc_inline',
    shortName: 'QC In-Line',
    dashboardTitle: 'Dashboard QC In-Line',
    updateMenuLabel: 'Input Temuan QC & 3x Strike',
    subtitle: 'Inspeksi jahitan di line, pencatatan qty permak, dan deteksi otomatis operator 3x Strike.',
    sopTabHint: 'Tab 4: QC In-Line & 3x Strike',
    icon: ShieldAlert,
  },
  gudang: {
    role: 'gudang',
    shortName: 'Gudang',
    dashboardTitle: 'Dashboard Gudang & Finishing',
    updateMenuLabel: 'Update Finishing & Stok PO/Karung',
    subtitle: 'Progres 4 tahap finishing, scan PO distributor, packing karung CMT, dan status siap kirim.',
    sopTabHint: 'Tab 5: Finishing & Gudang PO/Karung',
    icon: PackageCheck,
  },
};

export function isFactoryWorkspaceRole(role: string): role is FactoryWorkspaceRole {
  return role in FACTORY_ROLE_CONFIGS;
}

interface FactoryRoleWorkspaceProps {
  currentRole: FactoryWorkspaceRole;
  mode: 'dashboard' | 'update';
  operatorName: string;
  orders: MockOrder[];
  onSwitchMode: (mode: 'dashboard' | 'update') => void;
  onOpenFullSop: () => void;
  onOpenRelay: () => void;
}

export const FactoryRoleWorkspace: React.FC<FactoryRoleWorkspaceProps> = ({
  currentRole,
  mode,
  operatorName,
  orders,
  onSwitchMode,
  onOpenFullSop,
  onOpenRelay,
}) => {
  const meta = FACTORY_ROLE_CONFIGS[currentRole];
  const RoleIcon = meta.icon;

  const [sopData, setSopData] = useState<GarmentSopStatePayload>({
    orders: [],
    samples: [],
    activities: [],
    praCuttingChecks: [],
    hourlyLogs: [],
    qcPermaks: [],
    finishingPackings: [],
  });
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Local form states for adding hourly logs, QC permak, and operations
  const [newHourSlot, setNewHourSlot] = useState('09:00 - 10:00');
  const [newLogProcess, setNewLogProcess] = useState('Jahit Samping');
  const [newLogOperator, setNewLogOperator] = useState('');
  const [newLogTarget, setNewLogTarget] = useState(30);
  const [newLogActual, setNewLogActual] = useState(28);
  const [newLogIssue, setNewLogIssue] = useState('');

  const [newQcOperator, setNewQcOperator] = useState('');
  const [newQcProcess, setNewQcProcess] = useState('Pasang Kerah');
  const [newQcDefect, setNewQcDefect] = useState('Jahitan loncat / kurang rapi');
  const [newQcQty, setNewQcQty] = useState(3);

  const [newOpName, setNewOpName] = useState('');
  const [newOpMachine, setNewOpMachine] = useState('Jarum 1');
  const [newOpSeconds, setNewOpSeconds] = useState(45);

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    fetch('/api/garment-sop')
      .then((r) => r.json())
      .then((res) => {
        if (!mounted || !res?.success || !res.data) return;
        const payload = res.data as GarmentSopStatePayload;
        setSopData(payload);
        if (payload.orders.length > 0) {
          setSelectedOrderId((prev) => prev || payload.orders[0].id);
        }
      })
      .catch((err) => console.warn('Gagal memuat data role pabrik:', err))
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persistSopData = async (nextData: GarmentSopStatePayload, noticeText?: string) => {
    setSopData(nextData);
    setIsSaving(true);
    try {
      const res = await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextData),
      });
      if (res.ok) {
        setSaveNotice(noticeText || 'Data berhasil disimpan & tersinkronisasi');
        setTimeout(() => setSaveNotice(null), 3000);
      }
    } catch (err) {
      console.warn('Gagal menyimpan pembaruan data role:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedOrder = useMemo(
    () => sopData.orders.find((o) => o.id === selectedOrderId) || sopData.orders[0] || null,
    [sopData.orders, selectedOrderId]
  );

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
      accessoriesRackLocation: 'Rak A-1',
      licinPanelQty: 0,
    };
  }, [sopData.praCuttingChecks, selectedOrder]);

  const selectedFinishing: FinishingPackingRecord = useMemo(() => {
    const found = sopData.finishingPackings.find((f) => f.orderId === selectedOrder?.id);
    if (found) return found;
    return {
      id: `fin-${selectedOrder?.id || 'default'}`,
      orderId: selectedOrder?.id || '',
      businessModel: selectedOrder?.businessModel || 'CMT',
      accessoriesQty: 0,
      buangBenangQty: 0,
      setrikaQty: 0,
      lipatPlastikQty: 0,
      brandPoBarcode: '',
      distributorName: '',
      rackLocation: '',
      sackCode: `KRG-${selectedOrder?.code || '001'}`,
      sackBuyerOrDistributor: selectedOrder?.buyerName || '',
      sackSizeBreakdown: 'S/M/L/XL',
      sackColor: 'Sesuai PO',
      sackTotalQty: 0,
      readyForShipment: false,
    };
  }, [sopData.finishingPackings, selectedOrder]);

  const orderActivities = useMemo(
    () => sopData.activities.filter((a) => a.orderId === selectedOrder?.id),
    [sopData.activities, selectedOrder?.id]
  );

  const orderHourlyLogs = useMemo(
    () => sopData.hourlyLogs.filter((h) => h.orderId === selectedOrder?.id),
    [sopData.hourlyLogs, selectedOrder?.id]
  );

  const orderQcPermaks = useMemo(
    () => sopData.qcPermaks.filter((q) => q.orderId === selectedOrder?.id),
    [sopData.qcPermaks, selectedOrder?.id]
  );

  const strikeMap = useMemo(() => computePermakStrikeMap(orderQcPermaks), [orderQcPermaks]);
  const criticalStrikeCount = useMemo(
    () => Object.values(strikeMap).filter((s) => s.mustReplaceOperator).length,
    [strikeMap]
  );

  const balancingSummary = useMemo(
    () => calculateLineBalancing(orderActivities, selectedSample.targetOutputPerDay, selectedSample.workingHoursPerDay),
    [orderActivities, selectedSample.targetOutputPerDay, selectedSample.workingHoursPerDay]
  );

  const updateOrderPatch = (patch: Partial<GarmentSopOrder>, notice?: string) => {
    if (!selectedOrder) return;
    const nextOrders = sopData.orders.map((o) => (o.id === selectedOrder.id ? { ...o, ...patch } : o));
    persistSopData({ ...sopData, orders: nextOrders }, notice);
  };

  const upsertSamplePatch = (patch: Partial<SampleEngineeringRecord>, notice?: string) => {
    if (!selectedOrder) return;
    const nextRecord = { ...selectedSample, ...patch, orderId: selectedOrder.id };
    const exists = sopData.samples.some((s) => s.orderId === selectedOrder.id);
    const nextSamples = exists
      ? sopData.samples.map((s) => (s.orderId === selectedOrder.id ? nextRecord : s))
      : [...sopData.samples, nextRecord];
    persistSopData({ ...sopData, samples: nextSamples }, notice);
  };

  const upsertPraCuttingPatch = (patch: Partial<PraCuttingCheckRecord>, notice?: string) => {
    if (!selectedOrder) return;
    const nextRecord = { ...selectedPraCutting, ...patch, orderId: selectedOrder.id };
    const exists = sopData.praCuttingChecks.some((p) => p.orderId === selectedOrder.id);
    const nextList = exists
      ? sopData.praCuttingChecks.map((p) => (p.orderId === selectedOrder.id ? nextRecord : p))
      : [...sopData.praCuttingChecks, nextRecord];
    persistSopData({ ...sopData, praCuttingChecks: nextList }, notice);
  };

  const upsertFinishingPatch = (patch: Partial<FinishingPackingRecord>, notice?: string) => {
    if (!selectedOrder) return;
    const nextRecord = { ...selectedFinishing, ...patch, orderId: selectedOrder.id };
    const exists = sopData.finishingPackings.some((f) => f.orderId === selectedOrder.id);
    const nextList = exists
      ? sopData.finishingPackings.map((f) => (f.orderId === selectedOrder.id ? nextRecord : f))
      : [...sopData.finishingPackings, nextRecord];
    persistSopData({ ...sopData, finishingPackings: nextList }, notice);
  };

  const handleAddHourlyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newLogOperator.trim()) return;
    const rec: HourlyLineLogRecord = {
      id: `hr-${Date.now()}`,
      orderId: selectedOrder.id,
      date: new Date().toISOString().split('T')[0],
      hourSlot: newHourSlot,
      lineName: selectedSample.selectedLineName,
      processName: newLogProcess,
      operatorName: newLogOperator.trim(),
      targetQty: Number(newLogTarget) || 0,
      actualQty: Number(newLogActual) || 0,
      issueNote: newLogIssue.trim(),
      coachingAction: '',
    };
    persistSopData({ ...sopData, hourlyLogs: [rec, ...sopData.hourlyLogs] }, 'Output jam line berhasil dicatat');
    setNewLogOperator('');
    setNewLogIssue('');
  };

  const handleAddQcPermak = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newQcOperator.trim()) return;
    const rec: QcPermakRecord = {
      id: `qcp-${Date.now()}`,
      orderId: selectedOrder.id,
      date: new Date().toISOString().split('T')[0],
      lineName: selectedSample.selectedLineName,
      processName: newQcProcess,
      operatorName: newQcOperator.trim(),
      defectType: newQcDefect,
      reworkQty: Number(newQcQty) || 1,
      karuTrained: false,
      reworkPassed: false,
    };
    persistSopData({ ...sopData, qcPermaks: [rec, ...sopData.qcPermaks] }, 'Temuan QC & Permak tersimpan');
    setNewQcOperator('');
  };

  const handleToggleQcKaru = (qcId: string, field: 'karuTrained' | 'reworkPassed') => {
    const nextQcs = sopData.qcPermaks.map((q) => (q.id === qcId ? { ...q, [field]: !q[field] } : q));
    persistSopData({ ...sopData, qcPermaks: nextQcs }, 'Status pembinaan Karu diperbarui');
  };

  const handleAddOperation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newOpName.trim()) return;
    const op: ActivityOperationItem = {
      id: `op-${Date.now()}`,
      orderId: selectedOrder.id,
      operationName: newOpName.trim(),
      machineType: newOpMachine,
      observedSeconds: Number(newOpSeconds) || 30,
    };
    persistSopData({ ...sopData, activities: [...sopData.activities, op] }, 'Operasi jahit SMV ditambahkan');
    setNewOpName('');
  };

  const activeOrdersCount = orders.filter((o) => o.productionStatus !== 'COMPLETED').length;

  return (
    <div className="space-y-5 pb-16">
      {/* HEADER KHUSUS ROLE PABRIK */}
      <div className="rounded-2xl bg-[#2A1810] text-white p-5 sm:p-6 border border-[#3E2418] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-orange-600/20 border border-orange-400/30 flex items-center justify-center shrink-0">
              <RoleIcon className="h-6 w-6 text-orange-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-300">
                  DIVISI {meta.shortName.toUpperCase()} &bull; AL HIJAZ GARMENT
                </span>
                {saveNotice && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{saveNotice}</span>
                  </span>
                )}
                {isSaving && (
                  <span className="inline-flex items-center gap-1 text-xs text-orange-200">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Menyimpan...
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                {mode === 'dashboard' ? meta.dashboardTitle : meta.updateMenuLabel}
              </h1>
              <p className="text-xs sm:text-sm text-white/75 mt-1 max-w-2xl">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedOrder?.id || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 min-w-[230px]"
            >
              {sopData.orders.map((ord) => (
                <option key={ord.id} value={ord.id} className="text-slate-900 bg-white">
                  {ord.code} — {ord.productName} ({ord.estimatedQty} Pcs)
                </option>
              ))}
            </select>

            {mode === 'dashboard' ? (
              <button
                type="button"
                onClick={() => onSwitchMode('update')}
                className="h-10 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              >
                <span>{meta.updateMenuLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchMode('dashboard')}
                className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke Dashboard</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          Memuat data stasiun kerja {meta.shortName}...
        </div>
      ) : !selectedOrder ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          Belum ada order produksi aktif di SOP Pabrik.
        </div>
      ) : mode === 'dashboard' ? (
        /* ======================================================================= */
        /* MODE 1: DASHBOARD KHUSUS ROLE                                           */
        /* ======================================================================= */
        <div className="space-y-5">
          {/* 4 KPI RINGKAS SPESIFIK PABRIK */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500 block">SPK Dipilih</span>
              <p className="text-lg font-bold text-slate-900 mt-1">{selectedOrder.code}</p>
              <span className="text-xs text-orange-700 font-semibold mt-1 block">
                {selectedOrder.productName} &bull; {selectedOrder.estimatedQty.toLocaleString('id-ID')} Pcs
              </span>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500 block">Target Harian &amp; Manpower</span>
              <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                {selectedOrder.estTargetPerDay} Pcs/Hari
              </p>
              <span className="text-xs text-slate-500 mt-1 block">
                Tim: {selectedOrder.estManPower} Operator ({balancingSummary.totalSmvMinutes} mnt SMV)
              </span>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500 block">Output Cutting &amp; Finishing</span>
              <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                {selectedPraCutting.cuttingOutputQty.toLocaleString('id-ID')} / {selectedFinishing.lipatPlastikQty.toLocaleString('id-ID')} Pcs
              </p>
              <span className="text-xs text-slate-500 mt-1 block">
                {selectedPraCutting.bundleCount} Bundle Potong
              </span>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500 block">Status QC 3x Strike &amp; Estafet</span>
              <p className={`text-lg font-bold mt-1 ${criticalStrikeCount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {criticalStrikeCount > 0 ? `${criticalStrikeCount} Operator Ganti` : 'Aman (0 Strike)'}
              </p>
              <span className="text-xs text-slate-500 mt-1 block">
                {activeOrdersCount} SPK berjalan di workshop
              </span>
            </div>
          </div>

          {/* KARTU RINGKASAN TUGAS & NAVIGASI CEPAT ROLE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-xs font-semibold text-orange-600 uppercase tracking-wider">
                    Ringkasan Tugas Stasiun {meta.shortName}
                  </span>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">
                    Status Terkini Order {selectedOrder.code}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold">
                  Petugas: {operatorName}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Jadwal PPIC &amp; Bahan Buyer</span>
                  <p className="font-bold text-slate-900 mt-1">
                    {selectedOrder.ppicScheduledDate || 'Belum Dijadwalkan'}
                  </p>
                  <span className="text-slate-600 mt-0.5 block">
                    Kain: {selectedOrder.buyerFabricReceived ? 'Sudah Diterima ✓' : 'Menunggu'} &bull; Aksesoris: {selectedOrder.buyerAccessoriesReceived ? 'Lengkap ✓' : 'Menunggu'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Status Sample &amp; Line</span>
                  <p className="font-bold text-slate-900 mt-1">
                    {selectedSample.sampleCode} ({selectedSample.buyerStatus})
                  </p>
                  <span className="text-slate-600 mt-0.5 block">
                    {selectedSample.selectedLineName} &bull; Revisi: {selectedSample.revisionCount}x
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Pra-Cutting &amp; Loading Panel</span>
                  <p className="font-bold text-slate-900 mt-1">
                    {selectedPraCutting.patternSpreadChecked ? 'Pola Terverifikasi ✓' : 'Perlu Cek Pola'}
                  </p>
                  <span className="text-slate-600 mt-0.5 block">
                    Rak: {selectedPraCutting.accessoriesRackLocation} &bull; Licin Panel: {selectedPraCutting.licinPanelQty} Pcs
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Finishing &amp; Gudang</span>
                  <p className="font-bold text-slate-900 mt-1">
                    {selectedFinishing.readyForShipment ? 'Siap Pengiriman ✓' : 'Dalam Proses Finishing'}
                  </p>
                  <span className="text-slate-600 mt-0.5 block">
                    Karung: {selectedFinishing.sackCode} &bull; Setrika: {selectedFinishing.setrikaQty} Pcs
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSwitchMode('update')}
                  className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Save className="h-4 w-4" />
                  <span>Buka Menu {meta.updateMenuLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenFullSop}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Factory className="h-4 w-4 text-orange-600" />
                  <span>Lihat SOP Pabrik Lengkap</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <GitMerge className="h-4 w-4 text-orange-600" />
                  <span>Antrean Rantai Estafet</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenRelay}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-800 underline cursor-pointer"
                >
                  Buka Rantai Estafet &rarr;
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {orders.filter((o) => o.productionStatus !== 'COMPLETED').slice(0, 5).map((ord) => (
                  <div key={ord.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-orange-700 block">{ord.spkNumber}</span>
                      <span className="font-semibold text-slate-900 truncate block">{ord.productType} ({ord.totalQty} Pcs)</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold shrink-0">
                      {ord.productionStatus}
                    </span>
                  </div>
                ))}
                {orders.filter((o) => o.productionStatus !== 'COMPLETED').length === 0 && (
                  <p className="text-xs text-slate-400 py-6 text-center">Semua antrean SPK selesai.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ======================================================================= */
        /* MODE 2: MENU UPDATE DATA MASING-MASING ROLE                            */
        /* ======================================================================= */
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <span className="text-xs font-semibold text-orange-600 uppercase tracking-wider">
                {meta.sopTabHint}
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Form Update Data — {selectedOrder.code} ({selectedOrder.productName})
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Setiap perubahan tersimpan langsung ke database produksi
            </span>
          </div>

          {/* 1. PPIC */}
          {currentRole === 'ppic' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Jadwal Masuk Produksi (PPIC)</label>
                <input
                  type="text"
                  placeholder="cth: 20/12/2026"
                  value={selectedOrder.ppicScheduledDate || ''}
                  onChange={(e) => updateOrderPatch({ ppicScheduledDate: e.target.value }, 'Jadwal PPIC disimpan')}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Persetujuan Order PPIC</label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => updateOrderPatch({ status: e.target.value as GarmentSopOrder['status'] }, 'Status order diperbarui')}
                  className="erp-input"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="OFFERED_TO_BUYER">OFFERED_TO_BUYER</option>
                  <option value="APPROVED_TO_PPIC">APPROVED_TO_PPIC (Siap Produksi)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Estimasi Kebutuhan Manpower (Orang)</label>
                <input
                  type="number"
                  value={selectedOrder.estManPower}
                  onChange={(e) => updateOrderPatch({ estManPower: Number(e.target.value) || 0 }, 'Manpower diperbarui')}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Produksi / Hari (Pcs)</label>
                <input
                  type="number"
                  value={selectedOrder.estTargetPerDay}
                  onChange={(e) => updateOrderPatch({ estTargetPerDay: Number(e.target.value) || 0 }, 'Target harian diperbarui')}
                  className="erp-input"
                />
              </div>
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-800">Bahan Kain dari Buyer Sudah Diterima</span>
                <input
                  type="checkbox"
                  checked={selectedOrder.buyerFabricReceived}
                  onChange={(e) => updateOrderPatch({ buyerFabricReceived: e.target.checked }, 'Status penerimaan kain disimpan')}
                  className="h-5 w-5 accent-orange-600"
                />
              </label>
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-800">Aksesoris (Kancing, Label, Resleting) Lengkap</span>
                <input
                  type="checkbox"
                  checked={selectedOrder.buyerAccessoriesReceived}
                  onChange={(e) => updateOrderPatch({ buyerAccessoriesReceived: e.target.checked }, 'Status kelengkapan aksesoris disimpan')}
                  className="h-5 w-5 accent-orange-600"
                />
              </label>
            </div>
          )}

          {/* 2. ADMIN PPIC */}
          {currentRole === 'admin_ppic' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nomor Perjanjian CMT / PO</label>
                  <input
                    type="text"
                    value={selectedOrder.cmtAgreementNo}
                    onChange={(e) => updateOrderPatch({ cmtAgreementNo: e.target.value }, 'Nomor perjanjian CMT disimpan')}
                    className="erp-input font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Duedate Pengiriman</label>
                  <input
                    type="date"
                    value={selectedOrder.dueDate}
                    onChange={(e) => updateOrderPatch({ dueDate: e.target.value }, 'Duedate SPK diperbarui')}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori Produk</label>
                  <select
                    value={selectedOrder.orderCategory}
                    onChange={(e) => updateOrderPatch({ orderCategory: e.target.value as 'NEW' | 'EXISTING' }, 'Kategori produk diperbarui')}
                    className="erp-input"
                  >
                    <option value="NEW">Produk NEW (Butuh Sample &amp; HPP)</option>
                    <option value="EXISTING">Produk EXISTING (Repeat Order)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Model Bisnis</label>
                  <select
                    value={selectedOrder.businessModel}
                    onChange={(e) => updateOrderPatch({ businessModel: e.target.value as 'CMT' | 'BRAND' }, 'Model bisnis diperbarui')}
                    className="erp-input"
                  >
                    <option value="CMT">CMT (Maklon Jahit)</option>
                    <option value="BRAND">BRAND (Distributor / Retail)</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Catatan Kesepakatan Bahan &amp; Dokumen CMT</label>
                  <textarea
                    rows={3}
                    value={selectedOrder.cmtNotes}
                    onChange={(e) => updateOrderPatch({ cmtNotes: e.target.value }, 'Catatan dokumen CMT disimpan')}
                    className="erp-input"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <SampleEngineeringBalancingPanel
                  sopState={sopData}
                  onPersistSopState={persistSopData}
                  initialOrderId={selectedOrder.id}
                />
              </div>
            </div>
          )}

          {/* 3. BAGIAN SAMPLE */}
          {currentRole === 'sample_maker' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Sample</label>
                  <input
                    type="text"
                    value={selectedSample.sampleCode}
                    onChange={(e) => upsertSamplePatch({ sampleCode: e.target.value }, 'Kode sample diperbarui')}
                    className="erp-input font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jumlah Revisi Pola/Sample</label>
                  <input
                    type="number"
                    value={selectedSample.revisionCount}
                    onChange={(e) => upsertSamplePatch({ revisionCount: Number(e.target.value) || 0 }, 'Jumlah revisi sample disimpan')}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status ACC Sales</label>
                  <select
                    value={selectedSample.salesStatus}
                    onChange={(e) => upsertSamplePatch({ salesStatus: e.target.value as SampleEngineeringRecord['salesStatus'] }, 'Status ACC Sales disimpan')}
                    className="erp-input"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="ACC">ACC</option>
                    <option value="REVISI">REVISI</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status ACC Buyer</label>
                  <select
                    value={selectedSample.buyerStatus}
                    onChange={(e) => upsertSamplePatch({ buyerStatus: e.target.value as SampleEngineeringRecord['buyerStatus'] }, 'Status ACC Buyer disimpan')}
                    className="erp-input"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="ACC">ACC</option>
                    <option value="REVISI">REVISI</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Catatan Teknis Pola &amp; Sample</label>
                  <textarea
                    rows={3}
                    value={selectedSample.patternNotes}
                    onChange={(e) => upsertSamplePatch({ patternNotes: e.target.value }, 'Catatan pola sample disimpan')}
                    className="erp-input"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. ADMIN PRODUKSI (PRA-CUTTING: KELENGKAPAN PANEL, COLOR SAMPLE, SIZE PACK) */}
          {currentRole === 'admin_produksi' && (
            <div className="space-y-6">
              <PraCuttingVerificationPanel
                selectedOrder={selectedOrder}
                record={selectedPraCutting}
                onPatchRecord={upsertPraCuttingPatch}
              />

              <div className="pt-4 border-t border-slate-200 space-y-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pengaturan Line &amp; Proses SMV Tambahan
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Line Sewing Dipilih</label>
                  <input
                    type="text"
                    value={selectedSample.selectedLineName}
                    onChange={(e) => upsertSamplePatch({ selectedLineName: e.target.value }, 'Line sewing disimpan')}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jam Kerja / Hari</label>
                  <input
                    type="number"
                    value={selectedSample.workingHoursPerDay}
                    onChange={(e) => upsertSamplePatch({ workingHoursPerDay: Number(e.target.value) || 8 }, 'Jam kerja diperbarui')}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Output Line / Hari (Pcs)</label>
                  <input
                    type="number"
                    value={selectedSample.targetOutputPerDay}
                    onChange={(e) => upsertSamplePatch({ targetOutputPerDay: Number(e.target.value) || 0 }, 'Target output line disimpan')}
                    className="erp-input"
                  />
                </div>
              </div>

              <form onSubmit={handleAddOperation} className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs sm:text-sm">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Tambah Proses Jahit / Operasi SMV</label>
                  <input
                    type="text"
                    required
                    placeholder="cth: Obras Samping + Pasang Manset"
                    value={newOpName}
                    onChange={(e) => setNewOpName(e.target.value)}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mesin</label>
                  <select value={newOpMachine} onChange={(e) => setNewOpMachine(e.target.value)} className="erp-input">
                    <option value="Jarum 1">Jarum 1</option>
                    <option value="Obras 4 Benang">Obras 4 Benang</option>
                    <option value="Overdeck">Overdeck</option>
                    <option value="Lubang Kancing">Lubang Kancing</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={5}
                    value={newOpSeconds}
                    onChange={(e) => setNewOpSeconds(Number(e.target.value) || 30)}
                    className="erp-input w-20"
                    title="Detik SMV"
                  />
                  <button type="submit" className="erp-btn-primary shrink-0">
                    <Plus className="h-4 w-4" /> Tambah
                  </button>
                </div>
              </form>
              </div>
            </div>
          )}

          {/* 5. SPV CUTTING */}
          {currentRole === 'spv_cutting' && (
            <div className="space-y-5">
              {selectedPraCutting.loadingShortageReported?.trim() && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-900 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Laporan Selisih dari Area Loading Panel:</span>
                    <span>{selectedPraCutting.loadingShortageReported}</span>
                  </div>
                </div>
              )}

              <PraCuttingVerificationPanel
                selectedOrder={selectedOrder}
                record={selectedPraCutting}
                onPatchRecord={upsertPraCuttingPatch}
                readOnlySummary={true}
              />

              <CuttingAntiShadingPanel
                selectedOrder={selectedOrder}
                record={selectedPraCutting}
                onPatchRecord={upsertPraCuttingPatch}
              />
            </div>
          )}

          {/* 6. LOADING (WORKBENCH PENUH AREA LOADING PANEL & AKSESORIS) */}
          {currentRole === 'loading' && (
            <LoadingPanelAccessoriesWorkbench
              selectedOrder={selectedOrder}
              record={selectedPraCutting}
              onPatchRecord={upsertPraCuttingPatch}
            />
          )}

          {/* 10. HELPER */}
          {currentRole === 'helper' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-orange-800 block">
                    Sinkronisasi Area Loading &amp; Rak ({selectedOrder.code})
                  </span>
                  <span className="text-slate-700">
                    Rak Loading: <strong>{selectedPraCutting.accessoriesRackLocation || 'Rak A-1'}</strong> &bull; Licin Panel:{' '}
                    <strong>{selectedPraCutting.licinPanelQty} Pcs</strong> &bull; Aksesoris Dipisah:{' '}
                    <strong>{selectedPraCutting.accessoriesSeparatedBySize ? 'Ya ✓' : 'Belum'}</strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              <label className="md:col-span-2 flex items-center justify-between p-3.5 rounded-xl border border-orange-200 bg-orange-50/50 cursor-pointer">
                <span className="font-semibold text-slate-900">Alat Bantu Line, Jarum &amp; Benang Siap Pakai</span>
                <input
                  type="checkbox"
                  checked={selectedSample.helperToolsPrepared}
                  onChange={(e) => upsertSamplePatch({ helperToolsPrepared: e.target.checked }, 'Kesiapan alat bantu helper disimpan')}
                  className="h-5 w-5 accent-orange-600"
                />
              </label>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lokasi Rak Penyimpanan Aksesoris</label>
                <input
                  type="text"
                  value={selectedPraCutting.accessoriesRackLocation}
                  onChange={(e) => upsertPraCuttingPatch({ accessoriesRackLocation: e.target.value }, 'Lokasi rak disimpan')}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Licin / Setrika Panel Sebelum Jahit (Pcs)</label>
                <input
                  type="number"
                  value={selectedPraCutting.licinPanelQty}
                  onChange={(e) => upsertPraCuttingPatch({ licinPanelQty: Number(e.target.value) || 0 }, 'Output licin panel disimpan')}
                  className="erp-input font-mono font-bold"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Catatan Selisih Panel / Kebutuhan Line</label>
                <input
                  type="text"
                  placeholder="Kosongkan jika seluruh panel lengkap..."
                  value={selectedPraCutting.loadingShortageReported}
                  onChange={(e) => upsertPraCuttingPatch({ loadingShortageReported: e.target.value }, 'Catatan loading disimpan')}
                  className="erp-input"
                />
              </div>
              </div>

              <LineEscalationInbox
                roleTarget="HELPER"
                orderHourlyLogs={orderHourlyLogs}
                sopState={sopData}
                onPersistSopState={persistSopData}
              />
            </div>
          )}

          {/* 7. SPV PRODUKSI */}
          {currentRole === 'spv_produksi' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Penempatan Line Produksi</label>
                <input
                  type="text"
                  value={selectedSample.selectedLineName}
                  onChange={(e) => upsertSamplePatch({ selectedLineName: e.target.value }, 'Penempatan line diperbarui')}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Output Harian (Pcs)</label>
                <input
                  type="number"
                  value={selectedOrder.estTargetPerDay}
                  onChange={(e) => updateOrderPatch({ estTargetPerDay: Number(e.target.value) || 0 }, 'Target harian diperbarui')}
                  className="erp-input"
                />
              </div>
              <label className="md:col-span-2 flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-semibold text-slate-800">Briefing Teknis Bersama SPV Line &amp; Karu Sudah Selesai</span>
                <input
                  type="checkbox"
                  checked={selectedSample.spvLineBriefingDone}
                  onChange={(e) => upsertSamplePatch({ spvLineBriefingDone: e.target.checked }, 'Status briefing SPV disimpan')}
                  className="h-5 w-5 accent-orange-600"
                />
              </label>
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Instruksi &amp; Catatan Pengawasan SPV Produksi</label>
                <textarea
                  rows={3}
                  value={selectedSample.spvProduksiNotes}
                  onChange={(e) => upsertSamplePatch({ spvProduksiNotes: e.target.value }, 'Catatan SPV Produksi disimpan')}
                  className="erp-input"
                />
              </div>
              <div className="md:col-span-2">
                <QcStrikeAlertBanner
                  selectedOrder={selectedOrder}
                  orderQcPermaks={orderQcPermaks}
                  sopState={sopData}
                  onPersistSopState={persistSopData}
                  allowReplace={true}
                />
              </div>

              <div className="md:col-span-2 pt-2">
                <InteractiveLineLayoutBoard
                  selectedOrder={selectedOrder}
                  currentSample={selectedSample}
                  orderActivities={orderActivities}
                  balancing={balancingSummary}
                  sopState={sopData}
                  onPersistSopState={persistSopData}
                  onSelectLine={(lineName) =>
                    upsertSamplePatch({ selectedLineName: lineName }, `Penempatan line diubah ke ${lineName}`)
                  }
                />
              </div>

              <div className="md:col-span-2 pt-2">
                <HourlySewingControlBoard
                  selectedOrder={selectedOrder}
                  currentSample={selectedSample}
                  orderActivities={orderActivities}
                  balancing={balancingSummary}
                  orderHourlyLogs={orderHourlyLogs}
                  sopState={sopData}
                  onPersistSopState={persistSopData}
                />
              </div>
            </div>
          )}

          {/* 8. SPV LINE */}
          {currentRole === 'spv_line' && (
            <div className="space-y-5">
              <QcStrikeAlertBanner
                selectedOrder={selectedOrder}
                orderQcPermaks={orderQcPermaks}
                sopState={sopData}
                onPersistSopState={persistSopData}
                allowReplace={true}
              />

              <InteractiveLineLayoutBoard
                selectedOrder={selectedOrder}
                currentSample={selectedSample}
                orderActivities={orderActivities}
                balancing={balancingSummary}
                sopState={sopData}
                onPersistSopState={persistSopData}
                onSelectLine={(lineName) =>
                  upsertSamplePatch({ selectedLineName: lineName }, `Line aktif diubah ke ${lineName}`)
                }
              />

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs sm:text-sm">
                <span className="font-semibold text-slate-800">Briefing Target &amp; Kualitas Line Hari Ini Sudah Dilaksanakan</span>
                <input
                  type="checkbox"
                  checked={selectedSample.spvLineBriefingDone}
                  onChange={(e) => upsertSamplePatch({ spvLineBriefingDone: e.target.checked }, 'Status briefing line disimpan')}
                  className="h-5 w-5 accent-orange-600"
                />
              </label>

              <HourlySewingControlBoard
                selectedOrder={selectedOrder}
                currentSample={selectedSample}
                orderActivities={orderActivities}
                balancing={balancingSummary}
                orderHourlyLogs={orderHourlyLogs}
                sopState={sopData}
                onPersistSopState={persistSopData}
              />
            </div>
          )}

          {/* 9. KARU */}
          {currentRole === 'karu' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-800 block">
                    Kesiapan Panel &amp; Aksesoris dari Area Loading ({selectedOrder.code})
                  </span>
                  <span className="text-slate-600">
                    Rak: <strong>{selectedPraCutting.accessoriesRackLocation || 'Rak A-1'}</strong> &bull; Numbering Bundle:{' '}
                    <strong>{selectedPraCutting.bundleNumberingVerified ? 'Terverifikasi ✓' : 'Belum'}</strong> &bull; Licin Panel:{' '}
                    <strong>{selectedPraCutting.licinPanelQty} Pcs</strong>
                  </span>
                </div>
                {selectedPraCutting.loadingShortageReported?.trim() && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                    Ada Catatan Selisih Loading
                  </span>
                )}
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs sm:text-sm">
                <span className="font-semibold text-slate-800">Persiapan Panel &amp; Pembagian Tugas Regu Sudah Siap</span>
                <input
                  type="checkbox"
                  checked={selectedSample.karuPanelPrepared}
                  onChange={(e) => upsertSamplePatch({ karuPanelPrepared: e.target.checked }, 'Kesiapan panel Karu disimpan')}
                  className="h-5 w-5 accent-orange-600"
                />
              </label>

              <LineEscalationInbox
                roleTarget="KARU"
                orderHourlyLogs={orderHourlyLogs}
                sopState={sopData}
                onPersistSopState={persistSopData}
              />

              <QcStrikeAlertBanner
                selectedOrder={selectedOrder}
                orderQcPermaks={orderQcPermaks}
                sopState={sopData}
                onPersistSopState={persistSopData}
                allowReplace={false}
              />

              <h3 className="text-sm font-bold text-slate-900">Daftar Temuan QC &amp; Pembinaan Operator (3x Strike)</h3>
              <div className="space-y-2">
                {orderQcPermaks.map((qc) => (
                  <div key={qc.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">
                        {qc.operatorName} &bull; <span className="text-amber-700">{qc.reworkQty} Pcs Permak</span>
                      </p>
                      <p className="text-slate-600">{qc.processName} — {qc.defectType}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleQcKaru(qc.id, 'karuTrained')}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer border ${
                          qc.karuTrained
                            ? 'bg-orange-600 text-white border-orange-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-orange-50'
                        }`}
                      >
                        {qc.karuTrained ? 'Sudah Dilatih Karu ✓' : 'Tandai Dilatih Karu'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleQcKaru(qc.id, 'reworkPassed')}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer border ${
                          qc.reworkPassed
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                        }`}
                      >
                        {qc.reworkPassed ? 'Lolos Permak ✓' : 'Tandai Lolos'}
                      </button>
                    </div>
                  </div>
                ))}
                {orderQcPermaks.length === 0 && (
                  <p className="text-xs text-slate-400 py-6 text-center">Belum ada catatan permak pada order ini.</p>
                )}
              </div>
            </div>
          )}

          {/* 11. QC IN-LINE */}
          {currentRole === 'qc_inline' && (
            <QcInlinePermakBoard
              selectedOrder={selectedOrder}
              currentSample={selectedSample}
              orderActivities={orderActivities}
              orderQcPermaks={orderQcPermaks}
              sopState={sopData}
              onPersistSopState={persistSopData}
            />
          )}

          {/* 12. GUDANG (FINISHING 4 TAHAP BERJENJANG & PACKING) */}
          {currentRole === 'gudang' && (
            <FinishingFourStageWorkbench
              selectedOrder={selectedOrder}
              record={selectedFinishing}
              onPatchRecord={upsertFinishingPatch}
            />
          )}
        </div>
      )}
    </div>
  );
};
