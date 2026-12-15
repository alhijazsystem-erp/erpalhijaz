'use client';

import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Send, 
  FileText, 
  ShieldCheck, 
  Building2, 
  CheckCircle2, 
  Calendar, 
  Clock, 
  CreditCard,
  Sparkles,
  Phone,
  MapPin,
  Share2,
  Copy,
  Check
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { createWhatsAppDirectUrl } from '@/lib/memberResellerHelpers';

export interface ResellerQuotationItem {
  productName: string;
  fabricName: string;
  sleeveType: 'SHORT' | 'LONG';
  applicationName: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export interface ResellerQuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotationNumber: string;
  reseller: {
    fullName: string;
    storeName?: string;
    phone: string;
    address?: string;
    city?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankAccountHolder?: string;
    partnerCode?: string;
    tier?: string;
  };
  item: ResellerQuotationItem;
  defaultClientName?: string;
  defaultClientOrg?: string;
  defaultClientPhone?: string;
}

export const ResellerQuotationModal: React.FC<ResellerQuotationModalProps> = ({
  isOpen,
  onClose,
  quotationNumber,
  reseller,
  item,
  defaultClientName = '',
  defaultClientOrg = '',
  defaultClientPhone = ''
}) => {
  if (!isOpen) return null;

  const [clientName, setClientName] = useState(defaultClientName || 'Pelanggan Terhormat');
  const [clientOrg, setClientOrg] = useState(defaultClientOrg || 'Instansi / Komunitas');
  const [clientPhone, setClientPhone] = useState(defaultClientPhone || '');
  const [leadTimeDays, setLeadTimeDays] = useState(10);
  const [bankName, setBankName] = useState(reseller.bankName || 'BCA');
  const [bankAccount, setBankAccount] = useState(reseller.bankAccountNumber || '8420-XXXX-XXXX');
  const [bankHolder, setBankHolder] = useState(reseller.bankAccountHolder || reseller.fullName);
  const [copiedWa, setCopiedWa] = useState(false);

  const totalAmount = item.subtotal || item.qty * item.unitPrice;
  const dpAmount = Math.round(totalAmount * 0.5);
  const balanceAmount = totalAmount - dpAmount;

  const docTitle = `PENAWARAN_HARGA_${quotationNumber}_${(clientName || 'KLIEN').replace(/[^a-zA-Z0-9]/g, '_')}`;

  const handlePrint = () => {
    triggerPrintDocument('reseller-printable-quotation', docTitle);
  };

  const handleShareWhatsApp = () => {
    const lines = [
      `*SURAT PENAWARAN HARGA RESMI (QUOTATION)* 📄✨`,
      `No. Dokumen: *${quotationNumber}*`,
      `Tanggal: *${formatDateIndo(new Date().toISOString())}*`,
      ``,
      `Kepada Yth:`,
      `*${clientName}* ${clientOrg ? `(${clientOrg})` : ''}`,
      clientPhone ? `Kontak: ${clientPhone}` : '',
      ``,
      `Terima kasih atas ketertarikan Anda untuk memproduksi pakaian bersama kami. Berikut rincian penawaran harga terbaik:`,
      ``,
      `📋 *Rincian Spesifikasi Pakaian:*`,
      `• Pakaian: *${item.productName}*`,
      `• Bahan Kain: *${item.fabricName}*`,
      `• Varian: *${item.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'}*`,
      `• Sablon / Bordir: *${item.applicationName}*`,
      `• Jumlah: *${item.qty} Pcs*`,
      `• Harga Satuan: *${formatRupiah(item.unitPrice)} / pcs*`,
      ``,
      `💰 *Total Nilai Investasi: ${formatRupiah(totalAmount)}*`,
      `• Uang Muka (DP 50%): *${formatRupiah(dpAmount)}*`,
      `• Pelunasan (50%): *${formatRupiah(balanceAmount)}* (Setelah QC & Siap Kirim)`,
      ``,
      `💳 *Rekening Pembayaran Resmi:*`,
      `• Bank: *${bankName}*`,
      `• No. Rekening: *${bankAccount}*`,
      `• Atas Nama: *${bankHolder}*`,
      ``,
      `✅ *Jaminan Layanan & Garansi:*`,
      `✓ Standar jahitan garment ekspor rapi & awet`,
      `✓ Gratis preview visual & revisi mockup sebelum potong bahan`,
      `✓ Garansi 100% perbaikan / ganti baru jika terdapat cacat pabrik`,
      `✓ Estimasi produksi: *${leadTimeDays} Hari Kerja* setelah DP`,
      ``,
      `Diterbitkan oleh:`,
      `*${reseller.storeName || reseller.fullName}*`,
      `No. WhatsApp: ${reseller.phone}`,
      `Mitra Resmi CV AL HIJAZ GARMENT INDONESIA`
    ].filter(Boolean).join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 3000);
    }

    if (clientPhone) {
      const waUrl = createWhatsAppDirectUrl(clientPhone, lines);
      window.open(waUrl, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/85 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-100 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        {/* Top Sticky Action Bar (Hidden during Print) */}
        <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 sm:px-6 py-3.5 text-white print:hidden border-b border-slate-800 shadow-md">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-200">
              Dokumen Penawaran Harga (Quotation) &bull; <span className="font-mono text-amber-300">{quotationNumber}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs cursor-pointer active:scale-95"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / Unduh PDF (A4)</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs cursor-pointer active:scale-95"
            >
              {copiedWa ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim WhatsApp</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Input Bar (Quick Edit Client Details - Hidden on Print) */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 print:hidden">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-700 mb-2 uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Kustomisasi Tujuan Penawaran (Sebelum Cetak):</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Nama Pemesan / PIC</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Contoh: Hendra Wijaya"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Instansi / Perusahaan</label>
              <input
                type="text"
                value={clientOrg}
                onChange={(e) => setClientOrg(e.target.value)}
                placeholder="Contoh: BEM Unpad / PT Maju"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">No. WhatsApp Klien</label>
              <input
                type="text"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="08123456789"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Estimasi Hari Kerja</label>
              <input
                type="number"
                min="3"
                max="60"
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Printable Document Body (A4 Format) */}
        <div id="reseller-printable-quotation" className="p-8 sm:p-12 text-slate-800 bg-white min-h-[842px] font-sans">
          {/* Header Kop Surat Toko Reseller */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b-2 border-slate-900 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 flex items-center justify-center font-black text-lg shadow-sm">
                  👕
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-950 uppercase tracking-tight">
                    {reseller.storeName || reseller.fullName}
                  </h1>
                  <p className="text-[11px] font-bold text-amber-700 uppercase tracking-widest flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Mitra Resmi CV AL HIJAZ GARMENT INDONESIA</span>
                  </p>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-0.5 pt-2">
                {reseller.address && <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {reseller.address}</p>}
                <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" /> WhatsApp / CS: {reseller.phone}</p>
                {reseller.partnerCode && (
                  <p className="text-[10px] font-mono text-slate-400">Kode Kemitraan: {reseller.partnerCode}</p>
                )}
              </div>
            </div>

            {/* Nomor & Tanggal Dokumen */}
            <div className="text-left sm:text-right space-y-1">
              <span className="inline-block px-3 py-1 bg-slate-900 text-amber-400 text-xs font-black uppercase tracking-wider rounded-md">
                SURAT PENAWARAN HARGA
              </span>
              <p className="text-xs font-mono font-bold text-slate-900 pt-1">
                No: {quotationNumber}
              </p>
              <p className="text-xs text-slate-600">
                Tanggal: <b>{formatDateIndo(new Date().toISOString())}</b>
              </p>
              <p className="text-xs text-slate-500">
                Masa Berlaku: <b>14 Hari Kalender</b>
              </p>
            </div>
          </div>

          {/* Section Klien / Kepada Yth */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                DITUJUKAN KEPADA (KLIEN):
              </span>
              <p className="text-sm font-black text-slate-950 mt-0.5">{clientName || 'Pelanggan Terhormat'}</p>
              {clientOrg && <p className="font-semibold text-slate-700">{clientOrg}</p>}
              {clientPhone && <p className="text-slate-500 mt-0.5">Kontak: {clientPhone}</p>}
            </div>

            <div className="sm:text-right">
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                DITERBITKAN OLEH:
              </span>
              <p className="text-sm font-black text-slate-950 mt-0.5">{reseller.storeName || reseller.fullName}</p>
              <p className="text-slate-600">Layanan Pembuatan Apparel & Seragam Custom</p>
              <p className="text-emerald-700 font-bold mt-0.5">Garansi Produksi Tepat Waktu</p>
            </div>
          </div>

          {/* Tabel Rincian Pesanan */}
          <div className="my-6 overflow-hidden rounded-xl border border-slate-300">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold">
                  <th className="p-3 w-10 text-center">No</th>
                  <th className="p-3">Rincian Item & Spesifikasi Bahan</th>
                  <th className="p-3 text-center w-24">Jumlah</th>
                  <th className="p-3 text-right w-36">Harga Satuan</th>
                  <th className="p-3 text-right w-40">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="hover:bg-slate-50/50">
                  <td className="p-3.5 text-center font-bold text-slate-500 align-top">1</td>
                  <td className="p-3.5 space-y-1 align-top">
                    <p className="text-sm font-black text-slate-950">{item.productName}</p>
                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <p><span className="font-semibold text-slate-700">Pilihan Bahan:</span> {item.fabricName}</p>
                      <p><span className="font-semibold text-slate-700">Varian Lengan:</span> {item.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek Standar'}</p>
                      <p><span className="font-semibold text-slate-700">Aplikasi Cetak/Bordir:</span> {item.applicationName}</p>
                      <p className="text-slate-500 italic">Finishing: Setrika uap garment, folding rapi, polybag individual tebal.</p>
                    </div>
                  </td>
                  <td className="p-3.5 text-center font-bold text-slate-900 align-top">
                    <span className="font-mono text-sm">{item.qty}</span> Pcs
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold text-slate-800 align-top">
                    {formatRupiah(item.unitPrice)}
                  </td>
                  <td className="p-3.5 text-right font-mono font-black text-slate-950 align-top text-sm">
                    {formatRupiah(totalAmount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Rincian Finansial & Termin Pembayaran */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 my-6 pt-2">
            <div className="sm:col-span-7 space-y-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <p className="font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  <CreditCard className="h-4 w-4 text-indigo-600" />
                  <span>Termin & Rekening Pembayaran Resmi:</span>
                </p>
                <div className="space-y-1 text-slate-700">
                  <p>• <b>Uang Muka (DP 50%):</b> {formatRupiah(dpAmount)} (Sebagai tanda jadi & mulai proses potong bahan)</p>
                  <p>• <b>Pelunasan (50%):</b> {formatRupiah(balanceAmount)} (Dilakukan setelah pakaian selesai QC & siap kirim)</p>
                </div>
                <div className="pt-2 border-t border-slate-200 text-slate-800 text-[11px]">
                  <p className="font-bold">Transfer Pembayaran Ditujukan Ke:</p>
                  <p className="font-mono font-black text-slate-950 text-xs">
                    {bankName} : {bankAccount}
                  </p>
                  <p className="font-medium">A.N: {bankHolder}</p>
                </div>
              </div>
            </div>

            <div className="sm:col-span-5 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600 py-1">
                <span>Subtotal Pesanan:</span>
                <span className="font-mono font-bold text-slate-900">{formatRupiah(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600 py-1 border-t border-slate-200">
                <span>Pajak & Biaya Kemas:</span>
                <span className="font-mono text-emerald-700 font-bold">Termasuk (Gratis)</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-y-2 border-slate-900 bg-amber-50/50 px-2 rounded">
                <span className="font-black text-slate-950 text-sm">TOTAL INVESTASI:</span>
                <span className="font-mono font-black text-lg text-slate-950">{formatRupiah(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-indigo-700 font-bold text-[11px] pt-1">
                <span>Estimasi Pengerjaan:</span>
                <span>{leadTimeDays} Hari Kerja</span>
              </div>
            </div>
          </div>

          {/* Syarat & Ketentuan Pabrik */}
          <div className="mt-8 pt-4 border-t border-slate-200 text-[11px] text-slate-600 space-y-1.5 leading-relaxed">
            <p className="font-black text-slate-900 uppercase tracking-wider text-xs mb-1">
              Syarat & Ketentuan Layanan (Garansi Kualitas):
            </p>
            <p>1. <b>Kualitas Jahitan:</b> Standar garment ekspor dengan pola presisi, obras rapat, dan jarum ganda awet tahan lama.</p>
            <p>2. <b>Approval Desain:</b> Desain akan dikonfirmasikan ulang dalam format visual mockup digital sebelum naik mesin produksi massal.</p>
            <p>3. <b>Garansi Retur 100%:</b> Kami memberikan jaminan perbaikan atau ganti baru tanpa biaya tambahan apabila ditemukan cacat jahit atau sablon yang disebabkan oleh kelalaian produksi pabrik.</p>
            <p>4. <b>Jadwal Produksi:</b> Estimasi pengerjaan dihitung sejak pembayaran DP 50% dikonfirmasi dan spesifikasi ukuran/desain final telah disepakati.</p>
          </div>

          {/* Tanda Tangan */}
          <div className="mt-10 pt-6 border-t border-slate-300 flex justify-between items-end text-xs">
            <div className="space-y-1 text-slate-500">
              <p className="text-[10px]">Dokumen ini digenerate secara digital dan sah sebagai surat penawaran resmi.</p>
              <p className="font-mono text-[9px]">ID: {quotationNumber} &bull; Timestamp: {new Date().toISOString()}</p>
            </div>

            <div className="text-center w-52 space-y-1">
              <p className="text-slate-600 font-semibold">Hormat Kami,</p>
              <div className="h-16 flex items-center justify-center">
                <span className="font-serif italic text-lg text-slate-400 font-bold">
                  {reseller.storeName || reseller.fullName}
                </span>
              </div>
              <p className="font-black text-slate-950 uppercase border-t border-slate-400 pt-1 text-xs">
                {reseller.fullName}
              </p>
              <p className="text-[10px] text-slate-500">Authorized Partner</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
