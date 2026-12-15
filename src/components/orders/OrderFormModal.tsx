'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  Calculator, 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  Sparkles, 
  Printer, 
  FileText, 
  FileCheck, 
  ArrowRight,
  Send,
  Scissors,
  Tag,
  Percent,
  Plus,
  Trash2,
  Check,
  Disc,
  Layers,
  Radio,
  Share2,
  Palette,
  Upload,
  Image as ImageIcon,
  Truck,
  Package,
  Download,
  FileSpreadsheet,
  MapPin,
  Scale,
  Shirt,
  ExternalLink,
  Edit3,
  Users,
  CheckCircle2,
  Search,
  ChevronDown,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { calculateOrderPrice, getJumboSizeSurcharge } from '@/lib/pricing';
import { formatRupiah, generateSpkNumber, generateQuotationNumber, sortMemberRoster, sortSizes } from '@/lib/utils';
import { MockOrder, initialResellers } from '@/lib/mockData';
import { getOfficialEmployees, ArmeyOfficialEmployee } from '@/lib/officialEmployeesData';
import { 
  CourierOption, 
  ShippingPaymentMethod, 
  DesignPlacements, 
  DesignPlacementItem, 
  MemberSizeItem,
  OrderItem,
  ProductionPhotoProof
} from '@/lib/types';
import { 
  COURIER_OPTIONS, 
  INDONESIA_SHIPPING_REGIONS, 
  calculateEstimatedWeight, 
  calculateShippingCost, 
  downloadRosterTemplateExcel,
  downloadRosterTemplateCsv, 
  parseRosterCsv,
  parseRosterFromMatrix 
} from '@/lib/shippingCalculator';
import { getStoredVouchers, ArmeyVoucher } from '@/lib/voucherService';
import { PublicTrackingView } from '@/components/tracking/PublicTrackingView';
import { compressImageClient } from '@/lib/imageCompression';
import { getStoredProductTypes, getStoredFabricOptions } from '@/lib/catalogService';
import { CatalogManagerModal } from '@/components/inventory/CatalogManagerModal';
import { BusinessCategory, MasterProduct, MasterRawMaterial, MasterCustomer, MasterMaterial } from '@/lib/masterDataTypes';
import { getStoredMasterData, saveStoredMasterData, saveMasterDataToServer } from '@/lib/masterDataService';
import { STANDARD_CONVECTION_SIZE_CHART, OFFICIAL_MASTER_MATERIAL_NAMES } from '@/lib/masterDataInitial';
import { calculateDynamicOrderHpp, HppBreakdownResult } from '@/lib/hppCalculationEngine';
import { UserRole } from '@/lib/types';

interface OrderFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveOrder: (newOrder: MockOrder) => void;
  existingOrderCount: number;
  existingOrders?: MockOrder[];
  onDownloadInvoice?: (order: MockOrder) => void;
  onDownloadSpk?: (order: MockOrder) => void;
  currentRole?: UserRole;
  currentEmployee?: ArmeyOfficialEmployee | null;
  resellerContext?: {
    isResellerOrder: boolean;
    resellerId: string;
    resellerName: string;
    resellerPhone: string;
    storeName?: string;
    resellerTier?: string;
    discountPerPcs?: number;
  };
}

// 18 Pilihan Jenis Pakaian sesuai permintaan
const PRODUCT_TYPES = [
  'Kaos Oblong',
  'Kaos Oversize',
  'Kaos Boxy',
  'Kemeja PDH/PDL',
  'Jas Almamater',
  'Rompi',
  'Jaket',
  'Hoodie',
  'Sweater',
  'Stelan Olahraga SD',
  'Stelan Olahraga SMP',
  'Stelan Olahraga SMA',
  'JASKET',
  'Jaket Varsity',
  'Jaket Bomber',
  'Jersey Atasan',
  'Jersey Stelan',
  'Jersey Basket',
  'Opsi Sendiri',
];

// Pilihan Bahan Kain Lengkap AL HIJAZ GARMENT
const FABRIC_OPTIONS = [
  'Cotton Combed 24s ( KNT )',
  'Cotton Combed 30s ( KNT )',
  'Cotton Combed 20s ( KNT )',
  'Cotton Combed 24s ( KRN )',
  'Cotton Combed 30s ( KRN )',
  'Cotton Combed 20s ( KRN )',
  'Cotton Combed 24s ( NWR )',
  'Cotton Combed 30s ( NRW )',
  'Cotton Combed 20s ( NRW )',
  'Carded',
  'CVC Hexagon (KNT)',
  'CVC ( KRN)',
  'Fleace gr 280 ( KNT)',
  'Fleace gr 280 (KRN)',
  'American dril Unione',
  'American dril glora',
  'American dril Shinzoku',
  'American dril Viena',
  'Dril TR',
  'Dril PE',
  'Japan dril sksk',
  'Japan dril sumtex',
  'ripstop pernusa',
  'ripstop sumtex',
  'Ripstop PE',
  'Putramil',
  'Hight Twist Valencia',
  'Belini',
  'Twil',
  'Canvas',
  'Baby Canvas',
  'Corduroy PE',
  'Corduroy Cotton',
  'Milano',
  'Brazil',
  'Benzema',
  'Embos Topo',
  'Spandex Balon',
  'Polsyter PE',
  'Double PE',
  'Single PE',
  'Opsi Sendiri / Bahan Lainnya',
];

// Pilihan Sumber Order (Lead Source)
const ORDER_SOURCES = [
  'FB ADS',
  'Instagram',
  'Tiktok',
  'Walkin',
  'Repeat Order',
  'Relasi',
  'Visit to Customer',
];

// Pilihan Cutingan
const CUTTING_OPTIONS = [
  'Standar',
  'Oversize',
  'Boxy',
  'Size Anak',
  'Opsi Sendiri',
];

// Pilihan Kancing
const BUTTON_OPTIONS = [
  'Tanpa Kancing',
  'Kancing PDH',
  'Kancing Jas Almamater',
  'Kancing Custom',
  'Kancing Snap / Jepret',
  'Opsi Sendiri',
];

// Pilihan Sablon / Bordir
const GRAPHIC_APPLICATIONS = [
  'Sablon DTF',
  'Sablon Plastisol',
  'Sablon Ruster',
  'Sablon GL',
  'Bordir Langsung',
  'Bordir Emblem',
  'Bordir Velcro',
  'Full Sublimasi High-Res',
  'Polos (Tanpa Grafis)',
  'Lainnya / Opsi Sendiri',
];

// Rekomendasi Aksesoris Populer Konveksi
const POPULAR_ACCESSORIES = [
  'Ring D',
  'Scoutlite',
  'Tali Kur & Stopper',
  'Velcro / Perekat',
  'Resleting YKK',
  'Furing Asahi',
  'Furing Peles',
  'Furing Jala Kecil',
  'Furing Jala Besar',
  'Furing Dormeuil',
  'Karet Rib Elastis',
];

// Media Kertas & Bahan Baku Percetakan Resmi AL HIJAZ GARMENT
export const OFFICIAL_PERCETAKAN_MEDIA = [
  'Bahan PVC ID Card Tebal 0.76mm (Standar ATM)',
  'Flexi Frontlite 280gsm (Banner Standar)',
  'Flexi Frontlite Korea 440gsm (Banner Tebal & Halus)',
  'Flexi Jerman 510gsm (Super Premium Outdoor)',
  'Sticker Vinyl Ritrama Glossy / Doff',
  'Sticker Cromo / Bontax (Label Kemasan)',
  'Sticker Transparan PVC Waterproof',
  'Sticker Hologram Laser Rainbow',
  'Art Paper 120gsm (Brosur & Flyer)',
  'Art Paper 150gsm (Brosur Tebal & Kalender)',
  'Art Carton 210gsm (Katalog & Map)',
  'Art Carton 260gsm (Kartu Nama & Undangan)',
  'Art Carton 310gsm (Hard Cover & Box Packaging)',
  'Kertas HVS 70gsm / 80gsm (Kop Surat & Formulir)',
  'Kertas NCR Carbonless 2 Ply / 3 Ply (Nota & Kwitansi)',
  'Kertas Kraft Coklat Samson 150gsm (Paperbag)',
  'Kertas Duplex 250gsm / 310gsm (Dus & Box)',
  'Kertas Ivory 250gsm / 300gsm (Kemasan Makanan & Kosmetik)',
  'Bahan Albatros Indoor (X-Banner & Roll Up)',
  'Luster Photo Paper 240gsm (Poster Indoor)',
  'Kain Kanvas Cotton Digital Print (Lukisan & Foto)',
  'Akrilik Bening 2mm / 3mm / 5mm (Plakat & Signage)',
];

export const OrderFormModal: React.FC<OrderFormModalProps> = ({
  isOpen,
  onClose,
  onSaveOrder,
  existingOrderCount,
  existingOrders,
  onDownloadInvoice,
  onDownloadSpk,
  currentRole = 'owner',
  currentEmployee,
  resellerContext,
}) => {
  // Master Data Architecture & Category Dependent State
  const [masterDataState, setMasterDataState] = useState(() => getStoredMasterData());
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>('KONVEKSI');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);

  // Percetakan Specific State
  const [printDimensionType, setPrintDimensionType] = useState<string>('Standar');
  const [printStandardSize, setPrintStandardSize] = useState<string>('A4 (21 x 29.7 cm)');
  const [printWidthMeters, setPrintWidthMeters] = useState<number>(1);
  const [printHeightMeters, setPrintHeightMeters] = useState<number>(1);
  const [printFinishing, setPrintFinishing] = useState<string>('Mata Ayam 4 Sudut');
  const [printSides, setPrintSides] = useState<string>('1 Sisi (Depan Saja)');
  const [printOrderQty, setPrintOrderQty] = useState<number>(100);
  const [printUnit, setPrintUnit] = useState<string>('Pcs');

  // Sublime Specific State
  const [sublimeArea, setSublimeArea] = useState<string>('Fullprint All-Over (Depan + Belakang + Tangan)');
  const [sublimeEdgeFinishing, setSublimeEdgeFinishing] = useState<string>('Laser Cut Gelombang / Zigzag');
  const [sublimeLanyardAccessory, setSublimeLanyardAccessory] = useState<string>('Stopper Plastik + Kait Putar Logam');

  // Show / Hide HPP Detailed Breakdown Accordion
  const [isHppDetailExpanded, setIsHppDetailExpanded] = useState<boolean>(false);

  // Modal Size Chart Standar (Matriks LD, PB, PL)
  const [isSizeChartModalOpen, setIsSizeChartModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleMasterDataUpdate = () => {
      setMasterDataState(getStoredMasterData());
    };
    window.addEventListener('armey_master_data_updated', handleMasterDataUpdate);
    window.addEventListener('storage', handleMasterDataUpdate);
    return () => {
      window.removeEventListener('armey_master_data_updated', handleMasterDataUpdate);
      window.removeEventListener('storage', handleMasterDataUpdate);
    };
  }, []);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [orderSource, setOrderSource] = useState('Instagram');

  // CRM Master Data Customer Sync State
  const [autoSaveCustomerToMaster, setAutoSaveCustomerToMaster] = useState(true);

  const [officialEmployees, setOfficialEmployees] = useState<ArmeyOfficialEmployee[]>(() => {
    return typeof window !== 'undefined' ? getOfficialEmployees() : [];
  });
  const [salesPerson, setSalesPerson] = useState<string>(() => {
    if (currentEmployee) {
      return `${currentEmployee.fullName} (${currentEmployee.position || currentEmployee.division})`;
    }
    const list = typeof window !== 'undefined' ? getOfficialEmployees() : [];
    if (list.length > 0) {
      const preferred = list.find((e) => e.division === 'marketing') || list[0];
      return `${preferred.fullName} (${preferred.position || preferred.division})`;
    }
    return 'Pak Bos Owner (Direktur Utama)';
  });

  // Re-sync daftar karyawan resmi saat modal dibuka & setup reseller context
  useEffect(() => {
    if (isOpen) {
      const list = getOfficialEmployees();
      setOfficialEmployees(list);
      if (resellerContext) {
        if (resellerContext.storeName) {
          setOrganization(resellerContext.storeName);
        }
        setOrderSource('Reseller Portal (Dropship)');
        setSalesPerson(`Mitra Reseller: ${resellerContext.storeName || resellerContext.resellerName}`);
      } else if (currentEmployee) {
        setSalesPerson(`${currentEmployee.fullName} (${currentEmployee.position || currentEmployee.division})`);
      } else if (list.length > 0 && (!salesPerson || salesPerson.includes('Fahri Alamsyah'))) {
        const preferred = list.find((e) => e.division === 'marketing') || list[0];
        setSalesPerson(`${preferred.fullName} (${preferred.position || preferred.division})`);
      }
    }
  }, [isOpen, currentEmployee, resellerContext]);

  // Form State - Spesifikasi Pakaian
  const [productType, setProductType] = useState('Kaos Oblong');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [customProductType, setCustomProductType] = useState('');
  const [selectedFabric, setSelectedFabric] = useState('Bahan Cotton Commbed Knitto 24s');
  const [fabricSearchQuery, setFabricSearchQuery] = useState('');
  const [isFabricDropdownOpen, setIsFabricDropdownOpen] = useState(false);
  const [customFabric, setCustomFabric] = useState('');
  const [fabricColor, setFabricColor] = useState('Hitam Reaktif');
  const [sleeveType, setSleeveType] = useState<'SHORT' | 'LONG'>('SHORT');

  // Spesifikasi Cutingan & Kancing
  const [cuttingType, setCuttingType] = useState('Standar');
  const [customCutting, setCustomCutting] = useState('');
  const [buttonType, setButtonType] = useState('Tanpa Kancing');
  const [customButton, setCustomButton] = useState('');

  // Spesifikasi Sablon / Bordir
  const [applicationType, setApplicationType] = useState('Sablon DTF');
  const [customApplication, setCustomApplication] = useState('');

  // Aksesoris Pendukung (Array + Custom Add)
  const [accessories, setAccessories] = useState<string[]>([]);
  const [customAccessoryInput, setCustomAccessoryInput] = useState('');

  // Detail Kode Warna Bahan & Furing
  const [primaryColorCode, setPrimaryColorCode] = useState('');
  const [comboColorCode1, setComboColorCode1] = useState('');
  const [comboColorCode2, setComboColorCode2] = useState('');
  const [comboColorCode3, setComboColorCode3] = useState('');
  const [liningColor, setLiningColor] = useState('');

  // 3 Voucher Promo Resmi AL HIJAZ GARMENT (Terkoneksi ke Saklar Kontrol Owner)
  const [availableVouchers, setAvailableVouchers] = useState<ArmeyVoucher[]>(() => getStoredVouchers());
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<ArmeyVoucher | null>(null);
  const [voucherMsg, setVoucherMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal Tracking Order Langsung di Halaman Order Baru
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);

  // Multi-Product In-Invoice Queue (Sistem Multi-Produk AL HIJAZ GARMENT)
  const [queuedItems, setQueuedItems] = useState<OrderItem[]>([]);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);

  // Dynamic Product Types & Fabric Options dari Catalog Service
  const [productTypesList, setProductTypesList] = useState<string[]>(() => getStoredProductTypes());
  const [fabricOptionsList, setFabricOptionsList] = useState<string[]>(() => getStoredFabricOptions());
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [catalogInitialTab, setCatalogInitialTab] = useState<'products' | 'fabrics'>('fabrics');

  // Input Potongan Harga / Diskon Khusus Klien (Rp)
  const [manualDiscountAmount, setManualDiscountAmount] = useState<number>(0);

  useEffect(() => {
    const handleSyncCatalog = () => {
      setProductTypesList(getStoredProductTypes());
      setFabricOptionsList(getStoredFabricOptions());
    };
    window.addEventListener('armey_catalog_updated', handleSyncCatalog);
    window.addEventListener('storage', handleSyncCatalog);
    return () => {
      window.removeEventListener('armey_catalog_updated', handleSyncCatalog);
      window.removeEventListener('storage', handleSyncCatalog);
    };
  }, []);

  // Dynamic Dependent Dropdowns based on Business Category (Murni dari Master Data)
  const categoryProducts = useMemo(() => {
    const list = (masterDataState.products || []).filter(
      (p: any) => (p.category === businessCategory || p.categoryId === businessCategory) && p.isActive
    );
    return Array.from(new Set(list.map((p) => p.name)));
  }, [masterDataState.products, businessCategory]);

  const categoryRawMaterials = useMemo(() => {
    if (businessCategory === 'PERCETAKAN') {
      const listRaw = (masterDataState.rawMaterials || []).filter(
        (m: any) => (m.category === 'PERCETAKAN' || m.categoryId === 'PERCETAKAN') && m.isActive
      );
      const listMaterials = (masterDataState.materials || []).filter(
        (m) => (m.categoryId === 'PERCETAKAN') && m.isActive
      );
      return Array.from(new Set([
        ...OFFICIAL_PERCETAKAN_MEDIA,
        ...listMaterials.map((m) => m.name),
        ...listRaw.map((m) => m.name)
      ]));
    }

    const listRaw = (masterDataState.rawMaterials || []).filter(
      (m: any) => (m.category === businessCategory || m.categoryId === businessCategory) && m.isActive
    );
    const listMaterials = (masterDataState.materials || []).filter(
      (m) => (m.materialType === 'FABRIC' || businessCategory !== 'KONVEKSI') && (m.categoryId === businessCategory || (businessCategory === 'KONVEKSI' && (!m.categoryId || m.categoryId === 'KONVEKSI'))) && m.isActive
    );
    const combined = Array.from(new Set([
      ...listMaterials.map((m) => m.name),
      ...listRaw.map((m) => m.name)
    ]));
    // HANYA tampilkan bahan yang terdaftar resmi di Master Data
    return combined.filter((name) => OFFICIAL_MASTER_MATERIAL_NAMES.has(name.toLowerCase().trim()));
  }, [masterDataState.rawMaterials, masterDataState.materials, businessCategory]);

  // Filtered lists berdasarkan kata kunci pencarian (bisa langsung ketik)
  const filteredCategoryProducts = useMemo(() => {
    const q = productSearchQuery.toLowerCase().trim();
    if (!q) return categoryProducts;
    return categoryProducts.filter((name) => {
      const prod = (masterDataState.products || []).find(
        (p: any) => p.name === name && (p.category === businessCategory || p.categoryId === businessCategory)
      );
      const sku = prod?.sku?.toLowerCase() || '';
      return name.toLowerCase().includes(q) || sku.includes(q);
    });
  }, [categoryProducts, productSearchQuery, masterDataState.products, businessCategory]);

  const filteredCategoryRawMaterials = useMemo(() => {
    const q = fabricSearchQuery.toLowerCase().trim();
    if (!q) return categoryRawMaterials;
    return categoryRawMaterials.filter((name) => {
      const mat = (masterDataState.materials || []).find((m) => m.name === name);
      const code = mat?.code?.toLowerCase() || '';
      return name.toLowerCase().includes(q) || code.includes(q);
    });
  }, [categoryRawMaterials, fabricSearchQuery, masterDataState.materials]);

  const getMaterialDetail = (fabricName: string) => {
    const fn = fabricName.toLowerCase().trim();
    const foundMat = (masterDataState.materials || []).find((m) => m.name.toLowerCase().trim() === fn);
    if (foundMat) return foundMat;
    const foundRaw = (masterDataState.rawMaterials || []).find((m: any) => m.name.toLowerCase().trim() === fn);
    if (foundRaw) return foundRaw;
    return null;
  };

  const handleSelectBusinessCategory = (cat: BusinessCategory) => {
    setBusinessCategory(cat);
    const prods = (masterDataState.products || []).filter((p: any) => (p.category === cat || p.categoryId === cat) && p.isActive);
    if (prods.length > 0) {
      setProductType(prods[0].name);
      setBasePricePerPcs(prods[0].baseSellingPrice || (cat === 'PERCETAKAN' ? 10000 : 65000));
    }
    if (cat === 'PERCETAKAN') {
      setSelectedFabric('Bahan PVC ID Card Tebal 0.76mm (Standar ATM)');
      setCuttingType('Potong Mesin Standard');
      setApplicationType('Digital Print High-Resolution');
      setButtonType('Tanpa Kancing');
      setSleeveType('SHORT');
      setAccessories([]);
      if (printOrderQty <= 0) setPrintOrderQty(100);
    } else if (cat === 'SUBLIME') {
      setSelectedFabric('Milano Drifit Premium (Anti-UV)');
      setCuttingType('Pola Sublime Poliester');
      setApplicationType('Full Sublimasi High-Res');
      setButtonType('Tanpa Kancing');
      setSleeveType('SHORT');
    } else {
      const mats = (masterDataState.materials || []).filter((m: any) => (!m.categoryId || m.categoryId === 'KONVEKSI') && m.isActive);
      if (mats.length > 0) {
        setSelectedFabric(mats[0].name);
      }
      setCuttingType('Standar');
      setApplicationType('Sablon DTF');
    }
  };

  const currentMasterProduct = useMemo(() => {
    return (masterDataState.products || []).find(
      (p: any) => p.name.toLowerCase() === productType.toLowerCase() && (p.category === businessCategory || p.categoryId === businessCategory)
    );
  }, [masterDataState.products, productType, businessCategory]);

  const handleSelectProduct = (name: string) => {
    setProductType(name);
    const matched = (masterDataState.products || []).find(
      (p: any) => p.name.toLowerCase() === name.toLowerCase() && (p.category === businessCategory || p.categoryId === businessCategory)
    );
    if (matched) {
      if (matched.baseSellingPrice > 0) {
        setBasePricePerPcs(matched.baseSellingPrice);
      }
      if ((matched as any).defaultFabric) {
        setSelectedFabric((matched as any).defaultFabric);
      } else if (matched.supportedFabricsOrMedia && matched.supportedFabricsOrMedia.length > 0) {
        setSelectedFabric(matched.supportedFabricsOrMedia[0]);
      } else if (matched.bom && matched.bom.length > 0) {
        const bomFab = matched.bom.find((b: any) => b.componentType === 'FABRIC');
        if (bomFab) {
          const mMatch = (masterDataState.materials || []).find(
            (m) => m.name.toLowerCase().includes(bomFab.componentName.toLowerCase()) || bomFab.componentName.toLowerCase().includes(m.name.toLowerCase())
          );
          if (mMatch) setSelectedFabric(mMatch.name);
        }
      }
    }

    if (businessCategory === 'PERCETAKAN') {
      const nLower = name.toLowerCase();
      if (nLower.includes('banner') || nLower.includes('spanduk') || nLower.includes('baliho')) {
        setSelectedFabric('Flexi Frontlite 280gsm (Banner Standar)');
        setPrintStandardSize('Spanduk Banner (Meteran P x L)');
        setPrintDimensionType('Custom Meter');
      } else if (nLower.includes('sticker') || nLower.includes('stiker')) {
        setSelectedFabric('Sticker Vinyl Ritrama Glossy / Doff');
        setPrintStandardSize('Sticker A3+ Kiss Cut');
      } else if (nLower.includes('brosur') || nLower.includes('flyer')) {
        setSelectedFabric('Art Paper 150gsm (Brosur Tebal & Kalender)');
        setPrintStandardSize('A4 (21 x 29.7 cm)');
      } else if (nLower.includes('kartu nama')) {
        setSelectedFabric('Art Carton 260gsm (Kartu Nama & Undangan)');
        setPrintStandardSize('Kartu Nama (9 x 5.5 cm) Box');
      } else if (nLower.includes('id card') || nLower.includes('kta') || nLower.includes('e-money')) {
        setSelectedFabric('Bahan PVC ID Card Tebal 0.76mm (Standar ATM)');
        setPrintStandardSize('A4 (21 x 29.7 cm)');
      } else if (nLower.includes('nota') || nLower.includes('kwitansi')) {
        setSelectedFabric('Kertas NCR Carbonless 2 Ply / 3 Ply (Nota & Kwitansi)');
        setPrintStandardSize('Folio / F4 (21.5 x 33 cm)');
      } else if (nLower.includes('paperbag')) {
        setSelectedFabric('Kertas Kraft Coklat Samson 150gsm (Paperbag)');
      } else if (nLower.includes('box') || nLower.includes('packaging')) {
        setSelectedFabric('Kertas Duplex 250gsm / 310gsm (Dus & Box)');
      }
    }
  };

  useEffect(() => {
    const handleSyncVouchers = () => {
      const latest = getStoredVouchers();
      setAvailableVouchers(latest);
      // Jika voucher yang sedang terpasang dinonaktifkan oleh Owner, batalkan secara otomatis
      setAppliedVoucher((current) => {
        if (!current) return null;
        const stillActive = latest.find((v) => v.code === current.code && v.isActive);
        if (!stillActive) {
          if (current.type === 'FREE_SHIPPING') {
            setShippingPaymentMethod('NON_COD');
          }
          setVoucherMsg({
            type: 'error',
            text: `⚠️ Voucher "${current.code}" telah dinonaktifkan oleh Owner di Dashboard dan tidak lagi berlaku.`,
          });
          return null;
        }
        return current;
      });
    };

    window.addEventListener('armey-vouchers-updated', handleSyncVouchers);
    window.addEventListener('storage', handleSyncVouchers);
    return () => {
      window.removeEventListener('armey-vouchers-updated', handleSyncVouchers);
      window.removeEventListener('storage', handleSyncVouchers);
    };
  }, []);

  // Pricing & Timeline
  const [basePricePerPcs, setBasePricePerPcs] = useState<number>(65000);
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [mockupUrl, setMockupUrl] = useState('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80');
  const [designReferenceType, setDesignReferenceType] = useState<'PRICE_ESTIMATE' | 'FIXED_DESIGN'>('PRICE_ESTIMATE');
  const [designPreviewName, setDesignPreviewName] = useState('');

  const [isCompressingMockup, setIsCompressingMockup] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDesignPreviewName(file.name);
      setIsCompressingMockup(true);
      try {
        const compressed = await compressImageClient(file, 1200, 1200, 0.78);
        setMockupUrl(compressed);
      } catch (err) {
        console.warn('Gagal kompresi foto mockup, menggunakan fallback FileReader:', err);
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (ev.target?.result) {
            setMockupUrl(ev.target.result as string);
          }
        };
        reader.readAsDataURL(file);
      } finally {
        setIsCompressingMockup(false);
      }
    }
  };

  // Success State for Immediate PDF Download
  const [savedOrder, setSavedOrder] = useState<MockOrder | null>(null);

  // Matrix Size State (Standar XS s/d 7XL & Opsi Sendiri)
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({
    XS: 0,
    S: 0,
    M: 10,
    L: 10,
    XL: 5,
    XXL: 2,
    '3XL': 0,
    '4XL': 0,
    '5XL': 0,
    '6XL': 0,
    '7XL': 0,
  });

  const [customSizes, setCustomSizes] = useState<string[]>([]);
  const [newCustomSizeInput, setNewCustomSizeInput] = useState('');
  const [showAddCustomSize, setShowAddCustomSize] = useState(false);

  const defaultSizes = useMemo(() => ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL', '7XL'], []);
  const availableSizes = useMemo(() => {
    return [...defaultSizes, ...customSizes.filter((cs) => !defaultSizes.includes(cs))];
  }, [defaultSizes, customSizes]);

  const handleSizeChange = (size: string, val: string) => {
    const num = parseInt(val, 10) || 0;
    setSizeQuantities((prev) => ({
      ...prev,
      [size]: Math.max(0, num),
    }));
  };

  // Aksesoris toggler & adder
  const toggleAccessory = (item: string) => {
    setAccessories((prev) => 
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleAddCustomAccessory = () => {
    const trimmed = customAccessoryInput.trim();
    if (!trimmed) return;
    if (!accessories.includes(trimmed)) {
      setAccessories((prev) => [...prev, trimmed]);
    }
    setCustomAccessoryInput('');
  };

  // Voucher apply logic untuk tim Marketing / Admin
  const handleApplyVoucher = (codeOverride?: string) => {
    const code = (codeOverride || voucherCodeInput).trim().toUpperCase();
    if (!code) {
      setVoucherMsg({ type: 'error', text: 'Masukkan kode voucher terlebih dahulu.' });
      return;
    }

    const currentVouchers = getStoredVouchers();
    const matched = currentVouchers.find((v) => v.code === code);
    if (!matched) {
      setVoucherMsg({
        type: 'error',
        text: `Kode voucher "${code}" tidak valid. Silakan pilih salah satu dari 3 kode resmi AL HIJAZ GARMENT.`,
      });
      return;
    }

    if (!matched.isActive) {
      setVoucherMsg({
        type: 'error',
        text: `⛔ Voucher promo "${matched.code}" (${matched.name}) saat ini sedang DINONAKTIFKAN oleh Owner di Dashboard Eksekutif.`,
      });
      return;
    }

    setAppliedVoucher(matched);
    setVoucherCodeInput(matched.code);

    if (matched.type === 'FREE_SHIPPING') {
      setShippingPaymentMethod('FREE_SHIPPING');
      setVoucherMsg({
        type: 'success',
        text: `🎉 Voucher Gratis Ongkir "${matched.code}" berhasil diterapkan! Biaya pengiriman Rp 0.`,
      });
    } else {
      setVoucherMsg({
        type: 'success',
        text: `🎉 Voucher "${matched.code}" berhasil diterapkan! Diskon ${matched.discountPercent}% telah dipotong dari harga produksi.`,
      });
    }
  };

  const handleRemoveVoucher = () => {
    if (appliedVoucher?.type === 'FREE_SHIPPING') {
      setShippingPaymentMethod('NON_COD');
    }
    setAppliedVoucher(null);
    setVoucherCodeInput('');
    setVoucherMsg(null);
  };

  // Kalkulasi Harga Otomatis Berdasarkan Aturan AL HIJAZ GARMENT (Konveksi, Percetakan & Sublime)
  const calculationResult = useMemo(() => {
    if (businessCategory === 'PERCETAKAN') {
      const qty = Number(printOrderQty) || 0;
      let totalOrderPrice = basePricePerPcs * qty;
      if (printStandardSize.includes('Banner') || printStandardSize.includes('Spanduk') || printDimensionType === 'Custom Meter') {
        const sqMeters = (printWidthMeters || 1) * (printHeightMeters || 1);
        totalOrderPrice = Math.round(basePricePerPcs * sqMeters * qty);
      }
      return {
        totalQty: qty,
        basePricePerPcs,
        sizeSurcharges: [],
        totalSizeSurcharge: 0,
        sleeveType: 'SHORT' as const,
        sleeveSurchargePerPcs: 0,
        totalSleeveSurcharge: 0,
        isMoqApplies: false,
        moqSurchargePerPcs: 0,
        totalMoqSurcharge: 0,
        totalOrderPrice,
        recommendedDpAmount: Math.round(totalOrderPrice * 0.5),
        remainingAmount: Math.round(totalOrderPrice * 0.5),
      };
    }

    const sizesArray = availableSizes.map((size) => ({
      size,
      qty: sizeQuantities[size] || 0,
    }));

    return calculateOrderPrice({
      basePricePerPcs,
      sizes: sizesArray,
      sleeveType,
    });
  }, [
    businessCategory,
    printOrderQty,
    basePricePerPcs,
    printStandardSize,
    printDimensionType,
    printWidthMeters,
    printHeightMeters,
    availableSizes,
    sizeQuantities,
    sleeveType,
  ]);

  // Automated HPP Calculation Engine Terintegrasi
  const liveHppCalculation: HppBreakdownResult = useMemo(() => {
    const qty = calculationResult.totalQty > 0 ? calculationResult.totalQty : 1;
    const printSquareMeters = (printWidthMeters || 1) * (printHeightMeters || 1);
    const activeProdName = productType === 'Opsi Sendiri' ? (customProductType.trim() || 'Produk Custom') : productType;
    const activeMatName = selectedFabric === 'Opsi Sendiri / Bahan Lainnya' ? (customFabric.trim() || 'Bahan Custom') : selectedFabric;

    return calculateDynamicOrderHpp({
      category: businessCategory,
      productName: activeProdName,
      qty,
      fabricOrMediaName: activeMatName,
      cuttingType,
      sewingType: 'INTERNAL',
      printSquareMeters: businessCategory === 'PERCETAKAN' ? printSquareMeters : undefined,
      accessoriesList: accessories,
    }, masterDataState);
  }, [
    businessCategory,
    productType,
    customProductType,
    calculationResult.totalQty,
    selectedFabric,
    customFabric,
    cuttingType,
    printWidthMeters,
    printHeightMeters,
    accessories,
    masterDataState,
  ]);

  // 1. Shipping & Ekspedisi State
  const [shippingPaymentMethod, setShippingPaymentMethod] = useState<ShippingPaymentMethod>('NON_COD');
  const [shippingCourier, setShippingCourier] = useState<CourierOption>('J&T Express');
  const [destinationRegion, setDestinationRegion] = useState<string>('BANDUNG_RAYA');
  const [destinationAddress, setDestinationAddress] = useState<string>('');

  // 2. Kebutuhan Posisi Desain Grafis & Logo Tambahan (Dada Kiri 1 & 2, Dada Kanan 1 & 2, Punggung, Lengan, Kerah)
  const INITIAL_DESIGN_PLACEMENTS: DesignPlacements = {
    chestLeft: { enabled: true, type: 'Bordir Komputer', description: 'Logo dada kiri utama (~8-10 cm)', fileUrl: '', fileName: '' },
    chestLeft2: { enabled: false, type: 'Bordir Komputer', description: 'Logo dada kiri ke-2 / tambahan (~5-8 cm)', fileUrl: '', fileName: '' },
    chestRight: { enabled: false, type: 'Bordir Komputer', description: 'Logo dada kanan utama (~8-10 cm)', fileUrl: '', fileName: '' },
    chestRight2: { enabled: false, type: 'Bordir Komputer', description: 'Logo dada kanan ke-2 / tambahan (~5-8 cm)', fileUrl: '', fileName: '' },
    back: { enabled: true, type: 'Sablon DTF', description: 'Desain punggung belakang (~A3/A4)', fileUrl: '', fileName: '' },
    sleeveLeft: { enabled: false, type: 'Sablon DTF', description: 'Logo lengan kiri (~6-8 cm)', fileUrl: '', fileName: '' },
    sleeveRight: { enabled: false, type: 'Sablon DTF', description: 'Logo lengan kanan / bendera (~6-8 cm)', fileUrl: '', fileName: '' },
    other: { enabled: false, type: 'Bordir Komputer', description: 'Logo kerah / leher / bawah / posisi tambahan', fileUrl: '', fileName: '' },
  };

  const [designPlacements, setDesignPlacements] = useState<DesignPlacements>(INITIAL_DESIGN_PLACEMENTS);

  const updatePlacement = (key: keyof DesignPlacements, updates: Partial<DesignPlacementItem>) => {
    setDesignPlacements((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || { enabled: false, type: 'Sablon DTF' }),
        ...updates,
      }
    }));
  };

  const handlePlacementFileUpload = async (key: keyof DesignPlacements, file?: File) => {
    if (!file) return;
    try {
      const compressed = await compressImageClient(file, 600, 600, 0.75);
      updatePlacement(key, { fileUrl: compressed, fileName: file.name, enabled: true });
    } catch (err) {
      console.warn('Gagal kompresi logo:', err);
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          updatePlacement(key, { fileUrl: e.target.result as string, fileName: file.name, enabled: true });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // 3. Member Size Roster State (9 Kolom Format Excel)
  const [memberRoster, setMemberRoster] = useState<MemberSizeItem[]>([]);
  const [isRosterExpanded, setIsRosterExpanded] = useState<boolean>(false);
  const [pasteModalOpen, setPasteModalOpen] = useState<boolean>(false);
  const [pasteInputText, setPasteInputText] = useState<string>('');

  // DP (Down Payment) Customization State
  const [dpPercent, setDpPercent] = useState<number>(50);
  const [customDpAmount, setCustomDpAmount] = useState<number | null>(null);

  const handleRosterFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Deteksi jika file adalah Excel asli (.xlsx / .xls)
    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      try {
        const XLSX = await import('xlsx');
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

        const items = parseRosterFromMatrix(rows);
        if (items.length > 0) {
          setMemberRoster(items);
          setIsRosterExpanded(true);
          syncRosterToMatrix(items);
          return;
        }
      } catch (err) {
        console.warn('Gagal parse via XLSX, mencoba fallback text parser:', err);
      }
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        const parsed = parseRosterCsv(text);
        if (parsed.length > 0) {
          setMemberRoster(parsed);
          setIsRosterExpanded(true);
          syncRosterToMatrix(parsed);
        } else {
          alert('Format data CSV/Excel tidak terbaca. Pastikan terdapat kolom NAMA dan UKURAN.');
        }
      }
    };
    reader.readAsText(file);
  };

  const syncRosterToMatrix = (items: MemberSizeItem[]) => {
    const counts: Record<string, number> = {
      XS: 0,
      S: 0,
      M: 0,
      L: 0,
      XL: 0,
      XXL: 0,
      '3XL': 0,
      '4XL': 0,
      '5XL': 0,
      '6XL': 0,
      '7XL': 0,
    };
    customSizes.forEach((cs) => {
      counts[cs] = 0;
    });

    const discoveredCustomSizes: string[] = [];

    items.forEach((it) => {
      let u = (it.ukuran || '').trim().toUpperCase();
      if (!u) return;

      if (u === '2XL' || u === 'XXL') u = 'XXL';
      else if (u === '3XL' || u === 'XXXL') u = '3XL';
      else if (u === '4XL' || u === 'XXXXL') u = '4XL';
      else if (u === '5XL' || u === 'XXXXXL') u = '5XL';
      else if (u === '6XL' || u === 'XXXXXXL') u = '6XL';
      else if (u === '7XL' || u === 'XXXXXXXL') u = '7XL';

      if (counts[u] !== undefined) {
        counts[u]++;
      } else {
        counts[u] = 1;
        if (!defaultSizes.includes(u) && !customSizes.includes(u) && !discoveredCustomSizes.includes(u)) {
          discoveredCustomSizes.push(u);
        }
      }
    });

    if (discoveredCustomSizes.length > 0) {
      setCustomSizes((prev) => [...prev, ...discoveredCustomSizes]);
    }

    setSizeQuantities((prev) => ({
      ...prev,
      ...counts,
    }));
  };

  const handleProcessPasteData = () => {
    if (!pasteInputText.trim()) return;
    const parsed = parseRosterCsv(pasteInputText);
    if (parsed.length > 0) {
      setMemberRoster(parsed);
      setIsRosterExpanded(true);
      syncRosterToMatrix(parsed);
      setPasteModalOpen(false);
      setPasteInputText('');
    } else {
      alert('Data tidak terbaca. Pastikan format tabel memiliki kolom NAMA dan UKURAN.');
    }
  };

  // Estimasi Berat Barang Otomatis (Kaos/Jersey/Rompi 4 pcs = 1 kg, Jaket/Kemeja/Jas 3 pcs = 1 kg)
  const estimatedWeight = useMemo(() => {
    const activeProd = productType === 'Opsi Sendiri' ? customProductType : productType;
    return calculateEstimatedWeight(activeProd, calculationResult.totalQty);
  }, [productType, customProductType, calculationResult.totalQty]);

  // Estimasi Ongkos Kirim Seluruh Indonesia
  const shippingCalculation = useMemo(() => {
    return calculateShippingCost(shippingCourier, destinationRegion, estimatedWeight.weightKg);
  }, [shippingCourier, destinationRegion, estimatedWeight.weightKg]);

  // Kalkulasi Diskon Promo, DP Kustom & Ongkir Otomatis (Include Multi-Item Queued Products)
  const pricingWithDiscount = useMemo(() => {
    const queuedSubtotal = queuedItems.reduce((acc, it) => acc + (it.subtotal || 0), 0);
    const rawTotal = calculationResult.totalOrderPrice + queuedSubtotal;
    let voucherDiscount = 0;
    if (appliedVoucher && appliedVoucher.type === 'PERCENT_DISCOUNT') {
      voucherDiscount = Math.round(rawTotal * ((appliedVoucher.discountPercent || 0) / 100));
    }
    const discountAmount = voucherDiscount + (manualDiscountAmount || 0);
    const productPriceAfterDiscount = Math.max(0, rawTotal - discountAmount);

    const isFreeShipping = shippingPaymentMethod === 'FREE_SHIPPING' || appliedVoucher?.type === 'FREE_SHIPPING';

    const effectiveShippingCost = isFreeShipping
      ? 0
      : (shippingPaymentMethod === 'NON_COD' ? shippingCalculation.totalCost : 0);

    const finalTotalPrice = productPriceAfterDiscount + effectiveShippingCost;
    
    // Fleksibel DP: Bisa di bawah 50% (misal 20%, 30%, 40%) atau kustom nominal Rp
    const effectiveDpAmount = customDpAmount !== null
      ? customDpAmount
      : Math.round(finalTotalPrice * (dpPercent / 100));
    const remainingAmount = Math.max(0, finalTotalPrice - effectiveDpAmount);

    return {
      rawTotal,
      discountAmount,
      productPriceAfterDiscount,
      finalTotalPrice,
      recommendedDpAmount: effectiveDpAmount,
      remainingAmount,
      shippingCost: isFreeShipping ? 0 : shippingCalculation.totalCost,
    };
  }, [calculationResult.totalOrderPrice, queuedItems, appliedVoucher, shippingPaymentMethod, shippingCalculation.totalCost, dpPercent, customDpAmount, manualDiscountAmount]);

  // Handler: Tambahkan produk saat ini ke antrean multi-item invoice
  const handleAddCurrentProductToQueue = () => {
    if (calculationResult.totalQty === 0) {
      alert(businessCategory === 'PERCETAKAN' ? 'Mohon masukkan jumlah Qty pesanan cetak (minimal 1).' : 'Mohon masukkan minimal 1 pcs ukuran baju untuk produk ini terlebih dahulu.');
      return;
    }

    const finalProductType = productType === 'Opsi Sendiri' ? (customProductType.trim() || 'Pakaian Custom') : productType;
    const finalFabric = selectedFabric === 'Opsi Sendiri / Bahan Lainnya' ? (customFabric.trim() || 'Bahan Custom') : selectedFabric;
    const finalCutting = cuttingType === 'Opsi Sendiri' ? (customCutting.trim() || 'Custom') : cuttingType;
    const finalButton = buttonType === 'Opsi Sendiri' ? (customButton.trim() || 'Custom') : buttonType;
    const finalApplication = applicationType === 'Lainnya / Opsi Sendiri' ? (customApplication.trim() || 'Custom') : applicationType;

    let sizesFormatted = availableSizes
      .filter((s) => (sizeQuantities[s] || 0) > 0)
      .map((size) => ({
        size,
        qty: sizeQuantities[size],
        surcharge: calculationResult.sizeSurcharges.find((item) => item.size === size)?.unitSurcharge || 0,
      }));

    if (businessCategory === 'PERCETAKAN') {
      sizesFormatted = [
        {
          size: printStandardSize || 'All Size',
          qty: calculationResult.totalQty,
          surcharge: 0,
        }
      ];
    }

    const newItem: OrderItem = {
      id: `item-${Date.now()}-${queuedItems.length + 1}`,
      businessCategory,
      productType: finalProductType,
      fabricType: finalFabric,
      fabricColor,
      sleeveType: businessCategory === 'PERCETAKAN' ? 'SHORT' : sleeveType,
      applicationType: businessCategory === 'PERCETAKAN' ? 'Digital Print High-Resolution' : finalApplication,
      cuttingType: businessCategory === 'PERCETAKAN' ? 'Potong Mesin Standard' : finalCutting,
      buttonType: businessCategory === 'PERCETAKAN' ? 'Tanpa Kancing' : finalButton,
      accessories: businessCategory === 'PERCETAKAN' ? undefined : (accessories.length > 0 ? accessories : undefined),
      sizes: sizesFormatted,
      totalQty: calculationResult.totalQty,
      basePricePerPcs,
      moqSurchargePerPcs: calculationResult.moqSurchargePerPcs,
      subtotal: calculationResult.totalOrderPrice,
      estimatedHppPerUnit: liveHppCalculation.estimatedHppPerUnit,
      totalEstimatedHpp: liveHppCalculation.totalEstimatedHpp,
      mockupUrl: mockupUrl || undefined,
      designPlacements: JSON.parse(JSON.stringify(designPlacements)),
      memberRoster: businessCategory === 'PERCETAKAN' ? undefined : (memberRoster.length > 0 ? [...memberRoster] : undefined),
      printSpecs: businessCategory === 'PERCETAKAN' ? {
        standardSize: printStandardSize,
        widthMeters: printWidthMeters,
        heightMeters: printHeightMeters,
        finishing: printFinishing,
        sides: printSides,
      } : undefined,
      sublimeSpecs: businessCategory === 'SUBLIME' ? {
        area: sublimeArea,
        edgeFinishing: sublimeEdgeFinishing,
        lanyardAccessory: sublimeLanyardAccessory,
      } : undefined,
    };

    if (editingItemIndex !== null && editingItemIndex < queuedItems.length) {
      const updated = [...queuedItems];
      updated[editingItemIndex] = newItem;
      setQueuedItems(updated);
      setEditingItemIndex(null);
      alert(`✅ Perubahan pada Item #${editingItemIndex + 1} (${finalProductType}) berhasil diperbarui!`);
    } else {
      setQueuedItems((prev) => [...prev, newItem]);
      alert(`✅ Produk "${finalProductType}" (${calculationResult.totalQty} ${businessCategory === 'PERCETAKAN' ? printUnit : 'pcs'}) berhasil masuk SPK! Silakan input produk ke-2 / ke-3.`);
    }

    // Reset untuk produk berikutnya agar item baru tidak tercampur dengan mockup/logo item sebelumnya
    setSizeQuantities({ XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0, '3XL': 0, '4XL': 0, '5XL': 0, '6XL': 0, '7XL': 0 });
    setMemberRoster([]);
    setDesignPreviewName('');
    setMockupUrl('');
    setDesignPlacements(JSON.parse(JSON.stringify(INITIAL_DESIGN_PLACEMENTS)));
  };

  const handleEditQueuedItem = (index: number) => {
    const it = queuedItems[index];
    if (!it) return;
    setEditingItemIndex(index);
    if (it.businessCategory) {
      setBusinessCategory(it.businessCategory as BusinessCategory);
    }
    setProductType(it.productType);
    setSelectedFabric(it.fabricType);
    setFabricColor(it.fabricColor || 'Hitam Reaktif');
    setSleeveType(it.sleeveType || 'SHORT');
    setCuttingType(it.cuttingType || 'Standar');
    setButtonType(it.buttonType || 'Tanpa Kancing');
    setApplicationType(it.applicationType || 'Sablon DTF');
    setBasePricePerPcs(it.basePricePerPcs || 65000);
    if (it.businessCategory === 'PERCETAKAN') {
      setPrintOrderQty(it.totalQty || 100);
    }
    if (it.printSpecs) {
      if (it.printSpecs.standardSize) setPrintStandardSize(it.printSpecs.standardSize);
      if (it.printSpecs.widthMeters) setPrintWidthMeters(it.printSpecs.widthMeters);
      if (it.printSpecs.heightMeters) setPrintHeightMeters(it.printSpecs.heightMeters);
      if (it.printSpecs.finishing) setPrintFinishing(it.printSpecs.finishing);
      if (it.printSpecs.sides) setPrintSides(it.printSpecs.sides);
    }
    if (it.sublimeSpecs) {
      if (it.sublimeSpecs.area) setSublimeArea(it.sublimeSpecs.area);
      if (it.sublimeSpecs.edgeFinishing) setSublimeEdgeFinishing(it.sublimeSpecs.edgeFinishing);
      if (it.sublimeSpecs.lanyardAccessory) setSublimeLanyardAccessory(it.sublimeSpecs.lanyardAccessory);
    }
    setMockupUrl(it.mockupUrl || '');
    setDesignPlacements(it.designPlacements ? JSON.parse(JSON.stringify(it.designPlacements)) : JSON.parse(JSON.stringify(INITIAL_DESIGN_PLACEMENTS)));
    setAccessories(it.accessories || []);
    setMemberRoster(it.memberRoster && it.memberRoster.length > 0 ? sortMemberRoster([...it.memberRoster]) : []);
    const szMap: Record<string, number> = { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0, '3XL': 0, '4XL': 0, '5XL': 0, '6XL': 0, '7XL': 0 };
    (it.sizes || []).forEach((s) => {
      szMap[s.size] = s.qty;
      if (!defaultSizes.includes(s.size) && !customSizes.includes(s.size)) {
        setCustomSizes((prev) => [...prev, s.size]);
      }
    });
    setSizeQuantities(szMap);
  };

  const handleRemoveQueuedItem = (index: number) => {
    setQueuedItems((prev) => prev.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  const handleCloseModal = () => {
    setSavedOrder(null);
    setQueuedItems([]);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingOrder) return;
    setIsSubmittingOrder(true);

    // Gabungkan queuedItems + produk saat ini (jika kuantiti > 0)
    let allItems: OrderItem[] = [...queuedItems];

    if (calculationResult.totalQty > 0) {
      const finalProductType = productType === 'Opsi Sendiri' ? (customProductType.trim() || 'Pakaian Custom') : productType;
      const finalFabric = selectedFabric === 'Opsi Sendiri / Bahan Lainnya' ? (customFabric.trim() || 'Bahan Custom') : selectedFabric;
      const finalCutting = cuttingType === 'Opsi Sendiri' ? (customCutting.trim() || 'Custom') : cuttingType;
      const finalButton = buttonType === 'Opsi Sendiri' ? (customButton.trim() || 'Custom') : buttonType;
      const finalApplication = applicationType === 'Lainnya / Opsi Sendiri' ? (customApplication.trim() || 'Custom') : applicationType;

      let sizesFormatted = availableSizes
        .filter((s) => (sizeQuantities[s] || 0) > 0)
        .map((size) => ({
          size,
          qty: sizeQuantities[size],
          surcharge: calculationResult.sizeSurcharges.find((item) => item.size === size)?.unitSurcharge || 0,
        }));

      if (businessCategory === 'PERCETAKAN') {
        sizesFormatted = [
          {
            size: printStandardSize || 'All Size',
            qty: calculationResult.totalQty,
            surcharge: 0,
          }
        ];
      }

      allItems.push({
        id: `item-${Date.now()}-${allItems.length + 1}`,
        businessCategory,
        productType: finalProductType,
        fabricType: finalFabric,
        fabricColor,
        sleeveType: businessCategory === 'PERCETAKAN' ? 'SHORT' : sleeveType,
        applicationType: businessCategory === 'PERCETAKAN' ? 'Digital Print High-Resolution' : finalApplication,
        cuttingType: businessCategory === 'PERCETAKAN' ? 'Potong Mesin Standard' : finalCutting,
        buttonType: businessCategory === 'PERCETAKAN' ? 'Tanpa Kancing' : finalButton,
        accessories: businessCategory === 'PERCETAKAN' ? undefined : (accessories.length > 0 ? accessories : undefined),
        sizes: sizesFormatted,
        totalQty: calculationResult.totalQty,
        basePricePerPcs,
        moqSurchargePerPcs: calculationResult.moqSurchargePerPcs,
        subtotal: calculationResult.totalOrderPrice,
        mockupUrl: mockupUrl || undefined,
        designPlacements: JSON.parse(JSON.stringify(designPlacements)),
        memberRoster: businessCategory === 'PERCETAKAN' ? undefined : (memberRoster.length > 0 ? [...memberRoster] : undefined),
        printSpecs: businessCategory === 'PERCETAKAN' ? {
          standardSize: printStandardSize,
          widthMeters: printWidthMeters,
          heightMeters: printHeightMeters,
          finishing: printFinishing,
          sides: printSides,
        } : undefined,
        sublimeSpecs: businessCategory === 'SUBLIME' ? {
          area: sublimeArea,
          edgeFinishing: sublimeEdgeFinishing,
          lanyardAccessory: sublimeLanyardAccessory,
        } : undefined,
      });
    }

    if (allItems.length === 0) {
      alert(businessCategory === 'PERCETAKAN' ? 'Mohon masukkan jumlah Qty pesanan cetak (minimal 1).' : 'Mohon masukkan minimal 1 pcs ukuran pakaian.');
      setIsSubmittingOrder(false);
      return;
    }

    // Agregasi seluruh data nama & ukuran anggota (dari seluruh item dan state saat ini)
    const aggregatedRoster: MemberSizeItem[] = [];
    allItems.forEach((it) => {
      if (it.memberRoster && it.memberRoster.length > 0) {
        aggregatedRoster.push(...it.memberRoster);
      }
    });
    if (memberRoster && memberRoster.length > 0 && aggregatedRoster.length === 0) {
      aggregatedRoster.push(...memberRoster);
    }

    const ordersSource = existingOrders && existingOrders.length > 0 ? existingOrders : existingOrderCount + 1;
    const newSpk = generateSpkNumber(ordersSource);
    const newQto = generateQuotationNumber(ordersSource);

    const combinedTotalQty = allItems.reduce((acc, it) => acc + (it.totalQty || it.quantity || 0), 0);
    const combinedProductType = allItems.length === 1 
      ? allItems[0].productType 
      : `${allItems.map((i) => i.productType).join(' + ')} (${allItems.length} Produk)`;

    // Gabungkan sizes untuk representasi top-level
    const combinedSizesMap: Record<string, { qty: number; surcharge: number }> = {};
    allItems.forEach((it) => {
      (it.sizes || []).forEach((s) => {
        if (!combinedSizesMap[s.size]) {
          combinedSizesMap[s.size] = { qty: 0, surcharge: s.surcharge || 0 };
        }
        combinedSizesMap[s.size].qty += s.qty;
      });
    });

    const combinedSizes = Object.entries(combinedSizesMap).map(([size, data]) => ({
      size,
      qty: data.qty,
      surcharge: data.surcharge,
    }));

    const finalProductType = productType === 'Opsi Sendiri' ? (customProductType.trim() || 'Pakaian Custom') : productType;
    const finalFabric = selectedFabric === 'Opsi Sendiri / Bahan Lainnya' ? (customFabric.trim() || 'Bahan Custom') : selectedFabric;
    const finalCutting = cuttingType === 'Opsi Sendiri' ? (customCutting.trim() || 'Custom') : cuttingType;
    const finalButton = buttonType === 'Opsi Sendiri' ? (customButton.trim() || 'Custom') : buttonType;
    const finalApplication = applicationType === 'Lainnya / Opsi Sendiri' ? (customApplication.trim() || 'Custom') : applicationType;

    const initialPhotos: ProductionPhotoProof[] = [];
    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    // Tambahkan foto mockup per item ke initialPhotos agar progress photo menyimpan seluruh item
    allItems.forEach((it, itIdx) => {
      const itMockup = it.mockupUrl;
      if (itMockup) {
        initialPhotos.push({
          id: `photo-mockup-${Date.now()}-${itIdx + 1}`,
          stage: 'WAITING_DESIGN',
          stageLabel: '2. Proses Desain Mockup',
          caption: `Visual Mockup Desain (Item #${itIdx + 1}): ${it.productType} (${it.fabricColor || 'Standar'})`,
          photoUrl: itMockup,
          operatorName: 'Fariz Arsy (Desain Grafis)',
          timestamp: formattedTimestamp,
        });
      }
    });

    if (mockupUrl && !allItems.some((i) => i.mockupUrl === mockupUrl)) {
      initialPhotos.push({
        id: `photo-mockup-${Date.now()}`,
        stage: 'WAITING_DESIGN',
        stageLabel: '2. Proses Desain Mockup',
        caption: `Visual Mockup Desain: ${combinedProductType} (${allItems[0]?.fabricColor || fabricColor})`,
        photoUrl: mockupUrl,
        operatorName: 'Fariz Arsy (Desain Grafis)',
        timestamp: formattedTimestamp,
      });
    }

    // Catatan: Foto bukti DP TIDAK disi foto dummy/bawaan agar staf wajib unggah bukti riil transfer / mutasi bank saat estafet DP

    const newOrder: MockOrder = {
      id: `ord-${Date.now()}`,
      spkNumber: newSpk,
      quotationNumber: newQto,
      customerName,
      customerPhone,
      organization,
      productType: combinedProductType,
      fabricType: allItems[0]?.fabricType || finalFabric,
      fabricColor: allItems[0]?.fabricColor || fabricColor,
      sleeveType: allItems[0]?.sleeveType || sleeveType,
      applicationType: allItems[0]?.applicationType || finalApplication,
      cuttingType: finalCutting,
      buttonType: finalButton,
      accessories: accessories.length > 0 ? accessories : undefined,
      orderSource,
      salesPerson: salesPerson || (officialEmployees[0]?.fullName ? `${officialEmployees[0].fullName} (${officialEmployees[0].position || officialEmployees[0].division})` : 'Tim Sales AL HIJAZ'),
      voucherCode: appliedVoucher ? appliedVoucher.code : undefined,
      discountAmount: pricingWithDiscount.discountAmount > 0 ? pricingWithDiscount.discountAmount : undefined,
      primaryColorCode: primaryColorCode.trim() || undefined,
      comboColorCode1: comboColorCode1.trim() || undefined,
      comboColorCode2: comboColorCode2.trim() || undefined,
      comboColorCode3: comboColorCode3.trim() || undefined,
      liningColor: liningColor.trim() || undefined,
      sizes: combinedSizes,
      totalQty: combinedTotalQty,
      basePricePerPcs,
      moqSurchargePerPcs: calculationResult.moqSurchargePerPcs,
      totalPrice: pricingWithDiscount.finalTotalPrice,
      dpAmount: pricingWithDiscount.recommendedDpAmount,
      remainingAmount: pricingWithDiscount.remainingAmount,
      paymentStatus: 'UNPAID',
      productionStatus: 'WAITING_DP',
      designStatus: 'DRAFT',
      mockupUrl: allItems[0]?.mockupUrl || mockupUrl,
      designReferenceType,
      deadline: deadline || new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
      notes,
      shippingPaymentMethod,
      shippingCourier,
      destinationRegion,
      destinationAddress: destinationAddress.trim() || undefined,
      estimatedWeightKg: estimatedWeight.weightKg,
      shippingCost: shippingPaymentMethod === 'FREE_SHIPPING' ? 0 : shippingCalculation.totalCost,
      designPlacements: allItems[0]?.designPlacements || designPlacements,
      memberRoster: aggregatedRoster.length > 0 ? aggregatedRoster : undefined,
      items: allItems,
      businessCategory,
      estimatedHppPerUnit: liveHppCalculation.estimatedHppPerUnit,
      totalEstimatedHpp: liveHppCalculation.totalEstimatedHpp,
      estimatedGrossProfit: Math.max(0, pricingWithDiscount.productPriceAfterDiscount - liveHppCalculation.totalEstimatedHpp),
      grossMarginPct: pricingWithDiscount.productPriceAfterDiscount > 0 
        ? Math.round((Math.max(0, pricingWithDiscount.productPriceAfterDiscount - liveHppCalculation.totalEstimatedHpp) / pricingWithDiscount.productPriceAfterDiscount) * 100) 
        : 0,
      printSpecs: businessCategory === 'PERCETAKAN' ? {
        standardSize: printStandardSize,
        widthMeters: printWidthMeters,
        heightMeters: printHeightMeters,
        finishing: printFinishing,
        sides: printSides,
      } : undefined,
      sublimeSpecs: businessCategory === 'SUBLIME' ? {
        area: sublimeArea,
        edgeFinishing: sublimeEdgeFinishing,
        lanyardAccessory: sublimeLanyardAccessory,
      } : undefined,
      orderDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      progressPhotos: initialPhotos,
      productionPhotos: initialPhotos,
      // Data Khusus Reseller Dropship (Jika diisi dari Portal Reseller)
      isResellerOrder: !!resellerContext?.isResellerOrder,
      resellerId: resellerContext?.resellerId,
      resellerName: resellerContext?.resellerName,
      resellerPhone: resellerContext?.resellerPhone,
      dropshipSenderName: resellerContext?.storeName || resellerContext?.resellerName,
      dropshipSenderPhone: resellerContext?.resellerPhone,
      resellerTier: resellerContext?.resellerTier,
      resellerDiscountApplied: (resellerContext?.discountPerPcs && combinedTotalQty) 
        ? (resellerContext.discountPerPcs * combinedTotalQty) 
        : undefined,
    };

    // Auto-Sync / Auto-Save Pelanggan ke Master Data CRM (Poin 3)
    if (autoSaveCustomerToMaster && customerPhone.replace(/\D/g, '').length >= 8) {
      try {
        const cleanPhone = customerPhone.replace(/\D/g, '');
        const currentCustomers = masterDataState.customers || [];
        const existingCustIndex = currentCustomers.findIndex(
          (c) => (c.whatsapp || '').replace(/\D/g, '') === cleanPhone
        );

        let updatedCustomers: MasterCustomer[];

        if (existingCustIndex === -1) {
          const newCustRecord: MasterCustomer = {
            id: `cust-${Date.now()}`,
            code: `CUST-${String(currentCustomers.length + 1).padStart(3, '0')}`,
            fullName: customerName.trim(),
            customerType: organization ? 'INSTANSI' : 'PERORANGAN',
            organization: organization.trim() || undefined,
            whatsapp: customerPhone.trim(),
            shippingAddress: destinationAddress.trim() || destinationRegion || 'Alamat Utama',
            expeditionPreference: shippingCourier,
            totalOrdersCount: 1,
            outstandingReceivable: pricingWithDiscount.remainingAmount || 0,
            isActive: true,
            updatedAt: new Date().toISOString(),
          };
          updatedCustomers = [newCustRecord, ...currentCustomers];
        } else {
          updatedCustomers = currentCustomers.map((c, idx) => {
            if (idx !== existingCustIndex) return c;
            return {
              ...c,
              fullName: customerName.trim() || c.fullName,
              organization: organization.trim() || c.organization,
              shippingAddress: destinationAddress.trim() || c.shippingAddress,
              expeditionPreference: shippingCourier || c.expeditionPreference,
              totalOrdersCount: (c.totalOrdersCount || 0) + 1,
              outstandingReceivable: (c.outstandingReceivable || 0) + (pricingWithDiscount.remainingAmount || 0),
              updatedAt: new Date().toISOString(),
            };
          });
        }

        const updatedMaster = {
          ...masterDataState,
          customers: updatedCustomers,
        };
        setMasterDataState(updatedMaster);
        saveStoredMasterData(updatedMaster);
        saveMasterDataToServer(updatedMaster).catch(() => {});
      } catch (err) {
        console.warn('Gagal auto-sync master customer:', err);
      }
    }

    // 1. Sinkronisasi Permanen ke LocalStorage (Tab ERP Utama & Antrean Bersama)
    if (typeof window !== 'undefined') {
      try {
        const deletedRaw = localStorage.getItem('armey_deleted_order_ids');
        if (deletedRaw) {
          const parsedDel: string[] = JSON.parse(deletedRaw);
          const oId = (newOrder.id || '').toLowerCase().trim();
          const oSpk = (newOrder.spkNumber || '').toLowerCase().trim();
          const cleanDel = parsedDel.filter((d) => {
            const dl = String(d).toLowerCase().trim();
            return dl !== oId && dl !== oSpk;
          });
          localStorage.setItem('armey_deleted_order_ids', JSON.stringify(cleanDel));
        }

        const stored = localStorage.getItem('armey_client_submitted_orders');
        const list: MockOrder[] = stored ? JSON.parse(stored) : [];
        const exists = list.some((o) => o.id === newOrder.id || o.spkNumber === newOrder.spkNumber);
        if (!exists) {
          list.unshift(newOrder);
          localStorage.setItem('armey_client_submitted_orders', JSON.stringify(list.slice(0, 50)));
        }

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
        window.dispatchEvent(new CustomEvent('armey_mobile_order_notification', {
          detail: {
            title: newOrder.isResellerOrder 
              ? `Order Reseller [${newOrder.dropshipSenderName || newOrder.resellerName || 'Mitra'}]: ${newOrder.spkNumber}! 🚀`
              : `Order Baru: ${newOrder.spkNumber}! 🎉`,
            message: `${newOrder.customerName} - ${newOrder.productType} (${newOrder.totalQty} Pcs)`,
            badge: 'ORDER BARU',
            orderId: newOrder.id,
          }
        }));
      } catch (err) {
        console.warn('LocalStorage order sync error:', err);
      }
    }

    // 2. Kirim Langsung ke Database Server ERP AL HIJAZ (/api/orders & /api/orders/sync-batch)
    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder),
      }).catch(() => null);

      await fetch('/api/orders/sync-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([newOrder]),
      }).catch(() => null);
    } catch (apiErr) {
      console.warn('API sync warning:', apiErr);
    }

    // 3. Callback ke parent (Action / State)
    try {
      await Promise.resolve(onSaveOrder(newOrder));
    } catch (cbErr) {
      console.warn('onSaveOrder callback error:', cbErr);
    }

    setSavedOrder(newOrder);
    setIsSubmittingOrder(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-100 my-8 overflow-hidden">
        {/* Modal Header (Al Hijaz Dark Espresso + Terracotta) */}
        <div className="flex items-center justify-between bg-gradient-to-r from-[#2A1810] via-[#341E14] to-[#2A1810] border-b border-[#4A2B1D] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Calculator className="h-5 w-5 text-orange-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold tracking-tight">
                  {savedOrder ? 'Pesanan Berhasil Disimpan!' : 'Input Order & Quotation Baru'}
                </h2>
                {resellerContext && (
                  <span className="text-[10px] bg-white/20 text-white font-bold px-2 py-0.5 rounded-full border border-white/30">
                    Dropship: {resellerContext.storeName || resellerContext.resellerName}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#D6C7BE]">
                {savedOrder 
                  ? 'Silakan unduh atau cetak dokumen Invoice DP & SPK dalam format A4' 
                  : 'AL HIJAZ GARMENT • Kalkulasi Harga Otomatis & SPK Generator'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTrackingModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-bold text-white transition-all shadow-sm active:scale-95 cursor-pointer"
              title="Buka Live Tracking Order (Sama Persis Halaman Tracking)"
            >
              <Truck className="h-3.5 w-3.5 text-orange-300" />
              <span className="hidden sm:inline">Tracking Order</span>
              <span className="sm:hidden">Tracking</span>
            </button>
            <button
              onClick={handleCloseModal}
              className="rounded-lg p-1.5 text-[#D6C7BE] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* JIKA PESANAN SUDAH DISIMPAN: TAMPILKAN LAYAR DOWNLOAD INVOICE & SPK FORMAT A4 */}
        {savedOrder ? (
          <div className="p-8 space-y-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto shadow-sm">
              <CheckCircle className="h-10 w-10" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold mb-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Otomatis Terkoneksi ke Sistem ERP & Antrean Workshop AL HIJAZ</span>
              </div>
              <h3 className="text-xl font-black text-slate-900">
                Pesanan {savedOrder.spkNumber} Berhasil Diterbitkan!
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Customer: <b>{savedOrder.customerName}</b> ({savedOrder.organization || 'Pribadi'}) • Total Qty: <b>{savedOrder.totalQty} Pcs</b> • DP: <b>{formatRupiah(savedOrder.dpAmount)}</b>
              </p>
              {savedOrder.voucherCode && (
                <span className="inline-flex items-center gap-1 mt-2 rounded-full bg-emerald-100 text-emerald-800 px-3 py-0.5 text-xs font-bold">
                  <Percent className="h-3 w-3" />
                  Voucher {savedOrder.voucherCode} Aktif (Hemat {formatRupiah(savedOrder.discountAmount || 0)})
                </span>
              )}
            </div>

            {/* Tombol Pilihan Download A4 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto pt-2">
              {/* Download Invoice DP */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 text-left space-y-3 shadow-sm hover:border-orange-300 transition-all">
                <div className="flex items-center gap-2.5 text-slate-900">
                  <div className="p-2 rounded-xl bg-orange-600 text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Invoice DP (Format A4)</h4>
                    <span className="text-[10px] text-orange-600 font-semibold">Khusus Klien & Keuangan</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">
                  Dokumen resmi tagihan DP 50% lengkap dengan rincian harga, voucher diskon, matrix ukuran, nomor rekening BCA CV AL HIJAZ GARMENT INDONESIA, dan QR Code pelacakan.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (onDownloadInvoice) onDownloadInvoice(savedOrder);
                    handleCloseModal();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-xs font-bold text-white hover:bg-orange-700 shadow-sm"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Download Invoice (A4)</span>
                </button>
              </div>

              {/* Download SPK Produksi */}
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/50 p-5 text-left space-y-3 shadow-sm hover:border-amber-400 transition-all">
                <div className="flex items-center gap-2.5 text-amber-950">
                  <div className="p-2 rounded-xl bg-amber-500 text-slate-950">
                    <FileCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">SPK Produksi (Format A4)</h4>
                    <span className="text-[10px] text-amber-800 font-semibold">Khusus Workshop / Lantai Produksi</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">
                  Surat Perintah Kerja untuk tukang potong & jahit dengan spesifikasi cutingan, kancing, aksesoris, visual mockup besar, dan checklist pengerjaan.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (onDownloadSpk) onDownloadSpk(savedOrder);
                    handleCloseModal();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-600 shadow-md shadow-amber-500/20"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Download SPK (A4)</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3">
              {/* Tombol Bagikan Invoice ke WhatsApp Konsumen (Direct WhatsApp Web/App) */}
              <button
                type="button"
                onClick={() => {
                  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.alhijaz-management-system.com';
                  const trackingUrl = `${origin}/track/${savedOrder.spkNumber || savedOrder.id}`;
                  const msg = `Halo Kak *${savedOrder.customerName}*! 👋\n\nTerima kasih telah mempercayakan pemesanan seragam & pakaian custom kepada *CV AL HIJAZ GARMENT INDONESIA GLOBAL GROUP*.\n\nPesanan Kakak telah kami catat dengan rincian:\n📋 *No. SPK*: ${savedOrder.spkNumber}\n👕 *Produk*: ${savedOrder.productType} (${savedOrder.totalQty} Pcs)\n💰 *Total Pesanan*: ${formatRupiah(savedOrder.totalPrice)}\n💵 *DP (Down Payment)*: ${formatRupiah(savedOrder.dpAmount)}\n\n🔍 Lacak progres pengerjaan & unduh Invoice resmi format A4 di sini:\n🔗 ${trackingUrl}\n\nMohon konfirmasi setelah melakukan transfer DP ke rekening resmi BCA AL HIJAZ: *8090407105* (a/n Ardiansyah Saputra).\n\nTerima kasih! ✨\n*AL HIJAZ GARMENT PRODUCTION*`;

                  // Buka WhatsApp Web / App secara langsung (WA Gateway resmi dimulai saat Tim Desain meminta ACC)
                  const url = `https://wa.me/${savedOrder.customerPhone.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(msg)}`;
                  window.open(url, '_blank');
                }}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95"
                title="Buka Chat WhatsApp untuk Kirim Tagihan DP & Link SPK Manual"
              >
                <Send className="h-4 w-4" />
                <span>📲 Hubungi WhatsApp Konsumen</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTrackingModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-300 text-orange-800 px-5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
              >
                <Truck className="h-4 w-4 text-orange-600" />
                <span>🔍 Lacak Pesanan Ini (Live Tracking)</span>
              </button>

              <a
                href={`/track/${savedOrder.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 px-3.5 py-2 text-xs font-semibold transition-all shadow-xs"
                title="Buka Halaman Tracking di Tab Baru"
              >
                <span>Buka Tab Baru</span>
                <ExternalLink className="h-3 w-3" />
              </a>

              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-xl border border-slate-300 px-6 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
              >
                Tutup & Lanjutkan ke Dashboard
              </button>
            </div>
          </div>
        ) : (
          /* FORM INPUT ORDER SEBELUM DISIMPAN */
          <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Banner Mode Dropship Reseller (Jika dibuka dari Portal Reseller) */}
            {resellerContext && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/40 to-white border border-amber-200/90 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0 shadow-xs">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-extrabold text-amber-950 block">SPK Dropship White-Label Aktif</span>
                    <span className="text-[11px] text-amber-900/80 block">
                      Paket dikirim atas nama toko: <b>{resellerContext.storeName || resellerContext.resellerName}</b> ({resellerContext.resellerPhone}) &bull; Bebas atribut AL HIJAZ
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-black bg-amber-200/80 text-amber-950 px-2.5 py-0.5 rounded-full uppercase">
                    Level {resellerContext.resellerTier || 'MITRA'}
                  </span>
                  {resellerContext.discountPerPcs ? (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                      Diskon -{formatRupiah(resellerContext.discountPerPcs)}/pcs
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            {/* Section 1: Customer Data & Sumber Order */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#2A1810] text-white text-xs font-bold shadow-2xs">
                    1
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Identitas Pelanggan &amp; Sumber Order
                  </h3>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                  <input
                    type="checkbox"
                    checked={autoSaveCustomerToMaster}
                    onChange={(e) => setAutoSaveCustomerToMaster(e.target.checked)}
                    className="rounded border-slate-300 text-orange-600 focus:ring-orange-500 accent-[#C7603E] h-3.5 w-3.5 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700">Auto-Save ke CRM</span>
                </label>
              </div>

              <div className={`grid grid-cols-1 sm:grid-cols-2 ${resellerContext ? 'lg:grid-cols-9' : 'lg:grid-cols-12'} gap-3 items-start`}>
                <div className="relative lg:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 whitespace-nowrap">
                    Nama Pemesan *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    data-1p-ignore="true"
                    data-lpignore="true"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Hendra Wijaya"
                    className="h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
                  />
                </div>

                <div className="relative lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 whitespace-nowrap">
                    No. WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    data-1p-ignore="true"
                    data-lpignore="true"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="08123456789"
                    className="h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 whitespace-nowrap">
                    Brand / Instansi
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    data-1p-ignore="true"
                    data-lpignore="true"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Contoh: Distro / BEM"
                    className="h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
                  />
                </div>

                {/* Sumber Order */}
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 whitespace-nowrap">
                    Sumber Order *
                  </label>
                  <select
                    value={orderSource}
                    onChange={(e) => setOrderSource(e.target.value)}
                    className="h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 truncate focus:border-orange-600 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
                  >
                    {ORDER_SOURCES.map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Siapa yang Dapat Order (Sales Acquisition) - Disembunyikan khusus di Portal Reseller */}
                {!resellerContext && (
                  <div className="lg:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 whitespace-nowrap">
                      Peroleh Order (Sales) *
                    </label>
                    <select
                      value={salesPerson}
                      onChange={(e) => setSalesPerson(e.target.value)}
                      className="h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 truncate focus:border-orange-600 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
                    >
                      <optgroup label="Karyawan Resmi AL HIJAZ GARMENT">
                        {officialEmployees.map((emp) => (
                          <option key={emp.id} value={`${emp.fullName} (${emp.position || emp.division})`}>
                            {emp.fullName} ({emp.position || emp.division})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Mitra Reseller Resmi AL HIJAZ">
                        {initialResellers.map((res) => (
                          <option key={res.id} value={`Reseller: ${res.name} (${res.city})`}>
                            {res.name} — {res.city}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Multi-Item In-Invoice Queue Tray */}
            {queuedItems.length > 0 && (
              <div className="rounded-2xl bg-[#2A1810] text-white p-4 space-y-3 border border-[#4A2B1D] shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-amber-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-100">
                      Multi-Item SPK ({queuedItems.length} Produk Ditambahkan)
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-amber-300">
                      Total: {queuedItems.reduce((a, b) => a + (b.totalQty || b.quantity || 0), 0)} Pcs
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemIndex(null);
                        setSizeQuantities({ XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0, '3XL': 0, '4XL': 0, '5XL': 0, '6XL': 0, '7XL': 0 });
                        setMemberRoster([]);
                        setDesignPreviewName('');
                        setMockupUrl('');
                        setDesignPlacements(JSON.parse(JSON.stringify(INITIAL_DESIGN_PLACEMENTS)));
                      }}
                      className="text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Input Item Lain</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {queuedItems.map((item, idx) => {
                    const isBeingEdited = editingItemIndex === idx;
                    return (
                      <div 
                        key={item.id} 
                        className={`flex items-start justify-between p-3 rounded-xl border text-xs transition-all ${
                          isBeingEdited 
                            ? 'bg-amber-50 text-slate-950 border-amber-400 ring-2 ring-amber-400/50 shadow-md' 
                            : 'bg-white text-slate-900 border-slate-200 shadow-2xs hover:border-slate-300'
                        }`}
                      >
                        <div className="flex-1 pr-2">
                          <div className="flex items-center gap-1.5 font-black">
                            <span className="text-[10px] bg-orange-600 text-white px-1.5 py-0.2 rounded">
                              #{idx + 1}
                            </span>
                            <span className="truncate">{item.productType}</span>
                            {isBeingEdited && (
                              <span className="text-[9px] bg-amber-500 text-slate-950 px-1.5 rounded font-black animate-pulse">
                                Sedang Diedit
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-1">
                            {item.fabricType} ({item.totalQty} pcs) • {formatRupiah(item.subtotal || 0)}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => handleEditQueuedItem(idx)}
                              className="text-[10px] font-bold text-orange-600 hover:text-orange-800 underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Buka / Edit Item Ini</span>
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveQueuedItem(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                          title="Hapus produk ini dari SPK"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 2: Spesifikasi Produk & Bahan Garment (Khusus Konveksi Al Hijaz) */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#2A1810] text-white text-xs font-bold shadow-2xs">
                    2
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    Spesifikasi Produk &amp; Bahan Garment {editingItemIndex !== null ? `(Edit Item #${editingItemIndex + 1})` : queuedItems.length > 0 ? `(Item #${queuedItems.length + 1})` : ''}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                  <Shirt className="h-3.5 w-3.5 text-orange-600" />
                  Garment &amp; Konveksi
                </span>
              </div>

              {/* Dropdown Baris 1: Produk, Bahan Kain, dan Harga Satuan */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Pilihan Produk Master */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Jenis Pakaian / Apparel *
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">
                      Pilih / Cari
                    </span>
                  </div>

                  {/* Input Searchable Combobox Produk */}
                  <div className="relative">
                    <input
                      type="text"
                      value={isProductDropdownOpen ? productSearchQuery : (
                        productType === 'Opsi Sendiri'
                          ? (customProductType ? `[Kustom] ${customProductType}` : 'Opsi Sendiri / Kustom')
                          : (() => {
                              const p = (masterDataState.products || []).find(
                                (prod: any) => prod.name === productType && (prod.category === businessCategory || prod.categoryId === businessCategory)
                              );
                              return p?.sku ? `[${p.sku}] ${productType}` : productType;
                            })()
                      )}
                      onFocus={() => {
                        setProductSearchQuery('');
                        setIsProductDropdownOpen(true);
                      }}
                      onChange={(e) => {
                        setProductSearchQuery(e.target.value);
                        if (!isProductDropdownOpen) setIsProductDropdownOpen(true);
                      }}
                      placeholder={`Ketik nama atau SKU produk ${businessCategory.toLowerCase()}...`}
                      className="w-full rounded-lg border border-slate-300 pr-9 pl-3 py-2 text-xs font-bold text-slate-800 bg-white focus:border-orange-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setIsProductDropdownOpen((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      title="Buka / Tutup Pilihan Produk"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Popup List Hasil Pencarian / Dropdown Produk */}
                  {isProductDropdownOpen && (
                    <div className="absolute z-40 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100">
                      <div className="p-2 bg-slate-50 flex items-center justify-between text-[11px] font-bold text-slate-800 sticky top-0 backdrop-blur-md border-b border-slate-100">
                        <span className="flex items-center gap-1">
                          <Search className="h-3.5 w-3.5 text-orange-600" />
                          <span>Cari Produk ({filteredCategoryProducts.length} cocok)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsProductDropdownOpen(false)}
                          className="text-[10px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>

                      {filteredCategoryProducts.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-500">
                          Tidak ada produk cocok dengan &quot;{productSearchQuery}&quot;
                        </div>
                      ) : (
                        filteredCategoryProducts.map((type) => {
                          const prod = (masterDataState.products || []).find(
                            (p: any) => p.name === type && (p.category === businessCategory || p.categoryId === businessCategory)
                          );
                          const isSelected = productType === type;
                          return (
                            <div
                              key={type}
                              onClick={() => {
                                handleSelectProduct(type);
                                setIsProductDropdownOpen(false);
                                setProductSearchQuery('');
                              }}
                              className={`p-2.5 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                                isSelected ? 'bg-orange-50 font-bold text-orange-950' : 'hover:bg-slate-50 text-slate-700 font-medium'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {prod?.sku && (
                                  <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded shrink-0">
                                    {prod.sku}
                                  </span>
                                )}
                                <span className="truncate">{type}</span>
                              </div>
                              {isSelected && <Check className="h-3.5 w-3.5 text-orange-600 shrink-0 ml-2" />}
                            </div>
                          );
                        })
                      )}

                      <div
                        onClick={() => {
                          handleSelectProduct('Opsi Sendiri');
                          setIsProductDropdownOpen(false);
                          setProductSearchQuery('');
                        }}
                        className="p-2.5 text-xs text-orange-600 font-semibold hover:bg-orange-50 cursor-pointer flex items-center gap-1.5 border-t border-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Opsi Sendiri / Kustom</span>
                      </div>
                    </div>
                  )}

                  {currentMasterProduct && (
                    <div className="mt-2 px-3 py-2 rounded-xl bg-orange-50/70 border border-orange-200/80 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-orange-900 bg-white px-2 py-0.5 rounded-md border border-orange-200">
                          {currentMasterProduct.sku || '-'}
                        </span>
                        <span className="text-slate-600 text-[11px]">
                          Min: <strong className="text-slate-900">{currentMasterProduct.minOrderQty || 12} pcs</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsSizeChartModalOpen(true)}
                        className="text-orange-700 hover:text-orange-900 font-semibold underline flex items-center gap-1 cursor-pointer text-[11px]"
                      >
                        <Shirt className="h-3.5 w-3.5" />
                        <span>Size Chart</span>
                      </button>
                    </div>
                  )}
                  {productType === 'Opsi Sendiri' && (
                    <input
                      type="text"
                      value={customProductType}
                      onChange={(e) => setCustomProductType(e.target.value)}
                      placeholder="Ketik nama produk kustom..."
                      className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                    />
                  )}
                </div>

                {/* 2. Pilihan Bahan Kain Garmen */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Pilihan Bahan Kain Garmen *
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">
                      Pilih / Cari
                    </span>
                  </div>

                  {/* Input Searchable Combobox Bahan */}
                  <div className="relative">
                    <input
                      type="text"
                      value={isFabricDropdownOpen ? fabricSearchQuery : (
                        selectedFabric === 'Opsi Sendiri / Bahan Lainnya'
                          ? (customFabric ? `[Kustom] ${customFabric}` : 'Opsi Sendiri / Bahan Lainnya')
                          : selectedFabric
                      )}
                      onFocus={() => {
                        setFabricSearchQuery('');
                        setIsFabricDropdownOpen(true);
                      }}
                      onChange={(e) => {
                        setFabricSearchQuery(e.target.value);
                        if (!isFabricDropdownOpen) setIsFabricDropdownOpen(true);
                      }}
                      placeholder={`Ketik nama bahan (contoh: Knitto, Fleece, Drill)...`}
                      className="w-full rounded-lg border border-slate-300 pr-9 pl-3 py-2 text-xs font-bold text-slate-800 bg-white focus:border-orange-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setIsFabricDropdownOpen((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      title="Buka / Tutup Pilihan Bahan"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Popup List Hasil Pencarian / Dropdown Bahan */}
                  {isFabricDropdownOpen && (
                    <div className="absolute z-40 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100">
                      <div className="p-2 bg-slate-50 flex items-center justify-between text-[11px] font-bold text-slate-800 sticky top-0 backdrop-blur-md border-b border-slate-100">
                        <span className="flex items-center gap-1">
                          <Search className="h-3.5 w-3.5 text-orange-600" />
                          <span>Cari Bahan ({filteredCategoryRawMaterials.length} cocok)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsFabricDropdownOpen(false)}
                          className="text-[10px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>

                      {filteredCategoryRawMaterials.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-500">
                          Tidak ada bahan cocok dengan &quot;{fabricSearchQuery}&quot;
                        </div>
                      ) : (
                        filteredCategoryRawMaterials.map((fab) => {
                          const mat = (masterDataState.materials || []).find((m) => m.name === fab);
                          const isSelected = selectedFabric === fab;
                          return (
                            <div
                              key={fab}
                              onClick={() => {
                                setSelectedFabric(fab);
                                setIsFabricDropdownOpen(false);
                                setFabricSearchQuery('');
                              }}
                              className={`p-2.5 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                                isSelected ? 'bg-orange-50 font-bold text-orange-950' : 'hover:bg-slate-50 text-slate-700 font-medium'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {mat?.code && (
                                  <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded shrink-0">
                                    {mat.code}
                                  </span>
                                )}
                                <span className="truncate">{fab}</span>
                              </div>
                              {isSelected && <Check className="h-3.5 w-3.5 text-orange-600 shrink-0 ml-2" />}
                            </div>
                          );
                        })
                      )}

                      <div
                        onClick={() => {
                          setSelectedFabric('Opsi Sendiri / Bahan Lainnya');
                          setIsFabricDropdownOpen(false);
                          setFabricSearchQuery('');
                        }}
                        className="p-2.5 text-xs text-orange-600 font-semibold hover:bg-orange-50 cursor-pointer flex items-center gap-1.5 border-t border-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Opsi Sendiri / Bahan Lainnya</span>
                      </div>
                    </div>
                  )}

                  {selectedFabric === 'Opsi Sendiri / Bahan Lainnya' && (
                    <input
                      type="text"
                      value={customFabric}
                      onChange={(e) => setCustomFabric(e.target.value)}
                      placeholder="Ketik jenis bahan kustom..."
                      className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                    />
                  )}
                </div>


                {/* 3. Harga Dasar / Satuan Jual */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 truncate">
                      Harga Dasar (S-XL) / pcs *
                    </label>
                    {currentMasterProduct && currentMasterProduct.baseSellingPrice > 0 ? (
                      <button
                        type="button"
                        onClick={() => setBasePricePerPcs(currentMasterProduct.baseSellingPrice)}
                        className="text-[11px] font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer shrink-0"
                        title="Klik untuk kembalikan ke harga acuan master"
                      >
                        Acuan: Rp {currentMasterProduct.baseSellingPrice.toLocaleString('id-ID')}
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                        Konsumen
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs text-slate-400 font-bold">Rp</span>
                    <input
                      type="number"
                      value={basePricePerPcs}
                      onChange={(e) => setBasePricePerPcs(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-bold text-slate-800 focus:border-orange-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* OPSI WARNA, MODEL LENGAN, APLIKASI DAN KODE WARNA GARMENT */}
              <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Warna Bahan / Kombinasi</label>
                      <input
                        type="text"
                        value={fabricColor}
                        onChange={(e) => setFabricColor(e.target.value)}
                        placeholder="Contoh: Hitam Solid / Maroon"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Model Lengan</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSleeveType('SHORT')}
                          className={`flex-1 rounded-lg border px-3 py-2 text-xs font-bold transition-all ${
                            sleeveType === 'SHORT'
                              ? 'border-orange-600 bg-orange-50 text-orange-900 font-bold'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Lengan Pendek (Standar)
                        </button>
                        <button
                          type="button"
                          onClick={() => setSleeveType('LONG')}
                          className={`flex-1 rounded-lg border px-3 py-2 text-xs font-bold transition-all ${
                            sleeveType === 'LONG'
                              ? 'border-orange-600 bg-orange-50 text-orange-900 font-bold'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Lengan Panjang (+10.000)
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Aplikasi Grafis (Sablon / Bordir) *
                      </label>
                      <select
                        value={applicationType}
                        onChange={(e) => setApplicationType(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 bg-white focus:border-orange-600 focus:outline-none"
                      >
                        {GRAPHIC_APPLICATIONS.map((app) => (
                          <option key={app} value={app}>
                            {app}
                          </option>
                        ))}
                      </select>
                      {applicationType === 'Lainnya / Opsi Sendiri' && (
                        <input
                          type="text"
                          value={customApplication}
                          onChange={(e) => setCustomApplication(e.target.value)}
                          placeholder="Ketik teknik grafis khusus..."
                          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  {/* Detail Kode Warna Bahan & Furing */}
                  <div className="pt-3 border-t border-dashed border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Palette className="h-3.5 w-3.5 text-orange-600" />
                        Detail Kode Warna Bahan & Furing (Wajib untuk Purchasing & Workshop)
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Format kode warna / nama spesifik katalog bahan
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Kode Warna Bahan Utama *
                        </label>
                        <input
                          type="text"
                          value={primaryColorCode}
                          onChange={(e) => setPrimaryColorCode(e.target.value)}
                          placeholder="Misal: Hitam Reaktif 01"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Kode Warna Kombinasi 1
                        </label>
                        <input
                          type="text"
                          value={comboColorCode1}
                          onChange={(e) => setComboColorCode1(e.target.value)}
                          placeholder="Misal: Putih Solid 02"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Kode Warna Kombinasi 2
                        </label>
                        <input
                          type="text"
                          value={comboColorCode2}
                          onChange={(e) => setComboColorCode2(e.target.value)}
                          placeholder="Misal: Merah Cabe 05"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Kode Warna Kombinasi 3
                        </label>
                        <input
                          type="text"
                          value={comboColorCode3}
                          onChange={(e) => setComboColorCode3(e.target.value)}
                          placeholder="Misal: Abu Misty 71"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Warna Furing
                        </label>
                        <input
                          type="text"
                          value={liningColor}
                          onChange={(e) => setLiningColor(e.target.value)}
                          placeholder="Misal: Hitam Asahi / Peles"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
            </div>

            {/* Seksi Kebutuhan Posisi Desain Grafis & Upload Logo Spesifik Konveksi */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Palette className="h-4 w-4 text-orange-600" />
                  Kebutuhan Posisi Desain & Upload Logo (Data Acuan Tim Desain & SPK)
                </h3>
                <span className="text-[11px] font-semibold text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">
                  Multi-Posisi: Opsi 2 Logo Dada, Lengan, Punggung & Kerah
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
                {[
                  { key: 'chestLeft' as const, label: 'Logo Dada Kiri 1 (Utama)', defaultDesc: 'Ukuran standard dada kiri (~8-10 cm)', tag: 'Dada Kiri' },
                  { key: 'chestLeft2' as const, label: 'Logo Dada Kiri 2 (Tambahan)', defaultDesc: 'Logo ke-2 dada kiri / badge (~5-7 cm)', tag: 'Dada Kiri 2' },
                  { key: 'chestRight' as const, label: 'Logo Dada Kanan 1 (Utama)', defaultDesc: 'Ukuran nama/logo dada kanan (~8-10 cm)', tag: 'Dada Kanan' },
                  { key: 'chestRight2' as const, label: 'Logo Dada Kanan 2 (Tambahan)', defaultDesc: 'Logo ke-2 dada kanan / nomor (~5-7 cm)', tag: 'Dada Kanan 2' },
                  { key: 'back' as const, label: 'Desain Punggung Belakang', defaultDesc: 'Grafis punggung belakang (~A3/A4)', tag: 'Punggung' },
                  { key: 'sleeveLeft' as const, label: 'Logo Lengan Kiri', defaultDesc: 'Bordir/sablon lengan kiri (~6-8 cm)', tag: 'Lengan Kiri' },
                  { key: 'sleeveRight' as const, label: 'Logo Lengan Kanan', defaultDesc: 'Bordir bendera/logo lengan kanan (~6-8 cm)', tag: 'Lengan Kanan' },
                  { key: 'other' as const, label: 'Logo Tambahan / Kerah', defaultDesc: 'Kerah, leher belakang, atau bawah baju', tag: 'Kerah / Lainnya' },
                ].map(({ key, label, defaultDesc, tag }) => {
                  const item = designPlacements[key] || { enabled: false, type: 'Sablon DTF' };
                  return (
                    <div
                      key={key}
                      className={`rounded-xl border p-3 transition-all space-y-2 flex flex-col justify-between ${
                        item.enabled
                          ? 'border-orange-300 bg-orange-50/40 ring-1 ring-orange-200 shadow-2xs'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.enabled}
                              onChange={(e) => updatePlacement(key, { enabled: e.target.checked })}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500 accent-[#C7603E] cursor-pointer"
                            />
                            <span className="text-xs font-bold text-slate-800">{label}</span>
                          </label>
                          {item.enabled ? (
                            <span className="text-[9px] font-black uppercase text-orange-700 bg-orange-100 px-1.5 py-0.2 rounded">
                              Aktif
                            </span>
                          ) : (
                            <span className="text-[8px] font-medium text-slate-400 bg-slate-100 px-1 rounded">
                              {tag}
                            </span>
                          )}
                        </div>

                        {item.enabled && (
                          <div className="space-y-1.5 pt-1">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                Teknik:
                              </label>
                              <select
                                value={item.type || 'Sablon DTF'}
                                onChange={(e) => updatePlacement(key, { type: e.target.value })}
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 focus:border-orange-600 focus:outline-none"
                              >
                                <option value="Bordir Komputer">Bordir Komputer</option>
                                <option value="Sablon DTF">Sablon DTF</option>
                                <option value="Sablon Plastisol">Sablon Plastisol</option>
                                <option value="Bordir Emblem">Bordir Emblem</option>
                                <option value="Bordir Velcro">Bordir Velcro</option>
                                <option value="Full Sublimasi High-Res">Full Sublimasi</option>
                                <option value="Polos / Tanpa Logo">Polos</option>
                                <option value="Opsi Sendiri">Opsi Sendiri</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                Catatan Ukuran:
                              </label>
                              <input
                                type="text"
                                value={item.description || ''}
                                onChange={(e) => updatePlacement(key, { description: e.target.value })}
                                placeholder={defaultDesc}
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {item.enabled && (
                        <div className="pt-1.5 border-t border-orange-100">
                          {item.fileUrl ? (
                            <div className="flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white p-1">
                              <img
                                src={item.fileUrl}
                                alt={label}
                                className="h-8 w-8 rounded object-contain border border-slate-200 bg-slate-50 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-bold text-slate-800 truncate" title={item.fileName}>
                                  {item.fileName || 'Logo'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => updatePlacement(key, { fileUrl: '', fileName: '' })}
                                className="text-slate-400 hover:text-rose-600 p-0.5"
                                title="Hapus Logo"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-orange-300 bg-white px-2 py-1 text-[10px] font-bold text-orange-700 hover:bg-orange-50 cursor-pointer transition-colors text-center">
                              <Upload className="h-3 w-3" />
                              <span>Upload Logo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handlePlacementFileUpload(key, e.target.files?.[0])}
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          {/* Section 2.5: Cutingan, Kancing & Aksesoris Pendukung */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                <Scissors className="h-4 w-4 text-orange-600" />
                Spesifikasi Cutingan, Kancing &amp; Aksesoris Pendukung
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* 2. Pilihan Cutingan */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                  <label className="block text-xs font-bold text-slate-800">
                    Pilihan Cutingan (Pola Jahit) *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CUTTING_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setCuttingType(opt)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all text-center ${
                          cuttingType === opt
                            ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {cuttingType === 'Opsi Sendiri' && (
                    <div className="pt-1">
                      <input
                        type="text"
                        value={customCutting}
                        onChange={(e) => setCustomCutting(e.target.value)}
                        placeholder="Ketik model cutingan custom (misal: Drop Shoulder, Crop, dll)..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* 3. Pilihan Kancing */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                  <label className="block text-xs font-bold text-slate-800">
                    Pilihan Kancing Pakaian *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BUTTON_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setButtonType(opt)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all text-center ${
                          buttonType === opt
                            ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {buttonType === 'Opsi Sendiri' && (
                    <div className="pt-1">
                      <input
                        type="text"
                        value={customButton}
                        onChange={(e) => setCustomButton(e.target.value)}
                        placeholder="Ketik model kancing custom (misal: Kancing Kayu, Kancing Grafir)..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 1. Aksesoris Pendukung (Multi-select + Opsi Tambah Sendiri) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Pilihan Aksesoris Pendukung (Ring D, Scoutlite, dll)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Terpilih: <b>{accessories.length} aksesoris</b>
                  </span>
                </div>

                {/* Populer Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_ACCESSORIES.map((item) => {
                    const isSelected = accessories.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleAccessory(item)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400'
                            : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {isSelected ? <Check className="h-3 w-3 text-emerald-600" /> : <Plus className="h-3 w-3 text-slate-400" />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Input Tambah Aksesoris Custom Sendiri */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customAccessoryInput}
                    onChange={(e) => setCustomAccessoryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomAccessory();
                      }
                    }}
                    placeholder="Tambah aksesoris lain (misal: Stopper Logam, Buckle Strap, dll)..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-orange-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAccessory}
                    className="flex items-center gap-1.5 rounded-lg bg-[#2A1810] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3A2218] transition-all shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>+ Tambah Sendiri</span>
                  </button>
                </div>

                {/* Active Accessories List Tags */}
                {accessories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider self-center mr-1">
                      Aksesoris Terlampir di SPK:
                    </span>
                    {accessories.map((acc) => (
                      <span
                        key={acc}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-50 text-orange-900 border border-orange-200 px-2.5 py-0.5 text-xs font-medium"
                      >
                        <span>{acc}</span>
                        <button
                          type="button"
                          onClick={() => toggleAccessory(acc)}
                          className="hover:text-rose-600 p-0.5 rounded-full"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

          {/* Section 3: Matrix Size Breakdown (Standar XS s/d 7XL & Opsi Sendiri) */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#2A1810] text-white text-xs font-bold shadow-2xs">
                    3
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Matrix Ukuran &amp; Qty (Pcs)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsSizeChartModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:text-orange-900 bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-lg border border-orange-200 transition-all cursor-pointer shadow-2xs"
                    title="Buka panduan standar ukuran Lebar Dada (LD) & Panjang Badan (PB)"
                  >
                    <Shirt className="h-3 w-3 text-orange-600" />
                    <span>Lihat Size Chart Standar</span>
                  </button>
                  <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                    (XS s/d 7XL & Custom)
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  {!showAddCustomSize ? (
                    <button
                      type="button"
                      onClick={() => setShowAddCustomSize(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:text-orange-900 bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded-lg border border-orange-200 transition-all cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>+ Ukuran Opsi Sendiri</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-orange-50 p-1 rounded-xl border border-orange-200">
                      <input
                        type="text"
                        placeholder="Contoh: 8XL / SLIM-M"
                        value={newCustomSizeInput}
                        onChange={(e) => setNewCustomSizeInput(e.target.value.toUpperCase())}
                        className="text-xs px-2 py-0.5 rounded bg-white border border-orange-300 font-bold uppercase w-32 focus:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = newCustomSizeInput.trim().toUpperCase();
                            if (val && !availableSizes.includes(val)) {
                              setCustomSizes((prev) => [...prev, val]);
                              setSizeQuantities((prev) => ({ ...prev, [val]: 0 }));
                              setNewCustomSizeInput('');
                              setShowAddCustomSize(false);
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = newCustomSizeInput.trim().toUpperCase();
                          if (val && !availableSizes.includes(val)) {
                            setCustomSizes((prev) => [...prev, val]);
                            setSizeQuantities((prev) => ({ ...prev, [val]: 0 }));
                            setNewCustomSizeInput('');
                            setShowAddCustomSize(false);
                          }
                        }}
                        className="px-2 py-0.5 bg-orange-600 text-white rounded text-xs font-bold cursor-pointer hover:bg-orange-700"
                      >
                        Tambah
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddCustomSize(false)}
                        className="p-0.5 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <span className="text-xs font-bold text-orange-900 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200">
                    Total: {calculationResult.totalQty} pcs
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
                {availableSizes.map((size) => {
                  const surcharge = getJumboSizeSurcharge(size);
                  const isJumbo = surcharge > 0;
                  const isCustom = !defaultSizes.includes(size);
                  return (
                    <div
                      key={size}
                      className={`relative rounded-xl border p-2 text-center transition-all ${
                        isJumbo ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomSizes((prev) => prev.filter((s) => s !== size));
                            setSizeQuantities((prev) => {
                              const copy = { ...prev };
                              delete copy[size];
                              return copy;
                            });
                          }}
                          className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white rounded-full p-0.5 hover:bg-rose-600 cursor-pointer shadow-xs"
                          title="Hapus ukuran custom"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      )}
                      <span className="block text-xs font-bold text-slate-800">{size}</span>
                      <span className="block text-[10px] text-slate-500 mb-1">
                        {isJumbo ? `+${(surcharge / 1000)}rb` : 'Normal'}
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={sizeQuantities[size] || ''}
                        onChange={(e) => handleSizeChange(size, e.target.value)}
                        placeholder="0"
                        className="w-full rounded-lg border border-slate-300 bg-white py-1.5 text-center text-xs font-bold text-slate-800 focus:border-orange-600 focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Alert Aturan Minimum Order (< 20 pcs) */}
              {calculationResult.isMoqApplies && (
                <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Ketentuan Order &lt; 20 Pcs Aktif:</span>
                    <p className="mt-0.5 text-[11px] text-amber-700">
                      Jumlah pesanan saat ini adalah <b>{calculationResult.totalQty} pcs</b> (di bawah batas minimum 20 pcs). Sesuai aturan AL HIJAZ GARMENT, dikenakan penambahan <b>+Rp 15.000 / pcs</b>.
                    </p>
                  </div>
                </div>
              )}
            </div>

          {/* Seksi Data Nama, Jabatan & Ukuran Anggota (Format Standar Excel 9 Kolom) */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                    Data Nama & Ukuran Anggota (Format Standar Excel)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Format Kolom: NO, NAMA, UKURAN, JABATAN, NIM, CATATAN, TANGAN, KETERANGAN
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Download Template Excel / CSV (9 Kolom Terpisah) */}
                  <button
                    type="button"
                    onClick={downloadRosterTemplateExcel}
                    className="flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-900 transition-colors cursor-pointer shadow-2xs"
                    title="Unduh file template 9 kolom terpisah (A-I) format CSV/Excel siap diisi"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Template Excel / CSV (9 Kolom)</span>
                  </button>

                  {/* Upload CSV / Excel */}
                  <label className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer">
                    <Upload className="h-3.5 w-3.5 text-slate-500" />
                    <span>Import Excel/CSV</span>
                    <input
                      type="file"
                      accept=".csv, .txt, .tsv, .xls, .xlsx"
                      className="hidden"
                      onChange={handleRosterFileUpload}
                    />
                  </label>

                  {/* Paste dari Spreadsheet */}
                  <button
                    type="button"
                    onClick={() => setPasteModalOpen(true)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    <span>Paste dari Excel</span>
                  </button>

                  {/* Tambah Baris Manual */}
                  <button
                    type="button"
                    onClick={() => {
                      setMemberRoster((prev) => [
                        ...prev,
                        {
                          no: prev.length + 1,
                          nama: '',
                          ukuran: 'L',
                          jabatan: '',
                          nim: '',
                          catatan: '',
                          gender: 'L',
                          sleeveLength: 'Pendek',
                          keterangan: '',
                        },
                      ]);
                      setIsRosterExpanded(true);
                    }}
                    className="flex items-center gap-1 rounded-lg bg-[#2A1810] hover:bg-[#3A2218] text-white px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Baris</span>
                  </button>
                </div>
              </div>

              {/* Roster Data Table Card */}
              {memberRoster.length > 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs space-y-2 p-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5">
                        {memberRoster.length} Baris Data Terisi
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Siap dicantumkan pada SPK Workshop & bordir nama
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const sorted = sortMemberRoster(memberRoster);
                          setMemberRoster(sorted);
                          alert(`⚡ Roster berhasil diurutkan otomatis dari ukuran S - M - L - XL dst!`);
                        }}
                        className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-bold shadow-xs cursor-pointer transition-all"
                        title="Urutkan data dari ukuran terkecil ke terbesar"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Urutkan Ukuran (S-M-L-XL)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          syncRosterToMatrix(memberRoster);
                          alert(`✅ Matriks ukuran berhasil disinkronkan otomatis dari ${memberRoster.length} data anggota!`);
                        }}
                        className="flex items-center gap-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white px-3 py-1 text-[11px] font-bold shadow-xs cursor-pointer transition-all"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Sinkronkan ke Matriks Ukuran</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-56">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-2 w-10 text-center">No</th>
                          <th className="p-2 min-w-[140px]">Nama Lengkap</th>
                          <th className="p-2 w-20 text-center">Ukuran</th>
                          <th className="p-2 min-w-[100px]">Jabatan</th>
                          <th className="p-2 min-w-[90px]">NIM / NIK</th>
                          <th className="p-2 min-w-[90px]">Lengan</th>
                          <th className="p-2 min-w-[140px]">Catatan / Keterangan</th>
                          <th className="p-2 w-10 text-center">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {memberRoster.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/80">
                            <td className="p-2 text-center text-slate-400 font-mono">{item.no || idx + 1}</td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.nama}
                                onChange={(e) => {
                                  const updated = [...memberRoster];
                                  updated[idx].nama = e.target.value;
                                  setMemberRoster(updated);
                                }}
                                placeholder="Nama Anggota"
                                className="w-full bg-transparent font-bold text-slate-800 focus:outline-none border-b border-transparent focus:border-orange-500"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <select
                                value={item.ukuran}
                                onChange={(e) => {
                                  const updated = [...memberRoster];
                                  updated[idx].ukuran = e.target.value;
                                  setMemberRoster(updated);
                                }}
                                className="bg-white border border-slate-300 rounded px-1.5 py-0.5 font-bold text-orange-700 text-center text-[11px]"
                              >
                                {availableSizes.map((sz) => (
                                  <option key={sz} value={sz}>{sz}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.jabatan || ''}
                                onChange={(e) => {
                                  const updated = [...memberRoster];
                                  updated[idx].jabatan = e.target.value;
                                  setMemberRoster(updated);
                                }}
                                placeholder="Jabatan"
                                className="w-full bg-transparent text-slate-600 focus:outline-none"
                              />
                            </td>
                            <td className="p-2 font-mono">
                              <input
                                type="text"
                                value={item.nim || ''}
                                onChange={(e) => {
                                  const updated = [...memberRoster];
                                  updated[idx].nim = e.target.value;
                                  setMemberRoster(updated);
                                }}
                                placeholder="NIM/ID"
                                className="w-full bg-transparent text-slate-600 focus:outline-none"
                              />
                            </td>
                            <td className="p-2">
                              <select
                                value={item.sleeveLength || 'Pendek'}
                                onChange={(e) => {
                                  const updated = [...memberRoster];
                                  updated[idx].sleeveLength = e.target.value;
                                  setMemberRoster(updated);
                                }}
                                className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-[10px]"
                              >
                                <option value="Pendek">Pendek</option>
                                <option value="Panjang">Panjang</option>
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.catatan || ''}
                                onChange={(e) => {
                                  const updated = [...memberRoster];
                                  updated[idx].catatan = e.target.value;
                                  setMemberRoster(updated);
                                }}
                                placeholder="Keterangan khusus..."
                                className="w-full bg-transparent text-slate-500 focus:outline-none text-[10px]"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = memberRoster.filter((_, i) => i !== idx);
                                  setMemberRoster(updated);
                                }}
                                className="text-slate-400 hover:text-rose-600 p-0.5 rounded"
                                title="Hapus Baris"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-4 text-center">
                  <p className="text-xs text-slate-500">
                    Belum ada data nama/ukuran perorangan yang dimasukkan. Anda dapat mengunggah file CSV atau klik <b>Tambah Baris</b> jika pesanan menggunakan bordir nama atau pembagian per orang.
                  </p>
                </div>
              )}
            </div>

          {/* Seksi Metode Pengiriman, 8 Ekspedisi & Estimasi Ongkir Seluruh Indonesia */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#2A1810] text-white text-xs font-bold shadow-2xs">
                    4
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Truck className="h-4 w-4 text-orange-600" />
                    Metode Pengiriman &amp; Estimasi Ongkos Kirim
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-orange-800 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full">
                  8 Pilihan Ekspedisi
                </span>
              </div>

              {/* Pilihan Sistem Ongkir: COD vs NON COD */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                <label className="block text-xs font-bold text-slate-800">
                  Sistem Pembayaran Ongkos Kirim:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShippingPaymentMethod('NON_COD')}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      shippingPaymentMethod === 'NON_COD'
                        ? 'border-orange-600 bg-white ring-2 ring-orange-500/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingPaymentMethod === 'NON_COD'}
                      onChange={() => setShippingPaymentMethod('NON_COD')}
                      className="mt-0.5 text-orange-600 focus:ring-orange-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Include di Invoice</span>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        Ongkos kirim digabung langsung ke total tagihan invoice produksi.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingPaymentMethod('COD')}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      shippingPaymentMethod === 'COD'
                        ? 'border-amber-600 bg-white ring-2 ring-amber-500/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingPaymentMethod === 'COD'}
                      onChange={() => setShippingPaymentMethod('COD')}
                      className="mt-0.5 text-amber-600 focus:ring-amber-500"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">COD / DFOD</span>
                        <span className="rounded bg-amber-100 text-amber-900 text-[9px] font-black px-1.5 py-0.2">DFOD</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        Ongkos kirim dibayar tunai oleh pemesan langsung ke kurir saat paket tiba.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 8 Pilihan Ekspedisi & Wilayah Tujuan */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Ekspedisi Pengiriman */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pilihan Ekspedisi Pengiriman *
                  </label>
                  <select
                    value={shippingCourier}
                    onChange={(e) => setShippingCourier(e.target.value as CourierOption)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-orange-600 focus:outline-none"
                  >
                    {COURIER_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Tersedia ekspedisi reguler, kargo hemat partai besar, instant kurir, travel, dan ambil mandiri.
                  </p>
                </div>

                {/* Wilayah Tujuan Pengiriman */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Wilayah / Provinsi Tujuan *
                  </label>
                  <select
                    value={destinationRegion}
                    onChange={(e) => setDestinationRegion(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-600 focus:outline-none"
                  >
                    {INDONESIA_SHIPPING_REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Alamat Lengkap */}
                <div className="col-span-1 md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Lengkap Pengiriman (Kota, Kecamatan, Kode Pos)
                  </label>
                  <input
                    type="text"
                    value={destinationAddress}
                    onChange={(e) => setDestinationAddress(e.target.value)}
                    placeholder="Contoh: Jl. Diponegoro No. 12, RT 02/04, Kel. Citarum, Kec. Bandung Wetan, Kota Bandung"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Card Ringkasan Estimasi Berat & Ongkos Kirim */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <Scale className="h-4 w-4 text-orange-600" />
                    <span className="text-xs font-black text-slate-800">
                      Kalkulasi Berat: <b className="text-slate-900">{estimatedWeight.weightKg} Kg</b>
                    </span>
                    <span className="rounded bg-slate-200 text-slate-700 px-2 py-0.5 text-[10px] font-bold">
                      {estimatedWeight.categoryLabel}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-500">Estimasi Tiba (ETD): </span>
                    <b className="text-xs text-slate-900">{shippingCalculation.etd}</b>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                  <div>
                    <span className="text-slate-600">Tarif Ekspedisi ({shippingCourier}): </span>
                    <b className="text-slate-900 font-mono">
                      {shippingCalculation.ratePerKg > 0 ? `${formatRupiah(shippingCalculation.ratePerKg)} / kg` : 'Tarif Khusus'}
                    </b>
                    {shippingCalculation.chargeableKg > 0 && (
                      <span className="text-[11px] text-slate-500"> (Dihitung {shippingCalculation.chargeableKg} kg)</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">Total Ongkir:</span>
                    <span className="text-base font-black text-orange-950 font-mono">
                      {shippingPaymentMethod === 'FREE_SHIPPING' ? 'Rp 0' : formatRupiah(shippingCalculation.totalCost)}
                    </span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                      shippingPaymentMethod === 'FREE_SHIPPING'
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : shippingPaymentMethod === 'COD' 
                          ? 'bg-amber-100 text-amber-900 border border-amber-200' 
                          : 'bg-orange-50 text-orange-900 border border-orange-200'
                    }`}>
                      {shippingPaymentMethod === 'FREE_SHIPPING' 
                        ? 'GRATIS ONGKIR (PROMO)' 
                        : shippingPaymentMethod === 'COD' 
                          ? 'COD / Bayar di Tempat' 
                          : 'Include di Invoice'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Input Potongan Harga / Diskon Manual Khusus (Klien Minta Potongan) */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-50/70 p-3 rounded-xl border border-amber-200">
                <div>
                  <label className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-amber-700" />
                    <span>Potongan Harga / Diskon Khusus Klien (Rp)</span>
                  </label>
                  <p className="text-[10px] text-slate-600">
                    Atur nominal potongan harga / nego khusus konsumen (otomatis memotong subtotal invoice & SPK)
                  </p>
                </div>
                <div className="relative w-full sm:w-56">
                  <span className="absolute left-3 top-2 text-xs font-black text-slate-500">Rp</span>
                  <input
                    type="number"
                    min={0}
                    value={manualDiscountAmount || ''}
                    onChange={(e) => setManualDiscountAmount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    placeholder="0"
                    className="w-full rounded-lg border border-amber-300 bg-white pl-9 pr-3 py-1.5 text-xs font-mono font-black text-slate-950 focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Live Price Summary Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2">
                <Sparkles className="h-4 w-4 text-orange-600" />
                Rincian Perhitungan Biaya Otomatis
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Harga Dasar</span>
                  <span className="font-bold text-slate-800">{formatRupiah(basePricePerPcs * calculationResult.totalQty)}</span>
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Biaya Lengan Panjang</span>
                  <span className="font-bold text-orange-700">{formatRupiah(calculationResult.totalSleeveSurcharge)}</span>
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Tambahan Size Jumbo</span>
                  <span className="font-bold text-amber-600">{formatRupiah(calculationResult.totalSizeSurcharge)}</span>
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Surcharge &lt; 20 pcs</span>
                  <span className="font-bold text-rose-600">{formatRupiah(calculationResult.totalMoqSurcharge)}</span>
                </div>
              </div>

              {/* Discount Line if Applied */}
              {appliedVoucher && (
                <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-100/70 border border-emerald-300 px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-900 font-bold">
                    <Tag className="h-3.5 w-3.5 text-emerald-700" />
                    <span>
                      {appliedVoucher.type === 'FREE_SHIPPING'
                        ? `Voucher Promo (${appliedVoucher.code} - Gratis Ongkir):`
                        : `Potongan Diskon (${appliedVoucher.code} - ${appliedVoucher.discountPercent}%):`}
                    </span>
                  </div>
                  <span className="font-mono font-black text-emerald-800 text-sm">
                    {appliedVoucher.type === 'FREE_SHIPPING'
                      ? 'Subsidi Penuh (Rp 0)'
                      : `-${formatRupiah(pricingWithDiscount.discountAmount)}`}
                  </span>
                </div>
              )}

              {/* Shipping Line in Summary */}
              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-800 font-bold">
                  <Truck className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                  <span>
                    Ongkos Kirim ({shippingCourier} - {estimatedWeight.weightKg} kg):
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-black text-slate-900 text-xs">
                    {shippingPaymentMethod === 'FREE_SHIPPING'
                      ? 'Rp 0 (Subsidi Promo)'
                      : shippingPaymentMethod === 'NON_COD' 
                        ? `+${formatRupiah(pricingWithDiscount.shippingCost)}` 
                        : `${formatRupiah(pricingWithDiscount.shippingCost)}`}
                  </span>
                  <span className={`block text-[9px] font-bold ${
                    shippingPaymentMethod === 'FREE_SHIPPING'
                      ? 'text-emerald-700'
                      : shippingPaymentMethod === 'COD' 
                        ? 'text-amber-700' 
                        : 'text-slate-600'
                  }`}>
                    {shippingPaymentMethod === 'FREE_SHIPPING'
                      ? 'GRATIS ONGKIR PROMO'
                      : shippingPaymentMethod === 'COD' 
                        ? 'COD (Bayar ke Kurir Saat Tiba)' 
                        : 'Masuk Tagihan Invoice'}
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-500">
                    {appliedVoucher ? 'Total Nilai Pesanan (Setelah Diskon 5%):' : 'Total Nilai Pesanan:'}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <p className="text-lg font-black text-orange-950">
                      {formatRupiah(pricingWithDiscount.finalTotalPrice)}
                    </p>
                    {appliedVoucher && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatRupiah(pricingWithDiscount.rawTotal)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-semibold text-slate-500">Pilihan DP:</span>
                      {[20, 30, 40, 50, 100].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            setDpPercent(pct);
                            setCustomDpAmount(null);
                          }}
                          className={`px-2 py-0.5 text-[11px] font-bold rounded-lg border transition-all cursor-pointer ${
                            customDpAmount === null && dpPercent === pct
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {pct === 100 ? '100% (Lunas)' : `${pct}%`}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">
                        Nominal DP ({customDpAmount !== null ? 'Kustom' : `${dpPercent}%`}):
                      </span>
                      <input
                        type="number"
                        value={pricingWithDiscount.recommendedDpAmount}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setCustomDpAmount(isNaN(val) ? 0 : Math.max(0, val));
                        }}
                        className="w-32 px-2 py-1 text-xs font-bold text-emerald-700 bg-white border border-emerald-400 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="sm:border-l sm:border-slate-200 sm:pl-4">
                    <span className="text-xs text-slate-500 block">Sisa Pelunasan:</span>
                    <p className="text-sm font-bold text-slate-700 mt-0.5">
                      {formatRupiah(pricingWithDiscount.remainingAmount)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tombol Multi-Item: Tambahkan Produk Ini ke Keranjang Invoice */}
            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5 text-xs">
                <div className="p-2 rounded-xl bg-orange-600 text-white shadow-xs">
                  <Package className="h-4 w-4" />
                </div>
                <div>
                  <span className="font-black text-slate-900 block">
                    Mau Pesan Lebih dari 1 Jenis Pakaian dalam 1 Invoice?
                  </span>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Klik tombol di samping untuk memasukkan produk di atas ke keranjang invoice, lalu Anda bisa memilih pakaian lain (misal: Jaket/Kemeja/Topi).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddCurrentProductToQueue}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Masukkan ke Keranjang Invoice</span>
              </button>
            </div>

            {/* Section 4.5: Upload Referensi Desain / Desain Fix */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <ImageIcon className="h-4 w-4 text-orange-600" />
                  Lampiran Referensi Desain / Desain Fix
                </h3>
                <span className="text-[11px] text-slate-500">
                  Untuk acuan kalkulasi harga atau cetak pola workshop
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                {/* Pilihan Status Desain & File Upload */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Status / Tujuan Gambar Desain:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDesignReferenceType('PRICE_ESTIMATE')}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          designReferenceType === 'PRICE_ESTIMATE'
                            ? 'border-orange-600 bg-orange-50 text-orange-900 ring-1 ring-orange-500'
                            : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        <span className="block text-xs font-bold">1. Acuan Estimasi Harga</span>
                        <span className="block text-[10px] text-slate-500 mt-0.5">
                          Desain contoh / sketsa untuk hitung estimasi harga
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDesignReferenceType('FIXED_DESIGN')}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          designReferenceType === 'FIXED_DESIGN'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500'
                            : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        <span className="block text-xs font-bold">2. Desain Fix (ACC Client)</span>
                        <span className="block text-[10px] text-slate-500 mt-0.5">
                          Desain final disetujui, siap cetak & produksi
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Upload File Gambar */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Upload Gambar dari Komputer / HP
                    </label>
                    <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-3 hover:border-orange-300 hover:bg-orange-50/30 cursor-pointer transition-colors text-center">
                      <Upload className="h-5 w-5 text-orange-600 mb-1" />
                      <span className="text-xs font-bold text-orange-900">
                        {designPreviewName ? designPreviewName : 'Klik untuk Pilih File Gambar'}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        Mendukung format JPG, PNG, WEBP (Langsung tampil di SPK)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Atau Input URL Gambar */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Atau Masukkan URL Gambar (Opsional)
                    </label>
                    <input
                      type="text"
                      value={mockupUrl}
                      onChange={(e) => setMockupUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Preview Thumbnail */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-3 text-center">
                  <div className="flex items-center justify-between w-full mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Pratinjau:
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      designReferenceType === 'FIXED_DESIGN'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      {designReferenceType === 'FIXED_DESIGN' ? 'Desain Fix (ACC)' : 'Referensi Estimasi Harga'}
                    </span>
                  </div>

                  <div className="relative h-44 w-full rounded-lg overflow-hidden border border-slate-100 bg-slate-50 flex items-center justify-center">
                    {mockupUrl ? (
                      <img
                        src={mockupUrl}
                        alt="Pratinjau Desain"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">Belum ada gambar yang diunggah</span>
                    )}
                  </div>
                  {mockupUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setMockupUrl('');
                        setDesignPreviewName('');
                      }}
                      className="mt-2 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus / Ganti Gambar
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Section 5: Deadline & Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Deadline Selesai *</label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Khusus Produksi</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Jahitan stik balik, label kerah custom woven"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-orange-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmittingOrder}
                className="rounded-xl bg-orange-700 hover:bg-orange-800 px-6 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
              >
                {isSubmittingOrder ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Menghubungkan & Menyimpan ke ERP AL HIJAZ...</span>
                  </>
                ) : (
                  <span>Simpan Order & Generate Dokumen</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Modal Quick Paste dari Excel */}
        {pasteModalOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  Paste Data dari Microsoft Excel / Google Sheets
                </h3>
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Salin (Copy) tabel nama dan ukuran dari lembar Excel Anda, lalu tempelkan (Paste) langsung ke kotak di bawah:
              </p>

              <textarea
                rows={6}
                value={pasteInputText}
                onChange={(e) => setPasteInputText(e.target.value)}
                placeholder={"NO\tNAMA\tUKURAN\tJABATAN\tNIM\tCATATAN\tTANGAN\tKETERANGAN\n1\tAhmad Fauzi\tL\tKetua\t12345\tBordir Dada\tPanjang\tOK"}
                className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-800 focus:border-orange-600 focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(false)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleProcessPasteData}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs"
                >
                  Impor & Masukkan ke Tabel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL LIVE TRACKING ORDER SAMA PERSIS DENGAN HALAMAN TRACKING ORDER */}
        {isTrackingModalOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/90 backdrop-blur-md overflow-y-auto p-2 sm:p-4">
            <div className="relative w-full max-w-4xl bg-slate-950 rounded-3xl border border-slate-700 shadow-2xl overflow-hidden my-4">
              <div className="sticky top-0 z-50 flex items-center justify-between bg-[#2A1810]/95 border-b border-[#4A2B1D] px-6 py-3.5 text-white backdrop-blur-md">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/20 text-orange-300 border border-orange-500/30">
                    <Truck className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-white">Live Tracking Order AL HIJAZ GARMENT</h3>
                    <p className="text-[10px] text-slate-400">Tampilan resmi sama persis seperti halaman tracking konsumen</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/track/${savedOrder?.id || ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[11px] font-bold text-orange-300 hover:text-orange-300 bg-orange-950/80 border border-orange-800/80 px-3 py-1.5 rounded-xl transition-all"
                  >
                    <span>Buka Tab Baru</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsTrackingModalOpen(false)}
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="max-h-[85vh] overflow-y-auto">
                <PublicTrackingView
                  targetOrderId={savedOrder?.id}
                  initialOrder={savedOrder}
                  isEmbeddedModal={false}
                />
              </div>
            </div>
          </div>
        )}

        {/* MODAL PANDUAN SIZE CHART STANDAR (LD, PB, PL) */}
        {isSizeChartModalOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
            <div className="relative w-full max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-4">
              <div className="flex items-center justify-between bg-[#2A1810] border-b border-[#4A2B1D] px-6 py-4 text-white">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
                    <Shirt className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-white">
                        Panduan Size Chart: {productType}
                      </h3>
                      {currentMasterProduct?.sku && (
                        <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">
                          {currentMasterProduct.sku}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Standar pola cutting & jahitan konveksi AL HIJAZ GARMENT (Satuan centimeter / cm)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSizeChartModalOpen(false)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-[11px] font-black text-slate-700 uppercase tracking-wider border-b border-slate-200">
                        <th className="py-2.5 px-3 text-center">Ukuran</th>
                        <th className="py-2.5 px-3 text-center">Lebar Dada (LD)</th>
                        <th className="py-2.5 px-3 text-center">Panjang Badan (PB)</th>
                        <th className="py-2.5 px-3 text-center">Lengan Pendek</th>
                        <th className="py-2.5 px-3 text-center">Lengan Panjang</th>
                        <th className="py-2.5 px-3 text-center">Lebar Bahu</th>
                        <th className="py-2.5 px-3">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                      {((currentMasterProduct?.sizeChart && currentMasterProduct.sizeChart.length > 0)
                        ? currentMasterProduct.sizeChart
                        : STANDARD_CONVECTION_SIZE_CHART
                      ).map((row) => {
                        const isJumbo = ['3XL', '4XL', '5XL', '6XL', '7XL'].includes(row.size);
                        return (
                          <tr
                            key={row.size}
                            className={`hover:bg-slate-50 transition-colors ${
                              isJumbo ? 'bg-amber-50/30' : ''
                            }`}
                          >
                            <td className="py-2 px-3 text-center">
                              <span className={`inline-block font-black px-2 py-0.5 rounded text-xs ${
                                isJumbo
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-slate-100 text-slate-900'
                              }`}>
                                {row.size}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center font-mono font-bold text-slate-900">
                              {row.chestWidthCm ? `${row.chestWidthCm} cm` : '-'}
                            </td>
                            <td className="py-2 px-3 text-center font-mono font-bold text-slate-900">
                              {row.bodyLengthCm ? `${row.bodyLengthCm} cm` : '-'}
                            </td>
                            <td className="py-2 px-3 text-center font-mono text-slate-600">
                              {row.sleeveShortCm ? `${row.sleeveShortCm} cm` : '-'}
                            </td>
                            <td className="py-2 px-3 text-center font-mono text-slate-600">
                              {row.sleeveLongCm ? `${row.sleeveLongCm} cm` : '-'}
                            </td>
                            <td className="py-2 px-3 text-center font-mono text-slate-600">
                              {row.shoulderWidthCm ? `${row.shoulderWidthCm} cm` : '-'}
                            </td>
                            <td className="py-2 px-3 text-[11px] text-slate-500">
                              {row.notes || (isJumbo ? 'Tuslah Jumbo' : 'Standar Reguler')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold">Ketentuan Pola & Toleransi Pengukuran Konveksi:</p>
                    <p className="text-[11px] text-amber-800">
                      • Toleransi ukuran pola potong & jahitan manual berkisar antara <b>± 1 hingga 2 cm</b> karena elastisitas bahan dan proses obras/finishing.
                    </p>
                    <p className="text-[11px] text-amber-800">
                      • Ukuran 3XL ke atas masuk dalam kategori <i>Jumbo Size</i> dengan penyesuaian konsumsi kain (BOM) otomatis pada mesin kalkulator HPP.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setIsSizeChartModalOpen(false)}
                    className="rounded-xl bg-[#2A1810] hover:bg-[#3A2218] text-white px-5 py-2 text-xs font-bold transition-all cursor-pointer shadow-md"
                  >
                    Tutup Panduan Size Chart
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL EDIT & KONFIGURASI KATALOG PRODUK & BAHAN BAKU */}
        {isCatalogModalOpen && (
          <CatalogManagerModal
            isOpen={isCatalogModalOpen}
            onClose={() => setIsCatalogModalOpen(false)}
            initialTab={catalogInitialTab}
          />
        )}
      </div>
    </div>
  );
};
