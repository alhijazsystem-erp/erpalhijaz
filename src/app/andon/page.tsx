'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Flag,
  Maximize2,
  Minimize2,
  RefreshCw,
  ArrowLeft,
  AlertTriangle,
  Target,
  TrendingUp,
  Shirt,
  Clock,
  History,
} from 'lucide-react';
import {
  GarmentSopOrder,
  GarmentSopStatePayload,
} from '@/lib/garmentSopTypes';

const LINE_OPTIONS = ['Line 1', 'Line 2', 'Line 3', 'Line 4'];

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

const EMPTY_SOP_STATE: GarmentSopStatePayload = {
  orders: [],
  samples: [],
  activities: [],
  praCuttingChecks: [],
  hourlyLogs: [],
  qcPermaks: [],
  finishingPackings: [],
};

const normalizeLineName = (raw?: string) => {
  const val = (raw || 'Line 1').trim();
  if (val.toLowerCase() === 'line a') return 'Line 1';
  if (val.toLowerCase() === 'line b') return 'Line 2';
  if (val.toLowerCase() === 'line c') return 'Line 3';
  if (val.toLowerCase() === 'line d') return 'Line 4';
  return val;
};

const getLineShortCode = (lineName: string) => {
  const num = lineName.replace(/\D/g, '') || '1';
  return `L0${num}`;
};

function AndonMonitorContent() {
  const searchParams = useSearchParams();
  const initialLineParam = searchParams.get('line');

  const [selectedLine, setSelectedLine] = useState<string>(
    initialLineParam ? normalizeLineName(initialLineParam) : 'Line 1'
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(EMPTY_SOP_STATE);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowTime, setNowTime] = useState<string>('00:00:00');
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchSopData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsSyncing(true);
    try {
      const res = await fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const payload = json?.data ?? json;
        if (payload && Array.isArray(payload.orders)) {
          setSopData({ ...EMPTY_SOP_STATE, ...payload });
          setLastSyncedAt(
            new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );
        }
      }
    } catch {
      // keep existing state on transient error
    } finally {
      if (showSpinner) setIsSyncing(false);
    }
  }, []);

  // Initial fetch + auto-polling every 5s + live 1s digital clock
  useEffect(() => {
    fetchSopData(true);
    const poll = setInterval(() => fetchSopData(false), 5000);
    const clock = setInterval(() => {
      setNowTime(
        new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    setNowTime(
      new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [fetchSopData]);

  // Orders scheduled on the selected line (fallback to all orders if line has none selected)
  const ordersOnLine = useMemo(() => {
    return sopData.orders.filter((ord) => {
      const smp = sopData.samples.find((s) => s.orderId === ord.id);
      const ordLine = normalizeLineName(smp?.selectedLineName);
      return ordLine.toLowerCase() === selectedLine.toLowerCase();
    });
  }, [sopData.orders, sopData.samples, selectedLine]);

  const activeOrder: GarmentSopOrder | null = useMemo(() => {
    if (selectedOrderId) {
      const foundOnLine = ordersOnLine.find((o) => o.id === selectedOrderId);
      if (foundOnLine) return foundOnLine;
    }
    return ordersOnLine[0] || null;
  }, [ordersOnLine, selectedOrderId]);

  const activeSample = useMemo(() => {
    if (!activeOrder) return null;
    return sopData.samples.find((s) => s.orderId === activeOrder.id) || null;
  }, [sopData.samples, activeOrder]);

  const workingHours = activeSample?.workingHoursPerDay || 9;
  const manPower = activeOrder?.estManPower || 12;
  const dailyTarget = activeSample?.targetOutputPerDay || activeOrder?.estTargetPerDay || 100;
  const hourlyTarget = Math.max(1, Math.round(dailyTarget / Math.max(1, workingHours)));

  const todayIso = new Date().toISOString().slice(0, 10);
  const yesterdayIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }, []);

  // All hourly logs for activeOrder (or all orders on this line)
  const lineOrderIds = useMemo(() => new Set(ordersOnLine.map((o) => o.id)), [ordersOnLine]);

  const targetOrderLogs = useMemo(() => {
    if (activeOrder) {
      return sopData.hourlyLogs.filter((l) => l.orderId === activeOrder.id);
    }
    return sopData.hourlyLogs.filter((l) => lineOrderIds.has(l.orderId));
  }, [sopData.hourlyLogs, activeOrder, lineOrderIds]);

  const todayLogs = useMemo(() => {
    const exactToday = targetOrderLogs.filter((l) => l.date === todayIso);
    // If no logs explicitly dated today yet, still surface latest logs for active monitoring visibility
    return exactToday.length > 0 ? exactToday : targetOrderLogs;
  }, [targetOrderLogs, todayIso]);

  const yesterdayLogs = useMemo(
    () => targetOrderLogs.filter((l) => l.date === yesterdayIso),
    [targetOrderLogs, yesterdayIso]
  );

  // Slot aggregation matching SPV Line HourlySewingControlBoard & bottom strip
  const slotCards = useMemo(() => {
    return HOUR_SLOTS.map((slot) => {
      const slotEntries = todayLogs.filter((l) => l.hourSlot === slot);
      const actual = slotEntries.reduce((s, e) => s + (Number(e.actualQty) || 0), 0);
      const target =
        slotEntries.length > 0
          ? slotEntries.reduce((s, e) => s + (Number(e.targetQty) || hourlyTarget), 0)
          : hourlyTarget;
      return {
        slot,
        shortLabel: slot.slice(0, 5),
        actual,
        target,
        hasData: slotEntries.length > 0,
      };
    });
  }, [todayLogs, hourlyTarget]);

  const latestActiveSlot = useMemo(() => {
    const filled = slotCards.filter((s) => s.hasData);
    if (filled.length === 0) {
      return { slot: HOUR_SLOTS[0], actual: 0, target: hourlyTarget, balance: -hourlyTarget, hasData: false };
    }
    const last = filled[filled.length - 1];
    return {
      slot: last.slot,
      actual: last.actual,
      target: last.target,
      balance: last.actual - last.target,
      hasData: true,
    };
  }, [slotCards, hourlyTarget]);

  const dailySummary = useMemo(() => {
    const todayActual = todayLogs.reduce((s, l) => s + (Number(l.actualQty) || 0), 0);
    const cumulativeBalance = todayActual - dailyTarget;
    const achievementRate = dailyTarget > 0 ? ((todayActual / dailyTarget) * 100).toFixed(2) : '0.00';
    const openEscalations = todayLogs.filter(
      (l) => l.escalationTarget && l.escalationTarget !== 'NONE' && !l.escalationResolved
    ).length;

    const yestActual = yesterdayLogs.reduce((s, l) => s + (Number(l.actualQty) || 0), 0);
    return {
      todayActual,
      cumulativeBalance,
      achievementRate,
      openEscalations,
      yestActual,
    };
  }, [todayLogs, yesterdayLogs, dailyTarget]);

  // QC In-Line Top 3 Defects & Defect Rate
  const qcMetrics = useMemo(() => {
    const relevantPermaks = activeOrder
      ? sopData.qcPermaks.filter((q) => q.orderId === activeOrder.id)
      : sopData.qcPermaks.filter((q) => lineOrderIds.has(q.orderId));

    const todayPermaks = relevantPermaks.filter((q) => q.date === todayIso);
    const activeTodayPermaks = todayPermaks.length > 0 ? todayPermaks : relevantPermaks;
    const yestPermaks = relevantPermaks.filter((q) => q.date === yesterdayIso);

    const buildTop3 = (list: typeof relevantPermaks) => {
      const counts = new Map<string, number>();
      list.forEach((p) => {
        const label = `${p.processName.toUpperCase()} | ${p.defectType.toUpperCase()}`;
        counts.set(label, (counts.get(label) || 0) + (Number(p.reworkQty) || 1));
      });
      return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
    };

    const todayDefectTotal = activeTodayPermaks.reduce((s, p) => s + (Number(p.reworkQty) || 0), 0);
    const yestDefectTotal = yestPermaks.reduce((s, p) => s + (Number(p.reworkQty) || 0), 0);

    const todayDenominator = dailySummary.todayActual + todayDefectTotal;
    const todayDefectRate =
      todayDenominator > 0 ? ((todayDefectTotal / todayDenominator) * 100).toFixed(2) : '0.00';

    const yestDenominator = dailySummary.yestActual + yestDefectTotal;
    const yestDefectRate =
      yestDenominator > 0 ? ((yestDefectTotal / yestDenominator) * 100).toFixed(2) : '0.00';

    return {
      todayTop3: buildTop3(activeTodayPermaks),
      todayDefectTotal,
      todayDefectRate,
      yestTop3: buildTop3(yestPermaks),
      yestDefectTotal,
      yestDefectRate,
    };
  }, [
    sopData.qcPermaks,
    activeOrder,
    lineOrderIds,
    todayIso,
    yesterdayIso,
    dailySummary.todayActual,
    dailySummary.yestActual,
  ]);

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-white flex flex-col justify-between p-2.5 sm:p-3.5 gap-2.5 select-none">
      {/* TOP ANDON HEADER BAR */}
      <header className="bg-[#111A2E] border border-slate-700/80 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Line Badge + Manpower / WH */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-black text-lg tracking-wide shadow-sm">
            <Flag className="h-5 w-5" />
            <span>{getLineShortCode(selectedLine)}</span>
          </div>

          <div className="flex items-center gap-3 text-sm sm:text-base font-black tracking-wide text-slate-200 font-mono">
            <span>
              W/H:<span className="text-white ml-1">{workingHours}</span>
            </span>
            <span>
              MP:<span className="text-orange-400 ml-1">{manPower}</span>
            </span>
            <span>
              TGT:<span className="text-emerald-400 ml-1">{dailyTarget}</span>
            </span>
          </div>
        </div>

        {/* Center: Style / Order Info + Line Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          {ordersOnLine.length > 1 ? (
            <select
              value={activeOrder?.id || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="bg-slate-900 border border-slate-600 text-white font-black text-base sm:text-xl px-3 py-1 rounded-lg focus:outline-none"
            >
              {ordersOnLine.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} &bull; {o.productName}
                </option>
              ))}
            </select>
          ) : (
            <div className="text-base sm:text-2xl font-black tracking-wider text-white uppercase">
              {activeOrder ? `${activeOrder.code} • ${activeOrder.productName}` : `${selectedLine} — STANDBY`}
            </div>
          )}

          {/* Quick Line Switcher */}
          <div className="inline-flex rounded-lg bg-slate-900/90 border border-slate-700 p-0.5 text-xs font-bold">
            {LINE_OPTIONS.map((line) => (
              <button
                key={line}
                type="button"
                onClick={() => {
                  setSelectedLine(line);
                  setSelectedOrderId('');
                }}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  selectedLine === line
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {line}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Live Digital Clock + Controls */}
        <div className="flex items-center gap-2.5">
          <div className="text-right">
            <div className="font-mono text-xl sm:text-3xl font-black text-emerald-400 tracking-widest leading-none">
              {nowTime}
            </div>
            <div className="text-[10px] text-slate-400 font-semibold mt-0.5 flex items-center justify-end gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Auto-Sync {lastSyncedAt || '...'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchSopData(true)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer"
            title="Refresh Data Sekarang"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin text-orange-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer"
            title="Fullscreen TV (F11)"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200"
            title="Kembali ke Dashboard ERP"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ERP</span>
          </Link>
        </div>
      </header>

      {/* MAIN BODY: 4 GIANT WHITE KPI CARDS + RIGHT TELEMETRY SIDEBAR */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-2.5 min-h-0">
        {/* LEFT/CENTER: 2x2 GIANT WHITE KPI PANELS */}
        <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 grid-rows-2 gap-2.5">
          {/* 1. OUTPUT SLOT JAM TERBARU */}
          <div className="bg-white text-slate-900 rounded-xl p-4 sm:p-6 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-600 uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-orange-600" />
                OUTPUT JAM BERJALAN ({latestActiveSlot.slot})
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                Target: {latestActiveSlot.target} Pcs
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center py-2">
              <span className="text-7xl sm:text-8xl xl:text-[128px] font-black tracking-tight tabular-nums text-[#0F172A] leading-none">
                {latestActiveSlot.actual}
              </span>
            </div>
            <div className="text-xs text-slate-400 font-semibold text-right">
              {activeOrder ? `Order: ${activeOrder.code}` : 'Belum ada order di line ini'}
            </div>
          </div>

          {/* 2. BALANCE JAM INI (+/-) */}
          <div className="bg-white text-slate-900 rounded-xl p-4 sm:p-6 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-600 uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5">
                <Target className="h-4 w-4 text-orange-600" />
                BALANCE JAM INI
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-black ${
                  latestActiveSlot.balance >= 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {latestActiveSlot.balance >= 0 ? 'ON TARGET' : 'MINUS'}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center py-2">
              <span
                className={`text-7xl sm:text-8xl xl:text-[128px] font-black tracking-tight tabular-nums leading-none ${
                  latestActiveSlot.balance >= 0 ? 'text-emerald-600' : 'text-[#991B1B]'
                }`}
              >
                {latestActiveSlot.balance > 0 ? `+${latestActiveSlot.balance}` : latestActiveSlot.balance}
              </span>
            </div>
            <div className="text-xs text-slate-400 font-semibold text-right">
              Selisih aktual vs target per jam
            </div>
          </div>

          {/* 3. DAILY OUTPUT SUMMARY */}
          <div className="bg-white text-slate-900 rounded-xl p-4 sm:p-6 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-600 uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                DAILY OUTPUT SUMMARY (SELESAI HARI INI)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono">
                {dailySummary.achievementRate}%
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center py-2">
              <span className="text-7xl sm:text-8xl xl:text-[128px] font-black tracking-tight tabular-nums text-[#0F172A] leading-none">
                {dailySummary.todayActual}
              </span>
            </div>
            <div className="text-xs text-slate-500 font-semibold flex justify-between">
              <span>{activeOrder ? activeOrder.buyerName : '-'}</span>
              <span>Target Harian: {dailyTarget} Pcs</span>
            </div>
          </div>

          {/* 4. CUMULATIVE BALANCE */}
          <div className="bg-white text-slate-900 rounded-xl p-4 sm:p-6 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-600 uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5">
                <Shirt className="h-4 w-4 text-orange-600" />
                CUMULATIVE BALANCE (SISA TARGET HARI INI)
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-black ${
                  dailySummary.cumulativeBalance >= 0
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#991B1B] text-white'
                }`}
              >
                {dailySummary.cumulativeBalance >= 0 ? 'TERCAPAI' : 'MINUS'}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center py-2">
              <span
                className={`text-7xl sm:text-8xl xl:text-[128px] font-black tracking-tight tabular-nums leading-none ${
                  dailySummary.cumulativeBalance >= 0 ? 'text-emerald-600' : 'text-[#991B1B]'
                }`}
              >
                {dailySummary.cumulativeBalance > 0
                  ? `+${dailySummary.cumulativeBalance}`
                  : dailySummary.cumulativeBalance}
              </span>
            </div>
            <div className="text-xs text-slate-500 font-semibold flex justify-between">
              <span>Order Qty: {activeOrder?.estimatedQty || 0} Pcs</span>
              <span>
                {dailySummary.openEscalations > 0
                  ? `${dailySummary.openEscalations} Kendala Aktif (Karu/Helper)`
                  : 'Line Berjalan Normal'}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT TELEMETRY SIDEBAR (TARGET, ACHIEVEMENT, TOP 3 DEFECTS, YESTERDAY) */}
        <aside className="lg:col-span-3 bg-[#111A2E] border border-slate-700/80 rounded-xl p-3.5 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            {/* Target */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-orange-400" /> TARGET (JAM / HARI)
              </p>
              <p className="text-2xl font-black text-white font-mono mt-0.5">
                {hourlyTarget} <span className="text-slate-400">/ {dailyTarget}</span>
              </p>
            </div>

            {/* Achievement Rate */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> ACHIEVEMENT RATE
              </p>
              <p
                className={`text-2xl font-black font-mono mt-0.5 ${
                  Number(dailySummary.achievementRate) >= 85
                    ? 'text-emerald-400'
                    : Number(dailySummary.achievementRate) >= 60
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              >
                {dailySummary.achievementRate}%
              </p>
            </div>

            {/* Top 3 Defects Today */}
            <div className="pt-2 border-t border-slate-700/80 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" /> TOP 3 DEFECTS (TODAY)
              </p>
              {qcMetrics.todayTop3.length > 0 ? (
                <div className="space-y-1">
                  {qcMetrics.todayTop3.map(([label, qty], idx) => (
                    <div
                      key={label}
                      className="flex items-center justify-between bg-slate-900/90 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-bold text-slate-200 truncate pr-2">
                        {idx + 1}. {label}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono font-black text-[11px] shrink-0">
                        {qty}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 bg-slate-900/50 rounded-lg px-2.5 py-2">
                  Belum ada temuan permak QC In-Line.
                </p>
              )}
            </div>

            {/* Today Defect Rate */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                TODAY PERMAK / DEFECT RATE
              </p>
              <p className="text-2xl font-black text-white font-mono mt-0.5">
                {qcMetrics.todayDefectTotal} <span className="text-rose-400">/ {qcMetrics.todayDefectRate}%</span>
              </p>
            </div>
          </div>

          {/* Yesterday Comparison */}
          <div className="pt-3 border-t border-slate-700/80 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-slate-300" /> YESTERDAY OUTPUT
            </p>
            <p className="text-xl font-black text-white font-mono">
              {dailySummary.yestActual} Pcs
            </p>
            {qcMetrics.yestTop3.length > 0 && (
              <div className="space-y-1">
                {qcMetrics.yestTop3.map(([label, qty], idx) => (
                  <div
                    key={label}
                    className="flex items-center justify-between bg-slate-900/60 rounded px-2 py-1 text-[11px]"
                  >
                    <span className="text-slate-300 truncate pr-2">
                      {idx + 1}. {label}
                    </span>
                    <span className="px-1.5 rounded bg-rose-700 text-white font-mono font-bold">{qty}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs font-bold text-amber-400 font-mono">
              Yesterday Permak: {qcMetrics.yestDefectTotal} ({qcMetrics.yestDefectRate}%)
            </p>
          </div>
        </aside>
      </div>

      {/* BOTTOM HOURLY PERFORMANCE STRIP */}
      <footer className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {slotCards.map((slot) => {
          const hit = slot.actual >= slot.target;
          const tileBg = !slot.hasData
            ? 'bg-[#16213A] border-slate-700 text-slate-300'
            : hit
              ? 'bg-emerald-700 border-emerald-500 text-white'
              : 'bg-[#8B1A1A] border-rose-500 text-white';

          return (
            <div
              key={slot.slot}
              className={`rounded-xl border px-2 py-2.5 text-center flex flex-col items-center justify-center ${tileBg}`}
            >
              <span className="text-2xl sm:text-3xl font-black font-mono leading-none">
                {slot.actual}
              </span>
              <span className="text-[11px] font-bold opacity-85 mt-1 font-mono">{slot.shortLabel}</span>
            </div>
          );
        })}
      </footer>
    </div>
  );
}

export default function AndonTVPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B1220] text-white flex items-center justify-center text-sm font-bold">
          Memuat Layar Monitor Line (Andon TV)...
        </div>
      }
    >
      <AndonMonitorContent />
    </Suspense>
  );
}
