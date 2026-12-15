'use client';

import React, { useState } from 'react';
import { 
  CreditCard, 
  Palette, 
  ShoppingCart, 
  Scissors, 
  Paintbrush, 
  Shirt, 
  CheckCheck, 
  Truck, 
  BellRing, 
  ArrowRight, 
  Clock, 
  FileText, 
  Printer, 
  MessageSquare, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ExternalLink,
  ChevronRight,
  Scan,
  PackageCheck,
  Send,
  Camera,
  Upload,
  X,
  Maximize2,
  Copy,
  Download
} from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { UserRole, WorkflowStage } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { WhatsAppTemplates, createWhatsAppDirectLink } from '@/lib/whatsapp';
import { updateOrderMockup } from '@/actions/orders';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadDataUrlToServer } from '@/lib/uploadService';

interface DepartmentActionCommandCenterProps {
  orders: MockOrder[];
  currentRole: UserRole;
  onAdvanceRelay: (orderId: string, nextStage: WorkflowStage, notice: string) => void;
  onViewInvoice: (order: MockOrder) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner?: (orderId?: string) => void;
}

// Suara notifikasi estafet dikelola terpusat oleh MobileNotificationCenter agar tidak dobel
function playChimeSound() {
  // Didelegasikan ke event terpusat armey_mobile_relay_notification
}

export const DepartmentActionCommandCenter: React.FC<DepartmentActionCommandCenterProps> = ({
  orders,
  currentRole,
  onAdvanceRelay,
  onViewInvoice,
  onViewSpk,
  onOpenBarcodeScanner,
}) => {
  const [notificationToast, setNotificationToast] = useState<{
    title: string;
    description: string;
    nextDept: string;
  } | null>(null);

  const [shippingResiInput, setShippingResiInput] = useState<{ [orderId: string]: string }>({});
  const [shippingCourierInput, setShippingCourierInput] = useState<{ [orderId: string]: string }>({});

  const [activeLogoPreview, setActiveLogoPreview] = useState<{ url: string; title: string; downloadName?: string } | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  const canSeeInvoice = ['owner', 'admin', 'marketing'].includes(currentRole);

  const handleDownloadPlacementLogo = (fileUrl: string, spkNumber: string, positionLabel: string, originalFileName?: string) => {
    const ext = originalFileName?.split('.').pop()?.toLowerCase() || 'png';
    const safePosition = positionLabel.replace(/[^a-zA-Z0-9]/g, '_');
    const safeSpk = spkNumber.replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `PO_${safeSpk}_${safePosition}_ARMEY.${ext}`;
    
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Upload mockup oleh tim desain dengan kompresi cepat (<100ms)
  const handleMockupUpload = async (orderId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // 1. Kompresi kilat di browser
      const compressedDataUrl = await compressImageClient(file, 1200, 1600, 0.85);
      let finalMockupUrl = compressedDataUrl;

      // 2. Upload ke media server di latar belakang
      uploadDataUrlToServer(compressedDataUrl, file.name || `mockup_${Date.now()}.png`, 'designs')
        .then((res) => {
          if (res && res.success && res.url) {
            const stored = localStorage.getItem('armey_orders_status_override');
            const map = stored ? JSON.parse(stored) : {};
            if (map[orderId]) {
              map[orderId].mockupUrl = res.url;
              localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
              window.dispatchEvent(new Event('storage'));
            }
          }
        })
        .catch(() => {});

      const stored = localStorage.getItem('armey_orders_status_override');
      const map = stored ? JSON.parse(stored) : {};
      const targetOrder = orders.find(o => o.id === orderId || o.spkNumber === orderId);
      const isPastDesign = targetOrder && ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(targetOrder.productionStatus);
      const isAlreadyAcc = Boolean(targetOrder && (targetOrder.isCustomerAcc || targetOrder.spkApprovalStatus === 'APPROVED' || targetOrder.spkApprovedAt || isPastDesign));
      const isRevision = Boolean(targetOrder && (targetOrder.designStatus === 'REVISION' || targetOrder.spkApprovalStatus === 'REVISION_REQUESTED'));

      map[orderId] = {
        ...(map[orderId] || {}),
        mockupUrl: finalMockupUrl,
        designStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : 'WAITING_APPROVAL',
        currentDepartmentNotice: (isAlreadyAcc && !isRevision)
          ? '🎨 Mockup telah diperbarui oleh Tim Desain. Status pesanan tetap ACC resmi dan berada di antrean produksi.'
          : '🎨 Mockup telah diperbarui oleh Tim Desain. Menunggu persetujuan (ACC) dari konsumen via link tracking.',
      };
      localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      window.dispatchEvent(new Event('storage'));
      alert('Mockup visual berhasil di-upload! Link approval kini siap dikirimkan ke konsumen.');
    } catch (err) {
      console.error(err);
    }
  };

  // Salin link tracking / approval konsumen
  const handleCopyApprovalLink = (orderId: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.alhijaz-management-system.com';
    const link = `${origin}/track/${orderId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link);
      setCopiedOrderId(orderId);
      setTimeout(() => setCopiedOrderId(null), 2500);
    } else {
      prompt('Salin link tracking ini:', link);
    }
  };

  // Filter tugas aktif yang relevan untuk role yang sedang dipilih
  const getTasksForRole = () => {
    return orders.filter((o) => {
      if (o.productionStatus === 'COMPLETED') return false;
      if (currentRole === 'owner' || currentRole === 'admin') return true;
      if (currentRole === 'marketing') {
        return o.productionStatus === 'WAITING_DP' || o.productionStatus === 'WAITING_FINAL_PAYMENT';
      }
      if (currentRole === 'desain') {
        return o.productionStatus === 'WAITING_DESIGN';
      }
      if (currentRole === 'purchasing' || currentRole === 'shipping') {
        return ['WAITING_PURCHASING', 'WAITING_SHIPPING'].includes(o.productionStatus);
      }
      if (currentRole === 'produksi') {
        return ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus);
      }
      if (currentRole === 'potong') {
        return o.productionStatus === 'CUTTING';
      }
      if (currentRole === 'sablon' || currentRole === 'bordir') {
        return o.productionStatus === 'APPLICATION';
      }
      if (currentRole === 'jahit') {
        return o.productionStatus === 'SEWING';
      }
      if (currentRole === 'finishing') {
        return o.productionStatus === 'QC_PACKING';
      }
      return false;
    });
  };

  const actionableTasks = getTasksForRole();

  // Eksekusi perpindahan estafet dan kirim notifikasi ke divisi berikutnya
  const handlePassBaton = (
    order: MockOrder, 
    nextStage: WorkflowStage, 
    fromDept: string, 
    toDept: string, 
    notice: string
  ) => {
    playChimeSound();
    onAdvanceRelay(order.id, nextStage, notice);

    setNotificationToast({
      title: `Estafet Berhasil Diteruskan! 🎯`,
      description: `Pesanan ${order.spkNumber} (${order.customerName}) telah diserahkan dari [${fromDept}] ke [${toDept}].`,
      nextDept: toDept,
    });

    setTimeout(() => {
      setNotificationToast(null);
    }, 7000);
  };

  // Kirim WhatsApp Sesuai Milestone
  const handleSendWA = (order: MockOrder, type: 'DP' | 'MOCKUP' | 'PELUNASAN' | 'SHIPPED') => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.alhijaz-management-system.com';
    const trackingUrl = `${origin}/track/${order.id}`;
    let message = '';

    if (type === 'DP') {
      message = WhatsAppTemplates.quotationCreated({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.quotationNumber,
        totalPrice: order.totalPrice,
        dpAmount: order.dpAmount,
        trackingUrl,
      });
    } else if (type === 'MOCKUP') {
      if (order.designStatus === 'REVISION') {
        message = `Halo Kak *${order.customerName}*,\n\nTim Desain *AL HIJAZ GARMENT* telah memperbarui mockup visual untuk pesanan *${order.spkNumber}* sesuai permintaan revisi Kakak:\n\nCatatan Revisi Terakomodir: "${order.revisionNotes || '-'}"\n\nSilakan cek hasil revisi dan lakukan persetujuan (ACC Desain) langsung melalui tautan resmi ini:\n🔗 ${trackingUrl}\n\n*Penting:* Produksi & pengadaan bahan hanya akan diproses setelah Kakak menyetujui (ACC) desain di tautan di atas.\n\nTerima kasih! 🙏✨`;
      } else {
        message = WhatsAppTemplates.mockupReadyForApproval({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderNumber: order.spkNumber,
          trackingUrl,
        });
      }
    } else if (type === 'PELUNASAN') {
      message = WhatsAppTemplates.readyToShip({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        remainingAmount: order.remainingAmount,
        trackingUrl,
      });
    } else if (type === 'SHIPPED') {
      // SOP Wewenang: Hanya Admin & Owner yang berhak kirim notifikasi resi ke konsumen via WhatsApp
      if (currentRole !== 'admin' && currentRole !== 'owner') {
        alert(`⛔ Wewenang Terbatas: Pengiriman notifikasi nomor resi ke konsumen hanya berhak dilakukan oleh Admin atau Owner.\n\nDivisi ${currentRole.toUpperCase()} tidak berhak mengirimkan notifikasi resi.`);
        return;
      }
      const resi = shippingResiInput[order.id] || order.trackingNumber || 'AL HIJAZ-EXPRESS-01';
      const courier = shippingCourierInput[order.id] || order.courier || 'J&T Cargo';
      message = WhatsAppTemplates.orderShipped({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        courier,
        trackingNumber: resi,
        trackingUrl,
      });
    }

    const waLink = createWhatsAppDirectLink(order.customerPhone, message);
    window.open(waLink, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Toast Notifikasi Estafet Lintas Divisi */}
      {notificationToast && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 p-4 text-white shadow-xl shadow-emerald-500/10 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-3 duration-300">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 font-black shrink-0 shadow-md">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-emerald-400">
                {notificationToast.title}
              </p>
              <p className="text-sm font-semibold text-slate-100">
                {notificationToast.description}
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                🔔 Perintah tindakan kini otomatis aktif di Dashboard Divisi: <b>{notificationToast.nextDept}</b>
              </p>
            </div>
          </div>
          <button
            onClick={() => setNotificationToast(null)}
            className="rounded-lg px-3 py-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Header Pusat Perintah Divisi */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
              <BellRing className="h-3.5 w-3.5 text-purple-400" />
              Pusat Perintah & Notifikasi Alur Estafet Otomatis
            </span>
          </div>
          <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
            {actionableTasks.length > 0 
              ? `${actionableTasks.length} Perintah Tugas Menunggu Tindakan Divisi ${(currentRole === 'purchasing' || currentRole === 'shipping') ? 'PURCHASING & SHIPPING' : currentRole.toUpperCase()}`
              : `Semua Perintah Divisi ${(currentRole === 'purchasing' || currentRole === 'shipping') ? 'PURCHASING & SHIPPING' : currentRole.toUpperCase()} Sudah Selesai`}
          </h2>
          <p className="text-xs text-slate-400">
            Setiap tindakan yang Anda selesaikan di sini otomatis mengirim notifikasi & perintah tugas ke divisi berikutnya.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300">
            Divisi: <b className="text-white">{(currentRole === 'purchasing' || currentRole === 'shipping') ? 'Purchasing & Shipping' : currentRole.toUpperCase()}</b>
          </span>
        </div>
      </div>

      {/* Daftar Kartu Perintah Tindakan Aktif */}
      {actionableTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mx-auto">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="font-bold text-slate-800 text-sm">
            Antrean Tugas Bersih untuk Divisi {(currentRole === 'purchasing' || currentRole === 'shipping') ? 'PURCHASING & SHIPPING' : currentRole.toUpperCase()}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tidak ada pesanan yang memerlukan tindakan dari divisi Anda saat ini. Ketika alur sebelumnya menyelesaikan tugasnya, perintah baru akan otomatis muncul di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {actionableTasks.map((order) => {
            const status = order.productionStatus;

            return (
              <div 
                key={order.id}
                className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                {/* Baris 1: Header Perintah Spesifik */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    {/* Badge Icon Perintah (Clean Uniform Brand Style) */}
                    <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200/80 shrink-0 shadow-2xs">
                      {status === 'WAITING_DP' && <CreditCard className="h-5 w-5" />}
                      {status === 'WAITING_DESIGN' && <Palette className="h-5 w-5" />}
                      {status === 'WAITING_PURCHASING' && <ShoppingCart className="h-5 w-5" />}
                      {status === 'CUTTING' && <Scissors className="h-5 w-5" />}
                      {status === 'APPLICATION' && <Paintbrush className="h-5 w-5" />}
                      {status === 'SEWING' && <Shirt className="h-5 w-5" />}
                      {status === 'QC_PACKING' && <CheckCheck className="h-5 w-5" />}
                      {status === 'WAITING_FINAL_PAYMENT' && <CreditCard className="h-5 w-5" />}
                      {status === 'WAITING_SHIPPING' && <Truck className="h-5 w-5" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black font-mono bg-slate-100 text-slate-900 px-2 py-0.5 rounded border border-slate-200">
                          {order.spkNumber}
                        </span>
                        <span className="text-xs font-bold text-slate-500 font-mono">
                          {order.quotationNumber}
                        </span>
                      </div>
                      <h3 className="text-sm md:text-base font-black text-slate-950 mt-0.5">
                        {status === 'WAITING_DP' && 'PERINTAH KEUANGAN: Buat Invoice DP & Tagih 50% ke Klien'}
                        {status === 'WAITING_DESIGN' && 'NOTIFIKASI TUGAS DESAIN: DP 50% Telah Dibayar, Buat Mockup Visual!'}
                        {status === 'WAITING_PURCHASING' && 'PERINTAH BELANJA: Desain Di-ACC, Segera Beli Bahan Baku Kain & Aksesoris!'}
                        {status === 'CUTTING' && 'PERINTAH MEJA POTONG: Bahan Baku Siap, Potong Kain Sesuai Matrix Ukuran!'}
                        {status === 'APPLICATION' && 'PERINTAH SABLON/BORDIR: Pola Potong Siap, Cetak Grafis Sesuai Mockup!'}
                        {status === 'SEWING' && 'PERINTAH OPERATOR JAHIT: Pola Siap, Jahit & Rakit Menjadi Pakaian Jadi!'}
                        {status === 'QC_PACKING' && 'PERINTAH FINISHING: Periksa Kualitas Jahitan & Packaging Plastik!'}
                        {status === 'WAITING_FINAL_PAYMENT' && 'PERINTAH KEUANGAN: Produksi Selesai, Terbitkan Invoice Pelunasan!'}
                        {status === 'WAITING_SHIPPING' && 'PERINTAH PENGIRIMAN: Pesanan Sudah Lunas, Kirim ke Ekspedisi & Input Resi!'}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                      <Clock className="h-3.5 w-3.5" />
                      Deadline: {order.deadline}
                    </span>
                  </div>
                </div>

                {/* Baris 2: Ringkasan Produk & Mockup */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Mockup Thumbnail */}
                  <div className="md:col-span-3 flex items-center gap-3">
                    {order.mockupUrl ? (
                      <div className="h-20 w-20 rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shrink-0">
                        <img 
                          src={order.mockupUrl} 
                          alt="Mockup" 
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-20 w-20 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 border border-dashed border-slate-300 shrink-0">
                        <Palette className="h-6 w-6" />
                      </div>
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-black text-slate-900">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{order.organization || 'Pribadi'}</p>
                      <p className="text-[11px] font-mono text-slate-600">{order.customerPhone}</p>
                      <span className="inline-block text-[10px] font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200">
                        Total {order.totalQty} Pcs
                      </span>
                    </div>
                  </div>

                  {/* Spesifikasi Teknis Konveksi */}
                  <div className="md:col-span-5 bg-slate-50/80 rounded-xl p-3 border border-slate-200/80 space-y-1.5 text-xs text-slate-700">
                    {(() => {
                      const items = getOrderItems(order);
                      if (items.length > 1) {
                        return (
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">
                              Daftar {items.length} Model Pakaian:
                            </span>
                            <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                              {items.map((it, idx) => (
                                <div key={it.id || idx} className="p-1.5 rounded-lg bg-white border border-slate-200 text-[11px] space-y-0.5">
                                  <div className="flex justify-between font-bold text-slate-900">
                                    <span>#{idx + 1} {it.productType}</span>
                                    <span className="text-purple-700 font-bold font-mono">{it.totalQty || it.quantity} pcs</span>
                                  </div>
                                  <p className="text-[10px] text-slate-600">
                                    {it.fabricType} ({it.fabricColor || 'Standar'}) • {it.applicationType}
                                  </p>
                                  <div className="flex flex-wrap gap-1 pt-0.5">
                                    {it.sizes?.map((s) => (
                                      <span key={s.size} className="text-[9px] bg-slate-100 px-1 rounded font-bold text-slate-700">
                                        {s.size}:{s.qty}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Produk:</span>
                            <span className="font-bold text-slate-900">{order.productType}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Bahan Baku:</span>
                            <span className="font-semibold text-slate-900">{order.fabricType} ({order.fabricColor})</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Model Lengan:</span>
                            <span className="font-semibold text-indigo-700">
                              {order.sleeveType === 'LONG' ? 'Lengan Panjang (+10k)' : 'Lengan Pendek'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Aplikasi:</span>
                            <span className="font-semibold text-purple-700 truncate max-w-[200px]">{order.applicationType}</span>
                          </div>
                          {/* Matrix Ukuran */}
                          <div className="flex flex-wrap gap-1 pt-1">
                            {order.sizes.map((s) => (
                              <span key={s.size} className="text-[10px] font-bold bg-white text-slate-700 px-1.5 py-0.2 rounded border border-slate-200">
                                {s.size}: {s.qty}
                              </span>
                            ))}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Status Finansial & Instruksi Saat Ini */}
                  <div className="md:col-span-4 space-y-2">
                    {canSeeInvoice ? (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-600 font-medium">Total Nilai Order:</span>
                          <span className="font-mono font-black text-slate-900">{formatRupiah(order.totalPrice)}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] mt-0.5">
                          <span className="text-emerald-700 font-bold">DP (50%): {formatRupiah(order.dpAmount)}</span>
                          <span className="text-amber-800 font-semibold">Sisa: {formatRupiah(order.remainingAmount)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-500 italic">
                        🔒 Rincian finansial & harga hanya dapat diakses oleh Finance & Marketing.
                      </div>
                    )}

                    <div className="text-[11px] text-indigo-900 bg-indigo-50/70 border border-indigo-100 rounded-xl p-2 font-medium">
                      📌 <b>Instruksi Alur:</b> {order.currentDepartmentNotice || 'Silakan selesaikan tindakan untuk meneruskan ke divisi berikutnya.'}
                    </div>
                  </div>
                </div>

                {/* Baris Tambahan: DOKUMEN REFERENSI & KEBUTUHAN DESAIN KONSUMEN (Khusus Tahap Desain atau jika ada data desain) */}
                {(status === 'WAITING_DESIGN' || order.designPlacements || order.designReferenceType) && (
                  <div className="rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50/70 via-indigo-50/40 to-slate-50 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-200/80 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-purple-600 text-white shadow-xs">
                          <Palette className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-2">
                            Dokumen Referensi & Kebutuhan Desain Konsumen
                            {order.designReferenceType && (
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                order.designReferenceType === 'FIXED_DESIGN' 
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                                  : 'bg-amber-100 text-amber-800 border border-amber-300'
                              }`}>
                                {order.designReferenceType === 'FIXED_DESIGN' ? '🎯 Desain Sudah Fix' : '🏷️ Estimasi Desain & Harga'}
                              </span>
                            )}
                          </h4>
                          <p className="text-[11px] text-purple-800 font-medium">
                            Dipakai tim desainer untuk membaca kebutuhan grafis klien & membuat visual mockup akurat.
                          </p>
                        </div>
                      </div>

                      {/* Tombol Upload Mockup oleh Tim Desain */}
                      <label className="cursor-pointer flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 px-3 py-1.5 text-xs font-black text-white shadow-xs active:scale-95 transition-all shrink-0">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{order.mockupUrl ? 'Ganti Mockup Jadi' : 'Upload Mockup Jadi'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleMockupUpload(order.id, e)}
                        />
                      </label>
                    </div>

                    {/* Status ACC Desain & Catatan Revisi */}
                    {order.designStatus === 'REVISION' && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 flex items-start gap-2.5 text-rose-900 animate-in fade-in">
                        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                        <div className="text-xs space-y-0.5">
                          <p className="font-black text-rose-950">PERMINTAAN REVISI DARI KONSUMEN:</p>
                          <p className="font-semibold text-rose-800">"{order.revisionNotes || 'Harap perbaiki mockup sesuai arahan konsumen.'}"</p>
                          <p className="text-[11px] text-rose-700">Silakan perbaiki mockup di aplikasi grafis, lalu klik tombol "Upload Mockup Jadi" di atas dan kirim ulang link approval ke konsumen.</p>
                        </div>
                      </div>
                    )}

                    {order.designStatus === 'APPROVED' && (
                      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 flex items-center gap-2 text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <p className="text-xs font-bold">
                          ✅ Mockup telah disetujui (ACC) mandiri oleh konsumen via portal tracking!
                        </p>
                      </div>
                    )}

                    {/* Grid Titik Peletakan Logo & Detail Bahan */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
                      {[
                        { label: 'Dada Kiri', data: order.designPlacements?.chestLeft },
                        { label: 'Dada Kanan', data: order.designPlacements?.chestRight },
                        { label: 'Lengan Kiri', data: order.designPlacements?.sleeveLeft },
                        { label: 'Lengan Kanan', data: order.designPlacements?.sleeveRight },
                        { label: 'Punggung / Belakang', data: order.designPlacements?.back },
                      ].map((item, idx) => {
                        const hasData = item.data && (item.data.enabled || item.data.description || item.data.fileUrl);
                        const ext = item.data?.fileName?.split('.').pop()?.toLowerCase() || 'png';
                        const safePos = item.label.replace(/[^a-zA-Z0-9]/g, '_');
                        const safeSpk = order.spkNumber.replace(/[^a-zA-Z0-9]/g, '_');
                        const poFilename = `PO_${safeSpk}_${safePos}_ARMEY.${ext}`;

                        return (
                          <div 
                            key={idx} 
                            className={`rounded-xl border p-2.5 flex flex-col justify-between text-xs space-y-2 ${
                              hasData ? 'bg-white border-purple-200 shadow-2xs' : 'bg-slate-50/60 border-slate-200 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-black text-slate-800 text-[11px]">{item.label}</span>
                              {hasData ? (
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-purple-100 text-purple-800">
                                  {item.data?.type || 'Grafis'}
                                </span>
                              ) : (
                                <span className="text-[9px] text-slate-400">Kosong</span>
                              )}
                            </div>

                            {hasData ? (
                              <>
                                {/* Thumbnail Preview Gambar Grafis / Logo */}
                                {item.data?.fileUrl ? (
                                  <div 
                                    onClick={() => setActiveLogoPreview({ 
                                      url: item.data!.fileUrl!, 
                                      title: `PO: ${order.spkNumber} • Posisi: ${item.label}`,
                                      downloadName: poFilename
                                    })}
                                    className="relative group cursor-pointer h-20 w-full rounded-lg overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center transition-all hover:ring-2 hover:ring-purple-400"
                                    title="Klik untuk memperbesar gambar"
                                  >
                                    <img 
                                      src={item.data.fileUrl} 
                                      alt={item.label}
                                      className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform" 
                                    />
                                    <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-white">
                                      <Maximize2 className="h-3.5 w-3.5 text-white" />
                                      <span className="text-[10px] font-bold">Zoom</span>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="h-14 w-full rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 border border-dashed border-slate-200 text-[10px] italic">
                                    Tanpa File Gambar
                                  </div>
                                )}

                                <p className="text-[10px] text-slate-600 line-clamp-2 italic">
                                  {item.data?.description || 'Tidak ada catatan khusus'}
                                </p>

                                {item.data?.fileUrl ? (
                                  <div className="pt-1 flex flex-col gap-1 border-t border-slate-100">
                                    <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono">
                                      <span className="truncate max-w-[85px]" title={item.data.fileName || 'logo'}>
                                        {item.data.fileName || 'logo.png'}
                                      </span>
                                      <span className="font-bold text-indigo-700 bg-indigo-50 px-1 py-0.2 rounded text-[8px]">
                                        PO: {order.spkNumber}
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setActiveLogoPreview({ 
                                          url: item.data!.fileUrl!, 
                                          title: `PO: ${order.spkNumber} • Posisi: ${item.label}`,
                                          downloadName: poFilename
                                        })}
                                        className="flex items-center justify-center gap-1 text-[10px] font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-1.5 py-1 rounded-lg transition-colors cursor-pointer"
                                      >
                                        <Maximize2 className="h-3 w-3" />
                                        <span>Lihat</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadPlacementLogo(item.data!.fileUrl!, order.spkNumber, item.label, item.data?.fileName)}
                                        className="flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-1 rounded-lg transition-colors cursor-pointer"
                                        title={`Unduh file dengan format nama: ${poFilename}`}
                                      >
                                        <Download className="h-3 w-3" />
                                        <span>Unduh PO</span>
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-[9px] text-slate-400 italic">Tanpa file upload</span>
                                )}
                              </>
                            ) : (
                              <p className="text-[10px] text-slate-400">Tidak ada penempatan</p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Rincian Kode Warna Kain & Aksesoris Tambahan */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-700">
                      <span className="font-bold text-slate-600">Kode Warna:</span>
                      <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-[11px]">
                        Utama: <b>{order.fabricColor || '-'}</b>
                      </span>
                      {order.fabricColorComb1 && (
                        <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-[11px]">
                          Kombinasi 1: <b>{order.fabricColorComb1}</b>
                        </span>
                      )}
                      {order.fabricColorComb2 && (
                        <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-[11px]">
                          Kombinasi 2: <b>{order.fabricColorComb2}</b>
                        </span>
                      )}
                      {order.liningColor && (
                        <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-[11px]">
                          Furing: <b>{order.liningColor}</b>
                        </span>
                      )}
                      {order.accessories && order.accessories.length > 0 && (
                        <span className="bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg text-[11px] text-amber-900">
                          Aksesoris: <b>{order.accessories.join(', ')}</b>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Baris 3: Tombol Aksi Langsung Interaktif per Tahap */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  {/* Tombol Dokumen Pendukung (Invoice / SPK) */}
                  <div className="flex items-center gap-2">
                    {/* Tombol Cetak SPK A4 (Dapat diakses SEMUA divisi) */}
                    <button
                      onClick={() => onViewSpk(order)}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 px-3 py-1.5 text-xs font-black text-slate-950 transition-colors shadow-xs"
                      title="Download / Print SPK Workshop Format A4"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Download / Print SPK</span>
                    </button>

                    {/* Tombol Cetak Invoice A4 (Khusus Finance & Marketing) */}
                    {canSeeInvoice && (
                      <button
                        onClick={() => onViewInvoice(order)}
                        className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-800 transition-colors"
                        title="Download / Print Invoice Format A4"
                      >
                        <FileText className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Invoice A4</span>
                      </button>
                    )}

                    {/* Link Live Tracking Customer & Foto Progres */}
                    <a
                      href={`/track/${order.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-900 transition-colors shadow-2xs"
                      title="Buka Live Tracking Konsumen & Foto Bukti Pengerjaan"
                    >
                      <Camera className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Tracking & Foto ({order.progressPhotos?.length || 0})</span>
                      <ExternalLink className="h-3 w-3 text-indigo-500" />
                    </a>
                  </div>

                  {/* Tombol Oper Estafet ke Divisi Berikutnya */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* 1. AKSI TAHAP WAITING_DP (MARKETING / KEUANGAN) */}
                    {status === 'WAITING_DP' && (
                      <>
                        <button
                          onClick={() => handleSendWA(order, 'DP')}
                          className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 transition-colors"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Kirim Tagihan WA</span>
                        </button>
                        <button
                          onClick={() => 
                            handlePassBaton(
                              order,
                              'WAITING_DESIGN',
                              'Marketing / Keuangan',
                              'Tim Desain',
                              'Tugas Tim Desain: Buat visual mockup & kirim link approval ke klien.'
                            )
                          }
                          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Verifikasi DP Masuk → Teruskan ke Tim Desain</span>
                          <ArrowRight className="h-4 w-4 ml-1" />
                        </button>
                      </>
                    )}

                    {/* 2. AKSI TAHAP WAITING_DESIGN (TIM DESAIN: ACC WAJIB OLEH KONSUMEN SENDIRI VIA LINK) */}
                    {status === 'WAITING_DESIGN' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {order.designStatus === 'APPROVED' ? (
                          <span className="flex items-center gap-1.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 px-3 py-1.5 text-xs font-bold">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            <span>Desain Sudah Di-ACC Konsumen (Otomatis ke Purchasing)</span>
                          </span>
                        ) : order.designStatus === 'REVISION' ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 px-3 py-1.5 text-xs font-bold">
                              <AlertCircle className="h-4 w-4 text-rose-600" />
                              <span>Revisi Diminta Konsumen</span>
                            </span>
                            <button
                              onClick={() => handleSendWA(order, 'MOCKUP')}
                              className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-100 hover:bg-rose-200 px-3 py-1.5 text-xs font-black text-rose-900 transition-colors shadow-xs"
                              title="Kirim pemberitahuan mockup revisi ke WA konsumen"
                            >
                              <Send className="h-3.5 w-3.5 text-rose-700" />
                              <span>Kirim Ulang Revisi via WA</span>
                            </button>
                            <button
                              onClick={() => handleCopyApprovalLink(order.id)}
                              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>{copiedOrderId === order.id ? 'Tersalin!' : 'Salin Link ACC'}</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 px-3 py-1.5 text-xs font-bold">
                              <Clock className="h-4 w-4 text-amber-600" />
                              <span>Menunggu ACC Mandiri oleh Konsumen</span>
                            </span>
                            <button
                              onClick={() => handleSendWA(order, 'MOCKUP')}
                              className="flex items-center gap-1.5 rounded-xl border border-purple-300 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 text-xs font-bold text-purple-800 transition-colors shadow-xs"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-purple-600" />
                              <span>Kirim Link Approval via WA</span>
                            </button>
                            <button
                              onClick={() => handleCopyApprovalLink(order.id)}
                              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>{copiedOrderId === order.id ? 'Tersalin!' : 'Salin Link'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. AKSI TAHAP WAITING_PURCHASING (PURCHASING) */}
                    {status === 'WAITING_PURCHASING' && (
                      <>
                        {onOpenBarcodeScanner && (
                          <button
                            onClick={() => onOpenBarcodeScanner(order.id)}
                            className="flex items-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800 transition-colors"
                          >
                            <Scan className="h-3.5 w-3.5 text-blue-600" />
                            <span>Scan Barcode Bahan</span>
                          </button>
                        )}
                        <button
                          onClick={() => 
                            handlePassBaton(
                              order,
                              'CUTTING',
                              'Purchasing & Shipping (Pengadaan Bahan)',
                              'Meja Potong (Cutting)',
                              'Tugas Meja Potong: Potong kain sesuai pola & matrix ukuran SPK.'
                            )
                          }
                          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-blue-600/20 active:scale-95 transition-all"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Bahan Baku Lengkap di Gudang → Serahkan ke Meja Potong</span>
                          <ArrowRight className="h-4 w-4 ml-1" />
                        </button>
                      </>
                    )}

                    {/* 4. AKSI TAHAP CUTTING (PRODUKSI) */}
                    {status === 'CUTTING' && (
                      <button
                        onClick={() => 
                          handlePassBaton(
                            order,
                            'APPLICATION',
                            'Meja Potong (Cutting)',
                            'Sablon & Bordir',
                            'Tugas Sablon & Bordir: Cetak grafis pakaian sesuai mockup desain.'
                          )
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-orange-500/20 active:scale-95 transition-all"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Potong Kain Selesai → Serahkan ke Bagian Sablon/Bordir</span>
                        <ArrowRight className="h-4 w-4 ml-1" />
                      </button>
                    )}

                    {/* 5. AKSI TAHAP APPLICATION (PRODUKSI) */}
                    {status === 'APPLICATION' && (
                      <button
                        onClick={() => 
                          handlePassBaton(
                            order,
                            'SEWING',
                            'Sablon & Bordir',
                            'Operator Jahit (Sewing)',
                            'Tugas Operator Jahit: Gabungkan dan jahit potongan kain menjadi pakaian utuh.'
                          )
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-indigo-600/20 active:scale-95 transition-all"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Sablon & Bordir Selesai → Serahkan ke Operator Jahit</span>
                        <ArrowRight className="h-4 w-4 ml-1" />
                      </button>
                    )}

                    {/* 6. AKSI TAHAP SEWING (PRODUKSI) */}
                    {status === 'SEWING' && (
                      <button
                        onClick={() => 
                          handlePassBaton(
                            order,
                            'QC_PACKING',
                            'Operator Jahit (Sewing)',
                            'Finishing & QC',
                            'Tugas QC: Periksa kerapian jahitan, buang sisa benang & bungkus polybag.'
                          )
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-cyan-600/20 active:scale-95 transition-all"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Jahit Selesai → Serahkan ke QC & Packing</span>
                        <ArrowRight className="h-4 w-4 ml-1" />
                      </button>
                    )}

                    {/* 7. AKSI TAHAP QC_PACKING (PRODUKSI) */}
                    {status === 'QC_PACKING' && (
                      (() => {
                        const isAlreadyPaid = order.paymentStatus === 'PAID' || (order.remainingAmount !== undefined && order.remainingAmount <= 0);
                        if (isAlreadyPaid) {
                          return (
                            <button
                              onClick={() => 
                                handlePassBaton(
                                  order,
                                  'WAITING_SHIPPING',
                                  'Finishing & QC',
                                  'Purchasing & Shipping (Ekspedisi & Pengiriman)',
                                  'Pesanan sudah LUNAS di awal dan telah lolos QC 100%. Tugas Shipping: Packing kardus, tempel label alamat & serahkan ke kurir ekspedisi.'
                                )
                              }
                              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Lolos QC → Langsung ke Shipping (Sudah Lunas)</span>
                              <ArrowRight className="h-4 w-4 ml-1" />
                            </button>
                          );
                        }
                        return (
                          <button
                            onClick={() => 
                              handlePassBaton(
                                order,
                                'WAITING_FINAL_PAYMENT',
                                'Finishing & QC',
                                'Keuangan & Marketing',
                                'Tugas Keuangan: Terbitkan invoice pelunasan sisa tagihan sebelum barang dikirim.'
                              )
                            }
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-teal-600/20 active:scale-95 transition-all"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Lolos QC & Packing Rapi → Teruskan ke Keuangan (Tagih Pelunasan)</span>
                            <ArrowRight className="h-4 w-4 ml-1" />
                          </button>
                        );
                      })()
                    )}

                    {/* 8. AKSI TAHAP WAITING_FINAL_PAYMENT (KEUANGAN / MARKETING) */}
                    {status === 'WAITING_FINAL_PAYMENT' && (
                      <>
                        <button
                          onClick={() => handleSendWA(order, 'PELUNASAN')}
                          className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-800 transition-colors"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-rose-600" />
                          <span>Kirim Tagihan Pelunasan WA</span>
                        </button>
                        <button
                          onClick={() => 
                            handlePassBaton(
                              order,
                              'WAITING_SHIPPING',
                              'Keuangan / Marketing',
                              'Tim Purchasing & Shipping (Logistik & Ekspedisi)',
                              'Tugas Purchasing & Shipping: Cetak surat jalan, bungkus kardus & serahkan ke kurir pengiriman.'
                            )
                          }
                          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-rose-600/20 active:scale-95 transition-all"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Verifikasi Pelunasan Lunas → Teruskan ke Purchasing & Shipping</span>
                          <ArrowRight className="h-4 w-4 ml-1" />
                        </button>
                      </>
                    )}

                    {/* 9. AKSI TAHAP WAITING_SHIPPING (SHIPPING) */}
                    {status === 'WAITING_SHIPPING' && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          placeholder="Nama Kurir (JNE / J&T / Cargo)"
                          value={shippingCourierInput[order.id] || ''}
                          onChange={(e) => setShippingCourierInput({ ...shippingCourierInput, [order.id]: e.target.value })}
                          className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs w-44 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="No. Resi Pengiriman"
                          value={shippingResiInput[order.id] || ''}
                          onChange={(e) => setShippingResiInput({ ...shippingResiInput, [order.id]: e.target.value })}
                          className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs w-40 font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                        {currentRole === 'admin' || currentRole === 'owner' ? (
                          <button
                            onClick={() => handleSendWA(order, 'SHIPPED')}
                            className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 transition-colors cursor-pointer"
                            title="Kirim Info Resi ke WhatsApp Customer"
                          >
                            <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Kirim Resi WA</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                            🔒 Resi WA: Khusus Admin/Owner
                          </span>
                        )}
                        <button
                          onClick={() => 
                            handlePassBaton(
                              order,
                              'COMPLETED',
                              'Tim Purchasing & Shipping (Logistik)',
                              'Semua Divisi & Owner',
                              'Pesanan telah sukses dikirim ke customer dan selesai 100%! 🎉'
                            )
                          }
                          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-4 py-2 text-xs font-black text-white shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
                        >
                          <PackageCheck className="h-4 w-4" />
                          <span>Paket Sudah Diserahkan ke Kurir → Order Selesai 🎉</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Lightbox Preview File Logo Konsumen */}
      {activeLogoPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="relative max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
              <span className="font-bold text-slate-800 text-sm">{activeLogoPreview.title}</span>
              <button
                type="button"
                onClick={() => setActiveLogoPreview(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-200 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-slate-900 min-h-[300px] max-h-[70vh] overflow-auto">
              <img
                src={activeLogoPreview.url}
                alt={activeLogoPreview.title}
                className="max-h-full max-w-full object-contain rounded-lg"
              />
            </div>
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-100">
              <span className="text-xs text-slate-500">Gunakan file ini sebagai acuan pembuatan grafis/vektor oleh Tim Desain.</span>
              <a
                href={activeLogoPreview.url}
                download={activeLogoPreview.downloadName || 'PO_LOGO_ARMEY.png'}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-4 py-2 text-xs font-black text-white shadow-md active:scale-95 transition-all cursor-pointer"
                title={`Unduh file: ${activeLogoPreview.downloadName || 'PO_LOGO_ARMEY.png'}`}
              >
                <Download className="h-4 w-4" />
                <span>Download File ({activeLogoPreview.downloadName ? activeLogoPreview.downloadName.split('_')[1] : 'PO'})</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
