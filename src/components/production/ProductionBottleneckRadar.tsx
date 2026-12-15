'use client';

import React, { useMemo } from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Clock, 
  Sparkles, 
  Zap, 
  ArrowRight,
  TrendingUp,
  Boxes
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';

interface ProductionBottleneckRadarProps {
  orders: MockOrder[];
  onSelectStage?: (stage: WorkflowStage) => void;
}

export const SYSTEM_MONTHLY_PRODUCTION_CAPACITY = 2000; // Parameter Target Kapasitas: 2.000 Pcs / Bulan

export const ProductionBottleneckRadar: React.FC<ProductionBottleneckRadarProps> = ({
  orders,
  onSelectStage,
}) => {
  // Analisis Beban Antrean per Meja Kerja dengan Parameter Kapasitas 2.000 Pcs / Bulan
  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.productionStatus !== 'COMPLETED');

    const getStageOrders = (stage: WorkflowStage) => 
      activeOrders.filter((o) => o.productionStatus === stage);

    const cutting = getStageOrders('CUTTING');
    const application = getStageOrders('APPLICATION'); // Sablon & Bordir
    const sewing = getStageOrders('SEWING');
    const qc = getStageOrders('QC_PACKING');

    const getQty = (list: MockOrder[]) => list.reduce((acc, o) => acc + (o.totalQty || 0), 0);

    const cuttingQty = getQty(cutting);
    const applicationQty = getQty(application);
    const sewingQty = getQty(sewing);
    const qcQty = getQty(qc);

    // Kapasitas Concurrent WIP aman per stasiun (Berbasis 2.000 Pcs/Bulan / ~500 pcs per putaran estafet)
    const CUTTING_CAPACITY = 500;
    const APPLICATION_CAPACITY = 450;
    const SEWING_CAPACITY = 600;
    const QC_CAPACITY = 500;

    // Kriteria Bottleneck: Beban antrean melampaui 80% kapasitas atau terdapat SPK tertunda (delay)
    const isCuttingBottleneck = cuttingQty > (CUTTING_CAPACITY * 0.8) || cutting.some((o) => o.productionDelay?.hasDelay);
    const isAppBottleneck = applicationQty > (APPLICATION_CAPACITY * 0.8) || application.some((o) => o.productionDelay?.hasDelay);
    const isSewingBottleneck = sewingQty > (SEWING_CAPACITY * 0.8) || sewing.some((o) => o.productionDelay?.hasDelay);
    const isQcBottleneck = qcQty > (QC_CAPACITY * 0.8) || qc.some((o) => o.productionDelay?.hasDelay);

    const totalActiveQty = getQty(activeOrders);
    const monthlyUtilizationRate = Math.min(100, Math.round((totalActiveQty / SYSTEM_MONTHLY_PRODUCTION_CAPACITY) * 100));

    return {
      activeCount: activeOrders.length,
      totalActiveQty,
      monthlyCapacity: SYSTEM_MONTHLY_PRODUCTION_CAPACITY,
      monthlyUtilizationRate,
      stations: [
        {
          key: 'CUTTING' as WorkflowStage,
          name: '1. Meja Potong & Cutting',
          count: cutting.length,
          qty: cuttingQty,
          maxCapacity: CUTTING_CAPACITY,
          isBottleneck: isCuttingBottleneck,
          desc: 'Kain digelar & potong pola',
          capacityPercent: Math.min(100, Math.round((cuttingQty / CUTTING_CAPACITY) * 100)),
        },
        {
          key: 'APPLICATION' as WorkflowStage,
          name: '2. Sablon DTF & Bordir',
          count: application.length,
          qty: applicationQty,
          maxCapacity: APPLICATION_CAPACITY,
          isBottleneck: isAppBottleneck,
          desc: 'Cetak grafis & sulam logo',
          capacityPercent: Math.min(100, Math.round((applicationQty / APPLICATION_CAPACITY) * 100)),
        },
        {
          key: 'SEWING' as WorkflowStage,
          name: '3. Meja Jahit & Perakitan',
          count: sewing.length,
          qty: sewingQty,
          maxCapacity: SEWING_CAPACITY,
          isBottleneck: isSewingBottleneck,
          desc: 'Perakitan stik & obras pakaian',
          capacityPercent: Math.min(100, Math.round((sewingQty / SEWING_CAPACITY) * 100)),
        },
        {
          key: 'QC_PACKING' as WorkflowStage,
          name: '4. Finishing, QC & Steam',
          count: qc.length,
          qty: qcQty,
          maxCapacity: QC_CAPACITY,
          isBottleneck: isQcBottleneck,
          desc: 'Pembersihan benang, steam & packing',
          capacityPercent: Math.min(100, Math.round((qcQty / QC_CAPACITY) * 100)),
        },
      ],
    };
  }, [orders]);

  const hasAnyBottleneck = stats.stations.some((s) => s.isBottleneck);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5">
      {/* Header Block Minimalis Dark Espresso */}
      <div className="relative overflow-hidden rounded-xl bg-[#2A1810] text-white p-3.5 sm:p-4 border border-[#3E2418] shadow-2xs">
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border shadow-inner ${
              hasAnyBottleneck 
                ? 'bg-rose-500/25 border-rose-400/40 text-rose-300 animate-pulse' 
                : 'bg-white/10 border-white/15 text-orange-300'
            }`}>
              {hasAnyBottleneck ? <AlertTriangle className="h-4 w-4 text-rose-300" /> : <Zap className="h-4 w-4 text-orange-300" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                  Radar Antrean Workshop
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-orange-200 border border-white/15">
                  Target: 2.000 Pcs/Bulan
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Utilisasi: {stats.monthlyUtilizationRate}%
                </span>
                {hasAnyBottleneck ? (
                  <span className="rounded-full bg-rose-500/30 text-rose-200 text-[10px] font-bold px-2 py-0.5 border border-rose-400/40">
                    Perhatian: Macet Terdeteksi
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-500/25 text-emerald-200 text-[10px] font-semibold px-2 py-0.5 border border-emerald-400/30">
                    Semua Jalur Lancar
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Monitoring beban estafet kerja real-time terhadap kapasitas produksi 2.000 pcs/bulan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <span className="text-[11px] text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/15 font-semibold tabular-nums">
              Beban Berjalan: <b className="text-white font-bold">{stats.totalActiveQty} Pcs</b> <span className="text-slate-300 font-normal">/ {stats.monthlyCapacity} Pcs ({stats.activeCount} SPK Aktif)</span>
            </span>
          </div>
        </div>
      </div>

      {/* Grid 4 Meja Produksi Heatmap */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.stations.map((st) => (
          <div
            key={st.key}
            onClick={() => onSelectStage && onSelectStage(st.key)}
            className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
              st.isBottleneck
                ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400'
                : st.qty > 0
                ? 'border-slate-200 bg-white hover:border-orange-200 hover:bg-orange-50/20 shadow-2xs'
                : 'border-slate-100 bg-white opacity-60'
            }`}
          >
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-slate-900 truncate">{st.name}</span>
              {st.isBottleneck ? (
                <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping shrink-0" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              )}
            </div>

            <p className="text-[10px] text-slate-500 mb-2 truncate">{st.desc}</p>

            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-lg font-bold text-slate-900 font-sans tabular-nums">
                {st.qty} <span className="text-xs font-normal text-slate-500">Pcs</span>
              </span>
              <span className="text-[10px] font-semibold text-slate-600 tabular-nums">
                {st.count} SPK Antre
              </span>
            </div>

            {/* Capacity Bar */}
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  st.isBottleneck ? 'bg-rose-600' : st.capacityPercent > 70 ? 'bg-amber-500' : 'bg-emerald-600'
                }`}
                style={{ width: `${st.capacityPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 font-medium">
              <span>Beban: {st.capacityPercent}%</span>
              <span className={st.isBottleneck ? 'text-rose-700 font-bold' : 'text-slate-500'}>
                {st.isBottleneck ? 'Overload' : 'Optimal'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* AI Recommendation Banner jika ada penumpukan */}
      {hasAnyBottleneck && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-800 flex items-start gap-2.5">
          <Sparkles className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
          <div className="leading-snug">
            <span className="font-bold text-slate-900">Saran AI Supervisi Workshop:</span>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Terdapat penumpukan antrean pada divisi yang ditandai merah. Disarankan untuk menginstruksikan tim lembur atau mengalihkan sebagian tenaga bantuan finishing untuk mempercepat estafet sebelum tenggat waktu.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
