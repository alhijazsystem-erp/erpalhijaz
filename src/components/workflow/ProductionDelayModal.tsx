'use client';

import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Calendar, 
  Clock, 
  X, 
  CheckCircle2, 
  AlertOctagon, 
  User, 
  FileText, 
  Trash2,
  ArrowRight
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { ProductionDelayIssue } from '@/lib/types';
import { formatDateIndo } from '@/lib/utils';

interface ProductionDelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  onSaveDelay: (delayData: ProductionDelayIssue | null) => void;
}

const DEPARTMENTS = [
  'Meja Potong / Cutting',
  'Meja Sablon (DTF / Plastisol)',
  'Mesin Bordir Komputer',
  'Operator Jahit / Sewing',
  'Finishing, QC & Packing',
  'Purchasing (Bahan Baku)',
  'Desain Grafis',
];

const DELAY_CATEGORIES = [
  'Keterlambatan Kiriman Kain dari Supplier',
  'Kerusakan / Perbaikan Mesin (Jahit / Bordir / Press)',
  'Cacat Kain / Sablon Gagal (Perlu Cutting Ulang)',
  'Beban Antrean Produksi Melebihi Kapasitas',
  'Permintaan Revisi Desain / Ukuran oleh Klien',
  'Kendala Aksesoris / Label Belum Tiba',
  'Lainnya (Jelaskan di Catatan)',
];

export const ProductionDelayModal: React.FC<ProductionDelayModalProps> = ({
  isOpen,
  onClose,
  order,
  onSaveDelay,
}) => {
  const existing = order.productionDelay;

  const [department, setDepartment] = useState<string>(existing?.department || DEPARTMENTS[0]);
  const [reasonCategory, setReasonCategory] = useState<string>(existing?.reasonCategory || DELAY_CATEGORIES[0]);
  const [description, setDescription] = useState<string>(existing?.description || '');
  const [revisedDeadline, setRevisedDeadline] = useState<string>(existing?.revisedDeadline || '');
  const [reportedBy, setReportedBy] = useState<string>(existing?.reportedBy || 'Kepala Meja Produksi');

  useEffect(() => {
    if (isOpen) {
      if (order.productionDelay) {
        setDepartment(order.productionDelay.department || DEPARTMENTS[0]);
        setReasonCategory(order.productionDelay.reasonCategory || DELAY_CATEGORIES[0]);
        setDescription(order.productionDelay.description || '');
        setRevisedDeadline(order.productionDelay.revisedDeadline || '');
        setReportedBy(order.productionDelay.reportedBy || 'Kepala Meja Produksi');
      } else {
        setDepartment(DEPARTMENTS[0]);
        setReasonCategory(DELAY_CATEGORIES[0]);
        setDescription('');
        // Default revised deadline: 2 days after original deadline if available
        setRevisedDeadline('');
        setReportedBy('Kepala Meja Produksi');
      }
    }
  }, [isOpen, order]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      alert('Mohon isi deskripsi kendala yang terjadi.');
      return;
    }
    if (!revisedDeadline) {
      alert('Mohon tentukan estimasi tanggal selesai baru.');
      return;
    }

    const newDelay: ProductionDelayIssue = {
      hasDelay: true,
      reportedAt: `${new Date().toLocaleDateString('id-ID')} ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
      department,
      reasonCategory,
      description: description.trim(),
      originalDeadline: order.deadline,
      revisedDeadline,
      reportedBy: reportedBy.trim() || 'Tim Meja Produksi',
      status: 'PENDING_RESOLVE',
    };

    onSaveDelay(newDelay);
  };

  const handleResolve = () => {
    if (window.confirm('Tandai kendala ini telah teratasi dan produksi kembali lancar sesuai target?')) {
      onSaveDelay(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-rose-950 via-slate-900 to-amber-950 p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-white flex items-center gap-2">
                <span>Laporan Kendala Produksi & Revisi Deadline</span>
              </h2>
              <p className="text-xs text-rose-300 font-medium">
                Pencatatan Resmi Kendala Meja Kerja & SPK Workshop
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Order Details Brief */}
        <div className="bg-rose-50 border-b border-rose-100 px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="text-slate-500 font-semibold">No. SPK:</span>
            <b className="font-mono text-slate-950 ml-1.5 bg-white px-2 py-0.5 rounded border border-rose-200">{order.spkNumber}</b>
            <span className="text-slate-600 ml-2">({order.customerName})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold">Deadline Awal:</span>
            <b className="font-mono text-slate-900 bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
              {order.deadline}
            </b>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Divisi & Kategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Divisi Yang Mengalami Kendala: *
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs bg-slate-50 text-slate-900 font-semibold focus:outline-none focus:border-rose-600"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Kategori Kendala: *
              </label>
              <select
                value={reasonCategory}
                onChange={(e) => setReasonCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs bg-slate-50 text-slate-900 font-semibold focus:outline-none focus:border-rose-600 truncate"
              >
                {DELAY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Rincian Deskripsi Kendala */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Rincian Kronologi & Penyebab Kendala: *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Supplier kain Combed 20s kehabisan stok warna Sage Green, kain pengganti baru tiba 2 hari lagi. Pemotongan pola kain terpaksa ditunda."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-600 font-medium bg-white"
            />
          </div>

          {/* Estimasi Tanggal Selesai Baru (Revised Deadline) */}
          <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black text-amber-950 uppercase tracking-wider">
                Estimasi Target Selesai Baru (Revised Deadline): *
              </label>
              <span className="text-[10px] font-bold text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded">
                Wajib Diisi
              </span>
            </div>
            
            <div className="flex items-center gap-3">
              <input
                type="date"
                required
                value={revisedDeadline}
                onChange={(e) => setRevisedDeadline(e.target.value)}
                className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-rose-600 shadow-sm flex-1"
              />
              <span className="text-xs text-slate-500 font-medium">
                Deadline Awal: <b className="text-slate-800">{order.deadline}</b>
              </span>
            </div>
          </div>

          {/* Nama Penanggung Jawab Pelapor */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Nama Operator / Penanggung Jawab Pelapor: *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                placeholder="Contoh: Budi Santoso (Kepala Potong)"
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-600 font-medium bg-white"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 italic">
            * Laporan kendala ini otomatis tercatat di lembar cetak SPK fisik meja produksi, dashboard rantai estafet, serta memberi peringatan ke tim manajemen & marketing.
          </p>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              {existing?.hasDelay && (
                <button
                  type="button"
                  onClick={handleResolve}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 px-3.5 py-2 text-xs font-bold transition-all cursor-pointer"
                  title="Hapus status kendala dan tandai produksi kembali normal"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <span>Kendala Selesai (On Schedule)</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>

              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white font-black text-xs px-5 py-2 shadow-md shadow-rose-600/30 transition-all cursor-pointer active:scale-95"
              >
                <AlertTriangle className="h-4 w-4" />
                <span>Simpan Laporan Kendala</span>
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};
