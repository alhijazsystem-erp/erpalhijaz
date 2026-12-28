'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Search, 
  Filter, 
  Layers, 
  Clock, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  ExternalLink, 
  MessageSquare, 
  FileText, 
  Printer, 
  Plus, 
  Download, 
  Sparkles, 
  Camera, 
  Truck, 
  Shirt, 
  Scissors, 
  Palette, 
  CreditCard,
  Building2,
  Phone,
  LayoutGrid,
  List
} from 'lucide-react';

import { initialOrders, MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';
import { Footer } from '@/components/layout/Footer';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { createWhatsAppDirectLink, WhatsAppTemplates } from '@/lib/whatsapp';
import { SpkPrintModal } from '@/components/orders/SpkPrintModal';
import { QuotationPrintModal } from '@/components/orders/QuotationPrintModal';
import { ShippingLabelModal } from '@/components/shipping/ShippingLabelModal';
import { downloadBlankSpkWordDoc } from '@/lib/spkBlankDocGenerator';

const TODAY_STR = new Date().toISOString().slice(0, 10);

// Kalkulasi persentase dan label alur kerja
function getStageProgress(stage: WorkflowStage): { percent: number; label: string; color: string } {
  switch (stage) {
    case 'WAITING_DP':
      return { percent: 10, label: 'Menunggu DP 50%', color: 'from-amber-500 to-orange-500' };
    case 'WAITING_DESIGN':
      return { percent: 20, label: 'Pembuatan Mockup Desain', color: 'from-purple-500 to-indigo-500' };
    case 'WAITING_APPROVAL':
      return { percent: 30, label: 'Menunggu Approval Desain', color: 'from-blue-500 to-indigo-500' };
    case 'WAITING_PURCHASING':
      return { percent: 40, label: 'Pembelian Bahan Baku', color: 'from-cyan-500 to-blue-500' };
    case 'CUTTING':
      return { percent: 55, label: 'Pemotongan Bahan (Cutting)', color: 'from-teal-500 to-emerald-500' };
    case 'APPLICATION':
      return { percent: 68, label: 'Sablon & Bordir Komputer', color: 'from-indigo-500 to-pink-500' };
    case 'SEWING':
      return { percent: 80, label: 'Penjahitan (Sewing)', color: 'from-blue-600 to-indigo-600' };
    case 'QC_PACKING':
      return { percent: 90, label: 'QC, Steam & Packing', color: 'from-amber-600 to-emerald-600' };
    case 'WAITING_FINAL_PAYMENT':
      return { percent: 95, label: 'Menunggu Pelunasan', color: 'from-orange-500 to-amber-600' };
    case 'WAITING_SHIPPING':
      return { percent: 98, label: 'Siap Kirim / Diambil', color: 'from-emerald-500 to-teal-600' };
    case 'COMPLETED':
      return { percent: 100, label: 'Pesanan Selesai', color: 'from-emerald-600 to-green-600' };
    default:
      return { percent: 0, label: 'Draft', color: 'from-slate-400 to-slate-500' };
  }
}

export default function LatestProjectsPage() {
  const [orders, setOrders] = useState<MockOrder[]>(initialOrders);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  useEffect(() => {
    let active = true;
    fetch(`/api/orders?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        const list = Array.isArray(json?.data) ? json.data : Array.isArray(json?.orders) ? json.orders : [];
        if (list.length > 0) setOrders(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Modal State untuk Cetak
  const [selectedSpkOrder, setSelectedSpkOrder] = useState<MockOrder | null>(null);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<MockOrder | null>(null);
  const [selectedShippingOrder, setSelectedShippingOrder] = useState<MockOrder | null>(null);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1. Search filter
      const q = searchQuery.toLowerCase();
      const matchSearch =
        order.spkNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        (order.organization && order.organization.toLowerCase().includes(q)) ||
        order.productType.toLowerCase().includes(q);

      if (!matchSearch) return false;

      // 2. Status filter
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'ACTIVE') return order.productionStatus !== 'COMPLETED';
      if (statusFilter === 'WORKSHOP') {
        return ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(order.productionStatus);
      }
      if (statusFilter === 'DESIGN_APPROVAL') {
        return ['WAITING_DESIGN', 'WAITING_APPROVAL'].includes(order.productionStatus);
      }
      if (statusFilter === 'READY_SHIP') {
        return ['WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(order.productionStatus);
      }
      if (statusFilter === 'COMPLETED') return order.productionStatus === 'COMPLETED';
      if (statusFilter === 'OVERDUE') {
        return order.deadline < TODAY_STR && order.productionStatus !== 'COMPLETED';
      }

      return true;
    });
  }, [orders, searchQuery, statusFilter]);

  // Statistik Ringkasan Proyek
  const stats = useMemo(() => {
    const total = orders.length;
    const active = orders.filter((o) => o.productionStatus !== 'COMPLETED').length;
    const workshop = orders.filter((o) => ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus)).length;
    const readyShip = orders.filter((o) => ['WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(o.productionStatus)).length;
    const completed = orders.filter((o) => o.productionStatus === 'COMPLETED').length;
    const overdue = orders.filter((o) => o.deadline < TODAY_STR && o.productionStatus !== 'COMPLETED').length;
    const totalValue = orders.reduce((sum, o) => sum + o.totalPrice, 0);

    return { total, active, workshop, readyShip, completed, overdue, totalValue };
  }, [orders]);

  const handleSendWaUpdate = (order: MockOrder) => {
    let msg = '';
    const trackingUrl = typeof window !== 'undefined' ? `${window.location.origin}/track/${order.id}` : `https://AL HIJAZ.id/track/${order.id}`;

    switch (order.productionStatus) {
      case 'WAITING_DP':
        msg = WhatsAppTemplates.quotationCreated({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderNumber: order.spkNumber,
          trackingUrl,
          totalPrice: order.totalPrice,
          dpAmount: order.dpAmount,
        });
        break;
      case 'WAITING_DESIGN':
      case 'WAITING_APPROVAL':
        msg = WhatsAppTemplates.mockupReadyForApproval({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderNumber: order.spkNumber,
          trackingUrl,
        });
        break;
      case 'CUTTING':
      case 'APPLICATION':
      case 'SEWING':
      case 'QC_PACKING':
        msg = WhatsAppTemplates.productionStageUpdate({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderNumber: order.spkNumber,
          trackingUrl,
          stageName: getStageProgress(order.productionStatus).label,
        });
        break;
      case 'WAITING_FINAL_PAYMENT':
        msg = WhatsAppTemplates.readyToShip({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderNumber: order.spkNumber,
          trackingUrl,
          remainingAmount: order.remainingAmount,
        });
        break;
      case 'WAITING_SHIPPING':
      case 'COMPLETED':
        msg = WhatsAppTemplates.orderShipped({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderNumber: order.spkNumber,
          trackingUrl,
          courier: order.shippingCourier || 'J&T Cargo',
          trackingNumber: order.trackingNumber || 'PROS-AL HIJAZ-001',
        });
        break;
      default:
        msg = `Halo Kak ${order.customerName}, progres pesanan ${order.productType} (${order.spkNumber}) sedang berjalan di tahap ${getStageProgress(order.productionStatus).label}. Cek live di: ${trackingUrl}`;
    }

    const waLink = createWhatsAppDirectLink(order.customerPhone, msg);
    window.open(waLink, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* HEADER UTAMA */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 shadow-2xs transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Dashboard ERP</span>
            </Link>
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 flex items-center gap-2">
                <span>📁 Halaman Proyek Terbaru</span>
                <span className="hidden md:inline-flex rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                  AL HIJAZ GARMENT
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/order/new"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-armey-800 to-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-700/20 hover:opacity-95 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Input Order Baru</span>
            </Link>
          </div>
        </div>
      </header>

      {/* BODY KONTEN */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        
        {/* STATISTIK BANNER */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Proyek</p>
            <h3 className="text-xl font-black text-slate-900 mt-1">{stats.total} Pesanan</h3>
            <span className="text-[10px] text-indigo-600 font-bold">Semua Rekap</span>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Proyek Aktif</p>
            <h3 className="text-xl font-black text-indigo-950 mt-1">{stats.active} Pesanan</h3>
            <span className="text-[10px] text-indigo-700 font-medium">Sedang Berjalan</span>
          </div>

          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Lantai Workshop</p>
            <h3 className="text-xl font-black text-blue-950 mt-1">{stats.workshop} Pesanan</h3>
            <span className="text-[10px] text-blue-700 font-medium">Cut - Sablon - Jahit</span>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Siap Kirim / Diambil</p>
            <h3 className="text-xl font-black text-amber-950 mt-1">{stats.readyShip} Pesanan</h3>
            <span className="text-[10px] text-amber-700 font-medium">Finishing & Pelunasan</span>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Selesai</p>
            <h3 className="text-xl font-black text-emerald-950 mt-1">{stats.completed} Pesanan</h3>
            <span className="text-[10px] text-emerald-700 font-medium">Terkirim / Selesai</span>
          </div>

          <div className={`rounded-2xl border p-3.5 shadow-2xs ${stats.overdue > 0 ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-slate-200 bg-white'}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1">
              {stats.overdue > 0 && <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-ping" />}
              Lewat Deadline
            </p>
            <h3 className="text-xl font-black text-rose-600 mt-1">{stats.overdue} Pesanan</h3>
            <span className="text-[10px] text-rose-700 font-medium">{stats.overdue > 0 ? 'Perlu Prioritas' : 'Semua Aman'}</span>
          </div>
        </div>

        {/* SEARCH, FILTER TABS & VIEW MODE */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No SPK, nama pelanggan, instansi, atau jenis pakaian..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0 self-end md:self-auto">
              <button
                onClick={() => setViewMode('GRID')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'GRID' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Tampilan Grid Kartu"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('LIST')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'LIST' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Tampilan Tabel List"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-slate-400 font-bold flex items-center gap-1 text-[11px] pr-2 shrink-0">
              <Filter className="h-3.5 w-3.5" /> Filter:
            </span>
            {[
              { id: 'ALL', label: `Semua (${stats.total})` },
              { id: 'ACTIVE', label: `Sedang Berjalan (${stats.active})` },
              { id: 'WORKSHOP', label: `Workshop (${stats.workshop})` },
              { id: 'DESIGN_APPROVAL', label: 'Desain & Approval' },
              { id: 'READY_SHIP', label: `Siap Kirim (${stats.readyShip})` },
              { id: 'COMPLETED', label: `Selesai (${stats.completed})` },
              { id: 'OVERDUE', label: `⚠️ Terlambat (${stats.overdue})`, danger: stats.overdue > 0 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                  statusFilter === tab.id
                    ? tab.danger
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* KONTEN PROYEK (GRID / LIST) */}
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Search className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-black text-slate-800">Tidak ada proyek yang cocok</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tidak ditemukan pesanan dengan kata kunci &quot;{searchQuery}&quot; atau filter yang dipilih. Silakan reset filter Anda.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
              }}
              className="text-xs font-bold text-indigo-600 hover:underline"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : viewMode === 'GRID' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOrders.map((order) => {
              const stage = getStageProgress(order.productionStatus);
              const isOverdue = order.deadline < TODAY_STR && order.productionStatus !== 'COMPLETED';

              return (
                <div
                  key={order.id}
                  className={`rounded-2xl border bg-white shadow-xs overflow-hidden flex flex-col justify-between transition-all hover:shadow-md ${
                    isOverdue ? 'border-rose-300 ring-1 ring-rose-300' : 'border-slate-200/90'
                  }`}
                >
                  {/* Top Bar */}
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-black text-indigo-950 block">
                          {order.spkNumber}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {order.orderDate ? formatDateIndo(order.orderDate) : 'Tanggal -'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {isOverdue && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-bold text-[10px] flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Overdue!
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/70 text-indigo-800 font-bold text-[10px]">
                          {order.totalQty} Pcs
                        </span>
                      </div>
                    </div>

                    {/* Customer & Product Info */}
                    <div>
                      <h3 className="text-sm font-black text-slate-900">{order.customerName}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        <span>{order.organization || 'Pribadi / Retail'}</span>
                      </p>
                      <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <p className="font-bold text-slate-800">{order.productType}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {order.fabricType} &bull; {order.fabricColor}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar Tahapan Konveksi */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[11px] font-bold text-slate-600 truncate max-w-[190px]">
                          {stage.label}
                        </span>
                        <span className="font-mono font-black text-indigo-950 text-[11px]">
                          {stage.percent}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${stage.color} transition-all duration-500`}
                          style={{ width: `${stage.percent}%` }}
                        />
                      </div>
                    </div>

                    {/* Nilai & Status Pembayaran */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">Total Nilai</span>
                        <span className="font-black text-slate-900">{formatRupiah(order.totalPrice)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-medium">Status Bayar</span>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.paymentStatus === 'DP_PAID'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.paymentStatus === 'PAID' ? 'LUNAS' : order.paymentStatus === 'DP_PAID' ? 'DP 50%' : 'BELUM DP'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="bg-slate-50/90 border-t border-slate-100 p-3 grid grid-cols-2 gap-2 text-xs">
                    {/* Live Tracking Link */}
                    <Link
                      href={`/track/${order.id}`}
                      target="_blank"
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 py-1.5 px-2 text-slate-700 font-bold shadow-2xs transition-colors"
                      title="Lihat Halaman Live Tracking Pelanggan"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Live Track</span>
                    </Link>

                    {/* WhatsApp Update */}
                    <button
                      onClick={() => handleSendWaUpdate(order)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 py-1.5 px-2 text-emerald-800 font-bold shadow-2xs transition-colors"
                      title="Kirim Pesan WhatsApp Progres ke Konsumen"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Update WA</span>
                    </button>

                    {/* Cetak SPK */}
                    <button
                      onClick={() => setSelectedSpkOrder(order)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 py-1.5 px-2 text-slate-700 font-bold shadow-2xs transition-colors"
                      title="Buka & Cetak Surat Perintah Kerja (SPK)"
                    >
                      <Printer className="h-3.5 w-3.5 text-slate-600" />
                      <span>Cetak SPK</span>
                    </button>

                    {/* Cetak Invoice */}
                    <button
                      onClick={() => setSelectedInvoiceOrder(order)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 py-1.5 px-2 text-slate-700 font-bold shadow-2xs transition-colors"
                      title="Buka & Cetak Invoice Pembayaran"
                    >
                      <FileText className="h-3.5 w-3.5 text-slate-600" />
                      <span>Invoice</span>
                    </button>

                    {/* Cetak Label Resi Pengiriman (Thermal) */}
                    <button
                      onClick={() => setSelectedShippingOrder(order)}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 py-1.5 px-2 text-indigo-900 font-bold shadow-2xs transition-colors"
                      title="Cetak Label Pengiriman Thermal 10x15cm Siap Tempel Paket"
                    >
                      <Truck className="h-3.5 w-3.5 text-indigo-700" />
                      <span>Cetak Label Pengiriman (Thermal 10x15cm)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* LIST TABLE VIEW */
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">No SPK / Tgl</th>
                    <th className="py-3 px-4">Pelanggan & Instansi</th>
                    <th className="py-3 px-4">Produk & Qty</th>
                    <th className="py-3 px-4">Progres Estafet</th>
                    <th className="py-3 px-4">Nilai & Bayar</th>
                    <th className="py-3 px-4">Deadline</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => {
                    const stage = getStageProgress(order.productionStatus);
                    const isOverdue = order.deadline < TODAY_STR && order.productionStatus !== 'COMPLETED';

                    return (
                      <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-black text-indigo-950 block">{order.spkNumber}</span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {order.orderDate ? formatDateIndo(order.orderDate) : '-'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">{order.customerName}</span>
                          <span className="text-[11px] text-slate-500">{order.organization || 'Pribadi'}</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-800 block">{order.productType}</span>
                          <span className="text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded font-bold border border-indigo-200/50">
                            {order.totalQty} Pcs
                          </span>
                        </td>

                        <td className="py-3.5 px-4 min-w-[180px]">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-bold text-slate-700">{stage.label}</span>
                            <span className="font-mono font-black text-indigo-950">{stage.percent}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${stage.color}`}
                              style={{ width: `${stage.percent}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-black text-slate-900 block">{formatRupiah(order.totalPrice)}</span>
                          <span
                            className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              order.paymentStatus === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800'
                                : order.paymentStatus === 'DP_PAID'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {order.paymentStatus === 'PAID' ? 'LUNAS' : order.paymentStatus === 'DP_PAID' ? 'DP 50%' : 'BELUM DP'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`font-semibold block ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                            {formatDateIndo(order.deadline)}
                          </span>
                          {isOverdue && (
                            <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block">
                              ⚠️ Terlambat
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/track/${order.id}`}
                              target="_blank"
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-indigo-600"
                              title="Live Track"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                            <button
                              onClick={() => handleSendWaUpdate(order)}
                              className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                              title="Update WhatsApp"
                            >
                              <MessageSquare className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedSpkOrder(order)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                              title="Cetak SPK"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedInvoiceOrder(order)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                              title="Invoice"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedShippingOrder(order)}
                              className="p-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                              title="Cetak Label Resi Thermal 10x15cm"
                            >
                              <Truck className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      <Footer className="mt-12" />

      {/* MODAL CETAK SPK */}
      {selectedSpkOrder && (
        <SpkPrintModal
          isOpen={true}
          onClose={() => setSelectedSpkOrder(null)}
          order={selectedSpkOrder}
        />
      )}

      {/* MODAL CETAK INVOICE / QUOTATION */}
      {selectedInvoiceOrder && (
        <QuotationPrintModal
          isOpen={true}
          onClose={() => setSelectedInvoiceOrder(null)}
          order={selectedInvoiceOrder}
        />
      )}

      {/* MODAL CETAK LABEL PENGIRIMAN THERMAL */}
      {selectedShippingOrder && (
        <ShippingLabelModal
          isOpen={true}
          onClose={() => setSelectedShippingOrder(null)}
          order={selectedShippingOrder}
          onSaveShippingInfo={(orderId, courier, resi, address) => {
            setOrders(prev => prev.map(o => o.id === orderId ? {
              ...o,
              shippingCourier: courier as any,
              trackingNumber: resi,
              destinationAddress: address
            } : o));
          }}
        />
      )}
    </div>
  );
}
