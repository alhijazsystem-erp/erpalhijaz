'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Scissors,
  Camera,
  CheckCircle2,
  ArrowRight,
  Package,
  Layers,
  AlertCircle,
  Upload,
  Sparkles,
  Info,
  Loader2
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { InventoryMaterialItem } from '@/lib/types';
import { recordCuttingMaterialUsage } from '@/actions/inventory';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadDataUrlToServer } from '@/lib/uploadService';

interface CuttingMaterialHandoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  inventory?: InventoryMaterialItem[];
  onSuccess: (updatedNotice: string, photoProofUrl?: string) => void;
}

interface CuttingItemUsage {
  inventoryId?: string;
  name: string;
  category: string;
  unit: string;
  colorCode: string;
  purchasedQty: number;
  usedQty: number;
  remainingQty: number;
  notes: string;
}

export const CuttingMaterialHandoverModal: React.FC<CuttingMaterialHandoverModalProps> = ({
  isOpen,
  onClose,
  order,
  inventory = [],
  onSuccess,
}) => {
  const [itemsUsage, setItemsUsage] = useState<CuttingItemUsage[]>([]);
  const [proofPhoto, setProofPhoto] = useState<string | null>(null);
  const [cuttingNotes, setCuttingNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const initializedKeyRef = useRef<string>('');
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !order) {
      initializedKeyRef.current = '';
      setProofPhoto(null);
      setIsCompressingPhoto(false);
      return;
    }

    const currentKey = `${order.id || order.spkNumber || 'order'}`;
    if (initializedKeyRef.current === currentKey) {
      // Modal sudah terinisialisasi untuk order ini; jangan hapus foto bukti saat tab refocus
      return;
    }
    initializedKeyRef.current = currentKey;

    // 1. Cari bahan di gudang yang dialokasikan untuk SPK ini
    const spkMatching = inventory.filter(
      (inv) => inv.spkNumber === order.spkNumber || inv.orderId === order.id
    );

    if (spkMatching.length > 0) {
      setItemsUsage(
        spkMatching.map((inv) => {
          const total = Number(inv.totalPurchasedQty || inv.stockQty || 1);
          // Estimasi terpakai: 90% dari total beli
          const estUsed = Math.round(total * 0.92 * 10) / 10;
          const estRemaining = Math.max(0, Math.round((total - estUsed) * 10) / 10);

          return {
            inventoryId: inv.id,
            name: inv.name,
            category: inv.category,
            unit: inv.unit,
            colorCode: inv.colorCode || '-',
            purchasedQty: total,
            usedQty: estUsed,
            remainingQty: estRemaining,
            notes: `Sisa ${estRemaining} ${inv.unit} disimpan di rak sisa bahan`,
          };
        })
      );
    } else {
      // Jika belum ada data belanja khusus di gudang, buatkan baris dari data kain SPK
      const qtyPcs = Number(order.totalQty || 1);
      const productOrFabric = `${order.productType || ''} ${order.fabricType || ''}`.toLowerCase();
      const isMeter = productOrFabric.includes('drill') || productOrFabric.includes('ripstop') || productOrFabric.includes('kemeja') || productOrFabric.includes('jas') || productOrFabric.includes('rompi') || productOrFabric.includes('celana') || productOrFabric.includes('pdh') || productOrFabric.includes('pdl');
      const unit = isMeter ? 'Meter' : 'Kg';
      const factor = isMeter ? 1.5 : 0.25;

      const estTotal = Math.max(1, Math.round(qtyPcs * factor * 10) / 10);
      const usedTotal = Math.round(estTotal * 0.92 * 10) / 10;
      const remainTotal = Math.max(0, Math.round((estTotal - usedTotal) * 10) / 10);

      setItemsUsage([
        {
          name: order.fabricType || (isMeter ? 'Kain American Drill' : 'Kain Cotton Combed 30s'),
          category: 'Kain',
          unit: unit,
          colorCode: order.fabricColor || order.primaryColorCode || 'Standar',
          purchasedQty: estTotal,
          usedQty: usedTotal,
          remainingQty: remainTotal,
          notes: `Sisa ${remainTotal} ${unit} perca/rolan kecil disimpan di rak gudang`,
        },
      ]);
    }

    setProofPhoto(null);
    setCuttingNotes('Pemotongan pola sesuai matriks ukuran telah selesai dan diikat rapi.');
  }, [isOpen, order?.id, order?.spkNumber]);

  if (!isOpen || !order) return null;

  // Handle Perubahan Terpakai
  const handleUsedChange = (idx: number, val: number) => {
    const updated = [...itemsUsage];
    const item = updated[idx];
    const used = Math.max(0, val);
    const remain = Math.max(0, Math.round((item.purchasedQty - used) * 10) / 10);
    updated[idx] = {
      ...item,
      usedQty: used,
      remainingQty: remain,
      notes: `Sisa ${remain} ${item.unit} disimpan di rak sisa bahan`,
    };
    setItemsUsage(updated);
  };

  // Handle Perubahan Sisa
  const handleRemainingChange = (idx: number, val: number) => {
    const updated = [...itemsUsage];
    const item = updated[idx];
    const remain = Math.max(0, val);
    updated[idx] = {
      ...item,
      remainingQty: remain,
      notes: `Sisa ${remain} ${item.unit} disimpan di rak sisa bahan`,
    };
    setItemsUsage(updated);
  };

  // Upload Foto Bukti Potong dengan pratinjau INSTAN (0ms) & kompresi kilat
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Tampilkan pratinjau INSTAN (0ms) seketika file dipilih kamera/galeri
    let instantUrl = '';
    try {
      instantUrl = URL.createObjectURL(file);
      setProofPhoto(instantUrl);
    } catch {}

    try {
      setIsCompressingPhoto(true);
      // 2. Kompresi resolusi tinggi kamera HP (5MB-25MB -> ~60KB) secara kilat
      const compressedDataUrl = await compressImageClient(file, 1000, 1000, 0.75);
      
      // Gantikan URL instan dengan dataUrl permanen
      if (compressedDataUrl) {
        setProofPhoto(compressedDataUrl);
      }
      setIsCompressingPhoto(false);

      // 3. Simpan ke media storage server (/uploads/proofs/...) di background tanpa memblokir UI
      uploadDataUrlToServer(
        compressedDataUrl || instantUrl,
        file.name || `cut_proof_${Date.now()}.jpg`,
        'proofs'
      ).then((uploadRes) => {
        if (uploadRes && uploadRes.success && uploadRes.url) {
          setProofPhoto(uploadRes.url);
        }
      }).catch((err) => {
        console.warn('[CuttingModal] Background upload foto potong gagal, memakai local dataUrl:', err);
      });
    } catch (err) {
      console.warn('Gagal kompres foto potong:', err);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (dataUrl) setProofPhoto(dataUrl);
        setIsCompressingPhoto(false);
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit Konfirmasi Potong Selesai (Optimistic UI - Instant 0ms)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let finalPhoto = proofPhoto;
      // Jika masih blob URL lokal, pastikan konversi cepat agar tidak kadaluarsa
      if (finalPhoto && finalPhoto.startsWith('blob:') && cameraInputRef.current?.files?.[0]) {
        try {
          const comp = await compressImageClient(cameraInputRef.current.files[0], 1000, 1000, 0.75);
          if (comp) finalPhoto = comp;
        } catch {}
      }

      // 1. Buat ringkasan notice estafet
      const summaryText = itemsUsage
        .map((m) => `${m.name}: Terpakai ${m.usedQty} ${m.unit}, Sisa ${m.remainingQty} ${m.unit}`)
        .join('; ');

      const relayNotice = `Tugas masuk ke Bagian Sablon/Bordir: Potongan kain pola telah selesai diikat rapi (${summaryText}). Siap dicetak grafis!`;

      // 2. Tutup modal & majukan tahapan estafet seketika (Optimistic UI)
      onSuccess(relayNotice, finalPhoto || undefined);
      onClose();

      // Dispatch event agar tab Gudang langsung update instan (0ms)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
        window.dispatchEvent(new Event('storage'));
      }

      // 3. Rekam pemakaian & sisa bahan ke backend gudang di latar belakang
      recordCuttingMaterialUsage({
        orderId: order.id,
        spkNumber: order.spkNumber || order.id,
        usedMaterials: itemsUsage.map((item) => ({
          inventoryId: item.inventoryId,
          name: item.name,
          usedQty: item.usedQty,
          remainingQty: item.remainingQty,
          unit: item.unit,
          notes: item.notes,
        })),
        proofPhotoUrl: finalPhoto || undefined,
        cuttingNotes,
      }).then(() => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
          window.dispatchEvent(new Event('storage'));
        }
      }).catch((err: any) => {
        console.warn('Gagal background record pemotongan:', err);
      });
    } catch (err: any) {
      alert(`Gagal mencatat pemotongan: ${err.message}`);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in select-none">
      <div className="relative w-full max-w-2xl max-h-[92vh] rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
        {/* Header Modal */}
        <div className="flex items-center justify-between bg-gradient-to-r from-orange-600 via-amber-700 to-slate-900 px-6 py-4 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/20 text-white shadow-xs">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider">
                  Hasil Potong Kain & Catat Sisa Bahan
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black">
                  {order.spkNumber || order.id}
                </span>
              </div>
              <p className="text-[11px] text-amber-200">
                Stasiun 04: Meja Potong &rarr; Otomatis potong stok & simpan sisa bahan di gudang
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Info SPK Singkat */}
        <div className="bg-amber-50/80 px-6 py-2.5 border-b border-amber-200/80 flex items-center justify-between text-xs">
          <div>
            <span className="font-extrabold text-slate-900">{order.customerName}</span>
            <span className="text-slate-500 ml-2">({order.productType} &bull; {order.totalQty} Pcs)</span>
          </div>
          <div className="font-bold text-amber-900">
            Kain: {order.fabricType} ({order.fabricColor || 'Standar'})
          </div>
        </div>

        {/* Form Isi Pemotongan */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="space-y-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-orange-600" />
              <span>Rincian Bahan Terpakai vs Sisa di Meja Potong:</span>
            </span>
            <p className="text-[11px] text-slate-500">
              Kain terpakai dan sisa bahan otomatis terupdate ke sistem Gudang Bahan Baku.
            </p>
          </div>

          {/* List Bahan yang Dipotong */}
          <div className="space-y-3">
            {itemsUsage.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-sm text-slate-900">{item.name}</h4>
                    <span className="text-[11px] text-slate-500 font-semibold">
                      Kategori: {item.category} &bull; Warna: {item.colorCode}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 font-mono font-bold text-xs">
                    Masuk Beli: {item.purchasedQty} {item.unit}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  {/* Input Terpakai */}
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-700 mb-1">
                      Bahan Terpakai ({item.unit}):
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.usedQty}
                        onChange={(e) => handleUsedChange(idx, Number(e.target.value))}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        required
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        {item.unit}
                      </span>
                    </div>
                  </div>

                  {/* Input Sisa Bahan */}
                  <div>
                    <label className="block text-[11px] font-black uppercase text-emerald-800 mb-1">
                      Sisa Bahan / Perca ({item.unit}):
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.remainingQty}
                        onChange={(e) => handleRemainingChange(idx, Number(e.target.value))}
                        className="w-full p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/40 text-sm font-black text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">
                        {item.unit}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => {
                      const updated = [...itemsUsage];
                      updated[idx].notes = e.target.value;
                      setItemsUsage(updated);
                    }}
                    placeholder="Catatan penyimpanan sisa bahan di rak gudang..."
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Upload Foto Hasil Potongan Kain Pola */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-orange-600" />
                <span>Foto Bukti Pemotongan Pola (Kamera HP):</span>
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Opsional</span>
            </label>

            {isCompressingPhoto ? (
              <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 text-orange-600 animate-spin" />
                <span className="text-xs font-bold text-orange-950">Mengompresi & menyiapkan foto...</span>
              </div>
            ) : proofPhoto ? (
              <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={proofPhoto}
                    alt="Bukti Potong"
                    className="h-14 w-14 rounded-xl object-cover border border-slate-200"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Foto Potong Pola Terlampir</span>
                    <span className="text-[10px] text-emerald-600 font-bold">✓ Siap tersimpan di rekam SPK</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProofPhoto(null)}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  Hapus Foto
                </button>
              </div>
            ) : (
              <div>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    handlePhotoUpload(e);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handlePhotoUpload(e);
                    e.target.value = '';
                  }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-orange-950 font-bold text-xs cursor-pointer transition-all active:scale-95 text-center shadow-2xs"
                  >
                    <Camera className="h-4 w-4 text-orange-600" />
                    <span>Ambil Kamera HP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer transition-all active:scale-95 text-center shadow-2xs"
                  >
                    <Upload className="h-4 w-4 text-indigo-600" />
                    <span>Pilih dari Galeri</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Catatan untuk Tim Sablon / Bordir */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Catatan untuk Tim Sablon / Bordir:
            </label>
            <input
              type="text"
              value={cuttingNotes}
              onChange={(e) => setCuttingNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none"
              placeholder="Misal: Pola sudah diikat per ukuran S, M, L..."
            />
          </div>

          {/* Action Buttons Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-black text-xs shadow-md shadow-orange-600/30 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isSubmitting ? 'Memproses...' : 'Selesai Potong & Oper ke Sablon / Bordir'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
