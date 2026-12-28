'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  CalendarClock,
  Wallet,
  Calculator,
  Scissors,
  Factory,
  Truck,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  FileText,
  ArrowUpRight,
  PackageCheck,
  AlertCircle,
  Lock,
  FileSignature,
  RefreshCw,
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import {
  CmtSackLabelItem,
  GarmentSopOrder,
  GarmentSopStatePayload,
  OrderBusinessModel,
  OrderCategory,
  SampleEngineeringRecord,
  computePermakStrikeMap,
} from '@/lib/garmentSopTypes';
import { CmtAgreementPrintModal } from './CmtAgreementPrintModal';
import { SampleEngineeringBalancingPanel } from './SampleEngineeringBalancingPanel';
import { SackLabelPrintModal } from '@/components/production/GudangWarehouseSortingPanel';

const DEFAULT_SOP_STATE: GarmentSopStatePayload = {
  orders: [],
  samples: [],
  activities: [],
  praCuttingChecks: [],
  hourlyLogs: [],
  qcPermaks: [],
  finishingPackings: [],
};

export type OrderManagementTab =
  | 'om_order_list'
  | 'om_booking_list'
  | 'om_budget_list'
  | 'om_costing_list'
  | 'om_sample_list'
  | 'om_production_list'
  | 'om_shipment_list';

interface BookingRecord {
  id: string;
  bookingCode: string;
  clientName: string;
  productName: string;
  qtyPcs: number;
  targetLine: string;
  bookingDate: string;
  targetDelivery: string;
  status: 'Confirmed' | 'Pending DP' | 'Converted to SPK';
  notes: string;
}

interface BudgetRecord {
  id: string;
  spkNumber: string;
  clientName: string;
  fabricBudget: number;
  accessoriesBudget: number;
  cmtBudget: number;
  overheadBudget: number;
  actualSpent: number;
  status: 'On Budget' | 'Over Budget' | 'Approved';
}

interface OrderManagementSuiteViewProps {
  activeSection: OrderManagementTab;
  onChangeSection: (tab: OrderManagementTab) => void;
  orders: MockOrder[];
  onCreateNewOrder?: () => void;
  onViewOrderDetail?: (order: MockOrder) => void;
  onOpenSuratJalan?: (order?: MockOrder) => void;
}

const BOOKING_STORAGE_KEY = 'alhijaz_om_booking_list_v1';
const BUDGET_STORAGE_KEY = 'alhijaz_om_budget_list_v1';

const INITIAL_BOOKINGS: BookingRecord[] = [
  {
    id: 'bk-1',
    bookingCode: 'BKG-202612-01',
    clientName: 'Butik Khadijah Official',
    productName: 'Gamis Syari Silk Batch 2',
    qtyPcs: 120,
    targetLine: 'Line A (Gamis)',
    bookingDate: '2026-12-10',
    targetDelivery: '2026-12-28',
    status: 'Confirmed',
    notes: 'Kain Ceruty Babydoll sudah di-lock di gudang',
  },
  {
    id: 'bk-2',
    bookingCode: 'BKG-202612-02',
    clientName: 'Yayasan Al-Falah',
    productName: 'Seragam Koko & Tunik Event',
    qtyPcs: 250,
    targetLine: 'Line B (Koko)',
    bookingDate: '2026-12-12',
    targetDelivery: '2027-01-05',
    status: 'Pending DP',
    notes: 'Menunggu ACC sample warna navy & cream',
  },
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number.isFinite(amount) ? amount : 0
  );

const SECTION_META: Record<
  OrderManagementTab,
  {
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  om_order_list: {
    title: 'Order List',
    subtitle: 'Daftar seluruh pesanan aktif, status DP/pelunasan, dan deadline SPK.',
    icon: ShoppingBag,
  },
  om_booking_list: {
    title: 'Booking List',
    subtitle: 'Daftar booking slot produksi, reservasi kapasitas line, dan konversi ke SPK.',
    icon: CalendarClock,
  },
  om_budget_list: {
    title: 'Budget List',
    subtitle: 'Perencanaan anggaran bahan baku, aksesoris, ongkos jahit (CMT), dan realisasi biaya.',
    icon: Wallet,
  },
  om_costing_list: {
    title: 'Costing List',
    subtitle: 'Analisa HPP per pcs, total biaya produksi, harga jual, dan margin keuntungan per SPK.',
    icon: Calculator,
  },
  om_sample_list: {
    title: 'Sample List',
    subtitle: 'Monitoring pengajuan sample, pola, ACC buyer, SMV, dan kesiapan pra-produksi.',
    icon: Scissors,
  },
  om_production_list: {
    title: 'Production List',
    subtitle: 'Pemantauan status stasiun produksi tiap SPK dari cutting, jahit, hingga QC.',
    icon: Factory,
  },
  om_shipment_list: {
    title: 'Shipment List',
    subtitle: 'Daftar order siap kirim, status finishing/packing, surat jalan, dan pengiriman ke klien.',
    icon: Truck,
  },
};

export const OrderManagementSuiteView: React.FC<OrderManagementSuiteViewProps> = ({
  activeSection,
  onChangeSection,
  orders,
  onCreateNewOrder,
  onViewOrderDetail,
  onOpenSuratJalan,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'OPEN' | 'SELESAI'>('ALL');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'ALL' | 'Confirmed' | 'Pending DP' | 'Converted to SPK'>('ALL');
  const [sopState, setSopState] = useState<GarmentSopStatePayload>(DEFAULT_SOP_STATE);
  const [bookings, setBookings] = useState<BookingRecord[]>(INITIAL_BOOKINGS);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [selectedCmtOrder, setSelectedCmtOrder] = useState<GarmentSopOrder | null>(null);
  const [printingSackLabel, setPrintingSackLabel] = useState<{
    item: CmtSackLabelItem;
    orderCode: string;
    productName: string;
  } | null>(null);
  const [sopNotice, setSopNotice] = useState<string | null>(null);

  // Form Persiapan Order (New vs Existing, Min Price Lock & CMT)
  const [showPrepForm, setShowPrepForm] = useState(false);
  const [prepForm, setPrepForm] = useState({
    buyerName: '',
    productName: '',
    orderCategory: 'NEW' as OrderCategory,
    businessModel: 'CMT' as OrderBusinessModel,
    estimatedQty: 150,
    dueDate: '2026-12-30',
    hppPerPcs: 28000,
    minPricePerPcs: 35000,
    normalPricePerPcs: 42000,
    negotiatedPricePerPcs: 38000,
    cmtAgreementNo: '',
    cmtNotes: '',
    buyerFabricReceived: false,
    buyerAccessoriesReceived: false,
  });

  // Form states for Booking & Budget quick add
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    clientName: '',
    productName: '',
    qtyPcs: 100,
    targetLine: 'Line A',
    targetDelivery: '2026-12-30',
    notes: '',
  });

  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [budgetForm, setBudgetForm] = useState({
    spkNumber: '',
    clientName: '',
    fabricBudget: 3000000,
    accessoriesBudget: 500000,
    cmtBudget: 1500000,
    overheadBudget: 300000,
    actualSpent: 0,
  });

  const lastOmMutationAtRef = React.useRef<number>(0);

  const triggerOrderMgmtRefresh = React.useCallback(() => {
    const startedAt = Date.now();
    fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const payload = json?.data ?? json;
        if (payload && Array.isArray(payload.orders) && lastOmMutationAtRef.current <= startedAt) {
          setSopState({ ...DEFAULT_SOP_STATE, ...payload });
        }
      })
      .catch(() => {});

    fetch(`/api/operations-sync?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const payload = json?.data ?? json;
        if (!payload || lastOmMutationAtRef.current > startedAt) return;
        if (Array.isArray(payload.bookings)) {
          setBookings(payload.bookings);
          try {
            localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(payload.bookings));
          } catch {}
        }
        if (Array.isArray(payload.budgets)) {
          setBudgets(payload.budgets);
          try {
            localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(payload.budgets));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    try {
      const savedBookings = localStorage.getItem(BOOKING_STORAGE_KEY);
      if (savedBookings) {
        const parsed = JSON.parse(savedBookings);
        if (Array.isArray(parsed)) setBookings(parsed);
      }
      const savedBudgets = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (savedBudgets) {
        const parsed = JSON.parse(savedBudgets);
        if (Array.isArray(parsed)) setBudgets(parsed);
      }
    } catch {}

    const refreshOrderMgmt = () => {
      if (active) triggerOrderMgmtRefresh();
    };

    refreshOrderMgmt();
    const handleRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.type === 'OPERATIONS_SYNC_UPDATE' || detail.type === 'GARMENT_SOP_UPDATE' || detail.type === 'DB_MUTATED') {
        refreshOrderMgmt();
      }
    };
    const handleFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        refreshOrderMgmt();
      }
    };

    window.addEventListener('alhijaz-realtime-event', handleRealtime);
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      window.removeEventListener('alhijaz-realtime-event', handleRealtime);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Derive default budget rows from existing orders if user hasn't added custom overrides
  const mergedBudgets = useMemo<BudgetRecord[]>(() => {
    const existingSpks = new Set(budgets.map((b) => b.spkNumber));
    const derived = orders
      .filter((o) => !existingSpks.has(o.spkNumber))
      .map((o) => {
        const totalRevenue = o.totalPrice || 0;
        const estCost = Number(o.hppAmount) || Math.round(totalRevenue * 0.55);
        const fabricBudget = Math.round(estCost * 0.55);
        const accessoriesBudget = Math.round(estCost * 0.12);
        const cmtBudget = Math.round(estCost * 0.25);
        const overheadBudget = Math.max(0, estCost - fabricBudget - accessoriesBudget - cmtBudget);
        const actualSpent = Number(o.realMaterialCost) || Math.round(estCost * 0.85);
        return {
          id: `bdg-${o.id}`,
          spkNumber: o.spkNumber,
          clientName: o.customerName,
          fabricBudget,
          accessoriesBudget,
          cmtBudget,
          overheadBudget,
          actualSpent,
          status: (actualSpent > estCost ? 'Over Budget' : 'On Budget') as BudgetRecord['status'],
        };
      });
    return [...budgets, ...derived];
  }, [budgets, orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.spkNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.productType || '').toLowerCase().includes(q) ||
        (o.fabricType || '').toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const unifiedOrderRows = useMemo(() => {
    const seenCodes = new Set<string>();
    const sopMapped = (sopState.orders || []).map((o) => {
      seenCodes.add((o.code || '').toUpperCase());
      const fixRec = sopState.commercialFixOrders?.[o.id];
      const unitPrice = fixRec?.priceCmtOrSample || o.negotiatedPricePerPcs || 0;
      const totalValue = unitPrice * (o.estimatedQty || 0);
      const isDone =
        sopState.finishingPackings?.some((f) => f.orderId === o.id && f.readyForShipment) ||
        o.status === 'APPROVED_TO_PPIC';
      return {
        id: `sop-${o.id}`,
        spkNumber: o.code,
        customerName: o.buyerName,
        customerPhone: fixRec?.buyerPhone || '-',
        productType: o.productName,
        fabricType: `${fixRec?.brandName ? `${fixRec.brandName} • ` : ''}${o.businessModel}`,
        totalQty: o.estimatedQty || 0,
        totalPrice: totalValue,
        productionStatus: fixRec?.offerStatus === 'PENAWARAN_FIX' ? 'FIX ORDER' : o.status,
        deadline: fixRec?.deliveryDate || fixRec?.exFactoryDate || o.dueDate || '-',
        isDone,
        source: 'SOP' as const,
        mockOrder: undefined as MockOrder | undefined,
        sopOrder: o,
      };
    });

    const mockMapped = orders
      .filter((o) => !seenCodes.has((o.spkNumber || '').toUpperCase()))
      .map((o) => ({
        id: o.id,
        spkNumber: o.spkNumber,
        customerName: o.customerName,
        customerPhone: o.customerPhone || '-',
        productType: o.productType,
        fabricType: o.fabricType,
        totalQty: o.totalQty,
        totalPrice: o.totalPrice,
        productionStatus: o.productionStatus,
        deadline: o.deadline,
        isDone: /selesai|kirim|done/i.test(o.productionStatus || ''),
        source: 'MOCK' as const,
        mockOrder: o,
        sopOrder: undefined as GarmentSopOrder | undefined,
      }));

    const combined = [...sopMapped, ...mockMapped];
    const q = searchQuery.toLowerCase().trim();
    return combined.filter((row) => {
      if (orderStatusFilter === 'OPEN' && row.isDone) return false;
      if (orderStatusFilter === 'SELESAI' && !row.isDone) return false;
      if (!q) return true;
      return (
        (row.spkNumber || '').toLowerCase().includes(q) ||
        (row.customerName || '').toLowerCase().includes(q) ||
        (row.productType || '').toLowerCase().includes(q) ||
        (row.fabricType || '').toLowerCase().includes(q)
      );
    });
  }, [sopState.orders, sopState.commercialFixOrders, sopState.finishingPackings, orders, searchQuery, orderStatusFilter]);

  const filteredBookings = useMemo(() => {
    const seenCodes = new Set<string>();
    const quotationBookings: BookingRecord[] = (sopState.quotationItems || [])
      .filter((q) => q.bookingLine || !q.convertedToPoCode)
      .map((q) => {
        seenCodes.add((q.quotationNo || '').toUpperCase());
        const mappedStatus: BookingRecord['status'] = q.convertedToPoCode
          ? 'Converted to SPK'
          : q.ownerApprovalStatus === 'APPROVED_OWNER'
          ? 'Confirmed'
          : 'Pending DP';
        return {
          id: `quo-${q.id}`,
          bookingCode: q.quotationNo,
          clientName: q.brandName ? `${q.buyerName} (${q.brandName})` : q.buyerName,
          productName: q.articleName || '-',
          qtyPcs: q.estimatedQty || 0,
          targetLine: q.bookingLine || 'Menunggu Alokasi Line',
          bookingDate: (q.updatedAt || '').slice(0, 10) || '-',
          targetDelivery: q.targetDeliveryDate || '-',
          status: mappedStatus,
          notes: q.notes || (q.businessModel ? `Model ${q.businessModel}` : ''),
        };
      });

    const combined = [
      ...quotationBookings,
      ...bookings.filter((b) => !seenCodes.has((b.bookingCode || '').toUpperCase())),
    ];

    const q = searchQuery.toLowerCase().trim();
    return combined.filter((b) => {
      if (bookingStatusFilter !== 'ALL' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.productName.toLowerCase().includes(q) ||
        (b.targetLine || '').toLowerCase().includes(q)
      );
    });
  }, [sopState.quotationItems, bookings, searchQuery, bookingStatusFilter]);

  const filteredBudgets = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return mergedBudgets;
    return mergedBudgets.filter(
      (b) => b.spkNumber.toLowerCase().includes(q) || b.clientName.toLowerCase().includes(q)
    );
  }, [mergedBudgets, searchQuery]);

  const sampleRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = sopState.samples.map((s) => {
      const ord = sopState.orders.find((o) => o.id === s.orderId);
      return {
        ...s,
        spkNumber: ord?.code || s.sampleCode || s.orderId,
        buyerName: ord?.buyerName || '-',
        productName: ord?.productName || '-',
      };
    });
    if (!q) return list;
    return list.filter(
      (s) =>
        s.spkNumber.toLowerCase().includes(q) ||
        s.buyerName.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q)
    );
  }, [sopState, searchQuery]);

  const handleAddBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingForm.clientName.trim() || !bookingForm.productName.trim()) return;
    const next: BookingRecord = {
      id: `bk-${Date.now()}`,
      bookingCode: `BKG-${new Date().toISOString().slice(0, 7).replace('-', '')}-${String(bookings.length + 1).padStart(2, '0')}`,
      clientName: bookingForm.clientName.trim(),
      productName: bookingForm.productName.trim(),
      qtyPcs: Number(bookingForm.qtyPcs) || 1,
      targetLine: bookingForm.targetLine,
      bookingDate: new Date().toISOString().slice(0, 10),
      targetDelivery: bookingForm.targetDelivery,
      status: 'Confirmed',
      notes: bookingForm.notes.trim(),
    };
    const updated = [next, ...bookings];
    lastOmMutationAtRef.current = Date.now();
    setBookings(updated);
    try {
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    fetch('/api/operations-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookings: updated }),
    }).catch(() => {});
    setBookingForm({ clientName: '', productName: '', qtyPcs: 100, targetLine: 'Line A', targetDelivery: '2026-12-30', notes: '' });
    setShowBookingForm(false);
  };

  const handleAddBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetForm.spkNumber.trim() || !budgetForm.clientName.trim()) return;
    const total =
      Number(budgetForm.fabricBudget) +
      Number(budgetForm.accessoriesBudget) +
      Number(budgetForm.cmtBudget) +
      Number(budgetForm.overheadBudget);
    const actual = Number(budgetForm.actualSpent) || 0;
    const next: BudgetRecord = {
      id: `bdg-custom-${Date.now()}`,
      spkNumber: budgetForm.spkNumber.trim(),
      clientName: budgetForm.clientName.trim(),
      fabricBudget: Number(budgetForm.fabricBudget) || 0,
      accessoriesBudget: Number(budgetForm.accessoriesBudget) || 0,
      cmtBudget: Number(budgetForm.cmtBudget) || 0,
      overheadBudget: Number(budgetForm.overheadBudget) || 0,
      actualSpent: actual,
      status: actual > total ? 'Over Budget' : 'Approved',
    };
    const updated = [next, ...budgets];
    lastOmMutationAtRef.current = Date.now();
    setBudgets(updated);
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    fetch('/api/operations-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgets: updated }),
    }).catch(() => {});
    setShowBudgetForm(false);
  };

  const persistSopState = async (next: GarmentSopStatePayload, notice?: string) => {
    setSopState(next);
    if (notice) {
      setSopNotice(notice);
      setTimeout(() => setSopNotice(null), 3500);
    }
    try {
      await fetch('/api/garment-sop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
    } catch {}
  };

  const isPrepBelowMin =
    Number(prepForm.negotiatedPricePerPcs) > 0 &&
    Number(prepForm.minPricePerPcs) > 0 &&
    Number(prepForm.negotiatedPricePerPcs) < Number(prepForm.minPricePerPcs);

  const handleCreatePrepOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prepForm.buyerName.trim() || !prepForm.productName.trim()) return;

    const minPrice = Number(prepForm.minPricePerPcs) || 0;
    const negPrice = Number(prepForm.negotiatedPricePerPcs) || 0;
    const belowMin = minPrice > 0 && negPrice < minPrice;
    const orderId = `sop-${Date.now()}`;
    const code = `ORD-${new Date().toISOString().slice(2, 7).replace('-', '')}-${String(
      sopState.orders.length + 1
    ).padStart(3, '0')}`;

    const newOrder: GarmentSopOrder = {
      id: orderId,
      code,
      buyerName: prepForm.buyerName.trim(),
      productName: prepForm.productName.trim(),
      orderCategory: prepForm.orderCategory,
      businessModel: prepForm.businessModel,
      estimatedQty: Number(prepForm.estimatedQty) || 1,
      dueDate: prepForm.dueDate,
      estManPower: 12,
      estTargetPerDay: 80,
      hppPerPcs: Number(prepForm.hppPerPcs) || 0,
      minPricePerPcs: minPrice,
      normalPricePerPcs: Number(prepForm.normalPricePerPcs) || 0,
      negotiatedPricePerPcs: negPrice,
      status: belowMin ? 'REJECTED_BELOW_MIN' : 'APPROVED_TO_PPIC',
      cmtAgreementNo:
        prepForm.businessModel === 'CMT'
          ? prepForm.cmtAgreementNo.trim() || `CMT-${code}`
          : '',
      cmtNotes: prepForm.cmtNotes.trim(),
      buyerFabricReceived: prepForm.buyerFabricReceived,
      buyerAccessoriesReceived: prepForm.buyerAccessoriesReceived,
      createdAt: new Date().toISOString(),
    };

    const nextSamples: SampleEngineeringRecord[] =
      prepForm.orderCategory === 'NEW'
        ? [
            {
              id: `smp-${Date.now()}`,
              orderId,
              sampleCode: `SMP-${code}`,
              patternNotes: `Sample perdana untuk ${newOrder.productName}`,
              revisionCount: 0,
              salesStatus: 'PENDING',
              buyerStatus: 'PENDING',
              workingHoursPerDay: 8,
              targetOutputPerDay: 80,
              selectedLineName: 'Line A',
              spvProduksiNotes: '',
              spvLineBriefingDone: false,
              karuPanelPrepared: false,
              helperToolsPrepared: false,
            },
            ...sopState.samples,
          ]
        : sopState.samples;

    await persistSopState(
      {
        ...sopState,
        orders: [newOrder, ...sopState.orders],
        samples: nextSamples,
      },
      belowMin
        ? `Order ${code} ditahan (Harga negosiasi di bawah Harga Minimal Owner).`
        : `Order ${code} (${newOrder.orderCategory} • ${newOrder.businessModel}) tersimpan & sinkron ke PPIC${
            newOrder.orderCategory === 'NEW' ? ' + Sample List' : ''
          }.`
    );

    setPrepForm({
      buyerName: '',
      productName: '',
      orderCategory: 'NEW',
      businessModel: 'CMT',
      estimatedQty: 150,
      dueDate: '2026-12-30',
      hppPerPcs: 28000,
      minPricePerPcs: 35000,
      normalPricePerPcs: 42000,
      negotiatedPricePerPcs: 38000,
      cmtAgreementNo: '',
      cmtNotes: '',
      buyerFabricReceived: false,
      buyerAccessoriesReceived: false,
    });
    setShowPrepForm(false);
  };

  const handleToggleBuyerMaterial = async (
    orderId: string,
    field: 'buyerFabricReceived' | 'buyerAccessoriesReceived'
  ) => {
    const nextOrders = sopState.orders.map((o) =>
      o.id === orderId ? { ...o, [field]: !o[field] } : o
    );
    await persistSopState(
      { ...sopState, orders: nextOrders },
      'Status penerimaan bahan/aksesoris Buyer berhasil diperbarui.'
    );
  };

  const filteredSopOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return sopState.orders;
    return sopState.orders.filter(
      (o) =>
        o.code.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        (o.cmtAgreementNo || '').toLowerCase().includes(q)
    );
  }, [sopState.orders, searchQuery]);

  const meta = SECTION_META[activeSection];
  const HeaderIcon = meta.icon;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                  Order Management
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-[11px] font-semibold text-slate-500">ALHIJAZ GARMENT ERP</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">{meta.title}</h1>
              <p className="text-sm text-slate-500 mt-0.5">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari SPK, klien, model..."
                className="pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 w-56"
              />
            </div>

            {activeSection === 'om_order_list' && (
              <button
                type="button"
                onClick={() => setShowPrepForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <FileSignature className="h-4 w-4" />
                Input Order Persiapan (CMT)
              </button>
            )}

            {activeSection === 'om_order_list' && onCreateNewOrder && (
              <button
                type="button"
                onClick={onCreateNewOrder}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Order Baru
              </button>
            )}

            {activeSection === 'om_booking_list' && (
              <button
                type="button"
                onClick={() => setShowBookingForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Tambah Booking
              </button>
            )}

            {activeSection === 'om_budget_list' && (
              <button
                type="button"
                onClick={() => setShowBudgetForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Input Budget SPK
              </button>
            )}

            {activeSection === 'om_shipment_list' && onOpenSuratJalan && (
              <button
                type="button"
                onClick={() => onOpenSuratJalan()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <FileText className="h-4 w-4" />
                Buat Surat Jalan
              </button>
            )}
          </div>
        </div>

      </div>

      {/* 1. ORDER LIST */}
      {activeSection === 'om_order_list' && (
        <div className="space-y-5">
          {sopNotice && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{sopNotice}</span>
            </div>
          )}

          {showPrepForm && (
            <form
              onSubmit={handleCreatePrepOrder}
              className="bg-white rounded-2xl border border-orange-200 p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Input Order Persiapan (New vs Existing, Harga Minimal &amp; CMT)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Terhubung otomatis ke Sample List (jika New), Costing List (Lock Harga Minimal), dan Admin PPIC (Form CMT).
                  </p>
                </div>
                {isPrepBelowMin ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <Lock className="h-3.5 w-3.5" /> Terkunci: Di Bawah Harga Minimal Owner
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Harga Deal Memenuhi Harga Minimal
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Buyer / Klien</label>
                  <input
                    type="text"
                    required
                    value={prepForm.buyerName}
                    onChange={(e) => setPrepForm({ ...prepForm, buyerName: e.target.value })}
                    placeholder="Contoh: Butik Khadijah"
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Produk / Artikel</label>
                  <input
                    type="text"
                    required
                    value={prepForm.productName}
                    onChange={(e) => setPrepForm({ ...prepForm, productName: e.target.value })}
                    placeholder="Contoh: Gamis Silk Series"
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Alur Produk</label>
                  <select
                    value={prepForm.orderCategory}
                    onChange={(e) => setPrepForm({ ...prepForm, orderCategory: e.target.value as OrderCategory })}
                    className="erp-input"
                  >
                    <option value="NEW">NEW (Produk Baru — Wajib Sample)</option>
                    <option value="EXISTING">EXISTING (Repeat Order)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Model Pekerjaan</label>
                  <select
                    value={prepForm.businessModel}
                    onChange={(e) => setPrepForm({ ...prepForm, businessModel: e.target.value as OrderBusinessModel })}
                    className="erp-input"
                  >
                    <option value="CMT">CMT (Bahan &amp; Aksesoris dari Buyer)</option>
                    <option value="BRAND">BRAND (Full Order Al Hijaz)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Qty (Pcs)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={prepForm.estimatedQty}
                    onChange={(e) => setPrepForm({ ...prepForm, estimatedQty: Number(e.target.value) })}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date / Target Selesai</label>
                  <input
                    type="date"
                    required
                    value={prepForm.dueDate}
                    onChange={(e) => setPrepForm({ ...prepForm, dueDate: e.target.value })}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">HPP / Pcs (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={prepForm.hppPerPcs}
                    onChange={(e) => setPrepForm({ ...prepForm, hppPerPcs: Number(e.target.value) })}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Minimal Owner / Pcs</label>
                  <input
                    type="number"
                    min={0}
                    value={prepForm.minPricePerPcs}
                    onChange={(e) => setPrepForm({ ...prepForm, minPricePerPcs: Number(e.target.value) })}
                    className="erp-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Normal / Pcs</label>
                  <input
                    type="number"
                    min={0}
                    value={prepForm.normalPricePerPcs}
                    onChange={(e) => setPrepForm({ ...prepForm, normalPricePerPcs: Number(e.target.value) })}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Negosiasi Deal / Pcs</label>
                  <input
                    type="number"
                    min={0}
                    value={prepForm.negotiatedPricePerPcs}
                    onChange={(e) => setPrepForm({ ...prepForm, negotiatedPricePerPcs: Number(e.target.value) })}
                    className={`erp-input ${isPrepBelowMin ? 'border-rose-400 bg-rose-50/40' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">No. Perjanjian CMT</label>
                  <input
                    type="text"
                    value={prepForm.cmtAgreementNo}
                    onChange={(e) => setPrepForm({ ...prepForm, cmtAgreementNo: e.target.value })}
                    placeholder="Otomatis jika dikosongkan"
                    disabled={prepForm.businessModel !== 'CMT'}
                    className="erp-input disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Perjanjian CMT</label>
                  <input
                    type="text"
                    value={prepForm.cmtNotes}
                    onChange={(e) => setPrepForm({ ...prepForm, cmtNotes: e.target.value })}
                    placeholder="Detail kain / benang / kancing Buyer"
                    className="erp-input"
                  />
                </div>
              </div>

              {prepForm.businessModel === 'CMT' && (
                <div className="flex flex-wrap gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prepForm.buyerFabricReceived}
                      onChange={(e) => setPrepForm({ ...prepForm, buyerFabricReceived: e.target.checked })}
                      className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                    />
                    Kain dari Buyer Sudah Diterima di Gudang
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prepForm.buyerAccessoriesReceived}
                      onChange={(e) => setPrepForm({ ...prepForm, buyerAccessoriesReceived: e.target.checked })}
                      className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                    />
                    Aksesoris dari Buyer Sudah Diterima Lengkap
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPrepForm(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPrepBelowMin ? 'Simpan (Tertahan < Min)' : 'Simpan & Sinkron ke PPIC'}
                </button>
              </div>
            </form>
          )}

          {/* Pipeline Persiapan Order (New vs Existing, Harga Minimal Lock & CMT) */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Pipeline Persiapan Order (New vs Existing, Harga Minimal Lock &amp; CMT)
                </h2>
                <p className="text-xs text-slate-500">
                  Validasi gerbang awal pra-produksi tersinkronisasi langsung dengan PPIC, Sample List, dan Admin PPIC.
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200">
                {filteredSopOrders.length} Order Persiapan
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">Kode &amp; Buyer</th>
                    <th className="px-4 py-3">Alur &amp; Model</th>
                    <th className="px-4 py-3 text-right">Est. Qty</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3 text-right">Deal vs Min Lock</th>
                    <th className="px-4 py-3">Tracking Bahan Buyer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Dokumen CMT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredSopOrders.map((o) => {
                    const lockedLow = o.minPricePerPcs > 0 && o.negotiatedPricePerPcs < o.minPricePerPcs;
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3">
                          <p className="font-bold text-orange-700">{o.code}</p>
                          <p className="font-semibold text-slate-900">{o.buyerName}</p>
                          <p className="text-xs text-slate-500">{o.productName}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                o.orderCategory === 'NEW'
                                  ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {o.orderCategory}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-900 text-white">
                              {o.businessModel}
                            </span>
                          </div>
                          {o.cmtAgreementNo && (
                            <p className="text-[11px] text-slate-500 mt-1">{o.cmtAgreementNo}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">{o.estimatedQty} pcs</td>
                        <td className="px-4 py-3 text-slate-600">{o.dueDate}</td>
                        <td className="px-4 py-3 text-right">
                          <p className={`font-bold ${lockedLow ? 'text-rose-700' : 'text-slate-900'}`}>
                            {formatRupiah(o.negotiatedPricePerPcs)}
                          </p>
                          <p className="text-[11px] text-slate-500">Min: {formatRupiah(o.minPricePerPcs)}</p>
                        </td>
                        <td className="px-4 py-3">
                          {o.businessModel === 'CMT' ? (
                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleBuyerMaterial(o.id, 'buyerFabricReceived')}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer w-fit ${
                                  o.buyerFabricReceived
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {o.buyerFabricReceived ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                                Kain Buyer: {o.buyerFabricReceived ? 'Diterima' : 'Pending'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleBuyerMaterial(o.id, 'buyerAccessoriesReceived')}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer w-fit ${
                                  o.buyerAccessoriesReceived
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {o.buyerAccessoriesReceived ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                                Aksesoris: {o.buyerAccessoriesReceived ? 'Diterima' : 'Pending'}
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Pengadaan Internal</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {lockedLow || o.status === 'REJECTED_BELOW_MIN' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <Lock className="h-3 w-3" /> Lock &lt; Min
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3" /> {o.status === 'APPROVED_TO_PPIC' ? 'Siap PPIC' : o.status}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCmtOrder(o)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                          >
                            <FileSignature className="h-3.5 w-3.5" />
                            Form CMT
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredSopOrders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-xs text-slate-500">
                        Belum ada order persiapan. Klik &quot;Input Order Persiapan (CMT)&quot; untuk menambahkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daftar SPK Order Aktif (Accurate + Al Hijaz Style) */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs text-[13px]">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {onCreateNewOrder && (
                  <button
                    type="button"
                    onClick={onCreateNewOrder}
                    className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Order Baru
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    triggerOrderMgmtRefresh();
                    setSopNotice('Daftar Order disinkronkan ulang');
                    setTimeout(() => setSopNotice(null), 2200);
                  }}
                  title="Refresh Order List"
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as 'ALL' | 'OPEN' | 'SELESAI')}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-700 font-medium focus:outline-none focus:border-orange-500 cursor-pointer"
                >
                  <option value="ALL">Status: Semua</option>
                  <option value="OPEN">Status: Berjalan</option>
                  <option value="SELESAI">Status: Selesai / Siap</option>
                </select>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari No. SPK / Buyer / Artikel..."
                    className="h-9 pl-8 pr-3 w-full sm:w-64 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="h-9 min-w-[42px] px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-bold text-slate-800 flex items-center justify-center">
                  {unifiedOrderRows.length}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#3B261C] text-white text-xs font-semibold">
                    <th className="py-3 px-3.5 border-r border-white/15">No. SPK / PO</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Klien / Pemesan</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Artikel &amp; Model</th>
                    <th className="py-3 px-3.5 text-right border-r border-white/15">Qty</th>
                    <th className="py-3 px-3.5 text-right border-r border-white/15">Nilai Order</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Status</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Deadline</th>
                    <th className="py-3 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-[13px]">
                  {unifiedOrderRows.map((ord) => (
                    <tr
                      key={ord.id}
                      className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 transition-colors"
                    >
                      <td className="py-2.5 px-3.5 font-mono font-semibold text-orange-700">
                        {ord.spkNumber}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <p className="font-semibold text-slate-900">{ord.customerName}</p>
                        <p className="text-xs text-slate-500">{ord.customerPhone}</p>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <p className="font-medium text-slate-800">{ord.productType}</p>
                        <p className="text-xs text-slate-500">{ord.fabricType}</p>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-800">
                        {ord.totalQty.toLocaleString('id-ID')} pcs
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900">
                        {formatRupiah(ord.totalPrice)}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${
                            ord.isDone
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-orange-50 text-orange-700 border-orange-200'
                          }`}
                        >
                          {ord.productionStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">{ord.deadline}</td>
                      <td className="py-2.5 px-3.5 text-right">
                        {ord.mockOrder && onViewOrderDetail ? (
                          <button
                            type="button"
                            onClick={() => onViewOrderDetail(ord.mockOrder!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:text-orange-700 hover:bg-orange-50 border border-slate-200 cursor-pointer"
                          >
                            Detail
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        ) : ord.sopOrder ? (
                          <button
                            type="button"
                            onClick={() => setSelectedCmtOrder(ord.sopOrder!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                          >
                            <FileSignature className="h-3.5 w-3.5" />
                            CMT
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                  {unifiedOrderRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 px-4 text-center text-[13px] text-slate-500">
                        Tidak ada data order yang sesuai pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. BOOKING LIST */}
      {activeSection === 'om_booking_list' && (
        <div className="space-y-4">
          {showBookingForm && (
            <form
              onSubmit={handleAddBooking}
              className="bg-white rounded-2xl border border-orange-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-xs"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Klien / Buyer</label>
                <input
                  type="text"
                  required
                  value={bookingForm.clientName}
                  onChange={(e) => setBookingForm({ ...bookingForm, clientName: e.target.value })}
                  placeholder="Contoh: Butik Khadijah"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Artikel / Produk</label>
                <input
                  type="text"
                  required
                  value={bookingForm.productName}
                  onChange={(e) => setBookingForm({ ...bookingForm, productName: e.target.value })}
                  placeholder="Contoh: Gamis Silk Batch 3"
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qty Booking (Pcs)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={bookingForm.qtyPcs}
                  onChange={(e) => setBookingForm({ ...bookingForm, qtyPcs: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Line Produksi</label>
                <input
                  type="text"
                  value={bookingForm.targetLine}
                  onChange={(e) => setBookingForm({ ...bookingForm, targetLine: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Kirim</label>
                <input
                  type="date"
                  value={bookingForm.targetDelivery}
                  onChange={(e) => setBookingForm({ ...bookingForm, targetDelivery: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
                <input
                  type="text"
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  placeholder="Kesiapan kain / pola"
                  className="erp-input"
                />
              </div>
              <div className="md:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookingForm(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Booking
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs text-[13px]">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookingForm((v) => !v)}
                  className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Booking
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerOrderMgmtRefresh();
                    setSopNotice('Booking List disinkronkan ulang');
                    setTimeout(() => setSopNotice(null), 2200);
                  }}
                  title="Refresh Booking List"
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value as 'ALL' | 'Confirmed' | 'Pending DP' | 'Converted to SPK')}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-700 font-medium focus:outline-none focus:border-orange-500 cursor-pointer"
                >
                  <option value="ALL">Status: Semua</option>
                  <option value="Confirmed">Status: Confirmed</option>
                  <option value="Pending DP">Status: Pending DP</option>
                  <option value="Converted to SPK">Status: Converted to SPK</option>
                </select>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari Kode / Klien / Line..."
                    className="h-9 pl-8 pr-3 w-full sm:w-64 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="h-9 min-w-[42px] px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] font-bold text-slate-800 flex items-center justify-center">
                  {filteredBookings.length}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#3B261C] text-white text-xs font-semibold">
                    <th className="py-3 px-3.5 border-r border-white/15">Kode Booking / Quo</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Klien / Brand</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Artikel / Produk</th>
                    <th className="py-3 px-3.5 text-right border-r border-white/15">Qty</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Target Line</th>
                    <th className="py-3 px-3.5 border-r border-white/15">Target Kirim</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-[13px]">
                  {filteredBookings.map((b) => (
                    <tr
                      key={b.id}
                      className="even:bg-slate-50/80 hover:bg-amber-50/40 divide-x divide-slate-200/80 transition-colors"
                    >
                      <td className="py-2.5 px-3.5 font-mono font-semibold text-orange-700">
                        {b.bookingCode}
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900">{b.clientName}</td>
                      <td className="py-2.5 px-3.5">
                        <p className="font-medium text-slate-800">{b.productName}</p>
                        {b.notes && <p className="text-xs text-slate-500">{b.notes}</p>}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-800">
                        {b.qtyPcs.toLocaleString('id-ID')} pcs
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700">{b.targetLine}</td>
                      <td className="py-2.5 px-3.5 text-slate-600">{b.targetDelivery}</td>
                      <td className="py-2.5 px-3.5 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${
                            b.status === 'Confirmed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredBookings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center text-[13px] text-slate-500">
                        Belum ada data booking line yang sesuai pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. BUDGET LIST */}
      {activeSection === 'om_budget_list' && (
        <div className="space-y-4">
          {showBudgetForm && (
            <form
              onSubmit={handleAddBudget}
              className="bg-white rounded-2xl border border-orange-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-4 shadow-xs"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">No. SPK</label>
                <input
                  type="text"
                  required
                  value={budgetForm.spkNumber}
                  onChange={(e) => setBudgetForm({ ...budgetForm, spkNumber: e.target.value })}
                  placeholder="SPK-AHG-..."
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Klien</label>
                <input
                  type="text"
                  required
                  value={budgetForm.clientName}
                  onChange={(e) => setBudgetForm({ ...budgetForm, clientName: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Budget Kain (Rp)</label>
                <input
                  type="number"
                  value={budgetForm.fabricBudget}
                  onChange={(e) => setBudgetForm({ ...budgetForm, fabricBudget: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Budget Aksesoris (Rp)</label>
                <input
                  type="number"
                  value={budgetForm.accessoriesBudget}
                  onChange={(e) => setBudgetForm({ ...budgetForm, accessoriesBudget: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Budget Jahit / CMT (Rp)</label>
                <input
                  type="number"
                  value={budgetForm.cmtBudget}
                  onChange={(e) => setBudgetForm({ ...budgetForm, cmtBudget: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Budget Overhead (Rp)</label>
                <input
                  type="number"
                  value={budgetForm.overheadBudget}
                  onChange={(e) => setBudgetForm({ ...budgetForm, overheadBudget: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Realisasi Biaya (Rp)</label>
                <input
                  type="number"
                  value={budgetForm.actualSpent}
                  onChange={(e) => setBudgetForm({ ...budgetForm, actualSpent: Number(e.target.value) })}
                  className="erp-input"
                />
              </div>
              <div className="flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBudgetForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">No. SPK</th>
                    <th className="px-4 py-3">Klien</th>
                    <th className="px-4 py-3 text-right">Kain</th>
                    <th className="px-4 py-3 text-right">Aksesoris</th>
                    <th className="px-4 py-3 text-right">CMT / Jahit</th>
                    <th className="px-4 py-3 text-right">Total Budget</th>
                    <th className="px-4 py-3 text-right">Realisasi</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredBudgets.map((b) => {
                    const total = b.fabricBudget + b.accessoriesBudget + b.cmtBudget + b.overheadBudget;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-bold text-orange-700">{b.spkNumber}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{b.clientName}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(b.fabricBudget)}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(b.accessoriesBudget)}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(b.cmtBudget)}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">{formatRupiah(total)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700">
                          {formatRupiah(b.actualSpent)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                              b.status === 'Over Budget'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. COSTING LIST */}
      {activeSection === 'om_costing_list' && (
        <div className="space-y-5">
          {filteredSopOrders.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Kontrol Costing &amp; Harga Minimal Owner Lock (Alur Persiapan)
                </h2>
                <span className="text-xs font-semibold text-slate-500">Sync SOP Pabrik</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="px-4 py-3">Kode</th>
                      <th className="px-4 py-3">Buyer &amp; Produk</th>
                      <th className="px-4 py-3">Tipe</th>
                      <th className="px-4 py-3 text-right">HPP / Pcs</th>
                      <th className="px-4 py-3 text-right">Harga Min Lock</th>
                      <th className="px-4 py-3 text-right">Harga Normal</th>
                      <th className="px-4 py-3 text-right">Harga Deal</th>
                      <th className="px-4 py-3">Validasi Lock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredSopOrders.map((o) => {
                      const belowMin = o.minPricePerPcs > 0 && o.negotiatedPricePerPcs < o.minPricePerPcs;
                      return (
                        <tr key={o.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3 font-bold text-orange-700">{o.code}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{o.productName}</p>
                            <p className="text-xs text-slate-500">{o.buyerName}</p>
                          </td>
                          <td className="px-4 py-3 text-xs font-bold text-slate-700">
                            {o.orderCategory} • {o.businessModel}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(o.hppPerPcs)}</td>
                          <td className="px-4 py-3 text-right font-bold text-slate-900">
                            {formatRupiah(o.minPricePerPcs)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(o.normalPricePerPcs)}</td>
                          <td className={`px-4 py-3 text-right font-bold ${belowMin ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {formatRupiah(o.negotiatedPricePerPcs)}
                          </td>
                          <td className="px-4 py-3">
                            {belowMin ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <Lock className="h-3 w-3" /> Ditolak (&lt; Min)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3" /> Aman (&ge; Min)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="px-4 py-3">No. SPK</th>
                  <th className="px-4 py-3">Produk & Klien</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">HPP / Pcs</th>
                  <th className="px-4 py-3 text-right">Total HPP</th>
                  <th className="px-4 py-3 text-right">Harga Jual</th>
                  <th className="px-4 py-3 text-right">Est. Profit</th>
                  <th className="px-4 py-3 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((ord) => {
                  const totalHpp = Number(ord.realMaterialCost) || Number(ord.hppAmount) || Math.round(ord.totalPrice * 0.55);
                  const hppPerPcs = ord.totalQty > 0 ? Math.round(totalHpp / ord.totalQty) : 0;
                  const profit = ord.totalPrice - totalHpp;
                  const marginPct = ord.totalPrice > 0 ? Math.round((profit / ord.totalPrice) * 1000) / 10 : 0;
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-orange-700">{ord.spkNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{ord.productType}</p>
                        <p className="text-xs text-slate-500">{ord.customerName}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{ord.totalQty} pcs</td>
                      <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(hppPerPcs)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatRupiah(totalHpp)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatRupiah(ord.totalPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatRupiah(profit)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {marginPct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* 5. SAMPLE LIST + SAMPLE ENGINEERING & KALKULATOR BALANCING */}
      {activeSection === 'om_sample_list' && (
        <div className="space-y-5">
          {sopNotice && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2 print:hidden">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{sopNotice}</span>
            </div>
          )}

          <SampleEngineeringBalancingPanel
            sopState={sopState}
            onPersistSopState={persistSopState}
          />

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs print:hidden">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-sm font-bold text-slate-900">Ringkasan Daftar Sample &amp; Status ACC</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">SPK / Order</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3">Artikel</th>
                    <th className="px-4 py-3">Line / Catatan</th>
                    <th className="px-4 py-3 text-right">Target / Hari</th>
                    <th className="px-4 py-3 text-right">Revisi</th>
                    <th className="px-4 py-3">Approval Buyer</th>
                    <th className="px-4 py-3">Approval Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sampleRows.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-orange-700">{s.spkNumber}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{s.buyerName}</td>
                      <td className="px-4 py-3 text-slate-800">{s.productName}</td>
                      <td className="px-4 py-3 text-slate-700">{s.selectedLineName || s.patternNotes || '-'}</td>
                      <td className="px-4 py-3 text-right font-semibold">{s.targetOutputPerDay} pcs</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-600">{s.revisionCount}x</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                            s.buyerStatus === 'ACC'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {s.buyerStatus === 'ACC' ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> ACC Buyer
                            </>
                          ) : (
                            <>
                              <Clock className="h-3.5 w-3.5" /> {s.buyerStatus}
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.salesStatus}</td>
                    </tr>
                  ))}
                  {sampleRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                        Belum ada data sample di SOP Garment. Silakan input melalui role Bagian Sample atau form di atas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. PRODUCTION LIST */}
      {activeSection === 'om_production_list' && (
        <div className="space-y-5">
          {filteredSopOrders.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Rencana Kapasitas Line &amp; Manpower Hasil Balancing (Sinkron PPIC &amp; Produksi)
                </h2>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-slate-500">Sync Sample &amp; Admin PPIC</span>
                  <a
                    href="/andon"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Layar TV Line (Andon)
                  </a>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="px-4 py-3">Kode Order</th>
                      <th className="px-4 py-3">Produk &amp; Buyer</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-right">Man Power</th>
                      <th className="px-4 py-3 text-right">Target / Hari</th>
                      <th className="px-4 py-3">Line &amp; Kesiapan Floor</th>
                      <th className="px-4 py-3">Pra-Cutting Gatekeeper</th>
                      <th className="px-4 py-3">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredSopOrders.map((ord) => {
                      const smp = sopState.samples.find((s) => s.orderId === ord.id);
                      const pra = sopState.praCuttingChecks.find((p) => p.orderId === ord.id);
                      const logs = sopState.hourlyLogs.filter((h) => h.orderId === ord.id);
                      const logActual = logs.reduce((s, l) => s + l.actualQty, 0);
                      const logTarget = logs.reduce((s, l) => s + l.targetQty, 0);
                      const openEsc = logs.filter(
                        (l) => l.escalationTarget && l.escalationTarget !== 'NONE' && !l.escalationResolved
                      ).length;
                      const orderQcs = sopState.qcPermaks.filter((q) => q.orderId === ord.id);
                      const totalPermakPcs = orderQcs.reduce((s, q) => s + (Number(q.reworkQty) || 0), 0);
                      const replaceCount = computePermakStrikeMap(orderQcs).filter(
                        (s) => s.mustReplaceOperator
                      ).length;
                      const fin = sopState.finishingPackings.find((f) => f.orderId === ord.id);
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3 font-bold text-orange-700">{ord.code}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{ord.productName}</p>
                            <p className="text-xs text-slate-500">{ord.buyerName}</p>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">{ord.estimatedQty} pcs</td>
                          <td className="px-4 py-3 text-right font-bold text-orange-700">{ord.estManPower} Operator</td>
                          <td className="px-4 py-3 text-right font-semibold">{ord.estTargetPerDay} pcs/hr</td>
                          <td className="px-4 py-3 text-xs">
                            <span className="font-semibold text-slate-800">{smp?.selectedLineName || 'Line 1'}</span>
                            <span className="text-slate-400 mx-1.5">•</span>
                            <span className="text-slate-600">
                              Briefing: {smp?.spvLineBriefingDone ? 'OK' : 'Belum'} | Panel: {smp?.karuPanelPrepared ? 'OK' : 'Belum'}
                            </span>
                            {logs.length > 0 && (
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                Sewing Jam: <strong>{logActual}/{logTarget} pcs</strong>
                                {openEsc > 0 && <span className="text-rose-600 font-bold"> • {openEsc} Eskalasi</span>}
                              </p>
                            )}
                            {totalPermakPcs > 0 && (
                              <p className="text-[11px] text-amber-800 mt-0.5">
                                QC Permak: <strong>{totalPermakPcs} pcs</strong>
                                {replaceCount > 0 && (
                                  <span className="text-rose-600 font-bold"> • {replaceCount} Wajib Ganti!</span>
                                )}
                              </p>
                            )}
                            {fin && (
                              <p className="text-[11px] text-emerald-700 mt-0.5">
                                Fin 4T: Aks {fin.accessoriesQty} &rarr; B.Ben {fin.buangBenangQty} &rarr; Set {fin.setrikaQty} &rarr; Pack{' '}
                                <strong>{fin.lipatPlastikQty}</strong>
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded font-bold border ${
                                pra?.shortageSeverity === 'MAJOR_BUYER'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : pra?.patternSpreadChecked
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {pra?.shortageSeverity === 'MAJOR_BUYER'
                                ? 'HOLD: Panel Kurang'
                                : pra?.patternSpreadChecked
                                  ? 'Pola Verified ✓'
                                  : 'Belum Cek Pra-Cutting'}
                            </span>
                            {pra?.colorVariants && (
                              <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[180px]">
                                Warna: {pra.colorVariants}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              Cut: <strong>{pra?.cuttingOutputQty || 0}</strong> pcs &bull; {pra?.bundleCount || 0} Bundle
                              {pra?.rollShadeSeparated ? ' • Anti-Shading ✓' : ''}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              Loading: <strong>{pra?.accessoriesRackLocation || 'Rak A-1'}</strong> &bull; Licin:{' '}
                              <strong>{pra?.licinPanelQty || 0}</strong> pcs
                              {pra?.loadingShortageReported?.trim() ? (
                                <span className="text-rose-600 font-bold"> • Selisih!</span>
                              ) : null}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{ord.dueDate}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="px-4 py-3">No. SPK</th>
                  <th className="px-4 py-3">Model & Klien</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3">Stasiun Saat Ini</th>
                  <th className="px-4 py-3">Penanggung Jawab</th>
                  <th className="px-4 py-3">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-bold text-orange-700">{ord.spkNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{ord.productType}</p>
                      <p className="text-xs text-slate-500">{ord.customerName}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{ord.totalQty} pcs</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                        {ord.productionStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{ord.assignedWorkstation || ord.salesPerson || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{ord.deadline}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* 7. SHIPMENT LIST */}
      {activeSection === 'om_shipment_list' && (
        <div className="space-y-5">
          {filteredSopOrders.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Kesiapan Kirim Finishing 4 Tahap &amp; Packing Karung (Sync Gudang)
                </h2>
                <span className="text-xs font-semibold text-slate-500">SOP Pabrik &amp; Gudang</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="px-4 py-3">Kode Order</th>
                      <th className="px-4 py-3">Buyer &amp; Produk</th>
                      <th className="px-4 py-3">Progres 4 Tahap Finishing</th>
                      <th className="px-4 py-3">Jalur Brand PO / Karung CMT</th>
                      <th className="px-4 py-3 text-right">Qty Packing</th>
                      <th className="px-4 py-3">Status Kirim</th>
                      <th className="px-4 py-3 text-right">Label</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredSopOrders.map((ord) => {
                      const fin = sopState.finishingPackings.find((f) => f.orderId === ord.id);
                      const firstSack: CmtSackLabelItem = fin?.cmtSacks?.[0] || {
                        id: `sack-preview-${ord.id}`,
                        sackCode: fin?.sackCode || `KRG-${ord.code}`,
                        buyerOrDistributor: fin?.sackBuyerOrDistributor || ord.buyerName,
                        sizeBreakdown: fin?.sackSizeBreakdown || 'Sesuai Packing',
                        colorName: fin?.sackColor || '-',
                        qtyPcs: fin?.sackTotalQty || ord.estimatedQty,
                      };
                      const model = fin?.businessModel || ord.businessModel;
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3 font-bold text-orange-700">{ord.code}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{ord.buyerName}</p>
                            <p className="text-xs text-slate-500">{ord.productName}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {fin ? (
                              <span>
                                Aks: <strong>{fin.accessoriesQty}</strong> &rarr; Ben:{' '}
                                <strong>{fin.buangBenangQty}</strong> &rarr; Set: <strong>{fin.setrikaQty}</strong> &rarr;
                                Pack: <strong>{fin.lipatPlastikQty}</strong>
                              </span>
                            ) : (
                              <span className="text-slate-400">Belum masuk finishing</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                                {model}
                              </span>
                              <span className="font-mono font-bold text-slate-800">
                                {(model === 'BRAND' ? fin?.brandPoBarcode : firstSack.sackCode) || '-'}
                              </span>
                            </div>
                            <p className="text-slate-500 mt-0.5">
                              {model === 'BRAND'
                                ? `${fin?.brandPoScans?.length || 0} Scan PO (${fin?.distributorName || '-'})`
                                : `${fin?.cmtSacks?.length || 0} Karung • Rak: ${fin?.rackLocation || '-'}`}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-bold">{fin?.sackTotalQty || 0} pcs</td>
                          <td className="px-4 py-3">
                            {fin?.readyForShipment ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <PackageCheck className="h-3.5 w-3.5" /> Siap Kirim ✓
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                <AlertCircle className="h-3.5 w-3.5" /> Proses Finishing
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setPrintingSackLabel({
                                  item: firstSack,
                                  orderCode: ord.code,
                                  productName: ord.productName,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                            >
                              Label Karung
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="px-4 py-3">No. SPK</th>
                  <th className="px-4 py-3">Klien & Alamat</th>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3">Status Kirim</th>
                  <th className="px-4 py-3 text-right">Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((ord) => {
                  const readyToShip = ['FINISHING', 'PACKING', 'SHIPPING', 'COMPLETED', 'WAITING_FINAL_PAYMENT'].includes(
                    String(ord.productionStatus).toUpperCase()
                  );
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-orange-700">{ord.spkNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{ord.customerName}</p>
                        <p className="text-xs text-slate-500">{ord.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-800">{ord.productType}</td>
                      <td className="px-4 py-3 text-right font-semibold">{ord.totalQty} pcs</td>
                      <td className="px-4 py-3">
                        {readyToShip ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <PackageCheck className="h-3.5 w-3.5" /> Siap Kirim / Packing
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            <AlertCircle className="h-3.5 w-3.5" /> Proses {ord.productionStatus}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {onOpenSuratJalan && (
                          <button
                            type="button"
                            onClick={() => onOpenSuratJalan(ord)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Surat Jalan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      <CmtAgreementPrintModal order={selectedCmtOrder} onClose={() => setSelectedCmtOrder(null)} />
      <SackLabelPrintModal
        labelItem={printingSackLabel?.item || null}
        orderCode={printingSackLabel?.orderCode || ''}
        productName={printingSackLabel?.productName || ''}
        onClose={() => setPrintingSackLabel(null)}
      />
    </div>
  );
};
