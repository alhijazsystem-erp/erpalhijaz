'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Camera, 
  Search, 
  ExternalLink, 
  Copy, 
  Check, 
  Upload, 
  Clock, 
  Scissors, 
  Paintbrush, 
  Shirt, 
  PackageCheck, 
  Truck, 
  Maximize2, 
  X, 
  MessageSquare, 
  Plus, 
  Sparkles,
  Phone,
  CheckCircle2,
  ShieldCheck,
  Pencil,
  Trash2
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { ProductionPhotoProof, WorkflowStage } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { ImageLightboxModal, LightboxPhoto } from '@/components/common/ImageLightboxModal';
import { resolveAllOrderPhotos, formatTrackingDisplayTimestamp } from '@/lib/trackingPhotoUtils';
import { TrackingPhotoUploadModal } from './TrackingPhotoUploadModal';
import { saveOrderProgressPhotos, deleteOrderPhotoAction } from '@/actions/orders';

const RELAY_STAGE_ORDER_MAP: Record<string, number> = {
  WAITING_DP: 0,
  WAITING_DESIGN: 1,
  WAITING_APPROVAL: 1,
  WAITING_PURCHASING: 2,
  CUTTING: 3,
  APPLICATION: 4,
  SEWING: 5,
  QC_PACKING: 6,
  WAITING_FINAL_PAYMENT: 7,
  WAITING_SHIPPING: 8,
  COMPLETED: 9,
};

interface OrderTrackingInspectorProps {
  orders: MockOrder[];
  onAddProgressPhoto?: (orderId: string, newPhoto: ProductionPhotoProof) => void;
}

export const OrderTrackingInspector: React.FC<OrderTrackingInspectorProps> = ({
  orders,
  onAddProgressPhoto,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [tick, setTick] = useState(0);

  // State Kontrol Unggah & Edit Foto Bukti
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadStage, setUploadStage] = useState<WorkflowStage>('WAITING_DP');
  const [editingPhoto, setEditingPhoto] = useState<ProductionPhotoProof | null>(null);

  // Dengarkan perubahan foto bukti / estafet secara realtime
  useEffect(() => {
    const handleUpdate = () => setTick((t) => t + 1);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('armey_order_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('armey_order_updated', handleUpdate);
    };
  }, []);

  const baseOrder = orders.find((o) => o.id === selectedOrderId) || orders[0];

  const localOverrides = React.useMemo(() => {
    if (typeof window === 'undefined') return {};
    try {
      const stored = localStorage.getItem('armey_orders_status_override');
      if (stored) {
        const map = JSON.parse(stored);
        return map[baseOrder?.id] || map[baseOrder?.spkNumber] || {};
      }
    } catch {}
    return {};
  }, [baseOrder, tick]);

  const currentOrder = React.useMemo(() => {
    if (!baseOrder) return null;
    const serverStageIdx = RELAY_STAGE_ORDER_MAP[baseOrder.productionStatus] ?? 0;
    const ovStageIdx = localOverrides.productionStatus ? (RELAY_STAGE_ORDER_MAP[localOverrides.productionStatus] ?? -1) : -1;
    const resolvedStatus = (serverStageIdx >= ovStageIdx || !localOverrides.productionStatus)
      ? baseOrder.productionStatus
      : localOverrides.productionStatus;

    return {
      ...baseOrder,
      ...localOverrides,
      productionStatus: resolvedStatus,
      stageTimestamps: {
        ...(baseOrder.stageTimestamps || {}),
        ...(localOverrides.stageTimestamps || {}),
      },
    };
  }, [baseOrder, localOverrides, tick]);

  // Kumpulkan seluruh foto bukti pengerjaan (progressPhotos, productionPhotos, dan localOverrides)
  const allPhotos: ProductionPhotoProof[] = React.useMemo(() => {
    return resolveAllOrderPhotos(currentOrder);
  }, [currentOrder, tick]);

  const lightboxPhotos: LightboxPhoto[] = React.useMemo(() => {
    return allPhotos.map((p) => ({
      url: p.photoUrl,
      stageLabel: p.stageLabel,
      caption: p.caption,
      operatorName: p.operatorName,
      timestamp: p.timestamp,
    }));
  }, [allPhotos]);

  const openLightboxAtPhoto = (targetUrl?: string) => {
    if (!targetUrl || lightboxPhotos.length === 0) {
      setLightboxIndex(0);
    } else {
      const idx = lightboxPhotos.findIndex((lp) => lp.url === targetUrl);
      setLightboxIndex(idx !== -1 ? idx : 0);
    }
    setLightboxOpen(true);
  };

  const handleOpenRetroactiveUpload = (stage: WorkflowStage) => {
    setEditingPhoto(null);
    setUploadStage(stage);
    setIsUploadModalOpen(true);
  };

  const handleOpenEditPhoto = (photo: ProductionPhotoProof, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingPhoto(photo);
    setUploadStage((photo.stage as WorkflowStage) || 'WAITING_DP');
    setIsUploadModalOpen(true);
  };

  const handleDeletePhoto = async (photoToDelete: ProductionPhotoProof, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!currentOrder) return;

    if (!window.confirm(`Hapus foto bukti pengerjaan "${photoToDelete.stageLabel || photoToDelete.stage}"?\n\nFoto akan dihapus secara permanen dari sistem pelacakan workshop dan live tracking konsumen.`)) {
      return;
    }

    const updatedPhotos = allPhotos.filter((p) => p.id !== photoToDelete.id && p.photoUrl !== photoToDelete.photoUrl);

    // 1. Catat ke blacklist lokal agar tidak pernah muncul lagi di browser ini
    try {
      const delRaw = localStorage.getItem('armey_deleted_photo_urls') || '[]';
      const delList = JSON.parse(delRaw);
      if (photoToDelete.photoUrl && !delList.includes(photoToDelete.photoUrl)) {
        delList.push(photoToDelete.photoUrl);
      }
      if (photoToDelete.id && !delList.includes(photoToDelete.id)) {
        delList.push(photoToDelete.id);
      }
      localStorage.setItem('armey_deleted_photo_urls', JSON.stringify(delList));
    } catch {}

    // 2. Simpan ke local overrides
    try {
      const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
      const overrides = JSON.parse(overridesRaw);
      const prevDel = overrides[currentOrder.id]?.deletedPhotoUrls || [];
      overrides[currentOrder.id] = {
        ...(overrides[currentOrder.id] || {}),
        _photosExplicitlyUpdated: true,
        progressPhotos: updatedPhotos,
        productionPhotos: updatedPhotos,
        deletedPhotoUrls: [...prevDel, photoToDelete.photoUrl, photoToDelete.id].filter(Boolean),
      };
      if (currentOrder.spkNumber) {
        overrides[currentOrder.spkNumber] = overrides[currentOrder.id];
      }
      localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

      const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
      if (clientOrdersRaw) {
        const clientOrders = JSON.parse(clientOrdersRaw);
        const idx = clientOrders.findIndex((co: any) => co.id === currentOrder.id || co.spkNumber === currentOrder.spkNumber);
        if (idx !== -1) {
          clientOrders[idx] = {
            ...clientOrders[idx],
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
          };
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
        }
      }

      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('armey_order_updated'));
      window.dispatchEvent(new CustomEvent('armey_photo_deleted', {
        detail: {
          orderId: currentOrder.id,
          spkNumber: currentOrder.spkNumber,
          photoId: photoToDelete.id,
          photoUrl: photoToDelete.photoUrl,
        }
      }));

      if ('BroadcastChannel' in window) {
        try {
          const ch = new BroadcastChannel('armey_relay_sync');
          ch.postMessage({
            type: 'PHOTO_DELETED',
            orderId: currentOrder.id,
            spkNumber: currentOrder.spkNumber,
            photoId: photoToDelete.id,
            photoUrl: photoToDelete.photoUrl,
            stage: photoToDelete.stage,
            photos: updatedPhotos,
            timestamp: Date.now(),
          });
          ch.close();
        } catch {}
      }
    } catch (err) {
      console.warn('Gagal delete local photo:', err);
    }

    // 3. Simpan permanen ke server database via Action & API
    try {
      await deleteOrderPhotoAction({
        orderId: currentOrder.id,
        photoId: photoToDelete.id,
        photoUrl: photoToDelete.photoUrl,
        stage: photoToDelete.stage,
      });
      await fetch(`/api/orders/${currentOrder.id}/photos?photoId=${encodeURIComponent(photoToDelete.id)}&photoUrl=${encodeURIComponent(photoToDelete.photoUrl)}&stage=${encodeURIComponent(photoToDelete.stage || '')}`, {
        method: 'DELETE',
      }).catch(() => {});
    } catch (err) {
      console.warn('Gagal delete server photo:', err);
    }

    setTick((t) => t + 1);
  };

  const trackingPublicUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/track/${currentOrder?.id}` 
    : `https://www.alhijaz-management-system.com/track/${currentOrder?.id}`;

  const stages: { key: WorkflowStage; label: string; desc: string; icon: any }[] = [
    { key: 'WAITING_DP', label: '1. Verifikasi DP 50%', desc: 'Penerbitan invoice & pembayaran uang muka', icon: Clock },
    { key: 'WAITING_DESIGN', label: '2. Pembuatan Desain', desc: 'Pembuatan visual mockup pola grafis', icon: Sparkles },
    { key: 'WAITING_PURCHASING', label: '3. Pengadaan Bahan', desc: 'Belanja kain & aksesoris di gudang', icon: PackageCheck },
    { key: 'CUTTING', label: '4. Pemotongan Pola', desc: 'Penumpukan & pemotongan bahan kain', icon: Scissors },
    { key: 'APPLICATION', label: '5. Sablon / Bordir', desc: 'Pencetakan grafis sablon / bordir', icon: Paintbrush },
    { key: 'SEWING', label: '6. Penjahitan', desc: 'Perakitan komponen pakaian', icon: Shirt },
    { key: 'QC_PACKING', label: '7. Finishing & QC', desc: 'Inspeksi jahitan & bungkus polybag', icon: PackageCheck },
    { key: 'WAITING_FINAL_PAYMENT', label: '8. Pelunasan', desc: 'Pelunasan sebelum diserahkan ke kargo', icon: Clock },
    { key: 'WAITING_SHIPPING', label: '9. Siap Kirim', desc: 'Packing kardus & serah terima kurir', icon: Truck },
    { key: 'COMPLETED', label: '10. Selesai', desc: 'Pesanan telah diterima customer', icon: CheckCircle2 },
  ];

  const currentStageIndex = useMemo(() => {
    if (!currentOrder) return 0;
    const status = currentOrder.productionStatus;
    if (status === 'WAITING_APPROVAL') {
      const designIdx = stages.findIndex((s) => s.key === 'WAITING_DESIGN');
      return designIdx !== -1 ? designIdx : 1;
    }
    const idx = stages.findIndex((s) => s.key === status);
    if (idx !== -1) return idx;
    const isDpPaid = currentOrder.paymentStatus === 'DP_PAID' || currentOrder.paymentStatus === 'PAID' || (currentOrder.dpAmount || 0) > 0;
    return isDpPaid ? 1 : 0;
  }, [currentOrder?.productionStatus, currentOrder?.paymentStatus, currentOrder?.dpAmount]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(trackingPublicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleShareWhatsApp = () => {
    if (!currentOrder) return;
    const msg = `Halo Kak *${currentOrder.customerName}*! 👋\n\nBerikut link live tracking progres produksi pesanan *${currentOrder.spkNumber}* di workshop AL HIJAZ GARMENT:\n🔗 ${trackingPublicUrl}\n\nKakak dapat memantau tahapan pengerjaan dan melihat *foto dokumentasi bukti produksi langsung* di link tersebut.\n\nTerima kasih! ✨`;
    const waUrl = createWhatsAppDirectLink(currentOrder.customerPhone, msg);
    window.open(waUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-lg border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Portal Mode Live Tracking Konsumen & Foto Bukti Pengerjaan
            </span>
          </div>
          <h2 className="text-xl font-black">
            Pelacakan Pesanan & Dokumentasi Workshop
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            Konsumen dapat memantau 10 tahapan produksi secara transparan serta melihat langsung foto dokumentasi pengerjaan asli dari workshop.
          </p>
        </div>

        {/* Quick Link Buttons */}
        {currentOrder && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              <span>{copiedLink ? 'Tersalin!' : 'Salin Link'}</span>
            </button>
            <a
              href={`/track/${currentOrder.id}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Buka Halaman Konsumen</span>
            </a>
          </div>
        )}
      </div>

      {/* Selector & Search Order Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari SPK / Nama Pelanggan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-medium"
            />
          </div>
          <select
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 max-w-xs truncate"
          >
            {orders
              .filter((o) =>
                o.spkNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                o.customerName.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {ord.spkNumber} - {ord.customerName} ({ord.orderTitle})
                </option>
              ))}
          </select>
        </div>

        {/* Tombol kirim via WhatsApp dihapus demi privasi data konsumen */}
      </div>

      {/* Main Content Layout */}
      {currentOrder ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kolom Kiri: Ringkasan SPK & Stepper 10 Tahapan */}
          <div className="lg:col-span-7 space-y-6">
            {/* Info Ringkas Pesanan */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                    {currentOrder.spkNumber}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-2">
                    {currentOrder.orderTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Klien: <b className="text-slate-800">{currentOrder.customerName}</b>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Total Qty:</span>
                  <span className="text-lg font-black text-slate-900">{currentOrder.totalQty || currentOrder.quantity} Pcs</span>
                </div>
              </div>

              {/* Spesifikasi Teknis */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-slate-400 text-[10px] block">Bahan:</span>
                  <span className="font-bold text-slate-800">{currentOrder.fabricType}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Warna:</span>
                  <span className="font-bold text-slate-800">{currentOrder.fabricColor}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Model:</span>
                  <span className="font-bold text-indigo-700">{currentOrder.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Aplikasi:</span>
                  <span className="font-bold text-purple-700 truncate block">{currentOrder.applicationType}</span>
                </div>
              </div>

              {/* Status Alur Terkini */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                    Tahapan Pengerjaan Saat Ini:
                  </span>
                  <p className="text-sm font-black text-indigo-950 mt-0.5">
                    {currentOrder.productionStatus}
                  </p>
                  <p className="text-[11px] text-indigo-800 mt-0.5">
                    {currentOrder.currentDepartmentNotice || 'Sedang dalam pengerjaan divisi.'}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-600 text-white text-[10px] font-black px-3 py-1">
                  Tahap {Math.max(1, currentStageIndex + 1)} dari 10
                </span>
              </div>
            </div>

            {/* Stepper Timeline 10 Tahapan */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Timeline 10 Milestone Pengerjaan:
                </h4>
                <span className="text-[10px] text-slate-500">
                  Klik tombol <b>&quot;Susul / Unggah Foto&quot;</b> pada tahap mana pun untuk dokumentasi.
                </span>
              </div>

              <div className="space-y-2">
                {stages.map((st, idx) => {
                  const Icon = st.icon;
                  const isDpDone = st.key === 'WAITING_DP' && (
                    currentOrder?.paymentStatus === 'DP_PAID' || 
                    currentOrder?.paymentStatus === 'PAID' || 
                    (currentOrder?.dpAmount || 0) > 0 ||
                    currentStageIndex > 0
                  );
                  const isPassed = (idx <= currentStageIndex) || isDpDone;
                  const isCurrent = (idx === currentStageIndex) && !isDpDone;
                  const stagePhotos = allPhotos.filter((p) => p.stage === st.key);

                  return (
                    <div
                      key={st.key}
                      className={`p-3 rounded-2xl border text-xs transition-all space-y-2 ${
                        isCurrent 
                          ? 'border-indigo-400 bg-indigo-50/70 font-bold text-indigo-950 shadow-2xs' 
                          : isPassed 
                          ? 'border-slate-200 bg-emerald-50/40 text-slate-800' 
                          : 'border-slate-100 bg-slate-50/40 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg shrink-0 text-xs font-bold ${
                            isCurrent
                              ? 'bg-indigo-600 text-white animate-pulse'
                              : isPassed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="flex-1 flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold">{st.label}</span>
                            {isCurrent && (
                              <span className="text-[9px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-black">
                                Diproses
                              </span>
                            )}
                            {isPassed && !isCurrent && (
                              <span className="text-[9px] text-emerald-700 font-bold">
                                ✓ Selesai
                              </span>
                            )}
                            {!isPassed && !isCurrent && (
                              <span className="text-[9px] text-slate-400">
                                Antrean
                              </span>
                            )}
                            {(() => {
                              const latestPhotoWithTs = stagePhotos.find((p) => Boolean(p.timestamp));
                              const stTimestamp = latestPhotoWithTs 
                                ? formatTrackingDisplayTimestamp(latestPhotoWithTs.timestamp) 
                                : (currentOrder.stageTimestamps?.[st.key] ? formatTrackingDisplayTimestamp(currentOrder.stageTimestamps[st.key]) : undefined);
                              return stTimestamp ? (
                                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-2 py-0.5 rounded-md">
                                  <Clock className="h-3 w-3 text-emerald-600" />
                                  <span>{stTimestamp}</span>
                                </span>
                              ) : null;
                            })()}
                          </div>

                          {/* Tombol Unggah Susulan / Dokumen Per Tahap */}
                          <button
                            type="button"
                            onClick={() => handleOpenRetroactiveUpload(st.key)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold transition-all cursor-pointer shadow-2xs hover:scale-102"
                            title={`Unggah atau susulkan foto bukti untuk tahap: ${st.label}`}
                          >
                            <Plus className="h-3 w-3" />
                            <span>Susul / Unggah Foto</span>
                          </button>
                        </div>
                      </div>

                      {/* Foto Bukti Fisik / Placeholder Status Per Tahap */}
                      {stagePhotos.length > 0 ? (
                        <div className="pl-10 pt-1 flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 bg-emerald-100/70 border border-emerald-300 px-2 py-0.5 rounded-md">
                            <Camera className="h-3 w-3" />
                            <span>{stagePhotos.length} Foto Bukti:</span>
                          </span>
                          <div className="flex items-center gap-2 flex-wrap">
                            {stagePhotos.map((sp) => (
                              <div
                                key={sp.id}
                                className="group/btn relative w-14 h-20 sm:w-16 sm:h-22 rounded-xl overflow-hidden border border-slate-300 hover:border-indigo-500 hover:ring-2 hover:ring-indigo-400/40 shadow-xs transition-all shrink-0 bg-slate-900"
                              >
                                <img
                                  src={sp.photoUrl}
                                  alt={sp.caption}
                                  className="h-full w-full object-cover group-hover/btn:scale-105 transition-transform"
                                />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/btn:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openLightboxAtPhoto(sp.photoUrl)}
                                      className="p-1 rounded bg-black/70 hover:bg-black text-white hover:text-indigo-300 transition-colors cursor-pointer"
                                      title="Perbesar Foto (Zoom)"
                                    >
                                      <Maximize2 className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleOpenEditPhoto(sp, e)}
                                      className="p-1 rounded bg-black/70 hover:bg-black text-white hover:text-amber-300 transition-colors cursor-pointer"
                                      title="Ganti / Edit Foto Bukti"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDeletePhoto(sp, e)}
                                      className="p-1 rounded bg-black/70 hover:bg-black text-white hover:text-rose-300 transition-colors cursor-pointer"
                                      title="Hapus Foto Bukti"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                  <span className="text-[8px] text-white/90 font-mono px-1 truncate max-w-full">
                                    {sp.operatorName?.split(' ')[0] || 'Staff'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="pl-10 text-[10px] text-slate-400 flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-1.5">
                            <Camera className="h-3 w-3 text-slate-400" />
                            <span>Belum ada bukti fisik diunggah</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenRetroactiveUpload(st.key)}
                            className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <Plus className="h-2.5 w-2.5" />
                            <span>+ Unggah Bukti Sekarang</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Galeri Foto Bukti Pengerjaan Workshop */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-5 w-5 text-amber-500" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Foto Bukti Pengerjaan Produksi ({allPhotos.length} Foto)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Tampil di live tracking konsumen (Diambil dari Estafet Divisi)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPhoto(null);
                      setUploadStage(currentOrder?.productionStatus || 'WAITING_DP');
                      setIsUploadModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs transition-all cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Unggah Foto Bukti</span>
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>SOP Rantai Estafet</span>
                  </div>
                </div>
              </div>

              {allPhotos && allPhotos.length > 0 ? (
                <div className="space-y-3">
                  {allPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="group flex gap-3 p-2.5 rounded-2xl border border-slate-200 hover:border-indigo-400 bg-slate-50/70 hover:bg-white transition-all shadow-2xs"
                    >
                      <div 
                        onClick={() => openLightboxAtPhoto(photo.photoUrl)}
                        className="h-20 w-24 rounded-xl overflow-hidden bg-slate-900 shrink-0 relative cursor-pointer"
                      >
                        <img
                          src={photo.photoUrl}
                          alt={photo.stageLabel}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-transparent transition-colors flex items-center justify-center">
                          <Maximize2 className="h-4 w-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                      <div className="flex-1 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.2 rounded text-[10px]">
                            {photo.stageLabel}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => handleOpenEditPhoto(photo, e)}
                              className="p-1 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              title="Edit / Ganti Foto Ini"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeletePhoto(photo, e)}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Hapus Foto Ini"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-slate-700 text-[11px] font-medium line-clamp-2">
                          {photo.caption}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                          <span>Petugas: <b>{photo.operatorName}</b></span>
                          <span className="font-mono text-slate-400">{formatTrackingDisplayTimestamp(photo.timestamp)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center space-y-2">
                  <Camera className="h-7 w-7 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Belum Ada Foto Bukti</p>
                  <p className="text-[11px] text-slate-500">
                    Foto dokumentasi pengerjaan otomatis tampil di sini setiap kali tim divisi mengunggah foto bukti wajib saat meneruskan estafet order atau melalui tombol Unggah Foto Bukti.
                  </p>
                </div>
              )}
            </div>

            {/* Visual Mockup Preview */}
            {currentOrder.mockupUrl && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">Visual Mockup Desain:</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {currentOrder.designStatus === 'APPROVED' ? 'Telah Di-ACC Klien' : 'Menunggu Approval'}
                  </span>
                </div>
                <div className="h-48 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center">
                  <img
                    src={currentOrder.mockupUrl}
                    alt="Mockup"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* LIGHTBOX MODAL INTERAKTIF: PAN & ZOOM */}
      <ImageLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photo={lightboxPhotos[lightboxIndex] || null}
        photos={lightboxPhotos}
        currentIndex={lightboxIndex}
        onNavigate={(idx) => setLightboxIndex(idx)}
      />

      {/* Modal Unggah / Edit Foto Bukti Langsung dari Tracking */}
      {currentOrder && (
        <TrackingPhotoUploadModal
          isOpen={isUploadModalOpen}
          onClose={() => {
            setIsUploadModalOpen(false);
            setEditingPhoto(null);
          }}
          order={currentOrder}
          initialStage={uploadStage}
          editingPhoto={editingPhoto}
          onPhotoUploaded={(newPhoto) => {
            if (onAddProgressPhoto && currentOrder) {
              onAddProgressPhoto(currentOrder.id, newPhoto);
            }
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
};
