'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  FileText,
  Users,
  Wallet,
  Scissors,
  Calendar,
  ShoppingBag,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { GarmentSopStatePayload, INITIAL_GARMENT_SOP_DATA } from '@/lib/garmentSopTypes';
import {
  computeArSummary,
  createInitialArMonitoringItems,
  createInitialQuotationItems,
} from '@/lib/commercialMasterTypes';
import { formatRupiah } from '@/lib/utils';

export type MarketingPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type MarketingMainView = 'OVERVIEW' | 'WEB_TRAFFIC';

interface MarketingDedicatedDashboardProps {
  orders: MockOrder[];
  onOpenNewOrder: () => void;
  onViewSpk: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onEditOrder?: (order: MockOrder) => void;
  onOpenRelayPipeline?: () => void;
  onOpenProductionTable?: () => void;
  onOpenTracking?: () => void;
  onOpenCalendar?: () => void;
  onOpenContentCreator?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const MarketingDedicatedDashboard: React.FC<MarketingDedicatedDashboardProps> = ({
  onOpenNewOrder,
  onOpenTracking,
  onNavigateTab,
}) => {
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(INITIAL_GARMENT_SOP_DATA);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSop = useCallback(() => {
    fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const payload = json?.data ?? json;
        if (payload && Array.isArray(payload.orders)) {
          setSopData(payload);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    fetchSop();
    const handleRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.type === 'GARMENT_SOP_UPDATE' || detail.type === 'DB_MUTATED') {
        fetchSop();
      }
    };
    window.addEventListener('alhijaz-realtime-event', handleRealtime);
    return () => window.removeEventListener('alhijaz-realtime-event', handleRealtime);
  }, [fetchSop]);

  const quotations = useMemo(
    () =>
      sopData.quotationItems && sopData.quotationItems.length > 0
        ? sopData.quotationItems
        : createInitialQuotationItems(),
    [sopData.quotationItems]
  );

  const arItems = useMemo(
    () =>
      sopData.arMonitoringItems && sopData.arMonitoringItems.length > 0
        ? sopData.arMonitoringItems
        : createInitialArMonitoringItems(),
    [sopData.arMonitoringItems]
  );

  const arSummary = useMemo(() => computeArSummary(arItems), [arItems]);

  const waitingOwnerCount = useMemo(
    () =>
      quotations.filter((q) => {
        const st =
          q.ownerApprovalStatus ||
          ((q.orderNature || 'NEW') === 'REPEAT' ? 'APPROVED_OWNER' : 'WAITING_OWNER');
        return st === 'WAITING_OWNER' || st === 'REVISE_PRICE_OWNER';
      }).length,
    [quotations]
  );

  const pendingSamplesCount = useMemo(
    () => (sopData.samples || []).filter((s) => s.buyerStatus !== 'ACC').length,
    [sopData.samples]
  );

  const totalPoQty = useMemo(
    () => (sopData.orders || []).reduce((sum, o) => sum + (Number(o.estimatedQty) || 0), 0),
    [sopData.orders]
  );

  const goTo = (tab: string) => {
    if (onNavigateTab) {
      onNavigateTab(tab);
    } else if (tab === 'mkt_tracking_calendar' && onOpenTracking) {
      onOpenTracking();
    } else if (tab === 'om_order_list') {
      onOpenNewOrder();
    }
  };

  return (
    <div className="space-y-4 pb-8 text-[13px]">
      {/* Header Bar Bersih */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold">
              MARKETING &amp; SALES
            </span>
            {isLoading && (
              <span className="text-xs text-slate-400">Menyinkronkan data...</span>
            )}
          </div>
          <h1 className="text-lg font-bold text-slate-900 mt-1">Dashboard Marketing</h1>
          <p className="text-xs text-slate-500">
            Ringkasan real-time Quotation, Fix Order (PO), Sampel, Booking Line &amp; Piutang Buyer.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSop}
            title="Refresh Data Dashboard"
            className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goTo('mkt_quotation')}
            className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4" />
            Buat Quotation
          </button>
        </div>
      </div>

      {/* 4 KPI Cards Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => goTo('mkt_quotation')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-4 shadow-2xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Quotation Pending ACC</span>
            <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{waitingOwnerCount}</span>
            <span className="text-xs text-slate-500">dari {quotations.length} quotation</span>
          </div>
          <div className="mt-2 text-xs font-semibold text-orange-700 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Buka Quotation / Waiting List <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => goTo('mkt_po_fix_order')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-4 shadow-2xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">PO / Fix Order Aktif</span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{sopData.orders.length}</span>
            <span className="text-xs text-slate-500">{totalPoQty.toLocaleString('id-ID')} pcs</span>
          </div>
          <div className="mt-2 text-xs font-semibold text-orange-700 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Kelola PO / Fix Order <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => goTo('om_sample_list')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-4 shadow-2xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Sampel Belum ACC</span>
            <div className="h-8 w-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Scissors className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{pendingSamplesCount}</span>
            <span className="text-xs text-slate-500">dari {(sopData.samples || []).length} sampel</span>
          </div>
          <div className="mt-2 text-xs font-semibold text-orange-700 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Buka List Sampel <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => goTo('mkt_ar_pnl')}
          className="text-left bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-4 shadow-2xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Piutang / AR Overdue</span>
            <div className="h-8 w-8 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-lg font-extrabold ${arSummary.overdue > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
              {formatRupiah(arSummary.overdue)}
            </span>
          </div>
          <div className="mt-2 text-xs font-semibold text-orange-700 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Monitoring AR &amp; P&amp;L PO <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>
      </div>

      {/* Shortcut Alur Gerbang Marketing */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-1">Alur Cepat:</span>
          {[
            { label: '1. Master Buyer', tab: 'mkt_buyer_brand', icon: Users },
            { label: '2. Quotation CMT', tab: 'mkt_quotation', icon: ClipboardList },
            { label: '3. Fix Order (Matrix)', tab: 'mkt_po_fix_order', icon: FileText },
            { label: '4. Order List', tab: 'om_order_list', icon: ShoppingBag },
            { label: '5. Booking List', tab: 'om_booking_list', icon: Calendar },
            { label: '6. List Sampel', tab: 'om_sample_list', icon: Scissors },
            { label: '7. Order Tracking', tab: 'mkt_tracking_calendar', icon: Calendar },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <button
                key={step.tab}
                type="button"
                onClick={() => goTo(step.tab)}
                className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-orange-50 hover:border-orange-300 text-slate-700 hover:text-orange-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Icon className="h-3.5 w-3.5" />
                {step.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2 Tabel Ringkasan Accurate-Style */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tabel Quotation Terbaru */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h2 className="text-[13px] font-bold text-slate-900">Quotation Terbaru</h2>
            <button
              type="button"
              onClick={() => goTo('mkt_quotation')}
              className="text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
            >
              Lihat Semua →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                  <th className="py-2.5 px-3 border-r border-slate-200">No. Quotation</th>
                  <th className="py-2.5 px-3 border-r border-slate-200">Buyer / Artikel</th>
                  <th className="py-2.5 px-3 text-right border-r border-slate-200">Qty</th>
                  <th className="py-2.5 px-3 text-center">Status Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {quotations.slice(0, 6).map((q) => {
                  const st =
                    q.ownerApprovalStatus ||
                    ((q.orderNature || 'NEW') === 'REPEAT' ? 'APPROVED_OWNER' : 'WAITING_OWNER');
                  return (
                    <tr
                      key={q.id}
                      onClick={() => goTo('mkt_quotation')}
                      className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 cursor-pointer"
                    >
                      <td className="py-2 px-3 font-mono font-semibold text-orange-700 whitespace-nowrap">
                        {q.quotationNo}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-slate-900">{q.buyerName}</div>
                        <div className="text-xs text-slate-500">{q.articleName}</div>
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-800">
                        {q.estimatedQty.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {st === 'APPROVED_OWNER' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                            <CheckCircle2 className="h-3 w-3" /> ACC
                          </span>
                        ) : st === 'REJECTED_OWNER' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                            Ditolak
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                            <Clock className="h-3 w-3" /> {st === 'REVISE_PRICE_OWNER' ? 'Revisi' : 'Menunggu'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {quotations.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      Belum ada data quotation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tabel PO / Fix Order Terbaru */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h2 className="text-[13px] font-bold text-slate-900">PO / Fix Order Aktif</h2>
            <button
              type="button"
              onClick={() => goTo('mkt_po_fix_order')}
              className="text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
            >
              Lihat Semua →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                  <th className="py-2.5 px-3 border-r border-slate-200">No. PO</th>
                  <th className="py-2.5 px-3 border-r border-slate-200">Buyer / Artikel</th>
                  <th className="py-2.5 px-3 border-r border-slate-200">Deadline</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {sopData.orders.slice(0, 6).map((ord) => {
                  const fixRec = sopData.commercialFixOrders?.[ord.id];
                  const isLocked = fixRec?.offerStatus === 'PENAWARAN_FIX';
                  const deadline = fixRec?.deliveryDate || fixRec?.exFactoryDate || ord.dueDate || '-';
                  return (
                    <tr
                      key={ord.id}
                      onClick={() => goTo('mkt_po_fix_order')}
                      className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 cursor-pointer"
                    >
                      <td className="py-2 px-3 font-mono font-semibold text-orange-700 whitespace-nowrap">
                        {ord.code}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-slate-900">{ord.buyerName}</div>
                        <div className="text-xs text-slate-500">{ord.productName}</div>
                      </td>
                      <td className="py-2 px-3 text-slate-700 whitespace-nowrap">{deadline}</td>
                      <td className="py-2 px-3 text-center">
                        {isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                            <CheckCircle2 className="h-3 w-3" /> Fix PO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                            <AlertTriangle className="h-3 w-3" /> Persiapan
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {sopData.orders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      Belum ada PO aktif.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
