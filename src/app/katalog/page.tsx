'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Shirt,
  Layers,
  Search,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  SlidersHorizontal,
  Info,
  Maximize2,
  X,
  Flame,
  Star,
  Check,
  Package,
  Scissors,
  Eye,
  Camera,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Lock,
  Unlock,
  ShieldAlert,
  Save,
  CheckCircle,
  AlertCircle,
  Edit3,
  Tag,
  Plus,
  Printer,
  Palette,
  Calculator
} from 'lucide-react';
import { WebsiteQuickEstimatorModal } from '@/components/pricing/WebsiteQuickEstimatorModal';
import {
  getStoredProductTypes,
  saveStoredProductTypes,
  getStoredCatalogDetails,
  saveStoredCatalogDetails,
  getStoredCatalogPrices,
  saveStoredCatalogPrices,
  syncCatalogFromServer
} from '@/lib/catalogService';
import {
  CatalogProductItem,
  ApparelItem,
  FabricItem,
  OFFICIAL_APPAREL_CATALOG as APPAREL_CATALOG,
  OFFICIAL_PERCETAKAN_CATALOG,
  OFFICIAL_SUBLIME_CATALOG,
  OFFICIAL_FABRIC_CATALOG as FABRIC_CATALOG,
  ALL_OFFICIAL_CATALOG_PRODUCTS
} from '@/lib/portalCatalogData';
export type { CatalogProductItem, ApparelItem, FabricItem };


// ============================================================================
// KOMPONEN RENDER VISUAL SILUET PRODUK DEFAULT (KONVEKSI, PERCETAKAN & SUBLIME)
// ============================================================================
function DefaultApparelVisual({ item }: { item: CatalogProductItem }) {
  const isPdh = item.svgType === 'shirt_pdh';
  const isHoodie = item.svgType === 'hoodie_pullover';
  const isJacket = item.svgType.includes('jacket') || item.svgType === 'jasket_exec';
  const isSport = item.category === 'olahraga';
  const isAlmamater = item.svgType === 'blazer_almamater';
  const isVest = item.svgType === 'vest_tactical';

  // Percetakan specific types
  const isIdCard = item.svgType === 'print_idcard';
  const isLanyard = item.svgType === 'print_lanyard';
  const isTumbler = item.svgType === 'print_tumbler' || item.svgType === 'print_mug';
  const isSticker = item.svgType === 'print_sticker';
  const isBanner = item.svgType === 'print_banner';
  const isBox = item.svgType === 'print_box';
  const isBook = item.svgType === 'print_book';
  const isStamp = item.svgType === 'print_stamp';
  const isMedal = item.svgType === 'print_medal';
  const isCalendar = item.svgType === 'print_calendar';

  // Sublime specific types
  const isSublime = item.division === 'SUBLIME';
  const isHijab = item.svgType === 'sublime_hijab';

  return (
    <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-slate-800 flex items-center justify-center p-4">
      {/* Dynamic Background Glow */}
      <div 
        className="absolute inset-0 opacity-20 blur-2xl pointer-events-none"
        style={{ backgroundColor: item.accentColor }}
      />
      
      {/* Grid Pattern Effect */}
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:12px_12px] opacity-30" />

      {/* Silhouette Graphic */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        {/* Mockup Silhouette Icon */}
        <div 
          className="relative p-4 rounded-2xl border shadow-xl flex items-center justify-center transition-transform group-hover:scale-105"
          style={{ 
            backgroundColor: `${item.accentColor}15`, 
            borderColor: `${item.accentColor}40`,
            color: item.accentColor 
          }}
        >
          {isIdCard || isLanyard ? (
            <div className="relative flex flex-col items-center">
              <div className="w-10 h-14 rounded-lg border-2 border-current flex flex-col items-center p-1 bg-slate-950/60 shadow-inner">
                <div className="w-4 h-1 bg-current rounded-full mb-1 opacity-80" />
                <div className="w-5 h-5 rounded-full border border-current opacity-70 mb-1" />
                <div className="w-7 h-1 bg-current rounded-full opacity-60 mb-1" />
                <div className="w-5 h-1 bg-current rounded-full opacity-40" />
              </div>
              <div className="absolute -top-3 w-3 h-3 rounded-full border border-current" />
            </div>
          ) : isTumbler ? (
            <div className="relative flex flex-col items-center">
              <div className="w-8 h-14 rounded-xl border-2 border-current flex flex-col items-center justify-between p-1 bg-slate-950/60">
                <div className="w-5 h-1.5 bg-current rounded-sm opacity-90" />
                <span className="text-[8px] font-black tracking-widest opacity-80">UV</span>
                <div className="w-6 h-1 bg-current rounded-full opacity-60" />
              </div>
            </div>
          ) : isSticker ? (
            <div className="relative flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl border-2 border-dashed border-current flex items-center justify-center bg-slate-950/60 rotate-6">
                <Sparkles className="h-6 w-6 stroke-[1.5]" />
              </div>
            </div>
          ) : isBanner ? (
            <div className="relative flex flex-col items-center">
              <div className="w-9 h-14 rounded-sm border-2 border-current flex flex-col items-center justify-between p-1 bg-slate-950/60">
                <div className="w-6 h-1 bg-current rounded-full opacity-80" />
                <div className="w-7 h-6 border border-dotted border-current rounded-xs opacity-60" />
                <div className="w-6 h-1 bg-current rounded-full opacity-80" />
              </div>
              <div className="w-11 h-1 bg-current rounded-full mt-0.5 opacity-90" />
            </div>
          ) : isBox ? (
            <div className="relative flex flex-col items-center">
              <Package className="h-12 w-12 stroke-[1.5]" />
            </div>
          ) : isBook || isCalendar ? (
            <div className="relative flex flex-col items-center">
              <div className="w-11 h-14 rounded-lg border-2 border-current flex flex-col p-1.5 bg-slate-950/60 shadow-inner">
                <div className="flex gap-1 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                  <div className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                </div>
                <div className="w-7 h-1 bg-current rounded-full mb-1 opacity-70" />
                <div className="w-5 h-1 bg-current rounded-full opacity-50" />
              </div>
            </div>
          ) : isStamp ? (
            <div className="relative flex flex-col items-center">
              <div className="w-7 h-8 rounded-t-full border-2 border-current bg-current/20" />
              <div className="w-10 h-3 rounded-md border-2 border-current bg-slate-950" />
            </div>
          ) : isMedal ? (
            <div className="relative flex flex-col items-center">
              <div className="w-6 h-4 border-l-2 border-r-2 border-current opacity-80 -mb-1" />
              <div className="w-10 h-10 rounded-full border-2 border-current flex items-center justify-center bg-slate-950">
                <Star className="h-5 w-5 fill-current" />
              </div>
            </div>
          ) : isHijab ? (
            <div className="relative flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl border-2 border-current flex items-center justify-center bg-slate-950/60 rotate-45">
                <Sparkles className="h-5 w-5 stroke-[1.5]" />
              </div>
            </div>
          ) : isVest ? (
            <div className="relative flex flex-col items-center">
              <Shirt className="h-14 w-14 stroke-[1.5]" />
              <div className="absolute top-5 h-1.5 w-10 bg-amber-400 rounded-full opacity-80" />
              <div className="absolute top-8 h-1.5 w-10 bg-amber-400 rounded-full opacity-80" />
            </div>
          ) : isHoodie ? (
            <div className="relative flex flex-col items-center">
              <Shirt className="h-14 w-14 stroke-[1.5]" />
              <div className="absolute -top-1 w-6 h-3 rounded-t-full border border-current" />
            </div>
          ) : isAlmamater || isPdh ? (
            <div className="relative flex flex-col items-center">
              <Shirt className="h-14 w-14 stroke-[1.5]" />
              <div className="absolute top-2 w-2 h-7 border-l-2 border-dotted border-current opacity-70" />
            </div>
          ) : isSublime || isSport ? (
            <div className="relative flex flex-col items-center">
              <Shirt className="h-14 w-14 stroke-[1.5]" />
              <span className="absolute top-4 text-[9px] font-black tracking-widest opacity-90">SUBLIM</span>
            </div>
          ) : (
            <Shirt className="h-14 w-14 stroke-[1.5]" />
          )}

          {/* Mini Badge Siluet */}
          <span 
            className="absolute -bottom-2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white shadow-xs"
            style={{ backgroundColor: item.accentColor }}
          >
            {item.division ? item.division : item.category.toUpperCase()}
          </span>
        </div>

        <span className="text-[11px] font-black text-slate-300 mt-3 tracking-wide flex items-center gap-1">
          <span>{item.division === 'PERCETAKAN' ? 'Digital Printing' : item.division === 'SUBLIME' ? 'Full Sublimasi' : 'Pola Jahit AL HIJAZ'}</span>
          <span className="text-emerald-400">✓ Presisi</span>
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// KOMPONEN RENDER VISUAL SERAT TEKSTUR KAIN DEFAULT
// ============================================================================
function DefaultFabricVisual({ item }: { item: FabricItem }) {
  const isHoneycomb = item.texturePattern === 'pique_honeycomb';
  const isDiagonal = item.texturePattern.includes('twill') || item.texturePattern.includes('diagonal');
  const isRipstop = item.texturePattern === 'ripstop_grid';
  const isDryfit = item.texturePattern.includes('dryfit');
  const isFleece = item.texturePattern.includes('fleece');

  return (
    <div className="relative w-full h-40 sm:h-44 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center p-3">
      {/* Pattern Simulation Texture */}
      {isHoneycomb ? (
        /* Sarang lebah pique heksagonal */
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1.5px,transparent_1.5px)] [background-size:8px_8px] opacity-40" />
      ) : isDiagonal ? (
        /* Garis diagonal serat drill twill */
        <div className="absolute inset-0 opacity-30 bg-[repeating-linear-gradient(45deg,#3b82f6_0px,#3b82f6_2px,transparent_2px,transparent_6px)]" />
      ) : isRipstop ? (
        /* Kotak-kotak anyaman ripstop */
        <div className="absolute inset-0 opacity-40 bg-[linear-gradient(to_right,#059669_1px,transparent_1px),linear-gradient(to_bottom,#059669_1px,transparent_1px)] bg-[size:14px_14px]" />
      ) : isDryfit ? (
        /* Pori-pori mikro dry-fit */
        <div className="absolute inset-0 bg-[radial-gradient(#06b6d4_1.5px,transparent_1.5px)] [background-size:6px_6px] opacity-45" />
      ) : isFleece ? (
        /* Bulu lembut fleece brushed */
        <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#a855f7_2px,transparent_2px)] [background-size:5px_5px]" />
      ) : (
        /* Anyaman katun halus single jersey */
        <div className="absolute inset-0 bg-[radial-gradient(#64748b_1px,transparent_1px)] [background-size:6px_6px] opacity-30" />
      )}

      {/* Texture Badge Overlay */}
      <div className="relative z-10 p-3 rounded-2xl bg-slate-900/90 border border-slate-700/80 backdrop-blur-xs text-center shadow-xl max-w-[200px]">
        <div className="flex items-center justify-center gap-1.5 text-emerald-400 mb-1">
          <Layers className="h-4 w-4" />
          <span className="text-[10px] font-black uppercase tracking-wider">Tekstur Serat</span>
        </div>
        <p className="text-xs font-black text-white truncate">{item.name}</p>
        <p className="text-[10px] text-slate-400 mt-0.5 font-mono">{item.gsm}</p>
      </div>

      <span className="absolute bottom-2 right-2 text-[9px] font-mono text-emerald-400/80 bg-slate-900/80 px-1.5 py-0.5 rounded border border-emerald-500/20">
        Garment Certified
      </span>
    </div>
  );
}

// ============================================================================
// KOMPONEN UTAMA KATALOG
// ============================================================================
function KatalogContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const initialTab: 'pakaian' | 'percetakan' | 'sublime' | 'kain' =
    initialTabParam === 'percetakan'
      ? 'percetakan'
      : initialTabParam === 'sublime' || initialTabParam === 'sublim'
      ? 'sublime'
      : initialTabParam === 'kain'
      ? 'kain'
      : 'pakaian';
  const roleParam = searchParams.get('role') || '';

  const [activeTab, setActiveTab] = useState<'pakaian' | 'percetakan' | 'sublime' | 'kain'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Custom Images Map (itemId -> Base64 data URL atau Web URL)
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [isImagesLoading, setIsImagesLoading] = useState(true);

  // Hak Akses Role Tim Desain & Owner
  const [currentRole, setCurrentRole] = useState<string>(roleParam || 'guest');
  const isDesigner = currentRole === 'desain' || currentRole === 'owner';
  const isOwner = currentRole === 'owner';

  // Sinkronisasi Produk dari Master Katalog ERP, Custom Harga & Custom Details
  const [syncedProductTypes, setSyncedProductTypes] = useState<string[]>([]);
  const [customPrices, setCustomPrices] = useState<Record<string, string>>({});
  const [customProductDetails, setCustomProductDetails] = useState<Record<string, any>>({});

  // Modal Tambah & Edit Produk Khusus Owner
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [editingProductItem, setEditingProductItem] = useState<CatalogProductItem | null>(null);
  const [productFormData, setProductFormData] = useState({
    name: '',
    category: 'kaos',
    tagline: '',
    desc: '',
    recommendedFabrics: '',
    minOrder: 12,
    estDays: '5 - 8 Hari',
    priceRange: 'Rp 50.000 - Rp 85.000',
  });

  // Modal Edit Harga Khusus Owner
  const [editingPriceItem, setEditingPriceItem] = useState<CatalogProductItem | null>(null);
  const [newPriceRangeInput, setNewPriceRangeInput] = useState('');

  // Modal State
  const [selectedApparelModal, setSelectedApparelModal] = useState<CatalogProductItem | null>(null);
  const [selectedFabricModal, setSelectedFabricModal] = useState<FabricItem | null>(null);
  const [isQuickEstimatorOpen, setIsQuickEstimatorOpen] = useState(false);

  // Modal Edit Gambar Khusus Tim Desain
  const [editingImageItem, setEditingImageItem] = useState<{ id: string; name: string; type: 'pakaian' | 'kain' } | null>(null);
  const [newImageInputUrl, setNewImageInputUrl] = useState('');
  const [newImageBase64, setNewImageBase64] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Modal Login Cepat Otorisasi Akses
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPin, setAuthPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [isVerifyingAuth, setIsVerifyingAuth] = useState(false);

  // 1. Muat Role, Produk ERP, Harga & Detail Kustom
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedRole = localStorage.getItem('armey_active_role') || localStorage.getItem('armey_auth_division');
      if (storedRole && !roleParam) {
        setCurrentRole(storedRole);
      }

      const syncCatalogData = () => {
        setSyncedProductTypes(getStoredProductTypes());
        setCustomPrices(getStoredCatalogPrices());
        setCustomProductDetails(getStoredCatalogDetails());
      };

      syncCatalogData();
      syncCatalogFromServer().then((data) => {
        if (data.products) setSyncedProductTypes(data.products);
        if (data.customPrices) setCustomPrices(data.customPrices);
        if (data.customDetails) setCustomProductDetails(data.customDetails);
      });

      window.addEventListener('armey_catalog_updated', syncCatalogData);
      window.addEventListener('armey_catalog_prices_updated', syncCatalogData);
      return () => {
        window.removeEventListener('armey_catalog_updated', syncCatalogData);
        window.removeEventListener('armey_catalog_prices_updated', syncCatalogData);
      };
    }
  }, [roleParam]);

  // Helper simpan gambar katalog ke LocalStorage secara aman tanpa melebihi kuota 5MB browser
  const safeSaveCatalogImagesToStorage = (images: Record<string, string>) => {
    if (typeof window === 'undefined') return;
    try {
      // Hanya simpan URL path bersih (bukan base64 data URL besar)
      const cleanImages: Record<string, string> = {};
      for (const [k, v] of Object.entries(images)) {
        if (v && typeof v === 'string' && !v.startsWith('data:')) {
          cleanImages[k] = v;
        }
      }
      localStorage.setItem('armey_catalog_custom_images', JSON.stringify(cleanImages));
    } catch (err) {
      try {
        localStorage.removeItem('armey_catalog_custom_images');
      } catch {}
      console.warn('[Katalog] LocalStorage kuota terlampaui, gambar tetap aman di server database:', err);
    }
  };

  // 2. Muat Gambar Kustom dari Server & LocalStorage
  useEffect(() => {
    let isMounted = true;
    const loadImages = async () => {
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('armey_catalog_custom_images');
          if (cached) {
            const parsed = JSON.parse(cached);
            setCustomImages(parsed);
          }
        } catch {}
      }

      try {
        const res = await fetch('/api/catalog/images');
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.images && isMounted) {
            setCustomImages(data.images);
            safeSaveCatalogImagesToStorage(data.images);
          }
        }
      } catch (err) {
        console.warn('Gagal memuat gambar katalog dari server:', err);
      } finally {
        if (isMounted) setIsImagesLoading(false);
      }
    };

    loadImages();
    return () => {
      isMounted = false;
    };
  }, []);

  // 3. DAFTAR PRODUK MASTER RESMI UNTUK SETIAP DIVISI BISNIS
  // A. Konveksi (56 Model Resmi Master Data)
  const unifiedApparelList: CatalogProductItem[] = useMemo(() => {
    return APPAREL_CATALOG.map((item) => {
      let merged: CatalogProductItem = { ...item };
      if (customPrices[item.id]) {
        merged.priceRange = customPrices[item.id];
      }
      if (customProductDetails[item.id]) {
        const cd = customProductDetails[item.id];
        merged = {
          ...merged,
          ...cd,
          priceRange: customPrices[item.id] || cd.priceRange || merged.priceRange,
        };
      }
      return merged;
    });
  }, [customPrices, customProductDetails]);

  // B. Percetakan (45 Produk Resmi Master Data)
  const unifiedPercetakanList: CatalogProductItem[] = useMemo(() => {
    return OFFICIAL_PERCETAKAN_CATALOG.map((item) => {
      let merged: CatalogProductItem = { ...item };
      if (customPrices[item.id]) {
        merged.priceRange = customPrices[item.id];
      }
      if (customProductDetails[item.id]) {
        const cd = customProductDetails[item.id];
        merged = {
          ...merged,
          ...cd,
          priceRange: customPrices[item.id] || cd.priceRange || merged.priceRange,
        };
      }
      return merged;
    });
  }, [customPrices, customProductDetails]);

  // C. Sublime (20 Produk Resmi Master Data)
  const unifiedSublimeList: CatalogProductItem[] = useMemo(() => {
    return OFFICIAL_SUBLIME_CATALOG.map((item) => {
      let merged: CatalogProductItem = { ...item };
      if (customPrices[item.id]) {
        merged.priceRange = customPrices[item.id];
      }
      if (customProductDetails[item.id]) {
        const cd = customProductDetails[item.id];
        merged = {
          ...merged,
          ...cd,
          priceRange: customPrices[item.id] || cd.priceRange || merged.priceRange,
        };
      }
      return merged;
    });
  }, [customPrices, customProductDetails]);

  // Handler Buka Modal Tambah Produk (Khusus Owner)
  const handleOpenAddProduct = () => {
    if (!isOwner) {
      setAuthError('Hanya akun dengan role Owner yang memiliki wewenang untuk menambah produk baru.');
      setIsAuthModalOpen(true);
      return;
    }
    setProductFormData({
      name: '',
      category: 'kaos',
      tagline: 'Koleksi Busana Custom AL HIJAZ Terbaru',
      desc: '',
      recommendedFabrics: 'Cotton Combed 24s, Cotton Combed 30s',
      minOrder: 12,
      estDays: '5 - 8 Hari',
      priceRange: 'Rp 50.000 - Rp 85.000',
    });
    setIsAddProductModalOpen(true);
  };

  // Handler Buka Modal Edit Produk (Khusus Owner)
  const handleOpenEditProduct = (item: ApparelItem) => {
    if (!isOwner) {
      setAuthError('Hanya akun dengan role Owner yang memiliki wewenang untuk mengedit spesifikasi produk.');
      setIsAuthModalOpen(true);
      return;
    }
    setEditingProductItem(item);
    setProductFormData({
      name: item.name,
      category: item.category,
      tagline: item.tagline || '',
      desc: item.desc || '',
      recommendedFabrics: Array.isArray(item.recommendedFabrics) ? item.recommendedFabrics.join(', ') : '',
      minOrder: item.minOrder || 12,
      estDays: item.estDays || '5 - 8 Hari',
      priceRange: customPrices[item.id] || item.priceRange,
    });
  };

  // Handler Simpan Produk Baru (Owner)
  const handleSaveNewProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    const name = productFormData.name.trim();
    if (!name) {
      alert('Nama produk tidak boleh kosong!');
      return;
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
    const id = `custom-prod-${slug}`;

    const recFabrics = productFormData.recommendedFabrics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const categoryLabels: Record<string, string> = {
      kaos: 'T-Shirt & Kasual',
      kemeja: 'Seragam & Kemeja',
      jaket: 'Outer & Jaket',
      olahraga: 'Sport & Jersey',
      seragam: 'Seragam & Jas',
    };

    const details = {
      name,
      category: productFormData.category,
      categoryLabel: categoryLabels[productFormData.category] || 'Produk Custom',
      tagline: productFormData.tagline.trim() || 'Busana Custom Standar Konveksi Pabrik',
      desc: productFormData.desc.trim() || `Model busana ${name} diproduksi dengan presisi jahit dan bahan berkualitas AL HIJAZ.`,
      recommendedFabrics: recFabrics.length > 0 ? recFabrics : ['Cotton Combed 24s', 'American Drill'],
      minOrder: Number(productFormData.minOrder) || 12,
      estDays: productFormData.estDays.trim() || '5 - 8 Hari',
      priceRange: productFormData.priceRange.trim() || 'Rp 50.000 - Rp 85.000',
    };

    // 1. Simpan ke daftar tipe produk jika belum ada
    if (!syncedProductTypes.includes(name)) {
      const updatedTypes = [...syncedProductTypes, name];
      setSyncedProductTypes(updatedTypes);
      saveStoredProductTypes(updatedTypes);
    }

    // 2. Simpan details & price
    const updatedDetails = { ...customProductDetails, [id]: details };
    setCustomProductDetails(updatedDetails);
    saveStoredCatalogDetails(updatedDetails);

    const updatedPrices = { ...customPrices, [id]: details.priceRange };
    setCustomPrices(updatedPrices);
    saveStoredCatalogPrices(updatedPrices);

    setIsAddProductModalOpen(false);
    alert(`Produk baru "${name}" berhasil ditambahkan ke katalog & formulir pemesanan!`);
  };

  // Handler Simpan Edit Produk (Owner)
  const handleSaveEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !editingProductItem) return;
    const name = productFormData.name.trim();
    if (!name) {
      alert('Nama produk tidak boleh kosong!');
      return;
    }

    const recFabrics = productFormData.recommendedFabrics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const categoryLabels: Record<string, string> = {
      kaos: 'T-Shirt & Kasual',
      kemeja: 'Seragam & Kemeja',
      jaket: 'Outer & Jaket',
      olahraga: 'Sport & Jersey',
      seragam: 'Seragam & Jas',
    };

    const updatedDetail = {
      name,
      category: productFormData.category,
      categoryLabel: categoryLabels[productFormData.category] || 'Produk Custom',
      tagline: productFormData.tagline.trim(),
      desc: productFormData.desc.trim(),
      recommendedFabrics: recFabrics.length > 0 ? recFabrics : editingProductItem.recommendedFabrics,
      minOrder: Number(productFormData.minOrder) || 12,
      estDays: productFormData.estDays.trim() || '5 - 8 Hari',
      priceRange: productFormData.priceRange.trim(),
    };

    const updatedDetails = { ...customProductDetails, [editingProductItem.id]: updatedDetail };
    setCustomProductDetails(updatedDetails);
    saveStoredCatalogDetails(updatedDetails);

    const updatedPrices = { ...customPrices, [editingProductItem.id]: updatedDetail.priceRange };
    setCustomPrices(updatedPrices);
    saveStoredCatalogPrices(updatedPrices);

    // Jika nama berubah dan ada di syncedProductTypes, update juga
    if (name !== editingProductItem.name) {
      const updatedTypes = syncedProductTypes.map((t) => (t === editingProductItem.name ? name : t));
      if (!updatedTypes.includes(name)) updatedTypes.push(name);
      setSyncedProductTypes(updatedTypes);
      saveStoredProductTypes(updatedTypes);
    }

    setEditingProductItem(null);
    alert(`Perubahan spesifikasi produk "${name}" berhasil disimpan!`);
  };

  // Handler Buka Modal Edit Harga Khusus Owner
  const handleOpenEditPrice = (item: ApparelItem) => {
    if (!isOwner) {
      setAuthError('Hanya akun dengan role Owner yang memiliki wewenang untuk mengubah harga.');
      setIsAuthModalOpen(true);
      return;
    }
    setEditingPriceItem(item);
    setNewPriceRangeInput(customPrices[item.id] || item.priceRange);
  };

  // Handler Simpan Estimasi Harga
  const handleSavePrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPriceItem || !newPriceRangeInput.trim()) return;
    const updated = { ...customPrices, [editingPriceItem.id]: newPriceRangeInput.trim() };
    setCustomPrices(updated);
    saveStoredCatalogPrices(updated);
    alert(`Estimasi harga "${editingPriceItem.name}" berhasil diubah menjadi: ${newPriceRangeInput.trim()}`);
    setEditingPriceItem(null);
  };

  // Filter Pakaian Konveksi
  const filteredApparel = useMemo(() => {
    return unifiedApparelList.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.recommendedFabrics.some((f) => f.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [unifiedApparelList, searchQuery, selectedCategory]);

  // Filter Percetakan
  const filteredPercetakan = useMemo(() => {
    return unifiedPercetakanList.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.recommendedFabrics.some((f) => f.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [unifiedPercetakanList, searchQuery, selectedCategory]);

  // Filter Sublime
  const filteredSublime = useMemo(() => {
    return unifiedSublimeList.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.recommendedFabrics.some((f) => f.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [unifiedSublimeList, searchQuery, selectedCategory]);

  // Filter Kain
  const filteredFabrics = useMemo(() => {
    return FABRIC_CATALOG.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.pabrik.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.recommendedFor.some((r) => r.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [searchQuery, selectedCategory]);

  // Helper Kompresi Gambar Otomatis di Browser (<200KB) Sebelum Diunggah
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
      reader.onerror = () => resolve({ dataUrl: '', blob: file });
      reader.readAsDataURL(file);
    });
  };

  // Handler Upload Foto Baru (File Input dari Galeri/Kamera)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (JPG, PNG, atau WEBP)');
      return;
    }

    try {
      setSelectedImageFile(file);
      // Kompres otomatis gambar agar tidak membebani memori dan upload cepat
      const { dataUrl } = await compressImage(file);
      setNewImageBase64(dataUrl);
      setNewImageInputUrl('');
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImageBase64(reader.result as string);
        setNewImageInputUrl('');
      };
      reader.readAsDataURL(file);
    }
  };

  // Handler Simpan Gambar Baru (Khusus Tim Desain)
  const handleSaveCustomImage = async () => {
    if (!editingImageItem) return;
    const finalImage = newImageBase64 || newImageInputUrl.trim();
    if (!finalImage) {
      alert('Pilih file gambar atau masukkan URL gambar terlebih dahulu.');
      return;
    }

    setIsSavingImage(true);
    setSaveSuccessMsg('');

    try {
      let targetImageUrl = finalImage;

      // 1. Jika pengguna memilih file gambar baru, unggah ke storage fisik server (/api/upload)
      if (newImageBase64 && (selectedImageFile || newImageBase64.startsWith('data:'))) {
        try {
          const formData = new FormData();
          if (selectedImageFile) {
            const compressed = await compressImage(selectedImageFile);
            const compFile = new File([compressed.blob], selectedImageFile.name || 'catalog_item.jpg', { type: 'image/jpeg' });
            formData.append('file', compFile);
          } else {
            const resBlob = await fetch(newImageBase64);
            const blob = await resBlob.blob();
            formData.append('file', blob, `catalog_${editingImageItem.id}.jpg`);
          }
          formData.append('folder', 'catalog');

          const uploadRes = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
          });

          if (uploadRes.ok) {
            const uploadData = await uploadRes.json();
            if (uploadData.success && uploadData.url) {
              targetImageUrl = uploadData.url;
            }
          }
        } catch (uploadErr) {
          console.warn('[Katalog] Upload file storage gagal, menggunakan payload langsung:', uploadErr);
        }
      }

      // 2. Simpan tautan URL gambar ke database katalog (/api/catalog/images)
      const res = await fetch('/api/catalog/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: editingImageItem.id,
          imageData: targetImageUrl,
          role: currentRole,
        }),
      });

      const resText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(resText);
      } catch {
        throw new Error(`Server tidak mengembalikan format JSON valid (${res.status} ${res.statusText})`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan ke server');
      }

      // 3. Update state lokal & cache aman
      const updated = { ...customImages, [editingImageItem.id]: targetImageUrl };
      setCustomImages(updated);
      safeSaveCatalogImagesToStorage(updated);

      setSaveSuccessMsg('Foto berhasil disimpan & langsung aktif di katalog!');
      setTimeout(() => {
        setEditingImageItem(null);
        setNewImageBase64(null);
        setSelectedImageFile(null);
        setNewImageInputUrl('');
        setSaveSuccessMsg('');
      }, 1000);
    } catch (err: any) {
      alert(`Gagal menyimpan gambar: ${err.message}`);
    } finally {
      setIsSavingImage(false);
    }
  };

  // Handler Reset Gambar ke Default
  const handleResetToDefault = async () => {
    if (!editingImageItem) return;
    if (!confirm(`Kembalikan foto "${editingImageItem.name}" ke visual bawaan?`)) return;

    setIsSavingImage(true);
    try {
      const res = await fetch('/api/catalog/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: editingImageItem.id,
          role: currentRole,
          action: 'reset',
        }),
      });

      const updated = { ...customImages };
      delete updated[editingImageItem.id];
      setCustomImages(updated);
      safeSaveCatalogImagesToStorage(updated);

      setEditingImageItem(null);
      setNewImageBase64(null);
      setNewImageInputUrl('');
    } catch (err: any) {
      alert(`Gagal reset gambar: ${err.message}`);
    } finally {
      setIsSavingImage(false);
    }
  };

  // Handler Login Akses Khusus (Tim Desain / Owner) - Verifikasi Aman Server
  const handleVerifyDesigner = async (e: React.FormEvent) => {
    e.preventDefault();
    const pin = authPin.trim();
    if (!pin) {
      setAuthError('Silakan masukkan PIN otorisasi');
      return;
    }

    setIsVerifyingAuth(true);
    setAuthError('');

    try {
      const res = await fetch('/api/auth/catalog-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.message || 'PIN otorisasi tidak valid.');
        return;
      }

      const role = data.role as string;
      setCurrentRole(role);
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_active_role', role);
      }
      setIsAuthModalOpen(false);
      setAuthPin('');
      setAuthError('');
      alert(data.message || `Akses ${role} berhasil diaktifkan!`);
    } catch (err: any) {
      setAuthError('Gagal memverifikasi ke server. Periksa koneksi internet Anda.');
    } finally {
      setIsVerifyingAuth(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* HEADER UTAMA DENGAN ANIMASI TEKS GRADIENT AL HIJAZ GARMENT */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3.5 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Brand & Tombol Kembali */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-xs"
              title="Kembali ke Dashboard ERP"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Dashboard ERP</span>
            </Link>

            <div className="h-5 w-px bg-slate-800 hidden sm:block" />

            <div className="flex items-center gap-2">
              <span className="brand-gradient-text text-lg sm:text-xl font-black tracking-tight drop-shadow-xs select-none">
                AL HIJAZ GARMENT
              </span>
              <span className="hidden md:inline-flex rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                Katalog Resmi
              </span>
            </div>
          </div>

          {/* Quick Action & Status Hak Akses */}
          <div className="flex items-center gap-2">
            {isOwner ? (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-black shadow-xs">
                <Unlock className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Mode Owner Aktif (Edit Harga & Foto)</span>
                <span className="sm:hidden">Owner</span>
              </div>
            ) : isDesigner ? (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-black shadow-xs">
                <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Mode Tim Desain Aktif (Ganti Foto)</span>
                <span className="sm:hidden">Desain</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                title="Masuk sebagai Owner / Tim Desain"
              >
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Akses Khusus</span>
              </button>
            )}

            <Link
              href="/track"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-xs"
              title="Lacak Progres Pesanan & Resi Pengiriman"
            >
              <Search className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Lacak Pesanan</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsQuickEstimatorOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 hover:opacity-95 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer active:scale-95"
              title="Kalkulator Hitung Estimasi Harga Cepat"
            >
              <Calculator className="h-3.5 w-3.5 text-slate-950" />
              <span className="hidden sm:inline">Quick Estimator</span>
              <span className="sm:hidden">Estimasi</span>
            </button>

            <Link
              href="/pesan"
              target="_blank"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-black shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <Package className="h-3.5 w-3.5" />
              <span>Form Order</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO BANNER & TAB TOGGLE */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-900/50 pt-8 pb-6 px-4 sm:px-6 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-spin" />
            <span>Katalog Resmi Pabrik Garment & Percetakan Digital AL HIJAZ</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white max-w-3xl mx-auto">
            {activeTab === 'pakaian' ? (
              <>Katalog <span className="brand-gradient-text">{unifiedApparelList.length} Model Konveksi</span> AL HIJAZ</>
            ) : activeTab === 'percetakan' ? (
              <>Katalog <span className="brand-gradient-text">{unifiedPercetakanList.length} Produk Percetakan</span> AL HIJAZ</>
            ) : activeTab === 'sublime' ? (
              <>Katalog <span className="brand-gradient-text">{unifiedSublimeList.length} Produk Sublimasi</span> AL HIJAZ</>
            ) : (
              <>Katalog <span className="brand-gradient-text">{FABRIC_CATALOG.length} Jenis Bahan Kain</span> AL HIJAZ</>
            )}
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
            {activeTab === 'pakaian'
              ? `Daftar resmi ${unifiedApparelList.length} pola busana custom konveksi dari Kaos Distro, Kemeja PDH/PDL, Jas Almamater, Hoodie, hingga Rompi Lapangan.`
              : activeTab === 'percetakan'
              ? `Daftar resmi ${unifiedPercetakanList.length} produk percetakan & merchandise promosi dari ID Card, Tali Lanyard, Stiker, Kemasan Box, Banner, hingga Tumbler Grafir.`
              : activeTab === 'sublime'
              ? `Daftar resmi ${unifiedSublimeList.length} produk jersey full printing sublimasi dari Sepak Bola, Badminton, Basket, Voli, Motor Cross, hingga Hijab Printing.`
              : `Katalog spesifikasi detail ${FABRIC_CATALOG.length} jenis bahan kain tekstil katun combed, drill, fleece, hingga dry-fit olahraga bersertifikat.`}
          </p>

          {/* Tombol Akselerasi Quick Estimator */}
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => setIsQuickEstimatorOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:scale-105 text-slate-950 text-xs font-black shadow-xl shadow-amber-500/20 border border-amber-300 transition-all cursor-pointer active:scale-95"
            >
              <Calculator className="h-4 w-4 text-slate-950" />
              <span>Hitung Estimasi Harga Cepat (Quick Estimator)</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-950" />
            </button>
          </div>

          {/* Notifikasi Status Tim Desain */}
          {isDesigner && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-bold">
              <Camera className="h-3.5 w-3.5 text-amber-400" />
              <span>Sebagai <b>Tim Desain</b>, Anda dapat mengubah foto katalog pakaian, percetakan, sublim & bahan secara instan.</span>
            </div>
          )}

          {/* TAB SWITCHER DENGAN 4 KATEGORI UTAMA */}
          <div className="pt-2 flex justify-center">
            <div className="inline-flex flex-wrap justify-center p-1.5 rounded-2xl bg-slate-950/80 border border-slate-800 shadow-2xl backdrop-blur-md gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pakaian');
                  setSelectedCategory('all');
                }}
                className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeTab === 'pakaian'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Shirt className="h-4 w-4" />
                <span>Konveksi ({unifiedApparelList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('percetakan');
                  setSelectedCategory('all');
                }}
                className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeTab === 'percetakan'
                    ? 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-lg shadow-sky-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Printer className="h-4 w-4" />
                <span>Percetakan ({unifiedPercetakanList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('sublime');
                  setSelectedCategory('all');
                }}
                className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeTab === 'sublime'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Palette className="h-4 w-4" />
                <span>Sublim ({unifiedSublimeList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('kain');
                  setSelectedCategory('all');
                }}
                className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  activeTab === 'kain'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Layers className="h-4 w-4" />
                <span>Bahan Kain ({FABRIC_CATALOG.length})</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FILTER & PENCARIAN BAR */}
      <section className="sticky top-[57px] z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 py-3 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Input Search */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'pakaian'
                  ? 'Cari model kaos, kemeja, hoodie, rompi...'
                  : activeTab === 'percetakan'
                  ? 'Cari ID card, lanyard, stiker, banner, mug...'
                  : activeTab === 'sublime'
                  ? 'Cari jersey bola, badminton, motor cross, hijab...'
                  : 'Cari bahan combed, drill, ripstop, fleece...'
              }
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs font-medium text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Kategori Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto scrollbar-none py-1">
            {activeTab === 'pakaian' ? (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Semua ({unifiedApparelList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('kaos')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'kaos'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Kaos, Kasual & Topi
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('kemeja')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'kemeja'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Kemeja PDH/PDL
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('jaket')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'jaket'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Jaket & Hoodie
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('olahraga')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'olahraga'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Olahraga & Training
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('seragam')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'seragam'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Jas, Rompi & Seragam
                </button>
              </>
            ) : activeTab === 'percetakan' ? (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Semua ({unifiedPercetakanList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('kartu_id')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'kartu_id'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  🪪 ID Card & Lanyard
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('kemasan_stiker')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'kemasan_stiker'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Stiker & Kemasan
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('display_banner')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'display_banner'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Banner & Display
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('merchandise')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'merchandise'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Merchandise & Souvenir
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('buku_dokumen')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'buku_dokumen'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Buku & Dokumen
                </button>
              </>
            ) : activeTab === 'sublime' ? (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Semua ({unifiedSublimeList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('sepakbola')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'sepakbola'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Sepak Bola & Futsal
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('badminton')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'badminton'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Badminton
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('basket')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'basket'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Basket & Voli
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('outdoor')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'outdoor'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Outdoor, Mancing & Cross
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('fashion')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'fashion'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Hijab & Fashion Printing
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Semua ({FABRIC_CATALOG.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('katun')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'katun'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Katun Combed
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('drill')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'drill'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Drill & Ripstop
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('fleece')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'fleece'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Fleece & Jaket
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('dryfit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'dryfit'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Sport & Olahraga
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('canvas')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'canvas'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Kanvas, Parasut & Puring
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* KONTEN UTAMA */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* ================================================================= */}
        {/* 1. TAB KATALOG PAKAIAN (18 MODEL) */}
        {/* ================================================================= */}
        {activeTab === 'pakaian' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Shirt className="h-5 w-5 text-indigo-400" />
                  <span>Koleksi {unifiedApparelList.length} Model Pakaian AL HIJAZ GARMENT</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Menampilkan {filteredApparel.length} model busana custom berkualitas konveksi pabrik
                </p>
              </div>

              {/* TOMBOL TAMBAH PRODUK (OWNER ACCESS) */}
              <button
                type="button"
                onClick={handleOpenAddProduct}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black shadow-lg transition-all cursor-pointer shrink-0 ${
                  isOwner
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
                title={isOwner ? 'Tambah model pakaian baru ke katalog AL HIJAZ' : 'Akses khusus Owner (Klik untuk PIN)'}
              >
                <Plus className="h-4 w-4" />
                <span>+ Tambah Produk</span>
                {!isOwner && <Lock className="h-3 w-3 text-amber-400" />}
              </button>
            </div>

            {filteredApparel.length === 0 ? (
              <div className="text-center py-16 bg-slate-950/40 rounded-3xl border border-slate-800 p-8">
                <Shirt className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-300">Model pakaian tidak ditemukan</p>
                <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian atau kategori lain</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredApparel.map((item, idx) => {
                  const customImg = customImages[item.id];

                  return (
                    <div
                      key={item.id}
                      className="group relative rounded-3xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 hover:border-indigo-500/50 p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between"
                    >
                      <div>
                        {/* FOTO / GAMBAR MODEL PAKAIAN */}
                        <div className="relative mb-4 rounded-2xl overflow-hidden group/img">
                          {customImg ? (
                            <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
                              <img
                                src={customImg}
                                alt={item.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[9px] font-bold text-indigo-300 border border-indigo-500/30">
                                Foto Resmi
                              </span>
                            </div>
                          ) : (
                            <DefaultApparelVisual item={item} />
                          )}

                          {/* TOMBOL GANTI FOTO - KHUSUS TIM DESAIN */}
                          {isDesigner && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingImageItem({ id: item.id, name: item.name, type: 'pakaian' });
                                setNewImageInputUrl(customImg || '');
                                setNewImageBase64(null);
                                setSaveSuccessMsg('');
                              }}
                              className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 hover:bg-indigo-600 text-white text-[10px] font-black border border-indigo-500/40 shadow-lg backdrop-blur-md transition-all cursor-pointer opacity-90 hover:opacity-100 hover:scale-105"
                              title="Edit/Ganti Foto (Khusus Tim Desain)"
                            >
                              <Camera className="h-3 w-3 text-amber-400" />
                              <span>Ganti Foto</span>
                            </button>
                          )}
                        </div>

                        {/* Top Header Card */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                              {item.categoryLabel}
                            </span>
                          </div>

                          {item.badge && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-xs flex items-center gap-1">
                              <Flame className="h-3 w-3 fill-slate-950" />
                              {item.badge}
                            </span>
                          )}
                        </div>

                        {/* Judul & Tagline */}
                        <h3 className="text-lg font-black text-white group-hover:text-indigo-300 transition-colors">
                          {item.name}
                        </h3>
                        <p className="text-xs font-semibold text-indigo-400/90 mt-0.5 mb-2">
                          {item.tagline}
                        </p>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 mb-4">
                          {item.desc}
                        </p>

                        {/* Rekomendasi Bahan Kain */}
                        <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-1.5 mb-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                            <Layers className="h-3 w-3 text-emerald-400" />
                            Rekomendasi Bahan Kain:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {item.recommendedFabrics.map((fab, fIdx) => (
                              <span
                                key={fIdx}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                              >
                                {fab}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Fitur & Spesifikasi */}
                        <div className="space-y-1 mb-4">
                          {item.specs.slice(0, 3).map((sp, sIdx) => (
                            <div key={sIdx} className="flex items-center gap-2 text-[11px] text-slate-300">
                              <CheckCircle2 className="h-3 w-3 text-indigo-400 shrink-0" />
                              <span className="truncate">{sp}</span>
                            </div>
                          ))}
                        </div>

                        {/* Color swatch preview */}
                        <div className="flex items-center gap-1.5 mb-4">
                          <span className="text-[10px] text-slate-500 font-medium">Warna Populer:</span>
                          <div className="flex items-center gap-1">
                            {item.colorOptions.map((c, cIdx) => (
                              <span
                                key={cIdx}
                                className="h-3.5 w-3.5 rounded-full border border-slate-700 shadow-2xs"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Estimasi Biaya:</span>
                            <span className="text-xs font-black text-amber-400">{item.priceRange}</span>
                          </div>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditPrice(item)}
                              className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-all cursor-pointer"
                              title="Edit Estimasi Harga (Khusus Owner)"
                            >
                              <Tag className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* TOMBOL EDIT PRODUK KHUSUS OWNER */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditProduct(item)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isOwner
                                ? 'bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30'
                                : 'bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-slate-200'
                            }`}
                            title={isOwner ? "Edit Spesifikasi & Detail Produk (Khusus Owner)" : "Edit Produk (Akses Owner)"}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                            {!isOwner && <Lock className="h-2.5 w-2.5 text-amber-400/80 ml-0.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedApparelModal(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Lihat Spesifikasi & Detail Lengkap"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <Link
                            href={`/pesan?product=${encodeURIComponent(item.name)}`}
                            target="_blank"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                          >
                            <span>Pesan</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. TAB KATALOG PERCETAKAN (45 PRODUK RESMI) */}
        {/* ================================================================= */}
        {activeTab === 'percetakan' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Printer className="h-5 w-5 text-sky-400" />
                  <span>Koleksi {unifiedPercetakanList.length} Produk Percetakan & Merchandise AL HIJAZ</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Menampilkan {filteredPercetakan.length} produk percetakan beresolusi tinggi, stiker, kemasan, display & merchandise
                </p>
              </div>

              {/* TOMBOL TAMBAH PRODUK (OWNER ACCESS) */}
              <button
                type="button"
                onClick={handleOpenAddProduct}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black shadow-lg transition-all cursor-pointer shrink-0 ${
                  isOwner
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
                title={isOwner ? 'Tambah produk baru ke katalog AL HIJAZ' : 'Akses khusus Owner (Klik untuk PIN)'}
              >
                <Plus className="h-4 w-4" />
                <span>+ Tambah Produk</span>
                {!isOwner && <Lock className="h-3 w-3 text-amber-400" />}
              </button>
            </div>

            {filteredPercetakan.length === 0 ? (
              <div className="text-center py-16 bg-slate-950/40 rounded-3xl border border-slate-800 p-8">
                <Printer className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-300">Produk percetakan tidak ditemukan</p>
                <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian atau kategori lain</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPercetakan.map((item, idx) => {
                  const customImg = customImages[item.id];

                  return (
                    <div
                      key={item.id}
                      className="group relative rounded-3xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 hover:border-sky-500/50 p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-sky-500/10 flex flex-col justify-between"
                    >
                      <div>
                        {/* FOTO / GAMBAR PRODUK PERCETAKAN */}
                        <div className="relative mb-4 rounded-2xl overflow-hidden group/img">
                          {customImg ? (
                            <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
                              <img
                                src={customImg}
                                alt={item.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[9px] font-bold text-sky-300 border border-sky-500/30">
                                Foto Resmi
                              </span>
                            </div>
                          ) : (
                            <DefaultApparelVisual item={item} />
                          )}

                          {/* TOMBOL GANTI FOTO - KHUSUS TIM DESAIN */}
                          {isDesigner && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingImageItem({ id: item.id, name: item.name, type: 'pakaian' });
                                setNewImageInputUrl(customImg || '');
                                setNewImageBase64(null);
                                setSaveSuccessMsg('');
                              }}
                              className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 hover:bg-sky-600 text-white text-[10px] font-black border border-sky-500/40 shadow-lg backdrop-blur-md transition-all cursor-pointer opacity-90 hover:opacity-100 hover:scale-105"
                              title="Edit/Ganti Foto (Khusus Tim Desain)"
                            >
                              <Camera className="h-3 w-3 text-amber-400" />
                              <span>Ganti Foto</span>
                            </button>
                          )}
                        </div>

                        {/* Top Header Card */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20">
                              {item.categoryLabel}
                            </span>
                          </div>

                          {item.badge && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-cyan-600 text-slate-950 shadow-xs flex items-center gap-1">
                              <Star className="h-3 w-3 fill-slate-950" />
                              {item.badge}
                            </span>
                          )}
                        </div>

                        {/* Judul & Tagline */}
                        <h3 className="text-lg font-black text-white group-hover:text-sky-300 transition-colors">
                          {item.name}
                        </h3>
                        <p className="text-xs font-semibold text-sky-400/90 mt-0.5 mb-2">
                          {item.tagline}
                        </p>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 mb-4">
                          {item.desc}
                        </p>

                        {/* Rekomendasi Media / Kertas */}
                        <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-1.5 mb-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                            <Printer className="h-3 w-3 text-sky-400" />
                            Media / Bahan Cetak:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {item.recommendedFabrics.map((fab, fIdx) => (
                              <span
                                key={fIdx}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-300 border border-sky-500/20"
                              >
                                {fab}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Fitur & Spesifikasi */}
                        <div className="space-y-1 mb-4">
                          {item.specs.slice(0, 3).map((sp, sIdx) => (
                            <div key={sIdx} className="flex items-center gap-2 text-[11px] text-slate-300">
                              <CheckCircle2 className="h-3 w-3 text-sky-400 shrink-0" />
                              <span className="truncate">{sp}</span>
                            </div>
                          ))}
                        </div>

                        {/* Varian / Warna */}
                        <div className="flex items-center gap-1.5 mb-4">
                          <span className="text-[10px] text-slate-500 font-medium">Varian Pilihan:</span>
                          <div className="flex items-center gap-1">
                            {item.colorOptions.map((c, cIdx) => (
                              <span
                                key={cIdx}
                                className="h-3.5 w-3.5 rounded-full border border-slate-700 shadow-2xs"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Estimasi Biaya:</span>
                            <span className="text-xs font-black text-amber-400">{item.priceRange}</span>
                          </div>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditPrice(item)}
                              className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-all cursor-pointer"
                              title="Edit Estimasi Harga (Khusus Owner)"
                            >
                              <Tag className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* TOMBOL EDIT PRODUK KHUSUS OWNER */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditProduct(item)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isOwner
                                ? 'bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30'
                                : 'bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-slate-200'
                            }`}
                            title={isOwner ? "Edit Spesifikasi & Detail Produk (Khusus Owner)" : "Edit Produk (Akses Owner)"}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                            {!isOwner && <Lock className="h-2.5 w-2.5 text-amber-400/80 ml-0.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedApparelModal(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Lihat Spesifikasi & Detail Lengkap"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <Link
                            href={`/pesan?product=${encodeURIComponent(item.name)}`}
                            target="_blank"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black transition-all shadow-md shadow-sky-600/20 cursor-pointer"
                          >
                            <span>Pesan</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 3. TAB KATALOG SUBLIME (20 PRODUK RESMI) */}
        {/* ================================================================= */}
        {activeTab === 'sublime' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Palette className="h-5 w-5 text-purple-400" />
                  <span>Koleksi {unifiedSublimeList.length} Produk Sublimasi Full Printing AL HIJAZ</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Menampilkan {filteredSublime.length} produk jersey full print, pakaian olahraga sublim & hijab printing bebas desain
                </p>
              </div>

              {/* TOMBOL TAMBAH PRODUK (OWNER ACCESS) */}
              <button
                type="button"
                onClick={handleOpenAddProduct}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black shadow-lg transition-all cursor-pointer shrink-0 ${
                  isOwner
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
                title={isOwner ? 'Tambah produk baru ke katalog AL HIJAZ' : 'Akses khusus Owner (Klik untuk PIN)'}
              >
                <Plus className="h-4 w-4" />
                <span>+ Tambah Produk</span>
                {!isOwner && <Lock className="h-3 w-3 text-amber-400" />}
              </button>
            </div>

            {filteredSublime.length === 0 ? (
              <div className="text-center py-16 bg-slate-950/40 rounded-3xl border border-slate-800 p-8">
                <Palette className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-300">Produk sublimasi tidak ditemukan</p>
                <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian atau kategori lain</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSublime.map((item, idx) => {
                  const customImg = customImages[item.id];

                  return (
                    <div
                      key={item.id}
                      className="group relative rounded-3xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 hover:border-purple-500/50 p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/10 flex flex-col justify-between"
                    >
                      <div>
                        {/* FOTO / GAMBAR PRODUK SUBLIM */}
                        <div className="relative mb-4 rounded-2xl overflow-hidden group/img">
                          {customImg ? (
                            <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
                              <img
                                src={customImg}
                                alt={item.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[9px] font-bold text-purple-300 border border-purple-500/30">
                                Foto Resmi
                              </span>
                            </div>
                          ) : (
                            <DefaultApparelVisual item={item} />
                          )}

                          {/* TOMBOL GANTI FOTO - KHUSUS TIM DESAIN */}
                          {isDesigner && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingImageItem({ id: item.id, name: item.name, type: 'pakaian' });
                                setNewImageInputUrl(customImg || '');
                                setNewImageBase64(null);
                                setSaveSuccessMsg('');
                              }}
                              className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 hover:bg-purple-600 text-white text-[10px] font-black border border-purple-500/40 shadow-lg backdrop-blur-md transition-all cursor-pointer opacity-90 hover:opacity-100 hover:scale-105"
                              title="Edit/Ganti Foto (Khusus Tim Desain)"
                            >
                              <Camera className="h-3 w-3 text-amber-400" />
                              <span>Ganti Foto</span>
                            </button>
                          )}
                        </div>

                        {/* Top Header Card */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                              {item.categoryLabel}
                            </span>
                          </div>

                          {item.badge && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-600 text-slate-950 shadow-xs flex items-center gap-1">
                              <Flame className="h-3 w-3 fill-slate-950" />
                              {item.badge}
                            </span>
                          )}
                        </div>

                        {/* Judul & Tagline */}
                        <h3 className="text-lg font-black text-white group-hover:text-purple-300 transition-colors">
                          {item.name}
                        </h3>
                        <p className="text-xs font-semibold text-purple-400/90 mt-0.5 mb-2">
                          {item.tagline}
                        </p>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 mb-4">
                          {item.desc}
                        </p>

                        {/* Rekomendasi Kain Dryfit / Printing */}
                        <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-1.5 mb-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                            <Layers className="h-3 w-3 text-purple-400" />
                            Bahan Sublimasi Direkomendasikan:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {item.recommendedFabrics.map((fab, fIdx) => (
                              <span
                                key={fIdx}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/20"
                              >
                                {fab}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Fitur & Spesifikasi */}
                        <div className="space-y-1 mb-4">
                          {item.specs.slice(0, 3).map((sp, sIdx) => (
                            <div key={sIdx} className="flex items-center gap-2 text-[11px] text-slate-300">
                              <CheckCircle2 className="h-3 w-3 text-purple-400 shrink-0" />
                              <span className="truncate">{sp}</span>
                            </div>
                          ))}
                        </div>

                        {/* Warna & Corak */}
                        <div className="flex items-center gap-1.5 mb-4">
                          <span className="text-[10px] text-slate-500 font-medium">Bebas Desain:</span>
                          <div className="flex items-center gap-1">
                            {item.colorOptions.map((c, cIdx) => (
                              <span
                                key={cIdx}
                                className="h-3.5 w-3.5 rounded-full border border-slate-700 shadow-2xs"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Estimasi Biaya:</span>
                            <span className="text-xs font-black text-amber-400">{item.priceRange}</span>
                          </div>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditPrice(item)}
                              className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-all cursor-pointer"
                              title="Edit Estimasi Harga (Khusus Owner)"
                            >
                              <Tag className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* TOMBOL EDIT PRODUK KHUSUS OWNER */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditProduct(item)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isOwner
                                ? 'bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30'
                                : 'bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-slate-200'
                            }`}
                            title={isOwner ? "Edit Spesifikasi & Detail Produk (Khusus Owner)" : "Edit Produk (Akses Owner)"}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                            {!isOwner && <Lock className="h-2.5 w-2.5 text-amber-400/80 ml-0.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedApparelModal(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Lihat Spesifikasi & Detail Lengkap"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <Link
                            href={`/pesan?product=${encodeURIComponent(item.name)}`}
                            target="_blank"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black transition-all shadow-md shadow-purple-600/20 cursor-pointer"
                          >
                            <span>Pesan</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 4. TAB KATALOG BAHAN KAIN (50 BAHAN RESMI) */}
        {/* ================================================================= */}
        {activeTab === 'kain' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Layers className="h-5 w-5 text-emerald-400" />
                  <span>Koleksi Lengkap Bahan Kain AL HIJAZ GARMENT</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Menampilkan {filteredFabrics.length} bahan tekstil bersertifikat dan standar garment berkualitas
                </p>
              </div>
            </div>

            {filteredFabrics.length === 0 ? (
              <div className="text-center py-16 bg-slate-950/40 rounded-3xl border border-slate-800 p-8">
                <Layers className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-300">Bahan kain tidak ditemukan</p>
                <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian atau kategori lain</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredFabrics.map((fab, idx) => {
                  const customImg = customImages[fab.id];

                  return (
                    <div
                      key={fab.id}
                      className="group relative rounded-3xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 hover:border-emerald-500/50 p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-500/10 flex flex-col justify-between"
                    >
                      <div>
                        {/* FOTO / GAMBAR TEKSTUR BAHAN KAIN */}
                        <div className="relative mb-4 rounded-2xl overflow-hidden group/img">
                          {customImg ? (
                            <div className="relative w-full h-40 sm:h-44 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
                              <img
                                src={customImg}
                                alt={fab.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[9px] font-bold text-emerald-300 border border-emerald-500/30">
                                Serat Asli
                              </span>
                            </div>
                          ) : (
                            <DefaultFabricVisual item={fab} />
                          )}

                          {/* TOMBOL GANTI FOTO - KHUSUS TIM DESAIN */}
                          {isDesigner && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingImageItem({ id: fab.id, name: fab.name, type: 'kain' });
                                setNewImageInputUrl(customImg || '');
                                setNewImageBase64(null);
                                setSaveSuccessMsg('');
                              }}
                              className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 hover:bg-emerald-600 text-white text-[10px] font-black border border-emerald-500/40 shadow-lg backdrop-blur-md transition-all cursor-pointer opacity-90 hover:opacity-100 hover:scale-105"
                              title="Edit/Ganti Foto Bahan Kain (Khusus Tim Desain)"
                            >
                              <Camera className="h-3 w-3 text-amber-400" />
                              <span>Ganti Foto</span>
                            </button>
                          )}
                        </div>

                        {/* Top Header Card */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              {fab.categoryLabel}
                            </span>
                          </div>

                          {fab.badge && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 shadow-xs flex items-center gap-1">
                              <Star className="h-3 w-3 fill-slate-950" />
                              {fab.badge}
                            </span>
                          )}
                        </div>

                        {/* Nama & Pabrik */}
                        <h3 className="text-lg font-black text-white group-hover:text-emerald-300 transition-colors">
                          {fab.name}
                        </h3>
                        <p className="text-xs font-semibold text-emerald-400/90 mt-0.5 mb-2">
                          Pabrik / Asal: {fab.pabrik}
                        </p>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 mb-4">
                          {fab.desc}
                        </p>

                        {/* Detail Spesifikasi Kain */}
                        <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 text-[11px] mb-4">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Gramasi:</span>
                            <span className="font-bold text-slate-200">{fab.gsm}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Komposisi:</span>
                            <span className="font-bold text-slate-200 truncate block">{fab.composition}</span>
                          </div>
                        </div>

                        {/* Rating Karakteristik */}
                        <div className="space-y-1.5 mb-4 text-[10px]">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Kelembutan:</span>
                            <div className="flex gap-1 text-emerald-400">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span key={i} className={i < fab.characteristics.softness ? 'opacity-100' : 'opacity-20'}>
                                  
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Kesejukan (Adem):</span>
                            <div className="flex gap-1 text-teal-400">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span key={i} className={i < fab.characteristics.breathability ? 'opacity-100' : 'opacity-20'}>
                                  
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Ketahanan / Keawetan:</span>
                            <div className="flex gap-1 text-amber-400">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span key={i} className={i < fab.characteristics.durability ? 'opacity-100' : 'opacity-20'}>
                                  
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Rekomendasi Penggunaan */}
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 mb-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                            Cocok Untuk:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {fab.recommendedFor.map((rec, rIdx) => (
                              <span
                                key={rIdx}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300"
                              >
                                {rec}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-500 mr-1">Warna:</span>
                          {fab.swatches.slice(0, 5).map((color, colIdx) => (
                            <span
                              key={colIdx}
                              className="h-3.5 w-3.5 rounded-full border border-slate-700"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedFabricModal(fab)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Lihat Detail Kain & Karakteristik"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <Link
                            href={`/pesan?fabric=${encodeURIComponent(fab.name)}`}
                            target="_blank"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
                          >
                            <span>Pilih Kain</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ================================================================= */}
      {/* MODAL KHUSUS TIM DESAIN: UPLOAD / GANTI FOTO KATALOG */}
      {/* ================================================================= */}
      {editingImageItem && isDesigner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-indigo-500/40 p-6 shadow-2xl text-white">
            <button
              type="button"
              onClick={() => {
                setEditingImageItem(null);
                setNewImageBase64(null);
                setSelectedImageFile(null);
                setNewImageInputUrl('');
              }}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center gap-1">
                <Camera className="h-3 w-3" />
                Khusus Tim Desain
              </span>
            </div>

            <h3 className="text-lg font-black text-white">Ganti Foto: {editingImageItem.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Unggah foto produk asli dari workshop atau masukkan tautan gambar mockup.
            </p>

            {/* PREVIEW GAMBAR BARU */}
            <div className="mt-4 p-3 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center">
              {newImageBase64 || newImageInputUrl ? (
                <div className="relative w-full h-44 rounded-xl overflow-hidden bg-slate-900 border border-slate-700">
                  <img
                    src={newImageBase64 || newImageInputUrl}
                    alt="Preview Baru"
                    className="w-full h-full object-cover"
                    onError={() => alert('Gagal memuat URL gambar. Pastikan URL valid dan dapat diakses publik.')}
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shadow-xs">
                    Preview Baru
                  </span>
                </div>
              ) : customImages[editingImageItem.id] ? (
                <div className="relative w-full h-44 rounded-xl overflow-hidden bg-slate-900 border border-slate-700">
                  <img
                    src={customImages[editingImageItem.id]}
                    alt="Foto Saat Ini"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold shadow-xs">
                    Foto Aktif Saat Ini
                  </span>
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500">
                  <ImageIcon className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-semibold">Belum ada foto yang dipilih</p>
                  <p className="text-[10px]">Silakan unggah file foto atau ketik URL</p>
                </div>
              )}
            </div>

            {/* OPSI 1: UPLOAD DARI HP / KOMPUTER */}
            <div className="mt-4 space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                Opsi 1: Unggah Foto dari Galeri / Kamera:
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4 text-indigo-400" />
                <span>Pilih File Gambar (JPG / PNG / WEBP)</span>
              </button>
            </div>

            {/* OPSI 2: INPUT URL GAMBAR */}
            <div className="mt-3 space-y-1">
              <label className="block text-xs font-bold text-slate-300">
                Opsi 2: Atau Tautkan URL Gambar:
              </label>
              <input
                type="url"
                value={newImageInputUrl}
                onChange={(e) => {
                  setNewImageInputUrl(e.target.value);
                  setNewImageBase64(null);
                }}
                placeholder="https://contoh-link-gambar.com/mockup.jpg"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {saveSuccessMsg && (
              <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
              {customImages[editingImageItem.id] ? (
                <button
                  type="button"
                  onClick={handleResetToDefault}
                  disabled={isSavingImage}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-300 border border-slate-700 text-xs font-bold text-slate-400 transition-colors cursor-pointer"
                  title="Kembalikan ke visual siluet/tekstur default"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Asli</span>
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingImageItem(null);
                    setNewImageBase64(null);
                    setSelectedImageFile(null);
                    setNewImageInputUrl('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleSaveCustomImage}
                  disabled={isSavingImage || (!newImageBase64 && !newImageInputUrl)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black shadow-lg shadow-indigo-600/30 cursor-pointer"
                >
                  {isSavingImage ? (
                    <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Simpan Foto</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL OTORISASI CEPAT HAK AKSES TIM DESAIN */}
      {/* ================================================================= */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white">
            <button
              type="button"
              onClick={() => {
                setIsAuthModalOpen(false);
                setAuthPin('');
                setAuthError('');
              }}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white">Akses Khusus (Tim Desain & Owner)</h3>
                <p className="text-[11px] text-slate-400">Otorisasi untuk mengubah estimasi harga dan foto katalog</p>
              </div>
            </div>

            <form onSubmit={handleVerifyDesigner} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Masukkan PIN Rahasia:
                </label>
                <input
                  type="password"
                  value={authPin}
                  onChange={(e) => setAuthPin(e.target.value)}
                  placeholder="Masukkan PIN Rahasia..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-center font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 tracking-widest text-lg"
                  autoFocus
                />
              </div>

              {authError && (
                <p className="text-[11px] font-bold text-rose-400">{authError}</p>
              )}

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAuthModalOpen(false);
                    setAuthPin('');
                    setAuthError('');
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={isVerifyingAuth || !authPin.trim()}
                  className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isVerifyingAuth ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <span>Verifikasi Akses</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL DETAIL PAKAIAN */}
      {/* ================================================================= */}
      {selectedApparelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedApparelModal(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Foto di Modal Detail */}
            <div className="mb-4 rounded-2xl overflow-hidden">
              {customImages[selectedApparelModal.id] ? (
                <div className="w-full h-48 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                  <img
                    src={customImages[selectedApparelModal.id]}
                    alt={selectedApparelModal.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <DefaultApparelVisual item={selectedApparelModal} />
              )}
            </div>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-black px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                {selectedApparelModal.categoryLabel}
              </span>
              {selectedApparelModal.badge && (
                <span className="text-xs font-black px-2 py-0.5 rounded-md bg-amber-500 text-slate-950">
                  {selectedApparelModal.badge}
                </span>
              )}
            </div>

            <h3 className="text-xl font-black text-white">{selectedApparelModal.name}</h3>
            <p className="text-xs font-semibold text-indigo-400 mt-0.5">{selectedApparelModal.tagline}</p>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">{selectedApparelModal.desc}</p>

            <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Scissors className="h-4 w-4 text-indigo-400" />
                {selectedApparelModal.division === 'PERCETAKAN'
                  ? 'Spesifikasi Teknis Digital Printing AL HIJAZ:'
                  : selectedApparelModal.division === 'SUBLIME'
                  ? 'Spesifikasi Teknis Sublimasi AL HIJAZ:'
                  : 'Spesifikasi Teknis Garment AL HIJAZ:'}
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {selectedApparelModal.specs.map((sp, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <span>{sp}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-emerald-400" />
                {selectedApparelModal.division === 'PERCETAKAN'
                  ? 'Media & Bahan Cetak Direkomendasikan:'
                  : selectedApparelModal.division === 'SUBLIME'
                  ? 'Bahan Kain Sublimasi Direkomendasikan:'
                  : 'Rekomendasi Bahan Kain:'}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedApparelModal.recommendedFabrics.map((rf, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                  >
                    {rf}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
              <div>
                <span className="text-slate-400 block text-[10px] font-semibold">Estimasi Rentang Biaya:</span>
                <span className="text-sm font-black text-amber-400">
                  {customPrices[selectedApparelModal.id] || selectedApparelModal.priceRange}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const itemToEdit = selectedApparelModal;
                        setSelectedApparelModal(null);
                        handleOpenEditProduct(itemToEdit);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs hover:bg-amber-400 transition-all cursor-pointer shadow-md"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Produk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const itemToEdit = selectedApparelModal;
                        setSelectedApparelModal(null);
                        handleOpenEditPrice(itemToEdit);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs border border-amber-500/30 transition-all cursor-pointer"
                    >
                      <Tag className="h-3 w-3" />
                      <span>Edit Harga</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const itemToEdit = selectedApparelModal;
                      setSelectedApparelModal(null);
                      handleOpenEditProduct(itemToEdit);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                    title="Akses Owner Diperlukan"
                  >
                    <Lock className="h-3 w-3 text-amber-400" />
                    <span>Edit Produk (Owner)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Pilihan Warna Populer */}
            <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Rekomendasi Warna Bahan:
              </h4>
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {selectedApparelModal.colorOptions.map((c, cIdx) => (
                  <div key={cIdx} className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-700 shadow-2xs"
                      style={{ backgroundColor: c }}
                    />
                    <span className="text-[10px] font-mono text-slate-400 uppercase">{c}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Standar Size Chart Ukuran Busana */}
            {selectedApparelModal.sizeChart && selectedApparelModal.sizeChart.length > 0 && (
              <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Shirt className="h-4 w-4 text-indigo-400" />
                    Panduan Ukuran (Size Chart Standar Konveksi AL HIJAZ):
                  </h4>
                  <span className="text-[10px] text-slate-500 font-semibold">Satuan: Centimeter (cm)</span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-800/80">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-slate-900/90 text-slate-400 uppercase text-[9px] font-bold">
                      <tr>
                        <th className="px-2.5 py-1.5">Size</th>
                        <th className="px-2.5 py-1.5">Lebar Dada</th>
                        <th className="px-2.5 py-1.5">Panjang Badan</th>
                        <th className="px-2.5 py-1.5">Lengan Pendek</th>
                        <th className="px-2.5 py-1.5">Lengan Panjang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                      {selectedApparelModal.sizeChart.slice(0, 6).map((sc, scIdx) => (
                        <tr key={scIdx} className="hover:bg-slate-900/40">
                          <td className="px-2.5 py-1 font-bold text-indigo-400">{sc.size}</td>
                          <td className="px-2.5 py-1">{sc.chestWidthCm ? `${sc.chestWidthCm} cm` : '-'}</td>
                          <td className="px-2.5 py-1">{sc.bodyLengthCm ? `${sc.bodyLengthCm} cm` : '-'}</td>
                          <td className="px-2.5 py-1">{sc.sleeveShortCm ? `${sc.sleeveShortCm} cm` : '-'}</td>
                          <td className="px-2.5 py-1">{sc.sleeveLongCm ? `${sc.sleeveLongCm} cm` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-slate-500 italic">
                  *Tersedia juga ukuran jumbo (3XL s/d 7XL) & ukuran custom tailor sesuai permintaan khusus pemesan.
                </p>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60">
                <span className="text-slate-400 block text-[10px]">Minimal Order:</span>
                <span className="font-black text-white">{selectedApparelModal.minOrder} {selectedApparelModal.unit || 'Pcs'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/60">
                <span className="text-slate-400 block text-[10px]">Estimasi Produksi:</span>
                <span className="font-black text-amber-400">{selectedApparelModal.estDays}</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedApparelModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Tutup
              </button>
              <Link
                href={`/pesan?product=${encodeURIComponent(selectedApparelModal.name)}`}
                target="_blank"
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-lg shadow-indigo-600/30"
              >
                <span>Buka Form Pesanan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL DETAIL BAHAN KAIN */}
      {/* ================================================================= */}
      {selectedFabricModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedFabricModal(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Foto di Modal Detail Kain */}
            <div className="mb-4 rounded-2xl overflow-hidden">
              {customImages[selectedFabricModal.id] ? (
                <div className="w-full h-44 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                  <img
                    src={customImages[selectedFabricModal.id]}
                    alt={selectedFabricModal.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <DefaultFabricVisual item={selectedFabricModal} />
              )}
            </div>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-black px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {selectedFabricModal.categoryLabel}
              </span>
              {selectedFabricModal.badge && (
                <span className="text-xs font-black px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950">
                  {selectedFabricModal.badge}
                </span>
              )}
            </div>

            <h3 className="text-xl font-black text-white">{selectedFabricModal.name}</h3>
            <p className="text-xs font-semibold text-emerald-400 mt-0.5">Pabrik: {selectedFabricModal.pabrik}</p>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">{selectedFabricModal.desc}</p>

            <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <SlidersHorizontal className="h-4 w-4 text-emerald-400" />
                Karakteristik & Handfeel Serat:
              </h4>
              <p className="text-xs text-slate-300 italic">"{selectedFabricModal.handfeel}"</p>
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">Gramasi Berat:</span>
                  <span className="font-bold text-white">{selectedFabricModal.gsm}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Komposisi Serat:</span>
                  <span className="font-bold text-white">{selectedFabricModal.composition}</span>
                </div>
              </div>
            </div>

            {/* Pilihan Swatch Warna Kain */}
            <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                Varian Warna Bahan Ready:
              </h4>
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {selectedFabricModal.swatches.map((color, cIdx) => (
                  <div key={cIdx} className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-700 shadow-2xs"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-[10px] font-mono text-slate-400 uppercase">{color}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Shirt className="h-4 w-4 text-indigo-400" />
                Sangat Direkomendasikan Untuk:
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedFabricModal.recommendedFor.map((rec, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 border border-slate-700"
                  >
                    {rec}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedFabricModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Tutup
              </button>
              <Link
                href={`/pesan?fabric=${encodeURIComponent(selectedFabricModal.name)}`}
                target="_blank"
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg shadow-emerald-600/30"
              >
                <span>Pilih Kain Ini</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL EDIT ESTIMASI HARGA (KHUSUS OWNER) */}
      {/* ================================================================= */}
      {editingPriceItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white">
            <button
              type="button"
              onClick={() => setEditingPriceItem(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                <Tag className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white">Edit Estimasi Harga</h3>
                <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{editingPriceItem.name}</p>
              </div>
            </div>

            <form onSubmit={handleSavePrice} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Rentang Harga Baru:
                </label>
                <input
                  type="text"
                  value={newPriceRangeInput}
                  onChange={(e) => setNewPriceRangeInput(e.target.value)}
                  placeholder="Contoh: Rp 55.000 - Rp 75.000"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  autoFocus
                  required
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Format bebas, misalnya "Rp 50.000 - Rp 70.000" atau "Mulai Rp 65.000"
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPriceItem(null)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL TAMBAH PRODUK BARU (KHUSUS OWNER) */}
      {/* ================================================================= */}
      {isAddProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsAddProductModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Tambah Model Pakaian Baru</h3>
                <p className="text-xs text-slate-400">Khusus Role Owner — Tersinkron otomatis ke Katalog & Form Pesanan</p>
              </div>
            </div>

            <form onSubmit={handleSaveNewProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Model Pakaian <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={productFormData.name}
                  onChange={(e) => setProductFormData({ ...productFormData, name: e.target.value })}
                  placeholder="Contoh: Kaos Raglan 3/4, Rompi Tactical, Polo Shirt"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Kategori Busana
                  </label>
                  <select
                    value={productFormData.category}
                    onChange={(e) => setProductFormData({ ...productFormData, category: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="kaos">Kaos & T-Shirt</option>
                    <option value="kemeja">Kemeja PDH/PDL</option>
                    <option value="jaket">Jaket & Hoodie</option>
                    <option value="olahraga">Olahraga & Jersey</option>
                    <option value="seragam">Jas & Seragam</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Estimasi Rentang Biaya
                  </label>
                  <input
                    type="text"
                    value={productFormData.priceRange}
                    onChange={(e) => setProductFormData({ ...productFormData, priceRange: e.target.value })}
                    placeholder="Contoh: Rp 55.000 - Rp 75.000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Tagline / Keunggulan Utama
                </label>
                <input
                  type="text"
                  value={productFormData.tagline}
                  onChange={(e) => setProductFormData({ ...productFormData, tagline: e.target.value })}
                  placeholder="Contoh: Pola Jahit Presisi Standar Clothing Distro"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Deskripsi & Spesifikasi Singkat
                </label>
                <textarea
                  value={productFormData.desc}
                  onChange={(e) => setProductFormData({ ...productFormData, desc: e.target.value })}
                  rows={2}
                  placeholder="Jelaskan detail potongan, fitting, dan keunggulan jahitan model pakaian ini..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Rekomendasi Bahan Kain (Pisahkan dengan Koma)
                </label>
                <input
                  type="text"
                  value={productFormData.recommendedFabrics}
                  onChange={(e) => setProductFormData({ ...productFormData, recommendedFabrics: e.target.value })}
                  placeholder="Contoh: Cotton Combed 24s, Cotton Combed 30s, American Drill"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Minimal Order (Pcs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={productFormData.minOrder}
                    onChange={(e) => setProductFormData({ ...productFormData, minOrder: Number(e.target.value) || 12 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Estimasi Produksi
                  </label>
                  <input
                    type="text"
                    value={productFormData.estDays}
                    onChange={(e) => setProductFormData({ ...productFormData, estDays: e.target.value })}
                    placeholder="Contoh: 5 - 8 Hari"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan Produk Baru</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL EDIT PRODUK LENGKAP (KHUSUS OWNER) */}
      {/* ================================================================= */}
      {editingProductItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setEditingProductItem(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Edit3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Edit Spesifikasi Produk</h3>
                <p className="text-xs text-slate-400 truncate max-w-[280px]">
                  {editingProductItem.name} — Khusus Role Owner
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveEditProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nama Model Pakaian <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={productFormData.name}
                  onChange={(e) => setProductFormData({ ...productFormData, name: e.target.value })}
                  placeholder="Nama pakaian"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Kategori Busana
                  </label>
                  <select
                    value={productFormData.category}
                    onChange={(e) => setProductFormData({ ...productFormData, category: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="kaos">Kaos & T-Shirt</option>
                    <option value="kemeja">Kemeja PDH/PDL</option>
                    <option value="jaket">Jaket & Hoodie</option>
                    <option value="olahraga">Olahraga & Jersey</option>
                    <option value="seragam">Jas & Seragam</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Estimasi Rentang Biaya
                  </label>
                  <input
                    type="text"
                    value={productFormData.priceRange}
                    onChange={(e) => setProductFormData({ ...productFormData, priceRange: e.target.value })}
                    placeholder="Contoh: Rp 55.000 - Rp 75.000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Tagline / Keunggulan Utama
                </label>
                <input
                  type="text"
                  value={productFormData.tagline}
                  onChange={(e) => setProductFormData({ ...productFormData, tagline: e.target.value })}
                  placeholder="Tagline model pakaian"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Deskripsi & Spesifikasi Singkat
                </label>
                <textarea
                  value={productFormData.desc}
                  onChange={(e) => setProductFormData({ ...productFormData, desc: e.target.value })}
                  rows={2}
                  placeholder="Deskripsi model pakaian..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Rekomendasi Bahan Kain (Pisahkan dengan Koma)
                </label>
                <input
                  type="text"
                  value={productFormData.recommendedFabrics}
                  onChange={(e) => setProductFormData({ ...productFormData, recommendedFabrics: e.target.value })}
                  placeholder="Contoh: Cotton Combed 24s, Cotton Combed 30s"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Minimal Order (Pcs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={productFormData.minOrder}
                    onChange={(e) => setProductFormData({ ...productFormData, minOrder: Number(e.target.value) || 12 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Estimasi Produksi
                  </label>
                  <input
                    type="text"
                    value={productFormData.estDays}
                    onChange={(e) => setProductFormData({ ...productFormData, estDays: e.target.value })}
                    placeholder="Contoh: 5 - 8 Hari"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProductItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING QUICK ESTIMATOR BUTTON */}
      <button
        type="button"
        onClick={() => setIsQuickEstimatorOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 hover:scale-105 text-slate-950 font-black text-xs shadow-2xl shadow-amber-500/50 border border-amber-300 transition-all group cursor-pointer active:scale-95"
        title="Buka Quick Price Estimator Resmi AL HIJAZ"
      >
        <Calculator className="h-4 w-4 text-slate-950 animate-bounce" />
        <span className="hidden sm:inline">Quick Price Estimator</span>
        <span className="sm:hidden">Hitung Harga</span>
      </button>

      {/* MODAL QUICK ESTIMATOR RESMI WEBSITE */}
      <WebsiteQuickEstimatorModal
        isOpen={isQuickEstimatorOpen}
        onClose={() => setIsQuickEstimatorOpen(false)}
      />

      {/* FOOTER */}
      <footer className="mt-auto border-t border-slate-800 py-6 px-4 sm:px-6 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} <span className="font-semibold text-slate-300">PT AKSELARASI LANGKAH DIGITAL</span>. Seluruh Hak Cipta Dilindungi.</p>
        <p className="mt-1">AL HIJAZ GARMENT — Melayani Pengiriman ke Seluruh Indonesia via JNE, J&amp;T, Lion Parcel, Dakota Cargo, &amp; Wahana.</p>
      </footer>
    </div>
  );
}

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-bold">Memuat Katalog AL HIJAZ GARMENT...</span>
          </div>
        </div>
      }
    >
      <KatalogContent />
    </Suspense>
  );
}
