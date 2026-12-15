'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cpu,
  Layers,
  Plus,
  Trash2,
  User,
  AlertTriangle,
  Package,
  ShieldCheck,
  ArrowRightLeft,
} from 'lucide-react';
import {
  ActivityOperationItem,
  GarmentSopOrder,
  GarmentSopStatePayload,
  LineBalancingSummary,
  SampleEngineeringRecord,
  calculateLineBalancing,
  computePermakStrikeMap,
} from '@/lib/garmentSopTypes';
import { getOfficialEmployees } from '@/lib/officialEmployeesData';

const LINE_OPTIONS = ['Line 1', 'Line 2', 'Line 3', 'Line 4'];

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

const normalizeLineName = (raw?: string) => {
  const val = (raw || 'Line 1').trim();
  if (val.toLowerCase() === 'line a') return 'Line 1';
  if (val.toLowerCase() === 'line b') return 'Line 2';
  if (val.toLowerCase() === 'line c') return 'Line 3';
  if (val.toLowerCase() === 'line d') return 'Line 4';
  return val;
};

const getMachineStyle = (machineType: string) => {
  const m = (machineType || '').toLowerCase();
  if (m.includes('obras')) return { badge: 'bg-orange-50 text-orange-700 border-orange-200', bar: 'bg-orange-500' };
  if (m.includes('overdeck') || m.includes('kamput'))
    return { badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', bar: 'bg-indigo-500' };
  if (m.includes('kancing') || m.includes('bartack'))
    return { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500' };
  if (m.includes('steam') || m.includes('setrika'))
    return { badge: 'bg-amber-50 text-amber-800 border-amber-200', bar: 'bg-amber-500' };
  if (m.includes('manual') || m.includes('helper'))
    return { badge: 'bg-slate-100 text-slate-700 border-slate-300', bar: 'bg-slate-500' };
  return { badge: 'bg-[#FCEFE7] text-[#2A1810] border-[#E8C5B0]', bar: 'bg-[#2A1810]' };
};

interface InteractiveLineLayoutBoardProps {
  selectedOrder: GarmentSopOrder | null;
  currentSample: SampleEngineeringRecord;
  orderActivities: ActivityOperationItem[];
  balancing: LineBalancingSummary;
  sopState: GarmentSopStatePayload;
  onPersistSopState: (next: GarmentSopStatePayload, notice?: string) => Promise<void> | void;
  onSelectLine: (lineName: string) => void;
}

export const InteractiveLineLayoutBoard: React.FC<InteractiveLineLayoutBoardProps> = ({
  selectedOrder,
  currentSample,
  orderActivities,
  balancing,
  sopState,
  onPersistSopState,
  onSelectLine,
}) => {
  const [viewMode, setViewMode] = useState<'lanes' | 'focus'>('lanes');
  const [showAddStation, setShowAddStation] = useState(false);
  const [newStation, setNewStation] = useState({
    operationName: '',
    machineType: 'Jarum 1',
    observedSeconds: 40,
    assignedOperator: '',
  });

  const operatorSuggestions = useMemo(() => {
    try {
      const emps = getOfficialEmployees();
      const productionNames = emps
        .filter((e) =>
          ['produksi', 'spv_line', 'karu', 'helper', 'qc_inline', 'jahit', 'sewing'].includes(
            String(e.division).toLowerCase()
          )
        )
        .map((e) => e.fullName);
      return Array.from(
        new Set([
          ...productionNames,
          'Operator 1',
          'Operator 2',
          'Operator 3',
          'Operator 4',
          'Operator 5',
          'Operator 6',
          'Operator 7',
          'Operator 8',
        ])
      );
    } catch {
      return ['Operator 1', 'Operator 2', 'Operator 3', 'Operator 4'];
    }
  }, []);

  const activeLineDisplay = useMemo(
    () => normalizeLineName(currentSample.selectedLineName),
    [currentSample.selectedLineName]
  );

  // Group all orders & activities per Line 1..4 so all 4 vertical lanes show live floor state
  const lineColumnsData = useMemo(() => {
    return LINE_OPTIONS.map((lineName) => {
      const ordersInLine = sopState.orders.filter((ord) => {
        const smp = sopState.samples.find((s) => s.orderId === ord.id);
        const ordLine = normalizeLineName(
          ord.id === selectedOrder?.id ? currentSample.selectedLineName : smp?.selectedLineName
        );
        return ordLine.toLowerCase() === lineName.toLowerCase();
      });

      const orderBlocks = ordersInLine.map((ord) => {
        const smp =
          ord.id === selectedOrder?.id
            ? currentSample
            : sopState.samples.find((s) => s.orderId === ord.id);
        const acts = sopState.activities.filter((a) => a.orderId === ord.id);
        const bal = calculateLineBalancing(
          acts,
          smp?.targetOutputPerDay || ord.estTargetPerDay || 100,
          smp?.workingHoursPerDay || 8
        );
        return { order: ord, sample: smp, activities: acts, balancing: bal };
      });

      const totalStations = orderBlocks.reduce((acc, b) => acc + b.activities.length, 0);
      const totalSdm = orderBlocks.reduce((acc, b) => acc + b.balancing.recommendedOperators, 0);

      return {
        lineName,
        isSelectedLine: activeLineDisplay.toLowerCase() === lineName.toLowerCase(),
        orderBlocks,
        totalStations,
        totalSdm,
      };
    });
  }, [sopState, selectedOrder?.id, currentSample, activeLineDisplay]);

  const moveStation = (orderId: string, activityId: string, direction: -1 | 1) => {
    const actsForOrder = sopState.activities.filter((a) => a.orderId === orderId);
    const currentIdx = actsForOrder.findIndex((a) => a.id === activityId);
    const targetIdx = currentIdx + direction;
    if (currentIdx < 0 || targetIdx < 0 || targetIdx >= actsForOrder.length) return;

    const reordered = [...actsForOrder];
    const [moved] = reordered.splice(currentIdx, 1);
    reordered.splice(targetIdx, 0, moved);

    const otherActs = sopState.activities.filter((a) => a.orderId !== orderId);
    onPersistSopState(
      { ...sopState, activities: [...otherActs, ...reordered] },
      `Posisi meja "${moved.operationName}" digeser ke Pos ${targetIdx + 1}.`
    );
  };

  const updateStation = (activityId: string, patch: Partial<ActivityOperationItem>) => {
    const nextActs = sopState.activities.map((a) => (a.id === activityId ? { ...a, ...patch } : a));
    onPersistSopState({ ...sopState, activities: nextActs });
  };

  const deleteStation = (activityId: string) => {
    const nextActs = sopState.activities.filter((a) => a.id !== activityId);
    onPersistSopState({ ...sopState, activities: nextActs }, 'Meja mesin dihapus dari layout line.');
  };

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newStation.operationName.trim()) return;
    const item: ActivityOperationItem = {
      id: `act-${Date.now()}`,
      orderId: selectedOrder.id,
      operationName: newStation.operationName.trim(),
      machineType: newStation.machineType,
      observedSeconds: Math.max(1, Number(newStation.observedSeconds) || 35),
      assignedOperator: newStation.assignedOperator.trim() || `Operator ${orderActivities.length + 1}`,
    };
    onPersistSopState(
      { ...sopState, activities: [...sopState.activities, item] },
      `Meja baru (${item.machineType}) ditambahkan ke ${activeLineDisplay}.`
    );
    setNewStation({ operationName: '', machineType: 'Jarum 1', observedSeconds: 40, assignedOperator: '' });
    setShowAddStation(false);
  };

  const criticalStrikeKeys = useMemo(() => {
    const strikes = computePermakStrikeMap(sopState.qcPermaks || []);
    return new Set(strikes.filter((s) => s.mustReplaceOperator).map((s) => s.key));
  }, [sopState.qcPermaks]);

  const renderLaneStationCard = (
    orderId: string,
    actsForOrder: ActivityOperationItem[],
    bal: LineBalancingSummary,
    act: ActivityOperationItem,
    seqIndex: number
  ) => {
    const style = getMachineStyle(act.machineType);
    const isBottleneck = bal.bottleneckSeconds > 0 && act.observedSeconds === bal.bottleneckSeconds;
    const stationKey = `${orderId}::${(act.assignedOperator || '').trim().toLowerCase()}::${act.operationName.trim().toLowerCase()}`;
    const hasThreePermakStrike = Boolean(act.assignedOperator?.trim()) && criticalStrikeKeys.has(stationKey);
    const taktRatio =
      bal.taktTimeSeconds > 0
        ? Math.min(120, Math.round((act.observedSeconds / bal.taktTimeSeconds) * 100))
        : 50;

    return (
      <div key={act.id} className="space-y-1.5">
        <div
          className={`rounded-xl border bg-white p-2.5 shadow-2xs transition-all space-y-2 ${
            isBottleneck ? 'border-rose-400 ring-1 ring-rose-200' : 'border-slate-200 hover:border-orange-300'
          }`}
        >
          {/* Row 1: POS Badge + Up/Down/Delete */}
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-black tracking-wide whitespace-nowrap">
              POS {String(seqIndex + 1).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-0.5 print:hidden">
              <button
                type="button"
                disabled={seqIndex === 0}
                onClick={() => moveStation(orderId, act.id, -1)}
                className="p-1 rounded bg-slate-100 hover:bg-orange-100 text-slate-600 hover:text-orange-700 disabled:opacity-30 cursor-pointer"
                title="Geser Naik"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={seqIndex === actsForOrder.length - 1}
                onClick={() => moveStation(orderId, act.id, 1)}
                className="p-1 rounded bg-slate-100 hover:bg-orange-100 text-slate-600 hover:text-orange-700 disabled:opacity-30 cursor-pointer"
                title="Geser Turun"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => deleteStation(act.id)}
                className="p-1 rounded bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-700 cursor-pointer"
                title="Hapus Meja"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Row 2: Editable Operation Name + Bottleneck Pill */}
          <div>
            <input
              type="text"
              value={act.operationName}
              onChange={(e) => updateStation(act.id, { operationName: e.target.value })}
              className="w-full text-xs font-bold text-slate-900 bg-transparent border-b border-dashed border-slate-200 focus:border-orange-500 focus:outline-none pb-0.5"
              title="Ubah nama proses kerja"
            />
            {isBottleneck && (
              <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                <AlertTriangle className="h-2.5 w-2.5" /> Bottleneck
              </span>
            )}
            {hasThreePermakStrike && (
              <span className="inline-flex items-center gap-1 mt-1 ml-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                3x Permak! Ganti SDM
              </span>
            )}
          </div>

          {/* Row 3: Full-Width Machine Selector */}
          <select
            value={act.machineType}
            onChange={(e) => updateStation(act.id, { machineType: e.target.value })}
            className={`w-full px-2 py-1.5 rounded-lg border text-[11px] font-bold focus:outline-none ${style.badge}`}
          >
            {MACHINE_OPTIONS.map((m) => (
              <option key={m} value={m} className="bg-white text-slate-900">
                {m}
              </option>
            ))}
          </select>

          {/* Row 4: Full-Width Operator SDM */}
          <div className="flex items-center gap-1.5 bg-slate-50 rounded-lg px-2 py-1.5 border border-slate-200">
            <User className="h-3.5 w-3.5 text-orange-600 shrink-0" />
            <input
              type="text"
              list="alhijaz-operator-list"
              value={act.assignedOperator || ''}
              onChange={(e) => updateStation(act.id, { assignedOperator: e.target.value })}
              placeholder="Pilih / Ketik Operator..."
              className="w-full min-w-0 bg-transparent text-[11px] font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Row 5: Seconds + Load % */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  value={act.observedSeconds}
                  onChange={(e) =>
                    updateStation(act.id, { observedSeconds: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-12 px-1.5 py-0.5 rounded border border-slate-200 text-right text-[11px] font-black text-slate-900"
                />
                <span className="text-[10px] font-semibold text-slate-500">dtk</span>
              </div>
              <span className="text-[10px] font-bold text-slate-600">Beban {taktRatio}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${isBottleneck ? 'bg-rose-500' : style.bar}`}
                style={{ width: `${Math.min(100, taktRatio)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Connector Arrow Down */}
        {seqIndex < actsForOrder.length - 1 && (
          <div className="flex justify-center">
            <div className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-orange-50 border border-orange-200 text-orange-600">
              <ArrowDown className="h-2.5 w-2.5" />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
      <datalist id="alhijaz-operator-list">
        {operatorSuggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-orange-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Denah Visual Layout Line Pabrik (Line 1 – Line 4 Mengalir ke Bawah)
            </h4>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Setiap kolom mewakili 1 Line jahit dari atas ke bawah. Pilih Line untuk order aktif, lalu atur mesin, detik, dan operatornya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('lanes')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === 'lanes' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              4 Jalur Line
            </button>
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === 'focus' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fokus {activeLineDisplay}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddStation((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Meja ({activeLineDisplay})
          </button>
        </div>
      </div>

      {/* Inline Add Station Form */}
      {showAddStation && (
        <form
          onSubmit={handleAddStation}
          className="bg-white rounded-xl border border-orange-200 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end print:hidden"
        >
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Proses / Operasi Meja ({activeLineDisplay})
            </label>
            <input
              type="text"
              required
              value={newStation.operationName}
              onChange={(e) => setNewStation({ ...newStation, operationName: e.target.value })}
              placeholder="Contoh: Pasang Saku & Jahit Stik"
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tipe Mesin</label>
            <select
              value={newStation.machineType}
              onChange={(e) => setNewStation({ ...newStation, machineType: e.target.value })}
              className="erp-input text-xs"
            >
              {MACHINE_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Detik</label>
            <input
              type="number"
              min={1}
              value={newStation.observedSeconds}
              onChange={(e) => setNewStation({ ...newStation, observedSeconds: Number(e.target.value) })}
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Operator SDM</label>
            <input
              type="text"
              list="alhijaz-operator-list"
              value={newStation.assignedOperator}
              onChange={(e) => setNewStation({ ...newStation, assignedOperator: e.target.value })}
              placeholder="Nama..."
              className="erp-input text-xs"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      )}

      {/* VIEW MODE 1: 4 VERTICAL LINE COLUMNS SIDE BY SIDE (LINE 1 | LINE 2 | LINE 3 | LINE 4) */}
      {viewMode === 'lanes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-start">
          {lineColumnsData.map((col) => (
            <div
              key={col.lineName}
              className={`rounded-2xl border-2 overflow-hidden flex flex-col transition-all ${
                col.isSelectedLine
                  ? 'border-[#2A1810] bg-white shadow-sm'
                  : 'border-slate-200 bg-slate-100/60'
              }`}
            >
              {/* Line Column Header */}
              <div
                className={`p-3 border-b ${
                  col.isSelectedLine
                    ? 'bg-[#2A1810] text-white border-[#3E2418]'
                    : 'bg-white text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-wide uppercase">{col.lineName}</span>
                  {col.isSelectedLine ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Order Aktif
                    </span>
                  ) : (
                    selectedOrder && (
                      <button
                        type="button"
                        onClick={() => onSelectLine(col.lineName)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold cursor-pointer print:hidden"
                        title={`Pindahkan ${selectedOrder.code} ke ${col.lineName}`}
                      >
                        <ArrowRightLeft className="h-2.5 w-2.5" /> Pindah ke Sini
                      </button>
                    )
                  )}
                </div>
                <p className={`text-[11px] mt-1 ${col.isSelectedLine ? 'text-white/75' : 'text-slate-500'}`}>
                  {col.orderBlocks.length} Order • {col.totalStations} Meja • {col.totalSdm} SDM
                </p>
              </div>

              {/* Line Column Body: Top-to-Bottom Stations */}
              <div className="p-2.5 space-y-3 min-h-[240px]">
                {/* Top Gate */}
                <div className="px-2.5 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-[10px] font-bold text-orange-800 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <Package className="h-3 w-3" /> INPUT PANEL
                  </span>
                  <span>&darr;</span>
                </div>

                {col.orderBlocks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-4 text-center space-y-2 my-4">
                    <p className="text-xs font-semibold text-slate-500">Line masih kosong</p>
                    {selectedOrder && (
                      <button
                        type="button"
                        onClick={() => onSelectLine(col.lineName)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold cursor-pointer print:hidden"
                      >
                        <ArrowRightLeft className="h-3 w-3" /> Tempatkan {selectedOrder.code}
                      </button>
                    )}
                  </div>
                ) : (
                  col.orderBlocks.map((block) => (
                    <div key={block.order.id} className="space-y-2">
                      {/* Order Tag inside Lane */}
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] flex items-center justify-between gap-1">
                        <span className="font-bold truncate">{block.order.code}</span>
                        <span className="text-[10px] text-orange-300 font-semibold shrink-0">
                          {block.order.productName}
                        </span>
                      </div>

                      {block.activities.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-center text-[11px] text-slate-500">
                          Belum ada meja mesin. Klik &quot;Tambah Meja&quot; di atas.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {block.activities.map((act, idx) =>
                            renderLaneStationCard(
                              block.order.id,
                              block.activities,
                              block.balancing,
                              act,
                              idx
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {/* Bottom Gate */}
                <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> QC &amp; OUTPUT
                  </span>
                  <span>Selesai</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* VIEW MODE 2: FOCUS SINGLE LINE FULL WIDTH */
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#2A1810] text-white font-bold">
                {activeLineDisplay}
              </span>
              <span className="font-semibold text-slate-700">
                {selectedOrder ? `${selectedOrder.code} — ${selectedOrder.productName}` : 'Belum ada order'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5 text-orange-600" /> {orderActivities.length} Stasiun Mesin
              </span>
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-orange-600" /> {balancing.recommendedOperators} SDM
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-700">
                Efisiensi: {balancing.estimatedEfficiencyPercent}%
              </span>
            </div>
          </div>

          {selectedOrder && orderActivities.length > 0 ? (
            <div className="space-y-2">
              {orderActivities.map((act, idx) =>
                renderLaneStationCard(selectedOrder.id, orderActivities, balancing, act, idx)
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-slate-500">
              Belum ada meja mesin pada {activeLineDisplay}.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
