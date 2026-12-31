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
    <section className="space-y-4 pt-2">
      {/* Header Clean (Selaras dengan Grafik Kinerja Tahunan, tanpa card/box gelap) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
            <span>Radar Antrean Workshop</span>
            {hasAnyBottleneck ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold px-2.5 py-0.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" aria-hidden="true" />
                <span>Macet Terdeteksi</span>
              </span>
            ) : (
              <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2.5 py-0.5">
                Semua Jalur Lancar
              </span>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitoring beban estafet kerja real-time terhadap kapasitas produksi 2.000 pcs/bulan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold tabular-nums shadow-2xs">
            Utilisasi: <strong className="text-slate-900">{stats.monthlyUtilizationRate}%</strong>
          </span>
          <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-slate-600 font-medium tabular-nums shadow-2xs">
            Beban Berjalan: <strong className="text-slate-900 font-bold">{stats.totalActiveQty.toLocaleString('id-ID')} Pcs</strong>{' '}
            <span className="text-slate-500">/ {stats.monthlyCapacity.toLocaleString('id-ID')} Pcs ({stats.activeCount} SPK)</span>
          </span>
        </div>
      </div>

      {/* Grid 4 Meja Produksi Heatmap */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {stats.stations.map((st) => (
          <div
            key={st.key}
            onClick={() => onSelectStage && onSelectStage(st.key)}
            className={`rounded-2xl border p-4 transition-all cursor-pointer ${
              st.isBottleneck
                ? 'border-rose-300 border-t-[3px] border-t-rose-500 bg-rose-50/40 hover:border-rose-400 shadow-2xs'
                : st.qty > 0
                ? 'border-slate-200 bg-white hover:border-orange-200 hover:shadow-xs shadow-2xs'
                : 'border-slate-200/70 bg-white opacity-70'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <span className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                {st.isBottleneck && <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />}
                <span className="truncate">{st.name}</span>
              </span>
              {st.isBottleneck ? (
                <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping shrink-0" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              )}
            </div>

            <p className="text-[11px] text-slate-500 mb-2.5 truncate">{st.desc}</p>

            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-lg font-bold text-slate-900 font-sans tabular-nums">
                {st.qty.toLocaleString('id-ID')} <span className="text-xs font-normal text-slate-500">Pcs</span>
              </span>
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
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

            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 font-medium">
              <span className="tabular-nums">Beban: {st.capacityPercent}%</span>
              <span className={st.isBottleneck ? 'text-rose-700 font-bold' : 'text-slate-600'}>
                {st.isBottleneck ? 'Overload' : 'Optimal'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
