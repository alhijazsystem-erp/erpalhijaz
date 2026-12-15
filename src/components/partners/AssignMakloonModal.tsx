'use client';

import React, { useState } from 'react';
import { 
  X, 
  Send, 
  ExternalLink, 
  Copy, 
  Check, 
  Palette, 
  Scissors, 
  Shirt, 
  Coins, 
  Calendar, 
  User, 
  Phone, 
  FileText, 
  CheckCircle2, 
  Layers 
} from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { INITIAL_PRODUCTION_PARTNERS, MakloonCategory, ProductionPartner } from '@/lib/partnerData';

interface AssignMakloonModalProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AssignMakloonModal: React.FC<AssignMakloonModalProps> = ({
  order,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [category, setCategory] = useState<MakloonCategory>('SABLON_DTF');
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [ratePerUnit, setRatePerUnit] = useState<number>(5000);
  const [totalQty, setTotalQty] = useState<number>(order?.totalQty || 100);
  const [deadline, setDeadline] = useState(order?.deadline || '');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [assignedResult, setAssignedResult] = useState<{
    portalLink: string;
    whatsappUrl: string;
    task: any;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Quick auto-fill dari daftar master mitra
  const handleSelectPredefinedPartner = (p: ProductionPartner) => {
    setPartnerName(p.name);
    setPartnerPhone(p.phone);
    setCategory(p.category);
    if (p.category === 'SABLON_DTF') setRatePerUnit(6000);
    else if (p.category === 'BORDIR_KOMPUTER') setRatePerUnit(5000);
    else if (p.category === 'CMT_JAHIT') setRatePerUnit(15000);
  };

  const totalCost = (Number(ratePerUnit) || 0) * (Number(totalQty) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim() || !partnerPhone.trim()) {
      alert('Mohon isi nama mitra dan nomor WhatsApp mitra!');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/mitra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'assign_task',
          orderId: order.id,
          partnerName,
          partnerPhone,
          category,
          ratePerUnit,
          totalQty,
          deadline,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menugaskan maklon');
      }

      setAssignedResult({
        portalLink: data.portalLink,
        whatsappUrl: data.whatsappUrl,
        task: data.task,
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      alert(`Gagal: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = () => {
    if (!assignedResult) return;
    navigator.clipboard.writeText(assignedResult.portalLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-100">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 tracking-tight">
                Tugaskan Pekerjaan ke Mitra Produksi
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {order.spkNumber} &bull; {order.productType} ({order.totalQty} Pcs)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* JIKA SUDAH SUKSES DITUGASKAN */}
        {assignedResult ? (
          <div className="space-y-4 py-2 animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <div className="inline-flex p-2 rounded-full bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h4 className="text-sm font-black text-emerald-950">
                Pekerjaan Berhasil Ditugaskan ke Mitra!
              </h4>
              <p className="text-xs text-emerald-800 max-w-md mx-auto">
                Tautan portal mitra telah dibuat. Mitra dapat langsung melihat mockup visual, instruksi ukuran, dan mengonfirmasi progres pengerjaan secara mandiri.
              </p>
            </div>

            {/* Link Portal Box */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Tautan Akses Portal Mitra (Magic Link)
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={assignedResult.portalLink}
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-700 select-all"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-xs transition-all active:scale-95"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>

            {/* Tombol Kirim WhatsApp */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              <a
                href={assignedResult.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all active:scale-95 text-center"
              >
                <Send className="h-4 w-4" />
                <span>Kirim SPK ke WhatsApp Mitra Sekarang</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Selesai / Tutup
              </button>
            </div>
          </div>
        ) : (
          /* FORM PENUGASAN */
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Quick Select dari Mitra Rekomendasi */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 block">
                Pilih Cepat Mitra Rekomendasi AL HIJAZ:
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {INITIAL_PRODUCTION_PARTNERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPredefinedPartner(p)}
                    className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs text-slate-700 transition-colors cursor-pointer"
                  >
                    {p.category === 'SABLON_DTF' && <Palette className="h-3.5 w-3.5 text-orange-600" />}
                    {p.category === 'BORDIR_KOMPUTER' && <Shirt className="h-3.5 w-3.5 text-indigo-600" />}
                    {p.category === 'CMT_JAHIT' && <Scissors className="h-3.5 w-3.5 text-emerald-600" />}
                    <span className="font-bold text-[11px] truncate max-w-[130px]">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Kategori Pekerjaan */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Kategori Pekerjaan Maklon</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'SABLON_DTF', label: 'Sablon DTF / Manual', icon: Palette },
                  { key: 'BORDIR_KOMPUTER', label: 'Bordir Komputer', icon: Shirt },
                  { key: 'CMT_JAHIT', label: 'CMT Jahit & Obras', icon: Scissors },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = category === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setCategory(item.key as any)}
                      className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-[11px] font-bold leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nama & Nomor WA Mitra */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <span>Nama Mitra / Workshop</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bordir Tajima Jaya"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span>No. WhatsApp Mitra</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="0812xxxxxxx"
                  value={partnerPhone}
                  onChange={(e) => setPartnerPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Tarif & Kuantiti */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Coins className="h-3.5 w-3.5 text-slate-400" />
                  <span>Tarif per Pcs (Rp)</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="500"
                  value={ratePerUnit}
                  onChange={(e) => setRatePerUnit(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Jumlah (Pcs)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={totalQty}
                  onChange={(e) => setTotalQty(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>Target Deadline</span>
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Total Biaya Banner */}
            <div className="p-3 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                  Estimasi Total Ongkos Maklon
                </span>
                <span className="text-xs text-indigo-300">
                  {totalQty} Pcs &times; {formatRupiah(ratePerUnit)}
                </span>
              </div>
              <span className="text-lg font-black font-mono text-emerald-400">
                {formatRupiah(totalCost)}
              </span>
            </div>

            {/* Catatan / Instruksi Khusus */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-slate-400" />
                <span>Instruksi Khusus untuk Mitra (Opsional)</span>
              </label>
              <textarea
                rows={2}
                placeholder="Contoh: Mohon pakai benang warna emas, ukuran bordir dada kiri 7.5cm, press sablon 160°C."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>{isSubmitting ? 'Memproses...' : 'Tugaskan & Buat Tautan WA'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
