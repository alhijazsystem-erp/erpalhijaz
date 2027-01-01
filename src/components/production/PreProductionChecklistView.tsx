'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Send,
  Sparkles,
  Package,
  X,
} from 'lucide-react';
import { GarmentSopStatePayload, INITIAL_GARMENT_SOP_DATA } from '@/lib/garmentSopTypes';
import {
  PRE_PROD_CATEGORY_LABELS,
  PreProdItemCategory,
  PreProductionCheckItem,
  PreProductionChecklistRecord,
} from '@/lib/preProductionTypes';
import { PurchaseRequestItem } from '@/lib/purchasingTypes';

interface PreProductionChecklistViewProps {
  operatorName?: string;
  onNavigateTab?: (tab: string) => void;
}

export const PreProductionChecklistView: React.FC<PreProductionChecklistViewProps> = ({
  operatorName = 'Tim Persiapan',
  onNavigateTab,
}) => {
  const [sopData, setSopData] = useState<GarmentSopStatePayload>(INITIAL_GARMENT_SOP_DATA);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [filterCat, setFilterCat] = useState<'ALL' | PreProdItemCategory | 'BUYER' | 'GARMENT' | 'KURANG'>('ALL');
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [buyerNotifyModal, setBuyerNotifyModal] = useState<{
    buyerName: string;
    buyerPhone: string;
    message: string;
    itemsCount: number;
  } | null>(null);
  const isSavingRef = useRef(false);

  const fetchSop = useCallback(() => {
    if (isSavingRef.current) return;
    fetch(`/api/garment-sop?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const payload = json?.data ?? json;
        if (payload && Array.isArray(payload.orders)) {
          setSopData(payload);
          setSelectedOrderId((prev) => prev || payload.orders[0]?.id || '');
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

  const selectedOrder = useMemo(
    () => sopData.orders.find((o) => o.id === selectedOrderId) || sopData.orders[0] || null,
    [sopData.orders, selectedOrderId]
  );

  const buildDefaultItemsForOrder = useCallback(
    (orderId: string): PreProductionCheckItem[] => {
      const ord = sopData.orders.find((o) => o.id === orderId);
      if (!ord) return [];
      const fix = sopData.commercialFixOrders?.[orderId];
      const quo = (sopData.quotationItems || []).find(
        (q) => q.convertedToPoCode === ord.code || (fix?.quotationRefNo && q.quotationNo === fix.quotationRefNo)
      );
      const style = sopData.styleMasters?.[orderId];
      const qtyOrder = ord.estimatedQty || 100;

      const items: PreProductionCheckItem[] = [];
      const seen = new Set<string>();

      const pushItem = (item: Omit<PreProductionCheckItem, 'id'>) => {
        const key = `${item.category}::${item.itemName.toLowerCase().trim()}`;
        if (!item.itemName.trim() || seen.has(key)) return;
        seen.add(key);
        items.push({ ...item, id: `pre-${Date.now()}-${items.length + 1}` });
      };

      // 1. Dari Style Master BOM jika ada
      (style?.bomItems || []).forEach((b) => {
        const cat: PreProdItemCategory =
          b.category === 'Kain Utama' || b.category === 'Kain Kombinasi/Furing' ? 'BAHAN_BAKU' : 'AKSESORIS';
        pushItem({
          category: cat,
          itemName: b.materialName,
          provider: b.provider || 'Garment',
          qtyNeeded: Math.ceil((Number(b.consumptionPerPcs) || 1) * qtyOrder),
          unit: b.unit || 'Pcs',
          qtyReady: Number(b.readyQty) || 0,
          isReady: Boolean(b.isReadyChecked),
          notes: b.notes || '',
        });
      });

      // 2. Dari Fix Order: Kain & Aksesoris & Proses (Bordir/Sablon/Washing)
      (fix?.fabricTestReport?.fabricNames || []).forEach((fn) => {
        if (!fn?.trim()) return;
        pushItem({
          category: 'BAHAN_BAKU',
          itemName: fn.trim(),
          provider: ord.businessModel === 'CMT' ? 'Buyer' : 'Garment',
          qtyNeeded: Math.ceil(qtyOrder * 1.5),
          unit: 'Yard',
          qtyReady: 0,
          isReady: false,
          notes: 'Dari data kain Fix Order',
        });
      });

      (fix?.accessories || []).forEach((acc) => {
        if (!acc.name?.trim()) return;
        const perPcs = parseFloat((acc.qtyPerPcs || '1').replace(/[^\d.]/g, '')) || 1;
        pushItem({
          category: 'AKSESORIS',
          itemName: acc.name.trim(),
          provider: acc.handler === 'Buyer' ? 'Buyer' : 'Garment',
          qtyNeeded: Math.ceil(perPcs * qtyOrder),
          unit: 'Pcs',
          qtyReady: 0,
          isReady: false,
          notes: acc.note || '',
        });
      });

      (fix?.selectedProcesses || []).forEach((proc) => {
        if (proc === 'Bordir/Sablon' || proc === 'Washing') {
          pushItem({
            category: 'BORDIR_SABLON_WASHING',
            itemName: `Jasa / Persiapan ${proc}`,
            provider: 'Garment',
            qtyNeeded: qtyOrder,
            unit: 'Pcs',
            qtyReady: 0,
            isReady: false,
            notes: 'Proses pra-produksi / jasa luar sesuai Fix Order',
          });
        }
      });

      // 3. Dari Quotation CMT Bahan Baku
      (quo?.cmtAgreement?.bahanBaku?.items || []).forEach((row) => {
        if (!row.label?.trim()) return;
        const isFabric = row.label.toLowerCase().includes('kain');
        pushItem({
          category: isFabric ? 'BAHAN_BAKU' : 'AKSESORIS',
          itemName: row.label.trim(),
          provider: row.handler === 'Buyer' ? 'Buyer' : 'Garment',
          qtyNeeded: isFabric ? Math.ceil(qtyOrder * 1.5) : qtyOrder,
          unit: isFabric ? 'Yard' : 'Pcs',
          qtyReady: 0,
          isReady: false,
          notes: 'Dari Perjanjian CMT Quotation',
        });
      });

      // 4. Kelengkapan standar pra-produksi
      pushItem({
        category: 'KELENGKAPAN_LAIN',
        itemName: 'Pola & Marker Final (Size Chart ACC)',
        provider: 'Garment',
        qtyNeeded: 1,
        unit: 'Set',
        qtyReady: 0,
        isReady: false,
        notes: 'Wajib dicek sebelum turun potong',
      });
      pushItem({
        category: 'KELENGKAPAN_LAIN',
        itemName: 'Sample ACC Buyer & Panduan Jahit',
        provider: 'Garment',
        qtyNeeded: 1,
        unit: 'Pcs',
        qtyReady: 0,
        isReady: false,
        notes: 'Acuan QC & Line Sewing',
      });

      return items;
    },
    [sopData.orders, sopData.commercialFixOrders, sopData.quotationItems, sopData.styleMasters]
  );

  const [localRecord, setLocalRecord] = useState<PreProductionChecklistRecord | null>(null);

  useEffect(() => {
    if (!selectedOrder) {
      setLocalRecord(null);
      return;
    }
    const existing = sopData.preProductionChecklists?.[selectedOrder.id];
    if (existing) {
      setLocalRecord(existing);
    } else {
      setLocalRecord({
        orderId: selectedOrder.id,
        items: buildDefaultItemsForOrder(selectedOrder.id),
        picName: operatorName,
        notes: '',
        updatedAt: new Date().toISOString(),
      });
    }
    setDirty(false);
  }, [selectedOrder, sopData.preProductionChecklists, buildDefaultItemsForOrder, operatorName]);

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
        setTimeout(() => setSaveNotice(null), 3000);
      }
    } catch (err) {
      console.warn('Gagal menyimpan Pra-Produksi:', err);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const updateItems = (updater: (items: PreProductionCheckItem[]) => PreProductionCheckItem[]) => {
    if (!localRecord) return;
    setLocalRecord({
      ...localRecord,
      items: updater(localRecord.items),
      updatedAt: new Date().toISOString(),
    });
    setDirty(true);
  };

  const handleSaveChecklist = () => {
    if (!selectedOrder || !localRecord) return;
    setDirty(false);
    persistSop(
      {
        ...sopData,
        preProductionChecklists: {
          ...(sopData.preProductionChecklists || {}),
          [selectedOrder.id]: localRecord,
        },
      },
      `Kelengkapan Pra-Produksi ${selectedOrder.code} tersimpan!`
    );
  };

  const handleSyncFromSpk = () => {
    if (!selectedOrder || !localRecord) return;
    const freshDefaults = buildDefaultItemsForOrder(selectedOrder.id);
    const existingKeys = new Set(
      localRecord.items.map((i) => `${i.category}::${i.itemName.toLowerCase().trim()}`)
    );
    const toAdd = freshDefaults.filter(
      (i) => !existingKeys.has(`${i.category}::${i.itemName.toLowerCase().trim()}`)
    );
    if (toAdd.length === 0) {
      setSaveNotice('Semua item dari SPK / Fix Order sudah ada di daftar');
      setTimeout(() => setSaveNotice(null), 2500);
      return;
    }
    updateItems((prev) => [...prev, ...toAdd]);
    setSaveNotice(`${toAdd.length} item baru ditarik dari SPK / Fix Order (klik Simpan)`);
    setTimeout(() => setSaveNotice(null), 2800);
  };

  const handleAddItem = () => {
    updateItems((prev) => [
      ...prev,
      {
        id: `pre-${Date.now()}`,
        category: 'AKSESORIS',
        itemName: 'Item Kelengkapan Baru',
        provider: 'Garment',
        qtyNeeded: selectedOrder?.estimatedQty || 100,
        unit: 'Pcs',
        qtyReady: 0,
        isReady: false,
        notes: '',
      },
    ]);
  };

  // Send single short item or all short items to Purchasing as Purchase Request (PR)
  const handleSendToPurchasing = (targetItems: PreProductionCheckItem[]) => {
    if (!selectedOrder || !localRecord) return;
    const existingPrs = sopData.purchaseRequests || [];
    let counter = existingPrs.length + 1;
    const newPrs: PurchaseRequestItem[] = [];
    const prNumberMap = new Map<string, string>();

    targetItems.forEach((item) => {
      if (item.provider === 'Buyer') return;
      const shortage = Math.max(0, (Number(item.qtyNeeded) || 0) - (Number(item.qtyReady) || 0));
      if (shortage <= 0 || item.isReady || item.linkedPrNumber) return;
      const seq = String(counter++).padStart(3, '0');
      const prNumber = `PR-${new Date().getFullYear()}-${seq}`;
      prNumberMap.set(item.id, prNumber);
      newPrs.push({
        id: `pr-prep-${Date.now()}-${counter}`,
        prNumber,
        requestDate: new Date().toISOString().slice(0, 10),
        neededDate: selectedOrder.dueDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        poRefCode: selectedOrder.code,
        materialName: item.itemName,
        category:
          item.category === 'BAHAN_BAKU'
            ? 'Kain Utama'
            : item.category === 'AKSESORIS'
              ? 'Aksesoris'
              : 'Lainnya',
        qtyRequested: shortage,
        unit: item.unit || 'Pcs',
        estimatedUnitPrice: 0,
        requestedBy: `${operatorName} (Pra-Produksi)`,
        status: 'OPEN',
        notes: `Kekurangan Pra-Produksi (${PRE_PROD_CATEGORY_LABELS[item.category]}) • Penyedia: ${item.provider}`,
        updatedAt: new Date().toISOString(),
      });
    });

    if (newPrs.length === 0) {
      setSaveNotice('Tidak ada item kurang baru yang perlu dikirim ke Purchasing');
      setTimeout(() => setSaveNotice(null), 2500);
      return;
    }

    const updatedRecord: PreProductionChecklistRecord = {
      ...localRecord,
      items: localRecord.items.map((it) =>
        prNumberMap.has(it.id) ? { ...it, linkedPrNumber: prNumberMap.get(it.id) } : it
      ),
      updatedAt: new Date().toISOString(),
    };
    setLocalRecord(updatedRecord);
    setDirty(false);

    persistSop(
      {
        ...sopData,
        purchaseRequests: [...newPrs, ...existingPrs],
        preProductionChecklists: {
          ...(sopData.preProductionChecklists || {}),
          [selectedOrder.id]: updatedRecord,
        },
      },
      `${newPrs.length} permintaan kekurangan berhasil dikirim ke Purchasing (PR)!`
    );
  };

  // Send missing Buyer-provided items notification & open WhatsApp message to Buyer
  const handleRequestFromBuyer = (targetItems: PreProductionCheckItem[]) => {
    if (!selectedOrder || !localRecord) return;
    const eligible = targetItems.filter((item) => {
      const shortage = Math.max(0, (Number(item.qtyNeeded) || 0) - (Number(item.qtyReady) || 0));
      return item.provider === 'Buyer' && !item.isReady && shortage > 0;
    });
    if (eligible.length === 0) {
      setSaveNotice('Tidak ada item kurang tanggungan Buyer');
      setTimeout(() => setSaveNotice(null), 2500);
      return;
    }

    const nowIso = new Date().toISOString();
    const idSet = new Set(eligible.map((i) => i.id));
    const updatedRecord: PreProductionChecklistRecord = {
      ...localRecord,
      items: localRecord.items.map((it) =>
        idSet.has(it.id) ? { ...it, buyerRequestedAt: nowIso } : it
      ),
      updatedAt: nowIso,
    };
    setLocalRecord(updatedRecord);
    setDirty(false);

    persistSop(
      {
        ...sopData,
        preProductionChecklists: {
          ...(sopData.preProductionChecklists || {}),
          [selectedOrder.id]: updatedRecord,
        },
      },
      `Notifikasi permintaan ${eligible.length} item ke Buyer (${selectedOrder.buyerName}) tersimpan!`
    );

    const fixPhone = sopData.commercialFixOrders?.[selectedOrder.id]?.buyerPhone || '';
    const profilePhone =
      (sopData.buyerProfiles || []).find(
        (b) => b.ownerName?.toLowerCase().trim() === selectedOrder.buyerName?.toLowerCase().trim()
      )?.ownerPhone || '';
    const rawPhone = (fixPhone || profilePhone).replace(/[^\d]/g, '');
    const waPhone = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone;

    const lines = eligible.map((it, idx) => {
      const shortage = Math.max(0, (Number(it.qtyNeeded) || 0) - (Number(it.qtyReady) || 0));
      return `${idx + 1}. ${it.itemName} — Kurang: ${shortage.toLocaleString('id-ID')} ${it.unit}`;
    });

    const message = [
      `Halo *${selectedOrder.buyerName}*, kami dari Tim Pra-Produksi *Al Hijaz Garment*.`,
      `Untuk kelancaran produksi SPK *${selectedOrder.code}* (${selectedOrder.productName} • ${selectedOrder.estimatedQty} Pcs, Deadline: ${selectedOrder.dueDate}), berikut kelengkapan bahan/aksesoris tanggungan *Buyer* yang masih kurang:`,
      '',
      ...lines,
      '',
      'Mohon bantuannya untuk segera dikirimkan ke workshop agar bisa langsung masuk jadwal produksi. Terima kasih.',
    ].join('\n');

    setBuyerNotifyModal({
      buyerName: selectedOrder.buyerName,
      buyerPhone: waPhone,
      message,
      itemsCount: eligible.length,
    });
  };

  const items = localRecord?.items || [];

  const summary = useMemo(() => {
    const isItemComplete = (it: PreProductionCheckItem) =>
      it.isReady || (it.qtyNeeded > 0 && it.qtyReady >= it.qtyNeeded);
    const total = items.length;
    const readyCount = items.filter(isItemComplete).length;
    const shortageItems = items.filter((it) => !isItemComplete(it));
    const byCat = (cat: PreProdItemCategory) => {
      const list = items.filter((i) => i.category === cat);
      return { total: list.length, ready: list.filter(isItemComplete).length };
    };
    return {
      total,
      readyCount,
      shortageCount: shortageItems.length,
      shortageItems,
      allReady: total > 0 && shortageItems.length === 0,
      bahan: byCat('BAHAN_BAKU'),
      aksesoris: byCat('AKSESORIS'),
      proses: byCat('BORDIR_SABLON_WASHING'),
      lain: byCat('KELENGKAPAN_LAIN'),
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const shortage = Math.max(0, (Number(it.qtyNeeded) || 0) - (Number(it.qtyReady) || 0));
      if (filterCat === 'BUYER') return it.provider === 'Buyer';
      if (filterCat === 'GARMENT') return it.provider === 'Garment';
      if (filterCat === 'KURANG') return !it.isReady && shortage > 0;
      if (filterCat !== 'ALL') return it.category === filterCat;
      return true;
    });
  }, [items, filterCat]);

  return (
    <div className="space-y-4 text-[13px]">
      {/* Header Clean Accurate-style */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold">
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>TIM PRA-PRODUKSI &amp; KELENGKAPAN SPK</span>
              </span>
              {selectedOrder && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                    summary.allReady
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {summary.allReady
                    ? 'SIAP TURUN PRODUKSI (100% LENGKAP ✓)'
                    : `BELUM LENGKAP (${summary.shortageCount} ITEM KURANG)`}
                </span>
              )}
              {dirty && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                  Belum Disimpan
                </span>
              )}
              {saveNotice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{saveNotice}</span>
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
              Cek Kelengkapan Pra-Produksi (Bahan, Aksesoris, Bordir/Sablon/Washing)
            </h1>
            <p className="text-xs text-slate-500">
              Pastikan seluruh bahan baku, aksesoris, dan jasa proses luar lengkap sebelum masuk lantai produksi. Item yang kurang bisa langsung dikirim ke Purchasing (PR).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedOrder?.id || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 text-xs font-semibold min-w-[250px]"
            >
              {sopData.orders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {ord.code} — {ord.buyerName} • {ord.productName} ({ord.estimatedQty} Pcs)
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveChecklist}
              className="h-9 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{dirty ? 'Simpan Kelengkapan' : 'Tersimpan'}</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">1. Bahan Baku</span>
            <span className="text-base font-extrabold text-slate-900">
              {summary.bahan.ready} / {summary.bahan.total} Ready
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">2. Aksesoris</span>
            <span className="text-base font-extrabold text-slate-900">
              {summary.aksesoris.ready} / {summary.aksesoris.total} Ready
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">3. Bordir / Sablon / Washing</span>
            <span className="text-base font-extrabold text-slate-900">
              {summary.proses.ready} / {summary.proses.total} Ready
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] text-slate-500 font-medium block">4. Kelengkapan Lain</span>
            <span className="text-base font-extrabold text-slate-900">
              {summary.lain.ready} / {summary.lain.total} Ready
            </span>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      {isLoading ? (
        <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Memuat data SPK Pra-Produksi...
        </div>
      ) : !selectedOrder ? (
        <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Belum ada SPK aktif.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          {/* Toolbar */}
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['ALL', `Semua (${items.length})`],
                  ['BAHAN_BAKU', 'Bahan Baku'],
                  ['AKSESORIS', 'Aksesoris'],
                  ['BORDIR_SABLON_WASHING', 'Bordir/Sablon/Washing'],
                  ['KELENGKAPAN_LAIN', 'Kelengkapan Lain'],
                  ['BUYER', 'Penyedia: Buyer'],
                  ['GARMENT', 'Penyedia: Garment'],
                  ['KURANG', `Masih Kurang (${summary.shortageCount})`],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilterCat(k)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    filterCat === k
                      ? 'bg-[#2A1810] text-white border-[#2A1810]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSyncFromSpk}
                className="h-8 px-3 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tarik dari SPK / Fix Order
              </button>
              <button
                type="button"
                onClick={handleAddItem}
                className="h-8 px-3 rounded-lg bg-[#2A1810] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Item
              </button>
              <button
                type="button"
                onClick={() => handleRequestFromBuyer(summary.shortageItems)}
                className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                title="Buat notifikasi otomatis & kirim WA ke Buyer untuk item tanggungan Buyer yang masih kurang"
              >
                <Send className="h-3.5 w-3.5" />
                Minta Kekurangan Buyer (WA + Notif)
              </button>
              <button
                type="button"
                onClick={() => handleSendToPurchasing(summary.shortageItems)}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                title="Kirim kekurangan tanggungan Garment ke Purchasing sebagai Purchase Request (PR)"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim Kekurangan Garment ke Purchasing
              </button>
            </div>
          </div>

          {/* Accurate-style Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 font-semibold">
                  <th className="py-2.5 px-2.5 border-r border-slate-200 text-center">Ready</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200">Kategori</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200">Nama Kebutuhan / Item</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200">Penyedia</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Total Butuh</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Sudah Ready</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200 text-right">Kurang</th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200 text-center">Status</th>
                  <th className="py-2.5 px-2.5 text-right">Aksi / Purchasing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((it) => {
                  const shortage = Math.max(0, (Number(it.qtyNeeded) || 0) - (Number(it.qtyReady) || 0));
                  const isDone = it.isReady || (it.qtyNeeded > 0 && shortage === 0);
                  return (
                    <tr key={it.id} className={isDone ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                      <td className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            updateItems((prev) =>
                              prev.map((x) =>
                                x.id === it.id
                                  ? {
                                      ...x,
                                      isReady: checked,
                                      qtyReady: checked && x.qtyReady === 0 ? x.qtyNeeded : x.qtyReady,
                                    }
                                  : x
                              )
                            );
                          }}
                          className="h-4 w-4 accent-emerald-600 cursor-pointer"
                        />
                      </td>
                      <td className="p-1.5 border-r border-slate-200">
                        <select
                          value={it.category}
                          onChange={(e) =>
                            updateItems((prev) =>
                              prev.map((x) =>
                                x.id === it.id ? { ...x, category: e.target.value as PreProdItemCategory } : x
                              )
                            )
                          }
                          className="h-8 px-2 rounded-lg border border-slate-200 bg-white font-medium"
                        >
                          <option value="BAHAN_BAKU">Bahan Baku</option>
                          <option value="AKSESORIS">Aksesoris</option>
                          <option value="BORDIR_SABLON_WASHING">Bordir / Sablon / Washing</option>
                          <option value="KELENGKAPAN_LAIN">Kelengkapan Lain</option>
                        </select>
                      </td>
                      <td className="p-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          value={it.itemName}
                          onChange={(e) =>
                            updateItems((prev) =>
                              prev.map((x) => (x.id === it.id ? { ...x, itemName: e.target.value } : x))
                            )
                          }
                          className="w-52 h-8 px-2 rounded-lg border border-slate-200 font-semibold text-slate-900"
                        />
                      </td>
                      <td className="p-1.5 border-r border-slate-200">
                        <select
                          value={it.provider}
                          onChange={(e) =>
                            updateItems((prev) =>
                              prev.map((x) =>
                                x.id === it.id ? { ...x, provider: e.target.value as 'Buyer' | 'Garment' } : x
                              )
                            )
                          }
                          className={`h-8 px-2 rounded-lg border font-bold text-[11px] ${
                            it.provider === 'Buyer'
                              ? 'bg-blue-50 border-blue-200 text-blue-700'
                              : 'bg-orange-50 border-orange-200 text-orange-800'
                          }`}
                        >
                          <option value="Buyer">Buyer</option>
                          <option value="Garment">Garment</option>
                        </select>
                      </td>
                      <td className="p-1.5 border-r border-slate-200 text-right">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={it.qtyNeeded}
                            onChange={(e) =>
                              updateItems((prev) =>
                                prev.map((x) =>
                                  x.id === it.id ? { ...x, qtyNeeded: Number(e.target.value) || 0 } : x
                                )
                              )
                            }
                            className="w-20 h-8 px-2 rounded-lg border border-slate-200 text-right font-mono font-bold"
                          />
                          <input
                            type="text"
                            value={it.unit}
                            onChange={(e) =>
                              updateItems((prev) =>
                                prev.map((x) => (x.id === it.id ? { ...x, unit: e.target.value } : x))
                              )
                            }
                            className="w-14 h-8 px-1 rounded-lg border border-slate-200 text-center"
                          />
                        </div>
                      </td>
                      <td className="p-1.5 border-r border-slate-200 text-right">
                        <input
                          type="number"
                          min={0}
                          value={it.qtyReady}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            updateItems((prev) =>
                              prev.map((x) =>
                                x.id === it.id
                                  ? { ...x, qtyReady: val, isReady: x.qtyNeeded > 0 && val >= x.qtyNeeded }
                                  : x
                              )
                            );
                          }}
                          className="w-20 h-8 px-2 rounded-lg border border-slate-300 text-right font-mono font-bold"
                        />
                      </td>
                      <td
                        className={`p-2 border-r border-slate-200 text-right font-mono font-bold whitespace-nowrap ${
                          !isDone && shortage > 0 ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {!isDone && shortage > 0 ? `-${shortage.toLocaleString('id-ID')} ${it.unit}` : '0 ✓'}
                      </td>
                      <td className="p-2 border-r border-slate-200 text-center whitespace-nowrap">
                        {isDone ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                            Lengkap ✓
                          </span>
                        ) : it.qtyReady > 0 ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                            Kurang Sebagian
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                            Belum Ada
                          </span>
                        )}
                      </td>
                      <td className="p-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {it.provider === 'Buyer' ? (
                            !isDone && shortage > 0 && (
                              <button
                                type="button"
                                onClick={() => handleRequestFromBuyer([it])}
                                className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  it.buyerRequestedAt
                                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                                    : 'bg-sky-50 hover:bg-sky-100 border-sky-300 text-sky-800'
                                }`}
                                title={
                                  it.buyerRequestedAt
                                    ? `Sudah diminta ke Buyer pada ${new Date(it.buyerRequestedAt).toLocaleString('id-ID')}`
                                    : 'Kirim permintaan & notif otomatis ke Buyer'
                                }
                              >
                                <Send className="h-3 w-3" />
                                {it.buyerRequestedAt ? 'Diminta ke Buyer ✓' : 'Minta ke Buyer'}
                              </button>
                            )
                          ) : it.linkedPrNumber ? (
                            <button
                              type="button"
                              onClick={() => onNavigateTab && onNavigateTab('purchasing_suite')}
                              className="h-7 px-2 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold cursor-pointer"
                              title="Klik untuk buka modul Purchasing"
                            >
                              {it.linkedPrNumber} ✓
                            </button>
                          ) : (
                            !isDone &&
                            shortage > 0 && (
                              <button
                                type="button"
                                onClick={() => handleSendToPurchasing([it])}
                                className="h-7 px-2.5 rounded-md bg-orange-50 hover:bg-orange-100 border border-orange-300 text-orange-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="h-3 w-3" />
                                Minta Purchasing
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm({ id: it.id, name: it.itemName })}
                            className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                            title="Hapus Item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                      <Package className="h-6 w-6 mx-auto mb-1.5 text-slate-300" />
                      Tidak ada item pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pop-up Notifikasi & Kirim WhatsApp ke Buyer */}
      {buyerNotifyModal && (
        <div
          className="fixed inset-0 z-[999] bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setBuyerNotifyModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                  NOTIFIKASI OTOMATIS TERSIMPAN ✓
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1">
                  Permintaan Kekurangan ke Buyer: {buyerNotifyModal.buyerName}
                </h3>
                <p className="text-xs text-slate-500">
                  {buyerNotifyModal.itemsCount} item kurang sudah tercatat sebagai notifikasi di Dashboard Marketing &amp; siap dikirim via WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuyerNotifyModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. WhatsApp Buyer (format 628...)</label>
                <input
                  type="text"
                  value={buyerNotifyModal.buyerPhone}
                  onChange={(e) => setBuyerNotifyModal({ ...buyerNotifyModal, buyerPhone: e.target.value })}
                  placeholder="62812xxxxxxxx"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pesan Permintaan ke Buyer</label>
                <textarea
                  rows={7}
                  value={buyerNotifyModal.message}
                  onChange={(e) => setBuyerNotifyModal({ ...buyerNotifyModal, message: e.target.value })}
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs leading-relaxed"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(buyerNotifyModal.message);
                  setSaveNotice('Pesan permintaan Buyer disalin!');
                  setTimeout(() => setSaveNotice(null), 2200);
                }}
                className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Salin Pesan
              </button>
              <button
                type="button"
                onClick={() => {
                  const phone = buyerNotifyModal.buyerPhone.replace(/[^\d]/g, '');
                  const url = phone
                    ? `https://wa.me/${phone}?text=${encodeURIComponent(buyerNotifyModal.message)}`
                    : `https://wa.me/?text=${encodeURIComponent(buyerNotifyModal.message)}`;
                  window.open(url, '_blank');
                }}
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim WhatsApp ke Buyer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Konfirmasi Hapus */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-[999] bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-slate-900">Hapus Item Kelengkapan?</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Apakah Anda yakin ingin menghapus &quot;{deleteConfirm.name}&quot; dari daftar Pra-Produksi SPK ini?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  updateItems((prev) => prev.filter((x) => x.id !== deleteConfirm.id));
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
