'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Printer,
  QrCode,
  Receipt,
  Scale,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  Plus,
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { MockOrder } from '@/lib/mockData';
import {
  PurchasingRabItem,
  PurchasingRabOrder,
  fetchPurchasingRabsFromServer,
  getStoredPurchasingRabs,
  syncPurchasingRabsToServer,
} from '@/lib/purchasingRabService';

interface DataBelanjaRabViewProps {
  orders: MockOrder[];
  transactions: any[];
  onAddTransaction: (tx: any) => void;
  onNavigateTab: (tab: string) => void;
  onOpenBarcodeScanner?: () => void;
  onOpenFabricCalc?: () => void;
  onOpenShippingLabel?: () => void;
  onOpenSuratJalan?: () => void;
}

export const DataBelanjaRabView: React.FC<DataBelanjaRabViewProps> = ({
  orders,
  transactions,
  onAddTransaction,
  onNavigateTab,
  onOpenBarcodeScanner,
  onOpenFabricCalc,
  onOpenShippingLabel,
  onOpenSuratJalan,
}) => {
  const [rabList, setRabList] = useState<PurchasingRabOrder[]>(() => getStoredPurchasingRabs());
  const [statusFilter, setStatusFilter] = useState<'SIAP' | 'SELESAI' | 'ALL'>('SIAP');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRab, setSelectedRab] = useState<PurchasingRabOrder | null>(null);
  const [detailFilter, setDetailFilter] = useState<'UNPURCHASED' | 'ALL'>('UNPURCHASED');

  // Modal Bayar / Kas Keluar Terkait Item / SPK
  const [payModal, setPayModal] = useState<{
    rab: PurchasingRabOrder;
    item?: PurchasingRabItem;
    amount: number;
    bankAccount: 'BCA' | 'Mandiri' | 'Petty Cash';
    category: string;
    description: string;
    date: string;
  } | null>(null);

  useEffect(() => {
    fetchPurchasingRabsFromServer().then(setRabList);
    const handleUpdate = () => setRabList(getStoredPurchasingRabs());
    window.addEventListener('alhijaz-purchasing-rab-updated', handleUpdate);
    return () => window.removeEventListener('alhijaz-purchasing-rab-updated', handleUpdate);
  }, []);

  // Hitung realisasi terbeli dari transaksi keuangan berdasarkan No. SPK + item yang sudah diceklis
  const enrichedRabs = useMemo(() => {
    return rabList.map((rab) => {
      const spkUpper = (rab.spkCode || '').trim().toUpperCase();
      const matchingTx = (transactions || []).filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const txSpk = String(t.spkNumber || t.orderId || '').trim().toUpperCase();
        const desc = String(t.description || '').toUpperCase();
        return (spkUpper && spkUpper !== 'SIMULASI HPP' && (txSpk === spkUpper || desc.includes(spkUpper)));
      });
      const txTotal = matchingTx.reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const itemSpentTotal = (rab.items || []).reduce((s, it) => s + (it.purchased ? Number(it.actualSpent) || Number(it.rabAmount) || 0 : 0), 0);
      const realizedSpent = Math.max(txTotal, itemSpentTotal);
      const totalItems = (rab.items || []).length;
      const doneItems = (rab.items || []).filter((it) => it.purchased).length;
      const remainingItems = Math.max(0, totalItems - doneItems);
      const progressPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
      const isDone = totalItems > 0 && remainingItems === 0;
      return {
        ...rab,
        realizedSpent,
        totalItems,
        doneItems,
        remainingItems,
        progressPct,
        isDone,
        txCount: matchingTx.length,
      };
    });
  }, [rabList, transactions]);

  const readyCount = enrichedRabs.filter((r) => !r.isDone).length;
  const doneCount = enrichedRabs.filter((r) => r.isDone).length;
  const grandTotalRab = enrichedRabs.reduce((s, r) => s + (Number(r.totalRab) || 0), 0);
  const grandTotalRealized = enrichedRabs.reduce((s, r) => s + (Number(r.realizedSpent) || 0), 0);

  const filteredRabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRabs.filter((r) => {
      if (statusFilter === 'SIAP' && r.isDone) return false;
      if (statusFilter === 'SELESAI' && !r.isDone) return false;
      if (!q) return true;
      return (
        r.spkCode.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.colorInfo.toLowerCase().includes(q)
      );
    });
  }, [enrichedRabs, statusFilter, searchQuery]);

  const activeSelectedRab = useMemo(() => {
    if (!selectedRab) return null;
    return enrichedRabs.find((r) => r.id === selectedRab.id) || null;
  }, [enrichedRabs, selectedRab]);

  const handleToggleItemPurchased = async (rab: PurchasingRabOrder, item: PurchasingRabItem) => {
    const nextList = rabList.map((r) =>
      r.id === rab.id
        ? {
            ...r,
            updatedAt: new Date().toISOString(),
            items: r.items.map((it) =>
              it.id === item.id
                ? {
                    ...it,
                    purchased: !it.purchased,
                    actualSpent: !it.purchased ? (it.actualSpent || it.rabAmount) : 0,
                  }
                : it
            ),
          }
        : r
    );
    setRabList(nextList);
    await syncPurchasingRabsToServer(nextList);
  };

  const handleDeleteRab = async (rabId: string) => {
    const nextList = rabList.filter((r) => r.id !== rabId);
    setRabList(nextList);
    if (selectedRab?.id === rabId) setSelectedRab(null);
    await syncPurchasingRabsToServer(nextList);
  };

  const openPayForRab = (rab: PurchasingRabOrder, item?: PurchasingRabItem) => {
    const remainingRab = (rab.items || [])
      .filter((it) => !it.purchased)
      .reduce((s, it) => s + (Number(it.rabAmount) || 0), 0);
    setPayModal({
      rab,
      item,
      amount: item ? item.rabAmount : remainingRab || rab.totalRab,
      bankAccount: 'BCA',
      category: item?.name.toLowerCase().includes('kain')
        ? 'Bahan Baku Kain & Rib Utama'
        : 'Aksesoris, Kancing, Resleting & Benang',
      description: item
        ? `${item.name} (${item.packLabel}) — ${rab.customerName}`
        : `Belanja Bahan ${rab.productName} — ${rab.customerName}`,
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleConfirmPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal || payModal.amount <= 0) return;

    const txId = `tx-pur-${Date.now()}`;
    onAddTransaction({
      id: txId,
      date: payModal.date,
      type: 'EXPENSE',
      category: payModal.category,
      amount: Number(payModal.amount) || 0,
      description: `${payModal.description} (Sync Data Belanja)`,
      bankAccount: payModal.bankAccount,
      spkNumber: payModal.rab.spkCode,
    });

    const nextList = rabList.map((r) => {
      if (r.id !== payModal.rab.id) return r;
      return {
        ...r,
        updatedAt: new Date().toISOString(),
        items: r.items.map((it) => {
          if (payModal.item) {
            return it.id === payModal.item.id
              ? { ...it, purchased: true, actualSpent: Number(payModal.amount) || it.rabAmount, transactionId: txId }
              : it;
          }
          return { ...it, purchased: true, actualSpent: it.actualSpent || it.rabAmount, transactionId: txId };
        }),
      };
    });

    setRabList(nextList);
    await syncPurchasingRabsToServer(nextList);
    setPayModal(null);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar ala Al Hijaz (Espresso + Terracotta) */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FDF6F0] text-[#8C3914] border border-[#EED2C0] text-xs font-bold">
            <ShoppingBag className="h-3.5 w-3.5" /> Purchasing &amp; Logistik
          </span>
          <span className="text-sm font-bold text-slate-900">Pengadaan Bahan &amp; Pengiriman</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Boxes className="h-3.5 w-3.5 text-slate-500" /> Stok Gudang
          </button>
          {onOpenBarcodeScanner && (
            <button
              type="button"
              onClick={onOpenBarcodeScanner}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5 text-slate-500" /> Barcode Roll
            </button>
          )}
          {onOpenFabricCalc && (
            <button
              type="button"
              onClick={onOpenFabricCalc}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5 text-slate-500" /> Yard/Kg
            </button>
          )}
          {onOpenShippingLabel && (
            <button
              type="button"
              onClick={onOpenShippingLabel}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Truck className="h-3.5 w-3.5 text-slate-500" /> Label Resi
            </button>
          )}
          {onOpenSuratJalan && (
            <button
              type="button"
              onClick={onOpenSuratJalan}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-slate-500" /> Surat Jalan
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('purchasing_expenses')}
            className="h-8 px-3 rounded-lg bg-[#C85A28] hover:bg-[#B44D1F] text-white font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
          >
            <Plus className="h-3.5 w-3.5" /> Kas Keluar / Pengeluaran
          </button>
        </div>
      </div>

      {/* Main Card: Data Belanja & Patokan RAB Bahan */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-[13px]">
        <div className="px-4 py-3.5 border-b border-slate-200 bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-bold text-[#2A1810]">Data Belanja &amp; Patokan RAB Bahan</h2>
            <span className="text-xs text-slate-500">
              Siap Belanja: <b className="text-[#C85A28]">{readyCount} SPK</b> &bull; Selesai:{' '}
              <b className="text-emerald-700">{doneCount} SPK</b> &bull; Realisasi:{' '}
              <b className="text-slate-900">{formatRupiah(grandTotalRealized)}</b> / {formatRupiah(grandTotalRab)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-white p-0.5 border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStatusFilter('SIAP')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  statusFilter === 'SIAP' ? 'bg-[#2A1810] text-white' : 'text-slate-600'
                }`}
              >
                Siap Belanja ({readyCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('SELESAI')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  statusFilter === 'SELESAI' ? 'bg-[#2A1810] text-white' : 'text-slate-600'
                }`}
              >
                Selesai ({doneCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  statusFilter === 'ALL' ? 'bg-[#2A1810] text-white' : 'text-slate-600'
                }`}
              >
                Semua ({enrichedRabs.length})
              </button>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari SPK / klien / kain..."
                className="h-8 pl-8 pr-3 w-52 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-[#C85A28]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs font-semibold">
                <th className="py-3 px-3.5 border-r border-slate-200">No. SPK &amp; Tanggal</th>
                <th className="py-3 px-3.5 border-r border-slate-200">Produk &amp; Pelanggan</th>
                <th className="py-3 px-3.5 text-right border-r border-slate-200">Qty</th>
                <th className="py-3 px-3.5 border-r border-slate-200">Progres Belanja</th>
                <th className="py-3 px-3.5 text-right border-r border-slate-200">Patokan RAB</th>
                <th className="py-3 px-3.5 text-right border-r border-slate-200">Realisasi Terbeli</th>
                <th className="py-3 px-3.5 border-r border-slate-200">Status</th>
                <th className="py-3 px-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filteredRabs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                    Belum ada RAB Bahan yang dikirim dari <b>Kalkulator HPP</b>. Buka <b>Kalkulator HPP</b> lalu klik{' '}
                    <b>Kirim ke Tim Purchasing</b>.
                  </td>
                </tr>
              ) : (
                filteredRabs.map((rab) => (
                  <tr
                    key={rab.id}
                    onClick={() => setSelectedRab(rab)}
                    className="even:bg-slate-50/70 hover:bg-amber-50/40 divide-x divide-slate-200/80 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-[#2A1810]">{rab.spkCode}</div>
                      <div className="text-[11px] text-slate-400">{rab.orderDate}</div>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="font-semibold text-slate-900">
                        {rab.productName} &bull; {rab.customerName}
                      </div>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-[#FDF6F0] text-[#8C3914] border border-[#EED2C0] text-[10px] font-semibold">
                        {rab.colorInfo || 'Sesuai PO'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                      {rab.qty.toLocaleString('id-ID')} Pcs
                    </td>
                    <td className="py-2.5 px-3.5 min-w-[140px]">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-600">
                          {rab.doneItems}/{rab.totalItems} Item
                        </span>
                        <span className="font-bold text-[#2A1810]">{rab.progressPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${rab.isDone ? 'bg-emerald-600' : 'bg-[#C85A28]'}`}
                          style={{ width: `${rab.progressPct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {formatRupiah(rab.totalRab)}
                    </td>
                    <td
                      className={`py-2.5 px-3.5 text-right font-mono font-bold whitespace-nowrap ${
                        rab.realizedSpent > rab.totalRab
                          ? 'text-rose-600'
                          : rab.realizedSpent > 0
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {formatRupiah(rab.realizedSpent)}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      {rab.isDone ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                          Selesai ✓
                        </span>
                      ) : rab.doneItems > 0 ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                          Kurang {rab.remainingItems} Item
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold">
                          Siap Belanja
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {!rab.isDone && (
                          <button
                            type="button"
                            onClick={() => openPayForRab(rab)}
                            className="h-7 px-2.5 rounded-md bg-[#C85A28] hover:bg-[#B44D1F] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <CreditCard className="h-3 w-3" /> Bayar ({rab.remainingItems})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedRab(rab)}
                          className="h-7 w-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center cursor-pointer"
                          title="Lihat Rincian RAB"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRab(rab.id)}
                          className="h-7 w-7 rounded-md text-rose-500 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                          title="Hapus RAB"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Patokan RAB Bahan */}
      {activeSelectedRab && (() => {
        const itemsToShow = (activeSelectedRab.items || []).filter((it) =>
          detailFilter === 'UNPURCHASED' ? !it.purchased : true
        );
        const diff = (activeSelectedRab.totalRab || 0) - (activeSelectedRab.realizedSpent || 0);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
            <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
              {/* Espresso Header */}
              <div className="bg-[#2A1810] text-white px-5 py-4 flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-white/15 font-mono font-bold">
                      {activeSelectedRab.spkCode}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#C85A28] font-bold">
                      {activeSelectedRab.qty} Pcs
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/10">
                      Warna: {activeSelectedRab.colorInfo || 'Sesuai PO'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold mt-1.5">
                    {activeSelectedRab.productName} &bull; {activeSelectedRab.customerName}
                  </h3>
                  <p className="text-[11px] text-amber-200/80">
                    Patokan Belanja Bahan Baku, Kode Warna &amp; RAB (Sinkron Kalkulator HPP)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRab(null)}
                  className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAF8F5]">
                {/* 3 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      TOTAL PATOKAN RAB BAHAN
                    </span>
                    <span className="text-lg font-black font-mono text-slate-900">
                      {formatRupiah(activeSelectedRab.totalRab)}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Anggaran {(activeSelectedRab.items || []).length} item dari Kalkulator HPP
                    </span>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      SUDAH TERBELANJAKAN (RIIL)
                    </span>
                    <span className="text-lg font-black font-mono text-[#2A1810]">
                      {formatRupiah(activeSelectedRab.realizedSpent || 0)}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Sinkron otomatis dengan Kas Keluar Keuangan
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      diff < 0 ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase block ${
                        diff < 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      SELISIH (RAB - TERBELANJAKAN)
                    </span>
                    <span
                      className={`text-lg font-black font-mono ${
                        diff < 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {diff < 0 ? `-${formatRupiah(Math.abs(diff))}` : formatRupiah(diff)}
                    </span>
                    <span className={`text-[11px] block ${diff < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {diff < 0 ? 'Overbudget / Melebihi Plafon RAB' : 'Masih dalam batas plafon RAB'}
                    </span>
                  </div>
                </div>

                {/* Filter + Table */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                      Rincian Daftar Belanja Bahan Baku &amp; Aksesoris ({(activeSelectedRab.items || []).length} Item)
                    </h4>
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setDetailFilter('UNPURCHASED')}
                        className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                          detailFilter === 'UNPURCHASED'
                            ? 'bg-[#2A1810] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        Harus Dibelanjakan ({activeSelectedRab.remainingItems})
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailFilter('ALL')}
                        className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                          detailFilter === 'ALL'
                            ? 'bg-[#2A1810] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        Semua Item ({activeSelectedRab.totalItems})
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-2.5 w-10">NO</th>
                          <th className="py-2 px-2.5">ITEM BAHAN &amp; SPESIFIKASI</th>
                          <th className="py-2 px-2.5">WARNA / KODE</th>
                          <th className="py-2 px-2.5">JUMLAH BELI (PACK)</th>
                          <th className="py-2 px-2.5 text-right">PATOKAN RAB</th>
                          <th className="py-2 px-2.5 text-right">TERBELANJAKAN</th>
                          <th className="py-2 px-2.5 text-center">CEKLIS / BAYAR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {itemsToShow.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-6 text-center text-slate-400">
                              Semua item pada daftar ini sudah terbeli ✓
                            </td>
                          </tr>
                        ) : (
                          itemsToShow.map((it, idx) => (
                            <tr key={it.id} className="hover:bg-amber-50/30">
                              <td className="p-2.5 font-mono text-slate-500">{idx + 1}</td>
                              <td className="p-2.5">
                                <div className="font-semibold text-slate-900">{it.name}</div>
                                <div className="text-[11px] text-slate-500">{it.spec}</div>
                              </td>
                              <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded bg-[#FDF6F0] text-[#8C3914] border border-[#EED2C0] text-[10px] font-semibold">
                                  {it.colorCode || '-'}
                                </span>
                              </td>
                              <td className="p-2.5 font-semibold text-slate-800">{it.packLabel}</td>
                              <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                                {formatRupiah(it.rabAmount)}
                              </td>
                              <td className="p-2.5 text-right font-mono">
                                {it.purchased ? (
                                  <span className="text-emerald-700 font-bold">
                                    {formatRupiah(it.actualSpent || it.rabAmount)}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">Sisa {formatRupiah(it.rabAmount)}</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleItemPurchased(activeSelectedRab, it)}
                                    className={`h-7 px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                                      it.purchased
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                                    }`}
                                  >
                                    {it.purchased ? '✓ Sudah' : 'Belum'}
                                  </button>
                                  {!it.purchased && (
                                    <button
                                      type="button"
                                      onClick={() => openPayForRab(activeSelectedRab, it)}
                                      className="h-7 px-2 rounded-md bg-[#C85A28] hover:bg-[#B44D1F] text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Bayar
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="bg-white border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" /> Cetak A4 Sisa Belanja
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailFilter(detailFilter === 'ALL' ? 'UNPURCHASED' : 'ALL')}
                    className="h-8 px-3.5 rounded-lg bg-[#2A1810] text-white text-xs font-bold cursor-pointer"
                  >
                    {detailFilter === 'ALL'
                      ? `Filter Belum Dibeli (${activeSelectedRab.remainingItems})`
                      : `Lihat Semua Item (${activeSelectedRab.totalItems})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRab(null)}
                    className="h-8 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Bayar / Catat Kas Keluar ke Keuangan */}
      {payModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#2A1810] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-amber-300" />
                <span className="font-bold text-sm">Catat Kas Keluar &amp; Sinkron Keuangan</span>
              </div>
              <button type="button" onClick={() => setPayModal(null)} className="text-white/70 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmPay} className="p-5 space-y-3 text-xs">
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-slate-200">
                <div className="font-mono font-bold text-[#2A1810]">{payModal.rab.spkCode}</div>
                <div className="text-slate-600">{payModal.item ? payModal.item.name : payModal.rab.productName}</div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Bayar</label>
                  <input
                    type="date"
                    required
                    value={payModal.date}
                    onChange={(e) => setPayModal((p) => (p ? { ...p, date: e.target.value } : p))}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Akun Kas</label>
                  <select
                    value={payModal.bankAccount}
                    onChange={(e) => setPayModal((p) => (p ? { ...p, bankAccount: e.target.value as any } : p))}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="BCA">Bank BCA</option>
                    <option value="Mandiri">Bank Mandiri</option>
                    <option value="Petty Cash">Petty Cash</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nominal Pengeluaran Riil (Rp)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={payModal.amount}
                  onChange={(e) => setPayModal((p) => (p ? { ...p, amount: Number(e.target.value) || 0 } : p))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Keterangan &amp; Supplier</label>
                <input
                  type="text"
                  required
                  value={payModal.description}
                  onChange={(e) => setPayModal((p) => (p ? { ...p, description: e.target.value } : p))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModal(null)}
                  className="h-9 px-3.5 rounded-lg border border-slate-300 font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#C85A28] hover:bg-[#B44D1F] text-white font-bold cursor-pointer"
                >
                  Simpan &amp; Sinkron Keuangan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
