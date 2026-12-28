'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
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
  formatRpAxis,
  formatRpFull,
  formatSignedRpFull,
} from '@/lib/dashboard2Data';

interface Dashboard2FinancialChartsProps {
  snapshot: Dashboard2Snapshot;
}

const omzetVsOpexConfig = {
  omzet: {
    label: 'Omzet',
    color: '#663300',
  },
  biayaOperasional: {
    label: 'Biaya Operasional',
    color: '#C7603E',
  },
} satisfies ChartConfig;

const profitLossConfig = {
  profitLoss: {
    label: 'Profit / Loss Bersih',
    color: '#10b981',
  },
} satisfies ChartConfig;

export const Dashboard2FinancialCharts: React.FC<Dashboard2FinancialChartsProps> = ({
  snapshot,
}) => {
  const isProfit = snapshot.profitLossBersih >= 0;
  const labaKotor = snapshot.totalOmzet - snapshot.totalHpp;

  return (
    <section aria-labelledby="sec-keuangan" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 id="sec-keuangan" className="text-lg font-bold text-slate-900 tracking-tight">
            Keuangan &amp; Profit &amp; Loss
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Perbandingan Omzet, HPP, Biaya Operasional, serta Laba/Rugi Bersih periode {snapshot.periodLabel}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* METRIK 5: OMZET VS BIAYA OPERASIONAL */}
        <article className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Omzet vs Biaya Operasional
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Realisasi pemasukan dibanding beban operasional per periode
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:text-right">
              <div>
                <div className="text-xs font-medium text-slate-600">Total Omzet</div>
                <div className="text-base font-bold text-[#663300] tabular-nums whitespace-nowrap">
                  {formatRpFull(snapshot.totalOmzet)}
                </div>
              </div>
              <div className="h-7 w-px bg-slate-200 hidden sm:block" />
              <div>
                <div className="text-xs font-medium text-slate-600">Biaya Operasional</div>
                <div className="text-base font-bold text-[#C7603E] tabular-nums whitespace-nowrap">
                  {formatRpFull(snapshot.totalBiayaOperasional)}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <ChartContainer config={omzetVsOpexConfig} className="h-[290px] w-full">
              <BarChart
                data={snapshot.financialSeries}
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
                  width={76}
                  tickFormatter={(v) => formatRpAxis(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, name) => (
                        <div className="flex flex-1 items-center justify-between gap-4">
                          <span className="text-slate-600">
                            {name === 'omzet' ? 'Omzet' : 'Biaya Operasional'}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatRpFull(Number(value))}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="omzet"
                  fill="var(--color-omzet)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="biayaOperasional"
                  fill="var(--color-biayaOperasional)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </article>

        {/* METRIK 6: PROFIT & LOSS PERUSAHAAN */}
        <article className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Profit &amp; Loss Perusahaan
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Laba/Rugi bersih setelah HPP &amp; Biaya Operasional
                </p>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap border ${
                  isProfit
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {isProfit ? 'Profit' : 'Loss'}
              </span>
            </div>

            <div className="py-3 flex items-baseline justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600">
                Profit / Loss Bersih
              </span>
              <span
                className={`text-xl font-extrabold tabular-nums whitespace-nowrap ${
                  isProfit ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatSignedRpFull(snapshot.profitLossBersih)}
              </span>
            </div>

            {/* Rincian Mini P&L berbasis angka Rp murni */}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 py-3 px-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">Omzet</dt>
                <dd className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                  {formatRpFull(snapshot.totalOmzet)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">HPP Produksi</dt>
                <dd className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                  -{formatRpFull(snapshot.totalHpp)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">Laba Kotor</dt>
                <dd className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                  {formatSignedRpFull(labaKotor)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600">Biaya Operasional</dt>
                <dd className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                  -{formatRpFull(snapshot.totalBiayaOperasional)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-4">
            <ChartContainer config={profitLossConfig} className="h-[200px] w-full">
              <BarChart
                data={snapshot.financialSeries}
                margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={72}
                  tickFormatter={(v) => formatRpAxis(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ReferenceLine y={0} stroke="#94a3b8" strokeWidth={1} />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value) => {
                        const num = Number(value);
                        return (
                          <div className="flex flex-1 items-center justify-between gap-4">
                            <span className="text-slate-600">
                              {num >= 0 ? 'Profit Bersih' : 'Loss Bersih'}
                            </span>
                            <span
                              className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                                num >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {formatSignedRpFull(num)}
                            </span>
                          </div>
                        );
                      }}
                    />
                  }
                />
                <Bar dataKey="profitLoss" radius={[5, 5, 0, 0]} maxBarSize={26}>
                  {snapshot.financialSeries.map((entry) => (
                    <Cell
                      key={entry.periodKey}
                      fill={entry.profitLoss >= 0 ? '#10b981' : '#e11d48'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
            <div className="flex items-center justify-center gap-5 pt-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500" />
                Profit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-rose-600" />
                Loss
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};
