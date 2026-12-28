'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  Dashboard2Snapshot,
  formatNumberID,
  formatSignedNumberID,
} from '@/lib/dashboard2Data';

interface Dashboard2ProductionChartsProps {
  snapshot: Dashboard2Snapshot;
}

const targetVsAktualConfig = {
  targetPcs: {
    label: 'Target (pcs)',
    color: '#cbd5e1',
  },
  aktualPcs: {
    label: 'Aktual (pcs)',
    color: '#663300',
  },
} satisfies ChartConfig;

const produktivitasConfig = {
  outputAktualPcs: {
    label: 'Output Aktual (pcs)',
    color: '#C7603E',
  },
} satisfies ChartConfig;

const efisiensiConfig = {
  targetKapasitasPcs: {
    label: 'Target Kapasitas (pcs)',
    color: '#d6c7bc',
  },
  outputAktualPcs: {
    label: 'Output Aktual (pcs)',
    color: '#663300',
  },
} satisfies ChartConfig;

const defectRejectConfig = {
  defectPcs: {
    label: 'Defect / Rework (pcs)',
    color: '#d97706',
  },
  rejectPcs: {
    label: 'Reject / Afkir (pcs)',
    color: '#e11d48',
  },
} satisfies ChartConfig;

export const Dashboard2ProductionCharts: React.FC<Dashboard2ProductionChartsProps> = ({
  snapshot,
}) => {
  const selisihPositif = snapshot.selisihProduksiPcs >= 0;

  return (
    <section aria-labelledby="sec-produksi" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 id="sec-produksi" className="text-lg font-bold text-slate-900 tracking-tight">
            Produksi, Produktivitas &amp; Kualitas Workshop
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Capaian target produksi, output per line, efisiensi kapasitas, serta catatan defect &amp; reject dalam angka pcs riil
          </p>
        </div>
      </div>

      {/* BARIS 1: METRIK 7 (TARGET VS AKTUAL) & METRIK 8 (PRODUKTIVITAS PER LINE) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* METRIK 7: TARGET PRODUKSI VS AKTUAL */}
        <article className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Target Produksi vs Aktual
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Perbandingan target rencana dan realisasi selesai di lantai produksi
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-left sm:text-right">
                <div className="text-xs text-slate-600">Target / Aktual</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
                  {formatNumberID(snapshot.totalTargetProduksiPcs)} /{' '}
                  <span className="text-[#663300]">
                    {formatNumberID(snapshot.totalAktualProduksiPcs)} pcs
                  </span>
                </div>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap border ${
                  selisihPositif
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                Selisih {formatSignedNumberID(snapshot.selisihProduksiPcs, 'pcs')}
              </span>
            </div>
          </div>

          <div className="pt-4">
            <ChartContainer config={targetVsAktualConfig} className="h-[280px] w-full">
              <BarChart
                data={snapshot.productionTargetSeries}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 12, fill: '#475569' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={60}
                  tickFormatter={(v) => formatNumberID(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, name, item) => {
                        const row = item.payload as { selisihPcs?: number };
                        const label = name === 'targetPcs' ? 'Target' : 'Aktual';
                        return (
                          <div className="flex flex-1 flex-col gap-0.5">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">{label}</span>
                              <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                {formatNumberID(Number(value))} pcs
                              </span>
                            </div>
                            {name === 'aktualPcs' && typeof row?.selisihPcs === 'number' && (
                              <div className="flex items-center justify-between gap-4 pt-1 mt-1 border-t border-slate-100">
                                <span className="text-slate-500">Selisih</span>
                                <span
                                  className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                                    row.selisihPcs >= 0 ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {formatSignedNumberID(row.selisihPcs, 'pcs')}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="targetPcs"
                  fill="var(--color-targetPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="aktualPcs"
                  fill="var(--color-aktualPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </article>

        {/* METRIK 8: PRODUKTIVITAS SETIAP LINE */}
        <article className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Produktivitas Setiap Line
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Output aktual per stasiun kerja (pcs total &amp; rata-rata pcs/hari)
            </p>
          </div>

          <div className="pt-4">
            <ChartContainer config={produktivitasConfig} className="h-[245px] w-full">
              <BarChart
                data={snapshot.lineMetrics}
                margin={{ top: 10, right: 10, left: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v) => formatNumberID(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, _name, item) => {
                        const row = item.payload as {
                          outputPerHariPcs?: number;
                          activeOperators?: number;
                          supervisor?: string;
                        };
                        return (
                          <div className="flex flex-1 flex-col gap-1">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">Output Aktual</span>
                              <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                {formatNumberID(Number(value))} pcs
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">Rata-rata Harian</span>
                              <span className="font-mono font-semibold tabular-nums text-[#C7603E] whitespace-nowrap">
                                {formatNumberID(row?.outputPerHariPcs || 0)} pcs/hari
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                              <span>PIC: {row?.supervisor}</span>
                              <span className="tabular-nums">{row?.activeOperators} operator</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                  }
                />
                <Bar
                  dataKey="outputAktualPcs"
                  fill="var(--color-outputAktualPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={34}
                />
              </BarChart>
            </ChartContainer>
          </div>

          <div className="grid grid-cols-5 gap-1.5 pt-3 border-t border-slate-100 text-center">
            {snapshot.lineMetrics.map((line) => (
              <div key={line.lineId} className="px-1">
                <div className="text-[11px] text-slate-600 truncate">{line.shortName}</div>
                <div className="text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                  {formatNumberID(line.outputPerHariPcs)}/hr
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* BARIS 2: METRIK 9 (EFISIENSI PER LINE TANPA %) & METRIK 10 (DEFECT & REJECT) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* METRIK 9: EFISIENSI SETIAP LINE (TANPA PERSEN) */}
        <article className="xl:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Efisiensi Setiap Line (Kapasitas vs Aktual)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Bandingkan target kapasitas standar dengan realisasi output pcs &amp; selisih jam kerja per line
            </p>
          </div>

          <div className="pt-4">
            <ChartContainer config={efisiensiConfig} className="h-[260px] w-full">
              <BarChart
                data={snapshot.lineMetrics}
                margin={{ top: 10, right: 10, left: 4, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={58}
                  tickFormatter={(v) => formatNumberID(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, name, item) => {
                        const row = item.payload as {
                          selisihKapasitasPcs?: number;
                          jamStandar?: number;
                          jamAktual?: number;
                          skorEfisiensiPoin?: number;
                        };
                        const label =
                          name === 'targetKapasitasPcs' ? 'Target Kapasitas' : 'Output Aktual';
                        return (
                          <div className="flex flex-1 flex-col gap-0.5">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">{label}</span>
                              <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                {formatNumberID(Number(value))} pcs
                              </span>
                            </div>
                            {name === 'outputAktualPcs' && (
                              <div className="space-y-0.5 pt-1 mt-1 border-t border-slate-100">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-slate-500">Selisih Output</span>
                                  <span
                                    className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                                      (row?.selisihKapasitasPcs ?? 0) >= 0
                                        ? 'text-emerald-700'
                                        : 'text-rose-700'
                                    }`}
                                  >
                                    {formatSignedNumberID(row?.selisihKapasitasPcs || 0, 'pcs')}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-slate-500">Jam Standar / Aktual</span>
                                  <span className="font-mono font-semibold tabular-nums text-slate-800 whitespace-nowrap">
                                    {formatNumberID(row?.jamStandar || 0)} / {formatNumberID(row?.jamAktual || 0)} jam
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-slate-500">Indeks Efisiensi</span>
                                  <span className="font-mono font-semibold tabular-nums text-[#663300] whitespace-nowrap">
                                    {row?.skorEfisiensiPoin || 0} poin
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="targetKapasitasPcs"
                  fill="var(--color-targetKapasitasPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="outputAktualPcs"
                  fill="var(--color-outputAktualPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ChartContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
            {snapshot.lineMetrics.map((line) => {
              const isAhead = line.selisihKapasitasPcs >= 0;
              return (
                <div key={line.lineId} className="flex items-center gap-1.5">
                  <span className="text-slate-600">{line.shortName}:</span>
                  <span
                    className={`font-semibold tabular-nums whitespace-nowrap ${
                      isAhead ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatSignedNumberID(line.selisihKapasitasPcs, 'pcs')}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* METRIK 10: DEFECT DAN REJECT */}
        <article className="xl:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Defect &amp; Reject per Line
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Jumlah pcs perlu perbaikan (Defect) dan gagal total (Reject) dari total{' '}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {formatNumberID(snapshot.totalDiperiksaQcPcs)} pcs
                </span>{' '}
                diperiksa
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap bg-amber-50 text-amber-800 border border-amber-200">
                Defect: {formatNumberID(snapshot.totalDefectPcs)} pcs
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap bg-rose-50 text-rose-700 border border-rose-200">
                Reject: {formatNumberID(snapshot.totalRejectPcs)} pcs
              </span>
            </div>
          </div>

          <div className="pt-4">
            <ChartContainer config={defectRejectConfig} className="h-[260px] w-full">
              <BarChart
                data={snapshot.lineMetrics}
                margin={{ top: 10, right: 10, left: 4, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v) => formatNumberID(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, name, item) => {
                        const row = item.payload as {
                          totalDiperiksaPcs?: number;
                          lolosQcPcs?: number;
                        };
                        const label =
                          name === 'defectPcs' ? 'Defect (Rework)' : 'Reject (Afkir)';
                        return (
                          <div className="flex flex-1 flex-col gap-0.5">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">{label}</span>
                              <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                {formatNumberID(Number(value))} pcs
                              </span>
                            </div>
                            {name === 'rejectPcs' && (
                              <div className="space-y-0.5 pt-1 mt-1 border-t border-slate-100">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-slate-500">Lolos QC</span>
                                  <span className="font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                                    {formatNumberID(row?.lolosQcPcs || 0)} pcs
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-slate-500">Total Produksi Line</span>
                                  <span className="font-mono font-semibold tabular-nums text-slate-800 whitespace-nowrap">
                                    {formatNumberID(row?.totalDiperiksaPcs || 0)} pcs
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="defectPcs"
                  fill="var(--color-defectPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="rejectPcs"
                  fill="var(--color-rejectPcs)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ChartContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span>
              Lolos QC Bersih:{' '}
              <strong className="text-emerald-700 tabular-nums">
                {formatNumberID(snapshot.totalLolosQcPcs)} pcs
              </strong>
            </span>
            <span>
              Total Masalah (Defect + Reject):{' '}
              <strong className="text-slate-900 tabular-nums">
                {formatNumberID(snapshot.totalDefectPcs + snapshot.totalRejectPcs)} pcs
              </strong>
            </span>
          </div>
        </article>
      </div>
    </section>
  );
};
