'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  CreditCard, 
  CheckCircle2, 
  Check, 
  DollarSign, 
  Calendar, 
  FileText, 
  Upload, 
  Image as ImageIcon,
  Building2,
  Wallet,
  QrCode,
  ShieldCheck,
  Loader2,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole, WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { getCurrentLoggedInEmployee } from '@/lib/officialEmployeesData';
import { uploadFileToServer, uploadDataUrlToServer } from '@/lib/uploadService';

interface RelayPaymentRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  initialType?: 'DP' | 'DP_LANJUTAN' | 'PELUNASAN';
  currentRole: UserRole;
  onPaymentSuccess?: (updatedOrder: MockOrder, newTransaction: any) => void;
  advanceRelayOnSuccess?: boolean;
  nextStage?: WorkflowStage;
  nextStageLabel?: string;
  onAdvanceRelay?: (
    orderId: string, 
    nextStage: WorkflowStage, 
    notice: string, 
    photos?: ProductionPhotoProof[],
    additionalUpdates?: Partial<MockOrder>
  ) => void;
}

export const RelayPaymentRecordModal: React.FC<RelayPaymentRecordModalProps> = ({
  isOpen,
  onClose,
  order,
  initialType = 'DP',
  currentRole,
  onPaymentSuccess,
  advanceRelayOnSuccess = false,
  nextStage = 'WAITING_DESIGN',
  nextStageLabel = 'Desain Grafis',
  onAdvanceRelay,
}) => {
  // Kalkulasi rekomendasi nominal
  const totalPrice = Number(order.totalPrice || 0);
  const currentDp = Number(order.dpAmount || 0);
  const hasRecordedPayments = Array.isArray(order.payments) && order.payments.length > 0;
  const isFirstPayment = !hasRecordedPayments && (order.paymentStatus === 'UNPAID' || order.productionStatus === 'WAITING_DP');
  const actualCurrentDp = isFirstPayment ? 0 : currentDp;
  const defaultRemaining = Math.max(0, totalPrice - actualCurrentDp);
  const remaining = Number(order.remainingAmount !== undefined ? order.remainingAmount : defaultRemaining);

  const [paymentType, setPaymentType] = useState<'DP' | 'DP_LANJUTAN' | 'PELUNASAN'>(() => {
    if (initialType === 'PELUNASAN') return 'PELUNASAN';
    if (isFirstPayment) return 'DP';
    if (initialType === 'DP_LANJUTAN' || hasRecordedPayments) return 'DP_LANJUTAN';
    return 'DP';
  });
  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<'BCA' | 'MANDIRI' | 'PETTY_CASH' | 'QRIS'>('BCA');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');
  const [proofUrl, setProofUrl] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const currentEmp = getCurrentLoggedInEmployee();
  const operatorName = currentEmp ? `${currentEmp.fullName} (${currentEmp.position || currentEmp.division})` : 'Marketing / Keuangan';

  useEffect(() => {
    if (initialType === 'PELUNASAN') {
      setPaymentType('PELUNASAN');
      setAmount(remaining > 0 ? remaining : Math.max(0, totalPrice - actualCurrentDp));
    } else if (!isFirstPayment && (hasRecordedPayments || initialType === 'DP_LANJUTAN')) {
      setPaymentType('DP_LANJUTAN');
      // Rekomendasi DP ke-2: sisa tagihan jika kecil atau separuh dari sisa tagihan
      const rec = remaining > 0 ? (remaining <= 1000000 ? remaining : Math.round(remaining * 0.5)) : 0;
      setAmount(rec);
    } else {
      setPaymentType('DP');
      // Rekomendasi DP Awal: 50% total tagihan
      const recDp = Math.round(totalPrice * 0.5);
      setAmount(recDp);
    }
    setErrorMessage('');
  }, [initialType, order.id, totalPrice, currentDp, remaining, isFirstPayment, hasRecordedPayments, actualCurrentDp]);

  if (!isOpen) return null;

  // RBAC check
  const isAuthorized = ['owner', 'admin', 'marketing'].includes(currentRole);
  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
        <div className="max-w-md w-full rounded-2xl bg-white p-6 shadow-2xl text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <X className="h-7 w-7" />
          </div>
          <h3 className="text-base font-black text-slate-900">Akses Ditolak</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Pencatatan pembayaran DP dan Pelunasan hanya dapat dilakukan oleh role <b>Marketing</b>, <b>Admin</b>, atau <b>Owner</b>. Divisi teknis workshop tidak memiliki otorisasi finansial.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>
      </div>
    );
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    // Pratinjau instan lokal untuk tampilan visual antarmuka
    const instantLocalUrl = URL.createObjectURL(file);
    setPreviewUrl(instantLocalUrl);
    setErrorMessage('');

    setIsUploadingProof(true);
    try {
      const result = await uploadFileToServer(file, 'proofs');
      if (result && result.success && result.url) {
        setProofUrl(result.url);
      } else {
        throw new Error(result?.error || 'Gagal mengunggah file ke server');
      }
    } catch (err: any) {
      console.warn('Gagal unggah berkas bukti ke server via multipart, fallback data URL...', err);
      const reader = new FileReader();
      reader.onload = async (rev) => {
        const dataUrl = rev.target?.result as string;
        if (dataUrl) {
          const bgResult = await uploadDataUrlToServer(dataUrl, file.name || `proof_${Date.now()}.jpg`, 'proofs');
          if (bgResult && bgResult.success && bgResult.url) {
            setProofUrl(bgResult.url);
          } else {
            setErrorMessage('Gagal menyimpan foto bukti ke server. Silakan coba pilih ulang foto.');
          }
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingProof(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      setErrorMessage('Nominal pembayaran harus lebih dari Rp 0');
      return;
    }

    if (isUploadingProof) {
      setErrorMessage('Mohon tunggu sejenak, foto bukti sedang dalam proses pengunggahan ke server.');
      return;
    }

    let finalProofUrl = proofUrl;
    // Jika user memilih file namun URL permanen belum selesai atau masih blob, selesaikan upload
    if (selectedFile && (!finalProofUrl || finalProofUrl.startsWith('blob:'))) {
      setIsUploadingProof(true);
      try {
        const uploadRes = await uploadFileToServer(selectedFile, 'proofs');
        if (uploadRes && uploadRes.success && uploadRes.url) {
          finalProofUrl = uploadRes.url;
          setProofUrl(uploadRes.url);
        } else {
          throw new Error('Gagal mengunggah foto ke penyimpanan server');
        }
      } catch (err: any) {
        setIsUploadingProof(false);
        setErrorMessage('Gagal mengunggah foto bukti ke server: ' + (err.message || 'Koneksi terputus'));
        return;
      }
      setIsUploadingProof(false);
    }

    if (advanceRelayOnSuccess && (!finalProofUrl || finalProofUrl.startsWith('blob:'))) {
      setErrorMessage('⚠️ SYARAT WAJIB ESTAFET: Anda wajib mengunggah foto bukti pembayaran transfer / struk sebelum pesanan dapat diteruskan ke Tim Desain Grafis!');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        paymentType,
        amount,
        method,
        date,
        notes: notes.trim(),
        proofUrl: finalProofUrl,
        operatorName,
        userRole: currentRole,
      };

      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get('content-type') || '';
      let json: any = null;
      if (contentType.includes('application/json')) {
        try {
          json = await res.json();
        } catch (parseErr) {
          console.warn('JSON parse error:', parseErr);
        }
      }

      if (!res.ok) {
        if (res.status === 502 || res.status === 503 || res.status === 504) {
          throw new Error('Layanan server sedang melakukan pembaruan otomatis. Silakan klik simpan kembali dalam beberapa detik.');
        }
        throw new Error(json?.message || `Server merespons kode status ${res.status}. Silakan coba kembali.`);
      }

      if (!json || !json.success) {
        throw new Error(json?.message || 'Gagal menyimpan transaksi pembayaran');
      }

      const isDpAwal = paymentType === 'DP' || isFirstPayment;
      const isDpLanjutan = paymentType === 'DP_LANJUTAN' && !isDpAwal;
      const calculatedDp = isDpLanjutan ? actualCurrentDp + amount : (isDpAwal ? amount : actualCurrentDp);
      const isLunas = paymentType === 'PELUNASAN' || calculatedDp >= totalPrice;

      const updatedOrder = json.data?.order || {
        ...order,
        dpAmount: calculatedDp,
        remainingAmount: paymentType === 'PELUNASAN' ? Math.max(0, remaining - amount) : Math.max(0, totalPrice - calculatedDp),
        paymentStatus: isLunas ? 'PAID' : 'DP_PAID',
        paymentProofUrl: finalProofUrl || order.paymentProofUrl,
      };

      const newTx = json.data?.transaction;
      if (newTx && typeof window !== 'undefined') {
        try {
          const storedTxsRaw = localStorage.getItem('armey_finance_transactions') || '[]';
          const storedTxs = JSON.parse(storedTxsRaw);
          const exists = storedTxs.some((t: any) => t.id === newTx.id);
          const nextTxs = exists
            ? storedTxs.map((t: any) => (t.id === newTx.id ? newTx : t))
            : [newTx, ...storedTxs];
          localStorage.setItem('armey_finance_transactions', JSON.stringify(nextTxs));
          window.dispatchEvent(new CustomEvent('armey_transactions_updated', { detail: nextTxs }));
        } catch {}
      }

      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

      const isPelunasan = paymentType === 'PELUNASAN' || order.productionStatus === 'WAITING_FINAL_PAYMENT';
      const proofStage: WorkflowStage = isPelunasan ? 'WAITING_FINAL_PAYMENT' : 'WAITING_DP';
      const proofStageLabel = isPelunasan
        ? '8. Bukti Pelunasan Pesanan (100%)'
        : (isDpLanjutan ? '1. Bukti Tambahan DP (DP Ke-2)' : '1. Bukti DP (Down Payment / Uang Muka)');
      const defaultProofCaption = isPelunasan
        ? `Bukti transfer Pelunasan Rp ${amount.toLocaleString('id-ID')} (${method}) diverifikasi oleh ${operatorName}`
        : `Bukti transfer ${isDpLanjutan ? 'Tambahan DP' : 'DP'} Rp ${amount.toLocaleString('id-ID')} (${method}) diverifikasi oleh ${operatorName}`;

      const paymentPhoto: ProductionPhotoProof | null = finalProofUrl ? {
        id: `photo-pay-${proofStage.toLowerCase()}-${Date.now()}`,
        stage: proofStage,
        stageLabel: proofStageLabel,
        caption: notes.trim() || defaultProofCaption,
        photoUrl: finalProofUrl,
        operatorName,
        timestamp: formattedTimestamp,
      } : null;

      const existingPhotos = order.progressPhotos || order.productionPhotos || [];
      const updatedPhotos = paymentPhoto ? [paymentPhoto, ...existingPhotos] : existingPhotos;

      // PRINSIP MONOTONIK ESTAFET BENGKEL:
      // Pembayaran HANYA boleh memajukan tahap alur estafet jika:
      // 1. Pesanan masih berada di tahap awal WAITING_DP dan advanceRelayOnSuccess aktif -> maju ke WAITING_DESIGN.
      // 2. Pesanan berada di tahap pelunasan WAITING_FINAL_PAYMENT dan sudah lunas 100% -> maju ke WAITING_SHIPPING.
      // Jika pesanan sudah berjalan di tahapan produksi (WAITING_DESIGN, WAITING_APPROVAL, WAITING_PURCHASING, CUTTING, APPLICATION, SEWING, QC_PACKING),
      // pembayaran (DP lanjutan atau pelunasan di muka) TIDAK BOLEH memundurkan atau memajukan tahapan produksi fisik!
      const isAutoAdvancePelunasan = order.productionStatus === 'WAITING_FINAL_PAYMENT' && isLunas;
      const isAutoAdvanceDp = order.productionStatus === 'WAITING_DP' && Boolean(advanceRelayOnSuccess);
      const shouldAdvance = (isAutoAdvanceDp || isAutoAdvancePelunasan) && Boolean(onAdvanceRelay);
      const effectiveNextStage = isAutoAdvancePelunasan 
        ? ('WAITING_SHIPPING' as WorkflowStage) 
        : (isAutoAdvanceDp ? nextStage : order.productionStatus);
      const effectiveNextStageLabel = isAutoAdvancePelunasan 
        ? 'Purchasing & Shipping (Ekspedisi & Kirim)' 
        : (isAutoAdvanceDp ? nextStageLabel : '');

      if (shouldAdvance && onAdvanceRelay) {
        const defaultNotice = isLunas
          ? `Pembayaran Pelunasan 100% sebesar ${formatRupiah(amount)} (${method}) telah terverifikasi. Pesanan resmi diteruskan ke ${effectiveNextStageLabel}.`
          : `${isDpLanjutan ? 'Tambahan DP' : 'DP'} sebesar ${formatRupiah(amount)} (${method}) telah terverifikasi. Pesanan resmi diteruskan ke ${effectiveNextStageLabel}.`;

        onAdvanceRelay(
          order.id,
          effectiveNextStage,
          notes.trim() || defaultNotice,
          updatedPhotos,
          {
            paymentStatus: isLunas ? 'PAID' : 'DP_PAID',
            dpAmount: calculatedDp,
            remainingAmount: paymentType === 'PELUNASAN' ? Math.max(0, remaining - amount) : Math.max(0, totalPrice - calculatedDp),
            paymentProofUrl: finalProofUrl || order.paymentProofUrl,
            progressPhotos: updatedPhotos,
            productionPhotos: updatedPhotos,
            productionStatus: effectiveNextStage,
          }
        );
      }

      if (onPaymentSuccess) {
        onPaymentSuccess({
          ...updatedOrder,
          productionStatus: shouldAdvance ? effectiveNextStage : (json.data?.order?.productionStatus || order.productionStatus),
          progressPhotos: updatedPhotos,
          productionPhotos: updatedPhotos,
        }, newTx);
      }

      const typeLabel = isDpLanjutan ? 'Tambahan DP (DP Ke-2)' : (isDpAwal ? 'Uang Muka (DP Awal)' : 'Pelunasan');
      alert(shouldAdvance
        ? `BERHASIL!\n\nPembayaran ${typeLabel} sebesar ${formatRupiah(amount)} telah dicatat di Buku Kas Keuangan & Pesanan ${order.spkNumber} langsung resmi diteruskan ke ${effectiveNextStageLabel}!`
        : `Berhasil! Pembayaran ${typeLabel} sebesar ${formatRupiah(amount)} telah dicatat dan otomatis masuk ke Buku Kas Keuangan!`
      );
      onClose();
    } catch (err: any) {
      console.error('Submit payment error:', err);
      setErrorMessage(err.message || 'Terjadi kesalahan saat memproses pembayaran');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 my-8 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-indigo-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/10 border border-white/20">
              <CreditCard className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-wide">
                {advanceRelayOnSuccess 
                  ? (paymentType === 'PELUNASAN' 
                      ? `Verifikasi Pelunasan & Estafetkan ke ${nextStageLabel || 'Shipping'}`
                      : `Verifikasi DP & Estafetkan ke ${nextStageLabel || 'Tim Desain'}`)
                  : (paymentType === 'PELUNASAN' ? 'Catat Pelunasan Pesanan (100%)' : 'Catat Pembayaran Masuk (Estafet)')}
              </h3>
              <p className="text-[11px] text-emerald-200">
                {advanceRelayOnSuccess 
                  ? (paymentType === 'PELUNASAN' ? 'Syarat Wajib Estafet: Input Pelunasan 100% & Bukti Transfer' : 'Syarat Wajib Estafet: Input Pembayaran DP 50% & Bukti Transfer')
                  : 'Otomatis Rekonsiliasi ke Buku Kas Pemasukan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Ringkasan Status SPK */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">No. SPK & Pemesan</span>
              <span className="text-xs font-black text-slate-900">{order.spkNumber || order.id}</span>
              <span className="text-xs text-slate-600 block">{order.customerName} ({order.productType || 'Custom'})</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Status Bayar</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black border ${
                order.paymentStatus === 'PAID'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : order.paymentStatus === 'DP_PAID'
                  ? 'bg-sky-100 text-sky-800 border-sky-300'
                  : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}>
                {order.paymentStatus === 'PAID' ? 'LUNAS 100%' : order.paymentStatus === 'DP_PAID' ? 'DP TERBAYAR' : 'BELUM DIBAYAR'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-center">
            <div className="rounded-xl bg-white p-2 border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Total Tagihan</span>
              <span className="text-xs font-mono font-black text-slate-900">{formatRupiah(totalPrice)}</span>
            </div>
            <div className="rounded-xl bg-white p-2 border border-slate-200">
              <span className="text-[10px] text-slate-500 block">DP Masuk</span>
              <span className="text-xs font-mono font-black text-emerald-700">{formatRupiah(currentDp)}</span>
            </div>
            <div className="rounded-xl bg-white p-2 border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Sisa Tagihan</span>
              <span className="text-xs font-mono font-black text-rose-700">{formatRupiah(remaining)}</span>
            </div>
          </div>
        </div>

        {/* Form Pembayaran */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-xs text-rose-800 font-semibold">
              ⚠️ {errorMessage}
            </div>
          )}

          {/* Tipe Pembayaran (DP / DP_LANJUTAN / Pelunasan) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                Pilih Jenis Pembayaran:
              </label>
              {currentDp > 0 && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  DP Masuk Saat Ini: {formatRupiah(currentDp)}
                </span>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-2.5">
              {currentDp > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentType('DP_LANJUTAN');
                    const rec = remaining > 0 ? (remaining <= 1000000 ? remaining : Math.round(remaining * 0.5)) : 0;
                    setAmount(rec);
                  }}
                  className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    paymentType === 'DP_LANJUTAN'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-300'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <DollarSign className="h-4 w-4" />
                  <span>1. Tambahan DP (DP Ke-2)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentType('DP');
                    setAmount(Math.round(totalPrice * 0.5));
                  }}
                  className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    paymentType === 'DP'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-300'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <DollarSign className="h-4 w-4" />
                  <span>1. Uang Muka (DP 50%)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPaymentType('PELUNASAN');
                  setAmount(remaining > 0 ? remaining : Math.max(0, totalPrice - currentDp));
                }}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  paymentType === 'PELUNASAN'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/25 ring-2 ring-indigo-300'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>2. Pelunasan Sisa Pesanan</span>
              </button>
            </div>
          </div>

          {/* Nominal Pembayaran */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nominal yang Diterima (Rp): *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-mono font-bold text-slate-400">Rp</span>
              <input
                type="number"
                min="1000"
                required
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                placeholder="500000"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2 text-sm font-mono font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>Terbilang: <b>{formatRupiah(amount)}</b></span>
              <button
                type="button"
                onClick={() => {
                  if (paymentType === 'DP_LANJUTAN') {
                    setAmount(remaining > 0 ? Math.round(remaining * 0.5) : 0);
                  } else if (paymentType === 'DP') {
                    setAmount(Math.round(totalPrice * 0.5));
                  } else {
                    setAmount(remaining);
                  }
                }}
                className="text-emerald-700 hover:underline font-semibold cursor-pointer"
              >
                Gunakan Rekomendasi
              </button>
            </div>
          </div>

          {/* Kalkulasi Dampak Finansial Realtime */}
          {amount > 0 && (
            <div className={`p-3 rounded-2xl border text-xs space-y-1.5 transition-all ${
              paymentType === 'DP_LANJUTAN'
                ? 'bg-sky-50 border-sky-200 text-sky-950'
                : paymentType === 'DP'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-indigo-50 border-indigo-200 text-indigo-950'
            }`}>
              <div className="flex items-center justify-between font-medium">
                <span>Total DP Masuk Setelah Transaksi Ini:</span>
                <span className="font-mono font-bold">
                  {formatRupiah(
                    paymentType === 'DP_LANJUTAN' 
                      ? currentDp + amount 
                      : paymentType === 'DP' 
                      ? amount 
                      : currentDp
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between font-medium">
                <span>Sisa Tagihan Setelah Transaksi Ini:</span>
                <span className={`font-mono font-black ${
                  (paymentType === 'PELUNASAN' && amount >= remaining) || (paymentType === 'DP_LANJUTAN' && (currentDp + amount) >= totalPrice)
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}>
                  {formatRupiah(
                    paymentType === 'PELUNASAN'
                      ? Math.max(0, remaining - amount)
                      : paymentType === 'DP_LANJUTAN'
                      ? Math.max(0, totalPrice - (currentDp + amount))
                      : Math.max(0, totalPrice - amount)
                  )}
                  {((paymentType === 'PELUNASAN' && amount >= remaining) || (paymentType === 'DP_LANJUTAN' && (currentDp + amount) >= totalPrice))
                    ? ' (LUNAS 100%)'
                    : ''}
                </span>
              </div>
            </div>
          )}

          {/* Riwayat Pembayaran Sebelumnya (Jika ada) */}
          {(currentDp > 0 || (order.payments && order.payments.length > 0)) && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Riwayat Pembayaran Sebelumnya:
              </span>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {order.payments && order.payments.length > 0 ? (
                  order.payments.map((p: any, pIdx: number) => (
                    <div key={p.id || pIdx} className="flex items-center justify-between text-xs bg-white p-2 rounded-xl border border-slate-200 shadow-2xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800">{p.title || `Termin ${pIdx + 1}`}:</span>
                        <span className="text-slate-500 text-[10px] font-mono">({formatDateIndo(p.date)} • {p.method})</span>
                      </div>
                      <span className="font-mono font-bold text-emerald-700">{formatRupiah(p.amount)}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-between text-xs bg-white p-2 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-800">1. Uang Muka (DP Awal):</span>
                      <span className="text-slate-500 text-[10px] font-mono">({formatDateIndo(order.orderDate || '')})</span>
                    </div>
                    <span className="font-mono font-bold text-emerald-700">{formatRupiah(currentDp)}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Metode Pembayaran & Tanggal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Metode Pembayaran: *
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold text-slate-800 bg-white focus:border-emerald-600 focus:outline-none"
              >
                <option value="BCA">Transfer Bank BCA (CV AL HIJAZ GARMENT INDONESIA)</option>
                <option value="MANDIRI">Transfer Bank Mandiri</option>
                <option value="QRIS">QRIS / E-Wallet</option>
                <option value="PETTY_CASH">Tunai / Cash Workshop</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tanggal Transaksi: *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Upload Bukti Transfer */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>
                Unggah Bukti Transfer / Resi: {advanceRelayOnSuccess && <span className="text-rose-600 font-extrabold">(Wajib untuk Estafet *)</span>}
              </span>
              {advanceRelayOnSuccess && (!proofUrl && !previewUrl) && (
                <span className="text-[10px] text-rose-500 font-bold animate-pulse">Wajib Foto Bukti</span>
              )}
            </label>
            <div className="flex items-center gap-3">
              <label className={`flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed p-2.5 text-xs font-semibold cursor-pointer transition-all ${
                advanceRelayOnSuccess && (!proofUrl && !previewUrl)
                  ? 'border-rose-400 bg-rose-50/50 hover:bg-rose-50 text-rose-700'
                  : 'border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/50 text-slate-600'
              }`}>
                {isUploadingProof ? (
                  <Loader2 className="h-4 w-4 text-emerald-600 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 text-emerald-600" />
                )}
                <span>{isUploadingProof ? 'Mengunggah bukti ke server...' : ((proofUrl || previewUrl) ? 'Ganti Bukti Pembayaran' : 'Pilih / Foto Bukti Transfer (Wajib)')}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onClick={(e) => { e.currentTarget.value = ''; }}
                  onChange={handleFileUpload}
                />
              </label>

              {(previewUrl || proofUrl) && (
                <div className="relative h-12 w-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 shadow-2xs">
                  <img
                    src={previewUrl || proofUrl}
                    alt="Bukti Transfer"
                    className="h-full w-full object-cover"
                  />
                  {isUploadingProof && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white">
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProofUrl('');
                      setPreviewUrl('');
                      setSelectedFile(null);
                    }}
                    className="absolute inset-0 bg-slate-900/60 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                    title="Hapus foto"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            {proofUrl && !proofUrl.startsWith('blob:') && (
              <p className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
                <Check className="h-3 w-3 stroke-[3]" /> Berkas tersimpan permanen di server
              </p>
            )}
          </div>

          {/* Catatan Transaksi */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Catatan / Keterangan Transaksi:
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Transfer via m-BCA a.n. Budi Santoso - Ref #98124"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {/* Info Integrasi Kas & Estafet */}
          <div className={`rounded-2xl p-3 text-[11px] space-y-1.5 border ${
            advanceRelayOnSuccess 
              ? 'bg-gradient-to-r from-emerald-50 to-indigo-50 border-emerald-300 text-slate-900' 
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-1.5 font-extrabold text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Otomatis Masuk Buku Kas Keuangan & Estafet Desain:</span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[10.5px]">
              Kategori: <b>{paymentType === 'DP_LANJUTAN' ? 'Penerimaan Tambahan DP (DP Ke-2)' : paymentType === 'DP' ? 'Penerimaan Uang Muka (DP Order)' : 'Pelunasan Pesanan Konveksi'}</b> • Akun: <b>{method}</b> • Petugas: <b>{operatorName}</b>
            </p>
            {advanceRelayOnSuccess && (
              <div className="pt-1 border-t border-emerald-200/80 flex items-center gap-1.5 text-indigo-700 font-bold text-[10.5px]">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>Tahap Produksi otomatis bergeser ke: <b>{nextStageLabel}</b></span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting || isUploadingProof}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingProof || amount <= 0 || (advanceRelayOnSuccess && (!proofUrl && !previewUrl))}
              className={`rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all ${
                advanceRelayOnSuccess 
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 hover:from-emerald-700 hover:to-indigo-800 shadow-emerald-600/30'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 shadow-emerald-600/30'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan ke Buku Kas & Estafet...</span>
                </>
              ) : isUploadingProof ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengunggah Foto Bukti ke Server...</span>
                </>
              ) : advanceRelayOnSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  <span>
                    {paymentType === 'PELUNASAN'
                      ? `Simpan Pelunasan, Catat Kas & Teruskan ke ${nextStageLabel || 'Shipping'}`
                      : `Simpan DP, Catat Kas & Teruskan ke ${nextStageLabel || 'Desain'}`}
                  </span>
                  <ArrowRight className="h-4 w-4 ml-1" />
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Simpan Pembayaran & Sinkron Kas</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
