'use client';

import React, { useMemo, useState } from 'react';
import {
  Clock,
  Target,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Printer,
  Send,
  TrendingUp,
  Wrench,
  UserCheck,
  Monitor,
} from 'lucide-react';
import {
  ActivityOperationItem,
  GarmentSopOrder,
  GarmentSopStatePayload,
  HourlyLineLogRecord,
  LineBalancingSummary,
  SampleEngineeringRecord,
} from '@/lib/garmentSopTypes';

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

interface HourlySewingControlBoardProps {
  selectedOrder: GarmentSopOrder;
  currentSample: SampleEngineeringRecord;
  orderActivities: ActivityOperationItem[];
  balancing: LineBalancingSummary;
  orderHourlyLogs: HourlyLineLogRecord[];
  sopState: GarmentSopStatePayload;
  onPersistSopState: (next: GarmentSopStatePayload, notice?: string) => void;
}

export const HourlySewingControlBoard: React.FC<HourlySewingControlBoardProps> = ({
  selectedOrder,
  currentSample,
  orderActivities,
  balancing,
  orderHourlyLogs,
  sopState,
  onPersistSopState,
}) => {
  const defaultHourlyTarget = Math.max(
    1,
    Math.round(balancing.targetPerHour) || Math.round((selectedOrder.estTargetPerDay || 80) / 8)
  );

  const [hourSlot, setHourSlot] = useState(HOUR_SLOTS[0]);
  const [selectedActivityId, setSelectedActivityId] = useState<string>('');
  const [processName, setProcessName] = useState<string>(orderActivities[0]?.operationName || 'Sewing');
  const [operatorName, setOperatorName] = useState<string>(orderActivities[0]?.assignedOperator || '');
  const [targetQty, setTargetQty] = useState<number>(defaultHourlyTarget);
  const [actualQty, setActualQty] = useState<number>(defaultHourlyTarget);
  const [issueNote, setIssueNote] = useState<string>('');
  const [coachingAction, setCoachingAction] = useState<string>('');
  const [escalationTarget, setEscalationTarget] = useState<'NONE' | 'KARU' | 'HELPER' | 'MEKANIK'>('NONE');

  const handleSelectActivityPreset = (actId: string) => {
    setSelectedActivityId(actId);
    const found = orderActivities.find((a) => a.id === actId);
    if (found) {
      setProcessName(found.operationName);
      if (found.assignedOperator) setOperatorName(found.assignedOperator);
    }
  };

  const handleAddHourlyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!operatorName.trim() || !processName.trim()) return;

    const record: HourlyLineLogRecord = {
      id: `hl-${Date.now()}`,
      orderId: selectedOrder.id,
      date: new Date().toISOString().slice(0, 10),
      hourSlot,
      lineName: currentSample.selectedLineName || 'Line 1',
      processName: processName.trim(),
      operatorName: operatorName.trim(),
      targetQty: Math.max(1, Number(targetQty) || 1),
      actualQty: Math.max(0, Number(actualQty) || 0),
      issueNote: issueNote.trim(),
      coachingAction: coachingAction.trim(),
      escalationTarget: issueNote.trim() || escalationTarget !== 'NONE' ? escalationTarget : 'NONE',
      escalationResolved: false,
    };

    onPersistSopState(
      { ...sopState, hourlyLogs: [record, ...sopState.hourlyLogs] },
      escalationTarget !== 'NONE'
        ? `Output ${record.hourSlot} dicatat & kendala dieskalasi ke ${escalationTarget}!`
        : `Output per jam ${record.hourSlot} (${record.actualQty}/${record.targetQty} pcs) tersimpan.`
    );

    setIssueNote('');
    setCoachingAction('');
    setEscalationTarget('NONE');
  };

  const handleDeleteLog = (logId: string) => {
    onPersistSopState({
      ...sopState,
      hourlyLogs: sopState.hourlyLogs.filter((h) => h.id !== logId),
    });
  };

  const handleToggleResolve = (logId: string) => {
    const nextLogs = sopState.hourlyLogs.map((h) =>
      h.id === logId ? { ...h, escalationResolved: !h.escalationResolved } : h
    );
    onPersistSopState(
      { ...sopState, hourlyLogs: nextLogs },
      'Status penyelesaian eskalasi diperbarui.'
    );
  };

  // Evaluasi per Jam & Keseluruhan
  const evaluation = useMemo(() => {
    let totalTarget = 0;
    let totalActual = 0;
    let openEscalations = 0;
    const bySlot = new Map<string, { target: number; actual: number; count: number; issues: number }>();

    orderHourlyLogs.forEach((l) => {
      totalTarget += l.targetQty;
      totalActual += l.actualQty;
      if (l.escalationTarget && l.escalationTarget !== 'NONE' && !l.escalationResolved) {
        openEscalations += 1;
      }
      const prev = bySlot.get(l.hourSlot) || { target: 0, actual: 0, count: 0, issues: 0 };
      bySlot.set(l.hourSlot, {
        target: prev.target + l.targetQty,
        actual: prev.actual + l.actualQty,
        count: prev.count + 1,
        issues: prev.issues + (l.issueNote?.trim() ? 1 : 0),
      });
    });

    const pct = totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0;
    const slotBreakdown = HOUR_SLOTS.map((slot) => {
      const stats = bySlot.get(slot);
      if (!stats) return null;
      const slotPct = stats.target > 0 ? Math.round((stats.actual / stats.target) * 100) : 0;
      return { slot, ...stats, pct: slotPct };
    }).filter(Boolean) as Array<{ slot: string; target: number; actual: number; count: number; issues: number; pct: number }>;

    return { totalTarget, totalActual, pct, openEscalations, slotBreakdown };
  }, [orderHourlyLogs]);

  return (
    <div className="space-y-5">
      {/* 1. PAPAN EVALUASI TARGET PRODUKSI TIAP JAM */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Evaluasi Target Produksi Tiap Jam ({currentSample.selectedLineName || 'Line 1'})
              </h4>
              <p className="text-xs text-slate-500">
                Akumulasi capaian output setiap proses/operator vs target jam ({defaultHourlyTarget} pcs/jam).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <a
              href={`/andon?line=${encodeURIComponent(currentSample.selectedLineName || 'Line 1')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Monitor className="h-3.5 w-3.5" />
              Buka Layar TV Andon
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Form Target Per Jam
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Total Target Jam Tercatat</span>
            <p className="text-lg font-black text-slate-900 mt-0.5">{evaluation.totalTarget} Pcs</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Total Aktual Output</span>
            <p className="text-lg font-black text-orange-700 mt-0.5">{evaluation.totalActual} Pcs</p>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              evaluation.pct >= 100
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : evaluation.pct >= 80
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span className="block opacity-80">Capaian Target Line</span>
            <p className="text-lg font-black mt-0.5">{evaluation.pct}%</p>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              evaluation.openEscalations > 0
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="block opacity-80">Eskalasi Kendala Aktif</span>
            <p className="text-lg font-black mt-0.5">{evaluation.openEscalations} Tiket</p>
          </div>
        </div>

        {/* Visual Breakdown Per Slot Jam */}
        {evaluation.slotBreakdown.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {evaluation.slotBreakdown.map((sb) => (
              <div key={sb.slot} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-bold text-slate-800">{sb.slot}</span>
                  <span
                    className={`font-black ${
                      sb.pct >= 100 ? 'text-emerald-700' : sb.pct >= 80 ? 'text-amber-700' : 'text-rose-700'
                    }`}
                  >
                    {sb.pct}%
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900">
                  {sb.actual} / {sb.target} Pcs
                </p>
                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      sb.pct >= 100 ? 'bg-emerald-500' : sb.pct >= 80 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.min(100, sb.pct)}%` }}
                  />
                </div>
                {sb.issues > 0 && (
                  <span className="inline-block text-[10px] font-bold text-rose-600">
                    {sb.issues} kendala tercatat
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. FORM TARGET PER JAM + ESKALASI KENDALA KE KARU & HELPER */}
      <form
        onSubmit={handleAddHourlyLog}
        className="rounded-2xl border border-orange-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Form Target Per Jam (Per Proses / Operator) &amp; Eskalasi Kendala
              </h4>
              <p className="text-xs text-slate-500">
                Pilih proses dari Denah Layout Line atau ketik manual, lalu eskalasi ke Karu/Helper jika ada kendala bahan/alat.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Slot Jam Kerja</label>
            <select value={hourSlot} onChange={(e) => setHourSlot(e.target.value)} className="erp-input text-xs font-mono font-bold">
              {HOUR_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {orderActivities.length > 0 && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ambil dari Stasiun Layout Line</label>
              <select
                value={selectedActivityId}
                onChange={(e) => handleSelectActivityPreset(e.target.value)}
                className="erp-input text-xs font-semibold"
              >
                <option value="">-- Pilih Proses / Operator --</option>
                {orderActivities.map((act, idx) => (
                  <option key={act.id} value={act.id}>
                    POS {String(idx + 1).padStart(2, '0')}: {act.operationName} ({act.assignedOperator || 'Belum diset'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Proses Jahit</label>
            <input
              type="text"
              required
              value={processName}
              onChange={(e) => setProcessName(e.target.value)}
              className="erp-input text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Operator</label>
            <input
              type="text"
              required
              placeholder="Nama operator jahit..."
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="erp-input text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target / Jam (Pcs)</label>
            <input
              type="number"
              min={1}
              value={targetQty}
              onChange={(e) => setTargetQty(Number(e.target.value) || 1)}
              className="erp-input text-xs font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Aktual Output (Pcs)</label>
            <input
              type="number"
              min={0}
              value={actualQty}
              onChange={(e) => setActualQty(Number(e.target.value) || 0)}
              className="erp-input text-xs font-black text-orange-700"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Eskalasi Kendala Ke</label>
            <select
              value={escalationTarget}
              onChange={(e) => setEscalationTarget(e.target.value as 'NONE' | 'KARU' | 'HELPER' | 'MEKANIK')}
              className={`erp-input text-xs font-bold ${
                escalationTarget !== 'NONE' ? 'border-rose-400 bg-rose-50 text-rose-800' : ''
              }`}
            >
              <option value="NONE">Tidak Ada Kendala (Normal)</option>
              <option value="KARU">Eskalasi ke KARU (Panel / Bahan / Coaching)</option>
              <option value="HELPER">Eskalasi ke HELPER (Alat / Jarum / Benang)</option>
              <option value="MEKANIK">Eskalasi ke MEKANIK (Mesin Error)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Kendala Bahan / Alat</label>
            <input
              type="text"
              value={issueNote}
              onChange={(e) => setIssueNote(e.target.value)}
              placeholder="Contoh: Panel lengan kurang / benang putus..."
              className="erp-input text-xs"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Tindakan SPV Line / Coaching Singkat</label>
            <input
              type="text"
              value={coachingAction}
              onChange={(e) => setCoachingAction(e.target.value)}
              placeholder="Contoh: Panggil helper isi benang / bantu seimbangin alur..."
              className="erp-input text-xs"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {escalationTarget !== 'NONE' ? <Send className="h-3.5 w-3.5" /> : <Plus className="h-4 w-4" />}
              {escalationTarget !== 'NONE' ? `Simpan & Kirim ke ${escalationTarget}` : 'Catat Output Per Jam'}
            </button>
          </div>
        </div>
      </form>

      {/* 3. TABEL RIWAYAT TARGET PER JAM & STATUS ESKALASI */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900">Log Target Per Jam &amp; Eskalasi Kendala Line</h4>
          <span className="text-xs font-semibold text-slate-500">{orderHourlyLogs.length} Catatan</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Jam</th>
                <th className="px-3.5 py-2.5">Proses &amp; Operator</th>
                <th className="px-3.5 py-2.5 text-right">Target</th>
                <th className="px-3.5 py-2.5 text-right">Aktual</th>
                <th className="px-3.5 py-2.5">Evaluasi</th>
                <th className="px-3.5 py-2.5">Kendala &amp; Eskalasi</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orderHourlyLogs.map((log) => {
                const ratio = log.targetQty > 0 ? Math.round((log.actualQty / log.targetQty) * 100) : 0;
                const hasEsc = log.escalationTarget && log.escalationTarget !== 'NONE';
                return (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2 font-mono font-bold text-orange-700 whitespace-nowrap">
                      {log.hourSlot}
                    </td>
                    <td className="px-3.5 py-2">
                      <p className="font-bold text-slate-900">{log.operatorName}</p>
                      <p className="text-[11px] text-slate-500">{log.processName}</p>
                    </td>
                    <td className="px-3.5 py-2 text-right text-slate-600">{log.targetQty}</td>
                    <td className="px-3.5 py-2 text-right font-black text-slate-900">{log.actualQty}</td>
                    <td className="px-3.5 py-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold border ${
                          ratio >= 100
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : ratio >= 80
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {ratio >= 100 ? 'Tercapai' : ratio >= 80 ? 'Waspada' : 'Kurang'} ({ratio}%)
                      </span>
                    </td>
                    <td className="px-3.5 py-2">
                      {hasEsc ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold border ${
                              log.escalationResolved
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {log.escalationResolved ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> {log.escalationTarget} Selesai
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-3 w-3" /> Eskalasi: {log.escalationTarget}
                              </>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleResolve(log.id)}
                            className="text-[10px] font-bold underline text-slate-600 hover:text-orange-700 cursor-pointer print:hidden"
                          >
                            {log.escalationResolved ? 'Buka Lagi' : 'Tandai Selesai'}
                          </button>
                          {log.issueNote && <p className="w-full text-[11px] text-slate-600">{log.issueNote}</p>}
                        </div>
                      ) : log.issueNote ? (
                        <span className="text-slate-700">{log.issueNote}</span>
                      ) : (
                        <span className="text-slate-400">Lancar</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {orderHourlyLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Belum ada pencatatan Form Target Per Jam untuk order ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface LineEscalationInboxProps {
  roleTarget: 'KARU' | 'HELPER';
  orderHourlyLogs: HourlyLineLogRecord[];
  sopState: GarmentSopStatePayload;
  onPersistSopState: (next: GarmentSopStatePayload, notice?: string) => void;
}

export const LineEscalationInbox: React.FC<LineEscalationInboxProps> = ({
  roleTarget,
  orderHourlyLogs,
  sopState,
  onPersistSopState,
}) => {
  const tickets = useMemo(
    () =>
      orderHourlyLogs.filter(
        (h) => h.escalationTarget === roleTarget || (roleTarget === 'KARU' && h.issueNote?.trim() && !h.escalationTarget)
      ),
    [orderHourlyLogs, roleTarget]
  );

  const openCount = tickets.filter((t) => !t.escalationResolved).length;

  const handleResolveTicket = (logId: string) => {
    const nextLogs = sopState.hourlyLogs.map((h) =>
      h.id === logId
        ? {
            ...h,
            escalationResolved: !h.escalationResolved,
            escalationResolvedNote: !h.escalationResolved ? `Ditangani oleh ${roleTarget}` : '',
          }
        : h
    );
    onPersistSopState(
      { ...sopState, hourlyLogs: nextLogs },
      `Tiket eskalasi SPV Line ditandai selesai oleh ${roleTarget}.`
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {roleTarget === 'KARU' ? (
            <UserCheck className="h-4 w-4 text-orange-600" />
          ) : (
            <Wrench className="h-4 w-4 text-orange-600" />
          )}
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900">
              Tiket Eskalasi Kendala dari SPV Line ({roleTarget})
            </h4>
            <p className="text-[11px] text-slate-500">
              {roleTarget === 'KARU'
                ? 'Kendala kekurangan panel, bahan, atau pembinaan operator di line.'
                : 'Kendala alat bantu, jarum, benang, dan corong di mesin jahit.'}
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
            openCount > 0
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {openCount > 0 ? `${openCount} Perlu Ditangani` : 'Semua Beres ✓'}
        </span>
      </div>

      {tickets.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">
          Belum ada eskalasi kendala dari SPV Line untuk {roleTarget}.
        </p>
      ) : (
        <div className="space-y-2">
          {tickets.map((t) => (
            <div
              key={t.id}
              className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                t.escalationResolved ? 'bg-slate-50 border-slate-200' : 'bg-rose-50/50 border-rose-200'
              }`}
            >
              <div>
                <p className="font-bold text-slate-900">
                  {t.hourSlot} &bull; {t.operatorName} ({t.processName})
                </p>
                <p className="text-slate-600 mt-0.5">{t.issueNote || 'Perlu pengecekan di line'}</p>
              </div>
              <button
                type="button"
                onClick={() => handleResolveTicket(t.id)}
                className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                  t.escalationResolved
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-orange-600 hover:bg-orange-700 text-white border-orange-600'
                }`}
              >
                {t.escalationResolved ? `Selesai (${roleTarget}) ✓` : `Tandai Selesai`}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
