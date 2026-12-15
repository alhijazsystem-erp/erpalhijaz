'use client';

import React from 'react';
import { X, Printer, CheckCircle2, Clock, FileSignature } from 'lucide-react';
import { GarmentSopOrder } from '@/lib/garmentSopTypes';

interface CmtAgreementPrintModalProps {
  order: GarmentSopOrder | null;
  onClose: () => void;
}

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number.isFinite(amount) ? amount : 0
  );

export const CmtAgreementPrintModal: React.FC<CmtAgreementPrintModalProps> = ({ order, onClose }) => {
  if (!order) return null;

  const totalContract = (order.estimatedQty || 0) * (order.negotiatedPricePerPcs || order.normalPricePerPcs || 0);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto print:max-h-none print:shadow-none print:border-none">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl print:hidden">
          <div className="flex items-center gap-2.5">
            <FileSignature className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-slate-900">Form Perjanjian Pekerjaan CMT</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 space-y-6 text-sm text-slate-800">
          {/* Kop Surat */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900">AL HIJAZ GARMENT</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Manufaktur &amp; Jasa Produksi Pakaian (CMT &amp; Full Order)
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
                PERJANJIAN PEKERJAAN {order.businessModel}
              </p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {order.cmtAgreementNo || `CMT-${order.code}`}
              </p>
              <p className="text-xs text-slate-500">Ref Order: {order.code}</p>
            </div>
          </div>

          {/* Identitas Order */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500">Nama Buyer / Klien</p>
              <p className="font-bold text-slate-900 text-base">{order.buyerName}</p>
              <p className="text-xs text-slate-600">
                Kategori Produk: <span className="font-bold">{order.orderCategory}</span> • Model:{' '}
                <span className="font-bold">{order.businessModel}</span>
              </p>
            </div>
            <div className="space-y-1.5 sm:text-right">
              <p className="text-xs text-slate-500">Artikel / Produk</p>
              <p className="font-bold text-slate-900 text-base">{order.productName}</p>
              <p className="text-xs text-slate-600">
                Target Selesai (Due Date): <span className="font-bold text-orange-700">{order.dueDate}</span>
              </p>
            </div>
          </div>

          {/* Rincian Kuantitas & Harga */}
          <table className="w-full border-collapse border border-slate-300 text-sm">
            <thead>
              <tr className="bg-slate-100 text-xs font-bold text-slate-700 uppercase">
                <th className="border border-slate-300 px-3 py-2 text-left">Uraian Pekerjaan</th>
                <th className="border border-slate-300 px-3 py-2 text-right">Estimasi Qty</th>
                <th className="border border-slate-300 px-3 py-2 text-right">Harga Deal / Pcs</th>
                <th className="border border-slate-300 px-3 py-2 text-right">Total Nilai</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-3">
                  <p className="font-semibold text-slate-900">
                    Produksi {order.productName} ({order.businessModel})
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kategori: {order.orderCategory === 'NEW' ? 'Produk Baru (Wajib ACC Sample)' : 'Produk Existing (Repeat)'}
                  </p>
                </td>
                <td className="border border-slate-300 px-3 py-3 text-right font-semibold">
                  {order.estimatedQty} pcs
                </td>
                <td className="border border-slate-300 px-3 py-3 text-right font-semibold">
                  {formatRupiah(order.negotiatedPricePerPcs || order.normalPricePerPcs)}
                </td>
                <td className="border border-slate-300 px-3 py-3 text-right font-bold text-slate-900">
                  {formatRupiah(totalContract)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Checklist Penerimaan Bahan & Aksesoris Buyer */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Status Pengiriman Bahan &amp; Aksesoris dari Buyer (Tracking Gudang / PPIC)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-medium text-slate-700">Kain Utama dari Buyer</span>
                {order.buyerFabricReceived ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Sudah Diterima
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                    <Clock className="h-4 w-4" /> Menunggu Kiriman
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-medium text-slate-700">Aksesoris dari Buyer</span>
                {order.buyerAccessoriesReceived ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Sudah Diterima
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                    <Clock className="h-4 w-4" /> Menunggu Kiriman
                  </span>
                )}
              </div>
            </div>
            {order.cmtNotes && (
              <p className="text-xs text-slate-600 pt-1">
                <span className="font-semibold">Catatan Perjanjian:</span> {order.cmtNotes}
              </p>
            )}
          </div>

          {/* Ketentuan Singkat */}
          <div className="text-xs text-slate-600 space-y-1 bg-slate-50 rounded-xl p-4 border border-slate-200">
            <p className="font-bold text-slate-800">Ketentuan Pekerjaan CMT:</p>
            <p>1. Jadwal potong dan masuk line dihitung setelah kain &amp; aksesoris dari Buyer diterima lengkap di gudang Al Hijaz Garment.</p>
            <p>2. Untuk kategori Produk Baru (NEW), produksi massal dimulai setelah Sample disetujui (ACC) oleh Buyer.</p>
            <p>3. Perubahan qty atau spesifikasi setelah perjanjian ditandatangani akan disesuaikan melalui adendum PPIC.</p>
          </div>

          {/* Tanda Tangan */}
          <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs">
            <div className="space-y-16">
              <p className="font-bold text-slate-800">Pihak Pertama (Al Hijaz Garment)</p>
              <div className="border-t border-slate-400 pt-1.5 mx-6">
                <p className="font-semibold text-slate-900">Manajemen / Admin PPIC</p>
              </div>
            </div>
            <div className="space-y-16">
              <p className="font-bold text-slate-800">Pihak Kedua (Buyer / Klien)</p>
              <div className="border-t border-slate-400 pt-1.5 mx-6">
                <p className="font-semibold text-slate-900">{order.buyerName}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
