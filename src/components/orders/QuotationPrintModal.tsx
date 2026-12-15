'use client';

import React from 'react';
import { X, Printer, Send, QrCode, ShieldCheck, Download, Share2, FileText, Pencil, Building2, CheckCircle2, UserCheck } from 'lucide-react';
import { MockOrder, getOrderItems } from '@/lib/mockData';
import { formatRupiah, formatDateIndo, sortSizes } from '@/lib/utils';
import { createWhatsAppDirectLink, WhatsAppTemplates } from '@/lib/whatsapp';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { OFFICIAL_SIGNERS } from '@/lib/officialSignatures';
import { UserRole } from '@/lib/types';
import { DirectorSignatureBlock } from '@/components/signatures/DirectorSignatureBlock';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';
import { PenTool } from 'lucide-react';

interface QuotationPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder | null;
  onEditOrder?: (order: MockOrder) => void;
  currentRole?: UserRole;
}

export const QuotationPrintModal: React.FC<QuotationPrintModalProps> = ({
  isOpen,
  onClose,
  order,
  onEditOrder,
  currentRole = 'owner',
}) => {
  if (!isOpen || !order) return null;

  const [signerType, setSignerType] = React.useState<'DIRECTOR' | 'FINANCE'>('DIRECTOR');

  const canManageInvoice = ['owner', 'admin', 'marketing'].includes(currentRole);

  const orderItems = React.useMemo(() => {
    return order ? getOrderItems(order) : [];
  }, [order]);

  const trackingUrl = `https://www.alhijaz-management-system.com/track/${order.id}`;

  const handlePrint = () => {
    const docTitle = `INVOICE_${order.quotationNumber || order.spkNumber}_${order.customerName.replace(/[^a-zA-Z0-9]/g, '_')}_ARMEY_CUSTOM`;
    triggerPrintDocument('printable-quotation', docTitle);
  };

  const handleShareWhatsApp = () => {
    const msg = WhatsAppTemplates.quotationCreated({
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      orderNumber: order.quotationNumber,
      totalPrice: order.totalPrice,
      dpAmount: order.dpAmount,
      trackingUrl,
    });
    const waLink = createWhatsAppDirectLink(order.customerPhone, msg);
    window.open(waLink, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/85 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full">
      <div className="relative w-full max-w-3xl rounded-3xl bg-white shadow-2xl border border-slate-100 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        {/* Top Control Bar (Sticky & Always Visible on Screen, Hidden on Print) */}
        <div className="sticky top-0 z-30 flex items-center justify-between bg-slate-900 px-4 sm:px-6 py-3.5 text-white print:hidden border-b border-slate-800 shadow-md">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-bold text-slate-200">
              Dokumen Resmi Invoice & Quotation &bull; No: {order.quotationNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onEditOrder && canManageInvoice && (
              <button
                type="button"
                onClick={() => onEditOrder(order)}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-3 py-1.5 text-xs font-black text-slate-950 transition-colors shadow-xs cursor-pointer active:scale-95"
                title="Edit Rincian Pesanan & Invoice"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Invoice</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white transition-colors shadow-xs cursor-pointer active:scale-95"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / Unduh PDF (A4)</span>
            </button>
            {canManageInvoice && (
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="hidden sm:flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Kirim WhatsApp</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 rounded-xl bg-slate-800 hover:bg-rose-600 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer border border-slate-700"
            >
              <X className="h-4 w-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Printable Document Body (Presisi Ukuran A4, Clean & Fresh) */}
        <div className="p-8 sm:p-10 space-y-6 text-slate-800 bg-white print:p-0" id="printable-quotation">
          {/* Top Accent Stripe Sesuai Panduan Visual Brand */}
          <div 
            className="h-2 w-full bg-gradient-to-r from-violet-950 via-purple-800 to-indigo-950 -mt-2 mb-2 rounded-full" 
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          />

          {/* Header Brand & Letterhead */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b-2 border-slate-950 pb-5 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-3.5">
                <OfficialKopSuratLogo size="md" />
                <div>
                  <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-slate-950 leading-none">
                    AL <span className="text-[#8B5CF6]">HIJAZ</span>
                  </h1>
                  <p className="text-xs sm:text-[13px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                    AL HIJAZ GARMENT
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 max-w-md leading-relaxed pt-1">
                Kawasan Industri & Workshop Konveksi: Jl. Kp. Baru No. 38, Ujungberung, Kota Bandung 40611
                <br />
                Hotline CS: <b>0821-2563-3154</b> &bull; Web: <b>www.alhijaz-management-system.com</b> &bull; NIB: 1902240098123
              </p>
            </div>

            {/* Document Metadata Box */}
            <div className="rounded-2xl border-2 border-slate-950 p-4 bg-slate-50 text-right min-w-[240px] shadow-xs">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-900 block">
                INVOICE & QUOTATION RESMI
              </span>
              <p className="text-sm font-mono font-black text-indigo-700 mt-0.5">
                {order.quotationNumber}
              </p>
              <div className="text-[11px] text-slate-600 mt-2 space-y-0.5 border-t border-slate-200 pt-1.5">
                <p>No. SPK: <b className="font-mono text-slate-900">{order.spkNumber}</b></p>
                <p>Tanggal: <b>{formatDateIndo(order.orderDate || new Date().toISOString().split('T')[0])}</b></p>
                <p>
                  Status:{' '}
                  <b className={order.paymentStatus === 'PAID' ? 'text-emerald-700' : 'text-amber-700'}>
                    {order.paymentStatus === 'PAID' ? 'LUNAS 100%' : order.paymentStatus === 'DP_PAID' ? 'DP DITERIMA' : 'MENUNGGU DP'}
                  </b>
                </p>
                {order.salesPerson && (
                  <p className="text-[10px] text-slate-500">
                    Sales Rep: <b className="text-indigo-900">{order.salesPerson}</b>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Customer & Technical Specification */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs border-b border-slate-200 pb-5">
            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Ditujukan Kepada (Billed To):
              </span>
              <p className="text-sm font-black text-slate-900">{order.customerName}</p>
              <p className="text-slate-600">Instansi / Komunitas: <b className="text-slate-900">{order.organization || 'Pribadi'}</b></p>
              {order.destinationAddress && (
                <p className="text-slate-600 text-[11px] mt-1 pt-1 border-t border-slate-200">
                  Alamat Kirim: <b>{order.destinationAddress}</b> ({order.destinationRegion || ''})
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-indigo-50/40 p-4 border border-indigo-100 space-y-1 sm:text-right">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider block">
                Target Produksi & Spesifikasi:
              </span>
              <p className="text-slate-800">
                Estimasi Selesai / Deadline: <b className="text-amber-800 font-bold">{order.deadline}</b>
              </p>
              <p className="text-slate-800">
                Model: <b>{order.productType} ({order.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'})</b>
              </p>
              <p className="text-slate-800">
                Kain: <b>{order.fabricType}</b> ({order.fabricColor})
              </p>
              <p className="text-indigo-900 font-bold">
                Aplikasi Sablon / Bordir: <b>{order.applicationType}</b>
              </p>
              <p className="text-slate-600 text-[11px]">
                Cutingan: <b>{order.cuttingType || 'Standar'}</b> &bull; Kancing: <b>{order.buttonType || 'Tanpa Kancing'}</b>
              </p>
            </div>
          </div>

          {/* Matrix Size & Price Breakdown Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider block">
                Rincian Produk, Jumlah Ukuran & Biaya:
              </span>
              {orderItems.length > 1 && (
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                  {orderItems.length} Model Apparel
                </span>
              )}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-black border-b border-slate-200">
                  <tr>
                    <th className="p-3">Deskripsi Item & Spesifikasi</th>
                    <th className="p-3 text-center">Ukuran</th>
                    <th className="p-3 text-center">Jumlah (Qty)</th>
                    <th className="p-3 text-right">Harga Satuan</th>
                    <th className="p-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orderItems.map((item, itIdx) => (
                    <React.Fragment key={item.id || itIdx}>
                      {orderItems.length > 1 && (
                        <tr className="bg-indigo-50/70 font-bold text-indigo-950 border-t-2 border-indigo-200/80">
                          <td colSpan={3} className="p-2.5">
                            <span className="bg-indigo-600 text-white text-[10px] px-2 py-0.5 rounded mr-2 font-black">
                              Item #{itIdx + 1}
                            </span>
                            <span className="font-extrabold">{item.productType}</span>
                            <span className="text-[11px] text-slate-600 font-normal ml-1">
                              ({item.fabricType} - {item.fabricColor}) • {item.applicationType}
                            </span>
                          </td>
                          <td className="p-2.5 text-right text-[11px] font-bold text-slate-600">
                            Subtotal:
                          </td>
                          <td className="p-2.5 text-right font-mono font-black text-indigo-900">
                            {formatRupiah(item.subtotal || 0)}
                          </td>
                        </tr>
                      )}
                      {sortSizes(item.sizes || []).map((s) => {
                        const unitPrice = (item.basePricePerPcs || 0) + (item.sleeveType === 'LONG' ? 10000 : 0) + (item.moqSurchargePerPcs || 0) + (s.surcharge || 0);
                        const lineSubtotal = unitPrice * s.qty;
                        return (
                          <tr key={s.size} className="hover:bg-slate-50/50">
                            <td className="p-2.5 pl-4">
                              <span className="font-bold text-slate-900">
                                {orderItems.length === 1 ? item.productType : `Ukuran ${s.size}`}
                              </span>
                              <span className="text-[10px] text-slate-500 block">
                                {orderItems.length === 1 ? `${item.fabricType} - ${item.fabricColor}` : `${item.productType} (${item.fabricColor})`}
                                {(s.surcharge || 0) > 0 && ` (Size Jumbo +${formatRupiah(s.surcharge || 0)})`}
                              </span>
                            </td>
                            <td className="p-2.5 text-center font-bold text-slate-800">{s.size}</td>
                            <td className="p-2.5 text-center font-bold text-slate-900">{s.qty} Pcs</td>
                            <td className="p-2.5 text-right font-mono text-slate-700">{formatRupiah(unitPrice)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatRupiah(lineSubtotal)}</td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mockup Preview & Grand Total Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
            {/* Mockup Card (Menampilkan semua model mockup item dalam SPK) */}
            <div className="rounded-2xl border border-slate-200 p-3 bg-slate-50">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                Lampiran Visual Mockup {orderItems.length > 1 ? `(${orderItems.length} Model Apparel):` : ':'}
              </span>
              <div className={`grid ${orderItems.length > 1 ? 'grid-cols-2 gap-2' : 'grid-cols-1'} max-h-56 overflow-y-auto`}>
                {orderItems.map((it, idx) => {
                  const itImg = it.mockupUrl || order.mockupUrl;
                  return (
                    <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 bg-white p-2">
                      {orderItems.length > 1 && (
                        <div className="flex items-center justify-between text-[10px] font-black text-slate-700 mb-1 border-b pb-1">
                          <span className="truncate max-w-[120px]">#{idx + 1} {it.productType}</span>
                          <span className="text-[9px] text-slate-500 font-semibold">{it.fabricColor || ''}</span>
                        </div>
                      )}
                      <div className="relative h-28 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center">
                        {itImg ? (
                          <img
                            src={itImg}
                            alt={`Mockup ${it.productType}`}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Belum ada mockup</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Total Summary */}
            <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-600">Total Quantity:</span>
                <span className="font-black text-slate-900">{order.totalQty} Pcs</span>
              </div>
              {order.discountAmount && order.discountAmount > 0 && (
                <div className="flex justify-between py-1 border-b border-dashed border-slate-200 text-emerald-700">
                  <span className="font-semibold">Voucher / Diskon ({order.voucherCode || ''}):</span>
                  <span className="font-black font-mono">-{formatRupiah(order.discountAmount)}</span>
                </div>
              )}
              {order.shippingCourier && (
                <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                  <span className="text-slate-600">Ekspedisi ({order.shippingCourier}):</span>
                  <span className="font-black font-mono text-slate-800">
                    {order.shippingPaymentMethod === 'COD' ? 'COD (Bayar di Tujuan)' : formatRupiah(order.shippingCost || 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200">
                <span className="text-slate-900 font-bold">Total Nilai Pesanan:</span>
                <span className="font-black text-base text-slate-950 font-mono">{formatRupiah(order.totalPrice)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-dashed border-slate-200 text-emerald-700">
                <span className="font-semibold">Uang Muka (DP 50%):</span>
                <span className="font-black text-sm">{formatRupiah(order.dpAmount)}</span>
              </div>
              <div className="flex justify-between py-1 text-slate-800">
                <span className="font-semibold">Sisa Pelunasan:</span>
                <span className="font-black text-sm text-indigo-700 font-mono">{formatRupiah(order.remainingAmount)}</span>
              </div>
              <div className="pt-2">
                <span className={`inline-block w-full text-center rounded-xl font-black py-1.5 text-xs ${
                  order.paymentStatus === 'PAID'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : order.paymentStatus === 'DP_PAID'
                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {order.paymentStatus === 'PAID' ? '✓ STATUS: LUNAS 100%' : order.paymentStatus === 'DP_PAID' ? '✓ STATUS: DP 50% TELAH TERVERIFIKASI' : 'STATUS: MENUNGGU PEMBAYARAN DP 50%'}
                </span>
              </div>
            </div>
          </div>

          {/* Payment & Official Bank Account */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t-2 border-slate-900 text-xs">
            <div className="sm:col-span-2 rounded-2xl bg-amber-50/80 border border-amber-300 p-3.5 space-y-1.5">
              <span className="font-black text-slate-900 text-xs uppercase tracking-wider block">
                Rekening Resmi Pembayaran AL HIJAZ GARMENT:
              </span>
              <p className="text-[11px] text-slate-700">
                Pembayaran <b>HANYA SAH</b> apabila ditransfer ke rekening resmi berbadan hukum:
              </p>
              <div className="rounded-xl bg-white p-2.5 border border-amber-300 shadow-2xs">
                <p className="font-mono font-black text-slate-950 text-sm">
                  BANK BCA: <span className="text-indigo-700 font-mono">2833-303-856</span>
                </p>
                <p className="text-xs font-bold text-slate-800 mt-0.5">
                  A.N : <span className="text-slate-950 font-black">AL HIJAZ GARMENT</span>
                </p>
              </div>
              <p className="text-[10px] text-slate-500 italic">
                * Harap kirimkan bukti transfer ke WhatsApp Keuangan: <b>0821-2563-3154</b> untuk diproses ke SPK potong kain.
              </p>
            </div>

            {/* QR Authentication Box */}
            <div className="rounded-2xl border border-slate-200 p-3 text-center bg-white flex flex-col items-center justify-center">
              <QrCode className="h-12 w-12 text-slate-950 mb-1" />
              <span className="text-[10px] font-black text-slate-900">QR Validasi Dokumen</span>
              <span className="text-[9px] text-indigo-700 font-mono">www.alhijaz-management-system.com</span>
              <span className="text-[8px] text-slate-400 font-mono mt-0.5">AUTH: {order.quotationNumber}</span>
            </div>
          </div>

          {/* Digital Signature & Stamp */}
          <div className="relative pt-6 border-t border-slate-200">
            <div className="grid grid-cols-2 text-center text-xs text-slate-600">
              <div>
                <p className="mb-14 font-medium">Hormat Kami (Pelanggan / Pemesan),</p>
                <p className="font-black text-slate-900 underline text-sm">{order.customerName}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Tanda Tangan & Persetujuan Klien</p>
              </div>

              <div className="relative">
                {/* Signer Switcher (Hanya di layar, print:hidden) */}
                <div className="mb-2 flex items-center justify-center gap-1 print:hidden">
                  <span className="text-[10px] text-slate-400">Penandatangan:</span>
                  <button
                    type="button"
                    onClick={() => setSignerType('DIRECTOR')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                      signerType === 'DIRECTOR'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Direktur Utama (CEO)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignerType('FINANCE')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                      signerType === 'FINANCE'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Finance Div.
                  </button>
                </div>

                <p className="font-medium mb-1">Mengetahui & Mengesahkan,</p>

                {signerType === 'DIRECTOR' ? (
                  <DirectorSignatureBlock allowEdit={true} />
                ) : (
                  <>
                    {/* Digital Stamp Finance */}
                    <div className="relative h-20 flex items-center justify-center my-1">
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none opacity-90 rotate-[-8deg] select-none">
                        <div className="border-3 border-indigo-700 rounded-2xl px-4 py-1.5 text-indigo-800 bg-white/75 backdrop-blur-2xs shadow-xs text-center">
                          <span className="text-[9px] font-black tracking-widest block uppercase">AL HIJAZ GARMENT</span>
                          <span className="text-xs font-black text-rose-700 tracking-wider block">VERIFIED OFFICIAL INVOICE</span>
                          <span className="text-[8px] font-bold text-indigo-900 block font-mono">FINANCE & BILLING DIVISION</span>
                        </div>
                      </div>
                    </div>

                    <p className="font-black text-slate-900 underline text-sm">{OFFICIAL_SIGNERS.FINANCE.name}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{OFFICIAL_SIGNERS.FINANCE.position}</p>
                    <p className="text-[9px] text-slate-400">{OFFICIAL_SIGNERS.FINANCE.company}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Sticky Action Bar (Hidden on Print) */}
        <div className="sticky bottom-0 z-30 flex items-center justify-between bg-slate-900/95 backdrop-blur-md px-6 py-3.5 text-white print:hidden border-t border-slate-800 shadow-lg">
          <div className="text-xs text-slate-300 hidden sm:block">
            Dokumen sah digital diterbitkan melalui AL HIJAZ GARMENT ERP System
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-600 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-bold text-white transition-colors shadow-md shadow-indigo-600/30 cursor-pointer active:scale-95"
            >
              <Printer className="h-4 w-4" />
              <span>Unduh / Cetak PDF (A4)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
