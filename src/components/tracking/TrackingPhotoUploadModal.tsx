'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  X, 
  CheckCircle2, 
  Sparkles, 
  User, 
  FileText, 
  Loader2,
  AlertCircle,
  Pencil
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { STAGE_MILESTONE_DOCS, formatTrackingDisplayTimestamp } from '@/lib/trackingPhotoUtils';
import { saveOrderProgressPhotos } from '@/actions/orders';
import { getCurrentLoggedInEmployee } from '@/lib/officialEmployeesData';
import { uploadFileToServer, uploadDataUrlToServer } from '@/lib/uploadService';
import { compressImageClient } from '@/lib/imageCompression';

interface TrackingPhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  initialStage?: WorkflowStage;
  editingPhoto?: ProductionPhotoProof | null;
  onPhotoUploaded: (newPhoto: ProductionPhotoProof) => void;
}

const STAGES_LIST: { key: WorkflowStage; label: string }[] = [
  { key: 'WAITING_DP', label: '1. Verifikasi DP 50%' },
  { key: 'WAITING_DESIGN', label: '2. Proses Desain Mockup' },
  { key: 'WAITING_PURCHASING', label: '3. Pengadaan Bahan Baku' },
  { key: 'CUTTING', label: '4. Pemotongan Bahan (Cutting)' },
  { key: 'APPLICATION', label: '5. Sablon / Bordir Grafis' },
  { key: 'SEWING', label: '6. Penjahitan (Sewing)' },
  { key: 'QC_PACKING', label: '7. Quality Control & Packing' },
  { key: 'WAITING_FINAL_PAYMENT', label: '8. Pelunasan Akhir (50%)' },
  { key: 'WAITING_SHIPPING', label: '9. Pengiriman & Resi' },
  { key: 'COMPLETED', label: '10. Pesanan Selesai' },
];

export const TrackingPhotoUploadModal: React.FC<TrackingPhotoUploadModalProps> = ({
  isOpen,
  onClose,
  order,
  initialStage = 'WAITING_DP',
  editingPhoto = null,
  onPhotoUploaded,
}) => {
  const [selectedStage, setSelectedStage] = useState<WorkflowStage>(initialStage);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [uploadedServerUrl, setUploadedServerUrl] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [operatorName, setOperatorName] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const initializedKeyRef = useRef<string>('');

  const [isCompressing, setIsCompressing] = useState<boolean>(false);

  // Inisialisasi modal HANYA saat dibuka pertama kali untuk order/stage ini
  // Menghindari reset foto preview akibat event tab refocus / background DB sync saat memilih foto di HP
  useEffect(() => {
    if (!isOpen) {
      initializedKeyRef.current = '';
      setPreviewUrl('');
      setSelectedFile(null);
      setUploadedServerUrl('');
      setErrorMsg('');
      setIsCompressing(false);
      return;
    }

    const currentKey = `${order?.id || order?.spkNumber || 'order'}-${editingPhoto?.id || 'new'}-${initialStage}`;
    if (initializedKeyRef.current === currentKey) {
      // Modal sudah siap untuk order ini; JANGAN timpa foto atau input yang sedang diisi pengguna
      return;
    }
    initializedKeyRef.current = currentKey;

    if (editingPhoto) {
      // Mode Edit / Ganti Foto
      setSelectedStage((editingPhoto.stage as WorkflowStage) || 'WAITING_DP');
      setPreviewUrl(editingPhoto.photoUrl);
      setUploadedServerUrl(editingPhoto.photoUrl);
      setCaption(editingPhoto.caption || '');
      setOperatorName(editingPhoto.operatorName || '');
    } else {
      // Mode Tambah / Susulan Baru
      const stage = initialStage || order.productionStatus || 'WAITING_DP';
      setSelectedStage(stage);
      const doc = STAGE_MILESTONE_DOCS[stage];
      setCaption(doc?.defaultCaption || `Dokumentasi pengerjaan ${stage} untuk SPK ${order.spkNumber}`);

      const loggedIn = getCurrentLoggedInEmployee();
      setOperatorName(
        loggedIn
          ? `${loggedIn.fullName} (${loggedIn.position || loggedIn.division})`
          : doc?.defaultOperator || 'Staff Workshop AL HIJAZ GARMENT'
      );
      setPreviewUrl('');
      setUploadedServerUrl('');
    }
    setSelectedFile(null);
    setErrorMsg('');
    setIsCompressing(false);
  }, [isOpen, initialStage, editingPhoto, order?.id, order?.spkNumber]);

  const handleStageChange = (newStage: WorkflowStage) => {
    setSelectedStage(newStage);
    if (!editingPhoto) {
      const doc = STAGE_MILESTONE_DOCS[newStage];
      setCaption(doc?.defaultCaption || `Dokumentasi pengerjaan ${newStage}`);
    }
  };

  const handleFileSelected = async (file?: File) => {
    if (!file) return;
    setErrorMsg('');
    setSelectedFile(file);
    setUploadedServerUrl('');

    // 1. Tampilkan pratinjau INSTAN (0 milidetik)
    try {
      const objUrl = URL.createObjectURL(file);
      setPreviewUrl(objUrl);
    } catch (e) {
      console.warn('Gagal createObjectURL:', e);
    }

    // 2. Kompresi kilat (<100ms) di browser
    setIsCompressing(true);
    try {
      const compressedDataUrl = await compressImageClient(file, 1000, 1000, 0.75);
      if (compressedDataUrl && compressedDataUrl.length > 50) {
        setPreviewUrl(compressedDataUrl);

        // 3. Pre-upload di background agar URL server permanen siap saat tombol simpan ditekan
        const cleanName = (file.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
        const taggedName = `proof_${selectedStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${cleanName}`;
        uploadDataUrlToServer(
          compressedDataUrl,
          taggedName,
          'proofs'
        ).then((res) => {
          if (res && res.success && res.url) {
            setUploadedServerUrl(res.url);
          }
        }).catch(() => {});
      }
    } catch (compErr) {
      console.warn('Kompresi gambar fallback ke FileReader:', compErr);
      const reader = new FileReader();
      reader.onload = (e) => {
        const res = e.target?.result as string;
        if (res && res.length > 50) {
          setPreviewUrl(res);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl && !selectedFile) {
      setErrorMsg('Mohon pilih atau ambil foto bukti terlebih dahulu.');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');

    // Proteksi privasi: cegah staf mengunggah foto nota belanja bahan ke portal tracking konsumen
    const isNotaSuspected = (
      (selectedStage === 'WAITING_PURCHASING' && /nota|receipt|struk|bon|kuitansi|kwitansi|faktur/i.test(`${caption} ${selectedFile?.name || ''}`)) ||
      /nota belanja|bukti nota|nota pembelian|struk belanja|bon belanja|faktur pembelian/i.test(`${caption} ${selectedFile?.name || ''}`)
    );
    if (isNotaSuspected) {
      setErrorMsg('Peringatan Privasi: Foto ini terdeteksi sebagai nota belanja. Live Tracking ini diakses langsung oleh konsumen. Foto nota belanja bahan HANYA boleh diunggah di formulir Estafet Purchasing khusus Buku Kas Keuangan.');
      setIsSaving(false);
      return;
    }

    try {
      // 1. Dapatkan URL foto permanen yang aman
      let finalPhotoUrl = uploadedServerUrl || previewUrl;

      // Jika belum terupload ke server dan berupa dataUrl base64, unggah sekarang
      if (!uploadedServerUrl && finalPhotoUrl.startsWith('data:')) {
        try {
          const cleanName = (selectedFile?.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
          const taggedName = `proof_${selectedStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${cleanName}`;
          const uploadRes = await uploadDataUrlToServer(
            finalPhotoUrl,
            taggedName,
            'proofs'
          );
          if (uploadRes && uploadRes.success && uploadRes.url) {
            finalPhotoUrl = uploadRes.url;
          }
        } catch (uploadErr) {
          console.warn('Gagal upload ke server storage, memakai fallback dataUrl:', uploadErr);
        }
      }

      // Pastikan finalPhotoUrl BUKAN blob URL lokal yang mati saat browser reload
      if (finalPhotoUrl.startsWith('blob:') && selectedFile) {
        try {
          const comp = await compressImageClient(selectedFile, 1000, 1000, 0.75);
          if (comp) finalPhotoUrl = comp;
        } catch {
          finalPhotoUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve((ev.target?.result as string) || finalPhotoUrl);
            reader.onerror = () => resolve(finalPhotoUrl);
            reader.readAsDataURL(selectedFile);
          });
        }
      }

      const now = new Date();
      const rawTimestamp = `${now.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')} WIB`;
      const formattedTimestamp = formatTrackingDisplayTimestamp(rawTimestamp);

      const doc = STAGE_MILESTONE_DOCS[selectedStage];
      const stageLabel = doc?.label || selectedStage;

      // Buat atau perbarui objek foto bukti
      let savedPhoto: ProductionPhotoProof;
      const existingPhotos = ((order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[]);
      let updatedPhotos: ProductionPhotoProof[] = [];

      if (editingPhoto) {
        savedPhoto = {
          ...editingPhoto,
          stage: selectedStage,
          stageLabel,
          photoUrl: finalPhotoUrl,
          caption: caption.trim() || editingPhoto.caption,
          operatorName: operatorName.trim() || editingPhoto.operatorName,
          timestamp: `${formattedTimestamp} (Diperbarui)`,
        };
        updatedPhotos = existingPhotos.map((p) =>
          p.id === editingPhoto.id || p.photoUrl === editingPhoto.photoUrl ? savedPhoto : p
        );
      } else {
        savedPhoto = {
          id: `proof-${selectedStage}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          stage: selectedStage,
          stageLabel,
          photoUrl: finalPhotoUrl,
          caption: caption.trim() || doc?.defaultCaption || `Dokumentasi ${stageLabel}`,
          operatorName: operatorName.trim() || 'Staff Workshop',
          timestamp: formattedTimestamp,
        };
        updatedPhotos = [savedPhoto, ...existingPhotos.filter((p) => p.photoUrl !== finalPhotoUrl)];
      }

      // 2. Simpan ke local overrides (sinkronkan foto & stageTimestamps)
      try {
        const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
        const overrides = JSON.parse(overridesRaw);
        const updatedTimestamps = {
          ...((overrides[order.id] || {}).stageTimestamps || {}),
          ...(order.stageTimestamps || {}),
          [selectedStage]: formattedTimestamp,
        };

        overrides[order.id] = {
          ...(overrides[order.id] || {}),
          progressPhotos: updatedPhotos,
          productionPhotos: updatedPhotos,
          stageTimestamps: updatedTimestamps,
          lastUpdatedAt: formattedTimestamp,
        };
        if (order.spkNumber) {
          overrides[order.spkNumber] = overrides[order.id];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
        if (clientOrdersRaw) {
          const clientOrders = JSON.parse(clientOrdersRaw);
          const idx = clientOrders.findIndex((co: any) => co.id === order.id || co.spkNumber === order.spkNumber);
          if (idx !== -1) {
            clientOrders[idx] = {
              ...clientOrders[idx],
              progressPhotos: updatedPhotos,
              productionPhotos: updatedPhotos,
              stageTimestamps: {
                ...(clientOrders[idx].stageTimestamps || {}),
                [selectedStage]: formattedTimestamp,
              },
              lastUpdatedAt: formattedTimestamp,
            };
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
          }
        }

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));

        if ('BroadcastChannel' in window) {
          try {
            const ch = new BroadcastChannel('armey_relay_sync');
            ch.postMessage({
              type: 'PHOTO_UPDATED',
              orderId: order.id,
              spkNumber: order.spkNumber,
              photos: updatedPhotos,
              timestamp: Date.now(),
            });
            ch.close();
          } catch {}
        }
      } catch (storageErr) {
        console.warn('Gagal rekam local storage override:', storageErr);
      }

      // 3. Simpan ke database server secara persisten (Server Action & REST Endpoint)
      try {
        await saveOrderProgressPhotos(order.id, updatedPhotos);
        await fetch(`/api/orders/${order.id}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photos: updatedPhotos }),
        }).catch(() => {});
      } catch (dbErr) {
        console.warn('Gagal sync database foto:', dbErr);
      }

      // 4. Callback ke parent
      onPhotoUploaded(savedPhoto);
      onClose();
    } catch (err: any) {
      console.error('Gagal menyimpan foto bukti:', err);
      setErrorMsg('Terjadi kendala saat menyimpan foto bukti. Silakan coba kembali.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              editingPhoto ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            }`}>
              {editingPhoto ? <Pencil className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>{editingPhoto ? 'Edit / Ganti Foto Bukti Pengerjaan' : 'Unggah Foto Bukti Pengerjaan'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Live Sync
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                SPK: <b className="text-indigo-300">{order.spkNumber}</b> ({order.customerName})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Pemilihan Tahapan */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Pilih Tahapan / Divisi Pengerjaan:
            </label>
            <select
              value={selectedStage}
              onChange={(e) => handleStageChange(e.target.value as WorkflowStage)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none"
            >
              {STAGES_LIST.map((stg) => (
                <option key={stg.key} value={stg.key}>
                  {stg.label}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              💡 Foto bukti dapat diunggah untuk tahapan mana pun (termasuk susulan DP atau tahap lampau) tanpa mereset status alur saat ini.
            </p>
          </div>

          {/* Area Upload & Preview Foto */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Foto Bukti Fisik / Dokumentasi Workshop:
            </label>

            {/* Input File Tersembunyi (Aman & Bebas Bug Double-Click) */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
                e.target.value = '';
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
                e.target.value = '';
              }}
            />

            {previewUrl ? (
              <div className="space-y-2.5">
                <div className="relative aspect-video rounded-2xl overflow-hidden border-2 border-emerald-500/50 bg-slate-950 flex items-center justify-center shadow-inner">
                  <img
                    src={previewUrl}
                    alt="Preview Bukti Pengerjaan"
                    className="max-h-full max-w-full object-contain pointer-events-none select-none"
                  />
                  {isCompressing && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center gap-1.5 text-emerald-400 text-xs font-bold pointer-events-none">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Mengoptimalkan foto...</span>
                    </div>
                  )}
                  {uploadedServerUrl && !isCompressing && (
                    <div className="absolute top-2.5 right-2.5 bg-emerald-500/90 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md pointer-events-none">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Foto Terhubung</span>
                    </div>
                  )}
                </div>
                {/* Tombol Kontrol Foto Pratinjau Terpisah (Aman & Bebas Ghost Click) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-98"
                  >
                    <Upload className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Pilih Foto Lain</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      cameraInputRef.current?.click();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-98"
                  >
                    <Camera className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Ambil Kamera</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setPreviewUrl('');
                      setSelectedFile(null);
                      setUploadedServerUrl('');
                    }}
                    className="py-2 px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 text-xs font-bold border border-rose-800/50 transition-colors flex items-center justify-center gap-1 cursor-pointer active:scale-98"
                    title="Hapus pilihan foto ini"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ) : (
              <div 
                className="grid grid-cols-2 gap-3"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith('image/')) {
                    handleFileSelected(file);
                  }
                }}
              >
                {/* 1. Pilih File Galeri */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-700 hover:border-emerald-500 bg-slate-950/60 hover:bg-slate-950 transition-all text-center group cursor-pointer active:scale-95 select-none"
                >
                  <Upload className="h-7 w-7 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-white">Pilih File Galeri</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">JPG / PNG / WebP</span>
                </button>

                {/* 2. Ambil Kamera Langsung */}
                <button
                  type="button"
                  onClick={() => {
                    if (cameraInputRef.current) {
                      cameraInputRef.current.click();
                    } else if (fileInputRef.current) {
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-700 hover:border-indigo-500 bg-slate-950/60 hover:bg-slate-950 transition-all text-center group cursor-pointer active:scale-95 select-none"
                >
                  <Camera className="h-7 w-7 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-white">Ambil Kamera</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">Langsung dari HP/Webcam</span>
                </button>
              </div>
            )}
          </div>

          {/* Keterangan & Catatan */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              <span>Keterangan / Deskripsi Foto Bukti:</span>
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Contoh: Penghamparan kain bahan Lacoste & potongan presisi ukuran L dan XL..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Nama Petugas */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <span>Nama Petugas / Operator Workshop:</span>
            </label>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              placeholder="Contoh: Muhammad Lutfhi Fauzan (Kepala Produksi)"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Footer Submit Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={(!previewUrl && !selectedFile) || isSaving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{editingPhoto ? 'Simpan Perubahan Foto' : 'Simpan & Tampilkan di Tracking'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
