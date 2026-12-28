'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Calendar,
  ChevronDown,
  Check,
} from 'lucide-react';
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
import { MockOrder } from '@/lib/mockData';
import { formatRupiah } from '@/lib/utils';
import { formatRpAxis } from '@/lib/dashboard2Data';
import { FinancialTransactionItem } from '@/components/finance/ComprehensiveFinanceSuite';

const annualChartConfig = {
  revenue: {
    label: 'Penjualan (Omset)',
    color: '#663300',
  },
  expense: {
    label: 'Pengeluaran & HPP',
    color: '#C7603E',
  },
  netProfit: {
    label: 'Laba Bersih (Profit)',
    color: '#10b981',
  },
} satisfies ChartConfig;

interface AnnualPerformanceGradientChartProps {
  orders: MockOrder[];
  transactions: FinancialTransactionItem[];
  hideFinancials?: boolean;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

export const AnnualPerformanceGradientChart: React.FC<AnnualPerformanceGradientChartProps> = ({
  orders,
  transactions,
  hideFinancials: propHideFinancials,
}) => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(Math.max(2026, currentYear));
  const [isYearMenuOpen, setIsYearMenuOpen] = useState<boolean>(false);
  const [yearMenuAlign, setYearMenuAlign] = useState<'left' | 'right'>('right');
  const yearMenuRef = useRef<HTMLDivElement | null>(null);

  const toggleYearMenu = () => {
    setIsYearMenuOpen((prev) => {
      const next = !prev;
      if (next && yearMenuRef.current && typeof window !== 'undefined') {
        const rect = yearMenuRef.current.getBoundingClientRect();
        const menuWidth = 144; // w-36
        const wouldOverflowRight = rect.left + menuWidth > window.innerWidth - 16;
        const wouldOverflowLeft = rect.right - menuWidth < 16;
        setYearMenuAlign(wouldOverflowRight && !wouldOverflowLeft ? 'right' : 'left');
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isYearMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (yearMenuRef.current && !yearMenuRef.current.contains(event.target as Node)) {
        setIsYearMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsYearMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isYearMenuOpen]);

  // Privasi Sensor Angka Keuangan (Privacy Mode)
  const [internalHideFinancials, setInternalHideFinancials] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('armey_privacy_mode') === 'true';
    }
    return false;
  });

  useEffect(() => {
    const handlePrivacyChange = (e: any) => {
      if (typeof e?.detail?.hideFinancials === 'boolean') {
        setInternalHideFinancials(e.detail.hideFinancials);
      } else if (typeof window !== 'undefined') {
        setInternalHideFinancials(localStorage.getItem('armey_privacy_mode') === 'true');
      }
    };
    window.addEventListener('armey_privacy_toggle', handlePrivacyChange);
    window.addEventListener('storage', handlePrivacyChange);
    return () => {
      window.removeEventListener('armey_privacy_toggle', handlePrivacyChange);
      window.removeEventListener('storage', handlePrivacyChange);
    };
  }, []);

  const isPrivacy = propHideFinancials !== undefined ? propHideFinancials : internalHideFinancials;

  // Opsi tahun dinamis dimulai dari 2026 sampai tahun sekarang
  const availableYears = useMemo(() => {
    const endYear = Math.max(2026, currentYear);
    const years: number[] = [];
    for (let y = endYear; y >= 2026; y -= 1) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  // Aggregate monthly data for the selected year
  const monthlyData = useMemo(() => {
    return MONTH_NAMES.map((name, index) => {
      const monthNum = index + 1;
      const monthPrefix = `${selectedYear}-${String(monthNum).padStart(2, '0')}`;

      // Filter orders in this month
      const monthOrders = orders.filter((o) => {
        const d = o.orderDate || o.deadline;
        return d && d.startsWith(monthPrefix);
      });

      const revenue = monthOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
      const ordersCount = monthOrders.length;

      // Filter transactions in this month
      const monthTxs = transactions.filter((t) => t.date && t.date.startsWith(monthPrefix));
      
      const realExpenseTxs = monthTxs
        .filter((t) => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      // Total pengeluaran murni bersumber dari transaksi riil di database (0 jika belum ada pengeluaran)
      const totalExpense = realExpenseTxs;
      
      const netProfit = Math.max(0, revenue - totalExpense);
      const marginPercent = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

      return {
        monthIndex: index,
        name,
        shortName: MONTH_SHORT[index],
        revenue,
        expense: totalExpense,
        netProfit,
        marginPercent,
        ordersCount,
      };
    });
  }, [orders, transactions, selectedYear]);

  // Annual Totals
  const annualSummary = useMemo(() => {
    const totalRevenue = monthlyData.reduce((sum, m) => sum + m.revenue, 0);
    const totalExpense = monthlyData.reduce((sum, m) => sum + m.expense, 0);
    const totalProfit = Math.max(0, totalRevenue - totalExpense);
    const avgMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;
    const maxRevenue = Math.max(...monthlyData.map((m) => Math.max(m.revenue, m.expense, 1000000)));

    return {
      totalRevenue,
      totalExpense,
      totalProfit,
      avgMargin,
      maxRevenue,
    };
  }, [monthlyData]);

  return (
    <section className="space-y-4 pt-2 relative">
      
      {/* Top Header & Year Dropdown */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-20">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
            Grafik Kinerja Tahunan
            {isPrivacy && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs">
                Privacy On (Tersensor)
              </span>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitoring komparasi Penjualan, Pengeluaran &amp; Margin Laba bulanan.
          </p>
        </div>

        {/* Custom Dropdown Tahun (2026 s/d Tahun Sekarang) */}
        <div ref={yearMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={toggleYearMenu}
            aria-haspopup="listbox"
            aria-expanded={isYearMenuOpen}
            aria-label="Pilih Tahun Grafik Kinerja"
            className={`h-9 inline-flex items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
              isYearMenuOpen
                ? 'bg-[#FAF6F2] border-[#C7603E] text-[#24130B] ring-2 ring-[#C7603E]/15'
                : 'bg-white hover:bg-[#FAF6F2] border-[#E8DFD5] text-[#2B1810]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-[#5C493D] shrink-0" />
            <span className="tabular-nums">{selectedYear}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#7A6A5E] shrink-0 transition-transform duration-150 ${
                isYearMenuOpen ? 'rotate-180 text-[#C7603E]' : ''
              }`}
            />
          </button>

          {isYearMenuOpen && (
            <div
              role="listbox"
              aria-label="Pilih Tahun"
              className={`absolute ${
                yearMenuAlign === 'right' ? 'right-0' : 'left-0'
              } mt-1.5 w-36 max-w-[calc(100vw-2rem)] rounded-xl bg-white border border-[#E8DFD5] shadow-[0_12px_32px_-8px_rgba(36,19,11,0.16)] p-1.5 z-50`}
            >
              {availableYears.map((yr) => {
                const isSelected = selectedYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedYear(yr);
                      setIsYearMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FCEFE7] text-[#663300] font-bold'
                        : 'text-[#3D2A1F] hover:bg-[#FAF6F2] font-medium'
                    }`}
                  >
                    <span>{yr}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#C7603E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4 Mini Summary Metric Cards for Selected Year */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 relative z-10">
        {/* Total Penjualan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs min-w-0">
          <span className="text-[13px] sm:text-[13.5px] font-bold text-orange-600 block">
            Total Penjualan {selectedYear}
          </span>
          <p className="text-[16.5px] sm:text-[21px] font-bold text-slate-900 mt-1.5 font-sans tabular-nums tracking-normal truncate">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
            ) : (
              formatRupiah(annualSummary.totalRevenue)
            )}
          </p>
          <span className="text-[12px] sm:text-[12.5px] text-slate-500 mt-1 block">
            12 Bulan Akumulasi Omset
          </span>
        </div>

        {/* Total Pengeluaran */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs min-w-0">
          <span className="text-[13px] sm:text-[13.5px] font-bold text-slate-700 block">
            Total Pengeluaran &amp; HPP
          </span>
          <p className="text-[16.5px] sm:text-[21px] font-bold text-slate-900 mt-1.5 font-sans tabular-nums tracking-normal truncate">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
            ) : (
              formatRupiah(annualSummary.totalExpense)
            )}
          </p>
          <span className="text-[12px] sm:text-[12.5px] text-slate-500 mt-1 block">
            Bahan Baku, Operasional &amp; Maklon
          </span>
        </div>

        {/* Total Net Profit */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs min-w-0">
          <span className="text-[13px] sm:text-[13.5px] font-bold text-emerald-700 block">
            Net Profit Bersih
          </span>
          <p className="text-[16.5px] sm:text-[21px] font-bold text-slate-900 mt-1.5 font-sans tabular-nums tracking-normal truncate">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">Rp ••••••••</span>
            ) : (
              formatRupiah(annualSummary.totalProfit)
            )}
          </p>
          <span className="text-[12px] sm:text-[12.5px] text-emerald-600 font-medium mt-1 block">
            Laba Bersih Tahun {selectedYear}
          </span>
        </div>

        {/* Rata-Rata Margin Keuntungan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs min-w-0">
          <span className="text-[13px] sm:text-[13.5px] font-bold text-slate-700 block">
            Rata-Rata Margin
          </span>
          <p className="text-[16.5px] sm:text-[21px] font-bold text-slate-900 mt-1.5 font-sans tabular-nums tracking-normal truncate">
            {isPrivacy ? (
              <span className="font-bold tracking-widest text-slate-400 select-none">••%</span>
            ) : (
              `${annualSummary.avgMargin}%`
            )}
          </p>
          <span className="text-[12px] sm:text-[12.5px] text-slate-500 mt-1 block">
            Target Ideal: &ge; 25% - 30%
          </span>
        </div>
      </div>

      {/* Visual Chart Canvas (shadcn/ui Charts + Recharts) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <ChartContainer config={annualChartConfig} className="h-[320px] w-full">
          <BarChart
            data={monthlyData}
            margin={{ top: 12, right: 12, left: 4, bottom: 0 }}
            barGap={3}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="shortName"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 12, fill: '#475569' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={76}
              tickFormatter={(v) => (isPrivacy ? 'Rp •••' : formatRpAxis(Number(v)))}
              tick={{ fontSize: 11, fill: '#475569' }}
            />
            <ChartTooltip
              cursor={{ fill: '#f8fafc' }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_value, payload) => {
                    const row = payload?.[0]?.payload as { name?: string; ordersCount?: number } | undefined;
                    if (!row?.name) return '';
                    return (
                      <div className="flex items-center justify-between gap-4 pb-1 mb-1 border-b border-slate-100">
                        <span className="font-bold text-slate-900">
                          {row.name} {selectedYear}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {isPrivacy ? '•• SPK' : `${row.ordersCount || 0} SPK`}
                        </span>
                      </div>
                    );
                  }}
                  formatter={(value, name) => {
                    const labelMap: Record<string, string> = {
                      revenue: 'Penjualan (Omset)',
                      expense: 'Pengeluaran & HPP',
                      netProfit: 'Laba Bersih',
                    };
                    const key = String(name);
                    return (
                      <div className="flex flex-1 items-center justify-between gap-4">
                        <span className="text-slate-600">{labelMap[key] || key}</span>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {isPrivacy ? 'Rp ••••••••' : formatRupiah(Number(value))}
                        </span>
                      </div>
                    );
                  }}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              dataKey="revenue"
              fill="var(--color-revenue)"
              radius={[5, 5, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="expense"
              fill="var(--color-expense)"
              radius={[5, 5, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="netProfit"
              fill="var(--color-netProfit)"
              radius={[5, 5, 0, 0]}
              maxBarSize={20}
            />
          </BarChart>
        </ChartContainer>
      </div>

    </section>
  );
};
