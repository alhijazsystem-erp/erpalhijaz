'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Clock, 
  Check, 
  Camera, 
  Maximize2, 
  Sparkles, 
  PackageCheck, 
  Scissors, 
  Shirt, 
  Truck, 
  CheckCircle2, 
  ArrowRight,
  FileText,
  Search,
  ExternalLink,
  ChevronRight,
  AlertTriangle,
  Send,
  Plus,
  RefreshCw,
  Copy,
  BadgeCheck,
  Paintbrush,
  Lock
} from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { WorkflowStage, UserRole, ProductionPhotoProof } from '@/lib/types';
import { resolveAllOrderPhotos } from '@/lib/trackingPhotoUtils';
import { ImageLightboxModal, LightboxPhoto } from '@/components/common/ImageLightboxModal';
import { formatRupiah, formatDateIndo } from '@/lib/utils';

export interface WorkshopTimelineViewProps {
  order: MockOrder;
  allOrders?: MockOrder[];
  currentRole: UserRole;
  onSelectOrder?: (order: MockOrder) => void;
  onAdvanceRelay?: (
    orderId: string, 
    nextStage: WorkflowStage, 
    notice: string, 
    photos?: ProductionPhotoProof[],
    additionalUpdates?: Partial<MockOrder>
  ) => void;
  onViewSpk?: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onOpenDelayModal?: (order: MockOrder) => void;
  onOpenProofModal?: (order: MockOrder, stage: WorkflowStage) => void;
}

export const WORKSHOP_10_STAGES: {
  key: WorkflowStage;
  label: string;
  desc: string;
  icon: any;
  deptName: string;
  responsibleRoles: UserRole[];
}[] = [
  { 
    key: 'WAITING_DP', 
    label: 'Verifikasi DP 50%', 
    desc: 'Penerbitan penawaran & pembayaran uang muka', 
    icon: Clock, 
    deptName: 'Marketing & Kasir',
    responsibleRoles: ['owner', 'admin', 'marketing']
  },
  { 
    key: 'WAITING_DESIGN', 
    label: 'Proses Desain Mockup', 
    desc: 'Pembuatan pola visual grafis oleh tim desainer', 
    icon: Sparkles, 
    deptName: 'Tim Desain Grafis',
    responsibleRoles: ['owner', 'admin', 'desain']
  },
  { 
    key: 'WAITING_PURCHASING', 
    label: 'Pengadaan Bahan Baku', 
    desc: 'Belanja kain premium, benang & aksesoris', 
    icon: PackageCheck, 
    deptName: 'Purchasing & Shipping',
    responsibleRoles: ['owner', 'admin', 'purchasing', 'shipping']
  },
  { 
    key: 'CUTTING', 
    label: 'Pemotongan Bahan (Cutting)', 
    desc: 'Penumpukan & pemotongan kain presisi pola', 
    icon: Scissors, 
    deptName: 'Meja Potong (Cutting)',
    responsibleRoles: ['owner', 'admin', 'produksi', 'potong']
  },
  { 
    key: 'APPLICATION', 
    label: 'Sablon / Bordir Grafis', 
    desc: 'Pencetakan grafis sablon DTF/plastisol atau bordir', 
    icon: Paintbrush, 
    deptName: 'Sablon & Bordir',
    responsibleRoles: ['owner', 'admin', 'produksi', 'sablon', 'bordir']
  },
  { 
    key: 'SEWING', 
    label: 'Penjahitan (Sewing)', 
    desc: 'Perakitan komponen pakaian oleh penjahit senior', 
    icon: Shirt, 
    deptName: 'Operator Jahit (Sewing)',
    responsibleRoles: ['owner', 'admin', 'produksi', 'jahit']
  },
  { 
    key: 'QC_PACKING', 
    label: 'Quality Control & Packing', 
    desc: 'Pembersihan sisa benang, steam uap & polybag', 
    icon: PackageCheck, 
    deptName: 'Finishing, QC & Packing',
    responsibleRoles: ['owner', 'admin', 'produksi', 'finishing']
  },
  { 
    key: 'WAITING_FINAL_PAYMENT', 
    label: 'Pelunasan Akhir (50%)', 
    desc: 'Foto hasil jadi dikirimkan & pembayaran sisa', 
    icon: Clock, 
    deptName: 'Keuangan & Kasir',
    responsibleRoles: ['owner', 'admin', 'marketing']
  },
  { 
    key: 'WAITING_SHIPPING', 
    label: 'Pengiriman & Resi', 
    desc: 'Penyerahan paket ke armada ekspedisi/kargo', 
    icon: Truck, 
    deptName: 'Purchasing & Shipping',
    responsibleRoles: ['owner', 'admin', 'purchasing', 'shipping']
  },
  { 
    key: 'COMPLETED', 
    label: 'Pesanan Selesai', 
    desc: 'Pakaian telah sampai dengan aman di tangan customer', 
    icon: CheckCircle2, 
    deptName: 'Customer / Selesai',
    responsibleRoles: ['owner', 'admin']
  },
];

export const WorkshopTimelineView: React.FC<WorkshopTimelineViewProps> = ({
  order,
  allOrders = [],
  currentRole,
  onSelectOrder,
  onAdvanceRelay,
  onViewSpk,
  onViewInvoice,
  onOpenDelayModal,
  onOpenProofModal,
}) => {
  const [copiedSpk, setCopiedSpk] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<LightboxPhoto | null>(null);

  const currentStageIndex = useMemo(() => {
    if (!order) return 0;
    const status = order.productionStatus;
    if (status === 'WAITING_APPROVAL') {
      const designIdx = WORKSHOP_10_STAGES.findIndex((s) => s.key === 'WAITING_DESIGN');
      return designIdx !== -1 ? designIdx : 1;
    }
    const idx = WORKSHOP_10_STAGES.findIndex((s) => s.key === status);
    if (idx !== -1) return idx;
    const isDpPaid = order.paymentStatus === 'DP_PAID' || order.paymentStatus === 'PAID' || (order.dpAmount || 0) > 0;
    return isDpPaid ? 1 : 0;
  }, [order?.productionStatus, order?.paymentStatus, order?.dpAmount]);

  const allOrderPhotos = useMemo(() => {
    return resolveAllOrderPhotos(order);
  }, [order]);

  const lightboxPhotos: LightboxPhoto[] = useMemo(() => {
    return allOrderPhotos.map((p) => ({
      url: p.photoUrl || (p as any).url,
      stageLabel: p.stageLabel,
      caption: p.caption,
      operatorName: p.operatorName,
      timestamp: p.timestamp,
    }));
  }, [allOrderPhotos]);

  const handleOpenLightbox = (photoUrl: string) => {
    const found = lightboxPhotos.find((lp) => lp.url === photoUrl);
    setSelectedPhoto(found || { url: photoUrl });
    setLightboxOpen(true);
  };

  const handleCopySpk = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(order.spkNumber || order.id);
      setCopiedSpk(true);
      setTimeout(() => setCopiedSpk(false), 2000);
    }
  };

  const currentStageConfig = WORKSHOP_10_STAGES[currentStageIndex] || WORKSHOP_10_STAGES[0];

  return (
    <div className="space-y-6">
      {/* 1. Header Info Pesanan & Selector SPK */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/95 p-5 sm:p-6 backdrop-blur-md shadow-2xl text-white space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono text-xs font-black px-2.5 py-1">
                {order.spkNumber}
              </span>
              <button
                type="button"
                onClick={handleCopySpk}
                className="text-slate-400 hover:text-white p-1 rounded cursor-pointer"
                title="Salin Nomor SPK"
              >
                {copiedSpk ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <span className="text-xs font-bold text-slate-400">
                &bull; Klien: <b className="text-white">{order.customerName}</b>
              </span>
              {order.deadline && (
                <span className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Deadline: {order.deadline}
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              {order.orderTitle || (order as any).productName || order.productType}
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="bg-slate-800 px-2.5 py-0.5 rounded-md font-medium">
                Bahan: <b className="text-amber-300">{order.fabricType}</b>
              </span>
              <span className="bg-slate-800 px-2.5 py-0.5 rounded-md font-medium">
                Warna: <b className="text-white">{order.fabricColor}</b>
              </span>
              <span className="bg-slate-800 px-2.5 py-0.5 rounded-md font-medium">
                Qty: <b className="text-emerald-400">{order.totalQty || order.quantity} Pcs</b>
              </span>
              {order.applicationType && (
                <span className="bg-slate-800 px-2.5 py-0.5 rounded-md font-medium">
                  Aplikasi: <b className="text-purple-300">{order.applicationType}</b>
                </span>
              )}
            </div>
          </div>

          {/* Quick Actions (Cetak SPK, Live Tracking, Kendala) */}
          <div className="flex flex-wrap items-center gap-2">
            {onViewSpk && (
              <button
                type="button"
                onClick={() => onViewSpk(order)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer active:scale-95"
              >
                <FileText className="h-4 w-4" />
                <span>Cetak SPK</span>
              </button>
            )}

            {onOpenDelayModal && (
              <button
                type="button"
                onClick={() => onOpenDelayModal(order)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  order.productionDelay?.hasDelay
                    ? 'bg-rose-900/60 text-rose-200 border-rose-500 font-black animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                <span>{order.productionDelay?.hasDelay ? 'Kendala Aktif' : '+ Kendala'}</span>
              </button>
            )}

            <a
              href={`/track/${order.id}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all shadow-sm"
            >
              <ExternalLink className="h-3.5 w-3.5 text-indigo-400" />
              <span>Link Tracking</span>
            </a>
          </div>
        </div>

        {/* Dropdown switch order jika ada list order */}
        {allOrders.length > 1 && onSelectOrder && (
          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs text-slate-400 font-medium">Pilih SPK Lain:</span>
            <select
              value={order.id}
              onChange={(e) => {
                const target = allOrders.find((o) => o.id === e.target.value);
                if (target) onSelectOrder(target);
              }}
              className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-indigo-500 max-w-full sm:max-w-md truncate"
            >
              {allOrders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {ord.spkNumber} - {ord.customerName} ({ord.orderTitle || ord.productType}) - [{ord.productionStatus}]
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. 10-STAGE PROGRESS TIMELINE (PERSIS media_1791612289309.png)            */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-slate-800/80 bg-slate-900/90 p-5 sm:p-7 backdrop-blur-md shadow-2xl space-y-6 text-white">
        {/* Header Bar Timeline */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-indigo-400" />
              <span>Tahapan Estafet Produksi Workshop (10 Tahap)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Progres saat ini: <b className="text-indigo-300">{currentStageConfig.label}</b>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-xs font-bold px-3 py-1">
              Tahap {Math.max(1, currentStageIndex + 1)} dari 10
            </span>
          </div>
        </div>

        {/* List Vertikal 10 Tahapan */}
        <div className="relative pl-6 sm:pl-8 space-y-7 border-l-2 border-slate-800">
          {WORKSHOP_10_STAGES.map((stg, idx) => {
            const isDpDone = stg.key === 'WAITING_DP' && (
              order.paymentStatus === 'DP_PAID' || 
              order.paymentStatus === 'PAID' || 
              (order.dpAmount || 0) > 0 ||
              currentStageIndex > 0
            );
            const isPast = (idx < currentStageIndex) || isDpDone;
            const isCurrent = (idx === currentStageIndex) && !isDpDone;
            const isFuture = (idx > currentStageIndex) && !isDpDone;
            const IconComp = stg.icon;

            const stagePhotos = allOrderPhotos.filter((p) => p.stage === stg.key);
            const stageTimestamp =
              order.stageTimestamps?.[stg.key] ||
              (stagePhotos.length > 0 ? stagePhotos[0].timestamp : undefined) ||
              (isCurrent ? 'Hari ini' : undefined) ||
              (stg.key === 'WAITING_DP' && order.orderDate ? `${order.orderDate}, 09:00 WIB` : undefined);

            return (
              <div key={stg.key} className="relative group">
                {/* Bullet Marker Lingkaran */}
                <div
                  className={`absolute -left-[31px] sm:-left-[39px] top-0 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 transition-all ${
                    isPast
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-md shadow-emerald-500/30'
                      : isCurrent
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/50 ring-4 ring-indigo-500/20 animate-pulse'
                      : 'bg-slate-900 border-slate-700 text-slate-500'
                  }`}
                >
                  {isPast ? <Check className="h-4 w-4 stroke-[3]" /> : <IconComp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                </div>

                <div className="space-y-1.5 pb-2">
                  {/* Header Bar Tahap: Nama Tahap, Status, dan Waktu Update Estafet */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`text-sm font-bold ${
                          isPast ? 'text-slate-200' : isCurrent ? 'text-indigo-300 text-base font-black' : 'text-slate-500'
                        }`}
                      >
                        {stg.label}
                      </h4>
                      {isCurrent && (
                        <span className="rounded-full bg-indigo-500/30 text-indigo-300 text-[10px] font-bold px-2 py-0.5 border border-indigo-500/40 animate-pulse">
                          Sedang Berjalan
                        </span>
                      )}
                      {isPast && (
                        <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-0.5 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                          ✓ Selesai
                        </span>
                      )}
                      {isFuture && (
                        <span className="text-[10px] text-slate-500 font-medium">
                          Antrean Estafet
                        </span>
                      )}
                    </div>

                    {/* Penayangan Tanggal & Jam Update Estafet */}
                    {stageTimestamp ? (
                      <div className="flex items-center gap-1">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                            isPast
                              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30 shadow-sm'
                              : isCurrent
                              ? 'bg-indigo-950/90 text-indigo-300 border-indigo-500/40 shadow-sm ring-1 ring-indigo-500/30'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          <Clock className={`h-3.5 w-3.5 ${isCurrent ? 'text-indigo-400 animate-pulse' : 'text-emerald-400'}`} />
                          <span>{stageTimestamp}</span>
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-600">
                        {isFuture ? 'Menunggu giliran' : '-'}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400">{stg.desc}</p>

                  {/* Foto Bukti Pengerjaan Per Tahap atau Placeholder Box */}
                  {stagePhotos.length > 0 ? (
                    <div className="mt-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2.5">
                      <div className="flex items-center justify-between text-xs flex-wrap gap-1.5">
                        <span className={`font-bold flex items-center gap-1.5 ${isPast ? 'text-emerald-400' : isCurrent ? 'text-indigo-400' : 'text-slate-300'}`}>
                          <Camera className={`h-3.5 w-3.5 ${isPast ? 'text-emerald-400' : isCurrent ? 'text-indigo-400' : 'text-slate-400'}`} />
                          <span>{stagePhotos.length} Foto Bukti Fisik {isPast ? 'Terverifikasi' : isCurrent ? '(Proses Berjalan)' : 'Standar SOP'}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                          Klik foto untuk Pan & Zoom
                        </span>
                      </div>

                      {/* Thumbnails Foto */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                        {stagePhotos.map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => handleOpenLightbox(sp.photoUrl)}
                            className="group/photo relative w-20 h-28 sm:w-24 sm:h-32 rounded-xl overflow-hidden border border-slate-700/80 hover:border-indigo-400 hover:ring-2 hover:ring-indigo-500/40 transition-all shadow-md hover:scale-[1.03] active:scale-95 text-left bg-slate-900 cursor-pointer shrink-0"
                            title={`${sp.caption} - Klik perbesar (Pan & Zoom)`}
                          >
                            <img
                              src={sp.photoUrl}
                              alt={sp.caption}
                              className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/20 group-hover/photo:opacity-80 transition-opacity" />
                            <div className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/80 text-white opacity-0 group-hover/photo:opacity-100 transition-opacity shadow-xs">
                              <Maximize2 className="h-3 w-3" />
                            </div>
                            <div className="absolute bottom-1.5 left-1.5 right-1.5">
                              <p className="text-[9px] text-white font-medium line-clamp-1 leading-tight">{sp.caption}</p>
                              <p className="text-[8px] text-slate-400 font-mono mt-0.5 truncate">{sp.operatorName || 'Operator'}</p>
                            </div>
                          </button>
                        ))}

                        {/* Tombol Susul Foto Tambahan jika user berwenang */}
                        {onOpenProofModal && (isPast || isCurrent) && (
                          <button
                            type="button"
                            onClick={() => onOpenProofModal(order, stg.key)}
                            className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl border-2 border-dashed border-slate-700 hover:border-indigo-400 flex flex-col items-center justify-center p-2 text-center text-slate-400 hover:text-indigo-300 hover:bg-indigo-950/20 transition-all cursor-pointer shrink-0"
                            title="Unggah Foto Bukti Tambahan"
                          >
                            <Plus className="h-5 w-5 mb-1 text-indigo-400" />
                            <span className="text-[9px] font-bold leading-tight">+ Unggah Foto</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : isPast || isCurrent ? (
                    <div className="mt-2.5 px-3 py-2.5 rounded-xl bg-slate-950/40 border border-slate-800/60 flex items-center justify-between text-xs text-slate-400 flex-wrap gap-2">
                      <div className="flex items-center gap-2 text-[11px]">
                        <div className="h-6 w-6 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 shrink-0">
                          <Camera className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <span className="text-slate-300 font-medium">
                            {isPast ? 'Selesai - Dokumentasi terarsip' : 'Menunggu proses pengerjaan divisi workshop'}
                          </span>
                          <span className="text-[10px] text-slate-500 ml-1.5 hidden sm:inline">
                            ({isPast ? 'Selesai serah terima divisi' : 'Sedang diproses oleh divisi workshop'})
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-2 py-0.5 rounded-md border font-mono ${
                          isCurrent 
                            ? 'bg-indigo-950 text-indigo-300 border-indigo-800' 
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}>
                          {isCurrent ? 'Proses Berjalan' : 'Selesai'}
                        </span>
                        {onOpenProofModal && (
                          <button
                            type="button"
                            onClick={() => onOpenProofModal(order, stg.key)}
                            className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 bg-indigo-950/60 border border-indigo-700/50 px-2 py-0.5 rounded-md cursor-pointer hover:bg-indigo-900"
                          >
                            + Unggah Bukti
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-[11px] text-slate-600 pl-1">
                      &bull; Menunggu giliran antrean estafet workshop
                    </div>
                  )}

                  {/* Tombol Serah Terima / Oper Estafet khusus stasiun aktif */}
                  {isCurrent && onAdvanceRelay && (
                    <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between flex-wrap gap-2">
                      <span className="text-[11px] text-indigo-300 font-medium">
                        Divisi Penanggung Jawab: <b className="text-white">{stg.deptName}</b>
                      </span>
                      {(() => {
                        const nextStageObj = WORKSHOP_10_STAGES[idx + 1];
                        if (!nextStageObj) return null;
                        const canOper = ['owner', 'admin'].includes(currentRole) || stg.responsibleRoles.includes(currentRole);

                        if (!canOper) {
                          return (
                            <span className="text-[10px] text-slate-500 italic">
                              Hanya tim {stg.deptName} yang dapat mengoper tugas ini.
                            </span>
                          );
                        }

                        // Kunci Estafet jika menuju Purchasing dan konsumen belum ACC
                        if (nextStageObj.key === 'WAITING_PURCHASING') {
                          const isSpkAcc = Boolean(
                            order.isCustomerAcc === true || 
                            order.spkApprovalStatus === 'APPROVED' ||
                            order.designStatus === 'APPROVED' ||
                            Boolean(order.spkApprovedAt) ||
                            ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(order.productionStatus)
                          );
                          if (!isSpkAcc) {
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  alert(
                                    `⛔ ESTAFET TERKUNCI:\n\nSPK ${order.spkNumber || order.id} (${order.customerName}) BELUM disetujui (ACC) oleh konsumen via link tracking!\n\nSesuai SOP ketat AL HIJAZ GARMENT, pesanan TIDAK DAPAT diteruskan ke Purchasing sebelum konsumen melakukan persetujuan resmi melalui nomor WhatsApp atau link tracking.`
                                  );
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs shadow-xs cursor-pointer hover:bg-amber-100 transition-all"
                                title="Pesanan terkunci sampai konsumen melakukan persetujuan resmi (ACC)"
                              >
                                <Lock className="h-3.5 w-3.5 text-amber-600" />
                                <span>Terkunci (Menunggu ACC Konsumen)</span>
                              </button>
                            );
                          }
                        }

                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (onOpenProofModal) {
                                onOpenProofModal(order, stg.key);
                              } else {
                                onAdvanceRelay(
                                  order.id,
                                  nextStageObj.key,
                                  `Serah terima estafet selesai oleh ${currentRole.toUpperCase()}`
                                );
                              }
                            }}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-black text-xs shadow-md shadow-indigo-600/30 cursor-pointer active:scale-95 transition-all"
                          >
                            <span>Selesai & Oper ke {nextStageObj.label}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lightbox Modal untuk Pan & Zoom Foto */}
      <ImageLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photo={selectedPhoto}
        photos={lightboxPhotos}
      />
    </div>
  );
};
