'use client';

import React from 'react';
import {
  X,
  Printer,
  Download,
  Share2,
  Calendar,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Building2,
  FileText,
  Award,
  Layers,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Clock
} from 'lucide-react';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { DirectorSignatureBlock } from '@/components/signatures/DirectorSignatureBlock';
import { DirectorSignatureModal } from '@/components/signatures/DirectorSignatureModal';
import { OfficialKopSuratLogo } from '@/components/common/OfficialKopSuratLogo';
import { PenTool } from 'lucide-react';

interface UnpamProductionTimelinePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UnpamProductionTimelinePdfModal: React.FC<UnpamProductionTimelinePdfModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [isSigModalOpen, setIsSigModalOpen] = React.useState(false);

  if (!isOpen) return null;

  const handlePrint = () => {
    triggerPrintDocument(
      'unpam-timeline-print-document',
      'SURAT_RESMI_TIMELINE_PRODUKSI_UNPAM_2331PCS_ARMEY_CUSTOM'
    );
  };

  const handleShareWhatsApp = () => {
    const text =
      `*SURAT RESMI KOMITMEN & TIMELINE PRODUKSI JAS ALMAMATER UNPAM*\n` +
      `*AL HIJAZ GARMENT*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `Yth. Jajaran Pimpinan & Panitia Pengadaan\n` +
      `*Universitas Pamulang (UNPAM)*\n\n` +
      `Berikut adalah rincian resmi jadwal pengerjaan dan pengiriman bertahap pesanan *2.331 Pcs Jas Almamater UNPAM*:\n\n` +
      `🚀 *TAHAP 1 (Pengiriman Perdana)*:\n` +
      `• Tanggal  : *18 November 2026*\n` +
      `• Kuantiti : *1.100 Pcs*\n` +
      `• Status   : Siap serah terima di Kampus UNPAM\n\n` +
      `🏁 *TAHAP 2 (Pengiriman Final & Tuntas)*:\n` +
      `• Tanggal  : *28 - 30 November 2026*\n` +
      `• Kuantiti : *1.231 Pcs (Tuntas 100%)*\n` +
      `• Status   : Penandatanganan BAST & Pelunasan\n\n` +
      `📄 Dokumen Surat Komitmen Resmi Format PDF A4 telah kami terbitkan dan siap dilampirkan.\n\n` +
      `Hormat kami,\n` +
      `*Ardiansyah Saputra, S.E.*\n` +
      `Direktur Utama AL HIJAZ GARMENT\n` +
      `WA: 0821-2563-3154 | www.alhijaz-management-system.com`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 p-2 sm:p-6 backdrop-blur-xs overflow-y-auto print:p-0 print:m-0 print:bg-transparent print:static print:overflow-visible print:block print:w-full">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-100 my-4 sm:my-8 overflow-hidden print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:max-w-none print:w-full">
        {/* ========================================================================= */}
        {/* TOP TOOLBAR (HANYA MUNCUL DI LAYAR, OTOMATIS HILANG SAAT DICETAK KE PDF)  */}
        {/* ========================================================================= */}
        <div className="sticky top-0 z-30 flex items-center justify-between bg-slate-900 px-4 sm:px-6 py-3.5 text-white print:hidden border-b border-slate-800 shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-black">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs sm:text-sm font-black text-white block">
                Dokumen Resmi: Timeline Produksi & Pengiriman UNPAM
              </span>
              <span className="text-[10px] text-amber-300 font-bold block">
                Format Standar A4 Corporate &bull; 2.331 Pcs Jas Almamater
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSigModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold text-xs transition-all cursor-pointer shadow-sm"
              title="Atur / Ganti Tanda Tangan Digital & Stempel Direktur Utama"
            >
              <PenTool className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Atur TTD Direktur</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer shadow-sm"
              title="Kirim Ringkasan Jadwal ke WhatsApp Klien"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kirim WA</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-xs transition-all cursor-pointer shadow-md"
              title="Cetak atau Simpan sebagai PDF (A4)"
            >
              <Download className="h-3.5 w-3.5 stroke-[3]" />
              <span>Download PDF (A4)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* KONTEN DOKUMEN CETAK RESMI FORMAT A4 (PRINTABLE AREA)                     */}
        {/* ========================================================================= */}
        <div
          id="unpam-timeline-print-document"
          className="p-4 sm:p-6 text-slate-800 bg-white font-sans text-xs leading-normal print:p-0 print:m-0"
        >
          {/* Top Accent Stripe Sesuai Panduan Visual Brand */}
          <div 
            className="h-1.5 w-full bg-gradient-to-r from-violet-950 via-purple-800 to-indigo-950 mb-2 rounded-full" 
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          />

          {/* 1. KOP SURAT RESMI AL HIJAZ GARMENT */}
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-2">
            <div className="flex items-center gap-3">
              <OfficialKopSuratLogo size="md" />
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-950 leading-none">
                  AL <span className="text-[#8B5CF6]">HIJAZ</span>
                </h1>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                  AL HIJAZ GARMENT
                </p>
                <p className="text-[8.5px] text-slate-500 mt-0.5">
                  Jl. Kp. Baru No. 38, Cigending, Ujungberung, Kota Bandung &bull; 0821-2563-3154 &bull; www.alhijaz-management-system.com
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-300 font-black text-[9px] uppercase tracking-wider mb-0.5">
                SURAT RESMI KOMITMEN
              </div>
              <p className="font-mono text-[9.5px] font-bold text-slate-700">
                No: 088/SK-TIMELINE/ADN-UNPAM/X/2026
              </p>
              <p className="text-[9px] text-slate-500">
                Bandung, 16 Oktober 2026
              </p>
            </div>
          </div>

          {/* 2. TUJUAN SURAT & PERIHAL */}
          <div className="grid grid-cols-2 gap-3 mb-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                Kepada Yth:
              </span>
              <p className="font-black text-slate-950 text-[11px] leading-tight">
                Jajaran Rektorat, Panitia Pengadaan & Biro Kemahasiswaan
              </p>
              <p className="font-bold text-indigo-950 text-[10.5px]">
                UNIVERSITAS PAMULANG (UNPAM)
              </p>
              <p className="text-[9px] text-slate-600 mt-0.5">
                Jl. Surya Kencana No. 1, Pamulang Barat, Tangerang Selatan, Banten
              </p>
            </div>

            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                Perihal Dokumen:
              </span>
              <p className="font-black text-slate-950 text-[11px] leading-tight">
                Jadwal Resmi Timeline Produksi & Distribusi Pengiriman Bertahap
              </p>
              <p className="text-[10.5px] text-emerald-800 font-bold mt-0.5">
                Proyek Pengadaan: <b className="text-slate-900 font-black">2.331 Pcs Jas Almamater UNPAM</b>
              </p>
              <p className="text-[9px] text-slate-500 mt-0.5">
                Sifat: <span className="font-bold text-emerald-700">Resmi & Mengikat (Contract Commitment)</span>
              </p>
            </div>
          </div>

          {/* 3. PARAGRAF PEMBUKA */}
          <div className="mb-2 text-justify leading-snug text-[9.5px] text-slate-700">
            Dengan hormat, sehubungan dengan kesepakatan pengadaan dan pesanan ulang (*repeat order*) <b>2.331 Pcs Jas Almamater Universitas Pamulang (UNPAM)</b> Tahun Akademik 2026/2027, <b>AL HIJAZ GARMENT</b> selaku pihak penyedia garmen resmi menerbitkan jadwal kerja produksi terstruktur dan rencana pengiriman bertahap demi memastikan seluruh jas almamater tiba dengan kualitas sempurna dan tepat waktu sesuai agenda kampus:
          </div>

          {/* 4. DUA PILAR UTAMA PENGIRIMAN BERTAHAP (HIGHLIGHT BOX) */}
          <div className="grid grid-cols-2 gap-2 mb-2">
            {/* Box Tahap 1 */}
            <div className="rounded-xl border-2 border-emerald-500 bg-gradient-to-br from-emerald-50 to-white p-2 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                  <Truck className="h-3 w-3 text-emerald-600" />
                  PENGIRIMAN PERDANA (TAHAP 1)
                </span>
                <span className="bg-emerald-600 text-white font-black text-[8px] px-1.5 py-0.2 rounded-full">
                  PRIORITAS UTAMA
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-black text-emerald-950">
                  18 NOVEMBER 2026
                </span>
              </div>
              <div className="mt-1 pt-1 border-t border-emerald-200/80 flex items-center justify-between text-[9px]">
                <div>
                  <span className="text-slate-600 block text-[8px]">Kuantiti Serah Terima:</span>
                  <span className="font-black text-emerald-700 text-xs">1.100 Pcs</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-600 block text-[8px]">Lokasi Tujuan:</span>
                  <span className="font-bold text-slate-800">Kampus UNPAM</span>
                </div>
              </div>
            </div>

            {/* Box Tahap 2 */}
            <div className="rounded-xl border-2 border-indigo-500 bg-gradient-to-br from-indigo-50 to-white p-2 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-indigo-800 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-indigo-600" />
                  PENGIRIMAN FINAL (TAHAP 2)
                </span>
                <span className="bg-indigo-600 text-white font-black text-[8px] px-1.5 py-0.2 rounded-full">
                  TUNTAS 100%
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-black text-indigo-950">
                  28 - 30 NOVEMBER 2026
                </span>
              </div>
              <div className="mt-1 pt-1 border-t border-indigo-200/80 flex items-center justify-between text-[9px]">
                <div>
                  <span className="text-slate-600 block text-[8px]">Kuantiti Serah Terima:</span>
                  <span className="font-black text-indigo-700 text-xs">1.231 Pcs</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-600 block text-[8px]">Akumulasi Total:</span>
                  <span className="font-black text-slate-900">2.331 Pcs (Lengkap)</span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. TABEL BREAKDOWN TAHAPAN PRODUKSI RINCI */}
          <div className="mb-2">
            <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-wide mb-1 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              Matriks Rencana Kerja & Tahapan Milestone Produksi
            </h3>

            <div className="overflow-hidden rounded-lg border border-slate-300">
              <table className="w-full text-left border-collapse text-[8.5px]">
                <thead className="bg-slate-900 text-white uppercase text-[8px] font-bold">
                  <tr>
                    <th className="py-1 px-1.5 text-center w-7 border-r border-slate-800">No</th>
                    <th className="py-1 px-1.5 w-28 border-r border-slate-800">Rentang Tanggal</th>
                    <th className="py-1 px-1.5 border-r border-slate-800">Uraian Proses Produksi (SOP Workshop)</th>
                    <th className="py-1 px-1.5 w-24 border-r border-slate-800 text-center">Fokus Batch</th>
                    <th className="py-1 px-1.5 w-28 text-center">Hasil / Milestone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr className="hover:bg-slate-50">
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-500">1</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-slate-900">16 – 21 Okt 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-700 leading-tight">
                      Finalisasi roster ukuran & pengadaan bahan baku Grade A (Roll kain drill UNPAM, furing lembut, kancing grafir & benang).
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-700">All (2.331 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-emerald-700 bg-emerald-50/50">Bahan Baku Ready</td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-500">2</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-slate-900">22 – 27 Okt 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-700 leading-tight">
                      Pembuatan Master Pola CAD komputer, pembentangan kain (*spreading*) di meja potong panjang & proses *cutting* presisi.
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-700">All (2.331 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-700">Pola Terpotong</td>
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-500">3</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-slate-900">28 Okt – 04 Nov 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-700 leading-tight">
                      Bordir komputer multi-head berkecepatan tinggi untuk logo resmi UNPAM di saku dada & saku paspol samping.
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-700">All (2.331 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-slate-700">Logo UNPAM Terbordir</td>
                  </tr>

                  <tr className="hover:bg-slate-50 bg-emerald-50/20">
                    <td className="py-0.5 px-1.5 text-center font-bold text-emerald-700">4</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-emerald-900">05 – 15 Nov 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-800 leading-tight">
                      <b>Perakitan Jahit Batch 1 (Sewing Assembly)</b>: Penyatuan panel badan, kerah jas, busa pundak, dan furing dalam silk-touch.
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-black text-emerald-800">Batch 1 (1.100 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-emerald-700">Bentuk Jas Jadi</td>
                  </tr>

                  <tr className="hover:bg-slate-50 bg-emerald-50/20">
                    <td className="py-0.5 px-1.5 text-center font-bold text-emerald-700">5</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-emerald-900">16 – 17 Nov 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-800 leading-tight">
                      Quality Control (QC) Lapis Satu, pasang kancing grafir logo, steam iron uap, dan packing polybag/box karton master.
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-black text-emerald-800">Batch 1 (1.100 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-emerald-700">Siap Muat Truk</td>
                  </tr>

                  {/* HIGHLIGHT RESMI TAHAP 1 */}
                  <tr className="bg-emerald-600 text-white font-black text-[9px]">
                    <td className="py-1 px-1.5 text-center">★</td>
                    <td className="py-1 px-1.5 font-mono">18 NOVEMBER 2026</td>
                    <td className="py-1 px-1.5 uppercase tracking-wide">
                      PENGIRIMAN TAHAP 1 (1.100 PCS) KE KAMPUS UNIVERSITAS PAMULANG
                    </td>
                    <td className="py-1 px-1.5 text-center">1.100 PCS</td>
                    <td className="py-1 px-1.5 text-center bg-emerald-700 text-amber-200">SERAH TERIMA TAHAP 1</td>
                  </tr>

                  <tr className="hover:bg-slate-50 bg-indigo-50/20">
                    <td className="py-0.5 px-1.5 text-center font-bold text-indigo-700">6</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-indigo-900">19 – 25 Nov 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-800 leading-tight">
                      <b>Perakitan Jahit Batch 2 (Sewing Assembly)</b>: Penyatuan panel badan, kerah jas, furing dalam & aksesoris kancing grafir tuntas.
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-black text-indigo-800">Batch 2 (1.231 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-indigo-700">Bentuk Jas Jadi</td>
                  </tr>

                  <tr className="hover:bg-slate-50 bg-indigo-50/20">
                    <td className="py-0.5 px-1.5 text-center font-bold text-indigo-700">7</td>
                    <td className="py-0.5 px-1.5 font-mono font-bold text-indigo-900">26 – 28 Nov 2026</td>
                    <td className="py-0.5 px-1.5 text-slate-800 leading-tight">
                      Pemeriksaan QC Final menyeluruh, steam iron uap, labeling ukuran lengkap, dan packing rapi ke kardus master ekspedisi.
                    </td>
                    <td className="py-0.5 px-1.5 text-center font-black text-indigo-800">Batch 2 (1.231 Pcs)</td>
                    <td className="py-0.5 px-1.5 text-center font-bold text-indigo-700">100% Siap Kirim</td>
                  </tr>

                  {/* HIGHLIGHT RESMI TAHAP 2 */}
                  <tr className="bg-indigo-950 text-white font-black text-[9px]">
                    <td className="py-1 px-1.5 text-center">★</td>
                    <td className="py-1 px-1.5 font-mono">29 – 30 NOV 2026</td>
                    <td className="py-1 px-1.5 uppercase tracking-wide">
                      PENGIRIMAN FINAL TAHAP 2 (1.231 PCS) & SERAH TERIMA LENGKAP 100%
                    </td>
                    <td className="py-1 px-1.5 text-center">1.231 PCS</td>
                    <td className="py-1 px-1.5 text-center bg-indigo-900 text-amber-300">PROYEK TUNTAS 100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 6. STANDAR JAMINAN KUALITAS & GARANSI (SLA RESMI) */}
          <div className="grid grid-cols-3 gap-2 mb-2 p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[8px] leading-tight">
            <div className="space-y-0.2">
              <span className="font-black text-slate-900 flex items-center gap-1 text-[8.5px]">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                Zero Defect QC
              </span>
              <p className="text-slate-600">
                Pemeriksaan 3 tahap: akurasi pola potong, kekuatan jahitan rantai/obras, dan kerapian bordir komputer.
              </p>
            </div>
            <div className="space-y-0.2">
              <span className="font-black text-slate-900 flex items-center gap-1 text-[8.5px]">
                <Award className="h-3 w-3 text-amber-600" />
                Garansi Presisi Ukuran
              </span>
              <p className="text-slate-600">
                Ukuran jas berpatokan 100% pada tabel ukuran standar nasional yang telah disepakati bersama.
              </p>
            </div>
            <div className="space-y-0.2">
              <span className="font-black text-slate-900 flex items-center gap-1 text-[8.5px]">
                <Clock className="h-3 w-3 text-indigo-600" />
                Garansi Retur 1x24 Jam
              </span>
              <p className="text-slate-600">
                Jaminan perbaikan kilat atau ganti baru cuma-cuma apabila ditemukan cacat produksi saat serah terima.
              </p>
            </div>
          </div>

          {/* 7. TANDA TANGAN LEGALITAS & PENGESAHAN DUA PIHAK */}
          <div className="pt-2 border-t border-slate-200 mt-1">
            <p className="text-[9px] text-slate-600 mb-2 text-center italic">
              Demikian Surat Resmi Komitmen Timeline Produksi & Pengiriman ini kami buat dengan penuh tanggung jawab demi kelancaran agenda Universitas Pamulang.
            </p>

            <div className="grid grid-cols-2 gap-6 text-center text-xs">
              {/* Pihak Penyedia: CV AL HIJAZ GARMENT INDONESIA */}
              <div className="space-y-1">
                <p className="font-bold text-slate-600 text-[9.5px] uppercase">
                  Pihak Penyedia Jasa Konveksi:
                </p>
                <p className="font-black text-slate-950 text-[11px] mb-1.5">
                  AL HIJAZ GARMENT
                </p>
                
                {/* Tanda Tangan Digital Direktur Utama & Stempel Basah Otentik */}
                <div className="pt-1">
                  <DirectorSignatureBlock allowEdit={true} compact={true} />
                </div>
              </div>

              {/* Pihak Kampus: Universitas Pamulang */}
              <div className="space-y-1">
                <p className="font-bold text-slate-600 text-[9.5px] uppercase">
                  Pihak Pemberi Tugas / Kampus:
                </p>
                <p className="font-black text-slate-950 text-[11px] mb-1.5">
                  UNIVERSITAS PAMULANG (UNPAM)
                </p>

                <div className="h-20 flex items-center justify-center pt-1">
                  <span className="text-[9.5px] text-slate-300 italic">
                    (Tanda Tangan & Stempel Resmi)
                  </span>
                </div>

                <div className="mt-2 space-y-0.5">
                  <p className="font-bold text-slate-700 text-xs">
                    ( ................................................................ )
                  </p>
                  <p className="text-[10px] text-slate-600 font-bold">
                    Perwakilan Pimpinan / Panitia Pengadaan UNPAM
                  </p>
                  <p className="text-[9px] text-slate-400">
                    Universitas Pamulang (UNPAM)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Pengaturan TTD & Stempel Digital Direktur Utama */}
      <DirectorSignatureModal
        isOpen={isSigModalOpen}
        onClose={() => setIsSigModalOpen(false)}
      />
    </div>
  );
};
