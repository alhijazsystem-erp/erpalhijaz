'use client';

import React, { useMemo, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  RefreshCw,
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import {
  buildDashboard2Snapshot,
  Dashboard2Employee,
  Dashboard2InventoryItem,
  Dashboard2Period,
  Dashboard2Transaction,
  formatNumberID,
  formatRpFull,
  PERIOD_OPTIONS,
} from '@/lib/dashboard2Data';
import { Dashboard2FinancialCharts } from './Dashboard2FinancialCharts';
import { Dashboard2ProductionCharts } from './Dashboard2ProductionCharts';
import { Dashboard2DepartmentSection } from './Dashboard2DepartmentSection';

interface Dashboard2ContentProps {
  orders: MockOrder[];
  transactions: Dashboard2Transaction[];
  inventory: Dashboard2InventoryItem[];
  employees: Dashboard2Employee[];
  isLoading: boolean;
  onRefresh: () => void;
}

export const Dashboard2Content: React.FC<Dashboard2ContentProps> = ({
  orders,
  transactions,
  inventory,
  employees,
  isLoading,
  onRefresh,
}) => {
  const [period, setPeriod] = useState<Dashboard2Period>('THIS_MONTH');
  const [showMaterialBreakdown, setShowMaterialBreakdown] = useState(false);

  const snapshot = useMemo(
    () =>
      buildDashboard2Snapshot({
        period,
        orders,
        transactions,
        inventory,
        employees,
      }),
    [period, orders, transactions, inventory, employees]
  );

  return (
    <div className="max-w-[1600px] mx-auto space-y-8">
      {/* HEADER KONTEN RINGKAS & FILTER PERIODE (TANPA DUPLIKASI PILL JUDUL SIDEBAR) */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Ringkasan Eksekutif Operasional
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Al Hijaz Garment · Periode aktif:{' '}
            <span className="font-semibold text-slate-800">{snapshot.periodLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter Periode Dashboard"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-slate-200/90 shadow-xs"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const isActive = !opt.disabled && period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={opt.disabled}
                  title={opt.disabled ? 'Belum ada data untuk tahun 2027' : undefined}
                  onClick={() => {
                    if (!opt.disabled) {
                      setPeriod(opt.id as Dashboard2Period);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    opt.disabled
                      ? 'text-slate-400 cursor-not-allowed opacity-60'
                      : isActive
                        ? 'bg-[#663300] text-white shadow-xs cursor-pointer'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200/90 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            aria-label="Muat ulang data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Perbarui</span>
          </button>
        </div>
      </header>

      {/* BAGIAN 1: RINGKASAN ORDER & STOK (METRIK 1, 2, 3, 4) */}
      <section aria-labelledby="sec-ringkasan" className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 id="sec-ringkasan" className="text-lg font-bold text-slate-900 tracking-tight">
              Ringkasan Order &amp; Persediaan
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Status SPK berjalan, SPK selesai, stok bahan baku gudang, serta barang jadi siap kirim
            </p>
          </div>
          <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap hidden sm:inline">
            Total Periode: <strong className="text-slate-900">{formatNumberID(snapshot.totalOrderCount)} SPK</strong> ({formatNumberID(snapshot.totalOrderPcs)} pcs)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* METRIK 1: TOTAL ORDER BERJALAN */}
          <article className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-orange-50 border border-orange-200/70 text-[#C7603E] flex items-center justify-center shrink-0">
                  <ClipboardList className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  Total Order Berjalan
                </span>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap">
                Berjalan
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                  {formatNumberID(snapshot.orderBerjalanCount)}
                </span>
                <span className="text-sm font-semibold text-slate-600">SPK aktif</span>
              </div>
              <div className="text-sm font-semibold text-[#663300] tabular-nums mt-1">
                {formatNumberID(snapshot.orderBerjalanPcs)} pcs sedang diproses
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Di meja Workshop: <strong className="text-slate-900 tabular-nums">{formatNumberID(snapshot.orderWorkshopCount)} SPK</strong></span>
              <span>Menunggu DP: <strong className="text-slate-900 tabular-nums">{formatNumberID(snapshot.orderMenungguDpCount)}</strong></span>
            </div>
          </article>

          {/* METRIK 2: TOTAL ORDER SELESAI */}
          <article className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  Total Order Selesai
                </span>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
                Selesai
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                  {formatNumberID(snapshot.orderSelesaiCount)}
                </span>
                <span className="text-sm font-semibold text-slate-600">SPK selesai</span>
              </div>
              <div className="text-sm font-semibold text-emerald-700 tabular-nums mt-1">
                {formatNumberID(snapshot.orderSelesaiPcs)} pcs tuntas dikirim
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Total SPK Periode: <strong className="text-slate-900 tabular-nums">{formatNumberID(snapshot.totalOrderCount)} SPK</strong></span>
              <span className="tabular-nums font-medium text-slate-700">
                {formatNumberID(snapshot.totalOrderPcs)} pcs
              </span>
            </div>
          </article>

          {/* METRIK 3: TOTAL STOK MATERIAL */}
          <article className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-orange-50 border border-orange-200/70 text-[#663300] flex items-center justify-center shrink-0">
                  <Boxes className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  Total Stok Material
                </span>
              </div>
              {snapshot.lowStockMaterialCount > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap tabular-nums">
                  {formatNumberID(snapshot.lowStockMaterialCount)} menipis
                </span>
              )}
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                  {formatNumberID(snapshot.totalMaterialUnits)}
                </span>
                <span className="text-sm font-semibold text-slate-600">unit fisik</span>
              </div>
              <div className="text-sm font-semibold text-slate-800 tabular-nums whitespace-nowrap mt-1">
                {formatRpFull(snapshot.totalMaterialValueRp)}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>{formatNumberID(snapshot.totalMaterialItems)} SKU di {snapshot.materialBreakdown.length} kategori</span>
              <button
                type="button"
                onClick={() => setShowMaterialBreakdown((prev) => !prev)}
                className="font-semibold text-[#C7603E] hover:text-[#AA4E30] cursor-pointer whitespace-nowrap"
              >
                {showMaterialBreakdown ? 'Tutup rincian' : 'Lihat rincian'}
              </button>
            </div>
          </article>

          {/* METRIK 4: TOTAL BARANG JADI */}
          <article className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                  <PackageCheck className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  Total Barang Jadi
                </span>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                Gudang &amp; Kirim
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                  {formatNumberID(snapshot.barangJadiPcs)}
                </span>
                <span className="text-sm font-semibold text-slate-600">pcs</span>
              </div>
              <div className="text-sm font-semibold text-slate-800 tabular-nums whitespace-nowrap mt-1">
                {formatRpFull(snapshot.barangJadiValueRp)}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Siap Kirim: <strong className="text-slate-900 tabular-nums">{formatNumberID(snapshot.barangJadiSiapKirimPcs)} pcs</strong></span>
              <span>Stok Gudang: <strong className="text-slate-900 tabular-nums">{formatNumberID(snapshot.barangJadiGudangPcs)} pcs</strong></span>
            </div>
          </article>
        </div>

        {/* RINCIAN KATEGORI STOK MATERIAL (INLINE EXPANDABLE, TANPA MODAL) */}
        {showMaterialBreakdown && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Rincian Stok Material per Kategori
              </h3>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                Total Nilai: {formatRpFull(snapshot.totalMaterialValueRp)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-2.5">Kategori Material</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Jumlah SKU</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Stok Fisik</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Stok Menipis</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Nilai Persediaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {snapshot.materialBreakdown.map((m) => (
                    <tr key={m.category} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{m.category}</td>
                      <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {formatNumberID(m.itemCount)} item
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNumberID(m.qty)} {m.unit}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                        {m.lowStockCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            {formatNumberID(m.lowStockCount)} item
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">0 item</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatRpFull(m.valueRp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* BAGIAN 2: KEUANGAN & PROFIT & LOSS (METRIK 5 & 6) */}
      <Dashboard2FinancialCharts snapshot={snapshot} />

      {/* BAGIAN 3: PRODUKSI, PRODUKTIVITAS, EFISIENSI & DEFECT/REJECT (METRIK 7, 8, 9, 10) */}
      <Dashboard2ProductionCharts snapshot={snapshot} />

      {/* BAGIAN 4: PERFORMA KEPALA DEPARTEMEN (METRIK 11) */}
      <Dashboard2DepartmentSection snapshot={snapshot} />
    </div>
  );
};
