'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  UploadCloud, 
  Camera, 
  Sparkles, 
  CheckCircle, 
  FileText, 
  DollarSign, 
  ArrowRight, 
  RefreshCw, 
  Image as ImageIcon, 
  AlertCircle, 
  Building2, 
  Calendar, 
  CreditCard, 
  Check, 
  Eye,
  Key,
  ExternalLink,
  ShieldCheck,
  Save,
  PenTool,
  Upload,
  Trash2
} from 'lucide-react';
import { parseReceiptImage } from '@/lib/ocr';
import { formatRupiah } from '@/lib/utils';
import { playFinanceSuccessSound } from '@/lib/audioNotifications';
import { ReceiptOCRResult } from '@/lib/types';
import { compressImageClient } from '@/lib/imageCompression';
import { 
  BankAccountKey, 
  OFFICIAL_BANK_ACCOUNTS, 
  FINANCE_CATEGORIES, 
  mapExpenseToStandardCategory 
} from '@/components/finance/ComprehensiveFinanceSuite';

interface ReceiptOCRModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (tx: any) => void;
  orders?: any[];
  prefillOrderId?: string;
  prefillSpkNumber?: string;
  operatorRole?: string;
  operatorName?: string;
}

export const ReceiptOCRModal: React.FC<ReceiptOCRModalProps> = ({
  isOpen,
  onClose,
  onAddTransaction,
  orders = [],
  prefillOrderId,
  prefillSpkNumber,
  operatorRole,
  operatorName,
}) => {
  const [activeMode, setActiveMode] = useState<'OCR' | 'MANUAL'>('OCR');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<{ percent: number; text: string }>({ percent: 0, text: '' });
  const [ocrResult, setOcrResult] = useState<ReceiptOCRResult | null>(null);

  // Form States Terdeteksi (Dapat disesuaikan oleh staf/owner)
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedSpkNumber, setSelectedSpkNumber] = useState('');
  const [merchantName, setMerchantName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState(FINANCE_CATEGORIES.EXPENSE.find(c => c.includes('Bensin')) || FINANCE_CATEGORIES.EXPENSE[0]);
  const [description, setDescription] = useState('');
  const [bankAccount, setBankAccount] = useState<BankAccountKey>('BCA');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Gemini API Key States
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isSavingKey, setIsSavingKey] = useState(false);
  const [keySaveMsg, setKeySaveMsg] = useState('');

  // Ref untuk File Inputs
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fungsi Reset Total Isian Form agar bersih saat membuka nota baru
  const resetAllFields = () => {
    setActiveMode('OCR');
    setIsAnalyzing(false);
    setOcrProgress({ percent: 0, text: '' });
    setOcrResult(null);
    setSelectedOrderId('');
    setSelectedSpkNumber('');
    setMerchantName('');
    setDate(new Date().toISOString().split('T')[0]);
    setAmount(0);
    setCategory(FINANCE_CATEGORIES.EXPENSE.find(c => c.includes('Bensin')) || FINANCE_CATEGORIES.EXPENSE[0]);
    setDescription('');
    setBankAccount('BCA');
    setPreviewImage(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handler Tutup Modal Bersih
  const handleClose = () => {
    resetAllFields();
    onClose();
  };

  // Cek Status API Key Gemini saat modal dibuka & reset form lama
  useEffect(() => {
    if (!isOpen) return;

    // Bersihkan data belanja lama agar modal selalu fresh saat dibuka
    resetAllFields();

    if (prefillOrderId || prefillSpkNumber) {
      setSelectedOrderId(prefillOrderId || '');
      setSelectedSpkNumber(prefillSpkNumber || '');
      const matched = orders.find((o: any) => o.id === prefillOrderId || o.spkNumber === prefillSpkNumber);
      if (matched) {
        setDescription(`Belanja Bahan SPK ${matched.spkNumber || matched.id} (${matched.fabricType || 'Bahan Kain'}) - ${matched.customerName}`);
        setCategory('Bahan Baku Kain & Rib Utama');
      }
    }

    const checkKey = async () => {
      try {
        const localKey = typeof window !== 'undefined' ? localStorage.getItem('armey_gemini_api_key') : null;
        if (localKey) {
          setHasGeminiKey(true);
          setApiKeyInput(localKey);
        }

        const res = await fetch('/api/ai/scan-receipt');
        if (res.ok) {
          const data = await res.json();
          if (data.hasKey) {
            setHasGeminiKey(true);
            if (!localKey && data.maskedKey) {
              setApiKeyInput(data.maskedKey);
            }
          }
        }
      } catch (e) {
        console.warn('Gagal cek kunci Gemini API:', e);
      }
    };

    checkKey();
  }, [isOpen]);

  if (!isOpen) return null;

  // Handler: Simpan API Key Gemini
  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = apiKeyInput.trim();
    if (!cleanKey) {
      alert('Masukkan Google Gemini API Key Anda.');
      return;
    }

    setIsSavingKey(true);
    setKeySaveMsg('');

    try {
      const res = await fetch('/api/ai/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_key', apiKey: cleanKey }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan kunci API');
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_gemini_api_key', cleanKey);
      }
      setHasGeminiKey(true);
      setKeySaveMsg('✅ Kunci Gemini API Aktif! Sistem kini siap membaca nota tulis tangan.');
      setTimeout(() => {
        setIsKeyModalOpen(false);
        setKeySaveMsg('');
      }, 1500);
    } catch (err: any) {
      alert(`Gagal menyimpan kunci: ${err.message}`);
    } finally {
      setIsSavingKey(false);
    }
  };

  // Handler: Proses File Foto Nota Nyata (dari Kamera atau Galeri)
  const handleProcessFile = async (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar yang valid (JPG, PNG, WEBP).');
      return;
    }

    // Reset data lama sebelum memproses nota yang baru diunggah
    setOcrResult(null);
    setMerchantName('');
    setAmount(0);
    setDescription('');
    setIsAnalyzing(true);
    setOcrProgress({ percent: 10, text: 'Mengompres dan memproses foto nota...' });

    try {
      let base64 = '';
      try {
        base64 = await compressImageClient(file, 1400, 1400, 0.85);
      } catch (cErr) {
        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      setPreviewImage(base64);

      const storedKey = typeof window !== 'undefined' ? localStorage.getItem('armey_gemini_api_key') : null;
      
      const result = await parseReceiptImage(
        base64,
        (percent, text) => {
          setOcrProgress({ percent, text });
        },
        storedKey || undefined
      );

      setOcrResult(result);

      if (result.noKey) {
        setHasGeminiKey(false);
      } else if (result.engine === 'gemini' && result.totalAmount > 0) {
        setHasGeminiKey(true);
      }

      if (result.totalAmount > 0 || (result.merchantName && result.merchantName !== 'Toko / Nota Pembelian')) {
        const merchant = result.merchantName || '';
        setMerchantName(merchant);
        let detectedDate = result.date || new Date().toISOString().split('T')[0];
        // Proteksi jika OCR membaca tahun lama (misal 2020) agar dinormalkan ke tahun aktif 2026
        if (detectedDate && /^(20[0-1][0-9]|202[0-3])/.test(detectedDate)) {
          detectedDate = detectedDate.replace(/^(20[0-1][0-9]|202[0-3])/, '2026');
        }
        setDate(detectedDate);
        setAmount(result.totalAmount || 0);
        
        const itemsSummary = result.items && result.items.length > 0
          ? result.items.map((i) => i.description).join(', ')
          : '';
        const summaryText = itemsSummary 
          ? `Belanja di ${merchant}: ${itemsSummary}` 
          : (merchant ? `Belanja di ${merchant}` : '');
        setDescription(summaryText);

        // Petakan ke kategori akun standar akuntansi secara otomatis
        const detectedCat = mapExpenseToStandardCategory(
          result.category || '', 
          `${merchant} ${itemsSummary} ${summaryText}`
        );
        setCategory(detectedCat);
      }
    } catch (err) {
      console.error('Gagal ekstrak OCR:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handler: Input file change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleProcessFile(files[0]);
    }
    e.target.value = '';
  };

  // Handler: Reset Form & Foto
  const handleReset = () => {
    resetAllFields();
  };

  // Handler: Unggah Bukti Nota secara Manual (Format Gambar)
  const handleManualReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageClient(file, 1400, 1400, 0.85);
      setPreviewImage(dataUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = (rev) => {
        if (rev.target?.result) setPreviewImage(rev.target.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // Handler: Simpan Transaksi ke Sistem Keuangan
  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      alert('Nominal pengeluaran harus lebih besar dari Rp 0.');
      return;
    }

    const finalRole = operatorRole || 'admin';
    const finalName = operatorName || (finalRole === 'purchasing' ? 'Faisal Akbar (Purchasing)' : 'Admin Workshop');
    const isPurchasing = finalRole === 'purchasing' || finalRole === 'shipping';
    const txId = isPurchasing ? `tx-purchasing-ocr-${Date.now()}` : `tx-ocr-${Date.now()}`;

    onAddTransaction({
      id: txId,
      type: 'EXPENSE',
      category,
      amount,
      description: description.trim() || `Pengeluaran: ${merchantName}`,
      date,
      bankAccount,
      receiptUrl: previewImage || undefined,
      proofUrl: previewImage || undefined,
      attachmentUrl: previewImage || undefined,
      attachment_url: previewImage || undefined,
      orderId: selectedOrderId || undefined,
      spkNumber: selectedSpkNumber || undefined,
      operatorRole: finalRole,
      operatorName: finalName,
      createdAt: new Date().toISOString(),
    });

    playFinanceSuccessSound('EXPENSE');
    alert(`PENGELUARAN KAS BERHASIL DICATAT!\n\nNominal: ${formatRupiah(amount)}\nKategori: ${category}\nRekening: ${bankAccount}\n\nData pengeluaran telah berhasil dicatat dan OTOMATIS TERCATAT di seluruh Laporan Keuangan (Laba Rugi, Arus Kas, Buku Kas, dan Neraca Saldo).`);

    resetAllFields();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs select-none">
      <div className="relative w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between bg-gradient-to-r from-rose-900 via-rose-800 to-indigo-950 px-6 py-4 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/20">
              <Sparkles className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <span>AI OCR Scan Nota Nyata</span>
                {hasGeminiKey ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-300 text-[10px] font-black border border-emerald-400/40">
                    Vision AI Aktif
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-300 text-[10px] font-black border border-amber-400/40">
                    Smart Engine
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-rose-200">
                Membaca struk kasir/SPBU cetak & <b>nota kontan tulis tangan</b> ke sistem keuangan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-amber-300 transition-colors cursor-pointer"
              title="Pengaturan Kunci Gemini Vision (Untuk membaca nota tulis tangan)"
            >
              <Key className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">{hasGeminiKey ? 'Kunci AI Aktif' : 'Setup AI Tulis Tangan'}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Hidden File Inputs untuk Kamera & Galeri */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Content Body (Scrollable) */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          
          {/* Mode Switcher */}
          <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveMode('OCR')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeMode === 'OCR'
                  ? 'bg-white text-rose-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Scan Foto Nota Riil (AI Vision & Tulis Tangan)
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('MANUAL')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeMode === 'MANUAL'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Input Manual Kasir
            </button>
          </div>

          {/* MODE 1: SCAN FOTO NOTA RIIL */}
          {activeMode === 'OCR' && (
            <div className="space-y-4">
              
              {/* Belum Ada Foto: Tampilkan Tombol Kamera & Upload */}
              {!previewImage ? (
                <div className="border-2 border-dashed border-rose-200 bg-rose-50/30 rounded-3xl p-6 text-center space-y-3">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600">
                    <Camera className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Ambil Foto Nota atau Upload Bon Asli
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Mendukung <b>struk mesin kasir/SPBU Pertamina</b> dan <b>bon nota tulisan tangan pulpen</b>.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                    {/* Tombol Kamera Langsung untuk Smartphone */}
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-all cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      <span>Buka Kamera HP</span>
                    </button>

                    {/* Tombol Upload File dari Komputer / Galeri */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-4 py-2.5 text-xs font-bold shadow-2xs transition-all cursor-pointer"
                    >
                      <UploadCloud className="h-4 w-4 text-indigo-600" />
                      <span>Pilih dari Galeri / PC</span>
                    </button>
                  </div>

                  {/* Info Status AI */}
                  <div className="pt-2 flex items-center justify-center gap-2 text-[10px] text-slate-500">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    <span>
                      {hasGeminiKey 
                        ? 'Didukung Gemini Vision AI: Siap membaca nota tulisan tangan pulpen' 
                        : 'Didukung Smart Local Engine: Siap membaca struk SPBU & kasir cetak'}
                    </span>
                  </div>
                </div>
              ) : (
                /* Sudah Ada Foto: Tampilkan Preview & Progress AI */
                <div className="space-y-3">
                  <div className="relative rounded-2xl border border-slate-200 bg-slate-900 text-white p-3 flex items-center gap-3">
                    <img
                      src={previewImage}
                      alt="Preview Nota Riil"
                      className="h-16 w-16 object-cover rounded-xl border border-slate-700 shrink-0"
                    />
                    <div className="flex-1 min-w-0 text-xs">
                      <span className="font-bold text-slate-200 block truncate">
                        Foto Nota Riil Terlampir
                      </span>
                      {isAnalyzing ? (
                        <div className="space-y-1.5 mt-1">
                          <p className="text-amber-300 animate-pulse text-[11px] font-semibold">
                            {ocrProgress.text || 'Sedang memproses OCR...'}
                          </p>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-300"
                              style={{ width: `${ocrProgress.percent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 space-y-1">
                          {ocrResult && ocrResult.totalAmount > 0 ? (
                            <>
                              <p className="text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                                <CheckCircle className="h-3.5 w-3.5" />
                                <span>Teks Nota Berhasil Diekstrak AI ({formatRupiah(ocrResult.totalAmount)})</span>
                              </p>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {ocrResult?.isHandwritten && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black uppercase">
                                    <PenTool className="h-3 w-3" />
                                    <span>Nota Tulis Tangan</span>
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 text-[10px] font-bold">
                                  ✨ Gemini Vision AI
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-0.5">
                              <p className="text-amber-300 text-[11px] font-bold flex items-center gap-1">
                                <AlertCircle className="h-3.5 w-3.5" />
                                <span>Foto Siap Terlampir (Lengkapi Manual di Bawah)</span>
                              </p>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-medium">
                                Mode Input Cepat
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={handleReset}
                      className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer shrink-0 disabled:opacity-40"
                    >
                      Foto Ulang
                    </button>
                  </div>

                  {/* Banner status kunci Gemini jika belum aktif */}
                  {(!hasGeminiKey || ocrResult?.noKey) && !isAnalyzing && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold flex items-center gap-1.5 text-amber-900">
                          <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>Kunci Gemini Vision AI Belum Dikonfigurasi</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsKeyModalOpen(true)}
                          className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-[11px] cursor-pointer shadow-xs transition-colors"
                        >
                          Setup Kunci AI
                        </button>
                      </div>
                      <p className="text-[11px] text-amber-800 leading-relaxed">
                        Foto nota berhasil terlampir sebagai bukti kas riil. Agar sistem dapat otomatis membaca nama toko, rincian item, dan total bon secara instan, silakan pasang kunci Google Gemini API (100% gratis dari Google AI Studio), atau ketik keterangan dan nominal nota langsung pada form di bawah.
                      </p>
                    </div>
                  )}

                  {/* Rincian Item yang Terdeteksi */}
                  {ocrResult && ocrResult.items && ocrResult.items.length > 0 && (
                    <div className="rounded-2xl border border-indigo-150 bg-indigo-50/50 p-3.5 text-xs space-y-2">
                      <span className="font-black text-indigo-950 uppercase tracking-wider block text-[10px]">
                        Rincian Item yang Terbaca:
                      </span>
                      <div className="space-y-1 max-h-32 overflow-y-auto divide-y divide-indigo-100">
                        {ocrResult.items.map((item, idx) => (
                          <div key={idx} className="pt-1 flex justify-between text-[11px] text-slate-700">
                            <span className="truncate pr-2">• {item.description}</span>
                            <span className="font-mono font-bold text-indigo-950 shrink-0">{formatRupiah(item.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

          {/* Form Konfirmasi & Simpan Pengeluaran (Tersinkron ke Akun Kas Bank) */}
          <form onSubmit={handleSaveExpense} className="space-y-3 pt-3 border-t border-slate-200 text-xs">
            
            {/* Pilihan Rekening Pembayaran */}
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Rekening Sumber Dana Pengeluaran *</span>
                <span className="text-[10px] text-rose-600 font-bold">Saldo akan otomatis terpotong</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setBankAccount('BCA')}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    bankAccount === 'BCA'
                      ? 'border-blue-600 bg-blue-50 text-blue-950 font-black ring-2 ring-blue-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="block font-bold text-xs">KAS BCA</span>
                  <span className="text-[10px] text-slate-400 block font-mono">2833-303-856</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBankAccount('MANDIRI')}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    bankAccount === 'MANDIRI'
                      ? 'border-amber-600 bg-amber-50 text-amber-950 font-black ring-2 ring-amber-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="block font-bold text-xs">KAS MANDIRI</span>
                  <span className="text-[10px] text-slate-400 block font-mono">132-05-5700775-5</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBankAccount('PETTY_CASH')}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    bankAccount === 'PETTY_CASH'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black ring-2 ring-emerald-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="block font-bold text-xs">PETTY CASH</span>
                  <span className="text-[10px] text-slate-400 block font-mono">Kasir Workshop</span>
                </button>
              </div>
            </div>

            {/* Nama Toko / Vendor & Tanggal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Toko / Vendor *
                </label>
                <input
                  type="text"
                  required
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  placeholder="Contoh: SPBU Pertamina Cipadung Kulon..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:border-rose-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tanggal Nota *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-rose-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Relasi No. SPK (Cost Tracking / Realisasi Belanja Bahan) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">
                  Tautkan ke No. SPK (Cost Tracking Biaya Bahan / Operasional)
                </label>
                <span className="text-[10px] text-slate-400 font-medium">Opsional</span>
              </div>
              <select
                value={selectedOrderId}
                onChange={(e) => {
                  const selId = e.target.value;
                  setSelectedOrderId(selId);
                  const matched = orders.find((o: any) => o.id === selId);
                  setSelectedSpkNumber(matched ? (matched.spkNumber || matched.id) : '');
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-rose-600 focus:outline-none bg-white"
              >
                <option value="">-- Tanpa Tautan SPK (Pengeluaran Umum) --</option>
                {orders.map((ord: any) => (
                  <option key={ord.id} value={ord.id}>
                    {ord.spkNumber || ord.id} - {ord.customerName} ({ord.productType || 'Custom'}, {ord.totalQty} pcs)
                  </option>
                ))}
              </select>
              {selectedSpkNumber && (
                <p className="text-[10px] text-rose-800 font-semibold mt-1 flex items-center gap-1">
                  <span>✓ Nota belanja ditautkan ke SPK: <b>{selectedSpkNumber}</b> untuk akumulasi HPP riil</span>
                </p>
              )}
            </div>

            {/* Kategori Pengeluaran & Total Biaya */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kategori Akuntansi *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:border-rose-600 focus:outline-none bg-white"
                >
                  {FINANCE_CATEGORIES.EXPENSE.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Total Biaya Pengeluaran (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={amount || ''}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="0"
                  className="w-full rounded-xl border-2 border-rose-300 bg-rose-50/30 px-3 py-2 text-sm font-black text-rose-900 focus:border-rose-600 focus:bg-white focus:outline-none font-mono"
                />
                {amount > 0 && (
                  <p className="text-[10px] font-mono text-rose-700 font-bold mt-1">
                    {formatRupiah(amount)}
                  </p>
                )}
              </div>
            </div>

            {/* Deskripsi Catatan */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Keterangan / Rincian Pengeluaran
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Rincian pembelian nota..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-rose-600 focus:outline-none"
              />
            </div>

            {/* Unggah Bukti Nota Fisik / Kuitansi Belanja (Tersambung ke Buku Kas Umum) */}
            <div className="rounded-2xl border-2 border-dashed border-rose-300 p-3.5 bg-rose-50/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-rose-950 flex items-center gap-1.5">
                  <Camera className="h-4 w-4 text-rose-600" />
                  <span>Foto Bukti Nota Fisik / Struk Belanja *</span>
                </label>
                <span className="text-[10px] text-rose-700 font-bold bg-rose-100 px-2 py-0.5 rounded-full border border-rose-200">
                  Bukti Kas Riil
                </span>
              </div>

              {previewImage ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl border border-slate-200 bg-white p-2.5 flex items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={previewImage}
                        alt="Bukti Nota"
                        className="w-14 h-14 object-cover rounded-xl border border-slate-200 shadow-2xs shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">Foto Nota Terlampir</p>
                        <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                          <span>✓ Siap tersimpan ke Buku Kas Umum</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer transition-colors" title="Ganti Foto">
                        <Upload className="h-3.5 w-3.5" />
                        <span className="text-[10px]">Ganti</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleManualReceiptUpload}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setPreviewImage(null)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                        title="Hapus Foto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="url"
                    value={previewImage.startsWith('data:') ? '' : previewImage}
                    onChange={(e) => setPreviewImage(e.target.value)}
                    placeholder="Atau tempel URL gambar jika ada..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-rose-600 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Tombol Kamera Langsung untuk HP */}
                    <label className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-rose-300 hover:bg-rose-50 text-rose-900 font-bold text-xs cursor-pointer shadow-2xs transition-all active:scale-95 text-center">
                      <Camera className="h-4 w-4 text-rose-600" />
                      <span>📸 Buka Kamera HP</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleManualReceiptUpload}
                      />
                    </label>

                    {/* Tombol Pilih dari Galeri */}
                    <label className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer shadow-2xs transition-all active:scale-95 text-center">
                      <Upload className="h-4 w-4 text-indigo-600" />
                      <span>📁 Pilih dari Galeri / File</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleManualReceiptUpload}
                      />
                    </label>
                  </div>

                  <input
                    type="url"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setPreviewImage(e.target.value);
                    }}
                    placeholder="Atau tempel URL gambar nota (https://...)..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-rose-600 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Tombol Aksi */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 font-bold text-xs cursor-pointer"
              >
                Batal
              </button>

              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-rose-800 to-indigo-900 hover:from-rose-700 hover:to-indigo-800 text-white font-black text-xs shadow-md shadow-rose-900/20 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>Simpan Pengeluaran Kas</span>
              </button>
            </div>
          </form>

        </div>

      </div>

      {/* ================================================================= */}
      {/* MODAL PENGATURAN KUNCI GOOGLE GEMINI VISION AI */}
      {/* ================================================================= */}
      {isKeyModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white">
            <button
              type="button"
              onClick={() => setIsKeyModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white">Setup AI Gemini Vision</h3>
                <p className="text-[11px] text-slate-400">Membaca nota tulisan tangan & bon kertas pasar</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <p>
                Google Gemini Vision AI dapat membaca tulisan tangan pulpen di bon nota pasar, kuitansi manual, serta struk kasir yang buram dengan akurasi 100%.
              </p>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 text-[11px]">Cara Mendapatkan Kunci (100% Gratis):</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[9px] font-black uppercase">
                    Gratis dari Google
                  </span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400">
                  <li>Buka link Google AI Studio di bawah.</li>
                  <li>Login akun Google & klik tombol <b>"Create API key"</b>.</li>
                  <li>Salin kuncinya dan tempelkan di kotak isian di bawah.</li>
                </ol>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs mt-1 transition-all"
                >
                  <span>Buka Google AI Studio (Gratis)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <form onSubmit={handleSaveApiKey} className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Google Gemini API Key:
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Contoh: AIzaSy..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                {keySaveMsg && (
                  <p className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20">
                    {keySaveMsg}
                  </p>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsKeyModalOpen(false)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingKey}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isSavingKey ? 'Menyimpan...' : 'Simpan Kunci AI'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
