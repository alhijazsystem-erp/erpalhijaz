'use client';

import React, { useState } from 'react';
import { 
  Scissors, 
  Printer, 
  Layers, 
  Shirt, 
  CheckCircle2, 
  Truck, 
  Package, 
  Clock, 
  AlertTriangle, 
  Sparkles, 
  ArrowRight, 
  TrendingUp, 
  Target, 
  Camera, 
  Barcode, 
  ShieldCheck,
  Zap,
  Activity,
  Award,
  Filter,
  FileText,
  Radio,
  Eye,
  Check,
  Calendar,
  ChevronRight,
  Boxes,
  QrCode,
  Table,
  LayoutGrid
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole, WorkflowStage } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { ProductionSpreadsheetTable } from '@/components/production/ProductionSpreadsheetTable';

interface HeadOfProductionDashboardProps {
  orders: MockOrder[];
  onAdvanceRelay: (orderId: string, nextStage: WorkflowStage, notice?: string) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner?: (orderId?: string) => void;
  onOpenRelayPipeline?: () => void;
  onUpdateResi?: (orderId: string, courier: string, trackingNumber: string) => void;
  onOpenNewOrder?: () => void;
  onOpenCalendar?: () => void;
  onOpenReceiptOcr?: () => void;
}

type StationFilter = 'ALL' | 'CUTTING' | 'SABLON' | 'BORDIR' | 'SEWING' | 'QC';

export const HeadOfProductionDashboard: React.FC<HeadOfProductionDashboardProps> = ({
  orders,
  onAdvanceRelay,
  onViewSpk,
  onOpenBarcodeScanner,
  onOpenRelayPipeline,
  onUpdateResi,
  onOpenNewOrder,
  onOpenCalendar,
  onOpenReceiptOcr,
}) => {
  const [viewMode, setViewMode] = useState<'TABLE' | 'STATIONS'>('TABLE');
  const [activeStation, setActiveStation] = useState<StationFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Klasifikasi Pekerjaan Berdasarkan 5 Lini Produksi
  const cuttingOrders = orders.filter((o) => ['WAITING_PURCHASING', 'CUTTING'].includes(o.productionStatus));
  const sablonOrders = orders.filter((o) => {
    const m = (o.modelName || o.productType || '').toLowerCase();
    return o.productionStatus === 'APPLICATION' && (m.includes('kaos') || m.includes('hoodie') || !m.includes('kemeja'));
  });
  const bordirOrders = orders.filter((o) => {
    const m = (o.modelName || o.productType || '').toLowerCase();
    return o.productionStatus === 'APPLICATION' && (m.includes('kemeja') || m.includes('polo') || m.includes('jaket'));
  });
  const sewingOrders = orders.filter((o) => o.productionStatus === 'SEWING');
  const qcOrders = orders.filter((o) => o.productionStatus === 'QC_PACKING');
  const allWorkshopOrders = orders.filter((o) => ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus));

  // Volume Total Pcs per Stasiun
  const cuttingPcs = cuttingOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
  const sablonPcs = sablonOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
  const bordirPcs = bordirOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
  const sewingPcs = sewingOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
  const qcPcs = qcOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
  const totalWorkshopPcs = allWorkshopOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);

  // Filter List Sesuai Tab Aktif
  const getFilteredOrders = () => {
    let list: MockOrder[] = [];
    switch (activeStation) {
      case 'CUTTING':
        list = cuttingOrders;
        break;
      case 'SABLON':
        list = sablonOrders;
        break;
      case 'BORDIR':
        list = bordirOrders;
        break;
      case 'SEWING':
        list = sewingOrders;
        break;
      case 'QC':
        list = qcOrders;
        break;
      default:
        list = allWorkshopOrders;
        break;
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((o) => 
      ((o.spkNumber || o.id) || '').toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q) ||
      (o.modelName || o.productType || '').toLowerCase().includes(q) ||
      (o.fabricType || '').toLowerCase().includes(q)
    );
  };

  const filteredOrders = getFilteredOrders();

  // Helper Badge & Keterangan Tahap Estafet
  const getStageBadge = (stage: WorkflowStage) => {
    switch (stage) {
      case 'WAITING_PURCHASING':
        return { label: 'Bahan Baku Masuk', bg: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
      case 'CUTTING':
        return { label: 'Meja Potong (Cutting)', bg: 'bg-blue-100 text-blue-900 border-blue-300' };
      case 'APPLICATION':
        return { label: 'Sablon DTF / Bordir', bg: 'bg-purple-100 text-purple-900 border-purple-300' };
      case 'SEWING':
        return { label: 'Sewing / Penjahitan', bg: 'bg-teal-100 text-teal-900 border-teal-300' };
      case 'QC_PACKING':
        return { label: 'QC, Steam & Packing', bg: 'bg-rose-100 text-rose-900 border-rose-300' };
      default:
        return { label: stage, bg: 'bg-slate-100 text-slate-800 border-slate-200' };
    }
  };

  // Helper Aksi Majukan Estafet Otomatis
  const handleQuickOper = (order: MockOrder) => {
    switch (order.productionStatus) {
      case 'CUTTING':
        onAdvanceRelay(order.id, 'APPLICATION', 'Divalidasi Kepala Produksi: Potong kain selesai, lanjut ke Meja Sablon/Bordir');
        break;
      case 'APPLICATION':
        onAdvanceRelay(order.id, 'SEWING', 'Divalidasi Kepala Produksi: Sablon/Bordir selesai, masuk ke Lini Penjahitan');
        break;
      case 'SEWING':
        onAdvanceRelay(order.id, 'QC_PACKING', 'Divalidasi Kepala Produksi: Jahitan selesai rapi, lanjut ke Quality Control & Steam Uap');
        break;
      case 'QC_PACKING':
        onAdvanceRelay(order.id, 'WAITING_FINAL_PAYMENT', 'Divalidasi Kepala Produksi: Lolos QC 100% tanpa cacat, siap diteruskan ke Ekspedisi');
        break;
      default:
        break;
    }
  };

  const getNextStageLabel = (stage: WorkflowStage) => {
    switch (stage) {
      case 'CUTTING':
        return 'Oper ke Sablon/Bordir';
      case 'APPLICATION':
        return 'Oper ke Sewing Line';
      case 'SEWING':
        return 'Oper ke QC & Packing';
      case 'QC_PACKING':
        return 'Loloskan QC (Siap Kirim)';
      default:
        return 'Majukan Estafet';
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Header Komando Kepala Pabrik Produksi */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-5 md:p-6 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-indigo-600 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/20">
              ⚙️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg md:text-xl font-black tracking-tight text-white">
                  Dashboard Komando Kepala Produksi
                </h2>
                <span className="rounded-full bg-amber-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 shadow-xs">
                  Kepala Pabrik
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Pengawasan Terpadu 5 Lini Workshop: <b>Cutting &bull; Sablon &bull; Bordir &bull; Jahit &bull; QC Finishing</b>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Tombol Scan Barcode Gudang */}
            {onOpenBarcodeScanner && (
              <button
                type="button"
                onClick={() => onOpenBarcodeScanner()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer"
                title="Scan Barcode SPK atau Roll Kain"
              >
                <QrCode className="h-4 w-4 text-emerald-400" />
                <span>Scan Barcode</span>
              </button>
            )}

            {/* Tombol AI Scan Nota Belanja Produksi */}
            {onOpenReceiptOcr && (
              <button
                type="button"
                onClick={onOpenReceiptOcr}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-500 text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                title="AI Scan otomatis nota belanja produksi, sparepart jahit & perlengkapan bengkel"
              >
                <Camera className="h-4 w-4 text-emerald-200" />
                <span>AI Scan Nota Belanja</span>
              </button>
            )}

            {/* Tombol Buka Rantai Estafet Penuh */}
            {onOpenRelayPipeline && (
              <button
                type="button"
                onClick={onOpenRelayPipeline}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-armey-700 to-indigo-600 hover:from-armey-600 hover:to-indigo-500 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
                title="Buka Papan Kanban Rantai Estafet Pabrik"
              >
                <ArrowRight className="h-4 w-4 text-amber-300" />
                <span>Papan Rantai Estafet</span>
              </button>
            )}
          </div>
        </div>

        {/* Ringkasan Beban Total Lantai Pabrik */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-bold">Total SPK Aktif Pabrik</span>
              <span className="text-base font-black text-amber-300">{allWorkshopOrders.length} Pesanan</span>
            </div>
            <div className="h-7 w-px bg-slate-800" />
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Pcs Dalam Pengerjaan</span>
              <span className="text-base font-black text-emerald-400">{totalWorkshopPcs.toLocaleString('id-ID')} Pcs</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 font-medium text-[11px]">Seluruh 5 Stasiun Kerja Beroperasi Normal</span>
          </div>
        </div>
      </div>

      {/* 2. Switch Mode Tampilan: Tabel Spreadsheet Notion vs Kartu Stasiun Fisik */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('TABLE')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'TABLE'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Table className="h-4 w-4 text-emerald-400" />
            <span>Tabel Progres SPK (Spreadsheet)</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('STATIONS')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'STATIONS'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-4 w-4 text-amber-400" />
            <span>Kartu Lini Stasiun (5 Pilar)</span>
          </button>
        </div>

        <span className="text-[11px] text-slate-500 font-medium px-2">
          {viewMode === 'TABLE' 
            ? '📊 Menampilkan format Notion Spreadsheet (Background Putih)' 
            : '🏭 Menampilkan antrean 5 pilar meja kerja pabrik'}
        </span>
      </div>

      {viewMode === 'TABLE' ? (
        <ProductionSpreadsheetTable
          orders={orders}
          onViewSpk={onViewSpk}
          onAdvanceRelay={onAdvanceRelay}
          onUpdateResi={onUpdateResi}
          onOpenNewOrder={onOpenNewOrder}
          onOpenRelay={onOpenRelayPipeline}
          onOpenCalendar={onOpenCalendar}
        />
      ) : (
        <>
          {/* 3. Grid 5 Kartu Pilar Lini Produksi */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Pilar 1: Meja Potong */}
        <button
          type="button"
          onClick={() => setActiveStation(activeStation === 'CUTTING' ? 'ALL' : 'CUTTING')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            activeStation === 'CUTTING'
              ? 'bg-blue-600 text-white border-blue-400 shadow-md ring-2 ring-blue-400/40'
              : 'bg-white hover:bg-blue-50/50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className={`p-2 rounded-xl ${activeStation === 'CUTTING' ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'}`}>
              <Scissors className="h-4 w-4" />
            </div>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${activeStation === 'CUTTING' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-900'}`}>
              {cuttingOrders.length} SPK
            </span>
          </div>
          <h4 className="text-xs font-black mt-2 leading-tight">1. Meja Potong</h4>
          <p className={`text-[10px] mt-0.5 font-bold ${activeStation === 'CUTTING' ? 'text-blue-100' : 'text-slate-500'}`}>
            {cuttingPcs} Pcs Kain
          </p>
        </button>

        {/* Pilar 2: Sablon DTF */}
        <button
          type="button"
          onClick={() => setActiveStation(activeStation === 'SABLON' ? 'ALL' : 'SABLON')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            activeStation === 'SABLON'
              ? 'bg-orange-600 text-white border-orange-400 shadow-md ring-2 ring-orange-400/40'
              : 'bg-white hover:bg-orange-50/50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className={`p-2 rounded-xl ${activeStation === 'SABLON' ? 'bg-white/20 text-white' : 'bg-orange-50 text-orange-600'}`}>
              <Printer className="h-4 w-4" />
            </div>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${activeStation === 'SABLON' ? 'bg-white/20 text-white' : 'bg-orange-100 text-orange-900'}`}>
              {sablonOrders.length} SPK
            </span>
          </div>
          <h4 className="text-xs font-black mt-2 leading-tight">2. Sablon DTF</h4>
          <p className={`text-[10px] mt-0.5 font-bold ${activeStation === 'SABLON' ? 'text-orange-100' : 'text-slate-500'}`}>
            {sablonPcs} Pcs Cetak
          </p>
        </button>

        {/* Pilar 3: Bordir Tajima */}
        <button
          type="button"
          onClick={() => setActiveStation(activeStation === 'BORDIR' ? 'ALL' : 'BORDIR')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            activeStation === 'BORDIR'
              ? 'bg-indigo-600 text-white border-indigo-400 shadow-md ring-2 ring-indigo-400/40'
              : 'bg-white hover:bg-indigo-50/50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className={`p-2 rounded-xl ${activeStation === 'BORDIR' ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
              <Layers className="h-4 w-4" />
            </div>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${activeStation === 'BORDIR' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-900'}`}>
              {bordirOrders.length} SPK
            </span>
          </div>
          <h4 className="text-xs font-black mt-2 leading-tight">3. Bordir Tajima</h4>
          <p className={`text-[10px] mt-0.5 font-bold ${activeStation === 'BORDIR' ? 'text-indigo-100' : 'text-slate-500'}`}>
            {bordirPcs} Pcs Sulam
          </p>
        </button>

        {/* Pilar 4: Sewing Line */}
        <button
          type="button"
          onClick={() => setActiveStation(activeStation === 'SEWING' ? 'ALL' : 'SEWING')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            activeStation === 'SEWING'
              ? 'bg-teal-600 text-white border-teal-400 shadow-md ring-2 ring-teal-400/40'
              : 'bg-white hover:bg-teal-50/50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className={`p-2 rounded-xl ${activeStation === 'SEWING' ? 'bg-white/20 text-white' : 'bg-teal-50 text-teal-600'}`}>
              <Shirt className="h-4 w-4" />
            </div>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${activeStation === 'SEWING' ? 'bg-white/20 text-white' : 'bg-teal-100 text-teal-900'}`}>
              {sewingOrders.length} SPK
            </span>
          </div>
          <h4 className="text-xs font-black mt-2 leading-tight">4. Sewing Line</h4>
          <p className={`text-[10px] mt-0.5 font-bold ${activeStation === 'SEWING' ? 'text-teal-100' : 'text-slate-500'}`}>
            {sewingPcs} Pcs Jahit
          </p>
        </button>

        {/* Pilar 5: QC & Packing */}
        <button
          type="button"
          onClick={() => setActiveStation(activeStation === 'QC' ? 'ALL' : 'QC')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer col-span-2 sm:col-span-1 ${
            activeStation === 'QC'
              ? 'bg-rose-600 text-white border-rose-400 shadow-md ring-2 ring-rose-400/40'
              : 'bg-white hover:bg-rose-50/50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className={`p-2 rounded-xl ${activeStation === 'QC' ? 'bg-white/20 text-white' : 'bg-rose-50 text-rose-600'}`}>
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${activeStation === 'QC' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-900'}`}>
              {qcOrders.length} SPK
            </span>
          </div>
          <h4 className="text-xs font-black mt-2 leading-tight">5. QC & Packing</h4>
          <p className={`text-[10px] mt-0.5 font-bold ${activeStation === 'QC' ? 'text-rose-100' : 'text-slate-500'}`}>
            {qcPcs} Pcs Siap
          </p>
        </button>
      </div>

      {/* 3. Bar Filter Tab & Pencarian SPK */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          {[
            { id: 'ALL', label: 'Semua Lini (All)', count: allWorkshopOrders.length },
            { id: 'CUTTING', label: 'Cutting', count: cuttingOrders.length },
            { id: 'SABLON', label: 'Sablon', count: sablonOrders.length },
            { id: 'BORDIR', label: 'Bordir', count: bordirOrders.length },
            { id: 'SEWING', label: 'Sewing', count: sewingOrders.length },
            { id: 'QC', label: 'QC & Steam', count: qcOrders.length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveStation(tab.id as StationFilter)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeStation === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeStation === tab.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Input Pencarian SPK */}
        <div className="relative shrink-0 sm:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari No SPK, Konsumen, Model..."
            className="w-full pl-3 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-black cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 4. Daftar Pekerjaan SPK Lini Produksi */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200 p-6 space-y-2">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-xl">
              📦
            </div>
            <h4 className="text-sm font-black text-slate-800">Tidak Ada Antrean Pekerjaan di Lini Ini</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Semua SPK pada filter ini telah selesai dikerjakan atau belum diteruskan dari stasiun sebelumnya.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const stageBadge = getStageBadge(order.productionStatus);
            const daysRemaining = Math.ceil(
              (new Date(order.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
            );
            const isUrgent = daysRemaining <= 3;

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-shadow p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Informasi SPK & Spesifikasi */}
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      {order.spkNumber || order.id}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${stageBadge.bg}`}>
                      {stageBadge.label}
                    </span>
                    {isUrgent && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 animate-pulse flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Deadline H-{daysRemaining}</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-slate-900 leading-snug">
                      {order.customerName} &bull; <span className="text-indigo-900">{order.modelName}</span>
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                      <span>Bahan: <b>{order.fabricType || 'Cotton Combed'}</b></span>
                      <span>Warna: <b>{order.color || 'Custom'}</b></span>
                      <span>Qty: <b className="text-slate-900">{order.totalQty} Pcs</b></span>
                      <span>Target Deadline: <b>{order.deadline}</b></span>
                    </div>
                  </div>

                  {/* Foto Bukti Produksi Terakhir (Jika ada) */}
                  {order.productionPhotos && order.productionPhotos.length > 0 && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold text-slate-400">Bukti Stasiun:</span>
                      <div className="flex items-center gap-1.5">
                        {order.productionPhotos.slice(-3).map((ph, idx) => (
                          <img
                            key={idx}
                            src={ph.photoUrl || ph.url}
                            alt="Bukti"
                            className="h-8 w-8 rounded-lg object-cover border border-slate-200 shadow-2xs"
                            title={`${ph.stageLabel || ph.stageName || ''} oleh ${ph.operatorName || ph.uploadedBy || ''}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tombol Aksi Kontrol Kepala Produksi */}
                <div className="flex items-center gap-2 flex-wrap lg:justify-end shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  {/* Tombol Lihat SPK A4 */}
                  <button
                    type="button"
                    onClick={() => onViewSpk(order)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                    title="Buka Dokumen SPK Teknis A4 Lengkap"
                  >
                    <Eye className="h-3.5 w-3.5 text-slate-600" />
                    <span>Lihat SPK</span>
                  </button>

                  {/* Tombol Majukan / Oper Estafet ke Stasiun Berikutnya */}
                  {['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(order.productionStatus) && (
                    <button
                      type="button"
                      onClick={() => handleQuickOper(order)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                      title="Oper SPK ini ke stasiun kerja berikutnya setelah selesai dikerjakan"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{getNextStageLabel(order.productionStatus)}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      </>
      )}
    </div>
  );
};
