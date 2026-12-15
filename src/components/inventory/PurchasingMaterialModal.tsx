'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingCart,
  Package,
  Plus,
  Trash2,
  DollarSign,
  CheckCircle2,
  Building2,
  Tag,
  Palette,
  CreditCard,
  ArrowRight,
  Sparkles,
  Info,
  Upload,
  Camera,
  FileText,
  FileImage,
  Layers,
  Image as ImageIcon
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { formatRupiah } from '@/lib/utils';
import { savePurchasedMaterialsBatch } from '@/actions/inventory';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadDataUrlToServer } from '@/lib/uploadService';

interface PurchasingMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  order?: MockOrder | null;
  orders?: MockOrder[];
  onSuccess?: () => void;
}

export interface MaterialRow {
  id: string;
  name: string;
  category: 'Kain' | 'Aksesoris' | 'Benang' | 'Kancing' | 'Resleting' | 'Rib' | 'Packaging';
  unit: string;
  colorName?: string;
  colorCode: string;
  purchaseType: string;
  customPurchaseType?: string;
  qty: number;
  unitCost: number;
  notes: string;
}

const PURCHASE_TYPE_OPTIONS = [
  { value: 'ROLAN', label: 'Rolan Utuh', defaultUnit: 'Rol' },
  { value: 'ECERAN', label: 'Eceran (Meter/Kg)', defaultUnit: 'Meter' },
  { value: 'PACK', label: 'Pack', defaultUnit: 'Pack' },
  { value: 'BUNGKUS', label: 'Bungkus', defaultUnit: 'Bungkus' },
  { value: 'DUS', label: 'Dus / Karton', defaultUnit: 'Dus' },
  { value: 'GROSS', label: 'Gross', defaultUnit: 'Gross' },
  { value: 'LUSIN', label: 'Lusin', defaultUnit: 'Lusin' },
  { value: 'CUSTOM', label: 'Opsi Sendiri...', defaultUnit: 'Pcs' },
];

export const PurchasingMaterialModal: React.FC<PurchasingMaterialModalProps> = ({
  isOpen,
  onClose,
  order,
  orders = [],
  onSuccess,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [supplierName, setSupplierName] = useState('Toko Bahan Otista / Suplier Bandung');
  const [createExpense, setCreateExpense] = useState(true);
  const [bankAccount, setBankAccount] = useState<'BCA' | 'MANDIRI' | 'PETTY_CASH'>('BCA');
  const [receiptPhotoUrl, setReceiptPhotoUrl] = useState<string>('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Daftar Bahan & Aksesoris yang dibeli
  const [materials, setMaterials] = useState<MaterialRow[]>([]);

  // Temukan order aktif yang terpilih
  const activeOrder = orders.find(
    (o) => o.id === selectedOrderId || o.spkNumber === selectedOrderId
  ) || (order && (order.id === selectedOrderId || order.spkNumber === selectedOrderId) ? order : null);

  const initMaterialsForOrder = (targetOrder: MockOrder | null) => {
    if (targetOrder) {
      const qtyPcs = Number(targetOrder.totalQty || 1);
      const estKg = Math.max(1, Math.round(qtyPcs * 0.25 * 10) / 10);
      const defaultPurchaseType: string = estKg >= 25 ? 'ROLAN' : 'ECERAN';

      const initialRows: MaterialRow[] = [
        {
          id: `mat-init-1`,
          name: targetOrder.fabricType || 'Kain Cotton Combed 30s',
          category: 'Kain',
          unit: defaultPurchaseType === 'ROLAN' ? 'Rol' : 'Kg',
          colorName: targetOrder.fabricColor || 'Hitam',
          colorCode: targetOrder.primaryColorCode || targetOrder.fabricColor || 'Standar',
          purchaseType: defaultPurchaseType,
          qty: defaultPurchaseType === 'ROLAN' ? Math.max(1, Math.round(estKg / 25)) : estKg,
          unitCost: defaultPurchaseType === 'ROLAN' ? 2850000 : 115000,
          notes: `Bahan utama untuk SPK ${targetOrder.spkNumber || targetOrder.id} (${targetOrder.totalQty} Pcs)`,
        },
      ];

      const pType = (targetOrder.productType || '').toLowerCase();
      if (pType.includes('kemeja') || pType.includes('pdh') || pType.includes('pdl')) {
        initialRows.push({
          id: `mat-init-2`,
          name: 'Kancing Kemeja 4 Lubang',
          category: 'Kancing',
          unit: 'Gross',
          colorName: targetOrder.fabricColor || 'Sesuaikan Kain',
          colorCode: targetOrder.primaryColorCode || 'Standar',
          purchaseType: 'GROSS',
          qty: Math.max(1, Math.ceil((qtyPcs * 8) / 144)),
          unitCost: 22000,
          notes: `Kancing kemeja SPK ${targetOrder.spkNumber || targetOrder.id}`,
        });
      } else if (pType.includes('jaket') || pType.includes('hoodie') || pType.includes('rompi')) {
        initialRows.push({
          id: `mat-init-3`,
          name: 'Resleting Besi / Coil YKK',
          category: 'Resleting',
          unit: 'Pcs',
          colorName: 'Hitam',
          colorCode: 'Antique Brass',
          purchaseType: 'ECERAN',
          qty: qtyPcs,
          unitCost: 8500,
          notes: `Resleting SPK ${targetOrder.spkNumber || targetOrder.id}`,
        });
      }

      initialRows.push({
        id: `mat-init-4`,
        name: `Benang Jahit 5000 Yard (${targetOrder.fabricColor || 'Standar'})`,
        category: 'Benang',
        unit: 'Cones',
        colorName: targetOrder.fabricColor || 'Standar',
        colorCode: 'Standar',
        purchaseType: 'ECERAN',
        qty: Math.max(2, Math.ceil(qtyPcs / 50)),
        unitCost: 17500,
        notes: `Benang jahit SPK ${targetOrder.spkNumber || targetOrder.id}`,
      });

      setMaterials(initialRows);
    } else {
      setMaterials([
        {
          id: `mat-custom-1`,
          name: 'Kain American Drill 1919',
          category: 'Kain',
          unit: 'Rol',
          colorName: 'Navy',
          colorCode: 'Navy 24B',
          purchaseType: 'ROLAN',
          qty: 1,
          unitCost: 1850000,
          notes: 'Stok persediaan gudang',
        },
      ]);
    }
  };

  const handleClose = () => {
    setMaterials([]);
    setReceiptPhotoUrl('');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const initialId = order ? (order.id || order.spkNumber || '') : '';
    setSelectedOrderId(initialId);
    setSupplierName('Toko Bahan Otista / Suplier Bandung');
    setCreateExpense(true);
    setBankAccount('BCA');
    setReceiptPhotoUrl('');
    setIsSubmitting(false);

    const initialTarget = order || (initialId ? orders.find((o) => o.id === initialId) : null) || null;
    initMaterialsForOrder(initialTarget);
  }, [isOpen, order]);

  if (!isOpen) return null;

  // Total Estimasi Biaya Belanja
  const totalExpense = materials.reduce(
    (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitCost) || 0),
    0
  );

  // Ganti Alokasi SPK
  const handleOrderChange = (newId: string) => {
    setSelectedOrderId(newId);
    const target = orders.find((o) => o.id === newId || o.spkNumber === newId) || null;
    initMaterialsForOrder(target);
  };

  // Tambah Baris Bahan
  const handleAddRow = (preset?: Partial<MaterialRow>) => {
    const defaultPType = preset?.purchaseType || 'ECERAN';
    const opt = PURCHASE_TYPE_OPTIONS.find((o) => o.value === defaultPType);
    const newRow: MaterialRow = {
      id: `mat-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      name: preset?.name || 'Bahan / Aksesoris Baru',
      category: preset?.category || 'Kain',
      unit: preset?.unit || opt?.defaultUnit || 'Kg',
      colorName: preset?.colorName || (activeOrder?.fabricColor || ''),
      colorCode: preset?.colorCode || (activeOrder?.primaryColorCode || '-'),
      purchaseType: defaultPType,
      customPurchaseType: preset?.customPurchaseType || '',
      qty: preset?.qty || 1,
      unitCost: preset?.unitCost || 0,
      notes: preset?.notes || (activeOrder?.spkNumber ? `Untuk SPK ${activeOrder.spkNumber}` : ''),
    };
    setMaterials([...materials, newRow]);
  };

  // Update Baris
  const handleUpdateRow = (id: string, updates: Partial<MaterialRow>) => {
    setMaterials(materials.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  };

  // Hapus Baris
  const handleDeleteRow = (id: string) => {
    if (materials.length <= 1) {
      alert('Minimal harus ada 1 rincian bahan/aksesoris yang dicatat.');
      return;
    }
    setMaterials(materials.filter((m) => m.id !== id));
  };

  // Upload Foto Nota dengan Kompresi Klien Cepat & Server Storage
  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingReceipt(true);
    try {
      // 1. Kompresi gambar browser ke ukuran ultra-ringan (< 100 KB)
      const compressedDataUrl = await compressImageClient(file, 1200, 1200, 0.78);

      // 2. Unggah langsung ke server media storage /api/upload
      const cleanFileName = `receipt_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const uploadRes = await uploadDataUrlToServer(compressedDataUrl, cleanFileName, 'receipts');

      if (uploadRes.success && uploadRes.url) {
        setReceiptPhotoUrl(uploadRes.url);
      } else {
        setReceiptPhotoUrl(compressedDataUrl);
      }
    } catch (err) {
      console.warn('Gagal kompresi foto nota, menggunakan fallback:', err);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setReceiptPhotoUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  // Submit Simpan Belanja ke Gudang & Kas Keuangan
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (materials.length === 0) {
      alert('Harap tambahkan minimal 1 bahan belanja.');
      return;
    }

    setIsSubmitting(true);
    const batchPayload = {
      orderId: activeOrder?.id,
      spkNumber: activeOrder?.spkNumber,
      supplierName,
      createExpenseTransaction: createExpense,
      bankAccount,
      receiptPhotoUrl: receiptPhotoUrl || undefined,
      materials: materials.map((m) => {
        let finalType = m.purchaseType;
        if (finalType === 'CUSTOM' && m.customPurchaseType?.trim()) {
          finalType = m.customPurchaseType.trim();
        }
        return {
          name: m.name,
          category: m.category,
          unit: m.unit,
          colorName: m.colorName?.trim() || undefined,
          colorCode: m.colorCode?.trim() || undefined,
          purchaseType: finalType,
          qty: Number(m.qty) || 1,
          unitCost: Number(m.unitCost) || 0,
          notes: m.notes,
        };
      }),
    };

    try {
      let res: { success: boolean; error?: string } = { success: false };

      // 1. Coba Server Action utama
      try {
        res = await savePurchasedMaterialsBatch(batchPayload);
      } catch (actionErr: any) {
        console.warn('Server Action savePurchasedMaterialsBatch gagal, beralih ke REST API fallback:', actionErr);
      }

      // 2. Fallback REST API jika Server Action gagal
      if (!res.success) {
        const apiRes = await fetch('/api/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'PURCHASE_BATCH',
            params: batchPayload,
          }),
        });
        res = await apiRes.json();
      }

      if (res.success) {
        alert(
          `BERHASIL DICATAT KE GUDANG!\n\n` +
          `• ${materials.length} item bahan & aksesoris langsung masuk ke Stok Gudang Bahan Baku.\n` +
          (createExpense ? `• Pengeluaran sebesar ${formatRupiah(totalExpense)} otomatis tercatat di Buku Kas Keuangan (${bankAccount}).\n` : '') +
          (receiptPhotoUrl ? `• Bukti nota belanja berhasil dilampirkan.\n` : '') +
          (activeOrder ? `• Alokasi: SPK ${activeOrder.spkNumber} (${activeOrder.customerName}).` : '• Alokasi: Stok Umum Gudang (Bebas).')
        );
        window.dispatchEvent(new Event('armey_order_updated'));
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('armey_inventory_updated'));
        window.dispatchEvent(new CustomEvent('armey_finance_updated'));
        if (onSuccess) onSuccess();
        setMaterials([]);
        setReceiptPhotoUrl('');
        onClose();
      } else {
        alert(`Gagal menyimpan: ${res.error || 'Terjadi kesalahan pada server'}`);
      }
    } catch (err: any) {
      alert(`Terjadi error saat menyimpan belanja: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in select-none">
      <div className="relative w-full max-w-5xl max-h-[94vh] rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
        {/* Header Modal */}
        <div className="flex items-center justify-between bg-gradient-to-r from-teal-700 via-emerald-800 to-indigo-950 px-6 py-4 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/20 text-white shadow-xs">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider">
                  Catat Belanja Bahan & Aksesoris Gudang
                </h3>
                {activeOrder ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                    {activeOrder.spkNumber || activeOrder.id}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-400 text-teal-950 text-[10px] font-black">
                    Stok Umum Gudang
                  </span>
                )}
              </div>
              <p className="text-[11px] text-teal-200">
                Otomatis masuk ke <b>Gudang Bahan Baku</b> & tersinkron ke <b>Buku Kas / Cash Flow</b>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Info SPK Singkat (Jika SPK terpilih) */}
        {activeOrder && (
          <div className="bg-teal-50/90 px-6 py-3 border-b border-teal-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4 flex-wrap">
              <div>
                <span className="text-[10px] text-teal-700 font-bold block">KONSUMEN:</span>
                <span className="font-extrabold text-slate-900">{activeOrder.customerName}</span>
              </div>
              <div>
                <span className="text-[10px] text-teal-700 font-bold block">PRODUK & JUMLAH:</span>
                <span className="font-bold text-slate-800">
                  {activeOrder.productType} ({activeOrder.totalQty} Pcs)
                </span>
              </div>
              <div>
                <span className="text-[10px] text-teal-700 font-bold block">KAIN & WARNA SPK:</span>
                <span className="font-bold text-teal-900">
                  {activeOrder.fabricType} - {activeOrder.fabricColor || 'Standar'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-teal-700 font-bold block">DEADLINE PRODUKSI:</span>
              <span className="font-bold text-rose-700">{activeOrder.deadline}</span>
            </div>
          </div>
        )}

        {/* Content Form Scrollable */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Supplier & Toko Kain + Alokasi SPK Dropdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Toko Kain / Suplier Pembelian:
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Nama toko bahan / supplier..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pilih Alokasi SPK / Penggunaan:
              </label>
              <div className="relative">
                <select
                  value={selectedOrderId}
                  onChange={(e) => handleOrderChange(e.target.value)}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  <option value="">Stok Umum Gudang (Tanpa SPK / Persediaan Bebas)</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.spkNumber || o.id} - {o.customerName} ({o.productType})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quick Add Presets untuk Aksesoris */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              + Tambah Cepat Aksesoris:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  handleAddRow({
                    name: 'Kancing Kemeja 4 Lubang',
                    category: 'Kancing',
                    unit: 'Gross',
                    colorName: activeOrder?.fabricColor || 'Hitam',
                    colorCode: activeOrder?.primaryColorCode || 'Standar',
                    purchaseType: 'GROSS',
                    qty: 2,
                    unitCost: 22000,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                + Kancing (Gross)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAddRow({
                    name: 'Resleting Besi / Coil YKK',
                    category: 'Resleting',
                    unit: 'Pcs',
                    colorName: 'Hitam',
                    colorCode: 'YKK-Standard',
                    purchaseType: 'ECERAN',
                    qty: activeOrder?.totalQty || 50,
                    unitCost: 8500,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                + Resleting YKK (Pcs)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAddRow({
                    name: 'Benang Jahit 5000 Yard',
                    category: 'Benang',
                    unit: 'Cones',
                    colorName: activeOrder?.fabricColor || 'Hitam',
                    colorCode: 'Standard',
                    purchaseType: 'ECERAN',
                    qty: 3,
                    unitCost: 17500,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                + Benang Jahit (Cones)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAddRow({
                    name: 'Karet Rib Leher Katun',
                    category: 'Rib',
                    unit: 'Kg',
                    colorName: activeOrder?.fabricColor || 'Hitam',
                    colorCode: 'Standard',
                    purchaseType: 'ECERAN',
                    qty: 2,
                    unitCost: 95000,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                + Rib Kerah (Kg)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAddRow({
                    name: 'Label Woven AL HIJAZ',
                    category: 'Aksesoris',
                    unit: 'Pack',
                    colorName: 'Hitam / Emas',
                    colorCode: 'ARM-01',
                    purchaseType: 'PACK',
                    qty: activeOrder?.totalQty || 100,
                    unitCost: 450,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                + Label (Pack)
              </button>
              <button
                type="button"
                onClick={() => handleAddRow()}
                className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-black transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
              >
                <Plus className="h-3 w-3" />
                <span>+ Baris Kustom</span>
              </button>
            </div>
          </div>

          {/* Tabel Rincian Pembelian Bahan & Aksesoris */}
          <div className="rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs min-w-[850px]">
              <thead className="bg-slate-900 text-white font-bold text-[11px]">
                <tr>
                  <th className="p-3 w-40">Nama Bahan / Aksesoris</th>
                  <th className="p-3 w-24">Kategori</th>
                  <th className="p-3 w-28">Warna</th>
                  <th className="p-3 w-28">Kode Warna</th>
                  <th className="p-3 w-36">Tipe Beli</th>
                  <th className="p-3 w-28 text-center">Jumlah & Satuan</th>
                  <th className="p-3 w-28 text-right">Harga Beli (Rp)</th>
                  <th className="p-3 w-28 text-right">Subtotal</th>
                  <th className="p-3 w-10 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {materials.map((mat) => {
                  const subtotal = (Number(mat.qty) || 0) * (Number(mat.unitCost) || 0);

                  return (
                    <tr key={mat.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* 1. Nama Item */}
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={mat.name}
                          onChange={(e) => handleUpdateRow(mat.id, { name: e.target.value })}
                          className="w-full p-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-teal-500"
                          placeholder="Nama bahan..."
                        />
                      </td>

                      {/* 2. Kategori */}
                      <td className="p-2.5">
                        <select
                          value={mat.category}
                          onChange={(e) => handleUpdateRow(mat.id, { category: e.target.value as any })}
                          className="w-full p-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none cursor-pointer"
                        >
                          <option value="Kain">Kain</option>
                          <option value="Aksesoris">Aksesoris</option>
                          <option value="Benang">Benang</option>
                          <option value="Kancing">Kancing</option>
                          <option value="Resleting">Resleting</option>
                          <option value="Rib">Rib</option>
                          <option value="Packaging">Packaging</option>
                        </select>
                      </td>

                      {/* 3. Warna (Nama Warna) */}
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={mat.colorName || ''}
                          onChange={(e) => handleUpdateRow(mat.id, { colorName: e.target.value })}
                          className="w-full p-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-teal-500"
                          placeholder="Mis: Abu Tua / Hitam"
                        />
                      </td>

                      {/* 4. Kode Warna (Kode Toko) */}
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={mat.colorCode || ''}
                          onChange={(e) => handleUpdateRow(mat.id, { colorCode: e.target.value })}
                          className="w-full p-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-teal-500"
                          placeholder="Mis: 24B / Reaktif"
                        />
                      </td>

                      {/* 5. Tipe Pembelian */}
                      <td className="p-2.5">
                        <select
                          value={mat.purchaseType}
                          onChange={(e) => {
                            const val = e.target.value;
                            const foundOpt = PURCHASE_TYPE_OPTIONS.find((o) => o.value === val);
                            handleUpdateRow(mat.id, {
                              purchaseType: val,
                              unit: foundOpt ? foundOpt.defaultUnit : mat.unit,
                            });
                          }}
                          className="w-full p-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-800 bg-white focus:outline-none cursor-pointer"
                        >
                          {PURCHASE_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {mat.purchaseType === 'CUSTOM' && (
                          <input
                            type="text"
                            value={mat.customPurchaseType || ''}
                            onChange={(e) => handleUpdateRow(mat.id, { customPurchaseType: e.target.value })}
                            placeholder="Ketik tipe beli..."
                            className="w-full mt-1 p-1 rounded border border-slate-300 text-[10px] font-semibold text-slate-900"
                          />
                        )}
                      </td>

                      {/* 6. Qty & Satuan */}
                      <td className="p-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={mat.qty}
                            onChange={(e) => handleUpdateRow(mat.id, { qty: Number(e.target.value) })}
                            className="w-14 p-1.5 rounded-lg border border-slate-200 text-xs font-black text-center text-slate-900 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={mat.unit}
                            onChange={(e) => handleUpdateRow(mat.id, { unit: e.target.value })}
                            className="w-14 p-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-center text-slate-700 focus:outline-none"
                            placeholder="Satuan"
                          />
                        </div>
                      </td>

                      {/* 7. Harga Beli Satuan */}
                      <td className="p-2.5">
                        <input
                          type="number"
                          min="0"
                          value={mat.unitCost}
                          onChange={(e) => handleUpdateRow(mat.id, { unitCost: Number(e.target.value) })}
                          className="w-full p-1.5 rounded-lg border border-slate-200 text-xs font-mono font-bold text-right text-slate-900 focus:outline-none"
                          placeholder="0"
                        />
                      </td>

                      {/* 8. Subtotal */}
                      <td className="p-2.5 text-right font-mono font-black text-slate-900">
                        {formatRupiah(subtotal)}
                      </td>

                      {/* 9. Tombol Hapus */}
                      <td className="p-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(mat.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus Baris"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Upload Bukti Nota Belanja */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-teal-700" />
                <span>Unggah Bukti Nota Belanja / Bon Toko (Opsional):</span>
              </label>
              {receiptPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setReceiptPhotoUrl('')}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="h-3 w-3" /> Hapus Nota
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {receiptPhotoUrl && (
                <div className="relative group w-20 h-20 rounded-xl overflow-hidden border-2 border-teal-500 shadow-xs shrink-0">
                  <img src={receiptPhotoUrl} alt="Nota Belanja" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-[9px] text-white font-bold">Nota Terpasang</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-2xs">
                  <Upload className="h-3.5 w-3.5 text-slate-500" />
                  <span>Pilih Foto Nota</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleReceiptUpload}
                  />
                </label>
                <label className="px-3.5 py-2 rounded-xl bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-2xs">
                  <Camera className="h-3.5 w-3.5 text-teal-600" />
                  <span>Foto Kamera HP</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleReceiptUpload}
                  />
                </label>
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              Foto nota belanja akan tersimpan di gudang dan otomatis terlampir pada pengeluaran Buku Kas Keuangan.
            </p>
          </div>

          {/* Ringkasan Total Belanja & Integrasi Kas */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Estimasi Belanja Bahan:
                </span>
                <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                  {formatRupiah(totalExpense)}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {materials.length} Item bahan baku & aksesoris siap masuk ke gudang
                </span>
              </div>

              {/* Opsi Sinkronisasi ke Buku Kas Keuangan */}
              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createExpense}
                    onChange={(e) => setCreateExpense(e.target.checked)}
                    className="h-4 w-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Catat Pengeluaran ke Buku Kas Keuangan
                  </span>
                </label>

                {createExpense && (
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                    <span className="text-[10px] text-slate-500 font-bold">Rekening:</span>
                    {(['BCA', 'MANDIRI', 'PETTY_CASH'] as const).map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => setBankAccount(acc)}
                        className={`px-2 py-0.5 rounded text-[10px] font-black border transition-all cursor-pointer ${
                          bankAccount === acc
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {acc === 'PETTY_CASH' ? 'Petty Cash' : acc}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs shadow-md shadow-teal-600/30 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isSubmitting ? 'Menyimpan ke Gudang...' : 'Simpan Belanja & Masukkan ke Gudang'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
