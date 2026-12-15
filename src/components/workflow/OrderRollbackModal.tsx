'use client';

import React, { useState, useMemo } from 'react';
import { 
  RotateCcw, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldAlert, 
  ArrowLeft, 
  FileText, 
  Layers, 
  Trash2,
  Lock
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';
import { getProductionCategory } from '@/lib/productCategory';

interface OrderRollbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  onConfirmRollback: (order: MockOrder, targetStage: WorkflowStage, reason: string) => Promise<void> | void;
}

interface StageStepOption {
  key: WorkflowStage;
  stepNumber: string;
  deptName: string;
  desc: string;
}

const ALL_STAGES_SEQUENCE: StageStepOption[] = [
  { key: 'WAITING_DP', stepNumber: '01', deptName: 'Marketing / Keuangan', desc: 'Verifikasi DP 50% & Terbitkan Invoice' },
  { key: 'WAITING_DESIGN', stepNumber: '02', deptName: 'Desain Grafis', desc: 'Mockup & Approval Desain Konsumen' },
  { key: 'WAITING_PURCHASING', stepNumber: '03', deptName: 'Purchasing (Pengadaan Bahan)', desc: 'Belanja Kain, Aksesoris & Input Stok Gudang' },
  { key: 'CUTTING', stepNumber: '04', deptName: 'Meja Potong / Cutting', desc: 'Pemotongan Pola Kain Pakaian' },
  { key: 'APPLICATION', stepNumber: '05', deptName: 'Sablon & Bordir Komputer', desc: 'Aplikasi Sablon DTF / Plastisol / Bordir' },
  { key: 'SEWING', stepNumber: '06', deptName: 'Penjahit & CMT', desc: 'Perakitan & Penjahitan Pakaian' },
  { key: 'QC_PACKING', stepNumber: '07', deptName: 'Finishing, QC & Packing', desc: 'Buang Benang, Steam, & Polybag' },
  { key: 'WAITING_FINAL_PAYMENT', stepNumber: '08', deptName: 'Keuangan / Marketing (Pelunasan)', desc: 'Penagihan Pelunasan 100% & Ongkir' },
  { key: 'WAITING_SHIPPING', stepNumber: '09', deptName: 'Purchasing & Shipping (Ekspedisi)', desc: 'Packing Kardus & Input Resi Kurir' },
];

export const OrderRollbackModal: React.FC<OrderRollbackModalProps> = ({
  isOpen,
  onClose,
  order,
  onConfirmRollback,
}) => {
  const isPercetakan = getProductionCategory(order) === 'PERCETAKAN';

  // Saring stasiun sesuai kategori produksi
  const relevantSequence = useMemo(() => {
    if (isPercetakan) {
      return ALL_STAGES_SEQUENCE.filter((s) => !['WAITING_PURCHASING', 'CUTTING', 'SEWING', 'QC_PACKING'].includes(s.key));
    }
    return ALL_STAGES_SEQUENCE;
  }, [isPercetakan]);

  // Cari posisi tahap saat ini
  const currentStageIndex = useMemo(() => {
    const rawStatus = order.productionStatus as string;
    const status = rawStatus === 'FINISHING' ? 'QC_PACKING' : order.productionStatus;
    const idx = relevantSequence.findIndex((s) => s.key === status);
    return idx !== -1 ? idx : 0;
  }, [order.productionStatus, relevantSequence]);

  // Daftar tahap sebelumnya yang valid untuk dimundurkan
  const validPreviousStages = useMemo(() => {
    if (currentStageIndex <= 0) return [];
    return relevantSequence.slice(0, currentStageIndex).reverse();
  }, [currentStageIndex, relevantSequence]);

  const immediatePreviousStage = validPreviousStages[0]?.key || 'WAITING_DP';

  const [selectedTargetStage, setSelectedTargetStage] = useState<WorkflowStage>(immediatePreviousStage);
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentStageInfo = relevantSequence[currentStageIndex] || {
    key: order.productionStatus,
    stepNumber: '--',
    deptName: order.productionStatus,
    desc: 'Tahap aktif saat ini',
  };

  const targetStageInfo = relevantSequence.find((s) => s.key === selectedTargetStage) || validPreviousStages[0];

  const handleExecute = async () => {
    if (!selectedTargetStage) return;
    try {
      setIsSubmitting(true);
      await onConfirmRollback(order, selectedTargetStage, reason.trim());
      onClose();
    } catch (err: any) {
      alert(`Gagal memundurkan SPK: ${err.message || 'Terjadi kesalahan'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Modal - Khusus Owner */}
        <div className="bg-gradient-to-r from-rose-950 via-slate-950 to-slate-900 p-4 sm:p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-600 to-rose-500 text-white shadow-md shrink-0">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/40 text-[10px] font-black tracking-wider uppercase">
                  Wewenang Khusus Owner
                </span>
              </div>
              <h2 className="text-base font-black tracking-tight text-white mt-0.5">
                Mundurkan Tahap SPK (Rollback)
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-2xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body Modal */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          
          {/* Info SPK */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-sm text-slate-900">{order.spkNumber}</span>
                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-bold text-[10px]">
                  {order.productType || 'Pakaian'}
                </span>
              </div>
              <p className="text-slate-600 text-xs font-semibold mt-0.5">
                Klien: <strong className="text-slate-900">{order.customerName}</strong>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-slate-500 font-medium block">Tahap Saat Ini:</span>
              <span className="inline-block mt-0.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px]">
                {currentStageInfo.stepNumber} - {currentStageInfo.deptName}
              </span>
            </div>
          </div>

          {/* Pilihan Tahap Tujuan Mundur */}
          <div className="space-y-2">
            <label className="block text-xs font-black text-slate-800">
              Pilih Tahap Tujuan Mundur (Rollback): *
            </label>
            <p className="text-[11px] text-slate-500">
              Pilih divisi atau tahapan tempat pesanan ini harus dikembalikan.
            </p>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {validPreviousStages.map((stg) => {
                const isSelected = selectedTargetStage === stg.key;
                return (
                  <label
                    key={stg.key}
                    onClick={() => setSelectedTargetStage(stg.key)}
                    className={`flex items-start gap-3 p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                      isSelected 
                        ? 'border-rose-500 bg-rose-50/60 shadow-xs' 
                        : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="targetStage"
                      checked={isSelected}
                      onChange={() => setSelectedTargetStage(stg.key)}
                      className="mt-1 h-4 w-4 text-rose-600 focus:ring-rose-500"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-black">
                          Step {stg.stepNumber}
                        </span>
                        <strong className="text-xs text-slate-900">{stg.deptName}</strong>
                        {stg.key === immediatePreviousStage && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                            (Tahap Sebelumnya)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">{stg.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Peringatan Konsekuensi Data Purging */}
          <div className="p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
              <h4 className="text-xs font-black uppercase tracking-wider text-rose-900">
                Konsekuensi Pembersihan Data Otomatis:
              </h4>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[11px] text-rose-900/90 font-medium">
              <li>
                <strong>Foto bukti pengerjaan</strong> yang diunggah pada tahap saat ini ({currentStageInfo.deptName}) akan <strong>dihapus permanen</strong> dari riwayat SPK.
              </li>
              <li>
                Jika dimundurkan ke tahap sebelum <em>Meja Potong / Purchasing</em>, <strong>stok bahan baku di gudang</strong> dan <strong>transaksi kas belanja bahan</strong> yang terlanjur terinput untuk SPK ini akan <strong>otomatis dibersihkan kembali</strong> ke status belum terisi.
              </li>
              <li>
                Antrean estafet pabrik akan kembali menunggu proses pengerjaan di divisi <strong>{targetStageInfo?.deptName || selectedTargetStage}</strong>.
              </li>
            </ul>
          </div>

          {/* Alasan Pemunduran (Opsional) */}
          <div className="space-y-1">
            <label className="block text-xs font-black text-slate-800">
              Alasan Pemunduran Tahap (Opsional):
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Tertekan tidak sengaja / Bahan perlu diganti suplier baru / Setting sablon perlu revisi..."
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium shadow-2xs"
            />
          </div>

        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold border border-slate-300 cursor-pointer transition-colors shadow-2xs"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isSubmitting || !selectedTargetStage}
            onClick={handleExecute}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-white shadow-md transition-all ${
              !isSubmitting && selectedTargetStage
                ? 'bg-rose-600 hover:bg-rose-700 active:scale-95 cursor-pointer shadow-rose-600/30'
                : 'bg-slate-300 cursor-not-allowed opacity-60 shadow-none'
            }`}
          >
            {isSubmitting ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Memundurkan SPK...</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" />
                <span>Mundurkan SPK & Bersihkan Data</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
