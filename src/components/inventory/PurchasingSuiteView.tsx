'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardList,
  Scale,
  FileCheck2,
  Truck,
  TrendingUp,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  AlertTriangle,
  X,
  Award,
  Sparkles,
  Building2,
} from 'lucide-react';
import { GarmentSopStatePayload, INITIAL_GARMENT_SOP_DATA } from '@/lib/garmentSopTypes';
import { createInitialSupplierProfiles, CommercialSupplierProfile } from '@/lib/commercialMasterTypes';
import {
  MaterialDeliveryStatus,
  MaterialQcStatus,
  PurchaseRequestItem,
  SupplierPurchaseOrderItem,
  SupplierQuotationItem,
} from '@/lib/purchasingTypes';
import { UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';

type PurchasingTabId = 'pr' | 'comparison' | 'po_approval' | 'delivery' | 'performance_history';

interface PurchasingSuiteViewProps {
  currentRole: UserRole;
  operatorName?: string;
  onNavigateTab?: (tab: string) => void;
}

export const PurchasingSuiteView: React.FC<PurchasingSuiteViewProps> = ({
  currentRole,
  operatorName = 'Purchasing',
  onNavigateTab,
}) => {
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(INITIAL_GARMENT_SOP_DATA);
  const [activeTab, setActiveTab] = useState<PurchasingTabId>('pr');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedPrIdForCompare, setSelectedPrIdForCompare] = useState<string>('');
  const isSavingRef = useRef(false);

  // Modals
  const [showNewPrModal, setShowNewPrModal] = useState(false);
  const [showNewQuoteModal, setShowNewQuoteModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // New PR Form
  const [prForm, setPrForm] = useState({
    poRefCode: '',
    materialName: '',
    category: 'Kain Utama' as PurchaseRequestItem['category'],
    qtyRequested: 100,
    unit: 'Yard',
    estimatedUnitPrice: 28000,
    neededDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    notes: '',
  });

  // New Quote Form
  const [quoteForm, setQuoteForm] = useState({
    prId: '',
    supplierId: '',
    supplierName: '',
    quotedPrice: 28000,
    leadTimeDays: 3,
    minOrderQty: 50,
    paymentTerms: 'Tempo 14 Hari',
    notes: '',
  });

  const canApprovePo = ['owner', 'admin', 'finance'].includes(currentRole);

  const fetchSop = useCallback(() => {
    if (isSavingRef.current) return;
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

  const persistSop = async (nextData: GarmentSopStatePayload, notice: string) => {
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
        window.dispatchEvent(new Event('alhijaz-realtime-event'));
        setSaveNotice(notice);
        setTimeout(() => setSaveNotice(null), 2800);
      }
    } catch (err) {
      console.warn('Gagal menyimpan data Purchasing:', err);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const purchaseRequests = useMemo(() => sopData.purchaseRequests || [], [sopData.purchaseRequests]);
  const supplierQuotations = useMemo(() => sopData.supplierQuotations || [], [sopData.supplierQuotations]);
  const supplierPos = useMemo(() => sopData.supplierPurchaseOrders || [], [sopData.supplierPurchaseOrders]);
  const suppliers: CommercialSupplierProfile[] = useMemo(
    () =>
      sopData.supplierProfiles && sopData.supplierProfiles.length > 0
        ? sopData.supplierProfiles
        : createInitialSupplierProfiles(),
    [sopData.supplierProfiles]
  );

  // Active PR for comparison
  const activeComparePrId = selectedPrIdForCompare || purchaseRequests[0]?.id || '';
  const activeComparePr = purchaseRequests.find((p) => p.id === activeComparePrId) || null;
  const activeQuotesForPr = useMemo(
    () => supplierQuotations.filter((q) => q.prId === activeComparePrId),
    [supplierQuotations, activeComparePrId]
  );

  const lowestQuotePrice = useMemo(
    () => (activeQuotesForPr.length > 0 ? Math.min(...activeQuotesForPr.map((q) => q.quotedPrice)) : 0),
    [activeQuotesForPr]
  );
  const fastestLeadTime = useMemo(
    () => (activeQuotesForPr.length > 0 ? Math.min(...activeQuotesForPr.map((q) => q.leadTimeDays)) : 0),
    [activeQuotesForPr]
  );

  // KPI Counters
  const openPrCount = purchaseRequests.filter((p) => p.status === 'OPEN' || p.status === 'QUOTED').length;
  const pendingApprovalCount = supplierPos.filter((po) => po.approvalStatus === 'PENDING_APPROVAL').length;
  const inTransitCount = supplierPos.filter(
    (po) => po.deliveryStatus === 'ORDERED' || po.deliveryStatus === 'IN_TRANSIT' || po.deliveryStatus === 'PARTIAL_RECEIVED'
  ).length;

  // Create PR Manual
  const handleCreatePr = () => {
    if (!prForm.materialName.trim()) return;
    const seq = String(purchaseRequests.length + 1).padStart(3, '0');
    const newPr: PurchaseRequestItem = {
      id: `pr-${Date.now()}`,
      prNumber: `PR-${new Date().getFullYear()}-${seq}`,
      requestDate: new Date().toISOString().slice(0, 10),
      neededDate: prForm.neededDate,
      poRefCode: prForm.poRefCode || 'UMUM',
      materialName: prForm.materialName.trim(),
      category: prForm.category,
      qtyRequested: Number(prForm.qtyRequested) || 1,
      unit: prForm.unit || 'Pcs',
      estimatedUnitPrice: Number(prForm.estimatedUnitPrice) || 0,
      requestedBy: operatorName,
      status: 'OPEN',
      notes: prForm.notes,
      updatedAt: new Date().toISOString(),
    };
    setShowNewPrModal(false);
    setPrForm({
      poRefCode: '',
      materialName: '',
      category: 'Kain Utama',
      qtyRequested: 100,
      unit: 'Yard',
      estimatedUnitPrice: 28000,
      neededDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      notes: '',
    });
    persistSop(
      { ...sopData, purchaseRequests: [newPr, ...purchaseRequests] },
      `Purchase Request ${newPr.prNumber} berhasil dibuat`
    );
  };

  // Pull PRs from Style Master BOM
  const handleImportFromBom = () => {
    const styleEntries = Object.values(sopData.styleMasters || {});
    if (styleEntries.length === 0) {
      setSaveNotice('Belum ada data BOM di Style Master PPIC');
      setTimeout(() => setSaveNotice(null), 2500);
      return;
    }
    const existingKeys = new Set(purchaseRequests.map((p) => `${p.poRefCode}::${p.materialName.toLowerCase()}`));
    const generated: PurchaseRequestItem[] = [];
    let counter = purchaseRequests.length + 1;

    styleEntries.forEach((st) => {
      const ord = sopData.orders.find((o) => o.id === st.orderId);
      const poCode = ord?.code || st.styleNumber;
      const qtyOrder = ord?.estimatedQty || 100;
      (st.bomItems || []).forEach((bom) => {
        const key = `${poCode}::${bom.materialName.toLowerCase()}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        const seq = String(counter++).padStart(3, '0');
        generated.push({
          id: `pr-bom-${Date.now()}-${counter}`,
          prNumber: `PR-${new Date().getFullYear()}-${seq}`,
          requestDate: new Date().toISOString().slice(0, 10),
          neededDate: st.ppicCapacity?.plannedStartDate || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
          poRefCode: poCode,
          materialName: bom.materialName,
          category: bom.category === 'Kain Kombinasi/Furing' ? 'Furing / Kombinasi' : bom.category,
          qtyRequested: Math.ceil((Number(bom.consumptionPerPcs) || 1) * qtyOrder),
          unit: bom.unit || 'Pcs',
          estimatedUnitPrice: Number(bom.unitCost) || 0,
          requestedBy: 'Auto-BOM PPIC',
          status: 'OPEN',
          notes: `Dari BOM ${st.styleNumber} (${bom.colorway} • ${bom.sizeScope})`,
          updatedAt: new Date().toISOString(),
        });
      });
    });

    if (generated.length === 0) {
      setSaveNotice('Semua item BOM PPIC sudah ada di daftar PR');
      setTimeout(() => setSaveNotice(null), 2500);
      return;
    }

    persistSop(
      { ...sopData, purchaseRequests: [...generated, ...purchaseRequests] },
      `${generated.length} item BOM PPIC berhasil ditarik menjadi Purchase Request!`
    );
  };

  // Add Supplier Quotation
  const handleAddQuote = () => {
    const targetPr = purchaseRequests.find((p) => p.id === (quoteForm.prId || activeComparePrId));
    if (!targetPr) return;
    const chosenSupplier = suppliers.find((s) => s.id === quoteForm.supplierId);
    const supName = chosenSupplier?.storeName || quoteForm.supplierName.trim();
    if (!supName) return;

    const newQuote: SupplierQuotationItem = {
      id: `sq-${Date.now()}`,
      prId: targetPr.id,
      prNumber: targetPr.prNumber,
      materialName: targetPr.materialName,
      supplierId: chosenSupplier?.id || `sup-custom-${Date.now()}`,
      supplierName: supName,
      quotedPrice: Number(quoteForm.quotedPrice) || 0,
      unit: targetPr.unit,
      leadTimeDays: Number(quoteForm.leadTimeDays) || 1,
      minOrderQty: Number(quoteForm.minOrderQty) || 1,
      paymentTerms: quoteForm.paymentTerms || 'Cash / Transfer',
      quotationDate: new Date().toISOString().slice(0, 10),
      notes: quoteForm.notes,
      isSelected: false,
    };

    const nextPrs = purchaseRequests.map((p) =>
      p.id === targetPr.id && p.status === 'OPEN' ? { ...p, status: 'QUOTED' as const } : p
    );

    setShowNewQuoteModal(false);
    setQuoteForm({
      prId: '',
      supplierId: '',
      supplierName: '',
      quotedPrice: 28000,
      leadTimeDays: 3,
      minOrderQty: 50,
      paymentTerms: 'Tempo 14 Hari',
      notes: '',
    });

    persistSop(
      {
        ...sopData,
        purchaseRequests: nextPrs,
        supplierQuotations: [newQuote, ...supplierQuotations],
      },
      `Penawaran dari ${supName} tersimpan`
    );
  };

  // Select Quotation & Generate PO Supplier
  const handleConvertQuoteToPo = (quote: SupplierQuotationItem) => {
    const pr = purchaseRequests.find((p) => p.id === quote.prId);
    if (!pr) return;
    const seq = String(supplierPos.length + 1).padStart(3, '0');
    const qtyOrdered = Math.max(pr.qtyRequested, quote.minOrderQty || 0);
    const expDate = new Date(Date.now() + (quote.leadTimeDays || 3) * 86400000).toISOString().slice(0, 10);

    const newPo: SupplierPurchaseOrderItem = {
      id: `spo-${Date.now()}`,
      poNumber: `PO-SUP-${new Date().getFullYear()}-${seq}`,
      poDate: new Date().toISOString().slice(0, 10),
      prId: pr.id,
      prNumber: pr.prNumber,
      poRefCode: pr.poRefCode,
      supplierId: quote.supplierId,
      supplierName: quote.supplierName,
      materialName: pr.materialName,
      qtyOrdered,
      unit: pr.unit,
      unitPrice: quote.quotedPrice,
      totalAmount: qtyOrdered * quote.quotedPrice,
      expectedDeliveryDate: expDate,
      approvalStatus: 'PENDING_APPROVAL',
      approvedBy: '',
      approvedAt: '',
      deliveryStatus: 'WAITING_APPROVAL',
      receivedQty: 0,
      actualArrivalDate: '',
      supplierDeliveryNoteNo: '',
      qcStatus: 'PENDING',
      notes: quote.paymentTerms ? `Termin: ${quote.paymentTerms}` : '',
      updatedAt: new Date().toISOString(),
    };

    const nextQuotes = supplierQuotations.map((q) =>
      q.prId === pr.id ? { ...q, isSelected: q.id === quote.id } : q
    );
    const nextPrs = purchaseRequests.map((p) =>
      p.id === pr.id ? { ...p, status: 'PO_CREATED' as const, updatedAt: new Date().toISOString() } : p
    );

    persistSop(
      {
        ...sopData,
        purchaseRequests: nextPrs,
        supplierQuotations: nextQuotes,
        supplierPurchaseOrders: [newPo, ...supplierPos],
      },
      `PO Supplier ${newPo.poNumber} dibuat & menunggu Purchase Approval!`
    );
    setActiveTab('po_approval');
  };

  // Approval Action
  const handleApprovePo = (poId: string, decision: 'APPROVED' | 'REJECTED') => {
    const nextPos = supplierPos.map((po) =>
      po.id === poId
        ? {
            ...po,
            approvalStatus: decision,
            approvedBy: operatorName,
            approvedAt: new Date().toISOString().slice(0, 10),
            deliveryStatus: decision === 'APPROVED' ? ('ORDERED' as const) : ('WAITING_APPROVAL' as const),
            updatedAt: new Date().toISOString(),
          }
        : po
    );
    persistSop(
      { ...sopData, supplierPurchaseOrders: nextPos },
      decision === 'APPROVED' ? 'PO Supplier disetujui (APPROVED) & siap kirim ke supplier!' : 'PO Supplier ditolak'
    );
  };

  // Delivery Tracking Update
  const handleUpdateDelivery = (
    poId: string,
    patch: Partial<Pick<SupplierPurchaseOrderItem, 'deliveryStatus' | 'receivedQty' | 'actualArrivalDate' | 'supplierDeliveryNoteNo' | 'qcStatus'>>
  ) => {
    const nextPos = supplierPos.map((po) =>
      po.id === poId
        ? {
            ...po,
            ...patch,
            updatedAt: new Date().toISOString(),
          }
        : po
    );
    persistSop({ ...sopData, supplierPurchaseOrders: nextPos }, 'Status pengiriman material diperbarui');
  };

  // Supplier Performance Aggregation
  const supplierPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        supplierName: string;
        totalPos: number;
        totalSpend: number;
        deliveredCount: number;
        onTimeCount: number;
        qcCheckedCount: number;
        qcPassCount: number;
      }
    >();

    supplierPos.forEach((po) => {
      if (po.approvalStatus === 'REJECTED') return;
      const key = po.supplierName.toLowerCase();
      const cur = map.get(key) || {
        supplierName: po.supplierName,
        totalPos: 0,
        totalSpend: 0,
        deliveredCount: 0,
        onTimeCount: 0,
        qcCheckedCount: 0,
        qcPassCount: 0,
      };
      cur.totalPos += 1;
      cur.totalSpend += po.totalAmount || 0;
      if (po.deliveryStatus === 'RECEIVED_FULL' || po.deliveryStatus === 'PARTIAL_RECEIVED') {
        cur.deliveredCount += 1;
        if (!po.actualArrivalDate || !po.expectedDeliveryDate || po.actualArrivalDate <= po.expectedDeliveryDate) {
          cur.onTimeCount += 1;
        }
      }
      if (po.qcStatus !== 'PENDING') {
        cur.qcCheckedCount += 1;
        if (po.qcStatus === 'PASS') cur.qcPassCount += 1;
      }
      map.set(key, cur);
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [supplierPos]);

  // Price History Aggregation
  const priceHistoryRows = useMemo(() => {
    const entries: Array<{
      id: string;
      date: string;
      materialName: string;
      supplierName: string;
      unit: string;
      price: number;
      source: 'PO' | 'Quotation';
      refNo: string;
    }> = [];

    supplierPos.forEach((po) => {
      entries.push({
        id: `ph-po-${po.id}`,
        date: po.poDate,
        materialName: po.materialName,
        supplierName: po.supplierName,
        unit: po.unit,
        price: po.unitPrice,
        source: 'PO',
        refNo: po.poNumber,
      });
    });

    supplierQuotations.forEach((q) => {
      entries.push({
        id: `ph-sq-${q.id}`,
        date: q.quotationDate,
        materialName: q.materialName,
        supplierName: q.supplierName,
        unit: q.unit,
        price: q.quotedPrice,
        source: 'Quotation',
        refNo: q.prNumber,
      });
    });

    return entries
      .filter(
        (e) =>
          !search.trim() ||
          e.materialName.toLowerCase().includes(search.toLowerCase()) ||
          e.supplierName.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [supplierPos, supplierQuotations, search]);

  return (
    <div className="space-y-4">
      {/* Header Clean Accurate-style */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold">
                <Building2 className="h-3.5 w-3.5" />
                <span>PURCHASING &amp; PROCUREMENT</span>
              </span>
              {saveNotice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{saveNotice}</span>
                </span>
              )}
              {isSaving && (
                <span className="inline-flex items-center gap-1 text-xs text-orange-600 font-medium">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Menyimpan...
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
              Purchasing Management (PR, Penawaran, PO Supplier, Approval &amp; Tracking)
            </h1>
            <p className="text-xs text-slate-500">
              Alur pengadaan material terintegrasi: Purchase Request → Supplier Comparison → Purchase Approval → Delivery Tracking → Performa &amp; Histori Harga.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('purchasing_data')}
                className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Buka Data Belanja RAB
              </button>
            )}
            <button
              type="button"
              onClick={fetchSop}
              className="h-9 w-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">PR Aktif (Open / Quoted)</span>
            <span className="text-lg font-extrabold text-slate-900">{openPrCount}</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">Menunggu Purchase Approval</span>
            <span className="text-lg font-extrabold text-amber-700">{pendingApprovalCount}</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">Material Dalam Pengiriman</span>
            <span className="text-lg font-extrabold text-blue-700">{inTransitCount}</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">Database Supplier Aktif</span>
            <span className="text-lg font-extrabold text-emerald-700">{suppliers.length}</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
        {[
          { id: 'pr', label: '1. Purchase Request (PR)', icon: ClipboardList },
          { id: 'comparison', label: '2. Penawaran & Comparison', icon: Scale },
          { id: 'po_approval', label: '3. PO Supplier & Approval', icon: FileCheck2, badge: pendingApprovalCount },
          { id: 'delivery', label: '4. Delivery Tracking', icon: Truck },
          { id: 'performance_history', label: '5. Performa Supplier & Histori Harga', icon: TrendingUp },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as PurchasingTabId)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active ? 'bg-[#2A1810] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-orange-300' : 'text-slate-400'}`} />
              <span>{t.label}</span>
              {t.badge !== undefined && t.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Memuat data Purchasing Al Hijaz...
        </div>
      ) : (
        <>
          {/* TAB 1: PURCHASE REQUEST */}
          {activeTab === 'pr' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewPrModal(true)}
                    className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Buat Purchase Request
                  </button>
                  <button
                    type="button"
                    onClick={handleImportFromBom}
                    className="h-9 px-3.5 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Tarik Otomatis dari BOM PPIC
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari PR / Bahan / PO..."
                    className="h-9 w-60 pl-3 pr-8 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                      <th className="py-2.5 px-3 border-r border-slate-200">No. PR</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Ref. PO / SPK</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Material &amp; Kategori</th>
                      <th className="py-2.5 px-3 border-r border-slate-200 text-right">Qty</th>
                      <th className="py-2.5 px-3 border-r border-slate-200 text-right">Est. Harga</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Tgl Butuh</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Status</th>
                      <th className="py-2.5 px-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {purchaseRequests
                      .filter(
                        (p) =>
                          !search.trim() ||
                          p.prNumber.toLowerCase().includes(search.toLowerCase()) ||
                          p.materialName.toLowerCase().includes(search.toLowerCase()) ||
                          p.poRefCode.toLowerCase().includes(search.toLowerCase())
                      )
                      .map((pr) => (
                        <tr key={pr.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-bold text-[#2A1810]">
                            {pr.prNumber}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 font-medium text-slate-700">
                            {pr.poRefCode}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <div className="font-semibold text-slate-900">{pr.materialName}</div>
                            <div className="text-[11px] text-slate-500">{pr.category} • {pr.notes || '-'}</div>
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold">
                            {pr.qtyRequested.toLocaleString('id-ID')} {pr.unit}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono">
                            {formatRupiah(pr.estimatedUnitPrice)}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 text-xs">{pr.neededDate}</td>
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                                pr.status === 'PO_CREATED'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : pr.status === 'QUOTED'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {pr.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPrIdForCompare(pr.id);
                                  setActiveTab('comparison');
                                }}
                                className="h-7 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                              >
                                Bandingkan Supplier
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: 'Hapus Purchase Request?',
                                    description: `Apakah Anda yakin ingin menghapus ${pr.prNumber} (${pr.materialName})?`,
                                    onConfirm: () =>
                                      persistSop(
                                        { ...sopData, purchaseRequests: purchaseRequests.filter((x) => x.id !== pr.id) },
                                        `PR ${pr.prNumber} dihapus`
                                      ),
                                  })
                                }
                                className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                                title="Hapus PR"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {purchaseRequests.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                          Belum ada Purchase Request. Klik <b>+ Buat Purchase Request</b> atau <b>Tarik Otomatis dari BOM PPIC</b>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: SUPPLIER QUOTATION & COMPARISON */}
          {activeTab === 'comparison' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Pilih Purchase Request:</span>
                  <select
                    value={activeComparePrId}
                    onChange={(e) => setSelectedPrIdForCompare(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold min-w-[260px]"
                  >
                    {purchaseRequests.length === 0 && <option value="">-- Belum ada PR --</option>}
                    {purchaseRequests.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.prNumber} — {pr.materialName} ({pr.qtyRequested} {pr.unit})
                      </option>
                    ))}
                  </select>
                </div>
                {activeComparePr && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteForm((f) => ({
                        ...f,
                        prId: activeComparePr.id,
                        quotedPrice: activeComparePr.estimatedUnitPrice || 0,
                      }));
                      setShowNewQuoteModal(true);
                    }}
                    className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah Penawaran Supplier
                  </button>
                )}
              </div>

              {activeComparePr && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800">
                      Supplier Comparison untuk {activeComparePr.prNumber}: {activeComparePr.materialName} (Butuh{' '}
                      {activeComparePr.qtyRequested.toLocaleString('id-ID')} {activeComparePr.unit})
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Sistem otomatis menandai harga termurah &amp; lead time tercepat.
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                          <th className="py-2.5 px-3 border-r border-slate-200">Supplier</th>
                          <th className="py-2.5 px-3 border-r border-slate-200 text-right">Harga / Unit</th>
                          <th className="py-2.5 px-3 border-r border-slate-200 text-right">Est. Total</th>
                          <th className="py-2.5 px-3 border-r border-slate-200 text-center">Lead Time</th>
                          <th className="py-2.5 px-3 border-r border-slate-200 text-right">MOQ</th>
                          <th className="py-2.5 px-3 border-r border-slate-200">Termin</th>
                          <th className="py-2.5 px-3 border-r border-slate-200">Rekomendasi</th>
                          <th className="py-2.5 px-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activeQuotesForPr.map((q) => {
                          const isCheapest = q.quotedPrice === lowestQuotePrice;
                          const isFastest = q.leadTimeDays === fastestLeadTime;
                          const estTotal = Math.max(activeComparePr.qtyRequested, q.minOrderQty || 0) * q.quotedPrice;
                          return (
                            <tr key={q.id} className={q.isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}>
                              <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-slate-900">
                                {q.supplierName}
                                <div className="text-[11px] text-slate-500 font-normal">{q.notes || '-'}</div>
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-slate-900">
                                {formatRupiah(q.quotedPrice)}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono text-emerald-700 font-bold">
                                {formatRupiah(estTotal)}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-center font-semibold">
                                {q.leadTimeDays} hari
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono">
                                {q.minOrderQty} {q.unit}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-xs">{q.paymentTerms}</td>
                              <td className="py-2.5 px-3 border-r border-slate-200">
                                <div className="flex flex-wrap gap-1">
                                  {isCheapest && (
                                    <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                      Termurah
                                    </span>
                                  )}
                                  {isFastest && (
                                    <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                                      Tercepat
                                    </span>
                                  )}
                                  {q.isSelected && (
                                    <span className="px-2 py-0.5 rounded bg-[#2A1810] text-white text-[10px] font-bold">
                                      Dipilih ✓
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleConvertQuoteToPo(q)}
                                    className="h-7 px-2.5 rounded-md bg-[#2A1810] hover:bg-black text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Pilih &amp; Buat PO
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirm({
                                        title: 'Hapus Penawaran Supplier?',
                                        description: `Apakah Anda yakin ingin menghapus penawaran dari "${q.supplierName}"?`,
                                        onConfirm: () =>
                                          persistSop(
                                            {
                                              ...sopData,
                                              supplierQuotations: supplierQuotations.filter((x) => x.id !== q.id),
                                            },
                                            'Penawaran supplier dihapus'
                                          ),
                                      })
                                    }
                                    className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {activeQuotesForPr.length === 0 && (
                          <tr>
                            <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                              Belum ada penawaran supplier untuk PR ini. Klik <b>+ Tambah Penawaran Supplier</b> untuk membandingkan harga.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PO SUPPLIER & PURCHASE APPROVAL */}
          {activeTab === 'po_approval' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Purchase Order (PO) ke Supplier &amp; Purchase Approval
                </span>
                <span className="text-[11px] text-slate-500">
                  {canApprovePo ? 'Role Anda berhak ACC / Tolak PO Supplier' : 'Approval PO dilakukan oleh Owner / Admin / Finance'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                      <th className="py-2.5 px-3 border-r border-slate-200">No. PO Supplier</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Supplier</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Material &amp; Ref PR</th>
                      <th className="py-2.5 px-3 border-r border-slate-200 text-right">Qty</th>
                      <th className="py-2.5 px-3 border-r border-slate-200 text-right">Total Nilai PO</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Est. Tiba</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Purchase Approval</th>
                      <th className="py-2.5 px-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {supplierPos.map((po) => (
                      <tr key={po.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-bold text-[#2A1810]">
                          {po.poNumber}
                          <div className="text-[11px] text-slate-400 font-normal">{po.poDate}</div>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-slate-900">
                          {po.supplierName}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200">
                          <div className="font-semibold text-slate-800">{po.materialName}</div>
                          <div className="text-[11px] text-slate-500">
                            {po.prNumber} • PO: {po.poRefCode}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono">
                          {po.qtyOrdered.toLocaleString('id-ID')} {po.unit}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-emerald-700">
                          {formatRupiah(po.totalAmount)}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-xs">{po.expectedDeliveryDate}</td>
                        <td className="py-2.5 px-3 border-r border-slate-200">
                          {po.approvalStatus === 'APPROVED' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                              <CheckCircle2 className="h-3 w-3" /> ACC ({po.approvedBy})
                            </span>
                          ) : po.approvalStatus === 'REJECTED' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
                              <XCircle className="h-3 w-3" /> Ditolak
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                              <Clock className="h-3 w-3" /> Menunggu Approval
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {po.approvalStatus === 'PENDING_APPROVAL' && canApprovePo && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApprovePo(po.id, 'APPROVED')}
                                  className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  ACC PO
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApprovePo(po.id, 'REJECTED')}
                                  className="h-7 px-2.5 rounded-md border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                                >
                                  Tolak
                                </button>
                              </>
                            )}
                            {po.approvalStatus === 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => setActiveTab('delivery')}
                                className="h-7 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                              >
                                Lacak Kirim
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirm({
                                  title: 'Hapus PO Supplier?',
                                  description: `Apakah Anda yakin ingin menghapus ${po.poNumber} (${po.supplierName})?`,
                                  onConfirm: () =>
                                    persistSop(
                                      {
                                        ...sopData,
                                        supplierPurchaseOrders: supplierPos.filter((x) => x.id !== po.id),
                                      },
                                      `PO Supplier ${po.poNumber} dihapus`
                                    ),
                                })
                              }
                              className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {supplierPos.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                          Belum ada PO Supplier. Buat dari tab <b>2. Penawaran &amp; Comparison</b>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: MATERIAL DELIVERY TRACKING */}
          {activeTab === 'delivery' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Material Delivery Tracking &amp; Penerimaan Gudang
                </span>
                <span className="text-[11px] text-slate-500">
                  Update status kirim, surat jalan supplier, jumlah diterima, dan hasil QC kain/aksesoris.
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                      <th className="py-2.5 px-3 border-r border-slate-200">PO Supplier</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Material &amp; Qty Order</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Status Pengiriman</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">No. Surat Jalan</th>
                      <th className="py-2.5 px-3 border-r border-slate-200 text-right">Qty Diterima</th>
                      <th className="py-2.5 px-3 border-r border-slate-200">Tgl Tiba</th>
                      <th className="py-2.5 px-3">QC Material</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {supplierPos
                      .filter((po) => po.approvalStatus === 'APPROVED')
                      .map((po) => (
                        <tr key={po.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-bold text-[#2A1810]">
                            {po.poNumber}
                            <div className="text-[11px] font-sans font-semibold text-slate-600">{po.supplierName}</div>
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <div className="font-semibold text-slate-900">{po.materialName}</div>
                            <div className="text-[11px] text-slate-500">
                              Order: {po.qtyOrdered.toLocaleString('id-ID')} {po.unit} • Est: {po.expectedDeliveryDate}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <select
                              value={po.deliveryStatus}
                              onChange={(e) =>
                                handleUpdateDelivery(po.id, {
                                  deliveryStatus: e.target.value as MaterialDeliveryStatus,
                                  ...(e.target.value === 'RECEIVED_FULL' && !po.actualArrivalDate
                                    ? { actualArrivalDate: new Date().toISOString().slice(0, 10), receivedQty: po.qtyOrdered }
                                    : {}),
                                })
                              }
                              className="h-8 px-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                            >
                              <option value="ORDERED">Ordered</option>
                              <option value="IN_TRANSIT">Dalam Pengiriman</option>
                              <option value="PARTIAL_RECEIVED">Diterima Sebagian</option>
                              <option value="RECEIVED_FULL">Diterima Lengkap</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <input
                              type="text"
                              value={po.supplierDeliveryNoteNo}
                              onChange={(e) => handleUpdateDelivery(po.id, { supplierDeliveryNoteNo: e.target.value })}
                              placeholder="No. SJ Supplier"
                              className="h-8 w-32 px-2 rounded border border-slate-200 text-xs"
                            />
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 text-right">
                            <input
                              type="number"
                              value={po.receivedQty}
                              onChange={(e) => handleUpdateDelivery(po.id, { receivedQty: Number(e.target.value) || 0 })}
                              className="h-8 w-20 px-2 rounded border border-slate-200 text-right font-mono text-xs"
                            />
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <input
                              type="date"
                              value={po.actualArrivalDate}
                              onChange={(e) => handleUpdateDelivery(po.id, { actualArrivalDate: e.target.value })}
                              className="h-8 px-2 rounded border border-slate-200 text-xs"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={po.qcStatus}
                              onChange={(e) => handleUpdateDelivery(po.id, { qcStatus: e.target.value as MaterialQcStatus })}
                              className={`h-8 px-2 rounded-lg border text-xs font-bold ${
                                po.qcStatus === 'PASS'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : po.qcStatus === 'REJECT'
                                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                            >
                              <option value="PENDING">Pending QC</option>
                              <option value="PASS">PASS</option>
                              <option value="CONDITIONAL">CONDITIONAL</option>
                              <option value="REJECT">REJECT</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    {supplierPos.filter((po) => po.approvalStatus === 'APPROVED').length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                          Belum ada PO Supplier yang sudah ACC untuk dilacak pengirimannya.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: SUPPLIER PERFORMANCE & HISTORI HARGA PEMBELIAN */}
          {activeTab === 'performance_history' && (
            <div className="space-y-4">
              {/* Supplier Performance */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-orange-600" />
                    Supplier Performance (Ketepatan Waktu &amp; Kualitas Material)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                        <th className="py-2.5 px-3 border-r border-slate-200">Nama Supplier</th>
                        <th className="py-2.5 px-3 border-r border-slate-200 text-right">Total PO</th>
                        <th className="py-2.5 px-3 border-r border-slate-200 text-right">Total Belanja</th>
                        <th className="py-2.5 px-3 border-r border-slate-200 text-center">On-Time Delivery</th>
                        <th className="py-2.5 px-3 text-center">QC Pass Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {supplierPerformance.map((sp) => {
                        const onTimePct = sp.deliveredCount > 0 ? Math.round((sp.onTimeCount / sp.deliveredCount) * 100) : 0;
                        const qcPct = sp.qcCheckedCount > 0 ? Math.round((sp.qcPassCount / sp.qcCheckedCount) * 100) : 0;
                        return (
                          <tr key={sp.supplierName} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-slate-900">
                              {sp.supplierName}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono">{sp.totalPos} PO</td>
                            <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-emerald-700">
                              {formatRupiah(sp.totalSpend)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200 text-center font-semibold">
                              {sp.deliveredCount > 0 ? `${onTimePct}% (${sp.onTimeCount}/${sp.deliveredCount})` : '-'}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold">
                              {sp.qcCheckedCount > 0 ? `${qcPct}% (${sp.qcPassCount}/${sp.qcCheckedCount})` : '-'}
                            </td>
                          </tr>
                        );
                      })}
                      {supplierPerformance.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                            Belum ada transaksi PO Supplier untuk dihitung performanya.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Histori Harga Pembelian */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">Histori Harga Pembelian &amp; Penawaran Material</span>
                  <div className="relative">
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter nama material / supplier..."
                      className="h-8 w-56 pl-3 pr-7 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                        <th className="py-2.5 px-3 border-r border-slate-200">Tanggal</th>
                        <th className="py-2.5 px-3 border-r border-slate-200">Material</th>
                        <th className="py-2.5 px-3 border-r border-slate-200">Supplier</th>
                        <th className="py-2.5 px-3 border-r border-slate-200 text-right">Harga / Unit</th>
                        <th className="py-2.5 px-3">Sumber Referensi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {priceHistoryRows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 border-r border-slate-200 text-xs">{row.date}</td>
                          <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-900">
                            {row.materialName}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-200 text-slate-700">{row.supplierName}</td>
                          <td className="py-2 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#2A1810]">
                            {formatRupiah(row.price)} / {row.unit}
                          </td>
                          <td className="py-2 px-3 text-xs">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                row.source === 'PO' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {row.source}: {row.refNo}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {priceHistoryRows.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                            Belum ada histori harga pembelian.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL BUAT PURCHASE REQUEST */}
      {showNewPrModal && (
        <div className="fixed inset-0 z-[900] bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setShowNewPrModal(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Buat Purchase Request (PR) Baru</h3>
              <button type="button" onClick={() => setShowNewPrModal(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Nama Material / Kain / Aksesoris *</label>
                <input
                  type="text"
                  value={prForm.materialName}
                  onChange={(e) => setPrForm({ ...prForm, materialName: e.target.value })}
                  placeholder="Contoh: Kain Toyobo Fodu Hitam"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ref. PO / SPK</label>
                <input
                  type="text"
                  value={prForm.poRefCode}
                  onChange={(e) => setPrForm({ ...prForm, poRefCode: e.target.value })}
                  placeholder="PO-AHG-2026-001"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
                <select
                  value={prForm.category}
                  onChange={(e) => setPrForm({ ...prForm, category: e.target.value as PurchaseRequestItem['category'] })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="Kain Utama">Kain Utama</option>
                  <option value="Furing / Kombinasi">Furing / Kombinasi</option>
                  <option value="Aksesoris">Aksesoris</option>
                  <option value="Packing">Packing</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Qty Dibutuhkan</label>
                <input
                  type="number"
                  value={prForm.qtyRequested}
                  onChange={(e) => setPrForm({ ...prForm, qtyRequested: Number(e.target.value) || 0 })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Satuan</label>
                <input
                  type="text"
                  value={prForm.unit}
                  onChange={(e) => setPrForm({ ...prForm, unit: e.target.value })}
                  placeholder="Yard / Meter / Kg / Pcs"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Est. Harga / Unit (Rp)</label>
                <input
                  type="number"
                  value={prForm.estimatedUnitPrice}
                  onChange={(e) => setPrForm({ ...prForm, estimatedUnitPrice: Number(e.target.value) || 0 })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Dibutuhkan</label>
                <input
                  type="date"
                  value={prForm.neededDate}
                  onChange={(e) => setPrForm({ ...prForm, neededDate: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
                <input
                  type="text"
                  value={prForm.notes}
                  onChange={(e) => setPrForm({ ...prForm, notes: e.target.value })}
                  placeholder="Spesifikasi warna / lebar kain / dll"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowNewPrModal(false)} className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer">
                Batal
              </button>
              <button type="button" onClick={handleCreatePr} className="h-9 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold cursor-pointer">
                Simpan PR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH PENAWARAN SUPPLIER */}
      {showNewQuoteModal && (
        <div className="fixed inset-0 z-[900] bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setShowNewQuoteModal(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Input Penawaran Harga Supplier</h3>
              <button type="button" onClick={() => setShowNewQuoteModal(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Pilih dari Database Supplier</label>
                <select
                  value={quoteForm.supplierId}
                  onChange={(e) => {
                    const sup = suppliers.find((s) => s.id === e.target.value);
                    setQuoteForm({
                      ...quoteForm,
                      supplierId: e.target.value,
                      supplierName: sup?.storeName || '',
                    });
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="">-- Ketik Manual / Pilih Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.uniqueCode} — {s.storeName}
                    </option>
                  ))}
                </select>
              </div>
              {!quoteForm.supplierId && (
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Atau Nama Supplier Manual *</label>
                  <input
                    type="text"
                    value={quoteForm.supplierName}
                    onChange={(e) => setQuoteForm({ ...quoteForm, supplierName: e.target.value })}
                    placeholder="Contoh: Toko Tekstil Maju Jaya"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Harga Penawaran / Unit (Rp)</label>
                <input
                  type="number"
                  value={quoteForm.quotedPrice}
                  onChange={(e) => setQuoteForm({ ...quoteForm, quotedPrice: Number(e.target.value) || 0 })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lead Time Kirim (Hari)</label>
                <input
                  type="number"
                  value={quoteForm.leadTimeDays}
                  onChange={(e) => setQuoteForm({ ...quoteForm, leadTimeDays: Number(e.target.value) || 1 })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Min Order Qty (MOQ)</label>
                <input
                  type="number"
                  value={quoteForm.minOrderQty}
                  onChange={(e) => setQuoteForm({ ...quoteForm, minOrderQty: Number(e.target.value) || 1 })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Termin Pembayaran</label>
                <input
                  type="text"
                  value={quoteForm.paymentTerms}
                  onChange={(e) => setQuoteForm({ ...quoteForm, paymentTerms: e.target.value })}
                  placeholder="COD / Tempo 14 Hari"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
                <input
                  type="text"
                  value={quoteForm.notes}
                  onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowNewQuoteModal(false)} className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer">
                Batal
              </button>
              <button type="button" onClick={handleAddQuote} className="h-9 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold cursor-pointer">
                Simpan Penawaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[999] bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-slate-900">{deleteConfirm.title}</h3>
                <p className="text-xs text-slate-600 mt-1">{deleteConfirm.description}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setDeleteConfirm(null)} className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer">
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteConfirm.onConfirm();
                  setDeleteConfirm(null);
                }}
                className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Ya, Yakin Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
