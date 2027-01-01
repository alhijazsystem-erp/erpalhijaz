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
  CommercialBuyerProfile,
  computeArSummary,
  createDefaultCmtAgreement,
  createInitialArMonitoringItems,
  createInitialBuyerProfiles,
  createInitialQuotationItems,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import { QuotationCmtModal } from '@/components/marketing/QuotationCmtModal';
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
  orders,
  onOpenNewOrder,
  onOpenTracking,
  onNavigateTab,
}) => {
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(INITIAL_GARMENT_SOP_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [quotationModal, setQuotationModal] = useState<{
    item: QuotationWaitingListItem;
    isNew: boolean;
    initialView: 'form' | 'preview';
  } | null>(null);
  const [isSavingQuotation, setIsSavingQuotation] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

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

  const buyerProfiles = useMemo(
    () =>
      sopData.buyerProfiles && sopData.buyerProfiles.length > 0
        ? sopData.buyerProfiles
        : createInitialBuyerProfiles(),
    [sopData.buyerProfiles]
  );

  const handleOpenNewQuotationModal = () => {
    const seq = String(quotations.length + 1).padStart(3, '0');
    const draftItem: QuotationWaitingListItem = {
      id: `quo-${Date.now()}`,
      quotationNo: `QUO/AHG/${new Date().getFullYear()}/${seq}`,
      orderNature: 'NEW',
      ownerApprovalStatus: 'WAITING_OWNER',
      buyerName: '',
      buyerPhone: '',
      buyerAddress: '',
      brandName: '',
      articleName: '',
      category: 'Gamis',
      estimatedQty: 500,
      colorBreakdown: '',
      bookingLine: 'Line 1',
      unitPrice: 20000,
      estTurunJob: new Date().toISOString().slice(0, 10),
      targetDeliveryDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
      buyerApproval: 'PENDING',
      photoUrl: '',
      detailPhotos: [],
      notes: '',
      cmtAgreement: createDefaultCmtAgreement(),
      updatedAt: new Date().toISOString(),
    };
    setQuotationModal({ item: draftItem, isNew: true, initialView: 'form' });
  };

  const handleSaveQuotationFromModal = async (
    savedItem: QuotationWaitingListItem,
    newBuyerProfile?: CommercialBuyerProfile
  ) => {
    const exists = quotations.some((q) => q.id === savedItem.id);
    const nextQuotations = exists
      ? quotations.map((q) => (q.id === savedItem.id ? savedItem : q))
      : [savedItem, ...quotations];
    const nextBuyers = newBuyerProfile ? [newBuyerProfile, ...buyerProfiles] : buyerProfiles;
    const nextData: GarmentSopStatePayload = {
      ...sopData,
      quotationItems: nextQuotations,
      ...(newBuyerProfile ? { buyerProfiles: nextBuyers } : {}),
    };

    setSopData(nextData);
    setQuotationModal(null);
    setIsSavingQuotation(true);
    try {
      const res = await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextData),
      });
      if (res.ok) {
        window.dispatchEvent(new Event('alhijaz-realtime-event'));
        setSaveNotice(
          savedItem.orderNature === 'NEW' && savedItem.ownerApprovalStatus === 'WAITING_OWNER'
            ? `Quotation ${savedItem.quotationNo} tersimpan & notifikasi ACC dikirim ke Owner!`
            : `Quotation ${savedItem.quotationNo} tersimpan ke database!`
        );
        setTimeout(() => setSaveNotice(null), 3200);
      }
    } catch (err) {
      console.warn('Gagal menyimpan quotation dari Dashboard Marketing:', err);
    } finally {
      setIsSavingQuotation(false);
    }
  };

  const arItems = useMemo(
    () =>
      sopData.arMonitoringItems && sopData.arMonitoringItems.length > 0
        ? sopData.arMonitoringItems
        : createInitialArMonitoringItems(),
    [sopData.arMonitoringItems]
  );

  const pendingBuyerMaterials = useMemo(() => {
    const list: Array<{ orderCode: string; buyerName: string; productName: string; itemCount: number; itemsText: string }> = [];
    const checklists = sopData.preProductionChecklists || {};
    Object.values(checklists).forEach((chk) => {
      const ord = (sopData.orders || []).find((o) => o.id === chk.orderId);
      if (!ord) return;
      const requested = (chk.items || []).filter((it) => {
        const shortage = Math.max(0, (Number(it.qtyNeeded) || 0) - (Number(it.qtyReady) || 0));
        return it.provider === 'Buyer' && Boolean(it.buyerRequestedAt) && !it.isReady && shortage > 0;
      });
      if (requested.length > 0) {
        list.push({
          orderCode: ord.code,
          buyerName: ord.buyerName,
          productName: ord.productName,
          itemCount: requested.length,
          itemsText: requested.map((r) => r.itemName).slice(0, 3).join(', '),
        });
      }
    });
    return list;
  }, [sopData.preProductionChecklists, sopData.orders]);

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

  const totalPoRevenue = useMemo(
    () =>
      (sopData.orders || []).reduce((sum, o) => {
        const fixRec = sopData.commercialFixOrders?.[o.id];
        const price = fixRec?.priceCmtOrSample ?? o.negotiatedPricePerPcs ?? 0;
        return sum + price * (Number(o.estimatedQty) || 0);
      }, 0),
    [sopData.orders, sopData.commercialFixOrders]
  );

  const monthlyTargetRevenue = 150000000;
  const targetAchievementPct = Math.min(100, Math.round((totalPoRevenue / monthlyTargetRevenue) * 100));

  const pipelineStages = useMemo(() => {
    const allOrds = orders || [];
    const countStage = (matcher: (st: string) => boolean) => {
      const matched = allOrds.filter((o) => matcher(String(o.productionStatus || '').toUpperCase()));
      return {
        orders: matched.length,
        pcs: matched.reduce((s, o) => s + (Number(o.totalQty) || 0), 0),
      };
    };
    return [
      { label: 'Sample / Persiapan', ...countStage((s) => !s || s.includes('SAMPLE') || s.includes('WAITING') || s.includes('PPIC') || s.includes('PURCHASING')) },
      { label: 'Cutting', ...countStage((s) => s.includes('CUTTING')) },
      { label: 'Sewing / Jahit', ...countStage((s) => s.includes('SEWING')) },
      { label: 'QC Check', ...countStage((s) => s.includes('QC')) },
      { label: 'Finishing / Iron', ...countStage((s) => s.includes('FINISHING') || s.includes('IRON') || s.includes('FOLDING')) },
      { label: 'Packing', ...countStage((s) => s.includes('PACKING')) },
      { label: 'Selesai / Kirim', ...countStage((s) => s.includes('COMPLETED') || s.includes('DONE') || s.includes('SHIPPED') || s.includes('WAITING_FINAL_PAYMENT')) },
    ];
  }, [orders]);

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
            onClick={handleOpenNewQuotationModal}
            className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4" />
            Buat Quotation
          </button>
        </div>
      </div>

      {/* Notifikasi Otomatis Kekurangan Bahan / Aksesoris dari Buyer */}
      {pendingBuyerMaterials.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="text-xs">
              <div className="font-bold text-blue-950">
                Notifikasi Pra-Produksi: {pendingBuyerMaterials.length} SPK Menunggu Kelengkapan dari Buyer
              </div>
              <div className="text-blue-800 mt-0.5 space-y-0.5">
                {pendingBuyerMaterials.map((m) => (
                  <div key={m.orderCode}>
                    • <b>{m.orderCode}</b> ({m.buyerName} — {m.productName}): <b>{m.itemCount} item</b> kurang ({m.itemsText})
                  </div>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => goTo('pre_production_prep')}
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Buka Pra-Produksi →
          </button>
        </div>
      )}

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

      {/* Target Bulanan & Pipeline Status Produksi (Sesuai Flowchart Gambar 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Target / Bulan */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2A1810] uppercase tracking-wider">Target / Bulan Marketing</span>
            <span className="px-2 py-0.5 rounded-md bg-[#FDF6F0] text-[#C85A28] border border-[#EED2C0] text-xs font-black">
              {targetAchievementPct}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-xl font-black font-mono text-[#2A1810] block">{formatRupiah(totalPoRevenue)}</span>
              <span className="text-[11px] text-slate-500">
                dari target {formatRupiah(monthlyTargetRevenue)} &bull; <b>{totalPoQty.toLocaleString('id-ID')} pcs</b>
              </span>
            </div>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2A1810] to-[#C85A28]"
              style={{ width: `${targetAchievementPct}%` }}
            />
          </div>
        </div>

        {/* Order Status Pipeline Produksi */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2A1810] uppercase tracking-wider">
              Order Status Pipeline Produksi
            </span>
            <button
              type="button"
              onClick={() => goTo('mkt_tracking_calendar')}
              className="text-xs font-semibold text-[#C85A28] hover:underline cursor-pointer"
            >
              Kalender Deadline &amp; Tracking →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {pipelineStages.map((st) => (
              <div key={st.label} className="p-2 rounded-xl border border-slate-200 bg-[#FAF8F5] text-center">
                <span className="text-[10px] font-semibold text-slate-500 block truncate" title={st.label}>
                  {st.label}
                </span>
                <span className="text-sm font-black font-mono text-[#2A1810] block mt-0.5">
                  {st.pcs.toLocaleString('id-ID')} <span className="text-[10px] font-normal text-slate-500">pcs</span>
                </span>
                <span className="text-[10px] text-slate-400">{st.orders} PO</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Shortcut Alur Gerbang Marketing */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-1">Alur Cepat:</span>
          {[
            { label: '1. Master Buyer & Brand', tab: 'mkt_buyer_brand', icon: Users },
            { label: '2. Quotation / Waiting List', tab: 'mkt_quotation', icon: ClipboardList },
            { label: '3. PO / Fix Order (Matrix)', tab: 'mkt_po_fix_order', icon: FileText },
            { label: '4. List Sampel', tab: 'om_sample_list', icon: Scissors },
            { label: '5. Booking List', tab: 'om_booking_list', icon: Calendar },
            { label: '6. Order List', tab: 'om_order_list', icon: ShoppingBag },
            { label: '7. Order Tracking & Delivery', tab: 'mkt_tracking_calendar', icon: Calendar },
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

      {saveNotice && (
        <div className="fixed bottom-5 right-5 z-[900] bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {quotationModal && (
        <QuotationCmtModal
          initialItem={quotationModal.item}
          isNew={quotationModal.isNew}
          buyerProfiles={buyerProfiles}
          initialView={quotationModal.initialView}
          isSaving={isSavingQuotation}
          onClose={() => setQuotationModal(null)}
          onSave={handleSaveQuotationFromModal}
        />
      )}
    </div>
  );
};
