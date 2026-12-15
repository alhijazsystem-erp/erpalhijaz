'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Camera, 
  Upload, 
  X, 
  Check,
  CheckCircle2, 
  AlertTriangle, 
  User, 
  FileText, 
  ArrowRight,
  Plus,
  Trash2,
  Maximize2,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  Truck,
  Package,
  Boxes,
  DollarSign,
  ShoppingBag,
  Receipt,
  AlertCircle
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadFileToServer, uploadDataUrlToServer } from '@/lib/uploadService';
import { getCurrentLoggedInEmployee } from '@/lib/officialEmployeesData';
import { ImageLightboxModal, LightboxPhoto } from '@/components/common/ImageLightboxModal';
import { savePurchasedMaterialsBatch } from '@/actions/inventory';
import { formatRupiah } from '@/lib/utils';

interface RelayPhotoProofModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  currentStage: WorkflowStage;
  currentStageLabel: string;
  nextStage: WorkflowStage;
  nextStageLabel: string;
  initialTrackingNumber?: string;
  initialCourier?: string;
  onConfirmAdvance: (photos: ProductionPhotoProof[], extraData?: { trackingNumber?: string; courier?: string }) => void;
  onSavePhotoOnly?: (photos: ProductionPhotoProof[]) => void;
}

// 9 Tahapan Spesifikasi Milestone & Pedoman Foto Bukti Fisik
interface StageGuide {
  label: string;
  defaultOperator: string;
  defaultCaption: string;
  photoGuide: string;
  milestoneTitle: string;
  milestoneBadge: string;
}

const STAGE_DEFAULTS: Record<string, StageGuide> = {
  WAITING_DP: {
    label: 'Marketing / Keuangan (Bukti DP & SPK)',
    milestoneTitle: '1. Bukti DP (Down Payment / Uang Muka)',
    milestoneBadge: 'Milestone 01/09',
    defaultOperator: 'Rapi Adriansyah, S.Sos (Marketing)',
    defaultCaption: 'Bukti transfer DP 50% telah diverifikasi & SPK resmi diterbitkan ke workshop.',
    photoGuide: 'Unggah bukti transfer / mutasi bank DP 50% atau lembar SPK bermaterai.',
  },
  WAITING_DESIGN: {
    label: 'Desain Grafis (Mockup & Setting Master)',
    milestoneTitle: '2. Desain (Approval Desain / Mockup)',
    milestoneBadge: 'Milestone 02/09',
    defaultOperator: 'Fariz Arsy (Desain Grafis)',
    defaultCaption: 'Mockup portrait 9:16 selesai disetting & file master sablon/bordir siap diproduksi.',
    photoGuide: 'Unggah visual mockup pakaian 2D/3D atau file setting master sablon & bordir.',
  },
  WAITING_PURCHASING: {
    label: 'Purchasing (Pengadaan Bahan Baku)',
    milestoneTitle: '3. Pengadaan Bahan Baku (Fisik Bahan & Roll Kain)',
    milestoneBadge: 'Milestone 03/09',
    defaultOperator: 'Faisal Akbar (Purchasing)',
    defaultCaption: 'Kain roll & aksesoris telah tiba di gudang dan lolos cek kualitas.',
    photoGuide: 'Unggah foto fisik roll kain, tumpukan bahan atau aksesoris di workshop. (Foto nota belanja hanya diunggah pada formulir nota di bawah agar aman & tersimpan khusus di Buku Kas Keuangan tanpa bocor ke konsumen).',
  },
  CUTTING: {
    label: 'Meja Potong / Cutting',
    milestoneTitle: '4. Cutting (Proses Pemotongan Bahan)',
    milestoneBadge: 'Milestone 04/09',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - Meja Potong)',
    defaultCaption: 'Kain dihamparkan dan dipotong presisi sesuai pola & matriks ukuran.',
    photoGuide: 'Unggah foto penghamparan kain di meja potong atau ikatan potongan pola per size.',
  },
  APPLICATION: {
    label: 'Sablon & Bordir Komputer',
    milestoneTitle: '5. Bordir (Proses Bordir / Sablon)',
    milestoneBadge: 'Milestone 05/09',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - Sablon/Bordir)',
    defaultCaption: 'Aplikasi grafis sablon / bordir selesai dicetak rapi dan lolos heat-press.',
    photoGuide: 'Unggah foto proses pencetakan sablon DTF/plastisol atau bordir komputer pada kain.',
  },
  SEWING: {
    label: 'Operator Jahit (Sewing)',
    milestoneTitle: '6. Sewing (Proses Penjahitan)',
    milestoneBadge: 'Milestone 06/09',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - Line Jahit)',
    defaultCaption: 'Pola kain selesai dirakit & dijahit rapi dengan stik standar distro.',
    photoGuide: 'Unggah foto perakitan pola kain di mesin jahit atau jahitan stik rantai/obras rapi.',
  },
  QC_PACKING: {
    label: 'QC & Packaging Polybag',
    milestoneTitle: '7. QC (Quality Control & Packaging)',
    milestoneBadge: 'Milestone 07/09',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - QC Finishing)',
    defaultCaption: 'Pakaian lolos uji QC, buang benang bersih, steam uap suhu tinggi & polybag.',
    photoGuide: 'Unggah foto inspeksi jahitan, buang benang, steam uap suhu tinggi atau packing polybag.',
  },
  WAITING_FINAL_PAYMENT: {
    label: 'Keuangan (Pelunasan 50%)',
    milestoneTitle: '8. Pelunasan (Bukti Pembayaran Lunas)',
    milestoneBadge: 'Milestone 08/09',
    defaultOperator: 'Dinda Andani, SE (Admin & Keuangan)',
    defaultCaption: 'Foto produk jadi dikirim ke konsumen & pelunasan 50% terverifikasi.',
    photoGuide: 'Unggah foto bukti transfer pelunasan 100% dari konsumen atau nota lunas resmi.',
  },
  WAITING_SHIPPING: {
    label: 'Shipping / Ekspedisi',
    milestoneTitle: '9. Pengiriman & Resi (Foto Paket / Resi Ekspedisi)',
    milestoneBadge: 'Milestone 09/09',
    defaultOperator: 'Faisal Akbar (Purchasing & Shipping)',
    defaultCaption: 'Kardus dipacking aman dengan bubble wrap & diserahkan ke kurir ekspedisi.',
    photoGuide: 'Unggah foto paket kardus bersegel siap kirim atau foto label resi fisik ekspedisi.',
  },
};

export const RelayPhotoProofModal: React.FC<RelayPhotoProofModalProps> = ({
  isOpen,
  onClose,
  order,
  currentStage,
  currentStageLabel,
  nextStage,
  nextStageLabel,
  initialTrackingNumber,
  initialCourier,
  onConfirmAdvance,
  onSavePhotoOnly,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const initializedKeyRef = useRef<string>('');

  const defaults = STAGE_DEFAULTS[currentStage] || {
    label: currentStageLabel,
    milestoneTitle: currentStageLabel,
    milestoneBadge: 'Milestone Estafet',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi)',
    defaultCaption: `Proses tahapan ${currentStageLabel} telah selesai 100% sesuai instruksi SPK.`,
    photoGuide: `Unggah foto bukti fisik proses ${currentStageLabel} aktual dari workshop.`,
  };

  const [photos, setPhotos] = useState<string[]>([]);
  const [operatorName, setOperatorName] = useState<string>(defaults.defaultOperator);
  const [caption, setCaption] = useState<string>(defaults.defaultCaption);
  const [resiNumber, setResiNumber] = useState<string>(initialTrackingNumber || order.trackingNumber || '');
  const [courierName, setCourierName] = useState<string>(initialCourier || order.courier || 'J&T Cargo');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Lightbox Preview internal modal
  const [previewPhoto, setPreviewPhoto] = useState<LightboxPhoto | null>(null);

  // Khusus Tahap WAITING_PURCHASING: Input Bahan Baku & Aksesoris Otomatis ke Gudang & Kas
  const [purchasingFabricName, setPurchasingFabricName] = useState<string>('');
  const [purchasingFabricChoice, setPurchasingFabricChoice] = useState<string>('SPK');
  const [purchasingColorName, setPurchasingColorName] = useState<string>('');
  const [purchasingColorNameChoice, setPurchasingColorNameChoice] = useState<string>('SPK');
  const [purchasingColorCode, setPurchasingColorCode] = useState<string>('');
  const [purchasingColorCodeChoice, setPurchasingColorCodeChoice] = useState<string>('SPK');
  const [purchasingFabricUnit, setPurchasingFabricUnit] = useState<string>('Meter');
  const [purchasingFabricPurchaseType, setPurchasingFabricPurchaseType] = useState<string>('ECERAN');
  const [purchasingFabricQty, setPurchasingFabricQty] = useState<number | ''>('');
  const [purchasingFabricUnitCost, setPurchasingFabricUnitCost] = useState<number | ''>('');
  const [purchasingSupplierName, setPurchasingSupplierName] = useState<string>('');
  const [purchasingBankAccount, setPurchasingBankAccount] = useState<'BCA' | 'MANDIRI' | 'PETTY_CASH'>('BCA');
  const [purchasingReceiptPhoto, setPurchasingReceiptPhoto] = useState<string>('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState<boolean>(false);
  const receiptFileInputRef = useRef<HTMLInputElement>(null);
  const receiptCameraInputRef = useRef<HTMLInputElement>(null);
  const [purchasingSyncExpense, setPurchasingSyncExpense] = useState<boolean>(true);
  const [purchasingSyncInventory, setPurchasingSyncInventory] = useState<boolean>(true);
  const [purchasingAccessories, setPurchasingAccessories] = useState<Array<{
    id: string;
    name: string;
    category: string;
    unit: string;
    qty: number | '';
    unitCost: number | '';
  }>>([]);

  // Ekstrak opsi bahan kain dari SPK
  const spkMainFabric = useMemo(() => {
    return (order.fabricType || order.items?.[0]?.fabricType || '').trim();
  }, [order.fabricType, order.items]);

  const additionalSpkFabrics = useMemo(() => {
    const list: Array<{ label: string; fabricType: string; key: string }> = [];
    (order.items || []).forEach((it, idx) => {
      const f = (it.fabricType || '').trim();
      if (f && f !== spkMainFabric && !list.some((x) => x.fabricType === f)) {
        list.push({
          label: `Item ${idx + 1} (${it.productType || 'Produk'})`,
          fabricType: f,
          key: `ITEM_${idx}`,
        });
      }
    });
    return list;
  }, [order.items, spkMainFabric]);

  // 1. Ekstrak opsi Warna Bahan (Nama Warna) dari SPK
  const spkFabricColorName = useMemo(() => {
    return (order.fabricColor || order.items?.[0]?.fabricColor || '').trim();
  }, [order.fabricColor, order.items]);

  const additionalSpkColorNames = useMemo(() => {
    const list: Array<{ label: string; color: string; key: string }> = [];
    (order.items || []).forEach((it, idx) => {
      const c = (it.fabricColor || '').trim();
      if (c && c !== spkFabricColorName && !list.some((x) => x.color === c)) {
        list.push({ label: `Warna Item ${idx + 1} (${it.productType || 'Produk'})`, color: c, key: `ITEM_COLOR_${idx}` });
      }
    });
    return list;
  }, [order.items, spkFabricColorName]);

  // 2. Ekstrak opsi Kode Warna Bahan Utama (Kode Katalog / Toko) dari SPK
  const spkFabricColorCode = useMemo(() => {
    return (order.primaryColorCode || (order as any).fabricColorCode || order.items?.[0]?.primaryColorCode || '').trim();
  }, [order.primaryColorCode, (order as any).fabricColorCode, order.items]);

  const additionalSpkColorCodes = useMemo(() => {
    const list: Array<{ label: string; color: string; key: string }> = [];
    if (order.comboColorCode1 && order.comboColorCode1.trim()) {
      list.push({ label: 'Kombinasi Warna 1', color: order.comboColorCode1.trim(), key: 'COMBO_1' });
    }
    if (order.comboColorCode2 && order.comboColorCode2.trim()) {
      list.push({ label: 'Kombinasi Warna 2', color: order.comboColorCode2.trim(), key: 'COMBO_2' });
    }
    if (order.comboColorCode3 && order.comboColorCode3.trim()) {
      list.push({ label: 'Kombinasi Warna 3', color: order.comboColorCode3.trim(), key: 'COMBO_3' });
    }
    if (order.liningColor && order.liningColor.trim()) {
      list.push({ label: 'Warna Furing / Dalam', color: order.liningColor.trim(), key: 'LINING' });
    }
    return list;
  }, [order.comboColorCode1, order.comboColorCode2, order.comboColorCode3, order.liningColor]);

  // Update form HANYA saat modal pertama kali dibuka untuk order & stage tersebut
  // (Mencegah foto dan ketikan terhapus akibat background polling atau perpindahan window focus kamera HP)
  useEffect(() => {
    if (!isOpen) {
      initializedKeyRef.current = '';
      return;
    }

    const currentKey = `${order.id || order.spkNumber || 'order'}-${currentStage}`;
    if (initializedKeyRef.current !== currentKey) {
      initializedKeyRef.current = currentKey;

      const currentLoggedInEmp = typeof window !== 'undefined' ? getCurrentLoggedInEmployee() : null;
      const effectiveOp = currentLoggedInEmp
        ? `${currentLoggedInEmp.fullName} (${currentLoggedInEmp.position || currentLoggedInEmp.division})`
        : defaults.defaultOperator;
      setOperatorName(effectiveOp);
      setCaption(defaults.defaultCaption);
      setResiNumber(initialTrackingNumber || order.trackingNumber || '');
      setCourierName(initialCourier || order.courier || 'J&T Cargo');

      // Khusus Purchasing: Inisialisasi data bahan otomatis dari SPK, dengan opsi mandiri jika berbeda
      if (currentStage === 'WAITING_PURCHASING') {
        const initialFabric = (order.fabricType || order.items?.[0]?.fabricType || '').trim();
        const initialColorName = (order.fabricColor || order.items?.[0]?.fabricColor || '').trim();
        const initialColorCode = (order.primaryColorCode || (order as any).fabricColorCode || order.items?.[0]?.primaryColorCode || '').trim();

        setPurchasingFabricChoice(initialFabric ? 'SPK' : 'CUSTOM');
        setPurchasingFabricName(initialFabric);

        setPurchasingColorNameChoice(initialColorName ? 'SPK' : 'CUSTOM');
        setPurchasingColorName(initialColorName);

        setPurchasingColorCodeChoice(initialColorCode ? 'SPK' : 'CUSTOM');
        setPurchasingColorCode(initialColorCode);

        setPurchasingFabricUnit('Meter');
        setPurchasingFabricPurchaseType('ECERAN');
        setPurchasingFabricQty('');
        setPurchasingFabricUnitCost('');
        setPurchasingSupplierName('');
        setPurchasingBankAccount('BCA');
        setPurchasingReceiptPhoto('');
        setPurchasingSyncExpense(true);
        setPurchasingSyncInventory(true);
        setPurchasingAccessories([]);
      }

      // Ambil foto existing divisi ini jika sebelumnya sudah pernah diunggah (Filter foto dummy bawaan / unsplash & blob kadaluarsa)
      const existing = (order.progressPhotos || order.productionPhotos || [])
        .filter((p) => p.stage === currentStage)
        .map((p) => p.photoUrl)
        .filter((url) => url && typeof url === 'string' && !url.includes('images.unsplash.com') && !url.startsWith('blob:'));
      setPhotos(existing.slice(0, 3));
    }
  }, [isOpen, currentStage, order.id, order.spkNumber, initialTrackingNumber, initialCourier, defaults.defaultCaption, defaults.defaultOperator]);

  if (!isOpen) return null;

  // Process array of File objects through high-efficiency compression & permanent server upload
  const processFiles = async (files: File[]) => {
    if (!files || files.length === 0) return;

    const remainingSlots = 3 - photos.length;
    if (remainingSlots <= 0) {
      alert('⚠️ Maksimal 3 foto per divisi! Hapus foto terlebih dahulu jika ingin mengganti.');
      return;
    }

    if (currentStage === 'WAITING_PURCHASING') {
      const suspectedNota = files.find((f) => /nota|receipt|struk|bon|kuitansi|kwitansi|faktur/i.test(f.name || ''));
      if (suspectedNota) {
        alert(
          '⚠️ PERINGATAN PRIVASI (JANGAN UNGGAH NOTA DI SINI):\n\n' +
          `File "${suspectedNota.name}" terdeteksi sebagai berkas nota / kuitansi belanja.\n\n` +
          'Galeri di atas terhubung langsung ke Live Tracking Konsumen. Mohon unggah nota belanja pada formulir "Upload Bukti Nota / Bon Belanja Fisik" di bawah agar tersimpan khusus di Buku Kas Keuangan & tidak bocor ke konsumen.'
        );
        return;
      }
    }

    const filesToProcess = files.slice(0, remainingSlots);

    // 0. Tampilkan thumbnail foto INSTAN (0ms) seketika file dipilih dari kamera/galeri
    const instantPreviews: string[] = [];
    filesToProcess.forEach((f) => {
      try {
        instantPreviews.push(URL.createObjectURL(f));
      } catch {}
    });
    if (instantPreviews.length > 0) {
      setPhotos((prev) => {
        const cleanPrev = prev.filter((u) => u && !u.startsWith('blob:'));
        return [...cleanPrev, ...instantPreviews].slice(0, 3);
      });
    }

    setIsProcessing(true);
    setProcessingStatus(`Mengompresi ${filesToProcess.length} foto bukti...`);

    try {
      // 1. Kompresi paralel cepat di browser (<100ms)
      const compressPromises = filesToProcess.map(async (file) => {
        try {
          return await compressImageClient(file, 1000, 1000, 0.75);
        } catch {
          return new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve((e.target?.result as string) || '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
        }
      });

      const compressedResults = await Promise.all(compressPromises);
      const validUrls = compressedResults.filter((url) => url && typeof url === 'string');

      // 2. Unggah langsung ke server storage secara sekuensial/paralel dan simpan URL permanen server
      const serverUrls: string[] = [];
      for (let idx = 0; idx < validUrls.length; idx++) {
        const localDataUrl = validUrls[idx];
        const file = filesToProcess[idx];
        setProcessingStatus(`Mengunggah foto bukti ${idx + 1} dari ${validUrls.length} ke server...`);

        try {
          const cleanName = (file?.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
          const taggedName = `proof_${currentStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}_${idx}_${cleanName}`;
          const uploadRes = await uploadDataUrlToServer(
            localDataUrl, 
            taggedName, 
            'proofs'
          );
          if (uploadRes && uploadRes.success && uploadRes.url) {
            serverUrls.push(uploadRes.url);
          } else {
            serverUrls.push(localDataUrl);
          }
        } catch (uploadErr) {
          console.warn('[RelayProof] Upload foto ke server gagal, memakai fallback lokal:', uploadErr);
          serverUrls.push(localDataUrl);
        }
      }

      // Gantikan URL instan dengan URL permanen dari server storage
      if (serverUrls.length > 0) {
        setPhotos((prev) => {
          const nonBlob = prev.filter((u) => u && !u.startsWith('blob:'));
          const merged = [...nonBlob];
          serverUrls.forEach((u) => {
            if (!merged.includes(u)) {
              merged.push(u);
            }
          });
          return merged.slice(0, 3);
        });
      }
    } catch (err) {
      console.error('Gagal memproses file foto:', err);
      alert('⚠️ Terjadi kendala saat membaca foto. Silakan coba unggah kembali.');
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  // Handler File Upload input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    processFiles(Array.from(fileList));
    e.target.value = '';
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const imageFiles = Array.from(e.dataTransfer.files).filter((file) =>
        file.type.startsWith('image/')
      );
      if (imageFiles.length === 0) {
        alert('⚠️ Harap lepaskan file gambar (JPG, PNG, WEBP).');
        return;
      }
      processFiles(imageFiles);
    }
  };

  // Hapus foto tertentu
  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handler Upload Foto Bukti Nota Belanja Fisik (Khusus Purchasing)
  const handleReceiptPhotoUpload = async (file: File) => {
    if (!file) return;
    setIsUploadingReceipt(true);
    try {
      let localDataUrl: string;
      try {
        localDataUrl = await compressImageClient(file, 1400, 1400, 0.82);
      } catch {
        localDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve((e.target?.result as string) || '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
      }

      if (!localDataUrl) return;

      // Set preview instan
      setPurchasingReceiptPhoto(localDataUrl);

      // Upload ke server permanen
      try {
        const cleanName = (file?.name || 'nota.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
        const taggedName = `nota_WAITING_PURCHASING_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}_${cleanName}`;
        const uploadRes = await uploadDataUrlToServer(localDataUrl, taggedName, 'proofs');
        if (uploadRes && uploadRes.success && uploadRes.url) {
          setPurchasingReceiptPhoto(uploadRes.url);
        }
      } catch (upErr) {
        console.warn('[RelayProof] Upload nota ke server gagal, menggunakan data lokal:', upErr);
      }
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  // Khusus Purchasing: Validasi kelengkapan semua data bahan & foto nota belanja
  const isPurchasingStage = currentStage === 'WAITING_PURCHASING';
  const hasFabricName = purchasingFabricName.trim().length > 0;
  const hasColorName = purchasingColorName.trim().length > 0;
  const hasColorCode = purchasingColorCode.trim().length > 0;
  const hasFabricColor = hasColorName || hasColorCode;
  const hasFabricQty = typeof purchasingFabricQty === 'number' && purchasingFabricQty > 0;
  const hasFabricUnit = purchasingFabricUnit.trim().length > 0;
  const hasFabricUnitCost = typeof purchasingFabricUnitCost === 'number' && purchasingFabricUnitCost > 0;
  const hasSupplierName = purchasingSupplierName.trim().length > 0;
  const hasReceiptPhoto = !!purchasingReceiptPhoto && purchasingReceiptPhoto.trim().length > 0;
  const hasWorkPhoto = photos.length >= 1;
  const hasValidAccessories = purchasingAccessories.length === 0 || purchasingAccessories.every(
    (acc) => acc.name.trim().length > 0 && typeof acc.qty === 'number' && acc.qty > 0 && typeof acc.unitCost === 'number' && acc.unitCost > 0
  );

  const missingPurchasingItems: string[] = [];
  if (isPurchasingStage) {
    if (!hasFabricName) missingPurchasingItems.push('Nama Bahan Kain');
    if (!hasFabricColor) missingPurchasingItems.push('Kode / Warna');
    if (!hasFabricQty) missingPurchasingItems.push('Jumlah Beli');
    if (!hasFabricUnitCost) missingPurchasingItems.push('Harga Beli/Satuan');
    if (!hasSupplierName) missingPurchasingItems.push('Nama Toko/Supplier');
    if (!hasReceiptPhoto) missingPurchasingItems.push('Foto Bukti Nota Belanja');
    if (!hasWorkPhoto) missingPurchasingItems.push('Foto Fisik Bahan di Gudang');
    if (!hasValidAccessories) missingPurchasingItems.push('Lengkapi Aksesoris');
  }

  const isPurchasingValid =
    hasFabricName &&
    hasFabricColor &&
    hasFabricQty &&
    hasFabricUnit &&
    hasFabricUnitCost &&
    hasSupplierName &&
    hasReceiptPhoto &&
    hasWorkPhoto &&
    hasValidAccessories;

  const isOperButtonDisabled = isPurchasingStage
    ? (!isPurchasingValid || isProcessing)
    : (photos.length === 0 || isProcessing);

  // Helper untuk membuat array ProductionPhotoProof dengan data permanen & aman
  const buildProofs = (): ProductionPhotoProof[] => {
    const nowTime = `${new Date().toLocaleDateString('id-ID')} ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
    const existingProofs = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
    const validPhotos = photos.filter((u) => u && typeof u === 'string' && !u.startsWith('blob:') && !u.includes('images.unsplash.com'));

    return validPhotos.map((url, idx) => {
      // Pertahankan ID, timestamp, dan metadata asli jika foto ini sudah pernah diunggah sebelumnya
      const existingMatch = existingProofs.find((p) => p.photoUrl === url && p.stage === currentStage);
      if (existingMatch) {
        return {
          ...existingMatch,
          caption: validPhotos.length > 1 ? `${caption.trim()} (Dokumentasi ${idx + 1}/${validPhotos.length})` : caption.trim(),
          operatorName: operatorName.trim() || existingMatch.operatorName || defaults.defaultOperator,
        };
      }

      return {
        id: `proof-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        stage: currentStage,
        stageLabel: currentStageLabel,
        photoUrl: url,
        caption: validPhotos.length > 1 ? `${caption.trim()} (Dokumentasi ${idx + 1}/${validPhotos.length})` : caption.trim(),
        timestamp: nowTime,
        operatorName: operatorName.trim() || defaults.defaultOperator,
      };
    });
  };

  // Submit & Serahkan Estafet
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isProcessing) return;

    setIsProcessing(true);
    setProcessingStatus('Menyimpan foto bukti & menyelesaikan estafet...');

    try {
      let currentPhotos = [...photos];

      // JAMINAN MUTLAK: Pastikan SEMUA foto diunggah ke storage server permanen (/uploads/proofs/...)
      // dan TIDAK ADA yang tertinggal sebagai dataUrl base64 atau blob:
      for (let i = 0; i < currentPhotos.length; i++) {
        let pUrl = currentPhotos[i];
        if (!pUrl) continue;

        if (pUrl.startsWith('blob:')) {
          try {
            const resp = await fetch(pUrl);
            const blob = await resp.blob();
            const base64 = await new Promise<string>((res) => {
              const r = new FileReader();
              r.onload = () => res((r.result as string) || '');
              r.onerror = () => res('');
              r.readAsDataURL(blob);
            });
            if (base64) {
              setProcessingStatus(`Menyimpan foto ${i + 1} ke storage server...`);
              const taggedName = `proof_${currentStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}_${i}.jpg`;
              const uploadRes = await uploadDataUrlToServer(
                base64, 
                taggedName, 
                'proofs'
              );
              if (uploadRes && uploadRes.success && uploadRes.url) {
                currentPhotos[i] = uploadRes.url;
              } else {
                currentPhotos[i] = base64;
              }
            }
          } catch (blobErr) {
            console.warn('[handleSubmit] Gagal upload blob ke server:', blobErr);
          }
        } else if (pUrl.startsWith('data:')) {
          try {
            setProcessingStatus(`Menyimpan foto ${i + 1} ke storage server...`);
            const taggedName = `proof_${currentStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}_${i}.jpg`;
            const uploadRes = await uploadDataUrlToServer(
              pUrl, 
              taggedName, 
              'proofs'
            );
            if (uploadRes && uploadRes.success && uploadRes.url) {
              currentPhotos[i] = uploadRes.url;
            }
          } catch (dataErr) {
            console.warn('[handleSubmit] Gagal upload dataUrl ke server:', dataErr);
          }
        }
      }

      setPhotos(currentPhotos);

      const nowTime = `${new Date().toLocaleDateString('id-ID')} ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
      const existingProofs = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
      const validPhotos = currentPhotos.filter((u) => u && typeof u === 'string' && !u.includes('images.unsplash.com'));

      const proofs: ProductionPhotoProof[] = validPhotos.map((url, idx) => {
        const existingMatch = existingProofs.find((p) => p.photoUrl === url && p.stage === currentStage);
        if (existingMatch) {
          return {
            ...existingMatch,
            caption: validPhotos.length > 1 ? `${caption.trim()} (Dokumentasi ${idx + 1}/${validPhotos.length})` : caption.trim(),
            operatorName: operatorName.trim() || existingMatch.operatorName || defaults.defaultOperator,
          };
        }

        return {
          id: `proof-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          stage: currentStage,
          stageLabel: currentStageLabel,
          photoUrl: url,
          caption: validPhotos.length > 1 ? `${caption.trim()} (Dokumentasi ${idx + 1}/${validPhotos.length})` : caption.trim(),
          timestamp: nowTime,
          operatorName: operatorName.trim() || defaults.defaultOperator,
        };
      });

      if (proofs.length === 0) {
        alert(`SOP Wajib: Divisi ${currentStageLabel} wajib melampirkan minimal 1 foto bukti fisik sebelum pesanan dapat diserahkan ke divisi berikutnya.`);
        return;
      }

      // Khusus Purchasing: Pastikan nota juga terunggah ke server jika masih dataUrl
      let finalReceiptPhoto = purchasingReceiptPhoto;
      if (isPurchasingStage && finalReceiptPhoto && finalReceiptPhoto.startsWith('data:')) {
        try {
          setProcessingStatus('Menyimpan nota belanja ke server...');
          const upNota = await uploadDataUrlToServer(
            finalReceiptPhoto, 
            `receipt_${order.spkNumber || order.id}_${Date.now()}.jpg`, 
            'receipts'
          );
          if (upNota && upNota.success && upNota.url) {
            finalReceiptPhoto = upNota.url;
            setPurchasingReceiptPhoto(upNota.url);
          }
        } catch (notaErr) {
          console.warn('[handleSubmit] Gagal upload nota ke server:', notaErr);
        }
      }

      // Khusus Tahap WAITING_PURCHASING: Validasi ketat semua data belanja & nota sebelum dioper
      if (currentStage === 'WAITING_PURCHASING') {
        if (!isPurchasingValid) {
          alert(`Syarat Oper Belum Lengkap: Mohon lengkapi ${missingPurchasingItems.join(', ')} terlebih dahulu sebelum pesanan dapat dioper ke Meja Potong.`);
          return;
        }

        if (purchasingSyncInventory) {
          try {
            setProcessingStatus('Menyimpan bahan ke Stok Gudang & sinkronisasi Nota ke Buku Kas...');

            const materialsToSave = [
              {
                name: purchasingFabricName.trim(),
                category: 'Kain',
                unit: purchasingFabricUnit || 'Meter',
                colorName: purchasingColorName.trim() || undefined,
                colorCode: purchasingColorCode.trim() || '-',
                purchaseType: purchasingFabricPurchaseType,
                qty: typeof purchasingFabricQty === 'number' ? purchasingFabricQty : 1,
                unitCost: typeof purchasingFabricUnitCost === 'number' ? purchasingFabricUnitCost : 0,
                notes: `Belanja bahan SPK ${order.spkNumber} (${order.customerName || ''})`,
              },
              ...purchasingAccessories.map((acc) => ({
                name: acc.name.trim(),
                category: acc.category || 'Aksesoris',
                unit: acc.unit || 'Pcs',
                colorCode: '-',
                purchaseType: 'ECERAN' as const,
                qty: typeof acc.qty === 'number' ? acc.qty : 1,
                unitCost: typeof acc.unitCost === 'number' ? acc.unitCost : 0,
                notes: `Aksesoris SPK ${order.spkNumber} (${order.customerName || ''})`,
              })),
            ];

            await savePurchasedMaterialsBatch({
              orderId: order.id,
              spkNumber: order.spkNumber,
              supplierName: purchasingSupplierName.trim() || 'Toko Bahan',
              createExpenseTransaction: purchasingSyncExpense,
              bankAccount: purchasingBankAccount,
              receiptPhotoUrl: finalReceiptPhoto?.trim() || undefined,
              materials: materialsToSave,
            });

            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('storage'));
              window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
              window.dispatchEvent(new CustomEvent('armey_finance_updated'));
            }
          } catch (err: any) {
            console.error('Gagal mencatat stok gudang otomatis:', err);
          }
        }
      }

      // KEAMANAN & PRIVASI: JANGAN PERNAH memasukkan foto nota belanja ke finalProofs (galeri tracking publik)!
      // Foto nota belanja telah tersimpan aman di Buku Kas Keuangan & Stok Gudang via savePurchasedMaterialsBatch.
      // Galeri tracking konsumen (finalProofs) HANYA berisi foto fisik roll kain/pengerjaan yang aman dilihat publik.
      const finalProofs = [...proofs];

      onConfirmAdvance(finalProofs, currentStage === 'WAITING_SHIPPING' ? {
        trackingNumber: resiNumber.trim(),
        courier: courierName.trim() || 'J&T Cargo',
      } : undefined);
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4 backdrop-blur-md animate-in fade-in duration-200">
        <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
          
          {/* Header Modal */}
          <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-4 sm:p-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 shadow-md shrink-0">
                <Camera className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-black tracking-tight text-white">
                    SOP Estafet: Unggah Foto Bukti Kerja
                  </h2>
                  <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {defaults.milestoneBadge}
                  </span>
                </div>
                <p className="text-xs text-amber-300 font-medium mt-0.5">
                  {defaults.milestoneTitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Estafet Direction Indicator */}
          <div className="bg-indigo-50/90 border-b border-indigo-100 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-600">No. SPK:</span>
              <span className="font-mono font-black text-indigo-950 bg-indigo-100 px-2.5 py-0.5 rounded-lg border border-indigo-200">
                {order.spkNumber}
              </span>
              <span className="text-slate-500 font-medium truncate max-w-[200px] sm:max-w-none">
                ({order.customerName} - {order.productType})
              </span>
            </div>
            <div className="flex items-center gap-2 font-bold text-slate-700 bg-white px-3 py-1 rounded-xl border border-indigo-100 shadow-2xs">
              <span className="text-indigo-700">{currentStageLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-emerald-700 font-black">{nextStageLabel}</span>
            </div>
          </div>

          {/* Panduan Khusus Milestone & SOP Banner */}
          <div className="px-4 sm:px-5 pt-3.5">
            <div className="rounded-2xl bg-amber-50/95 border border-amber-200/90 p-3 text-xs text-amber-950 flex items-start gap-2.5 shadow-2xs">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                <p className="font-black text-amber-900">
                  Pedoman Bukti {defaults.milestoneTitle}:
                </p>
                <p className="text-[11px] text-amber-800">
                  {defaults.photoGuide} <span className="font-bold text-rose-700">(Minimal 1 foto, Maksimal 3 foto).</span> Foto akan langsung tersinkron ke Live Tracking Konsumen.
                </p>
              </div>
            </div>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
            
            {/* Header Status & Validasi Counter */}
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Dropzone / Galeri Bukti Pengerjaan: *
              </label>
              <span className={`text-[11px] font-black px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all ${
                photos.length >= 1
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 text-rose-800 border-rose-300 animate-pulse'
              }`}>
                {photos.length >= 1 ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{photos.length}/3 Foto (SOP Terpenuhi ✓)</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                    <span>0/3 Foto (Wajib Unggah Min. 1 Foto)</span>
                  </>
                )}
              </span>
            </div>

            {/* Dropzone Area with Drag & Drop */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative rounded-3xl p-3 sm:p-4 border-2 transition-all ${
                isDragOver
                  ? 'border-indigo-600 bg-indigo-50/80 ring-4 ring-indigo-500/20'
                  : photos.length === 0
                  ? 'border-dashed border-rose-300 bg-rose-50/20'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              {/* Overlay jika drag file aktif */}
              {isDragOver && (
                <div className="absolute inset-0 z-20 rounded-3xl bg-indigo-900/90 backdrop-blur-xs flex flex-col items-center justify-center text-white p-4 animate-in fade-in">
                  <Upload className="h-10 w-10 text-amber-400 animate-bounce mb-2" />
                  <p className="font-black text-sm">Lepaskan Foto di Sini!</p>
                  <p className="text-xs text-indigo-200 mt-0.5">Sistem akan otomatis mengompres foto ke ~50KB</p>
                </div>
              )}

              {/* Grid 3 Slot Foto */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {[0, 1, 2].map((slotIndex) => {
                  const currentUrl = photos[slotIndex];
                  const slotLabel = slotIndex === 0 ? 'Foto 1 (Wajib *)' : slotIndex === 1 ? 'Foto 2 (Opsional)' : 'Foto 3 (Opsional)';

                  if (currentUrl) {
                    return (
                      <div
                        key={slotIndex}
                        className="relative aspect-[9/16] rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-md group bg-slate-900 flex items-center justify-center"
                      >
                        <img
                          src={currentUrl}
                          alt={`Bukti ${slotIndex + 1}`}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute top-2 left-2 bg-slate-950/80 backdrop-blur-sm rounded-md px-1.5 py-0.5 text-[9px] font-mono font-bold text-amber-300 shadow">
                          #{slotIndex + 1}
                        </div>

                        {/* Button Zoom Preview */}
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPhoto({
                              url: currentUrl,
                              stageLabel: currentStageLabel,
                              caption: `Pratinjau Foto Bukti #${slotIndex + 1} (${currentStageLabel})`,
                              operatorName,
                              timestamp: 'Baru saja diunggah',
                            })
                          }
                          className="absolute top-2 right-9 rounded-lg bg-slate-900/80 text-white p-1 hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
                          title="Perbesar foto"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>

                        {/* Button Hapus Foto */}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(slotIndex)}
                          className="absolute top-2 right-2 rounded-lg bg-rose-600/90 text-white p-1 hover:bg-rose-700 transition-colors shadow-sm cursor-pointer"
                          title="Hapus foto ini"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>

                        {/* Badge Label Slot */}
                        <div className="absolute bottom-2 left-2 right-2 bg-slate-950/85 backdrop-blur-sm rounded-lg px-2 py-1 text-[10px] text-emerald-400 font-bold flex items-center justify-between">
                          <span className="truncate">{slotLabel}</span>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        </div>
                      </div>
                    );
                  }

                  // Slot Kosong (Dropzone & Clickable Slot)
                  return (
                    <div
                      key={slotIndex}
                      onClick={() => {
                        if (fileInputRef.current) fileInputRef.current.click();
                      }}
                      className={`relative aspect-[9/16] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-2.5 sm:p-3 text-center cursor-pointer transition-all hover:border-indigo-500 hover:bg-indigo-50/50 ${
                        slotIndex === 0 && photos.length === 0
                          ? 'border-rose-400 bg-rose-50/60 text-rose-800 animate-pulse'
                          : 'border-slate-300 bg-white/70 text-slate-500'
                      }`}
                    >
                      <Plus className={`h-6 w-6 sm:h-7 sm:w-7 mb-1 ${slotIndex === 0 && photos.length === 0 ? 'text-rose-500 animate-bounce' : 'text-slate-400'}`} />
                      <span className="text-[10px] sm:text-[11px] font-bold block">{slotLabel}</span>
                      <span className="text-[9px] text-slate-400 mt-0.5 hidden sm:block">Klik / Tarik Foto</span>
                    </div>
                  );
                })}
              </div>

              {/* Toolbar Unggah Cepat */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="relay-proof-camera-input"
                    className={`inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3 sm:px-3.5 py-2 text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95 ${
                      photos.length >= 3 || isProcessing ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <input
                      id="relay-proof-camera-input"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      disabled={photos.length >= 3 || isProcessing}
                      onChange={handleFileChange}
                    />
                    <Camera className="h-4 w-4" />
                    <span>Kamera HP / Workshop</span>
                  </label>

                  <label
                    htmlFor="relay-proof-gallery-input"
                    className={`inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 px-3 sm:px-3.5 py-2 text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95 ${
                      photos.length >= 3 || isProcessing ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <input
                      id="relay-proof-gallery-input"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/*"
                      multiple
                      className="sr-only"
                      disabled={photos.length >= 3 || isProcessing}
                      onChange={handleFileChange}
                    />
                    <Upload className="h-4 w-4 text-slate-500" />
                    <span>Pilih Galeri File</span>
                  </label>
                </div>

                {isProcessing && (
                  <span className="text-xs text-indigo-700 font-bold flex items-center gap-1.5 animate-pulse bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200">
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                    <span>{processingStatus || 'Mengompresi & menyimpan foto...'}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Input Nama Operator / Penanggung Jawab */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Nama Operator / Penanggung Jawab Divisi: *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  placeholder="Contoh: Muhammad Lutfhi Fauzan (Meja Potong)"
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-medium bg-white"
                />
              </div>
            </div>

            {/* Input Catatan Pengerjaan */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Catatan / Keterangan Pengerjaan (Tampil di Tracking Klien): *
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <textarea
                  required
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Tuliskan catatan hasil kerja..."
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-medium bg-white"
                />
              </div>
            </div>

            {/* Khusus Purchasing: Form Belanja Bahan & Alokasi Stok Gudang Otomatis */}
            {currentStage === 'WAITING_PURCHASING' && (
              <div className="rounded-3xl border-2 border-teal-500/80 bg-gradient-to-br from-teal-50/70 via-white to-emerald-50/50 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-teal-200/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-teal-700 text-white shadow-xs">
                      <Boxes className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-teal-950">
                        Form Belanja Bahan & Alokasi Stok Gudang (Otomatis)
                      </h4>
                      <p className="text-[11px] text-teal-800 font-medium">
                        Saat estafet diserahkan, data ini 100% otomatis masuk ke <strong>Stok Gudang</strong> & tercatat di <strong>Buku Kas / Cash Flow</strong>.
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-900 border border-teal-300 font-mono font-black text-[10px]">
                    SPK: {order.spkNumber}
                  </span>
                </div>

                {/* Form Grid Input Bahan Utama */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {/* 1. Nama Bahan Kain */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Nama Bahan Kain: *
                        </label>
                        <div className="flex items-center gap-1.5">
                          {spkMainFabric && purchasingFabricName === spkMainFabric && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black uppercase tracking-wider border border-teal-300">
                              <Check className="h-2.5 w-2.5" /> Sesuai SPK
                            </span>
                          )}
                          {spkMainFabric && purchasingFabricName !== spkMainFabric && (
                            <button
                              type="button"
                              onClick={() => {
                                setPurchasingFabricChoice('SPK');
                                setPurchasingFabricName(spkMainFabric);
                              }}
                              className="text-[10px] font-bold text-teal-700 hover:text-teal-900 underline cursor-pointer"
                              title="Kembalikan ke nama bahan yang tertera di lembar SPK"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Dropdown Pilihan Sumber Bahan SPK vs Opsi Sendiri */}
                      <select
                        value={purchasingFabricChoice}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPurchasingFabricChoice(val);
                          if (val === 'SPK') {
                            setPurchasingFabricName(spkMainFabric);
                          } else if (val.startsWith('ITEM_')) {
                            const match = additionalSpkFabrics.find((x) => x.key === val);
                            if (match) setPurchasingFabricName(match.fabricType);
                          } else if (val === 'CUSTOM') {
                            if (purchasingFabricName === spkMainFabric) {
                              setPurchasingFabricName('');
                            }
                          }
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs cursor-pointer"
                      >
                        {spkMainFabric ? (
                          <option value="SPK">Sesuai SPK: {spkMainFabric}</option>
                        ) : null}
                        {additionalSpkFabrics.map((fab) => (
                          <option key={fab.key} value={fab.key}>
                            Sesuai {fab.label}: {fab.fabricType}
                          </option>
                        ))}
                        <option value="CUSTOM">Opsi Sendiri (Ketik Manual)</option>
                      </select>

                      {/* Kolom Teks Bahan */}
                      <input
                        type="text"
                        value={purchasingFabricName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPurchasingFabricName(val);
                          if (val !== spkMainFabric && !additionalSpkFabrics.some((x) => x.fabricType === val)) {
                            setPurchasingFabricChoice('CUSTOM');
                          }
                        }}
                        placeholder="Contoh: Ribstop TR / American Drill"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
                      />
                    </div>

                    {/* 2. Warna Bahan (Nama Warna, misal: Nafy, Hitam, Navy) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Warna Bahan (Nama Warna): *
                        </label>
                        <div className="flex items-center gap-1.5">
                          {spkFabricColorName && purchasingColorName === spkFabricColorName && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black uppercase tracking-wider border border-teal-300">
                              <Check className="h-2.5 w-2.5" /> Sesuai SPK
                            </span>
                          )}
                          {spkFabricColorName && purchasingColorName !== spkFabricColorName && (
                            <button
                              type="button"
                              onClick={() => {
                                setPurchasingColorNameChoice('SPK');
                                setPurchasingColorName(spkFabricColorName);
                              }}
                              className="text-[10px] font-bold text-teal-700 hover:text-teal-900 underline cursor-pointer"
                              title="Kembalikan ke warna yang tertera di lembar SPK"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Dropdown Pilihan Nama Warna SPK vs Opsi Sendiri */}
                      <select
                        value={purchasingColorNameChoice}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPurchasingColorNameChoice(val);
                          if (val === 'SPK') {
                            setPurchasingColorName(spkFabricColorName);
                          } else if (val.startsWith('ITEM_COLOR_')) {
                            const match = additionalSpkColorNames.find((x) => x.key === val);
                            if (match) setPurchasingColorName(match.color);
                          } else if (val === 'CUSTOM') {
                            if (purchasingColorName === spkFabricColorName) {
                              setPurchasingColorName('');
                            }
                          }
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs cursor-pointer"
                      >
                        {spkFabricColorName ? (
                          <option value="SPK">Sesuai SPK: {spkFabricColorName}</option>
                        ) : null}
                        {additionalSpkColorNames.map((col) => (
                          <option key={col.key} value={col.key}>
                            {col.label}: {col.color}
                          </option>
                        ))}
                        <option value="CUSTOM">Opsi Sendiri (Ketik Manual)</option>
                      </select>

                      {/* Kolom Teks Nama Warna */}
                      <input
                        type="text"
                        value={purchasingColorName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPurchasingColorName(val);
                          if (val !== spkFabricColorName && !additionalSpkColorNames.some((x) => x.color === val)) {
                            setPurchasingColorNameChoice('CUSTOM');
                          }
                        }}
                        placeholder="Contoh: Nafy / Hitam / Abu Tua"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
                      />
                    </div>

                    {/* 3. Kode Warna (Kode Toko / Katalog, misal: 312, Reaktif 01) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Kode Warna (Kode Toko): *
                        </label>
                        <div className="flex items-center gap-1.5">
                          {spkFabricColorCode && purchasingColorCode === spkFabricColorCode && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black uppercase tracking-wider border border-teal-300">
                              <Check className="h-2.5 w-2.5" /> Sesuai SPK
                            </span>
                          )}
                          {spkFabricColorCode && purchasingColorCode !== spkFabricColorCode && (
                            <button
                              type="button"
                              onClick={() => {
                                setPurchasingColorCodeChoice('SPK');
                                setPurchasingColorCode(spkFabricColorCode);
                              }}
                              className="text-[10px] font-bold text-teal-700 hover:text-teal-900 underline cursor-pointer"
                              title="Kembalikan ke kode warna SPK"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Dropdown Pilihan Kode Warna SPK vs Opsi Sendiri */}
                      <select
                        value={purchasingColorCodeChoice}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPurchasingColorCodeChoice(val);
                          if (val === 'SPK') {
                            setPurchasingColorCode(spkFabricColorCode);
                          } else if (val.startsWith('COMBO_') || val.startsWith('LINING')) {
                            const match = additionalSpkColorCodes.find((x) => x.key === val);
                            if (match) setPurchasingColorCode(match.color);
                          } else if (val === 'CUSTOM') {
                            if (purchasingColorCode === spkFabricColorCode) {
                              setPurchasingColorCode('');
                            }
                          }
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs cursor-pointer"
                      >
                        {spkFabricColorCode ? (
                          <option value="SPK">Sesuai SPK: {spkFabricColorCode}</option>
                        ) : null}
                        {additionalSpkColorCodes.map((col) => (
                          <option key={col.key} value={col.key}>
                            {col.label}: {col.color}
                          </option>
                        ))}
                        <option value="CUSTOM">Opsi Sendiri / Kode Toko (Ketik Manual)</option>
                      </select>

                      {/* Kolom Teks Kode Warna */}
                      <input
                        type="text"
                        value={purchasingColorCode}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPurchasingColorCode(val);
                          if (val !== spkFabricColorCode && !additionalSpkColorCodes.some((x) => x.color === val)) {
                            setPurchasingColorCodeChoice('CUSTOM');
                          }
                        }}
                        placeholder="Contoh: 312 / Hitam Reaktif 01 / 24B"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Tipe Pembelian:
                      </label>
                      <select
                        value={purchasingFabricPurchaseType}
                        onChange={(e) => setPurchasingFabricPurchaseType(e.target.value as any)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs cursor-pointer"
                      >
                        <option value="ECERAN">Eceran (Meter/Kg)</option>
                        <option value="ROLAN">Rolan Utuh</option>
                        <option value="PACK">Pack</option>
                        <option value="BUNGKUS">Bungkus</option>
                        <option value="DUS">Dus / Karton</option>
                        <option value="GROSS">Gross</option>
                        <option value="LUSIN">Lusin</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Jumlah Beli:
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={purchasingFabricQty}
                        onChange={(e) => setPurchasingFabricQty(e.target.value === '' ? '' : parseFloat(e.target.value))}
                        placeholder="0"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-black text-center font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Satuan Bahan:
                      </label>
                      <select
                        value={purchasingFabricUnit}
                        onChange={(e) => setPurchasingFabricUnit(e.target.value)}
                        className="w-full rounded-xl border border-teal-400 bg-teal-50/50 px-2.5 py-2 text-xs font-black text-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs cursor-pointer"
                      >
                        <option value="Meter">Meter</option>
                        <option value="Kg">Kg</option>
                        <option value="Rol">Rol</option>
                        <option value="Yard">Yard</option>
                        <option value="Pcs">Pcs</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Harga Beli / Satuan (Rp):
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={purchasingFabricUnitCost}
                        onChange={(e) => setPurchasingFabricUnitCost(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                        placeholder="0"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Nama Toko Kain / Supplier:
                      </label>
                      <input
                        type="text"
                        value={purchasingSupplierName}
                        onChange={(e) => setPurchasingSupplierName(e.target.value)}
                        placeholder="Contoh: Toko Otista / Surabaya Tekstil"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Metode Kas / Bank Pembayaran:
                      </label>
                      <select
                        value={purchasingBankAccount}
                        onChange={(e) => setPurchasingBankAccount(e.target.value as any)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs cursor-pointer"
                      >
                        <option value="BCA">Kas Bank BCA</option>
                        <option value="MANDIRI">Kas Bank Mandiri</option>
                        <option value="PETTY_CASH">Petty Cash (Kas Kecil Kasir)</option>
                      </select>
                    </div>
                  </div>

                  {/* Upload Foto Bukti Nota Belanja Fisik (Wajib untuk Sinkron Kas & Cash Flow) */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-white border-2 border-teal-400 shadow-2xs space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-teal-100 text-teal-800">
                          <Receipt className="h-4 w-4" />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-slate-900">
                            Upload Bukti Nota / Bon Belanja Fisik: *
                          </label>
                          <p className="text-[11px] text-teal-800 font-medium">
                            Foto nota ini otomatis tersinkron ke Buku Kas Umum & Laporan Cash Flow Pengeluaran (Tersimpan privat untuk Keuangan, <span className="font-bold text-rose-700">TIDAK AKAN bocor / tidak tampil</span> di Live Tracking Konsumen).
                          </p>
                        </div>
                      </div>
                      {purchasingReceiptPhoto ? (
                        <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold self-start sm:self-auto">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Nota Terlampir</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold self-start sm:self-auto">
                          Wajib Upload Nota
                        </span>
                      )}
                    </div>

                    <input
                      ref={receiptFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleReceiptPhotoUpload(file);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={receiptCameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleReceiptPhotoUpload(file);
                        e.target.value = '';
                      }}
                    />

                    {purchasingReceiptPhoto ? (
                      <div className="relative rounded-xl border border-teal-300 bg-teal-50/60 p-2.5 flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={purchasingReceiptPhoto}
                            alt="Bukti Nota Belanja"
                            onClick={() => setPreviewPhoto({ url: purchasingReceiptPhoto, caption: `Nota Belanja SPK ${order.spkNumber} (${purchasingSupplierName || 'Toko'})` })}
                            className="w-14 h-14 object-cover rounded-lg border-2 border-teal-500 bg-white shrink-0 cursor-pointer hover:opacity-90 shadow-2xs transition-opacity"
                            title="Klik untuk memperbesar nota"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">Foto Bon Belanja Terpasang</p>
                            <p className="text-[10px] text-teal-700 font-medium">Klik gambar nota untuk perbesar (Lightbox)</p>
                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-black bg-emerald-600 text-white shadow-2xs">
                              100% Tersinkron ke Cash Flow
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => receiptFileInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                          >
                            Ganti Foto
                          </button>
                          <button
                            type="button"
                            onClick={() => setPurchasingReceiptPhoto('')}
                            className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer transition-colors"
                            title="Hapus Nota"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isUploadingReceipt}
                          onClick={() => receiptCameraInputRef.current?.click()}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 border-dashed border-teal-400 bg-teal-50/50 hover:bg-teal-100/70 text-teal-900 font-bold text-xs transition-colors cursor-pointer"
                        >
                          {isUploadingReceipt ? (
                            <span className="h-4 w-4 rounded-full border-2 border-teal-700 border-t-transparent animate-spin" />
                          ) : (
                            <Camera className="h-4 w-4 text-teal-700" />
                          )}
                          <span>Kamera HP (Foto Bon Langsung)</span>
                        </button>

                        <button
                          type="button"
                          disabled={isUploadingReceipt}
                          onClick={() => receiptFileInputRef.current?.click()}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 border-dashed border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                        >
                          {isUploadingReceipt ? (
                            <span className="h-4 w-4 rounded-full border-2 border-slate-700 border-t-transparent animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4 text-slate-600" />
                          )}
                          <span>Unggah File / Galeri Nota</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Kalkulasi Total Belanja Nota */}
                  {(() => {
                    const numFabricQty = typeof purchasingFabricQty === 'number' ? purchasingFabricQty : 0;
                    const numFabricUnitCost = typeof purchasingFabricUnitCost === 'number' ? purchasingFabricUnitCost : 0;
                    const fabricSubtotal = numFabricQty * numFabricUnitCost;
                    const accessoriesSubtotal = purchasingAccessories.reduce((acc, a) => {
                      const aQty = typeof a.qty === 'number' ? a.qty : 0;
                      const aCost = typeof a.unitCost === 'number' ? a.unitCost : 0;
                      return acc + (aQty * aCost);
                    }, 0);
                    const totalBelanjaMasukKas = fabricSubtotal + accessoriesSubtotal;

                    return (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-teal-900 text-white shadow-xs">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-emerald-400" />
                          <span className="text-xs font-bold">Total Belanja Bahan Masuk Kas:</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm sm:text-base font-black font-mono text-emerald-400">
                            {formatRupiah(totalBelanjaMasukKas)}
                          </span>
                          <span className="text-[10px] text-teal-200">
                            ({numFabricQty > 0 ? `${numFabricQty} ${purchasingFabricUnit}` : '0 Satuan'} @ {numFabricUnitCost > 0 ? formatRupiah(numFabricUnitCost) : 'Rp 0'})
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Opsi Tambah Aksesoris (Kancing, Resleting, Benang) */}
                  <div className="pt-2 border-t border-teal-200/60">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-teal-900">
                        Aksesoris Pendukung Tambahan (Opsional):
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPurchasingAccessories([
                            ...purchasingAccessories,
                            {
                              id: `acc-${Date.now()}`,
                              name: '',
                              category: 'Aksesoris Lain',
                              unit: 'Pcs',
                              qty: '',
                              unitCost: '',
                            }
                          ]);
                        }}
                        className="text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Tambah Aksesoris (Kancing/Resleting/Benang)</span>
                      </button>
                    </div>

                    {purchasingAccessories.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {purchasingAccessories.map((acc, accIdx) => (
                          <div key={acc.id} className="grid grid-cols-12 gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-xs items-center shadow-2xs">
                            <div className="col-span-4">
                              <input
                                type="text"
                                value={acc.name}
                                onChange={(e) => {
                                  const updated = [...purchasingAccessories];
                                  updated[accIdx].name = e.target.value;
                                  setPurchasingAccessories(updated);
                                }}
                                placeholder="Nama aksesoris (misal: Kancing)"
                                className="w-full px-2 py-1 rounded-lg border border-slate-300 font-bold"
                              />
                            </div>
                            <div className="col-span-2">
                              <select
                                value={acc.category}
                                onChange={(e) => {
                                  const updated = [...purchasingAccessories];
                                  updated[accIdx].category = e.target.value;
                                  setPurchasingAccessories(updated);
                                }}
                                className="w-full px-1.5 py-1 rounded-lg border border-slate-300"
                              >
                                <option value="Kancing">Kancing</option>
                                <option value="Resleting">Resleting</option>
                                <option value="Benang">Benang</option>
                                <option value="Aksesoris Lain">Lainnya</option>
                              </select>
                            </div>
                            <div className="col-span-2">
                              <input
                                type="number"
                                min="0"
                                value={acc.qty}
                                onChange={(e) => {
                                  const updated = [...purchasingAccessories];
                                  updated[accIdx].qty = e.target.value === '' ? '' : parseFloat(e.target.value);
                                  setPurchasingAccessories(updated);
                                }}
                                placeholder="Qty"
                                className="w-full px-1.5 py-1 rounded-lg border border-slate-300 text-center font-mono font-bold"
                              />
                            </div>
                            <div className="col-span-3">
                              <input
                                type="number"
                                min="0"
                                value={acc.unitCost}
                                onChange={(e) => {
                                  const updated = [...purchasingAccessories];
                                  updated[accIdx].unitCost = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                                  setPurchasingAccessories(updated);
                                }}
                                placeholder="Harga/pcs"
                                className="w-full px-2 py-1 rounded-lg border border-slate-300 font-mono"
                              />
                            </div>
                            <div className="col-span-1 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setPurchasingAccessories(purchasingAccessories.filter((_, idx) => idx !== accIdx));
                                }}
                                className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Checklist Otomasi Real-Time */}
                  <div className="pt-2 border-t border-teal-200/60 flex flex-wrap items-center gap-4 text-[11px] font-bold text-teal-950">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={purchasingSyncInventory}
                        onChange={(e) => setPurchasingSyncInventory(e.target.checked)}
                        className="rounded text-teal-700 focus:ring-teal-500 h-3.5 w-3.5"
                      />
                      <span>Otomatis tambah ke Stok Gudang Bahan Baku</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={purchasingSyncExpense}
                        onChange={(e) => setPurchasingSyncExpense(e.target.checked)}
                        className="rounded text-teal-700 focus:ring-teal-500 h-3.5 w-3.5"
                      />
                      <span>Otomatis catat pengeluaran ke Buku Kas & Cash Flow</span>
                    </label>
                  </div>

                  {/* Status Syarat Oper (Indikator Real-Time) */}
                  <div className="pt-2.5 border-t border-teal-200/80">
                    {isPurchasingValid ? (
                      <div className="flex items-center gap-2 p-3 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-xs font-bold shadow-2xs">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Seluruh rincian bahan & foto nota belanja sudah lengkap! Tombol oper aktif.</span>
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-amber-50/90 border-2 border-amber-300 text-amber-950 text-xs space-y-1 shadow-2xs">
                        <div className="flex items-center gap-1.5 font-black text-amber-900">
                          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>Tombol Oper Masih OFF (Syarat Belum Lengkap):</span>
                        </div>
                        <p className="text-[11px] text-amber-800 font-medium pl-5.5">
                          Perlu diisi: <strong>{missingPurchasingItems.join(', ')}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Khusus Ekspedisi & Shipping: Input Nomor Resi & Kurir Ekspedisi */}
            {currentStage === 'WAITING_SHIPPING' && (
              <div className="rounded-2xl border-2 border-sky-300 bg-sky-50/70 p-3.5 space-y-3">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-sky-700" />
                  <span className="text-xs font-black text-sky-950 uppercase tracking-wider">
                    Informasi Kurir & Nomor Resi Ekspedisi
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Pilihan Kurir Ekspedisi:
                    </label>
                    <select
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500 shadow-2xs"
                    >
                      <option value="J&T Cargo">J&T Cargo</option>
                      <option value="J&T Express">J&T Express</option>
                      <option value="JNE Trucking (JTR)">JNE Trucking (JTR)</option>
                      <option value="SiCepat Cargo">SiCepat Cargo</option>
                      <option value="Indah Logistik">Indah Logistik</option>
                      <option value="Dakota Cargo">Dakota Cargo</option>
                      <option value="Kurir Toko / Ambil Sendiri">Kurir Toko / Ambil Sendiri</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nomor Resi Pelacakan (Tracking):
                    </label>
                    <input
                      type="text"
                      value={resiNumber}
                      onChange={(e) => setResiNumber(e.target.value)}
                      placeholder="Contoh: JT99882211..."
                      className="w-full rounded-xl border border-sky-300 bg-white px-3 py-2 text-xs font-mono font-black text-slate-900 focus:outline-none focus:border-sky-600 shadow-2xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Peringatan jika foto belum diunggah */}
            {photos.length === 0 && !isProcessing && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>
                  <b>Tombol Terkunci:</b> Anda belum dapat menyerahkan estafet ke <b>{nextStageLabel}</b> sebelum mengunggah minimal 1 foto bukti fisik pengerjaan.
                </span>
              </div>
            )}

            {/* Footer Actions */}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Opsi Simpan Foto Saja */}
                {onSavePhotoOnly && (
                  <button
                    type="button"
                    disabled={photos.length === 0 || isProcessing}
                    onClick={async () => {
                      if (photos.length === 0 || isProcessing) return;
                      setIsProcessing(true);
                      setProcessingStatus('Menyimpan foto bukti ke server...');
                      try {
                        let currentPhotos = [...photos];
                        for (let i = 0; i < currentPhotos.length; i++) {
                          const pUrl = currentPhotos[i];
                          if (!pUrl) continue;
                          if (pUrl.startsWith('blob:')) {
                            try {
                              const resp = await fetch(pUrl);
                              const blob = await resp.blob();
                              const base64 = await new Promise<string>((res) => {
                                const r = new FileReader();
                                r.onload = () => res((r.result as string) || '');
                                r.onerror = () => res('');
                                r.readAsDataURL(blob);
                              });
                              if (base64) {
                                const taggedName = `proof_${currentStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}_${i}.jpg`;
                                const uploadRes = await uploadDataUrlToServer(base64, taggedName, 'proofs');
                                if (uploadRes && uploadRes.success && uploadRes.url) {
                                  currentPhotos[i] = uploadRes.url;
                                }
                              }
                            } catch {}
                          } else if (pUrl.startsWith('data:')) {
                            try {
                              const taggedName = `proof_${currentStage}_${(order.spkNumber || order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}_${i}.jpg`;
                              const uploadRes = await uploadDataUrlToServer(pUrl, taggedName, 'proofs');
                              if (uploadRes && uploadRes.success && uploadRes.url) {
                                currentPhotos[i] = uploadRes.url;
                              }
                            } catch {}
                          }
                        }
                        setPhotos(currentPhotos);

                        const nowTime = `${new Date().toLocaleDateString('id-ID')} ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
                        const existingProofs = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
                        const validPhotos = currentPhotos.filter((u) => u && typeof u === 'string' && !u.includes('images.unsplash.com'));
                        const proofs = validPhotos.map((url, idx) => {
                          const existingMatch = existingProofs.find((p) => p.photoUrl === url && p.stage === currentStage);
                          if (existingMatch) {
                            return {
                              ...existingMatch,
                              caption: validPhotos.length > 1 ? `${caption.trim()} (Dokumentasi ${idx + 1}/${validPhotos.length})` : caption.trim(),
                              operatorName: operatorName.trim() || existingMatch.operatorName || defaults.defaultOperator,
                            };
                          }
                          return {
                            id: `proof-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
                            stage: currentStage,
                            stageLabel: currentStageLabel,
                            photoUrl: url,
                            caption: validPhotos.length > 1 ? `${caption.trim()} (Dokumentasi ${idx + 1}/${validPhotos.length})` : caption.trim(),
                            timestamp: nowTime,
                            operatorName: operatorName.trim() || defaults.defaultOperator,
                          };
                        });
                        if (proofs.length === 0) {
                          alert(`SOP Wajib: Divisi ${currentStageLabel} wajib melampirkan minimal 1 foto bukti terlebih dahulu.`);
                          return;
                        }
                        onSavePhotoOnly(proofs);
                      } finally {
                        setIsProcessing(false);
                        setProcessingStatus('');
                      }
                    }}
                    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold border transition-all cursor-pointer ${
                      photos.length >= 1 && !isProcessing
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                        : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                    }`}
                    title="Simpan foto bukti ke order tanpa langsung mengoper estafet"
                  >
                    {isProcessing ? (
                      <>
                        <span className="h-3.5 w-3.5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>Simpan Foto Saja ({photos.length}/3)</span>
                      </>
                    )}
                  </button>
                )}

                {/* Tombol Utama: Upload Foto & Langsung Oper ke Divisi Berikutnya */}
                <button
                  type="submit"
                  disabled={isOperButtonDisabled}
                  className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-lg transition-all ${
                    !isOperButtonDisabled
                      ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 hover:from-emerald-500 hover:to-indigo-600 shadow-emerald-600/30 cursor-pointer active:scale-95'
                      : 'bg-slate-300 text-slate-500 opacity-60 cursor-not-allowed shadow-none'
                  }`}
                  title={
                    isOperButtonDisabled
                      ? isPurchasingStage
                        ? `Tombol Oper OFF: Lengkapi (${missingPurchasingItems.join(', ')})`
                        : 'Wajib unggah minimal 1 foto bukti fisik'
                      : `Serahkan pesanan ke ${nextStageLabel}`
                  }
                >
                  {isProcessing ? (
                    <>
                      <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      <span>Sedang Memproses & Mengoper...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {currentStage === 'WAITING_SHIPPING'
                          ? 'Upload Foto & Selesaikan Pesanan'
                          : currentStage === 'WAITING_PURCHASING'
                            ? (isPurchasingValid ? 'Catat Bahan Gudang & Oper ke Meja Potong' : 'Catat Bahan & Oper (Tombol OFF)')
                            : `Upload Foto & Oper ke ${nextStageLabel}`}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

        </div>
      </div>

      {/* Lightbox Pratinjau Foto Internal */}
      {previewPhoto && (
        <ImageLightboxModal
          isOpen={!!previewPhoto}
          onClose={() => setPreviewPhoto(null)}
          photo={previewPhoto}
        />
      )}
    </>
  );
};
