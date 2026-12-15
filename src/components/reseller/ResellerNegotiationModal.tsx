'use client';

import React, { useState, useRef } from 'react';
import { 
  X, 
  Send, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight,
  TrendingDown,
  DollarSign,
  Package,
  Layers,
  MessageSquare,
  Camera,
  Upload,
  Trash2,
  Image as ImageIcon
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { submitResellerPriceProposalAction } from '@/actions/members_resellers';
import { ResellerPriceProposal, RESELLER_ADMIN_CLEAN_PHONE, createWhatsAppDirectUrl } from '@/lib/memberResellerHelpers';
import { compressImageClient } from '@/lib/imageCompression';

export interface ResellerNegotiationModalProps {
  isOpen: boolean;
  onClose: () => void;
  reseller: {
    id: string;
    fullName: string;
    storeName?: string;
    phone: string;
  };
  productName: string;
  fabricName: string;
  sleeveType: 'SHORT' | 'LONG';
  applicationName: string;
  qty: number;
  currentResellerCost: number;
  initialTargetBudget?: number;
  onSuccess?: (proposal: ResellerPriceProposal) => void;
}

export const ResellerNegotiationModal: React.FC<ResellerNegotiationModalProps> = ({
  isOpen,
  onClose,
  reseller,
  productName,
  fabricName,
  sleeveType,
  applicationName,
  qty,
  currentResellerCost,
  initialTargetBudget,
  onSuccess
}) => {
  if (!isOpen) return null;

  const [clientBudget, setClientBudget] = useState<number>(initialTargetBudget || Math.round(currentResellerCost * 0.9));
  const [clientName, setClientName] = useState('');
  const [projectCategory, setProjectCategory] = useState<ResellerPriceProposal['projectCategory']>('KOMUNITAS');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string>('');
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<{ proposal: ResellerPriceProposal; waUrl?: string } | null>(null);

  const diffPerPcs = clientBudget - currentResellerCost;
  const isBudgetLowerThanCost = diffPerPcs < 0;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressingPhoto(true);
    setPhotoName(file.name);
    try {
      const compressed = await compressImageClient(file, 1200, 1200, 0.82);
      setPhotoUrl(compressed);
    } catch (err: any) {
      console.error('Error compressing photo:', err);
      alert('Gagal mengompresi gambar, coba gunakan foto lain.');
    } finally {
      setIsCompressingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientBudget || clientBudget <= 10000) {
      alert('Mohon masukkan target budget konsumen yang valid!');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitResellerPriceProposalAction({
        resellerId: reseller.id,
        resellerName: reseller.fullName,
        resellerStoreName: reseller.storeName,
        resellerPhone: reseller.phone,
        productName,
        fabricName,
        sleeveType,
        applicationName,
        qty,
        clientTargetBudgetPerPcs: clientBudget,
        currentResellerCostPerPcs: currentResellerCost,
        projectCategory,
        clientName: clientName.trim() || undefined,
        photoUrl: photoUrl || undefined,
        notes: notes.trim() || 'Mohon bantuan review harga spesial atau rekayasa spesifikasi bahan agar masuk budget klien.'
      });

      if (res.success && res.data) {
        setSubmittedData({
          proposal: res.data,
          waUrl: res.waUrl
        });

        // Simpan juga ke riwayat lokal di browser reseller
        try {
          const localList: ResellerPriceProposal[] = JSON.parse(localStorage.getItem('armey_reseller_price_proposals') || '[]');
          localList.unshift(res.data);
          localStorage.setItem('armey_reseller_price_proposals', JSON.stringify(localList));
        } catch (e) {
          console.error('Failed to sync to localStorage', e);
        }

        if (onSuccess) {
          onSuccess(res.data);
        }
      } else {
        alert(res.error || 'Gagal mengirim pengajuan negosiasi.');
      }
    } catch (err: any) {
      alert(err.message || 'Terjadi kesalahan sistem saat mengajukan nego.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-auto animate-fadeIn">
        {/* Modal Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
              🤝
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Ajukan Nego Harga Khusus / Proyek</h3>
              <p className="text-[11px] text-slate-300">Konsultasikan budget ketat klien ke Tim Produksi Pabrik AL HIJAZ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        {submittedData ? (
          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-black text-slate-900">Pengajuan Nego Berhasil Dikirim!</h4>
              <p className="text-xs text-slate-500 font-mono font-bold">
                ID Pengajuan: #{submittedData.proposal.id}
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed pt-2">
                Data penawaran khusus Anda telah tercatat di antrean review tim manajemen produksi AL HIJAZ. Anda dapat langsung mendiskusikan opsi rekayasa bahan via WhatsApp Admin Produksi:
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-left space-y-1.5 font-medium">
              <p className="flex justify-between">
                <span className="text-slate-500">Item Pesanan:</span>
                <b className="text-slate-800">{productName} ({qty} Pcs)</b>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Bahan & Aplikasi:</span>
                <b className="text-slate-800">{fabricName} &bull; {applicationName}</b>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Target Budget Klien:</span>
                <b className="text-amber-700 font-mono font-bold">{formatRupiah(clientBudget)} / pcs</b>
              </p>
              {submittedData.proposal.photoUrl && (
                <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                  <img
                    src={submittedData.proposal.photoUrl}
                    alt="Lampiran Desain"
                    className="h-10 w-10 rounded-lg object-cover border border-slate-300 shadow-2xs"
                  />
                  <span className="text-[11px] text-slate-600 font-semibold">Foto referensi desain terlampir</span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              {submittedData.waUrl && (
                <a
                  href={submittedData.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Kirim Detail ke WA Admin Produksi</span>
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Selesai & Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {/* Spek Saat Ini */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1.5">
              <div className="flex items-center justify-between text-indigo-950 font-bold">
                <span className="flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{productName} &bull; {qty} Pcs</span>
                </span>
                <span className="text-[11px] font-mono bg-indigo-200/60 px-2 py-0.5 rounded text-indigo-900">
                  Spek Terpilih
                </span>
              </div>
              <p className="text-[11px] text-indigo-900/80">
                Bahan: <b>{fabricName}</b> ({sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'}) &bull; Sablon/Bordir: <b>{applicationName}</b>
              </p>
              <p className="text-[11px] text-slate-600 pt-1 border-t border-indigo-100 flex justify-between">
                <span>Modal Normal Reseller Saat Ini:</span>
                <b className="font-mono text-slate-900">{formatRupiah(currentResellerCost)} / pcs</b>
              </p>
            </div>

            {/* Input Target Budget Konsumen */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800">
                  Target Budget / Harga yang Diajukan Konsumen (Per Pcs) *
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Batas Kemampuan Klien</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rp</span>
                <input
                  type="number"
                  required
                  min="15000"
                  step="500"
                  value={clientBudget}
                  onChange={(e) => setClientBudget(Number(e.target.value))}
                  placeholder="Contoh: 55000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-slate-900 font-mono focus:outline-none focus:border-indigo-600 focus:bg-white"
                />
              </div>

              {/* Status Banding */}
              <div className={`p-2.5 rounded-xl border flex items-center justify-between text-[11px] ${
                isBudgetLowerThanCost
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}>
                <span className="flex items-center gap-1.5 font-medium">
                  {isBudgetLowerThanCost ? (
                    <>
                      <TrendingDown className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>Budget di bawah modal normal pabrik:</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Budget masuk modal normal (Ajukan best volume price):</span>
                    </>
                  )}
                </span>
                <b className="font-mono font-black">
                  {diffPerPcs < 0 ? `- ${formatRupiah(Math.abs(diffPerPcs))}` : `+ ${formatRupiah(diffPerPcs)}`} / pcs
                </b>
              </div>
            </div>

            {/* Form Informasi Proyek */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Klien / Instansi / Event</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Contoh: BEM Unpad / Dinas PU"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori Klien</label>
                <select
                  value={projectCategory}
                  onChange={(e) => setProjectCategory(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white"
                >
                  <option value="KAMPUS_SEKOLAH">Kampus / Sekolah / Mahasiswa</option>
                  <option value="KOMUNITAS">Komunitas / Klub / Hobi</option>
                  <option value="INSTANSI_PEMERINTAH">Instansi Pemerintah / BUMN</option>
                  <option value="PERUSAHAAN">Perusahaan Swasta / Korporasi</option>
                  <option value="EVENT">Event / Festival / Olahraga</option>
                  <option value="LAINNYA">Brand Clothing / Lainnya</option>
                </select>
              </div>
            </div>

            {/* Upload Foto Mockup / Referensi Desain */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Foto Mockup / Referensi Desain Pakaian (Disarankan)</span>
                </label>
                <span className="text-[10px] text-slate-400">JPG, PNG, WebP</span>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              {photoUrl ? (
                <div className="relative rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-2.5 flex items-center gap-3">
                  <img
                    src={photoUrl}
                    alt="Preview Mockup Referensi"
                    className="h-16 w-16 rounded-xl object-cover border border-indigo-300 shrink-0 shadow-xs"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {photoName || 'Foto Desain Referensi'}
                    </p>
                    <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Foto siap dilampirkan ke Tim AL HIJAZ</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl(null);
                      setPhotoName('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                    title="Hapus Foto"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isCompressingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-indigo-50/30 text-slate-600 transition-all flex flex-col items-center justify-center gap-1 cursor-pointer group"
                >
                  <div className="h-8 w-8 rounded-full bg-slate-200 group-hover:bg-indigo-100 group-hover:text-indigo-600 flex items-center justify-center text-slate-500 transition-colors">
                    <Upload className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-900">
                    {isCompressingPhoto ? 'Sedang memproses foto...' : 'Klik untuk Upload Foto Mockup / Referensi Desain'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Bantu tim AL HIJAZ melihat detail penempatan sablon, bordir, atau pola pakaian
                  </span>
                </button>
              )}
            </div>

            {/* Alasan Negosiasi & Permintaan Khusus */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Alasan Negosiasi / Permintaan Rekayasa Bahan Pabrik *
              </label>
              <textarea
                rows={3}
                required
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Klien tender butuh harga Rp 55.000/pcs untuk 200 pcs. Ada tawaran vendor lain di Rp 57.000. Mohon tim AL HIJAZ berikan rekomendasi apakah ada alternatif bahan (misal Combed 30s) atau diskon khusus agar order bisa masuk."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white leading-relaxed"
              />
            </div>

            {/* Informasi Bantuan Rekayasa Bahan */}
            <div className="p-3 rounded-xl bg-slate-100 text-slate-600 text-[11px] leading-relaxed flex items-start gap-2">
              <HelpCircle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Tim produksi AL HIJAZ akan memeriksa efisiensi pola potong dan ketersediaan stok bahan. Jika budget tidak memungkinkan, tim AL HIJAZ akan menawarkan opsi alternatif spesifikasi agar reseller tetap mengantongi laba.
              </span>
            </div>

            {/* Tombol Action */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl text-slate-500 hover:bg-slate-100 font-bold cursor-pointer"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-black flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'Mengirim...' : 'Kirim Pengajuan ke Tim AL HIJAZ 🚀'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
