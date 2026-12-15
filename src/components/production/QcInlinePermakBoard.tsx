'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Trash2,
  Printer,
  UserCheck,
  RefreshCw,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';
import {
  ActivityOperationItem,
  GarmentSopOrder,
  GarmentSopStatePayload,
  QcPermakRecord,
  SampleEngineeringRecord,
  computePermakStrikeMap,
} from '@/lib/garmentSopTypes';

const DEFECT_TYPES = [
  'Jahitan Loncat / Putus',
  'Sambungan Tidak Rata',
  'Kerah / Plaket Miring',
  'Obras Tepi Terbuka',
  'Ukuran Tidak Sesuai',
  'Kancing / Bartack Lepas',
  'Noda / Benang Tidak Rapih',
];

interface QcStrikeAlertBannerProps {
  selectedOrder: GarmentSopOrder;
  orderQcPermaks: QcPermakRecord[];
  sopState: GarmentSopStatePayload;
  onPersistSopState: (next: GarmentSopStatePayload, notice?: string) => void;
  allowReplace?: boolean;
}

export const QcStrikeAlertBanner: React.FC<QcStrikeAlertBannerProps> = ({
  selectedOrder,
  orderQcPermaks,
  sopState,
  onPersistSopState,
  allowReplace = false,
}) => {
  const [replacementDrafts, setReplacementDrafts] = useState<Record<string, string>>({});

  const strikes = useMemo(() => computePermakStrikeMap(orderQcPermaks), [orderQcPermaks]);
  const criticalStrikes = strikes.filter((s) => s.mustReplaceOperator);

  if (criticalStrikes.length === 0) return null;

  const handleReplaceOperatorInLine = (
    key: string,
    oldOperator: string,
    processName: string
  ) => {
    const newOp = (replacementDrafts[key] || '').trim();
    if (!newOp) return;

    const nextActivities = sopState.activities.map((a) => {
      if (
        a.orderId === selectedOrder.id &&
        a.operationName.toLowerCase() === processName.toLowerCase() &&
        (!a.assignedOperator || a.assignedOperator.toLowerCase() === oldOperator.toLowerCase())
      ) {
        return { ...a, assignedOperator: newOp };
      }
      return a;
    });

    const nextHourly = sopState.hourlyLogs.map((h) =>
      h.orderId === selectedOrder.id &&
      h.operatorName.toLowerCase() === oldOperator.toLowerCase() &&
      h.processName.toLowerCase() === processName.toLowerCase()
        ? { ...h, operatorReplaced: true }
        : h
    );

    onPersistSopState(
      {
        ...sopState,
        activities: nextActivities,
        hourlyLogs: nextHourly,
      },
      `Operator proses "${processName}" diganti dari ${oldOperator} ke ${newOp} & disinkronkan ke Layout Line!`
    );
    setReplacementDrafts((prev) => ({ ...prev, [key]: '' }));
  };

  return (
    <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 space-y-3 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-black text-rose-900">
              ALERT OTOMATIS ATURAN 3x PERMAK — WAJIB GANTI OPERATOR!
            </h4>
            <p className="text-xs text-rose-800">
              Terdeteksi {criticalStrikes.length} operator mencapai &ge; 3x permak pada proses yang sama (sesudah pembinaan/pelatihan Karu).
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-black">
          {criticalStrikes.length} Wajib Ganti
        </span>
      </div>

      <div className="space-y-2">
        {criticalStrikes.map((st) => {
          const isMatchedInLayout = sopState.activities.some(
            (a) =>
              a.orderId === selectedOrder.id &&
              a.operationName.toLowerCase() === st.processName.toLowerCase() &&
              (a.assignedOperator || '').toLowerCase() === st.operatorName.toLowerCase()
          );
          return (
            <div
              key={st.key}
              className="rounded-xl bg-white border border-rose-200 p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-black text-rose-800 text-sm">{st.operatorName}</span>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold border border-rose-200">
                    {st.strikeCount}x Permak ({st.totalReworkQty} Pcs)
                  </span>
                  {st.karuTrainedCount > 0 ? (
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                      Pasca Pelatihan Karu ({st.karuTrainedCount}x) — Wajib Ganti!
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                      Belum ditandai pelatihan Karu
                    </span>
                  )}
                </div>
                <p className="text-slate-600 mt-1">
                  Proses: <strong className="text-slate-900">{st.processName}</strong> &bull; Line:{' '}
                  <strong>{st.lineName}</strong>
                  {!isMatchedInLayout && (
                    <span className="ml-2 text-emerald-700 font-bold">
                      (Sudah diganti di Layout Line ✓)
                    </span>
                  )}
                </p>
              </div>

              {allowReplace && (
                <div className="flex items-center gap-2 shrink-0 print:hidden">
                  <input
                    type="text"
                    value={replacementDrafts[st.key] || ''}
                    onChange={(e) =>
                      setReplacementDrafts((prev) => ({ ...prev, [st.key]: e.target.value }))
                    }
                    placeholder="Nama Operator Pengganti..."
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold w-44 focus:outline-none focus:border-orange-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleReplaceOperatorInLine(st.key, st.operatorName, st.processName)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Ganti Operator di Line
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface QcInlinePermakBoardProps {
  selectedOrder: GarmentSopOrder;
  currentSample: SampleEngineeringRecord;
  orderActivities: ActivityOperationItem[];
  orderQcPermaks: QcPermakRecord[];
  sopState: GarmentSopStatePayload;
  onPersistSopState: (next: GarmentSopStatePayload, notice?: string) => void;
}

export const QcInlinePermakBoard: React.FC<QcInlinePermakBoardProps> = ({
  selectedOrder,
  currentSample,
  orderActivities,
  orderQcPermaks,
  sopState,
  onPersistSopState,
}) => {
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [operatorName, setOperatorName] = useState(orderActivities[0]?.assignedOperator || '');
  const [processName, setProcessName] = useState(orderActivities[0]?.operationName || 'Sewing');
  const [defectType, setDefectType] = useState(DEFECT_TYPES[0]);
  const [reworkQty, setReworkQty] = useState(1);
  const [karuTrained, setKaruTrained] = useState(false);
  const [notes, setNotes] = useState('');

  const strikeSummary = useMemo(() => computePermakStrikeMap(orderQcPermaks), [orderQcPermaks]);

  // Live strike warning before submitting for current operator + process
  const currentPairStrike = useMemo(() => {
    const op = operatorName.trim().toLowerCase();
    const proc = processName.trim().toLowerCase();
    if (!op || !proc) return null;
    return strikeSummary.find(
      (s) => s.operatorName.toLowerCase() === op && s.processName.toLowerCase() === proc
    );
  }, [strikeSummary, operatorName, processName]);

  const totals = useMemo(() => {
    const totalPcs = orderQcPermaks.reduce((sum, q) => sum + (Number(q.reworkQty) || 0), 0);
    const passedCount = orderQcPermaks.filter((q) => q.reworkPassed).length;
    const mustReplaceCount = strikeSummary.filter((s) => s.mustReplaceOperator).length;
    return { totalPcs, passedCount, mustReplaceCount };
  }, [orderQcPermaks, strikeSummary]);

  const handleSelectStation = (actId: string) => {
    setSelectedActivityId(actId);
    const found = orderActivities.find((a) => a.id === actId);
    if (found) {
      setProcessName(found.operationName);
      if (found.assignedOperator) setOperatorName(found.assignedOperator);
    }
  };

  const handleAddPermak = (e: React.FormEvent) => {
    e.preventDefault();
    if (!operatorName.trim() || !processName.trim()) return;

    const record: QcPermakRecord = {
      id: `qc-${Date.now()}`,
      orderId: selectedOrder.id,
      date: new Date().toISOString().slice(0, 10),
      lineName: currentSample.selectedLineName || 'Line 1',
      processName: processName.trim(),
      operatorName: operatorName.trim(),
      defectType: defectType.trim() || 'Jahitan Kurang Rapih',
      reworkQty: Math.max(1, Number(reworkQty) || 1),
      karuTrained,
      reworkPassed: false,
      notes: notes.trim() || undefined,
    };

    const nextPermaks = [record, ...sopState.qcPermaks];
    const orderStrikesAfter = computePermakStrikeMap(
      nextPermaks.filter((q) => q.orderId === selectedOrder.id)
    );
    const hitThree = orderStrikesAfter.find(
      (s) =>
        s.operatorName.toLowerCase() === record.operatorName.toLowerCase() &&
        s.processName.toLowerCase() === record.processName.toLowerCase() &&
        s.mustReplaceOperator
    );

    onPersistSopState(
      { ...sopState, qcPermaks: nextPermaks },
      hitThree
        ? `PERINGATAN 3x PERMAK: ${record.operatorName} (${record.processName}) mencapai ${hitThree.strikeCount}x strike — WAJIB GANTI OPERATOR!`
        : `Temuan Form Permak (${record.operatorName} • ${record.reworkQty} pcs) dicatat & dikirim ke Karu.`
    );

    setReworkQty(1);
    setNotes('');
  };

  const handleToggleQcField = (qcId: string, field: 'karuTrained' | 'reworkPassed') => {
    const nextPermaks = sopState.qcPermaks.map((q) =>
      q.id === qcId ? { ...q, [field]: !q[field] } : q
    );
    onPersistSopState(
      { ...sopState, qcPermaks: nextPermaks },
      field === 'karuTrained'
        ? 'Status pelatihan Karu diperbarui.'
        : 'Status lolos permak QC diperbarui.'
    );
  };

  const handleDeletePermak = (qcId: string) => {
    onPersistSopState({
      ...sopState,
      qcPermaks: sopState.qcPermaks.filter((q) => q.id !== qcId),
    });
  };

  return (
    <div className="space-y-5">
      {/* 1. ALERT OTOMATIS ATURAN 3X PERMAK */}
      <QcStrikeAlertBanner
        selectedOrder={selectedOrder}
        orderQcPermaks={orderQcPermaks}
        sopState={sopState}
        onPersistSopState={onPersistSopState}
        allowReplace={true}
      />

      {/* 2. KPI RINGKASAN QC IN-LINE */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-slate-500 block">Total Temuan Permak</span>
          <p className="text-lg font-black text-amber-700 mt-0.5">
            {totals.totalPcs} Pcs ({orderQcPermaks.length} Kasus)
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-slate-500 block">Sudah Lolos Permak QC</span>
          <p className="text-lg font-black text-emerald-700 mt-0.5">
            {totals.passedCount} / {orderQcPermaks.length} Kasus
          </p>
        </div>
        <div
          className={`p-3.5 rounded-xl border shadow-2xs ${
            totals.mustReplaceCount > 0
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="block opacity-80">Status Aturan 3x Strike</span>
          <p className="text-lg font-black mt-0.5">
            {totals.mustReplaceCount > 0
              ? `${totals.mustReplaceCount} Operator Wajib Ganti`
              : 'Aman (0 Wajib Ganti)'}
          </p>
        </div>
      </div>

      {/* 3. FORM PERMAK DIGITAL */}
      <form
        onSubmit={handleAddPermak}
        className="rounded-2xl border border-orange-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-orange-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Form Permak QC In-Line ({currentSample.selectedLineName || 'Line 1'})
              </h4>
              <p className="text-xs text-slate-500">
                Catat jenis cacat, qty permak, &amp; operator. Terjadi 3x di proses sama setelah dilatih Karu = Alert Wajib Ganti Operator.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Form Permak
          </button>
        </div>

        {currentPairStrike && currentPairStrike.strikeCount >= 2 && (
          <div
            className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              currentPairStrike.strikeCount >= 3
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {currentPairStrike.strikeCount >= 3
                ? `Operator "${currentPairStrike.operatorName}" SUDAH mencapai ${currentPairStrike.strikeCount}x permak pada proses "${currentPairStrike.processName}" — Wajib Ganti Operator!`
                : `Peringatan Strike 2/3: Operator "${currentPairStrike.operatorName}" sudah 2x permak pada proses "${currentPairStrike.processName}". 1x lagi wajib ganti operator!`}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {orderActivities.length > 0 && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ambil dari Layout Line</label>
              <select
                value={selectedActivityId}
                onChange={(e) => handleSelectStation(e.target.value)}
                className="erp-input text-xs font-semibold"
              >
                <option value="">-- Pilih Meja &amp; Operator --</option>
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
            <label className="block font-semibold text-slate-700 mb-1">Jenis Permak / Cacat</label>
            <select
              value={DEFECT_TYPES.includes(defectType) ? defectType : 'CUSTOM'}
              onChange={(e) => setDefectType(e.target.value === 'CUSTOM' ? '' : e.target.value)}
              className="erp-input text-xs font-semibold"
            >
              {DEFECT_TYPES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option value="CUSTOM">Lainnya (Ketik Manual)...</option>
            </select>
          </div>

          {!DEFECT_TYPES.includes(defectType) && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Detail Jenis Cacat</label>
              <input
                type="text"
                required
                value={defectType}
                onChange={(e) => setDefectType(e.target.value)}
                placeholder="Ketik jenis cacat..."
                className="erp-input text-xs"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Jumlah Permak (Pcs)</label>
            <input
              type="number"
              min={1}
              required
              value={reworkQty}
              onChange={(e) => setReworkQty(Number(e.target.value) || 1)}
              className="erp-input text-xs font-black text-amber-700"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan QC (Opsional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan titik cacat..."
              className="erp-input text-xs"
            />
          </div>

          <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="font-semibold text-slate-800">Sudah Dilatih Karu Sebelumnya</span>
            <input
              type="checkbox"
              checked={karuTrained}
              onChange={(e) => setKaruTrained(e.target.checked)}
              className="h-4 w-4 accent-orange-600"
            />
          </label>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Simpan Form Permak
            </button>
          </div>
        </div>
      </form>

      {/* 4. REKAP STRIKE ATURAN 3X PERMAK PER OPERATOR & PROSES */}
      {strikeSummary.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">
              Monitor Strike Aturan 3x Permak (Per Operator &amp; Proses Sama)
            </h4>
            <span className="text-xs font-semibold text-slate-500">Batas Maksimal: 3x</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                  <th className="px-3.5 py-2.5">Operator</th>
                  <th className="px-3.5 py-2.5">Proses Jahit</th>
                  <th className="px-3.5 py-2.5">Line</th>
                  <th className="px-3.5 py-2.5 text-center">Jumlah Kejadian</th>
                  <th className="px-3.5 py-2.5 text-right">Total Permak</th>
                  <th className="px-3.5 py-2.5">Status Pelatihan Karu</th>
                  <th className="px-3.5 py-2.5">Keputusan SOP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {strikeSummary.map((st) => (
                  <tr
                    key={st.key}
                    className={st.mustReplaceOperator ? 'bg-rose-50/70' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-3.5 py-2.5 font-bold text-slate-900">{st.operatorName}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">{st.processName}</td>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-600">{st.lineName}</td>
                    <td className="px-3.5 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded font-black ${
                          st.mustReplaceOperator
                            ? 'bg-rose-600 text-white'
                            : st.strikeCount === 2
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {st.strikeCount} / 3
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold">{st.totalReworkQty} pcs</td>
                    <td className="px-3.5 py-2.5">
                      {st.karuTrainedCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-orange-700 font-bold">
                          <UserCheck className="h-3.5 w-3.5" /> Dilatih Karu ({st.karuTrainedCount}x)
                        </span>
                      ) : (
                        <span className="text-slate-500">Menunggu Karu</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {st.mustReplaceOperator ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-rose-600 text-white font-black">
                          <ShieldAlert className="h-3 w-3" /> WAJIB GANTI OPERATOR
                        </span>
                      ) : st.strikeCount === 2 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-200 font-bold">
                          <AlertTriangle className="h-3 w-3" /> Peringatan 2/3
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          <ShieldCheck className="h-3 w-3" /> Pembinaan Karu
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. RIWAYAT DETAIL FORM PERMAK */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900">Log Rinci Form Permak QC In-Line</h4>
          <span className="text-xs font-semibold text-slate-500">{orderQcPermaks.length} Catatan</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <th className="px-3.5 py-2.5">Tanggal</th>
                <th className="px-3.5 py-2.5">Operator &amp; Proses</th>
                <th className="px-3.5 py-2.5">Jenis Permak / Cacat</th>
                <th className="px-3.5 py-2.5 text-right">Qty</th>
                <th className="px-3.5 py-2.5">Dilatih Karu</th>
                <th className="px-3.5 py-2.5">Hasil Permak</th>
                <th className="px-3.5 py-2.5 text-right print:hidden">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orderQcPermaks.map((qc) => (
                <tr key={qc.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2 font-mono text-slate-600">{qc.date}</td>
                  <td className="px-3.5 py-2">
                    <p className="font-bold text-slate-900">{qc.operatorName}</p>
                    <p className="text-[11px] text-slate-500">{qc.processName}</p>
                  </td>
                  <td className="px-3.5 py-2">
                    <span className="font-semibold text-slate-800">{qc.defectType}</span>
                    {qc.notes && <p className="text-[11px] text-slate-500">{qc.notes}</p>}
                  </td>
                  <td className="px-3.5 py-2 text-right font-bold text-amber-700">{qc.reworkQty} pcs</td>
                  <td className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => handleToggleQcField(qc.id, 'karuTrained')}
                      className={`px-2.5 py-0.5 rounded-lg font-bold border cursor-pointer ${
                        qc.karuTrained
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-orange-50'
                      }`}
                    >
                      {qc.karuTrained ? 'Sudah Dilatih ✓' : 'Belum Dilatih'}
                    </button>
                  </td>
                  <td className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => handleToggleQcField(qc.id, 'reworkPassed')}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold border cursor-pointer ${
                        qc.reworkPassed
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-emerald-50'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {qc.reworkPassed ? 'Lolos QC ✓' : 'Proses Permak'}
                    </button>
                  </td>
                  <td className="px-3.5 py-2 text-right print:hidden">
                    <button
                      type="button"
                      onClick={() => handleDeletePermak(qc.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {orderQcPermaks.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Belum ada temuan permak pada order ini.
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
