'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  TrendingUp,
  Calendar,
  ClipboardList,
  FileSignature,
  Users,
  CreditCard,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  ArrowRightCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Camera,
} from 'lucide-react';
import {
  GarmentSopOrder,
  GarmentSopStatePayload,
  INITIAL_GARMENT_SOP_DATA,
} from '@/lib/garmentSopTypes';
import {
  BUYER_ORDER_CATEGORY_OPTIONS,
  BuyerOrderCategory,
  CommercialBrandMaster,
  CommercialBuyerProfile,
  CommercialSupplierProfile,
  computeArSummary,
  createInitialArMonitoringItems,
  createInitialQuotationItems,
  CustomerArMonitoringItem,
  QuotationApprovalStatus,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import {
  CommercialFixOrderRecord,
  createInitialCommercialFixOrder,
} from '@/lib/commercialFixOrderTypes';
import { CommercialFixOrderView } from '@/components/production/CommercialFixOrderView';
import { CommercialMasterDatabaseView } from '@/components/production/CommercialMasterDatabaseView';
import { formatRupiah } from '@/lib/utils';

export type MarketingHubSubTab =
  | 'tracking_calendar'
  | 'quotation'
  | 'po_fix_order'
  | 'buyer_brand'
  | 'ar_pnl';

interface MarketingSalesHubViewProps {
  initialSubTab?: MarketingHubSubTab;
}

export const MarketingSalesHubView: React.FC<MarketingSalesHubViewProps> = ({
  initialSubTab = 'tracking_calendar',
}) => {
  const [subTab, setSubTab] = useState<MarketingHubSubTab>(initialSubTab);
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(INITIAL_GARMENT_SOP_DATA);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    INITIAL_GARMENT_SOP_DATA.orders[0]?.id || ''
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [quotations, setQuotations] = useState<QuotationWaitingListItem[]>(() =>
    createInitialQuotationItems()
  );
  const [quoDirty, setQuoDirty] = useState(false);

  const lastLocalMutationAtRef = useRef<number>(0);
  const isSavingRef = useRef<boolean>(false);

  useEffect(() => {
    let mounted = true;
    const fetchLatestSop = () => {
      if (isSavingRef.current) return;
      const startedAt = Date.now();
      fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!mounted || !json?.success || !json?.data) return;
          if (lastLocalMutationAtRef.current > startedAt || isSavingRef.current) return;
          const data: GarmentSopStatePayload = json.data;
          setSopData(data);
          if (data.quotationItems && data.quotationItems.length > 0) {
            setQuotations(data.quotationItems);
          }
          if (data.orders?.length > 0) {
            setSelectedOrderId((prev) =>
              data.orders.some((o) => o.id === prev) ? prev : data.orders[0].id
            );
          }
        })
        .catch((err) => console.warn('Gagal memuat data Marketing Hub:', err))
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    };

    fetchLatestSop();
    const handleRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.type === 'GARMENT_SOP_UPDATE' || detail.type === 'DB_MUTATED') {
        fetchLatestSop();
      }
    };
    window.addEventListener('alhijaz-realtime-event', handleRealtime);
    return () => {
      mounted = false;
      window.removeEventListener('alhijaz-realtime-event', handleRealtime);
    };
  }, []);

  const persistSopData = async (nextData: GarmentSopStatePayload, noticeText?: string) => {
    lastLocalMutationAtRef.current = Date.now();
    isSavingRef.current = true;
    setSopData(nextData);
    setIsSaving(true);
    try {
      const res = await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextData),
      });
      if (res.ok) {
        setSaveNotice(noticeText || 'Tersimpan otomatis ke database Al Hijaz');
        setTimeout(() => setSaveNotice(null), 2800);
      }
    } catch (err) {
      console.warn('Gagal sinkronisasi Marketing Hub:', err);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const selectedOrder = useMemo(
    () => sopData.orders.find((o) => o.id === selectedOrderId) || sopData.orders[0],
    [sopData.orders, selectedOrderId]
  );

  const arItems = useMemo(
    () =>
      sopData.arMonitoringItems && sopData.arMonitoringItems.length > 0
        ? sopData.arMonitoringItems
        : createInitialArMonitoringItems(),
    [sopData.arMonitoringItems]
  );

  const arSummary = useMemo(() => computeArSummary(arItems), [arItems]);

  // Pipeline counts per order (Cutting / Sewing / Finishing / Iron / Folding / Packing / Selesai)
  const orderPipelines = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return sopData.orders.map((ord) => {
      const cut = sopData.praCuttingChecks?.find((c) => c.orderId === ord.id)?.cuttingOutputQty || 0;
      const sew = (sopData.hourlyLogs || [])
        .filter((l) => l.orderId === ord.id)
        .reduce((s, l) => s + (Number(l.actualQty) || 0), 0);
      const fin = sopData.finishingPackings?.find((f) => f.orderId === ord.id);
      const trim = fin?.buangBenangQty || 0;
      const iron = fin?.setrikaQty || 0;
      const fold = fin?.lipatPlastikQty || 0;
      const pack = fin?.cmtSacks?.length || fin?.packingResults?.length || 0;
      const selesai = fin?.readyForShipment ? fold : 0;

      const fixRec = sopData.commercialFixOrders?.[ord.id];
      const targetDelivery = fixRec?.deliveryDate || fixRec?.exFactoryDate || ord.dueDate;
      const diffDays = targetDelivery
        ? Math.ceil(
            (new Date(`${targetDelivery}T00:00:00`).getTime() -
              new Date(`${todayIso}T00:00:00`).getTime()) /
              86400000
          )
        : 99;

      const pricePerPcs = fixRec?.priceCmtOrSample || ord.negotiatedPricePerPcs || 0;
      const qty = ord.estimatedQty || 0;
      const poValue = pricePerPcs * qty;
      const estHppTotal = (ord.hppPerPcs || 0) * qty;
      const estProfit = poValue - estHppTotal;
      const marginPct = poValue > 0 ? Math.round((estProfit / poValue) * 100) : 0;

      return {
        order: ord,
        fixRec,
        targetDelivery,
        diffDays,
        cut,
        sew,
        trim,
        iron,
        fold,
        pack,
        selesai,
        poValue,
        estHppTotal,
        estProfit,
        marginPct,
      };
    });
  }, [sopData]);

  const totalActivePoValue = useMemo(
    () => orderPipelines.reduce((s, p) => s + p.poValue, 0),
    [orderPipelines]
  );

  const handleAddQuotation = () => {
    const seq = String(quotations.length + 1).padStart(3, '0');
    const created: QuotationWaitingListItem = {
      id: `quo-${Date.now()}`,
      quotationNo: `QUO/AHG/${new Date().getFullYear()}/${seq}`,
      buyerName: 'Buyer Baru',
      brandName: '',
      articleName: 'Artikel Baru',
      category: 'Gamis',
      estimatedQty: 500,
      colorBreakdown: '',
      bookingLine: 'Line 1',
      unitPrice: 20000,
      targetDeliveryDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
      buyerApproval: 'PENDING',
      photoUrl: '',
      notes: '',
      updatedAt: new Date().toISOString(),
    };
    setQuotations((p) => [created, ...p]);
    setQuoDirty(true);
  };

  const handleConvertQuotationToPo = (q: QuotationWaitingListItem) => {
    const newId = `sop-ord-${Date.now()}`;
    const newPoCode = `PO-AHG-${new Date().getFullYear()}-${String(sopData.orders.length + 1).padStart(3, '0')}`;
    const newOrder: GarmentSopOrder = {
      id: newId,
      code: newPoCode,
      buyerName: q.buyerName,
      productName: q.articleName,
      orderCategory: 'NEW',
      businessModel: 'CMT',
      estimatedQty: q.estimatedQty || 500,
      dueDate: q.targetDeliveryDate || new Date().toISOString().slice(0, 10),
      estManPower: 12,
      estTargetPerDay: 200,
      hppPerPcs: Math.round((q.unitPrice || 0) * 0.75),
      minPricePerPcs: Math.round((q.unitPrice || 0) * 0.9),
      normalPricePerPcs: q.unitPrice || 0,
      negotiatedPricePerPcs: q.unitPrice || 0,
      status: 'APPROVED_TO_PPIC',
      cmtAgreementNo: q.quotationNo,
      cmtNotes: `Konversi dari Quotation ${q.quotationNo}. Warna: ${q.colorBreakdown}. ${q.notes}`,
      buyerFabricReceived: false,
      buyerAccessoriesReceived: false,
      ppicScheduledDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };

    const newFixRec: CommercialFixOrderRecord = {
      ...createInitialCommercialFixOrder(newOrder),
      brandName: q.brandName || q.buyerName,
      category: q.category === 'One set' ? 'One set' : (q.category as CommercialFixOrderRecord['category']),
      offerStatus: 'PENAWARAN_FIX',
    };

    const newAr: CustomerArMonitoringItem = {
      id: `ar-${Date.now()}`,
      codePo: newPoCode,
      buyerName: q.buyerName,
      brandName: q.brandName || q.buyerName,
      invoiceNumber: `INV/AHG/${new Date().getFullYear()}/${String(arItems.length + 1).padStart(3, '0')}`,
      totalInvoice: (q.estimatedQty || 0) * (q.unitPrice || 0),
      paidDp: 0,
      dueDate: q.targetDeliveryDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      collectionTargetDate: q.targetDeliveryDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      notes: `Otomatis dari Quotation ${q.quotationNo}`,
      updatedAt: new Date().toISOString(),
    };

    const updatedQuotations = quotations.map((item) =>
      item.id === q.id
        ? { ...item, buyerApproval: 'APPROVED' as QuotationApprovalStatus, convertedToPoCode: newPoCode }
        : item
    );
    setQuotations(updatedQuotations);
    setQuoDirty(false);
    setSelectedOrderId(newId);

    persistSopData(
      {
        ...sopData,
        orders: [newOrder, ...sopData.orders],
        commercialFixOrders: {
          ...(sopData.commercialFixOrders || {}),
          [newId]: newFixRec,
        },
        arMonitoringItems: [newAr, ...arItems],
        quotationItems: updatedQuotations,
      },
      `Quotation ${q.quotationNo} dikonversi menjadi Fix Order ${newPoCode}!`
    );
    setSubTab('po_fix_order');
  };

  return (
    <div className="space-y-4 pb-10">
      {/* HERO HEADER GERBANG MARKETING & SALES */}
      <div className="rounded-3xl bg-gradient-to-br from-[#2A1810] via-[#3A2217] to-[#1D100A] text-white p-5 sm:p-6 shadow-xl border border-[#543426]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-orange-600 text-white text-[11px] font-bold">
                GERBANG AWAL ERP • MARKETING &amp; SALES
              </span>
              {saveNotice && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">
                  {saveNotice}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Command Center Sales, PO, Tracking &amp; Pembayaran Buyer
            </h1>
            <p className="text-xs sm:text-sm text-orange-100/80">
              Pintu masuk utama seluruh order: Quotation → Fix Order (Matrix Warna×Size) → Master Buyer &amp; Brand → Order Tracking &amp; AR.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 text-xs">
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <span className="text-[11px] text-orange-200/80 block">PO Aktif</span>
              <span className="text-base font-extrabold">{sopData.orders.length} PO</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <span className="text-[11px] text-orange-200/80 block">Nilai Order Aktif</span>
              <span className="text-sm font-extrabold text-emerald-300">{formatRupiah(totalActivePoValue)}</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <span className="text-[11px] text-orange-200/80 block">Quotation</span>
              <span className="text-base font-extrabold text-amber-300">{quotations.length} List</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <span className="text-[11px] text-orange-200/80 block">AR Overdue</span>
              <span className={`text-sm font-extrabold ${arSummary.overdue > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
                {formatRupiah(arSummary.overdue)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SUB-NAVIGATION */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
        {[
          { id: 'tracking_calendar', label: '1. Order Tracking & Delivery Calendar', icon: Calendar },
          { id: 'quotation', label: '2. Quotation / Waiting List', icon: ClipboardList },
          { id: 'po_fix_order', label: '3. PO / Fix Order (Matrix)', icon: FileSignature },
          { id: 'buyer_brand', label: '4. Master Buyer & Brand', icon: Users },
          { id: 'ar_pnl', label: '5. Monitoring AR & P&L PO', icon: CreditCard },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as MarketingHubSubTab)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
          Memuat data gerbang Marketing &amp; Sales...
        </div>
      ) : (
        <>
          {/* 1. ORDER TRACKING PIPELINE & DELIVERY CALENDAR */}
          {subTab === 'tracking_calendar' && (
            <div className="space-y-4 text-xs">
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      Order Tracking Pipeline (Real-Time Pabrik)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Pantau posisi setiap PO dari Cutting, Sewing, Finishing, Iron, Folding, Packing hingga Selesai.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="p-2.5 text-left">PO / Artikel</th>
                        <th className="p-2.5 text-left">Buyer</th>
                        <th className="p-2.5 text-right">Qty PO</th>
                        <th className="p-2.5 text-right">Cutting</th>
                        <th className="p-2.5 text-right">Sewing</th>
                        <th className="p-2.5 text-right">Finishing/Trim</th>
                        <th className="p-2.5 text-right">Iron</th>
                        <th className="p-2.5 text-right">Folding</th>
                        <th className="p-2.5 text-right">Packing (Karung)</th>
                        <th className="p-2.5 text-center">Status Kirim</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orderPipelines.map((p) => (
                        <tr
                          key={p.order.id}
                          onClick={() => {
                            setSelectedOrderId(p.order.id);
                            setSubTab('po_fix_order');
                          }}
                          className="hover:bg-orange-50/40 cursor-pointer"
                        >
                          <td className="p-2.5">
                            <div className="font-mono font-bold text-slate-900">{p.order.code}</div>
                            <div className="text-[11px] text-slate-500">{p.order.productName}</div>
                          </td>
                          <td className="p-2.5 font-semibold text-slate-700">{p.order.buyerName}</td>
                          <td className="p-2.5 text-right font-mono font-bold">{p.order.estimatedQty.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono">{p.cut.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono">{p.sew.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono">{p.trim.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono">{p.iron.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono">{p.fold.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono">{p.pack.toLocaleString('id-ID')} Krg</td>
                          <td className="p-2.5 text-center">
                            {p.selesai > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                                Selesai ({p.selesai} Pcs)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                                Proses
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Delivery Schedule Calendar & Notifications */}
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-orange-600" />
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Kalender Jadwal Pengiriman &amp; Notifikasi Deadline
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {orderPipelines
                    .slice()
                    .sort((a, b) => a.diffDays - b.diffDays)
                    .map((p) => {
                      const isOverdue = p.diffDays < 0 && p.selesai === 0;
                      const isUrgent = p.diffDays >= 0 && p.diffDays <= 5 && p.selesai === 0;
                      return (
                        <div
                          key={p.order.id}
                          className={`p-3.5 rounded-2xl border space-y-1.5 ${
                            isOverdue
                              ? 'bg-rose-50 border-rose-200'
                              : isUrgent
                                ? 'bg-amber-50 border-amber-200'
                                : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-900">{p.order.code}</span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                p.selesai > 0
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : isOverdue
                                    ? 'bg-rose-600 text-white'
                                    : isUrgent
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {p.selesai > 0 ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" /> Siap Kirim
                                </>
                              ) : isOverdue ? (
                                <>
                                  <AlertTriangle className="h-3 w-3" /> Telat {Math.abs(p.diffDays)} Hari
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3" /> H-{p.diffDays}
                                </>
                              )}
                            </span>
                          </div>
                          <div className="font-semibold text-slate-800">{p.order.productName}</div>
                          <div className="text-[11px] text-slate-600">
                            Buyer: <b>{p.order.buyerName}</b> &bull; Qty: <b>{p.order.estimatedQty.toLocaleString('id-ID')} Pcs</b>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Target Delivery: <b>{p.targetDelivery || '-'}</b>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* 2. QUOTATION / WAITING LIST */}
          {subTab === 'quotation' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Quotation &amp; Waiting List (Pra-PO)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Catat penawaran harga, booking line, qty per warna, foto referensi, &amp; konversi 1 klik menjadi PO / Fix Order saat Buyer ACC.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddQuotation}
                    className="h-9 px-3.5 rounded-xl bg-[#2A1810] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Quotation
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      persistSopData({ ...sopData, quotationItems: quotations }, 'Quotation / Waiting List tersimpan!');
                      setQuoDirty(false);
                    }}
                    className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    <span>{quoDirty ? 'Simpan Quotation' : 'Tersimpan'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {quotations.map((q) => (
                  <div key={q.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">No. Quotation</label>
                        <input
                          type="text"
                          value={q.quotationNo}
                          onChange={(e) => {
                            setQuotations((p) => p.map((x) => (x.id === q.id ? { ...x, quotationNo: e.target.value } : x)));
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Buyer</label>
                        <input
                          type="text"
                          value={q.buyerName}
                          onChange={(e) => {
                            setQuotations((p) => p.map((x) => (x.id === q.id ? { ...x, buyerName: e.target.value } : x)));
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Brand</label>
                        <input
                          type="text"
                          value={q.brandName}
                          onChange={(e) => {
                            setQuotations((p) => p.map((x) => (x.id === q.id ? { ...x, brandName: e.target.value } : x)));
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Artikel / Produk</label>
                        <input
                          type="text"
                          value={q.articleName}
                          onChange={(e) => {
                            setQuotations((p) => p.map((x) => (x.id === q.id ? { ...x, articleName: e.target.value } : x)));
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Kategori</label>
                        <select
                          value={q.category}
                          onChange={(e) => {
                            setQuotations((p) =>
                              p.map((x) => (x.id === q.id ? { ...x, category: e.target.value as BuyerOrderCategory } : x))
                            );
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        >
                          {BUYER_ORDER_CATEGORY_OPTIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Status Approval Buyer</label>
                        <select
                          value={q.buyerApproval}
                          onChange={(e) => {
                            setQuotations((p) =>
                              p.map((x) =>
                                x.id === q.id ? { ...x, buyerApproval: e.target.value as QuotationApprovalStatus } : x
                              )
                            );
                            setQuoDirty(true);
                          }}
                          className={`w-full h-8 px-2 rounded-lg border font-bold ${
                            q.buyerApproval === 'APPROVED'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              : q.buyerApproval === 'REJECTED'
                                ? 'bg-rose-50 border-rose-300 text-rose-700'
                                : 'bg-amber-50 border-amber-300 text-amber-800'
                          }`}
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="APPROVED">APPROVED (ACC)</option>
                          <option value="REVISION">REVISI</option>
                          <option value="REJECTED">BATAL</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Est. Qty (Pcs)</label>
                        <input
                          type="number"
                          value={q.estimatedQty}
                          onChange={(e) => {
                            setQuotations((p) =>
                              p.map((x) => (x.id === q.id ? { ...x, estimatedQty: Number(e.target.value) || 0 } : x))
                            );
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Harga Penawaran (Rp/Pcs)</label>
                        <input
                          type="number"
                          value={q.unitPrice}
                          onChange={(e) => {
                            setQuotations((p) =>
                              p.map((x) => (x.id === q.id ? { ...x, unitPrice: Number(e.target.value) || 0 } : x))
                            );
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Booking Line</label>
                        <input
                          type="text"
                          value={q.bookingLine}
                          onChange={(e) => {
                            setQuotations((p) => p.map((x) => (x.id === q.id ? { ...x, bookingLine: e.target.value } : x)));
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Target Kirim</label>
                        <input
                          type="date"
                          value={q.targetDeliveryDate}
                          onChange={(e) => {
                            setQuotations((p) =>
                              p.map((x) => (x.id === q.id ? { ...x, targetDeliveryDate: e.target.value } : x))
                            );
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Rincian Warna &amp; Qty</label>
                        <input
                          type="text"
                          placeholder="Black (300), Navy (200)..."
                          value={q.colorBreakdown}
                          onChange={(e) => {
                            setQuotations((p) =>
                              p.map((x) => (x.id === q.id ? { ...x, colorBreakdown: e.target.value } : x))
                            );
                            setQuoDirty(true);
                          }}
                          className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      <div className="flex items-center gap-2">
                        <label className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white font-semibold flex items-center gap-1 cursor-pointer">
                          <Camera className="h-3.5 w-3.5 text-slate-500" />
                          <span>{q.photoUrl ? 'Ganti Foto' : 'Upload Foto Referensi'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                setQuotations((p) =>
                                  p.map((x) => (x.id === q.id ? { ...x, photoUrl: String(reader.result || '') } : x))
                                );
                                setQuoDirty(true);
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                        {q.photoUrl && (
                          <span className="text-[11px] text-emerald-700 font-semibold">Foto terlampir</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {q.convertedToPoCode ? (
                          <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold">
                            Sudah Jadi PO: {q.convertedToPoCode}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConvertQuotationToPo(q)}
                            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <ArrowRightCircle className="h-3.5 w-3.5" />
                            <span>Konversi ke PO / Fix Order</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setQuotations((p) => p.filter((x) => x.id !== q.id));
                            setQuoDirty(true);
                          }}
                          className="h-8 px-2.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. PO / FIX ORDER */}
          {subTab === 'po_fix_order' && selectedOrder && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700">Pilih PO / SPK Aktif:</span>
                  <select
                    value={selectedOrder.id}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-900"
                  >
                    {sopData.orders.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        [{ord.businessModel}] {ord.code} — {ord.productName} ({ord.buyerName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <CommercialFixOrderView
                selectedOrder={selectedOrder}
                record={sopData.commercialFixOrders?.[selectedOrder.id]}
                isSaving={isSaving}
                onSaveRecord={(nextRec, notice) =>
                  persistSopData(
                    {
                      ...sopData,
                      commercialFixOrders: {
                        ...(sopData.commercialFixOrders || {}),
                        [selectedOrder.id]: nextRec,
                      },
                    },
                    notice
                  )
                }
              />
            </div>
          )}

          {/* 4. MASTER BUYER & BRAND */}
          {subTab === 'buyer_brand' && (
            <CommercialMasterDatabaseView
              buyerProfiles={sopData.buyerProfiles}
              brandMasters={sopData.brandMasters}
              supplierProfiles={sopData.supplierProfiles}
              arMonitoringItems={sopData.arMonitoringItems}
              isSaving={isSaving}
              initialSubTab="buyer"
              onSaveMaster={(
                nextBuyers: CommercialBuyerProfile[],
                nextSuppliers: CommercialSupplierProfile[],
                notice?: string,
                nextBrands?: CommercialBrandMaster[],
                nextAr?: CustomerArMonitoringItem[]
              ) =>
                persistSopData(
                  {
                    ...sopData,
                    buyerProfiles: nextBuyers,
                    supplierProfiles: nextSuppliers,
                    ...(nextBrands !== undefined ? { brandMasters: nextBrands } : {}),
                    ...(nextAr !== undefined ? { arMonitoringItems: nextAr } : {}),
                  },
                  notice
                )
              }
            />
          )}

          {/* 5. MONITORING AR & HISTORI P&L PER PO */}
          {subTab === 'ar_pnl' && (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-orange-600" />
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      Histori Transaksi Customer &amp; Estimasi P&amp;L per PO
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Perbandingan Nilai Kontrak PO vs Estimasi HPP &amp; Margin Laba per PO / Customer.
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="p-2.5 text-left">Code PO</th>
                        <th className="p-2.5 text-left">Buyer / Artikel</th>
                        <th className="p-2.5 text-right">Qty</th>
                        <th className="p-2.5 text-right">Nilai PO</th>
                        <th className="p-2.5 text-right">Est. HPP Total</th>
                        <th className="p-2.5 text-right">Est. Profit</th>
                        <th className="p-2.5 text-right">Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orderPipelines.map((p) => (
                        <tr key={p.order.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-slate-900">{p.order.code}</td>
                          <td className="p-2.5">
                            <div className="font-semibold text-slate-800">{p.order.buyerName}</div>
                            <div className="text-[11px] text-slate-500">{p.order.productName}</div>
                          </td>
                          <td className="p-2.5 text-right font-mono">{p.order.estimatedQty.toLocaleString('id-ID')}</td>
                          <td className="p-2.5 text-right font-mono font-bold">{formatRupiah(p.poValue)}</td>
                          <td className="p-2.5 text-right font-mono text-slate-600">{formatRupiah(p.estHppTotal)}</td>
                          <td className={`p-2.5 text-right font-mono font-bold ${p.estProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {formatRupiah(p.estProfit)}
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold">{p.marginPct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <CommercialMasterDatabaseView
                buyerProfiles={sopData.buyerProfiles}
                brandMasters={sopData.brandMasters}
                supplierProfiles={sopData.supplierProfiles}
                arMonitoringItems={sopData.arMonitoringItems}
                isSaving={isSaving}
                initialSubTab="ar_monitoring"
                onSaveMaster={(
                  nextBuyers: CommercialBuyerProfile[],
                  nextSuppliers: CommercialSupplierProfile[],
                  notice?: string,
                  nextBrands?: CommercialBrandMaster[],
                  nextAr?: CustomerArMonitoringItem[]
                ) =>
                  persistSopData(
                    {
                      ...sopData,
                      buyerProfiles: nextBuyers,
                      supplierProfiles: nextSuppliers,
                      ...(nextBrands !== undefined ? { brandMasters: nextBrands } : {}),
                      ...(nextAr !== undefined ? { arMonitoringItems: nextAr } : {}),
                    },
                    notice
                  )
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};
