'use client';

import React from 'react';
import { 
  Scissors, 
  Paintbrush, 
  Shirt, 
  CheckCircle2, 
  PackageCheck, 
  Truck, 
  Clock, 
  ChevronRight, 
  MessageSquare, 
  FileText,
  Scan,
  CreditCard,
  Palette,
  ShoppingCart
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, UserRole } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { WhatsAppTemplates, createWhatsAppDirectLink } from '@/lib/whatsapp';

interface KanbanBoardProps {
  orders: MockOrder[];
  currentRole?: UserRole;
  onAdvanceStage: (orderId: string, nextStage: WorkflowStage) => void;
  onOpenBarcodeScanner: (orderId?: string) => void;
  onViewInvoice: (order: MockOrder) => void;
  onViewSpk: (order: MockOrder) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  orders,
  currentRole = 'produksi',
  onAdvanceStage,
  onOpenBarcodeScanner,
  onViewInvoice,
  onViewSpk,
}) => {
  const canSeeInvoice = ['owner', 'admin', 'marketing'].includes(currentRole);

  const columns: { id: WorkflowStage; title: string; dept: string; icon: any; color: string }[] = [
    { id: 'WAITING_DP', title: '1. Tagih DP 50%', dept: 'Marketing / Keuangan', icon: CreditCard, color: 'border-amber-400 bg-amber-50 text-amber-800' },
    { id: 'WAITING_DESIGN', title: '2. Proses Desain', dept: 'Tim Desain', icon: Palette, color: 'border-purple-400 bg-purple-50 text-purple-800' },
    { id: 'WAITING_PURCHASING', title: '3. Belanja Bahan', dept: 'Purchasing', icon: ShoppingCart, color: 'border-blue-400 bg-blue-50 text-blue-800' },
    { id: 'CUTTING', title: '4. Cutting (Potong)', dept: 'Meja Cutting', icon: Scissors, color: 'border-orange-400 bg-orange-50 text-orange-800' },
    { id: 'APPLICATION', title: '5. Sablon / Bordir', dept: 'Sablon & Bordir', icon: Paintbrush, color: 'border-indigo-400 bg-indigo-50 text-indigo-800' },
    { id: 'SEWING', title: '6. Sewing (Jahit)', dept: 'Operator Jahit', icon: Shirt, color: 'border-cyan-400 bg-cyan-50 text-cyan-800' },
    { id: 'QC_PACKING', title: '7. Finishing & QC', dept: 'QC & Packaging', icon: CheckCircle2, color: 'border-teal-400 bg-teal-50 text-teal-800' },
    { id: 'WAITING_FINAL_PAYMENT', title: '8. Tagih Pelunasan', dept: 'Keuangan', icon: CreditCard, color: 'border-rose-400 bg-rose-50 text-rose-800' },
    { id: 'WAITING_SHIPPING', title: '9. Siap Kirim', dept: 'Shipping', icon: PackageCheck, color: 'border-emerald-400 bg-emerald-50 text-emerald-800' },
    { id: 'COMPLETED', title: '10. Selesai', dept: 'Terkirim', icon: Truck, color: 'border-slate-400 bg-slate-100 text-slate-800' },
  ];

  const getNextStage = (current: WorkflowStage): WorkflowStage | null => {
    switch (current) {
      case 'WAITING_DP': return 'WAITING_DESIGN';
      case 'WAITING_DESIGN': return 'WAITING_PURCHASING';
      case 'WAITING_PURCHASING': return 'CUTTING';
      case 'CUTTING': return 'APPLICATION';
      case 'APPLICATION': return 'SEWING';
      case 'SEWING': return 'QC_PACKING';
      case 'QC_PACKING': return 'WAITING_FINAL_PAYMENT';
      case 'WAITING_FINAL_PAYMENT': return 'WAITING_SHIPPING';
      case 'WAITING_SHIPPING': return 'COMPLETED';
      default: return null;
    }
  };

  const getStageNameIndo = (stage: WorkflowStage): string => {
    const col = columns.find((c) => c.id === stage);
    return col ? `${col.title} (${col.dept})` : stage;
  };

  const handleSendWhatsApp = (order: MockOrder) => {
    const trackingUrl = `https://www.alhijaz-management-system.com/track/${order.id}`;
    let msg = '';

    if (order.productionStatus === 'WAITING_FINAL_PAYMENT') {
      msg = WhatsAppTemplates.readyToShip({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        trackingUrl,
        remainingAmount: order.remainingAmount,
      });
    } else {
      msg = WhatsAppTemplates.productionStageUpdate({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        orderNumber: order.spkNumber,
        trackingUrl,
        stageName: getStageNameIndo(order.productionStatus),
        stageNote: order.notes,
      });
    }

    const waLink = createWhatsAppDirectLink(order.customerPhone, msg);
    window.open(waLink, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900">
            Workshop Kanban: Alur Estafet Terpadu (10 Tahap)
          </h2>
          <p className="text-xs text-slate-500">
            {canSeeInvoice
              ? 'Akses Tim Inti: Anda dapat melihat SPK Produksi & Invoice Tagihan Finansial.'
              : 'Akses Workshop (Produksi/Shipping): Anda hanya dapat mencetak dan melihat SPK Teknis.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenBarcodeScanner()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <Scan className="h-4 w-4 text-armey-600" />
            <span>Scan Barcode Bahan</span>
          </button>
        </div>
      </div>

      {/* Kanban Horizontal Scrollable Columns */}
      <div className="flex gap-3 overflow-x-auto pb-4">
        {columns.map((col) => {
          const colOrders = orders.filter((o) => o.productionStatus === col.id);
          const Icon = col.icon;

          return (
            <div
              key={col.id}
              className="flex-shrink-0 w-72 rounded-2xl bg-slate-100/70 border border-slate-200/80 p-3 flex flex-col"
            >
              {/* Column Title Bar */}
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg border ${col.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 block leading-tight">{col.title}</span>
                    <span className="text-[10px] text-slate-500 font-medium block">{col.dept}</span>
                  </div>
                </div>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-700 shadow-2xs border border-slate-200">
                  {colOrders.length}
                </span>
              </div>

              {/* Order Cards */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[calc(100vh-16rem)]">
                {colOrders.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-[11px] text-slate-400">
                    Tidak ada pesanan di tahap ini
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const nextStage = getNextStage(order.productionStatus);
                    return (
                      <div
                        key={order.id}
                        className="group relative rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs hover:shadow-md transition-all space-y-2.5"
                      >
                        {/* Top SPK & Customer */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block font-mono text-[10px] font-bold text-armey-800 bg-armey-50 px-1.5 py-0.5 rounded border border-armey-200/60">
                              {order.spkNumber}
                            </span>
                            <h4 className="text-xs font-bold text-slate-900 mt-1">
                              {order.customerName}
                            </h4>
                            <p className="text-[10px] text-slate-500">
                              {order.organization || 'Personal'}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                            {order.totalQty} pcs
                          </span>
                        </div>

                        {/* Product Spec Details */}
                        <div className="rounded-lg bg-slate-50 p-2 text-[10px] text-slate-600 border border-slate-100 space-y-0.5">
                          <p className="font-semibold text-slate-800 truncate">
                            {order.productType} ({order.sleeveType === 'LONG' ? 'Panjang' : 'Pendek'})
                          </p>
                          <p className="text-slate-500 truncate">
                            Bahan: {order.fabricType} ({order.fabricColor})
                          </p>
                          <p className="text-purple-700 font-medium truncate">
                            Aplikasi: {order.applicationType}
                          </p>
                        </div>

                        {/* Deadline */}
                        <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-100">
                          <span className="flex items-center gap-1 text-slate-500 font-medium">
                            <Clock className="h-3 w-3 text-amber-600" />
                            {order.deadline}
                          </span>
                          {canSeeInvoice ? (
                            <span
                              className={`font-bold px-1.5 py-0.2 rounded ${
                                order.paymentStatus === 'PAID'
                                  ? 'text-emerald-700 bg-emerald-50'
                                  : order.paymentStatus === 'DP_PAID'
                                  ? 'text-indigo-700 bg-indigo-50'
                                  : 'text-amber-700 bg-amber-50'
                              }`}
                            >
                              {order.paymentStatus === 'PAID' ? 'LUNAS' : order.paymentStatus === 'DP_PAID' ? 'DP MASUK' : 'MENUNGGU DP'}
                            </span>
                          ) : (
                            <span className="font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                              SPK ACTIVE
                            </span>
                          )}
                        </div>

                        {/* Interactive Action Buttons */}
                        <div className="flex items-center justify-between gap-1.5 pt-1">
                          <div className="flex items-center gap-1">
                            {/* WhatsApp Notification Button (Hanya Owner/Admin/Marketing) */}
                            {canSeeInvoice && (
                              <button
                                onClick={() => handleSendWhatsApp(order)}
                                className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 border border-emerald-200 transition-colors cursor-pointer"
                                title="Kirim Notifikasi WhatsApp ke Customer"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {/* Download / Cetak SPK Produksi (Bisa diakses siapapun) */}
                            <button
                              onClick={() => onViewSpk(order)}
                              className="rounded-lg px-2 py-1 text-[10px] font-black text-slate-950 bg-amber-400 hover:bg-amber-500 border border-amber-500 transition-colors flex items-center gap-1 shadow-2xs"
                              title="Download / Print SPK Workshop Format A4"
                            >
                              <FileText className="h-3 w-3" />
                              <span>SPK</span>
                            </button>

                            {/* View Invoice (Hanya Owner/Finance/Marketing) */}
                            {canSeeInvoice && (
                              <button
                                onClick={() => onViewInvoice(order)}
                                className="rounded-lg px-2 py-1 text-[10px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                                title="Lihat Invoice Finansial"
                              >
                                Inv
                              </button>
                            )}
                          </div>

                          {/* Advance Next Stage Button */}
                          {nextStage && (
                            <button
                              onClick={() => onAdvanceStage(order.id, nextStage)}
                              className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-armey-800 to-indigo-700 px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs hover:opacity-95 transition-opacity"
                            >
                              <span>Oper</span>
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
