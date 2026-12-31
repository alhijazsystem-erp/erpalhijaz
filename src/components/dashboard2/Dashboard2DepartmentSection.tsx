'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  Dashboard2Snapshot,
  DepartmentHeadPerformance,
  formatNumberID,
  formatRpFull,
} from '@/lib/dashboard2Data';

interface Dashboard2DepartmentSectionProps {
  snapshot: Dashboard2Snapshot;
}

const kpiChartConfig = {
  skorKpiPoin: {
    label: 'Skor KPI (poin)',
    color: '#663300',
  },
} satisfies ChartConfig;

function formatRealisasi(dept: DepartmentHeadPerformance): string {
  if (dept.realisasiSatuan === 'Rp') {
    return formatRpFull(dept.realisasiNilai);
  }
  return `${formatNumberID(dept.realisasiNilai)} ${dept.realisasiSatuan}`;
}

function getStatusBadgeClass(status: DepartmentHeadPerformance['status']): string {
  switch (status) {
    case 'Sangat Baik':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Tercapai':
      return 'bg-orange-50 text-[#663300] border-orange-200';
    case 'Perlu Perhatian':
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export const Dashboard2DepartmentSection: React.FC<Dashboard2DepartmentSectionProps> = ({
  snapshot,
}) => {
  const totalSpkDitangani = snapshot.departmentHeads.reduce((s, d) => s + d.spkDitangani, 0);
  const totalTepatWaktu = snapshot.departmentHeads.reduce((s, d) => s + d.tepatWaktu, 0);
  const totalTerlambat = snapshot.departmentHeads.reduce((s, d) => s + d.terlambat, 0);
  const avgKpiPoin =
    snapshot.departmentHeads.length > 0
      ? Math.round(
          snapshot.departmentHeads.reduce((s, d) => s + d.skorKpiPoin, 0) /
            snapshot.departmentHeads.length
        )
      : 0;
  const topDept = snapshot.departmentHeads[0];

  return (
    <section aria-labelledby="sec-departemen" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 id="sec-departemen" className="text-lg font-bold text-slate-900 tracking-tight">
            Performa Kepala Departemen
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Capaian SPK tepat waktu, realisasi kerja, dan skor indeks KPI (skala 100 poin) seluruh divisi Al Hijaz Garment
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span>
            Tepat Waktu:{' '}
            <strong className="text-emerald-700 tabular-nums">
              {formatNumberID(totalTepatWaktu)} SPK
            </strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Terlambat:{' '}
            <strong className="text-rose-700 tabular-nums">
              {formatNumberID(totalTerlambat)} SPK
            </strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* HORIZONTAL BAR CHART SKOR KPI (POIN) */}
        <article className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Peringkat Skor KPI Departemen
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Indeks penilaian kinerja kepala divisi dalam poin (maksimal 100 poin)
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] font-medium text-slate-500">Rata-rata</div>
              <div className="text-sm font-extrabold text-[#663300] tabular-nums whitespace-nowrap">
                {avgKpiPoin} poin
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col py-4">
            <ChartContainer config={kpiChartConfig} className="flex-1 min-h-[380px] w-full">
              <BarChart
                data={snapshot.departmentHeads}
                layout="vertical"
                margin={{ top: 6, right: 36, left: 4, bottom: 6 }}
                barCategoryGap="24%"
              >
                <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  type="category"
                  dataKey="department"
                  tickLine={false}
                  axisLine={false}
                  width={90}
                  tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }}
                />
                <ChartTooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, _name, item) => {
                        const row = item.payload as DepartmentHeadPerformance;
                        return (
                          <div className="flex flex-1 flex-col gap-1">
                            <div className="font-semibold text-slate-900">
                              {row.headName}
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">Skor KPI</span>
                              <span className="font-mono font-semibold tabular-nums text-[#663300] whitespace-nowrap">
                                {Number(value)} / 100 poin
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">SPK Tepat Waktu</span>
                              <span className="font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                                {formatNumberID(row.tepatWaktu)} dari {formatNumberID(row.spkDitangani)} SPK
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-600">{row.realisasiLabel}</span>
                              <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                {formatRealisasi(row)}
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                  }
                />
                <Bar dataKey="skorKpiPoin" radius={[0, 6, 6, 0]} barSize={24}>
                  {snapshot.departmentHeads.map((entry) => (
                    <Cell
                      key={entry.department}
                      fill={
                        entry.skorKpiPoin >= 90
                          ? '#663300'
                          : entry.skorKpiPoin >= 85
                            ? '#C7603E'
                            : '#d97706'
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="skorKpiPoin"
                    position="right"
                    offset={8}
                    className="fill-slate-700 text-xs font-bold tabular-nums"
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          </div>

          <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#663300]" />
                &ge; 90 Sangat Baik
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#C7603E]" />
                85–89 Tercapai
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-amber-600" />
                &lt; 85 Perhatian
              </span>
            </div>
            {topDept && (
              <span className="tabular-nums whitespace-nowrap">
                Tertinggi:{' '}
                <strong className="text-slate-900">
                  {topDept.department} ({topDept.skorKpiPoin} poin)
                </strong>
              </span>
            )}
          </div>
        </article>

        {/* TABEL RINGKAS PERFORMA KEPALA DEPARTEMEN (TANPA DOUBLE SCROLL VERTIKAL) */}
        <article className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Rincian Indikator Kepala Departemen
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Total {formatNumberID(totalSpkDitangani)} tugas/SPK terdistribusi di 8 departemen
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3 whitespace-nowrap">Departemen &amp; Kepala</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">SPK</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Tepat Waktu</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Terlambat</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Realisasi Utama</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Skor KPI</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {snapshot.departmentHeads.map((dept) => (
                  <tr
                    key={dept.department}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 leading-tight">
                        {dept.department}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {dept.headName}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatNumberID(dept.spkDitangani)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatNumberID(dept.tepatWaktu)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      <span className={dept.terlambat > 0 ? 'text-rose-700' : 'text-slate-500'}>
                        {formatNumberID(dept.terlambat)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        {formatRealisasi(dept)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {dept.realisasiLabel}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-[#663300] tabular-nums whitespace-nowrap">
                      {dept.skorKpiPoin} poin
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${getStatusBadgeClass(
                          dept.status
                        )}`}
                      >
                        {dept.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  );
};
