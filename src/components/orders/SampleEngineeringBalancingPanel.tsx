'use client';

import React, { useMemo, useState } from 'react';
import {
  Scissors,
  Clock,
  Calculator,
  Users,
  Cpu,
  Plus,
  Trash2,
  CheckCircle2,
  RefreshCw,
  Printer,
  LayoutList,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import {
  ActivityOperationItem,
  GarmentSopStatePayload,
  SampleEngineeringRecord,
  calculateLineBalancing,
} from '@/lib/garmentSopTypes';
import { InteractiveLineLayoutBoard } from './InteractiveLineLayoutBoard';

interface SampleEngineeringBalancingPanelProps {
  sopState: GarmentSopStatePayload;
  onPersistSopState: (next: GarmentSopStatePayload, notice?: string) => Promise<void> | void;
  initialOrderId?: string;
}

const MACHINE_OPTIONS = [
  'Jarum 1',
  'Obras 4 Benang',
  'Overdeck / Kamput',
  'Lubang Kancing',
  'Pasang Kancing',
  'Bartack',
  'Setrika / Steam',
  'Manual / Helper',
];

const STANDARD_OPERATIONS_TEMPLATE: Array<{ operationName: string; machineType: string; observedSeconds: number }> = [
  { operationName: 'Gabung Bahu Depan-Belakang', machineType: 'Obras 4 Benang', observedSeconds: 32 },
  { operationName: 'Pasang Kerah / Leher', machineType: 'Jarum 1', observedSeconds: 55 },
  { operationName: 'Pasang Lengan Kiri & Kanan', machineType: 'Obras 4 Benang', observedSeconds: 48 },
  { operationName: 'Jahit Sisi Badan + Lengan', machineType: 'Obras 4 Benang', observedSeconds: 60 },
  { operationName: 'Kelim Bawah & Ujung Lengan', machineType: 'Jarum 1', observedSeconds: 45 },
  { operationName: 'Lubang & Pasang Kancing', machineType: 'Lubang Kancing', observedSeconds: 28 },
  { operationName: 'Buang Benang & Steam Akhir', machineType: 'Setrika / Steam', observedSeconds: 35 },
];

export const SampleEngineeringBalancingPanel: React.FC<SampleEngineeringBalancingPanelProps> = ({
  sopState,
  onPersistSopState,
  initialOrderId,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrderId || sopState.orders[0]?.id || ''
  );
  const [panelTab, setPanelTab] = useState<'SAMPLE' | 'PPIC_LAYOUT'>('SAMPLE');

  const effectiveOrderId = useMemo(() => {
    if (selectedOrderId && sopState.orders.some((o) => o.id === selectedOrderId)) {
      return selectedOrderId;
    }
    return sopState.orders[0]?.id || '';
  }, [selectedOrderId, sopState.orders]);

  const selectedOrder = useMemo(
    () => sopState.orders.find((o) => o.id === effectiveOrderId) || null,
    [sopState.orders, effectiveOrderId]
  );

  const currentSample = useMemo<SampleEngineeringRecord>(() => {
    const existing = sopState.samples.find((s) => s.orderId === effectiveOrderId);
    if (existing) return existing;
    return {
      id: `smp-${effectiveOrderId || 'temp'}`,
      orderId: effectiveOrderId,
      sampleCode: selectedOrder ? `SMP-${selectedOrder.code}` : 'SMP-NEW',
      patternNotes: '',
      revisionCount: 0,
      salesStatus: 'PENDING',
      buyerStatus: 'PENDING',
      workingHoursPerDay: 8,
      targetOutputPerDay: selectedOrder?.estTargetPerDay || 100,
      selectedLineName: 'Line A',
      spvProduksiNotes: '',
      spvLineBriefingDone: false,
      karuPanelPrepared: false,
      helperToolsPrepared: false,
    };
  }, [sopState.samples, effectiveOrderId, selectedOrder]);

  const orderActivities = useMemo(
    () => sopState.activities.filter((a) => a.orderId === effectiveOrderId),
    [sopState.activities, effectiveOrderId]
  );

  const balancing = useMemo(
    () =>
      calculateLineBalancing(
        orderActivities,
        currentSample.targetOutputPerDay,
        currentSample.workingHoursPerDay
      ),
    [orderActivities, currentSample.targetOutputPerDay, currentSample.workingHoursPerDay]
  );

  const [newOp, setNewOp] = useState({
    operationName: '',
    machineType: 'Jarum 1',
    observedSeconds: 40,
    assignedOperator: '',
  });

  const upsertSample = (patch: Partial<SampleEngineeringRecord>, notice?: string) => {
    if (!effectiveOrderId) return;
    const exists = sopState.samples.some((s) => s.orderId === effectiveOrderId);
    const nextSamples = exists
      ? sopState.samples.map((s) => (s.orderId === effectiveOrderId ? { ...s, ...patch } : s))
      : [{ ...currentSample, ...patch }, ...sopState.samples];
    onPersistSopState({ ...sopState, samples: nextSamples }, notice);
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrderId || !newOp.operationName.trim()) return;
    const item: ActivityOperationItem = {
      id: `act-${Date.now()}`,
      orderId: effectiveOrderId,
      operationName: newOp.operationName.trim(),
      machineType: newOp.machineType,
      observedSeconds: Math.max(1, Number(newOp.observedSeconds) || 30),
      assignedOperator: newOp.assignedOperator.trim() || undefined,
    };
    onPersistSopState(
      { ...sopState, activities: [...sopState.activities, item] },
      `Operasi "${item.operationName}" ditambahkan ke Form Activity List.`
    );
    setNewOp({ operationName: '', machineType: 'Jarum 1', observedSeconds: 40, assignedOperator: '' });
  };

  const handleLoadTemplate = () => {
    if (!effectiveOrderId) return;
    const items: ActivityOperationItem[] = STANDARD_OPERATIONS_TEMPLATE.map((tpl, idx) => ({
      id: `act-${Date.now()}-${idx}`,
      orderId: effectiveOrderId,
      operationName: tpl.operationName,
      machineType: tpl.machineType,
      observedSeconds: tpl.observedSeconds,
      assignedOperator: `Operator ${idx + 1}`,
    }));
    onPersistSopState(
      { ...sopState, activities: [...sopState.activities, ...items] },
      'Template 7 operasi garment standar ditambahkan ke Activity List.'
    );
  };

  const handleUpdateActivity = (actId: string, patch: Partial<ActivityOperationItem>) => {
    const nextActs = sopState.activities.map((a) => (a.id === actId ? { ...a, ...patch } : a));
    onPersistSopState({ ...sopState, activities: nextActs });
  };

  const handleDeleteActivity = (actId: string) => {
    const nextActs = sopState.activities.filter((a) => a.id !== actId);
    onPersistSopState({ ...sopState, activities: nextActs }, 'Operasi dihapus dari Activity List.');
  };

  const handleSyncToPpicOrder = () => {
    if (!selectedOrder) return;
    const nextOrders = sopState.orders.map((o) =>
      o.id === selectedOrder.id
        ? {
            ...o,
            estManPower: balancing.recommendedOperators || o.estManPower,
            estTargetPerDay: currentSample.targetOutputPerDay || o.estTargetPerDay,
          }
        : o
    );
    onPersistSopState(
      { ...sopState, orders: nextOrders },
      `Kapasitas (${balancing.recommendedOperators} Man Power & Target ${currentSample.targetOutputPerDay} pcs/hari) disinkronkan ke PPIC & Order ${selectedOrder.code}.`
    );
  };

  if (sopState.orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Belum ada order di pipeline SOP Pabrik. Buat order persiapan terlebih dahulu di <strong>Order List</strong>.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Selector Order & Quick Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
            <Scissors className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {panelTab === 'SAMPLE' ? 'Kelola Sample & Approval Pola' : 'PPIC: Activity List, Line Balancing & Layout'}
            </h2>
            <p className="text-xs text-slate-500">
              {panelTab === 'SAMPLE'
                ? 'Catat progres sample, revisi pola, dan status ACC Sales / Buyer.'
                : 'Observasi waktu SMV, kebutuhan man power, dan denah layout line produksi.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPanelTab('SAMPLE')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                panelTab === 'SAMPLE' ? 'bg-[#2A1810] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Kelola Sample
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('PPIC_LAYOUT')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                panelTab === 'PPIC_LAYOUT' ? 'bg-[#2A1810] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. PPIC: SMV &amp; Layout Line
            </button>
          </div>
          <select
            value={effectiveOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#C85A28]"
          >
            {sopState.orders.map((ord) => (
              <option key={ord.id} value={ord.id}>
                {ord.code} — {ord.productName} ({ord.orderCategory})
              </option>
            ))}
          </select>

          {panelTab === 'PPIC_LAYOUT' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Layout
            </button>
          )}
        </div>
      </div>

      {/* 1. ALUR PEMBUATAN & REVISI SAMPLE (SALES & BUYER ACC) */}
      {panelTab === 'SAMPLE' && (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Tahap 1 • Bagian Sample &amp; Marketing
            </span>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Pembuatan Sample, Revisi Pola &amp; Approval (Sales &amp; Buyer ACC)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                currentSample.salesStatus === 'ACC'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : currentSample.salesStatus === 'REVISI'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              Sales: {currentSample.salesStatus}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                currentSample.buyerStatus === 'ACC'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : currentSample.buyerStatus === 'REVISI'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              Buyer: {currentSample.buyerStatus}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Sample</label>
            <input
              type="text"
              value={currentSample.sampleCode}
              onChange={(e) => upsertSample({ sampleCode: e.target.value })}
              className="erp-input font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ACC Sales</label>
            <select
              value={currentSample.salesStatus}
              onChange={(e) =>
                upsertSample(
                  { salesStatus: e.target.value as SampleEngineeringRecord['salesStatus'] },
                  'Status ACC Sales diperbarui.'
                )
              }
              className="erp-input"
            >
              <option value="PENDING">PENDING</option>
              <option value="ACC">ACC</option>
              <option value="REVISI">REVISI</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ACC Buyer</label>
            <select
              value={currentSample.buyerStatus}
              onChange={(e) =>
                upsertSample(
                  { buyerStatus: e.target.value as SampleEngineeringRecord['buyerStatus'] },
                  'Status ACC Buyer diperbarui.'
                )
              }
              className="erp-input"
            >
              <option value="PENDING">PENDING</option>
              <option value="ACC">ACC</option>
              <option value="REVISI">REVISI</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Revisi Ke-</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={currentSample.revisionCount}
                onChange={(e) => upsertSample({ revisionCount: Number(e.target.value) || 0 })}
                className="erp-input"
              />
              <button
                type="button"
                onClick={() =>
                  upsertSample(
                    {
                      revisionCount: (currentSample.revisionCount || 0) + 1,
                      buyerStatus: 'REVISI',
                    },
                    'Revisi sample dicatat.'
                  )
                }
                className="px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold shrink-0 cursor-pointer"
              >
                +1 Revisi
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Line Sewing Tujuan</label>
            <input
              type="text"
              value={currentSample.selectedLineName}
              onChange={(e) => upsertSample({ selectedLineName: e.target.value })}
              placeholder="Line A"
              className="erp-input"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Pola, Fitting &amp; Revisi Sample</label>
            <input
              type="text"
              value={currentSample.patternNotes}
              onChange={(e) => upsertSample({ patternNotes: e.target.value })}
              placeholder="Catatan ukuran, jahitan, aksesoris hasil fitting sample..."
              className="erp-input"
            />
          </div>
        </div>
      </div>
      )}

      {/* 2. FORM ACTIVITY LIST & OBSERVASI WAKTU PENGERJAAN (ADMIN PPIC) */}
      {panelTab === 'PPIC_LAYOUT' && (
      <>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Tahap 2 • Admin PPIC (Form Activity List)
            </span>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Observasi Waktu Pengerjaan (Cycle Time / SMV) &amp; Alokasi Mesin
            </h3>
          </div>
          {orderActivities.length === 0 && (
            <button
              type="button"
              onClick={handleLoadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold cursor-pointer print:hidden"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Muat Template Operasi Garment
            </button>
          )}
        </div>

        {/* Form Tambah Operasi */}
        <form
          onSubmit={handleAddActivity}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50 p-3.5 rounded-xl border border-slate-200 print:hidden"
        >
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Operasi / Proses</label>
            <input
              type="text"
              required
              value={newOp.operationName}
              onChange={(e) => setNewOp({ ...newOp, operationName: e.target.value })}
              placeholder="Contoh: Jahit Sisi + Pasang Lengan"
              className="erp-input"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Mesin</label>
            <select
              value={newOp.machineType}
              onChange={(e) => setNewOp({ ...newOp, machineType: e.target.value })}
              className="erp-input"
            >
              {MACHINE_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu (Detik)</label>
            <input
              type="number"
              min={1}
              required
              value={newOp.observedSeconds}
              onChange={(e) => setNewOp({ ...newOp, observedSeconds: Number(e.target.value) })}
              className="erp-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">PIC Operator</label>
            <input
              type="text"
              value={newOp.assignedOperator}
              onChange={(e) => setNewOp({ ...newOp, assignedOperator: e.target.value })}
              placeholder="Opsional"
              className="erp-input"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-[42px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center cursor-pointer"
              title="Tambah Operasi"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Tabel Activity List */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5 w-10">#</th>
                <th className="px-3.5 py-2.5">Proses / Operasi Jahit</th>
                <th className="px-3.5 py-2.5">Tipe Mesin</th>
                <th className="px-3.5 py-2.5 text-right">Observasi (Detik)</th>
                <th className="px-3.5 py-2.5">Operator Ditugaskan</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orderActivities.map((act, idx) => {
                const isBottleneck =
                  balancing.bottleneckSeconds > 0 && act.observedSeconds === balancing.bottleneckSeconds;
                return (
                  <tr key={act.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2 font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-3.5 py-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{act.operationName}</span>
                        {isBottleneck && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Bottleneck
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3.5 py-2">
                      <select
                        value={act.machineType}
                        onChange={(e) => handleUpdateActivity(act.id, { machineType: e.target.value })}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        {MACHINE_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <input
                        type="number"
                        min={1}
                        value={act.observedSeconds}
                        onChange={(e) =>
                          handleUpdateActivity(act.id, { observedSeconds: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-right text-xs font-bold text-slate-900"
                      />
                    </td>
                    <td className="px-3.5 py-2">
                      <input
                        type="text"
                        value={act.assignedOperator || ''}
                        onChange={(e) => handleUpdateActivity(act.id, { assignedOperator: e.target.value })}
                        placeholder="Nama Operator"
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs w-36"
                      />
                    </td>
                    <td className="px-3.5 py-2 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteActivity(act.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {orderActivities.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-slate-500">
                    Belum ada proses pada Form Activity List untuk order ini. Tambah operasi di atas atau muat template.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. KALKULATOR BALANCING (MAN POWER, MESIN, TAKT TIME, EFISIENSI) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Tahap 3 • Kalkulator Line Balancing
            </span>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Perhitungan Otomatis Man Power, Kebutuhan Mesin &amp; Target Harian
            </h3>
          </div>

          <button
            type="button"
            onClick={handleSyncToPpicOrder}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer print:hidden"
          >
            <RefreshCw className="h-4 w-4" />
            Sinkronkan Man Power &amp; Target ke PPIC
          </button>
        </div>

        {/* Input Target & Jam Kerja */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Output / Hari (Pcs)</label>
            <input
              type="number"
              min={1}
              value={currentSample.targetOutputPerDay}
              onChange={(e) => upsertSample({ targetOutputPerDay: Math.max(1, Number(e.target.value) || 1) })}
              className="erp-input font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jam Kerja Efektif / Hari (Jam)</label>
            <input
              type="number"
              min={1}
              max={24}
              value={currentSample.workingHoursPerDay}
              onChange={(e) => upsertSample({ workingHoursPerDay: Math.max(1, Number(e.target.value) || 8) })}
              className="erp-input font-bold"
            />
          </div>
        </div>

        {/* 4 Output Metrics Balancing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Clock className="h-4 w-4 text-orange-600" />
              Total SMV Produk
            </div>
            <p className="text-xl font-black text-slate-900 mt-1">
              {balancing.totalSmvSeconds} dtk{' '}
              <span className="text-xs font-semibold text-slate-500">({balancing.totalSmvMinutes} mnt)</span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Calculator className="h-4 w-4 text-orange-600" />
              Takt Time &amp; Target/Jam
            </div>
            <p className="text-xl font-black text-slate-900 mt-1">
              {balancing.taktTimeSeconds} dtk/pcs
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Target: {balancing.targetPerHour} pcs/jam</p>
          </div>

          <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-700">
              <Users className="h-4 w-4" />
              Kebutuhan Man Power
            </div>
            <p className="text-2xl font-black text-orange-700 mt-1">
              {balancing.recommendedOperators} Operator
            </p>
            <p className="text-xs text-orange-700/80 mt-0.5">Untuk {currentSample.selectedLineName}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Efisiensi &amp; Bottleneck
            </div>
            <p className="text-xl font-black text-emerald-700 mt-1">{balancing.estimatedEfficiencyPercent}%</p>
            <p className="text-xs text-slate-500 mt-0.5 truncate" title={balancing.bottleneckOp}>
              Bottleneck: {balancing.bottleneckOp} ({balancing.bottleneckSeconds} dtk)
            </p>
          </div>
        </div>

        {/* Rincian Kebutuhan Mesin */}
        {balancing.machineSummary.length > 0 && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Cpu className="h-4 w-4 text-orange-600" />
              Kebutuhan Mesin Line {currentSample.selectedLineName}
            </div>
            <div className="flex flex-wrap gap-2">
              {balancing.machineSummary.map((m) => (
                <div
                  key={m.machineType}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs flex items-center gap-2"
                >
                  <span className="font-semibold text-slate-800">{m.machineType}:</span>
                  <span className="font-black text-orange-700">{m.operatorsNeeded} unit</span>
                  <span className="text-slate-400">({m.totalSeconds} dtk)</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. FORM LAYOUT PERENCANAAN PROGRESS (SINKRON SPV PRODUKSI, SPV LINE, KARU & HELPER) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <LayoutList className="h-5 w-5 text-orange-600" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                Tahap 4 • Form Layout Perencanaan Progress
              </span>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Kesiapan Line, Briefing SPV Line, Karu &amp; Helper ({currentSample.selectedLineName})
              </h3>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Order: {selectedOrder?.code} • {selectedOrder?.estimatedQty} Pcs
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="font-semibold text-slate-800">SPV Line Briefing &amp; Layout OK</span>
            <input
              type="checkbox"
              checked={currentSample.spvLineBriefingDone}
              onChange={(e) =>
                upsertSample({ spvLineBriefingDone: e.target.checked }, 'Status briefing SPV Line disimpan.')
              }
              className="h-5 w-5 accent-orange-600"
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="font-semibold text-slate-800">Karu: Panel Potongan Siap di Line</span>
            <input
              type="checkbox"
              checked={currentSample.karuPanelPrepared}
              onChange={(e) =>
                upsertSample({ karuPanelPrepared: e.target.checked }, 'Status kesiapan panel Karu disimpan.')
              }
              className="h-5 w-5 accent-orange-600"
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="font-semibold text-slate-800">Helper: Tools, Corong &amp; Benang Siap</span>
            <input
              type="checkbox"
              checked={currentSample.helperToolsPrepared}
              onChange={(e) =>
                upsertSample({ helperToolsPrepared: e.target.checked }, 'Status kesiapan Helper disimpan.')
              }
              className="h-5 w-5 accent-orange-600"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Catatan Layout Line &amp; Instruksi SPV Produksi
          </label>
          <textarea
            rows={2}
            value={currentSample.spvProduksiNotes}
            onChange={(e) => upsertSample({ spvProduksiNotes: e.target.value })}
            placeholder="Catatan penempatan mesin, operator cadangan, atau titik QC In-Line..."
            className="erp-input"
          />
        </div>

        <InteractiveLineLayoutBoard
          selectedOrder={selectedOrder}
          currentSample={currentSample}
          orderActivities={orderActivities}
          balancing={balancing}
          sopState={sopState}
          onPersistSopState={onPersistSopState}
          onSelectLine={(lineName) =>
            upsertSample({ selectedLineName: lineName }, `Order dialokasikan ke ${lineName}.`)
          }
        />

        <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Seluruh perubahan Sample, Form Activity List, Kalkulator Balancing, dan Layout Perencanaan Progress langsung tersinkronisasi ke role <strong>Bagian Sample</strong>, <strong>Admin PPIC</strong>, <strong>SPV Produksi</strong>, <strong>SPV Line</strong>, <strong>Karu</strong>, dan <strong>Helper</strong>.
          </span>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
