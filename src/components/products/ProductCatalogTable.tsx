'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  Search, 
  Tag, 
  Printer, 
  Copy, 
  Check, 
  PlusCircle, 
  Shirt, 
  Palette, 
  Layers, 
  ArrowUpDown,
  Sparkles,
  ExternalLink,
  Info,
  Maximize2,
  X,
  Camera,
  Upload,
  Image as ImageIcon,
  Loader2,
  Trash2
} from 'lucide-react';
import { MasterProduct, BusinessCategory } from '@/lib/masterDataTypes';
import { ALL_MASTER_PRODUCTS } from '@/lib/masterProductsCatalog';
import { getStoredMasterData, fetchMasterDataFromServer } from '@/lib/masterDataService';
import { ALL_OFFICIAL_CATALOG_PRODUCTS, CatalogProductItem } from '@/lib/portalCatalogData';
import { formatRupiah } from '@/lib/utils';

export interface ProductCatalogTableProps {
  isReseller?: boolean;
  onSelectForOrder?: (product: MasterProduct) => void;
  onSelectForCalc?: (product: MasterProduct) => void; // Deprecated, kept for backward compatibility
}

export const ProductCatalogTable: React.FC<ProductCatalogTableProps> = ({
  isReseller = false,
  onSelectForOrder
}) => {
  const [products, setProducts] = useState<MasterProduct[]>(() => ALL_MASTER_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | BusinessCategory>('ALL');
  const [copiedSku, setCopiedSku] = useState<string | null>(null);
  const [isCopiedList, setIsCopiedList] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'sku' | 'price_asc' | 'price_desc'>('sku');

  // Sinkronisasi Gambar Katalog (dari /api/catalog/images & LocalStorage)
  const [catalogImages, setCatalogImages] = useState<Record<string, string>>({});
  const [isImagesLoading, setIsImagesLoading] = useState(true);

  // Modal Preview & Upload Gambar
  const [previewProduct, setPreviewProduct] = useState<{
    product: MasterProduct;
    imageUrl: string | null;
    catalogItem?: CatalogProductItem;
  } | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 1. Load latest Master Data from ERP
  useEffect(() => {
    try {
      const local = getStoredMasterData();
      if (local && local.products && local.products.length > 0) {
        setProducts(local.products);
      }
      fetchMasterDataFromServer().then((srv) => {
        if (srv && srv.products && srv.products.length > 0) {
          setProducts(srv.products);
        }
      }).catch(() => {});
    } catch (e) {
      console.warn('Gagal load master data di tabel produk:', e);
    }
  }, []);

  // 2. Load and Sync Gambar dari Katalog Pakaian (/api/catalog/images)
  useEffect(() => {
    let isMounted = true;

    // Load from cache first for instant display
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('armey_catalog_custom_images');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed === 'object') {
            setCatalogImages(parsed);
          }
        }
      } catch (err) {
        console.warn('Gagal load cached catalog images:', err);
      }
    }

    // Fetch latest from API server
    fetch('/api/catalog/images')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.success && data.images && isMounted) {
          setCatalogImages(data.images);
          try {
            // Hanya simpan string URL yang aman di localStorage
            const cleanImages: Record<string, string> = {};
            for (const [k, v] of Object.entries(data.images)) {
              if (v && typeof v === 'string') {
                cleanImages[k] = v;
              }
            }
            localStorage.setItem('armey_catalog_custom_images', JSON.stringify(cleanImages));
          } catch {}
        }
      })
      .catch((err) => {
        console.warn('Gagal memuat sinkronisasi gambar katalog:', err);
      })
      .finally(() => {
        if (isMounted) setIsImagesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Peta Cepat Pencocokan Katalog Pakaian (CatalogProductItem)
  const catalogItemMap = useMemo(() => {
    const map = new Map<string, CatalogProductItem>();
    ALL_OFFICIAL_CATALOG_PRODUCTS.forEach((item) => {
      if (item.id) map.set(item.id.toLowerCase(), item);
      if (item.sku) map.set(item.sku.toLowerCase(), item);
      if (item.name) map.set(item.name.toLowerCase().trim(), item);
    });
    return map;
  }, []);

  // Helper Pencarian Foto Sinkron untuk Sebuah MasterProduct
  const getProductImageInfo = (p: MasterProduct): { imageUrl: string | null; catalogItem?: CatalogProductItem } => {
    // A. Prioritas 1: URL gambar langsung pada MasterProduct
    if (p.imageUrl) {
      return { imageUrl: p.imageUrl };
    }

    // B. Cari item padanan di Katalog Resmi Pakaian
    const catItem = 
      catalogItemMap.get(p.id.toLowerCase()) ||
      (p.sku ? catalogItemMap.get(p.sku.toLowerCase()) : undefined) ||
      catalogItemMap.get(p.name.toLowerCase().trim());

    // C. Daftar kunci pencarian gambar di catalogImages
    const candidates: string[] = [
      p.id,
      p.sku,
      p.sku?.toLowerCase(),
      p.name.toLowerCase().trim(),
      catItem?.id,
      catItem?.id?.toLowerCase(),
    ].filter(Boolean) as string[];

    // D. Tambahkan alias umum konveksi
    const n = p.name.toLowerCase();
    if (n.includes('kaos oblong')) candidates.push('kaos-oblong', 'knv-034');
    if (n.includes('kaos oversize')) candidates.push('kaos-oversize', 'knv-035');
    if (n.includes('kaos boxy')) candidates.push('kaos-boxy');
    if (n.includes('kemeja pdh') || n.includes('kemeja pdl')) candidates.push('kemeja-pdh-pdl', 'knv-001');
    if (n.includes('jas almamater')) candidates.push('jas-almamater', 'knv-006');
    if (n.includes('rompi')) candidates.push('rompi', 'knv-012');
    if (n.includes('jaket')) candidates.push('jaket', 'knv-021');
    if (n.includes('hoodie')) candidates.push('hoodie', 'knv-028');
    if (n.includes('sweater')) candidates.push('sweater', 'knv-029');
    if (n.includes('olahraga sd')) candidates.push('stelan-olahraga-sd', 'knv-037');
    if (n.includes('olahraga smp')) candidates.push('stelan-olahraga-smp', 'knv-038');
    if (n.includes('olahraga sma')) candidates.push('stelan-olahraga-sma', 'knv-039');

    for (const key of candidates) {
      if (catalogImages[key]) {
        return { imageUrl: catalogImages[key], catalogItem: catItem };
      }
    }

    return { imageUrl: null, catalogItem: catItem };
  };

  // Helper Kompresi Gambar Otomatis Sebelum Upload (<200KB)
  const compressImage = async (file: File, maxWidth = 1200, quality = 0.82): Promise<{ dataUrl: string; blob: Blob }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            canvas.toBlob((b) => {
              resolve({ dataUrl, blob: b || file });
            }, 'image/jpeg', quality);
          } else {
            resolve({ dataUrl: (e.target?.result as string) || '', blob: file });
          }
        };
        img.onerror = () => {
          resolve({ dataUrl: (e.target?.result as string) || '', blob: file });
        };
        img.src = (e.target?.result as string) || '';
      };
      reader.onerror = () => {
        resolve({ dataUrl: '', blob: file });
      };
      reader.readAsDataURL(file);
    });
  };

  // Handler Upload Foto Baru untuk Produk
  const handleUploadPhoto = async (file: File) => {
    if (!previewProduct) return;
    setIsUploadingPhoto(true);
    setUploadMessage(null);

    try {
      const { dataUrl } = await compressImage(file, 1200, 0.82);
      if (!dataUrl) {
        throw new Error('Gagal memproses gambar');
      }

      const targetId = previewProduct.catalogItem?.id || previewProduct.product.id;

      const res = await fetch('/api/catalog/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: targetId,
          imageData: dataUrl,
          role: 'desain'
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan foto katalog');
      }

      // Update state lokal
      const updatedImages = { ...catalogImages, [targetId]: dataUrl, [previewProduct.product.id]: dataUrl };
      setCatalogImages(updatedImages);
      setPreviewProduct((prev) => prev ? { ...prev, imageUrl: dataUrl } : null);
      setUploadMessage({ type: 'success', text: 'Foto katalog produk berhasil disinkronkan!' });

      try {
        localStorage.setItem('armey_catalog_custom_images', JSON.stringify(updatedImages));
      } catch {}
    } catch (err: any) {
      setUploadMessage({ type: 'error', text: err?.message || 'Gagal mengunggah foto' });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Filter & Sort Products
  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.isActive !== false);

    if (selectedCategory !== 'ALL') {
      list = list.filter((p) => p.categoryId === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) => 
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'price_asc') return (a.baseSellingPrice || 0) - (b.baseSellingPrice || 0);
      if (sortBy === 'price_desc') return (b.baseSellingPrice || 0) - (a.baseSellingPrice || 0);
      return (a.sku || '').localeCompare(b.sku || '');
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Counts by category
  const counts = useMemo(() => {
    const konveksi = products.filter((p) => p.categoryId === 'KONVEKSI' && p.isActive !== false).length;
    const percetakan = products.filter((p) => p.categoryId === 'PERCETAKAN' && p.isActive !== false).length;
    const sublime = products.filter((p) => p.categoryId === 'SUBLIME' && p.isActive !== false).length;
    return {
      all: products.filter((p) => p.isActive !== false).length,
      konveksi,
      percetakan,
      sublime
    };
  }, [products]);

  // Copy SKU handler
  const handleCopySku = (sku: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(sku);
      setCopiedSku(sku);
      setTimeout(() => setCopiedSku(null), 2000);
    }
  };

  // Format and Copy text version of price list for WhatsApp
  const handleCopyPriceListText = () => {
    const lines: string[] = [];
    lines.push('📋 *DAFTAR HARGA KATALOG PRODUK AL HIJAZ GARMENT*');
    lines.push(`Total Item: ${filteredProducts.length} Produk`);
    lines.push(`Kategori: ${selectedCategory === 'ALL' ? 'Semua Produk' : selectedCategory}`);
    lines.push('----------------------------------------');

    filteredProducts.forEach((p, idx) => {
      const cat = p.categoryId === 'KONVEKSI' ? 'KONVEKSI' : p.categoryId === 'PERCETAKAN' ? 'PERCETAKAN' : 'SUBLIM';
      lines.push(`${idx + 1}. [${p.sku}] *${p.name}*`);
      lines.push(`   Jenis: ${cat} | Est. Harga: ${formatRupiah(p.baseSellingPrice || 0)}/${p.unit || 'pcs'}`);
      if (p.minOrderQty) {
        lines.push(`   Min. Order: ${p.minOrderQty} ${p.unit || 'pcs'}`);
      }
      lines.push('');
    });

    lines.push('----------------------------------------');
    lines.push('Official AL HIJAZ GARMENT & Digital Printing');

    const fullText = lines.join('\n');
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(fullText);
      setIsCopiedList(true);
      setTimeout(() => setIsCopiedList(false), 2500);
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-6 rounded-3xl text-white shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40">
              Sinkron Katalog Resmi
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Total {products.length} Produk Master
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
            <Tag className="h-5 w-5 sm:h-6 sm:w-6 text-amber-400" />
            <span>Tabel Katalog Produk & Estimasi Harga Jual</span>
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            {isReseller 
              ? 'Daftar resmi produk pabrik AL HIJAZ lengkap dengan foto model katalog, kode SKU standar, dan rekomendasi estimasi harga jual konsumen.'
              : 'Master tabel produk resmi AL HIJAZ (Konveksi, Percetakan, Sublim). Foto produk tersinkronisasi langsung dengan Katalog Pakaian Tim Desain.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyPriceListText}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-all active:scale-95 border border-slate-700"
          >
            {isCopiedList ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                <span>Tersalin ke Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-amber-400" />
                <span>Salin Teks Daftar Harga</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shadow-xs border border-white/10"
          >
            <Printer className="h-4 w-4 text-slate-300" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* 4 Cards Ringkasan Kategori */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSelectedCategory('ALL')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedCategory === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className={`text-[10px] font-black uppercase block ${selectedCategory === 'ALL' ? 'text-slate-300' : 'text-slate-400'}`}>
            Semua Produk
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black font-mono">{counts.all}</span>
            <span className={`text-[10px] font-bold ${selectedCategory === 'ALL' ? 'text-amber-400' : 'text-slate-500'}`}>Item</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('KONVEKSI')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedCategory === 'KONVEKSI'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Shirt className={`h-3.5 w-3.5 ${selectedCategory === 'KONVEKSI' ? 'text-white' : 'text-blue-600'}`} />
            <span className={`text-[10px] font-black uppercase block ${selectedCategory === 'KONVEKSI' ? 'text-blue-100' : 'text-blue-700'}`}>
              Konveksi
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black font-mono">{counts.konveksi}</span>
            <span className={`text-[10px] font-bold ${selectedCategory === 'KONVEKSI' ? 'text-blue-100' : 'text-slate-500'}`}>Model</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('PERCETAKAN')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedCategory === 'PERCETAKAN'
              ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Layers className={`h-3.5 w-3.5 ${selectedCategory === 'PERCETAKAN' ? 'text-white' : 'text-amber-600'}`} />
            <span className={`text-[10px] font-black uppercase block ${selectedCategory === 'PERCETAKAN' ? 'text-amber-100' : 'text-amber-700'}`}>
              Percetakan
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black font-mono">{counts.percetakan}</span>
            <span className={`text-[10px] font-bold ${selectedCategory === 'PERCETAKAN' ? 'text-amber-100' : 'text-slate-500'}`}>Item</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('SUBLIME')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedCategory === 'SUBLIME'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-purple-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Palette className={`h-3.5 w-3.5 ${selectedCategory === 'SUBLIME' ? 'text-white' : 'text-purple-600'}`} />
            <span className={`text-[10px] font-black uppercase block ${selectedCategory === 'SUBLIME' ? 'text-purple-100' : 'text-purple-700'}`}>
              Sublim
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black font-mono">{counts.sublime}</span>
            <span className={`text-[10px] font-bold ${selectedCategory === 'SUBLIME' ? 'text-purple-100' : 'text-slate-500'}`}>Item</span>
          </div>
        </button>
      </div>

      {/* FILTER & PENCARIAN REAL-TIME */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nama produk atau SKU (misal: PDH, KTS-01, Hoodie, Banner)..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-600">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="sku">Urutkan: Kode SKU</option>
              <option value="name">Urutkan: Nama Produk</option>
              <option value="price_asc">Harga: Terendah</option>
              <option value="price_desc">Harga: Tertinggi</option>
            </select>
          </div>

          <Link
            href="/katalog"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 transition-all"
            title="Buka Halaman Katalog Pakaian & Bahan Lengkap"
          >
            <span>Katalog Web</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* TABEL PRODUK RESMI (DENGAN FOTO SINKRON KATALOG & TANPA TOMBOL HITUNG) */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-bold tracking-wider uppercase text-[11px] border-b border-slate-800">
                <th className="py-3.5 px-3 text-center w-12">NO</th>
                <th className="py-3.5 px-3 text-center w-16 sm:w-20">FOTO</th>
                <th className="py-3.5 px-4 w-28">SKU</th>
                <th className="py-3.5 px-5">NAMA PRODUK</th>
                <th className="py-3.5 px-4 text-center w-36">JENIS PRODUK</th>
                <th className="py-3.5 px-5 text-right w-44">ESTIMASI HARGA JUAL</th>
                <th className="py-3.5 px-4 text-center w-28">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Tag className="h-8 w-8 mx-auto mb-2 text-slate-300 opacity-60" />
                    <p className="font-bold text-sm">Produk tidak ditemukan</p>
                    <p className="text-xs text-slate-400 mt-0.5">Coba gunakan kata kunci pencarian yang berbeda</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, idx) => {
                  const isKonveksi = p.categoryId === 'KONVEKSI';
                  const isPercetakan = p.categoryId === 'PERCETAKAN';
                  const isSublime = p.categoryId === 'SUBLIME';

                  const { imageUrl, catalogItem } = getProductImageInfo(p);

                  return (
                    <tr 
                      key={p.id || p.sku || idx}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* 1. NO */}
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-400 text-xs">
                        {idx + 1}
                      </td>

                      {/* 2. FOTO PRODUK (SINKRON DENGAN KATALOG PAKAIAN) */}
                      <td className="py-2.5 px-3 text-center">
                        {imageUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewProduct({ product: p, imageUrl, catalogItem })}
                            className="relative group/thumb block mx-auto cursor-pointer focus:outline-none"
                            title="Klik untuk melihat foto lebih besar / ganti foto"
                          >
                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border border-slate-200 group-hover/thumb:border-indigo-500 shadow-xs group-hover/thumb:shadow-md transition-all bg-slate-50 flex items-center justify-center">
                              <img
                                src={imageUrl}
                                alt={p.name}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
                                loading="lazy"
                              />
                            </div>
                            <span className="absolute -bottom-1 -right-1 p-0.5 bg-slate-900/80 rounded-full text-white opacity-0 group-hover/thumb:opacity-100 transition-opacity">
                              <Maximize2 className="h-2.5 w-2.5" />
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPreviewProduct({ product: p, imageUrl: null, catalogItem })}
                            className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-2xl border flex flex-col items-center justify-center p-1 transition-all cursor-pointer hover:border-indigo-400 hover:shadow-xs group/empty focus:outline-none"
                            style={{
                              backgroundColor: isKonveksi ? '#eff6ff' : isPercetakan ? '#fffbeb' : '#faf5ff',
                              borderColor: isKonveksi ? '#bfdbfe' : isPercetakan ? '#fde68a' : '#e9d5ff',
                            }}
                            title={!isReseller ? 'Klik untuk melihat detail & unggah foto produk' : 'Klik untuk melihat detail katalog'}
                          >
                            {isKonveksi ? (
                              <Shirt className="h-5 w-5 text-blue-500 group-hover/empty:scale-110 transition-transform" />
                            ) : isPercetakan ? (
                              <Layers className="h-5 w-5 text-amber-500 group-hover/empty:scale-110 transition-transform" />
                            ) : (
                              <Palette className="h-5 w-5 text-purple-500 group-hover/empty:scale-110 transition-transform" />
                            )}
                            <span className="text-[8px] font-black text-slate-400 mt-0.5 uppercase tracking-tighter">
                              {!isReseller ? '+ Foto' : 'Pola'}
                            </span>
                          </button>
                        )}
                      </td>

                      {/* 3. SKU */}
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleCopySku(p.sku)}
                          title="Klik untuk menyalin SKU"
                          className="inline-flex items-center gap-1 font-mono font-black text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer group"
                        >
                          <span>{p.sku}</span>
                          {copiedSku === p.sku ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-2.5 w-2.5 text-slate-400 group-hover:text-slate-700" />
                          )}
                        </button>
                      </td>

                      {/* 4. NAMA PRODUK */}
                      <td className="py-3 px-5">
                        <div className="font-extrabold text-slate-900 text-xs sm:text-sm">
                          {p.name}
                        </div>
                        {p.description && (
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {p.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                          <span>Satuan: <strong className="text-slate-600 uppercase">{p.unit || 'pcs'}</strong></span>
                          <span>&bull;</span>
                          <span>Min. Order: <strong className="text-slate-600">{p.minOrderQty || 12} {p.unit || 'pcs'}</strong></span>
                        </div>
                      </td>

                      {/* 5. JENIS PRODUK (KONVEKSI / PERCETAKAN / SUBLIM) */}
                      <td className="py-3 px-4 text-center">
                        {isKonveksi && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-blue-50 text-blue-800 border border-blue-200">
                            <Shirt className="h-3 w-3 text-blue-600" />
                            <span>KONVEKSI</span>
                          </span>
                        )}
                        {isPercetakan && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-900 border border-amber-300">
                            <Layers className="h-3 w-3 text-amber-600" />
                            <span>PERCETAKAN</span>
                          </span>
                        )}
                        {isSublime && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-purple-50 text-purple-900 border border-purple-200">
                            <Palette className="h-3 w-3 text-purple-600" />
                            <span>SUBLIM</span>
                          </span>
                        )}
                      </td>

                      {/* 6. ESTIMASI HARGA JUAL */}
                      <td className="py-3 px-5 text-right">
                        <div className="font-mono font-black text-slate-900 text-xs sm:text-sm">
                          {formatRupiah(p.baseSellingPrice || 0)}
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold block">
                          per {p.unit || 'pcs'}
                        </span>
                      </td>

                      {/* 7. AKSI (HANYA TOMBOL SPK, TOMBOL HITUNG SUDAH DIHILANGKAN) */}
                      <td className="py-3 px-4 text-center">
                        {onSelectForOrder ? (
                          <button
                            type="button"
                            onClick={() => onSelectForOrder(p)}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs shadow-indigo-600/20 transition-all cursor-pointer mx-auto"
                            title="Buat SPK / Pesanan dengan produk ini"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>SPK</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono">
                            Aktif
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* FOOTER INFO SINKRONISASI */}
      <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-indigo-900">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-indigo-600 shrink-0" />
          <span>
            Foto produk disinkronkan otomatis dengan <strong>Katalog Pakaian Pabrik AL HIJAZ</strong>. Tim Desain dapat memperbarui foto produk kapan saja dan akan langsung tampil di seluruh portal.
          </span>
        </div>
        <Link
          href="/katalog"
          target="_blank"
          className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:text-indigo-900 underline shrink-0"
        >
          <span>Buka Katalog Web Resmi</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* MODAL PREVIEW & UPLOAD FOTO PRODUK */}
      {previewProduct && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          onClick={() => {
            setPreviewProduct(null);
            setUploadMessage(null);
          }}
        >
          <div 
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-mono font-bold text-[10px]">
                  {previewProduct.product.sku}
                </span>
                <h3 className="font-extrabold text-slate-900 text-sm truncate max-w-xs">
                  {previewProduct.product.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewProduct(null);
                  setUploadMessage(null);
                }}
                className="h-8 w-8 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content Modal */}
            <div className="p-6 space-y-4">
              {/* Gambar Utama / Placeholder */}
              <div className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                {previewProduct.imageUrl ? (
                  <img
                    src={previewProduct.imageUrl}
                    alt={previewProduct.product.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-6 text-slate-400">
                    <ImageIcon className="h-16 w-16 mb-2 text-slate-600" />
                    <p className="font-bold text-sm text-slate-300">Belum ada foto produk terpasang</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {!isReseller 
                        ? 'Unggah foto produk untuk menyinkronkan dengan katalog pakaian resmi'
                        : 'Produk ini menggunakan pola standar pabrik AL HIJAZ'}
                    </p>
                  </div>
                )}

                {/* Badge Kategori di Pojok Gambar */}
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-900/80 backdrop-blur-md text-white border border-white/20">
                    {previewProduct.product.categoryId}
                  </span>
                </div>
              </div>

              {/* Status Pesan Upload */}
              {uploadMessage && (
                <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  uploadMessage.type === 'success' 
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                  {uploadMessage.type === 'success' ? <Check className="h-4 w-4 shrink-0" /> : <Info className="h-4 w-4 shrink-0" />}
                  <span>{uploadMessage.text}</span>
                </div>
              )}

              {/* Rincian Produk Singkat */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Estimasi Harga Jual:</span>
                  <span className="font-mono font-black text-slate-900 text-sm">
                    {formatRupiah(previewProduct.product.baseSellingPrice || 0)} / {previewProduct.product.unit || 'pcs'}
                  </span>
                </div>
                {previewProduct.product.description && (
                  <p className="text-xs text-slate-600 border-t border-slate-200/60 pt-2 mt-1">
                    {previewProduct.product.description}
                  </p>
                )}
                {previewProduct.catalogItem && previewProduct.catalogItem.recommendedFabrics && previewProduct.catalogItem.recommendedFabrics.length > 0 && (
                  <div className="text-[11px] text-slate-500 pt-1">
                    <span className="font-semibold text-slate-700">Rekomendasi Kain: </span>
                    <span>{previewProduct.catalogItem.recommendedFabrics.join(', ')}</span>
                  </div>
                )}
              </div>

              {/* Input File Tersembunyi untuk Upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadPhoto(file);
                }}
              />

              {/* Action Buttons Modal */}
              <div className="flex items-center justify-between gap-3 pt-2">
                {!isReseller ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xs"
                    >
                      {isUploadingPhoto ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Mengunggah...</span>
                        </>
                      ) : (
                        <>
                          <Camera className="h-4 w-4" />
                          <span>{previewProduct.imageUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
                        </>
                      )}
                    </button>

                    <Link
                      href="/katalog"
                      target="_blank"
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
                    >
                      <span>Katalog Pakaian</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                ) : (
                  <Link
                    href="/katalog"
                    target="_blank"
                    className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1.5 transition-all"
                  >
                    <span>Buka Detail di Katalog</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}

                {onSelectForOrder && (
                  <button
                    type="button"
                    onClick={() => {
                      const prod = previewProduct.product;
                      setPreviewProduct(null);
                      onSelectForOrder(prod);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Buat SPK Sekarang</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
