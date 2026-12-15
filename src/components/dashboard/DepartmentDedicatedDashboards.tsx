'use client';

import React, { useState, useEffect } from 'react';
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
  Award
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole, WorkflowStage, InventoryMaterialItem } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { CuttingMaterialHandoverModal } from '@/components/inventory/CuttingMaterialHandoverModal';

interface DepartmentDedicatedDashboardsProps {
  currentRole: UserRole;
  orders: MockOrder[];
  onAdvanceRelay: (orderId: string, nextStage: WorkflowStage, notice?: string) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner?: (orderId?: string) => void;
}

export const DepartmentDedicatedDashboards: React.FC<DepartmentDedicatedDashboardsProps> = ({
  currentRole,
  orders,
  onAdvanceRelay,
  onViewSpk,
  onOpenBarcodeScanner,
}) => {
  const [cuttingTargetOrder, setCuttingTargetOrder] = useState<MockOrder | null>(null);
  const [inventoryList, setInventoryList] = useState<InventoryMaterialItem[]>([]);

  useEffect(() => {
    if (currentRole === 'potong') {
      fetch('/api/inventory')
        .then((r) => r.json())
        .then((data) => {
          const items = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.inventory) ? data.inventory : []);
          if (items.length > 0) setInventoryList(items);
        })
        .catch(() => {});
    }
  }, [currentRole]);

  // Filter SPK yang relevan dengan workstation divisi ini
  const getRelevantOrders = () => {
    switch (currentRole) {
      case 'potong':
        return orders.filter((o) => o.productionStatus === 'CUTTING');
      case 'sablon':
      case 'bordir':
        return orders.filter((o) => o.productionStatus === 'APPLICATION');
      case 'jahit':
        return orders.filter((o) => o.productionStatus === 'SEWING');
      case 'finishing':
        return orders.filter((o) => o.productionStatus === 'QC_PACKING');
      case 'shipping':
        return orders.filter((o) => o.productionStatus === 'WAITING_SHIPPING');
      case 'purchasing':
        return orders.filter((o) => o.productionStatus === 'WAITING_PURCHASING');
      case 'desain':
        return orders.filter((o) => ['WAITING_DESIGN', 'WAITING_APPROVAL'].includes(o.productionStatus));
      case 'marketing':
        return orders.filter((o) => ['WAITING_DP', 'WAITING_FINAL_PAYMENT'].includes(o.productionStatus));
      case 'produksi':
        return orders.filter((o) => ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus));
      default:
        return orders.filter((o) => o.productionStatus !== 'COMPLETED');
    }
  };

  const queueOrders = getRelevantOrders();
  const totalVolumeInQueue = queueOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);

  // Render info spesifik workstation
  const renderWorkstationHeader = () => {
    switch (currentRole) {
      case 'potong':
        return {
          title: 'Stasiun Kerja Meja Potong & Cutting Presisi',
          badge: 'Estafet Tahap 1 Produksi',
          icon: Scissors,
          color: 'from-blue-600 to-indigo-600',
          kpi1Label: 'Target Kain Dipotong',
          kpi1Val: `${totalVolumeInQueue} Pcs`,
          kpi2Label: 'Toleransi Pola SNI',
          kpi2Val: '< 1.0 mm',
          kpi3Label: 'Kesiapan Pisau Mesin',
          kpi3Val: '100% Tajam',
          instruction: 'Gelar kain secara relaks minimal 30 menit sebelum potong agar serat tidak menyusut. Pastikan tandai nomor seri ikat per ukuran.',
        };
      case 'sablon':
        return {
          title: 'Stasiun Kerja Sablon DTF & Plastisol High-Density',
          badge: 'Estafet Tahap 2A Produksi',
          icon: Printer,
          color: 'from-orange-500 to-rose-600',
          kpi1Label: 'Antrean Film Sablon',
          kpi1Val: `${queueOrders.length} SPK (${totalVolumeInQueue} Pcs)`,
          kpi2Label: 'Suhu Heat Press',
          kpi2Val: '160°C / 15 Detik',
          kpi3Label: 'Tinta & Powder DTF',
          kpi3Val: 'Level 85% Aman',
          instruction: 'Lakukan tes kupas dingin (cold peel) untuk memastikan lem serbuk menempel sempurna pada serat kain.',
        };
      case 'bordir':
        return {
          title: 'Stasiun Kerja Bordir Komputer Tajima (12 Kepala)',
          badge: 'Estafet Tahap 2B Produksi',
          icon: Layers,
          color: 'from-indigo-600 to-purple-600',
          kpi1Label: 'Antrean Sulam Bordir',
          kpi1Val: `${queueOrders.length} SPK`,
          kpi2Label: 'Kecepatan Jahit Jarum',
          kpi2Val: '850 RPM',
          kpi3Label: 'Stok Benang Bordir',
          kpi3Val: '64 Warna Siap',
          instruction: 'Gunakan kain keras/backing interlining 2 lapis untuk logo bordir emblem agar tidak berkerut.',
        };
      case 'jahit':
        return {
          title: 'Stasiun Kerja Penjahitan (Sewing Line & Overdeck)',
          badge: 'Estafet Tahap 3 Produksi',
          icon: Shirt,
          color: 'from-teal-600 to-emerald-600',
          kpi1Label: 'Baju dalam Perakitan',
          kpi1Val: `${totalVolumeInQueue} Pcs`,
          kpi2Label: 'Stik Jarum Rantai',
          kpi2Val: '10 Stik / Inch',
          kpi3Label: 'Ketahanan Tarikan',
          kpi3Val: 'Grade A Standar SNI',
          instruction: 'Pastikan warna benang obras serasi dengan bahan kain. Cek stik pundak rantai tidak boleh ada yang melompat.',
        };
      case 'finishing':
        return {
          title: 'Stasiun Kerja Quality Control, Steam Uap & Packing',
          badge: 'Estafet Tahap 4 Produksi (Final)',
          icon: CheckCircle2,
          color: 'from-rose-500 to-pink-600',
          kpi1Label: 'Pcs Menunggu QC & Steam',
          kpi1Val: `${totalVolumeInQueue} Pcs`,
          kpi2Label: 'Tingkat Bebas Cacat',
          kpi2Val: '99.8% Lolos',
          kpi3Label: 'Polybag & Hangtag',
          kpi3Val: 'Stok Lengkap',
          instruction: 'Bersihkan sisa benang dengan gunting cekris, steam uap hingga licin, pasang hangtag di ketiak kiri, dan kemas ke polybag sablon.',
        };
      case 'shipping':
      case 'purchasing':
        return {
          title: 'Stasiun Kerja Purchasing & Shipping (Pengadaan Bahan & Ekspedisi Logistik)',
          badge: 'Rantai Pasok & Distribusi Terpadu',
          icon: Truck,
          color: 'from-teal-700 via-emerald-700 to-sky-700',
          kpi1Label: 'Antrean Operasional',
          kpi1Val: `${queueOrders.length} Pesanan`,
          kpi2Label: 'Cakupan Kerja',
          kpi2Val: 'Bahan Kain + Ekspedisi',
          kpi3Label: 'SLA Tepat Waktu',
          kpi3Val: '100% On-Time',
          instruction: 'Kelola pengadaan bahan baku kain (PO suplier & scan barcode roll) serta pengemasan dan serah terima resi ekspedisi/kurir.',
        };
      default:
        return {
          title: 'Pusat Operasional Divisi Workshop',
          badge: 'Divisi Operasional',
          icon: Activity,
          color: 'from-slate-800 to-indigo-900',
          kpi1Label: 'SPK Berjalan',
          kpi1Val: `${queueOrders.length} SPK`,
          kpi2Label: 'Volume Pcs',
          kpi2Val: `${totalVolumeInQueue} Pcs`,
          kpi3Label: 'Kelancaran Estafet',
          kpi3Val: 'Optimal',
          instruction: 'Pantau pergerakan antrean dan selesaikan pesanan sesuai prioritas tanggal deadline konsumen.',
        };
    }
  };

  const ws = renderWorkstationHeader();
  const IconComp = ws.icon;

  return (
    <div className="space-y-6">
      {/* Workstation Hero Banner */}
      <div className={`rounded-3xl bg-gradient-to-r ${ws.color} p-6 md:p-8 text-white shadow-xl relative overflow-hidden`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 border border-white/30 px-3.5 py-1 text-white text-xs font-black uppercase tracking-wider">
              <IconComp className="h-3.5 w-3.5" />
              <span>{ws.badge}</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
              {ws.title}
            </h2>
            <p className="text-xs text-white/90 font-medium leading-relaxed">
              <b>SOP Meja Kerja:</b> {ws.instruction}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-4 text-center">
              <span className="text-[10px] text-white/80 font-bold uppercase tracking-wider block">Beban Antrean</span>
              <span className="text-2xl font-black text-white">{queueOrders.length}</span>
              <span className="text-[10px] text-white/80 block">SPK Aktif</span>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-4 text-center">
              <span className="text-[10px] text-white/80 font-bold uppercase tracking-wider block">Total Volume</span>
              <span className="text-2xl font-black text-amber-300">{totalVolumeInQueue}</span>
              <span className="text-[10px] text-white/80 block">Pcs Baju</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Workstation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{ws.kpi1Label}</span>
          <p className="text-xl font-black text-slate-900 mt-1">{ws.kpi1Val}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Tersinkronisasi Realtime</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{ws.kpi2Label}</span>
          <p className="text-xl font-black text-indigo-700 mt-1">{ws.kpi2Val}</p>
          <span className="text-[10px] text-indigo-600 font-semibold">Standar Kualitas Tertinggi</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{ws.kpi3Label}</span>
          <p className="text-xl font-black text-emerald-600 mt-1">{ws.kpi3Val}</p>
          <span className="text-[10px] text-slate-500 font-semibold">Kondisi Alat & Mesin</span>
        </div>
      </div>

      {/* Daftar Antrean SPK yang Perlu Dikerjakan di Meja Kerja Ini */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-black text-slate-900">
              Antrean SPK yang Menunggu Tindakan Anda ({queueOrders.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Klik &ldquo;Selesaikan & Estafetkan&rdquo; setelah pekerjaan meja kerja Anda tuntas
          </span>
        </div>

        <div className="space-y-3">
          {queueOrders.map((ord) => (
            <div
              key={ord.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 p-4 transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-black text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
                    {ord.spkNumber}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {ord.customerName} &bull; {ord.organization || 'Pribadi'}
                  </span>
                  <span className="rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.2">
                    {ord.productType}
                  </span>
                  <span className="rounded-full bg-amber-100 text-amber-900 text-[10px] font-black px-2 py-0.2">
                    {ord.totalQty} Pcs
                  </span>
                  {(currentRole === 'purchasing' || currentRole === 'shipping') && (
                    <span className={`rounded-full text-[10px] font-black px-2 py-0.5 border ${
                      ['WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(ord.productionStatus)
                        ? 'bg-teal-100 text-teal-800 border-teal-300'
                        : 'bg-sky-100 text-sky-800 border-sky-300'
                    }`}>
                      {['WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(ord.productionStatus) ? 'Pengadaan Bahan' : 'Siap Kirim / Resi'}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 pt-0.5">
                  Bahan: <b>{ord.fabricType || 'Bahan Standar'}</b> &bull; Warna: <b>{ord.fabricColor || 'Standar'}</b> &bull; Deadline: <b className="text-rose-600">{ord.deadline}</b>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => onViewSpk(ord)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Detail SPK
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (currentRole === 'potong') {
                      setCuttingTargetOrder(ord);
                      return;
                    }
                    let nextStage: WorkflowStage = 'SEWING';
                    let noticeText = 'Pekerjaan workstation selesai, dialihkan ke stasiun berikutnya.';
                    if (currentRole === 'purchasing' || currentRole === 'shipping') {
                      if (['WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(ord.productionStatus)) {
                        nextStage = 'CUTTING';
                        noticeText = 'Bahan kain & aksesoris telah siap di gudang. Diteruskan ke Meja Potong.';
                      } else {
                        nextStage = 'COMPLETED';
                        noticeText = 'Paket pesanan telah dikirim via ekspedisi. Pesanan selesai 100%!';
                      }
                    } else {
                      const nextStageMap: Record<string, { stage: WorkflowStage; notice: string }> = {
                        potong: { stage: 'APPLICATION', notice: 'Kain telah dipotong presisi sesuai pola SPK. Siap masuk ke Meja Sablon/Bordir.' },
                        sablon: { stage: 'SEWING', notice: 'Sablon DTF/Plastisol selesai dicetak & dipress panas. Siap masuk ke Lini Jahit.' },
                        bordir: { stage: 'SEWING', notice: 'Bordir komputer selesai diproses rapi. Siap masuk ke Lini Jahit.' },
                        jahit: { stage: 'QC_PACKING', notice: 'Pakaian telah selesai dijahit rapi. Masuk ke QC & Finishing.' },
                        finishing: { stage: 'WAITING_FINAL_PAYMENT', notice: 'Pakaian lolos QC 100%, steam uap & polybag selesai. Menunggu pelunasan.' },
                        desain: { stage: 'WAITING_PURCHASING', notice: 'Mockup desain telah di-ACC konsumen. Masuk ke Pengadaan Bahan Baku.' },
                      };
                      const conf = nextStageMap[currentRole] || { stage: 'SEWING', notice: 'Tahap workstation selesai, estafet diteruskan.' };
                      nextStage = conf.stage;
                      noticeText = conf.notice;
                    }
                    onAdvanceRelay(ord.id, nextStage, noticeText);
                  }}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer active:scale-95"
                >
                  <span>{currentRole === 'potong' ? 'Catat Pemakaian & Estafet' : 'Selesai & Estafetkan'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          {queueOrders.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              Hebat! Seluruh antrean pesanan di stasiun kerja Anda telah terselesaikan dengan sempurna.
            </div>
          )}
        </div>
      </div>

      {/* Modal Serah Terima Meja Potong & Catat Pemakaian Bahan Baku */}
      {cuttingTargetOrder && (
        <CuttingMaterialHandoverModal
          isOpen={!!cuttingTargetOrder}
          onClose={() => setCuttingTargetOrder(null)}
          order={cuttingTargetOrder}
          inventory={inventoryList}
          onSuccess={(notice) => {
            const ord = cuttingTargetOrder;
            setCuttingTargetOrder(null);
            if (ord) {
              onAdvanceRelay(ord.id, 'APPLICATION', notice);
            }
          }}
        />
      )}
    </div>
  );
};
