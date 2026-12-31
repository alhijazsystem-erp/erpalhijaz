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
  FileText,
  Edit3,
  Search,
} from 'lucide-react';
import {
  GarmentSopOrder,
  GarmentSopStatePayload,
  INITIAL_GARMENT_SOP_DATA,
  SampleEngineeringRecord,
} from '@/lib/garmentSopTypes';
import {
  CommercialBrandMaster,
  CommercialBuyerProfile,
  CommercialSupplierProfile,
  computeArSummary,
  createDefaultCmtAgreement,
  createInitialArMonitoringItems,
  createInitialBuyerProfiles,
  createInitialQuotationItems,
  CustomerArMonitoringItem,
  QuotationApprovalStatus,
  QuotationWaitingListItem,
} from '@/lib/commercialMasterTypes';
import {
  CommercialFixOrderRecord,
  createInitialCommercialFixOrder,
} from '@/lib/commercialFixOrderTypes';
import { CommercialMasterDatabaseView } from '@/components/production/CommercialMasterDatabaseView';
import { QuotationCmtModal } from '@/components/marketing/QuotationCmtModal';
import { FixOrderModal } from '@/components/marketing/FixOrderModal';
import { formatRupiah } from '@/lib/utils';

export type MarketingHubSubTab =
  | 'tracking_calendar'
  | 'quotation'
  | 'po_fix_order'
  | 'buyer_brand'
  | 'ar_pnl';

interface MarketingSalesHubViewProps {
  initialSubTab?: MarketingHubSubTab;
  currentRole?: string;
  onJumpToPoTab?: () => void;
}

export const MarketingSalesHubView: React.FC<MarketingSalesHubViewProps> = ({
  initialSubTab = 'tracking_calendar',
  currentRole = '',
  onJumpToPoTab,
}) => {
  const isOwnerOnly = (currentRole || '').toLowerCase() === 'owner';
  const [subTab, setSubTab] = useState<MarketingHubSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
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
  const [quotationModal, setQuotationModal] = useState<{
    item: QuotationWaitingListItem;
    isNew: boolean;
    initialView: 'form' | 'preview';
  } | null>(null);
  const [quotationSearch, setQuotationSearch] = useState('');
  const [quotationStatusFilter, setQuotationStatusFilter] = useState<
    'ALL' | 'WAITING_OWNER' | 'APPROVED_OWNER' | 'REVISE_PRICE_OWNER' | 'REJECTED_OWNER' | 'CONVERTED_PO'
  >('ALL');
  const [poSearch, setPoSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState<'ALL' | 'DRAFT' | 'LOCKED'>('ALL');
  const [trackingSearch, setTrackingSearch] = useState('');
  const [trackingStatusFilter, setTrackingStatusFilter] = useState<'ALL' | 'PROSES' | 'SELESAI'>('ALL');
  const [arPnlSearch, setArPnlSearch] = useState('');
  const [arPnlMarginFilter, setArPnlMarginFilter] = useState<'ALL' | 'PROFIT' | 'LOSS'>('ALL');
  const [fixOrderModal, setFixOrderModal] = useState<{
    orderId: string;
    initialTab: 1 | 2 | 3 | 4 | 5 | 6;
  } | null>(null);

  const filteredOrders = useMemo(() => {
    const qLower = poSearch.trim().toLowerCase();
    return sopData.orders.filter((ord) => {
      const fixRec = sopData.commercialFixOrders?.[ord.id];
      const isLocked = fixRec?.offerStatus === 'PENAWARAN_FIX';
      if (poStatusFilter === 'LOCKED' && !isLocked) return false;
      if (poStatusFilter === 'DRAFT' && isLocked) return false;
      if (!qLower) return true;
      return (
        (ord.code || '').toLowerCase().includes(qLower) ||
        (ord.buyerName || '').toLowerCase().includes(qLower) ||
        (ord.productName || '').toLowerCase().includes(qLower) ||
        (fixRec?.quotationRefNo || '').toLowerCase().includes(qLower)
      );
    });
  }, [sopData.orders, sopData.commercialFixOrders, poSearch, poStatusFilter]);

  const filteredQuotations = useMemo(() => {
    const qLower = quotationSearch.trim().toLowerCase();
    return quotations.filter((q) => {
      const ownerSt =
        q.ownerApprovalStatus ||
        ((q.orderNature || 'NEW') === 'REPEAT' ? 'APPROVED_OWNER' : 'WAITING_OWNER');
      if (quotationStatusFilter === 'CONVERTED_PO' && !q.convertedToPoCode) return false;
      if (
        quotationStatusFilter !== 'ALL' &&
        quotationStatusFilter !== 'CONVERTED_PO' &&
        ownerSt !== quotationStatusFilter
      ) {
        return false;
      }
      if (!qLower) return true;
      return (
        (q.quotationNo || '').toLowerCase().includes(qLower) ||
        (q.buyerName || '').toLowerCase().includes(qLower) ||
        (q.brandName || '').toLowerCase().includes(qLower) ||
        (q.articleName || '').toLowerCase().includes(qLower) ||
        (q.bookingLine || '').toLowerCase().includes(qLower)
      );
    });
  }, [quotations, quotationSearch, quotationStatusFilter]);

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

  const filteredTrackingPipelines = useMemo(() => {
    const qLower = trackingSearch.trim().toLowerCase();
    return orderPipelines.filter((p) => {
      if (trackingStatusFilter === 'SELESAI' && p.selesai <= 0) return false;
      if (trackingStatusFilter === 'PROSES' && p.selesai > 0) return false;
      if (!qLower) return true;
      return (
        (p.order.code || '').toLowerCase().includes(qLower) ||
        (p.order.buyerName || '').toLowerCase().includes(qLower) ||
        (p.order.productName || '').toLowerCase().includes(qLower) ||
        (p.fixRec?.brandName || '').toLowerCase().includes(qLower)
      );
    });
  }, [orderPipelines, trackingSearch, trackingStatusFilter]);

  const filteredArPnlOrders = useMemo(() => {
    const qLower = arPnlSearch.trim().toLowerCase();
    return orderPipelines.filter((p) => {
      if (arPnlMarginFilter === 'PROFIT' && p.estProfit < 0) return false;
      if (arPnlMarginFilter === 'LOSS' && p.estProfit >= 0) return false;
      if (!qLower) return true;
      return (
        (p.order.code || '').toLowerCase().includes(qLower) ||
        (p.order.buyerName || '').toLowerCase().includes(qLower) ||
        (p.order.productName || '').toLowerCase().includes(qLower) ||
        (p.fixRec?.brandName || '').toLowerCase().includes(qLower)
      );
    });
  }, [orderPipelines, arPnlSearch, arPnlMarginFilter]);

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

  const handleSaveQuotationFromModal = (
    savedItem: QuotationWaitingListItem,
    newBuyerProfile?: CommercialBuyerProfile
  ) => {
    const exists = quotations.some((q) => q.id === savedItem.id);
    const nextQuotations = exists
      ? quotations.map((q) => (q.id === savedItem.id ? savedItem : q))
      : [savedItem, ...quotations];
    const nextBuyers = newBuyerProfile ? [newBuyerProfile, ...buyerProfiles] : buyerProfiles;

    setQuotations(nextQuotations);
    setQuotationModal(null);
    persistSopData(
      {
        ...sopData,
        quotationItems: nextQuotations,
        ...(newBuyerProfile ? { buyerProfiles: nextBuyers } : {}),
      },
      savedItem.orderNature === 'NEW' && savedItem.ownerApprovalStatus === 'WAITING_OWNER'
        ? `Quotation ${savedItem.quotationNo} tersimpan & notifikasi ACC dikirim ke Dashboard Owner!`
        : `Quotation ${savedItem.quotationNo} tersimpan ke database!`
    );
  };

  const handleRequestOwnerApproval = (q: QuotationWaitingListItem) => {
    const nextQuotations = quotations.map((item) =>
      item.id === q.id
        ? { ...item, ownerApprovalStatus: 'WAITING_OWNER' as const, updatedAt: new Date().toISOString() }
        : item
    );
    setQuotations(nextQuotations);
    persistSopData(
      { ...sopData, quotationItems: nextQuotations },
      `Permintaan ACC Quotation ${q.quotationNo} dikirim ke Dashboard Owner!`
    );
  };

  const handleBuyerAcceptRevisedPrice = (q: QuotationWaitingListItem) => {
    const agreedPrice = Number(q.ownerRevisedPrice) || Number(q.unitPrice) || 0;
    const nowIso = new Date().toISOString();
    const nextRev = (q.revisionNo || 1) + 1;
    const nextQuotations = quotations.map((item) =>
      item.id === q.id
        ? {
            ...item,
            unitPrice: agreedPrice,
            ownerApprovalStatus: 'WAITING_OWNER' as const,
            buyerApproval: 'APPROVED' as QuotationApprovalStatus,
            revisionNo: nextRev,
            revisionReason: `Buyer DEAL harga revisi Owner (${formatRupiah(agreedPrice)}/pcs)`,
            revisionHistory: [
              ...(item.revisionHistory || []),
              {
                rev: nextRev,
                date: nowIso,
                unitPrice: agreedPrice,
                estimatedQty: item.estimatedQty,
                note: `Buyer setuju harga revisi Owner (${formatRupiah(agreedPrice)}/pcs)`,
              },
            ],
            updatedAt: nowIso,
          }
        : item
    );
    setQuotations(nextQuotations);
    persistSopData(
      { ...sopData, quotationItems: nextQuotations },
      `Buyer DEAL ${formatRupiah(agreedPrice)}/pcs untuk ${q.quotationNo}! Notifikasi dikirim ke Owner untuk ACC & masuk Fix Order.`
    );
  };

  const handleOwnerQuickDecision = (
    q: QuotationWaitingListItem,
    decision: 'APPROVED_OWNER' | 'REJECTED_OWNER'
  ) => {
    const nextQuotations = quotations.map((item) =>
      item.id === q.id
        ? {
            ...item,
            ownerApprovalStatus: decision,
            buyerApproval: decision === 'APPROVED_OWNER' ? ('APPROVED' as const) : ('REJECTED' as const),
            ownerReviewedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : item
    );
    setQuotations(nextQuotations);
    persistSopData(
      { ...sopData, quotationItems: nextQuotations },
      decision === 'APPROVED_OWNER'
        ? `Quotation ${q.quotationNo} DI-ACC Owner! Tombol Konversi ke PO sekarang aktif.`
        : `Quotation ${q.quotationNo} DITOLAK oleh Owner.`
    );
  };

  const handleConvertQuotationToPo = (q: QuotationWaitingListItem) => {
    const newId = `sop-ord-${Date.now()}`;
    const newPoCode = `PO-AHG-${new Date().getFullYear()}-${String(sopData.orders.length + 1).padStart(3, '0')}`;
    const totalQty =
      (Number(q.estimatedQty) || 0) +
      (q.extraArticles || []).reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const model = q.businessModel === 'FOB' ? 'BRAND' : 'CMT';

    const newOrder: GarmentSopOrder = {
      id: newId,
      code: newPoCode,
      buyerName: q.buyerName,
      productName:
        (q.extraArticles || []).length > 0
          ? `${q.articleName} (+${q.extraArticles?.length} artikel)`
          : q.articleName,
      orderCategory: 'NEW',
      businessModel: model,
      estimatedQty: totalQty || 500,
      dueDate: q.targetDeliveryDate || new Date().toISOString().slice(0, 10),
      estManPower: 12,
      estTargetPerDay: 200,
      hppPerPcs: q.estHppPerPcs || Math.round((q.unitPrice || 0) * 0.75),
      minPricePerPcs: q.minPricePerPcs || Math.round((q.unitPrice || 0) * 0.9),
      normalPricePerPcs: q.unitPrice || 0,
      negotiatedPricePerPcs: q.unitPrice || 0,
      status: 'APPROVED_TO_PPIC',
      cmtAgreementNo: `${q.quotationNo} (Rev #${q.revisionNo || 1})`,
      cmtNotes: `Konversi dari Quotation ${q.quotationNo}. Warna: ${q.colorBreakdown}. ${q.notes}`,
      buyerFabricReceived: false,
      buyerAccessoriesReceived: false,
      ppicScheduledDate: q.estTurunJob || new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };

    const baseFix = createInitialCommercialFixOrder(newOrder);
    const cmtAgree = q.cmtAgreement;
    const sb = q.sizeBreakdown;
    const quoSizes = q.customSizes || [];
    const getQuoSizeQty = (lbl: string, fallback = 0) => {
      const found = quoSizes.find((c) => c.label.trim().toLowerCase() === lbl.toLowerCase());
      return found ? Number(found.qty) || 0 : fallback;
    };
    const allSizeQty = getQuoSizeQty('All Size', 0);
    const activeFromQuo = quoSizes
      .filter((c) => (Number(c.qty) || 0) > 0 && c.label.trim())
      .map((c) => c.label.trim());
    const extraCustomLabels = quoSizes
      .map((c) => c.label.trim())
      .filter((lbl) => lbl && !['S', 'M', 'L', 'XL', 'XXL'].includes(lbl));
    const hasSizeBreakdown =
      (sb && sb.S + sb.M + sb.L + sb.XL + sb.XXL > 0) || allSizeQty > 0 || activeFromQuo.length > 0;

    const newFixRec: CommercialFixOrderRecord = {
      ...baseFix,
      salesName: q.salesName || baseFix.salesName,
      buyerPhone: q.buyerPhone || '',
      brandName: q.brandName || q.buyerName,
      category: q.category === 'One set' ? 'One set' : (q.category as CommercialFixOrderRecord['category']),
      incoterm: q.businessModel === 'FOB' ? 'FOB' : 'CMT',
      offerStatus: 'DRAFT_PENAWARAN',
      offerRevisionNo: q.revisionNo || 1,
      productDetailPhotos: q.detailPhotos && q.detailPhotos.length > 0 ? q.detailPhotos : q.photoUrl ? [q.photoUrl] : [],
      quotationRefNo: q.quotationNo,
      activeSizeColumns: activeFromQuo.length > 0 ? activeFromQuo : ['S', 'M', 'L', 'XL', 'XXL'],
      customSizeLabels: extraCustomLabels,
      colorSizeMatrix:
        q.colorMatrix && q.colorMatrix.length > 0
          ? q.colorMatrix
              .filter((r) => r.colorName.trim() || Object.values(r.sizes || {}).some((v) => Number(v) > 0))
              .map((r, idx) => ({
                id: `clr-${Date.now()}-${idx}`,
                colorName: r.colorName.trim() || q.colorBreakdown || 'Sesuai PO',
                S: Number(r.sizes?.S) || 0,
                M: Number(r.sizes?.M) || 0,
                L: Number(r.sizes?.L) || 0,
                XL: Number(r.sizes?.XL) || 0,
                XXL: Number(r.sizes?.XXL) || 0,
                customSizes: Object.fromEntries(
                  Object.entries(r.sizes || {}).filter(
                    ([lbl]) => !['S', 'M', 'L', 'XL', 'XXL'].includes(lbl)
                  )
                ),
              }))
          : [
              {
                id: `clr-${Date.now()}`,
                colorName: q.colorBreakdown || 'Sesuai PO',
                S: getQuoSizeQty('S', Number(sb?.S) || 0),
                M: getQuoSizeQty('M', Number(sb?.M) || 0),
                L: getQuoSizeQty('L', Number(sb?.L) || 0),
                XL: getQuoSizeQty('XL', Number(sb?.XL) || 0),
                XXL: getQuoSizeQty('XXL', Number(sb?.XXL) || 0),
                customSizes: Object.fromEntries(
                  quoSizes
                    .filter((c) => c.label.trim() && !['S', 'M', 'L', 'XL', 'XXL'].includes(c.label.trim()))
                    .map((c) => [c.label.trim(), Number(c.qty) || 0])
                ),
              },
            ],
      ...(hasSizeBreakdown
        ? {
            targetQty: {
              S: getQuoSizeQty('S', Number(sb?.S) || 0),
              M: getQuoSizeQty('M', Number(sb?.M) || 0),
              L: getQuoSizeQty('L', Number(sb?.L) || 0),
              XL: getQuoSizeQty('XL', Number(sb?.XL) || 0),
              XXL: getQuoSizeQty('XXL', Number(sb?.XXL) || 0),
              allSize: allSizeQty,
            },
          }
        : {}),
      ...(cmtAgree
        ? {
            rejectJadiRule: `${cmtAgree.rejectJadiPrice} — ${cmtAgree.rejectJadiInstruction}`,
            rejectTidakJadiRule: `${cmtAgree.rejectTidakJadiPrice} — ${cmtAgree.rejectTidakJadiInstruction}`,
            deliveryRawHandler:
              cmtAgree.delivery.items[0]?.handler === 'Garment' ? 'Garment' : 'Buyer',
            deliveryFinishedHandler:
              cmtAgree.delivery.items[1]?.handler === 'Buyer' ? 'Buyer' : 'Garment',
            conditionalHandlingPoints: cmtAgree.bahanBaku.items.slice(0, 6).map((item, idx) => ({
              id: `hp-quo-${idx}`,
              label: item.label.replace(/\s*disediakan oleh/i, ''),
              handler: item.handler === 'Buyer' ? 'Buyer' : 'Garment',
              note: 'Sinkron dari Form CMT Quotation',
            })),
            generalNote: `Termin: ${cmtAgree.paymentSystem}. ${cmtAgree.paymentSpecialInstruction || ''}`.trim(),
          }
        : {}),
    };

    const totalContract =
      (Number(q.estimatedQty) || 0) * (Number(q.unitPrice) || 0) +
      (q.extraArticles || []).reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);

    const newAr: CustomerArMonitoringItem = {
      id: `ar-${Date.now()}`,
      codePo: newPoCode,
      buyerName: q.buyerName,
      brandName: q.brandName || q.buyerName,
      invoiceNumber: `INV/AHG/${new Date().getFullYear()}/${String(arItems.length + 1).padStart(3, '0')}`,
      totalInvoice: totalContract,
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
      `Quotation ${q.quotationNo} masuk Fix Order (${newPoCode})! Lengkapi detail PO lalu klik Kirim ke Sample.`
    );
    if (onJumpToPoTab) {
      onJumpToPoTab();
    } else {
      setSubTab('po_fix_order');
    }
  };

  const handleSendPoToSample = (ord: GarmentSopOrder) => {
    const existingSamples = sopData.samples || [];
    if (existingSamples.some((s) => s.orderId === ord.id)) {
      setSaveNotice(`PO ${ord.code} sudah terdaftar di List Sampel.`);
      return;
    }
    const fixRec = sopData.commercialFixOrders?.[ord.id];
    const newSample: SampleEngineeringRecord = {
      id: `smp-${Date.now()}`,
      orderId: ord.id,
      sampleCode: `SMP-${ord.code}`,
      patternNotes: `Sample PO ${ord.code} (${ord.productName}) • ${fixRec?.generalNote || ord.cmtNotes || ''}`.trim(),
      revisionCount: 0,
      salesStatus: 'PENDING',
      buyerStatus: 'PENDING',
      workingHoursPerDay: 8,
      targetOutputPerDay: ord.estTargetPerDay || 200,
      selectedLineName: 'Line 1',
      spvProduksiNotes: '',
      spvLineBriefingDone: false,
      karuPanelPrepared: false,
      helperToolsPrepared: false,
    };
    persistSopData(
      {
        ...sopData,
        samples: [newSample, ...existingSamples],
      },
      `PO ${ord.code} berhasil dikirim ke List Sampel (${newSample.sampleCode})!`
    );
  };

  const handleSendPoToPpic = (ord: GarmentSopOrder) => {
    const curFix = sopData.commercialFixOrders?.[ord.id] || createInitialCommercialFixOrder(ord);
    const nowIso = new Date().toISOString();
    const nextFix: CommercialFixOrderRecord = {
      ...curFix,
      offerStatus: 'PENAWARAN_FIX',
      sentToPpicAt: curFix.sentToPpicAt || nowIso,
      updatedAt: nowIso,
    };
    const nextOrders = sopData.orders.map((o) =>
      o.id === ord.id ? { ...o, status: 'APPROVED_TO_PPIC' as const } : o
    );
    persistSopData(
      {
        ...sopData,
        orders: nextOrders,
        commercialFixOrders: {
          ...(sopData.commercialFixOrders || {}),
          [ord.id]: nextFix,
        },
      },
      `PO ${ord.code} resmi dikunci & diturunkan ke Produksi Masal (PPIC)!`
    );
  };

  return (
    <div className="space-y-4 pb-10">
      {saveNotice ? (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{saveNotice}</span>
        </div>
      ) : null}

      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
          Memuat data gerbang Marketing &amp; Sales...
        </div>
      ) : (
        <>
          {/* 1. ORDER TRACKING PIPELINE & DELIVERY CALENDAR */}
          {subTab === 'tracking_calendar' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
                {/* Toolbar ala Accurate + Al Hijaz */}
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="h-9 px-3 rounded-lg bg-slate-100 text-slate-800 border border-slate-300 text-[13px] font-semibold inline-flex items-center">
                      Order Tracking &amp; Delivery
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
                          .then((res) => (res.ok ? res.json() : null))
                          .then((json) => {
                            if (json?.success && json?.data) {
                              setSopData(json.data);
                              setSaveNotice('Data tracking diperbarui dari server');
                              setTimeout(() => setSaveNotice(null), 2200);
                            }
                          })
                          .catch(() => {});
                      }}
                      title="Refresh Data Tracking"
                      className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                    <select
                      value={trackingStatusFilter}
                      onChange={(e) => setTrackingStatusFilter(e.target.value as 'ALL' | 'PROSES' | 'SELESAI')}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-700 font-medium focus:outline-none focus:border-orange-500 cursor-pointer"
                    >
                      <option value="ALL">Status: Semua</option>
                      <option value="PROSES">Status: Proses</option>
                      <option value="SELESAI">Status: Selesai</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-initial">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={trackingSearch}
                        onChange={(e) => setTrackingSearch(e.target.value)}
                        placeholder="Cari PO / Buyer / Artikel..."
                        className="h-9 pl-8 pr-3 w-full sm:w-64 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div className="h-9 min-w-[42px] px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-bold text-slate-800 flex items-center justify-center">
                      {filteredTrackingPipelines.length}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                        <th className="py-3 px-3.5 text-left border-r border-slate-200">PO / Artikel</th>
                        <th className="py-3 px-3.5 text-left border-r border-slate-200">Buyer</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Qty PO</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Cutting</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Sewing</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Finishing/Trim</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Iron</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Folding</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Packing (Krg)</th>
                        <th className="py-3 px-3.5 text-center">Status Kirim</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-[13px]">
                      {filteredTrackingPipelines.map((p) => (
                        <tr
                          key={p.order.id}
                          onClick={() => {
                            setSelectedOrderId(p.order.id);
                            setSubTab('po_fix_order');
                          }}
                          className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 cursor-pointer transition-colors"
                        >
                          <td className="py-2.5 px-3.5">
                            <div className="font-mono font-semibold text-slate-900">{p.order.code}</div>
                            <div className="text-xs text-slate-500">{p.order.productName}</div>
                          </td>
                          <td className="py-2.5 px-3.5 font-medium text-slate-700">{p.order.buyerName}</td>
                          <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900">
                            {p.order.estimatedQty.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-700">
                            {p.cut.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-700">
                            {p.sew.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-700">
                            {p.trim.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-700">
                            {p.iron.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-700">
                            {p.fold.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-700">
                            {p.pack.toLocaleString('id-ID')} Krg
                          </td>
                          <td className="py-2.5 px-3.5 text-center">
                            {p.selesai > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                                Selesai ({p.selesai} Pcs)
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                                Proses
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {filteredTrackingPipelines.length === 0 && (
                        <tr>
                          <td colSpan={10} className="py-10 px-4 text-center text-[13px] text-slate-500">
                            Belum ada data tracking PO yang sesuai filter.
                          </td>
                        </tr>
                      )}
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

          {/* 2. QUOTATION / WAITING LIST (Gaya Tabel Accurate + Al Hijaz) */}
          {subTab === 'quotation' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
              {/* Accurate-style Top Filter & Action Toolbar */}
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenNewQuotationModal}
                    className="h-9 px-3.5 rounded-lg bg-[#C45D27] hover:bg-[#a94d1e] text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Buat Quotation Baru"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Buat Quotation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event('alhijaz-realtime-event'))}
                    className="h-9 w-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                    title="Refresh Data"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <select
                    value={quotationStatusFilter}
                    onChange={(e) =>
                      setQuotationStatusFilter(
                        e.target.value as
                          | 'ALL'
                          | 'WAITING_OWNER'
                          | 'APPROVED_OWNER'
                          | 'REVISE_PRICE_OWNER'
                          | 'REJECTED_OWNER'
                          | 'CONVERTED_PO'
                      )
                    }
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-[13px] font-medium focus:outline-none focus:border-[#2A1810]"
                  >
                    <option value="ALL">Status: Semua</option>
                    <option value="WAITING_OWNER">Menunggu ACC Owner</option>
                    <option value="APPROVED_OWNER">ACC Owner ✓</option>
                    <option value="REVISE_PRICE_OWNER">Revisi Harga Owner</option>
                    <option value="REJECTED_OWNER">Ditolak Owner</option>
                    <option value="CONVERTED_PO">Sudah Jadi PO</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <input
                      type="text"
                      value={quotationSearch}
                      onChange={(e) => setQuotationSearch(e.target.value)}
                      placeholder="Cari No. Quotation / Buyer / Artikel..."
                      className="h-9 w-60 sm:w-72 pl-3 pr-9 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#2A1810]"
                    />
                    <Search className="h-4 w-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <div
                    className="h-9 min-w-[42px] px-3 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-[13px] flex items-center justify-center"
                    title="Total data ditampilkan"
                  >
                    {filteredQuotations.length}
                  </div>
                </div>
              </div>

              {/* Accurate-style Compact Zebra Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold select-none">
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Nomor #</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Tgl Kirim</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Pelanggan / Buyer</th>
                      <th className="py-3 px-3.5 border-r border-slate-200">Keterangan / Artikel</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 text-right whitespace-nowrap">Qty</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 text-right whitespace-nowrap">Harga / Pcs</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Status</th>
                      <th className="py-3 px-3.5 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredQuotations.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-slate-400">
                          Tidak ada data Quotation yang sesuai filter. Klik <b>+ Buat Quotation</b> untuk menambah data.
                        </td>
                      </tr>
                    ) : (
                      filteredQuotations.map((q) => {
                        const ownerSt =
                          q.ownerApprovalStatus ||
                          ((q.orderNature || 'NEW') === 'REPEAT' ? 'APPROVED_OWNER' : 'WAITING_OWNER');
                        const totalQty =
                          (Number(q.estimatedQty) || 0) +
                          (q.extraArticles || []).reduce((s, r) => s + (Number(r.qty) || 0), 0);
                        const statusText = q.convertedToPoCode
                          ? `PO: ${q.convertedToPoCode}`
                          : ownerSt === 'APPROVED_OWNER'
                            ? 'ACC Owner ✓'
                            : ownerSt === 'REVISE_PRICE_OWNER'
                              ? `Revisi: ${formatRupiah(q.ownerRevisedPrice || 0)}`
                              : ownerSt === 'REJECTED_OWNER'
                                ? 'Ditolak Owner'
                                : 'Menunggu ACC Owner';
                        const statusColor = q.convertedToPoCode
                          ? 'text-emerald-700 font-semibold'
                          : ownerSt === 'APPROVED_OWNER'
                            ? 'text-emerald-700 font-semibold'
                            : ownerSt === 'REVISE_PRICE_OWNER'
                              ? 'text-amber-700 font-semibold'
                              : ownerSt === 'REJECTED_OWNER'
                                ? 'text-rose-700 font-semibold'
                                : 'text-sky-700 font-semibold';

                        return (
                          <tr
                            key={q.id}
                            className="even:bg-slate-50/80 hover:bg-amber-50/40 transition-colors divide-x divide-slate-200/80"
                          >
                            <td className="py-2.5 px-3.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setQuotationModal({ item: q, isNew: false, initialView: 'form' })}
                                className="font-mono font-semibold text-[#2A1810] hover:underline cursor-pointer"
                              >
                                {q.quotationNo}
                              </button>
                              <span className="ml-1.5 text-xs text-slate-400">Rev #{q.revisionNo || 1}</span>
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                              {q.targetDeliveryDate || '-'}
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap font-medium text-slate-800">
                              {q.buyerName || '-'}
                            </td>

                            <td className="py-2.5 px-3.5 text-slate-700 max-w-[320px] truncate" title={`${q.articleName}${q.colorBreakdown ? ` • ${q.colorBreakdown}` : ''}`}>
                              <span className="font-medium text-slate-900">{q.articleName}</span>
                              {q.bookingLine ? (
                                <span className="ml-1.5 text-xs text-slate-400">({q.bookingLine})</span>
                              ) : null}
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-mono text-slate-800">
                              {totalQty.toLocaleString('id-ID')}
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-mono text-slate-800">
                              {formatRupiah(q.unitPrice)}
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap">
                              <span className={`text-xs ${statusColor}`}>{statusText}</span>
                              {q.ownerApprovalNote && (
                                <div className="text-[11px] text-rose-600 truncate max-w-[180px]" title={q.ownerApprovalNote}>
                                  {q.ownerApprovalNote}
                                </div>
                              )}
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setQuotationModal({ item: q, isNew: false, initialView: 'form' })}
                                  className="h-7 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                                  title="Edit Data"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQuotationModal({ item: q, isNew: false, initialView: 'preview' })}
                                  className="h-7 px-2.5 rounded-md bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-medium cursor-pointer"
                                  title="Lihat / Cetak Form CMT"
                                >
                                  PDF
                                </button>
                                {q.convertedToPoCode ? null : (q.orderNature || 'NEW') === 'NEW' && ownerSt !== 'APPROVED_OWNER' ? (
                                  <>
                                    {ownerSt === 'REVISE_PRICE_OWNER' && q.ownerRevisedPrice && (
                                      <button
                                        type="button"
                                        onClick={() => handleBuyerAcceptRevisedPrice(q)}
                                        className="h-7 px-2.5 rounded-md bg-[#C85A28] hover:bg-[#B44D1F] text-white text-xs font-semibold cursor-pointer"
                                        title="Buyer setuju harga revisi Owner — update harga & kirim notifikasi ke Owner"
                                      >
                                        Buyer Deal ({formatRupiah(q.ownerRevisedPrice)})
                                      </button>
                                    )}
                                    {isOwnerOnly ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleOwnerQuickDecision(q, 'APPROVED_OWNER')}
                                          className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                        >
                                          ACC
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleOwnerQuickDecision(q, 'REJECTED_OWNER')}
                                          className="h-7 px-2.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                                        >
                                          Tolak
                                        </button>
                                      </>
                                    ) : ownerSt !== 'REVISE_PRICE_OWNER' && ownerSt !== 'WAITING_OWNER' ? (
                                      <button
                                        type="button"
                                        onClick={() => handleRequestOwnerApproval(q)}
                                        className="h-7 px-2.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                                      >
                                        Ajukan
                                      </button>
                                    ) : null}
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleConvertQuotationToPo(q)}
                                    className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Ke PO
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = quotations.filter((x) => x.id !== q.id);
                                    setQuotations(next);
                                    persistSopData(
                                      { ...sopData, quotationItems: next },
                                      `Quotation ${q.quotationNo} dihapus`
                                    );
                                  }}
                                  className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                                  title="Hapus Quotation"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. PO / FIX ORDER (Gaya Tabel Accurate + Pop-up 4 Tab) */}
          {subTab === 'po_fix_order' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
              {/* Toolbar */}
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event('alhijaz-realtime-event'))}
                    className="h-9 w-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                    title="Refresh Data PO"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <select
                    value={poStatusFilter}
                    onChange={(e) => setPoStatusFilter(e.target.value as 'ALL' | 'DRAFT' | 'LOCKED')}
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-[13px] font-medium focus:outline-none focus:border-[#2A1810]"
                  >
                    <option value="ALL">Status PO: Semua</option>
                    <option value="DRAFT">Draft / Persiapan Matrix</option>
                    <option value="LOCKED">Terkunci • Dikirim ke PPIC</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <input
                      type="text"
                      value={poSearch}
                      onChange={(e) => setPoSearch(e.target.value)}
                      placeholder="Cari No. PO / Buyer / Artikel..."
                      className="h-9 w-60 sm:w-72 pl-3 pr-9 rounded-lg border border-slate-300 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#2A1810]"
                    />
                    <Search className="h-4 w-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <div
                    className="h-9 min-w-[42px] px-3 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-[13px] flex items-center justify-center"
                    title="Total PO ditampilkan"
                  >
                    {filteredOrders.length}
                  </div>
                </div>
              </div>

              {/* Compact Zebra Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold select-none">
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Nomor PO #</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Deadline Kirim</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Pelanggan / Buyer</th>
                      <th className="py-3 px-3.5 border-r border-slate-200">Artikel &amp; Model</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 text-right whitespace-nowrap">Qty</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 text-right whitespace-nowrap">Nilai PO</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">DP &amp; Bahan</th>
                      <th className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap">Status PO</th>
                      <th className="py-3 px-3.5 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-slate-400">
                          Belum ada data PO / Fix Order yang sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => {
                        const fixRec = sopData.commercialFixOrders?.[ord.id];
                        const isLocked = fixRec?.offerStatus === 'PENAWARAN_FIX';
                        const price = fixRec?.priceCmtOrSample ?? ord.negotiatedPricePerPcs ?? 0;
                        const qty = ord.estimatedQty || 0;
                        const poValue = price * qty;
                        const dpLabel =
                          fixRec?.dpStatus === 'LUNAS'
                            ? 'Lunas'
                            : fixRec?.dpStatus === 'DP_MASUK'
                              ? 'DP Masuk'
                              : 'Belum DP';
                        const fabricLabel =
                          fixRec?.fabricStatus === 'LENGKAP'
                            ? 'Bahan Lengkap'
                            : fixRec?.fabricStatus === 'PARSIAL'
                              ? 'Bahan Parsial'
                              : 'Bahan Belum';
                        const sampleRec = (sopData.samples || []).find((s) => s.orderId === ord.id);
                        const sampleBadgeText = !sampleRec
                          ? 'Sample: Belum Dikirim'
                          : sampleRec.buyerStatus === 'ACC'
                            ? 'Sample: ACC ✓'
                            : sampleRec.buyerStatus === 'REVISI'
                              ? 'Sample: Revisi'
                              : 'Sample: Proses';
                        const sampleBadgeCls = !sampleRec
                          ? 'text-slate-400'
                          : sampleRec.buyerStatus === 'ACC'
                            ? 'text-emerald-700 font-semibold'
                            : sampleRec.buyerStatus === 'REVISI'
                              ? 'text-amber-700 font-semibold'
                              : 'text-sky-700 font-medium';

                        return (
                          <tr
                            key={ord.id}
                            className="even:bg-slate-50/80 hover:bg-amber-50/40 transition-colors divide-x divide-slate-200/80"
                          >
                            <td className="py-2.5 px-3.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setFixOrderModal({ orderId: ord.id, initialTab: 1 })}
                                className="font-mono font-semibold text-[#2A1810] hover:underline cursor-pointer"
                              >
                                {ord.code}
                              </button>
                              {fixRec?.quotationRefNo && (
                                <div className="text-xs text-slate-400">{fixRec.quotationRefNo}</div>
                              )}
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                              {fixRec?.datelineMassalOrSample || ord.dueDate || '-'}
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap font-medium text-slate-800">
                              {ord.buyerName}
                            </td>

                            <td className="py-2.5 px-3.5 text-slate-700 max-w-[260px] truncate" title={ord.productName}>
                              <span className="font-medium text-slate-900">{ord.productName}</span>
                              <span className="ml-1.5 text-xs text-slate-400">({ord.businessModel})</span>
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-mono text-slate-800">
                              {qty.toLocaleString('id-ID')}
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-mono font-semibold text-emerald-700">
                              {formatRupiah(poValue)}
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap text-xs text-slate-600">
                              <div>{dpLabel} &bull; {fabricLabel}</div>
                              <div className={sampleBadgeCls}>{sampleBadgeText}</div>
                            </td>

                            <td className="py-2.5 px-3.5 whitespace-nowrap">
                              {isLocked ? (
                                <span className="text-xs font-semibold text-emerald-700">
                                  Terkunci • PPIC ✓
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-amber-700">
                                  Persiapan PO
                                </span>
                              )}
                            </td>

                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {!sampleRec && (
                                  <button
                                    type="button"
                                    onClick={() => handleSendPoToSample(ord)}
                                    className="h-7 px-2.5 rounded-md bg-[#C85A28] hover:bg-[#B44D1F] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Kirim Sample
                                  </button>
                                )}
                                {!isLocked &&
                                  sampleRec?.buyerStatus === 'ACC' &&
                                  (fixRec?.dpStatus === 'DP_MASUK' || fixRec?.dpStatus === 'LUNAS') &&
                                  fixRec?.fabricStatus === 'LENGKAP' && (
                                    <button
                                      type="button"
                                      onClick={() => handleSendPoToPpic(ord)}
                                      className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                      title="Syarat DP, Bahan & Sample ACC terpenuhi — kunci PO & kirim ke PPIC"
                                    >
                                      Turun ke PPIC
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  onClick={() => setFixOrderModal({ orderId: ord.id, initialTab: 1 })}
                                  className="h-7 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                                >
                                  Buka Detail
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFixOrderModal({ orderId: ord.id, initialTab: 6 })}
                                  className="h-7 px-2.5 rounded-md bg-[#2A1810] hover:bg-[#3d2419] text-white text-xs font-medium cursor-pointer"
                                >
                                  PDF PO
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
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
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs text-[13px]">
                {/* Toolbar ala Accurate */}
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="h-9 px-3 rounded-lg bg-slate-100 text-slate-800 border border-slate-300 text-[13px] font-semibold inline-flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 text-orange-600" />
                      Estimasi P&amp;L per PO
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
                          .then((res) => (res.ok ? res.json() : null))
                          .then((json) => {
                            if (json?.success && json?.data) {
                              setSopData(json.data);
                              setSaveNotice('Data P&L PO & AR diperbarui dari server');
                              setTimeout(() => setSaveNotice(null), 2200);
                            }
                          })
                          .catch(() => {});
                      }}
                      title="Refresh Data P&L"
                      className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                    <select
                      value={arPnlMarginFilter}
                      onChange={(e) => setArPnlMarginFilter(e.target.value as 'ALL' | 'PROFIT' | 'LOSS')}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-700 font-medium focus:outline-none focus:border-orange-500 cursor-pointer"
                    >
                      <option value="ALL">Margin: Semua</option>
                      <option value="PROFIT">Margin: Profit (+)</option>
                      <option value="LOSS">Margin: Minus (-)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-initial">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={arPnlSearch}
                        onChange={(e) => setArPnlSearch(e.target.value)}
                        placeholder="Cari Code PO / Buyer / Artikel..."
                        className="h-9 pl-8 pr-3 w-full sm:w-64 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div className="h-9 min-w-[42px] px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-bold text-slate-800 flex items-center justify-center">
                      {filteredArPnlOrders.length}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                        <th className="py-3 px-3.5 text-left border-r border-slate-200">Code PO</th>
                        <th className="py-3 px-3.5 text-left border-r border-slate-200">Buyer / Artikel</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Qty</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Nilai PO</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Est. HPP Total</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Est. Profit</th>
                        <th className="py-3 px-3.5 text-right border-r border-slate-200">Margin</th>
                        <th className="py-3 px-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-[13px]">
                      {filteredArPnlOrders.map((p) => (
                        <tr
                          key={p.order.id}
                          className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 transition-colors"
                        >
                          <td className="py-2.5 px-3.5 font-mono font-semibold text-orange-700 whitespace-nowrap">
                            {p.order.code}
                          </td>
                          <td className="py-2.5 px-3.5">
                            <div className="font-semibold text-slate-900">{p.order.buyerName}</div>
                            <div className="text-xs text-slate-500">{p.order.productName}</div>
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-800">
                            {p.order.estimatedQty.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900">
                            {formatRupiah(p.poValue)}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-slate-600">
                            {formatRupiah(p.estHppTotal)}
                          </td>
                          <td
                            className={`py-2.5 px-3.5 text-right font-mono font-bold ${
                              p.estProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {formatRupiah(p.estProfit)}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-800">
                            {p.marginPct}%
                          </td>
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setFixOrderModal({ orderId: p.order.id, initialTab: 1 })}
                              className="h-7 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
                            >
                              Buka PO
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredArPnlOrders.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-10 px-4 text-center text-[13px] text-slate-500">
                            Tidak ada data P&amp;L PO yang sesuai filter.
                          </td>
                        </tr>
                      )}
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

      {/* POP-UP MODAL QUOTATION & FORM PERJANJIAN CMT */}
      {quotationModal && (
        <QuotationCmtModal
          initialItem={quotationModal.item}
          isNew={quotationModal.isNew}
          buyerProfiles={buyerProfiles}
          initialView={quotationModal.initialView}
          isSaving={isSaving}
          onClose={() => setQuotationModal(null)}
          onSave={handleSaveQuotationFromModal}
        />
      )}

      {/* POP-UP MODAL FIX ORDER 4 TAB */}
      {fixOrderModal && (() => {
        const modalOrder = sopData.orders.find((o) => o.id === fixOrderModal.orderId);
        if (!modalOrder) return null;
        const fixRec = sopData.commercialFixOrders?.[modalOrder.id];
        const linkedQuotation = quotations.find(
          (q) =>
            q.convertedToPoCode === modalOrder.code ||
            (fixRec?.quotationRefNo && q.quotationNo === fixRec.quotationRefNo)
        );
        const modalSample = (sopData.samples || []).find((s) => s.orderId === modalOrder.id);
        return (
          <FixOrderModal
            order={modalOrder}
            record={fixRec}
            sourceQuotation={linkedQuotation}
            sampleRecord={modalSample}
            initialTab={fixOrderModal.initialTab}
            isSaving={isSaving}
            isOwnerOrAdmin={['owner', 'admin'].includes((currentRole || '').toLowerCase())}
            onClose={() => setFixOrderModal(null)}
            onSendToSample={() => handleSendPoToSample(modalOrder)}
            onUpdateSampleStatus={(orderId, nextStatus) => {
              const curSamples = sopData.samples || [];
              const exists = curSamples.some((s) => s.orderId === orderId);
              const nextSamples: SampleEngineeringRecord[] = exists
                ? curSamples.map((s) =>
                    s.orderId === orderId
                      ? {
                          ...s,
                          salesStatus: nextStatus,
                          buyerStatus: nextStatus,
                          revisionCount: nextStatus === 'REVISI' ? (s.revisionCount || 0) + 1 : s.revisionCount,
                        }
                      : s
                  )
                : [
                    {
                      id: `smp-${Date.now()}`,
                      orderId,
                      sampleCode: `SMP-${modalOrder.code}`,
                      patternNotes: `Sample PO ${modalOrder.code}`,
                      revisionCount: nextStatus === 'REVISI' ? 1 : 0,
                      salesStatus: nextStatus,
                      buyerStatus: nextStatus,
                      workingHoursPerDay: 8,
                      targetOutputPerDay: modalOrder.estTargetPerDay || 200,
                      selectedLineName: 'Line 1',
                      spvProduksiNotes: '',
                      spvLineBriefingDone: false,
                      karuPanelPrepared: false,
                      helperToolsPrepared: false,
                    },
                    ...curSamples,
                  ];
              persistSopData(
                { ...sopData, samples: nextSamples },
                `Status Sample ${modalOrder.code} diperbarui menjadi ${nextStatus}!`
              );
            }}
            onSave={(nextRec, notice) => {
              persistSopData(
                {
                  ...sopData,
                  commercialFixOrders: {
                    ...(sopData.commercialFixOrders || {}),
                    [modalOrder.id]: nextRec,
                  },
                },
                notice
              );
            }}
          />
        );
      })()}
    </div>
  );
};
