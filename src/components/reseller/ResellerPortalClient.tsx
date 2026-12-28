'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Footer } from '@/components/layout/Footer';
import { 
  Building2, 
  Bot,
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Phone, 
  User, 
  Lock, 
  LogOut, 
  Calculator, 
  Package, 
  PlusCircle, 
  Clock, 
  ArrowRight, 
  Copy, 
  Share2, 
  Trophy, 
  Tag, 
  Shirt, 
  Scissors, 
  FileText, 
  ExternalLink, 
  ShieldCheck, 
  ShieldAlert, 
  Layers, 
  Truck, 
  Check, 
  Upload, 
  RefreshCw, 
  HelpCircle,
  Eye,
  EyeOff,
  ShoppingBag,
  TrendingUp,
  Download,
  Percent,
  CheckCircle,
  Info,
  ChevronRight,
  Flame,
  BadgePercent,
  Menu,
  X,
  Store,
  Star,
  Award,
  MessageSquare,
  Receipt,
  Printer,
  Settings,
  CreditCard,
  MapPin,
  Building,
  FileCheck,
  Search,
  Filter,
  DollarSign,
  Users,
  Wallet,
  Target,
  Smartphone,
  BarChart3,
  PieChart,
  Send,
  Plus,
  Trash2,
  Camera,
  BookOpen,
  CheckSquare,
  ArrowUpRight,
  ArrowDownRight,
  Edit3,
  Sliders,
  SlidersHorizontal,
  Cpu,
  Zap,
  Crown,
  Activity,
  Image as ImageIcon,
  Globe,
  Compass,
  Navigation,
  Radio
} from 'lucide-react';
import { formatRupiah, generateSpkNumber, formatDateIndo } from '@/lib/utils';
import { ResellerApplicationData } from '@/lib/memberResellerHelpers';
import { authenticateReseller, getResellerOrdersAction, submitResellerApplicationAction } from '@/actions/members_resellers';
import { createNewOrder } from '@/actions/orders';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, OrderItem } from '@/lib/types';
import { compressImageClient } from '@/lib/imageCompression';
import { getStoredMasterData, fetchMasterDataFromServer } from '@/lib/masterDataService';
import { MasterProduct, MasterMaterial } from '@/lib/masterDataTypes';
import { ProductCatalogTable } from '@/components/products/ProductCatalogTable';
import { ProductionSpreadsheetTable } from '@/components/production/ProductionSpreadsheetTable';
import { OrderFormModal } from '@/components/orders/OrderFormModal';
import { AnnualPerformanceGradientChart } from '@/components/owner/AnnualPerformanceGradientChart';
import { ProductionBottleneckRadar } from '@/components/production/ProductionBottleneckRadar';
import { FinancialTransactionItem } from '@/components/finance/ComprehensiveFinanceSuite';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import Link from 'next/link';
import { OFFICIAL_FABRIC_CATALOG, FabricItem } from '@/lib/portalCatalogData';
import { DefaultFabricVisual } from '@/components/catalog/DefaultFabricVisual';
import { ResellerProfitLossStatement } from './ResellerProfitLossStatement';
import { ResellerAuthGateView } from './ResellerAuthGateView';
import { ResellerQuotationModal } from './ResellerQuotationModal';
import { ResellerNegotiationModal } from './ResellerNegotiationModal';
import { ArmeyResellerAiAssistant } from './ArmeyResellerAiAssistant';
import { MeyAnimatedAvatar } from './MeyAnimatedAvatar';
import { DailyPromoBroadcastBoard } from './DailyPromoBroadcastBoard';
import { ResellerPriceProposal, createWhatsAppDirectUrl } from '@/lib/memberResellerHelpers';

// Preset Katalog Produk Reseller
interface ProductPreset {
  id: string;
  name: string;
  category: string;
  baseRetailPrice: number;
  fabrics: string[];
  applications: string[];
  desc: string;
  badge?: string;
}

const RESELLER_PRODUCT_PRESETS: ProductPreset[] = [
  {
    id: 'kaos-combed',
    name: 'Kaos Custom Cotton Combed 24s/30s',
    category: 'Kaos',
    baseRetailPrice: 65000,
    fabrics: ['Cotton Combed 24s Super Soft', 'Cotton Combed 30s Reaktif', 'Cotton Bamboo 30s Premium'],
    applications: ['Sablon DTF High Density', 'Sablon Rubber Matsui', 'Sablon Plastisol Doff', 'Bordir Komputer'],
    desc: '100% katun alami, adem & menyerap keringat. Standar clothing & distro.',
    badge: 'Best Seller'
  },
  {
    id: 'kaos-oversize',
    name: 'Kaos Oversize Heavyweight 20s/24s',
    category: 'Kaos',
    baseRetailPrice: 75000,
    fabrics: ['Cotton Combed 20s Heavyweight', 'Cotton Combed 24s Heavy'],
    applications: ['Sablon DTF High Density', 'Sablon Plastisol Curing', 'Sablon Discharge'],
    desc: 'Pola streetwear boxy/oversized dengan rib leher tebal anti melar.',
    badge: 'Trending'
  },
  {
    id: 'jersey-sublim',
    name: 'Jersey Full Sublim Printing Digital',
    category: 'Jersey',
    baseRetailPrice: 95000,
    fabrics: ['Dryfit Milano Premium', 'Dryfit Brazil Anti-UV', 'Dryfit Benzema Zigzag', 'Dryfit Nike Jarum'],
    applications: ['Full Sublimasi Epson HD (Warna Tajam)', 'Kombinasi Kerah Rib Custom'],
    desc: 'Cetak sublimasi digital warna tajam tahan luntur untuk futsal, running, gowes.',
    badge: 'High Profit'
  },
  {
    id: 'kemeja-pdh',
    name: 'Kemeja PDH / PDL Komunitas & Kantor',
    category: 'Kemeja',
    baseRetailPrice: 115000,
    fabrics: ['American Drill 1919 (Best Seller)', 'Nagata Drill Japan Super', 'Castilo Drill Tropis'],
    applications: ['Bordir Komputer Tajam (3-4 Titik)', 'Kombinasi Lidah Pundak & Pangkat'],
    desc: 'Bahan tebal elegan, pola kemeja presisi standar seragam dinas & perusahaan.',
    badge: 'Pro Grade'
  },
  {
    id: 'polo-shirt',
    name: 'Polo Shirt Wangki Lacoste CVC',
    category: 'Polo',
    baseRetailPrice: 85000,
    fabrics: ['Lacoste CVC Pique Premium', 'Lacoste Cotton Pique', 'Lacoste PE Soft'],
    applications: ['Bordir Komputer Dada & Punggung', 'Sablon DTF Kerah'],
    desc: 'Kerah rajut kokoh, pori sarang tawon mewah untuk seragam event & kantor.',
    badge: 'Formal'
  },
  {
    id: 'jaket-bomber',
    name: 'Jaket Bomber / Windbreaker Taslan',
    category: 'Jaket',
    baseRetailPrice: 145000,
    fabrics: ['Taslan Milky Waterproof', 'Micro NS Parasut Windproof', 'Drill Japan'],
    applications: ['Bordir Komputer Tajam', 'Sablon DTF Reflektif Glow'],
    desc: 'Tahan angin & cipratan air dengan puring furing jala/quilting berkualitas tinggi.',
    badge: 'Outerwear'
  },
  {
    id: 'hoodie-fleece',
    name: 'Hoodie Jumper / Zipper Cotton Fleece',
    category: 'Hoodie',
    baseRetailPrice: 130000,
    fabrics: ['Cotton Fleece 280-300 Gsm Lembut', 'Baby Terry Soft Cotton'],
    applications: ['Sablon DTF High Density', 'Bordir Komputer Handuk/Timbul'],
    desc: 'Bahan tebal lembut, bulu halus di dalam, hangat & tali hoodie tebal.',
    badge: 'Cozy'
  }
];

// Tiering Rules, Commission Structure & Rewards
export interface TierRule {
  discountPerPcs: number;
  minQty: number;
  label: string;
  badge: string;
  icon: string;
  cashBonus: number;
  commissionRatePercent: number;
  perks: string[];
}

const TIER_DISCOUNTS: Record<string, TierRule> = {
  BRONZE: {
    discountPerPcs: 3000,
    minQty: 12,
    label: 'Bronze Partner',
    badge: 'bg-amber-50 text-amber-900 border-amber-200',
    icon: '',
    cashBonus: 100000,
    commissionRatePercent: 3,
    perks: ['Harga modal reseller tangan pertama pabrik', 'Akses simulator margin cuan', 'Live tracking resi white-label']
  },
  SILVER: {
    discountPerPcs: 5000,
    minQty: 50,
    label: 'Silver Merchant',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    icon: '',
    cashBonus: 250000,
    commissionRatePercent: 5,
    perks: ['Bonus cashback komisi Rp 250.000 / bln', 'Gratis 5 mockup template promosi', 'Konsultasi bahan via CS prioritas']
  },
  GOLD: {
    discountPerPcs: 8000,
    minQty: 120,
    label: 'Gold Champion',
    badge: 'bg-amber-100 text-amber-950 border-amber-300 font-bold',
    icon: '',
    cashBonus: 650000,
    commissionRatePercent: 7,
    perks: ['Bonus cashback komisi Rp 650.000 / bln', 'Prioritas antrean mesin sablon & bordir', 'Bebas pasang woven label brand sendiri gratis']
  },
  PLATINUM: {
    discountPerPcs: 12000,
    minQty: 250,
    label: 'Platinum Sultan',
    badge: 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-black',
    icon: '',
    cashBonus: 1750000,
    commissionRatePercent: 10,
    perks: ['Bonus cashback komisi Rp 1.750.000 / bln', 'Akses katalog sample kain fisik dikirim gratis', 'Slot DP fleksibel (hanya 30% untuk repeat order)']
  },
  DIAMOND: {
    discountPerPcs: 15000,
    minQty: 500,
    label: 'Diamond Atelier King',
    badge: 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-300 text-slate-950 font-black shadow-sm',
    icon: '',
    cashBonus: 4500000,
    commissionRatePercent: 12,
    perks: ['Bonus cashback komisi tunai Rp 4.500.000 / bln', 'Dedikasi 1 line sewing jahit khusus untuk pesanan Anda', 'Undangan Gathering Tahunan & Reward Trip Liburan']
  }
};

export interface TierCardTheme {
  cardBg: string;
  leftStrip: string;
  borderColor: string;
  logoWrapper: string;
  storeNameColor: string;
  phoneColor: string;
  dividerColor: string;
  benefitLabelColor: string;
  benefitValueBadge: string;
  tierBadgeClass: string;
  tierBadgeText: string;
  tierIcon: string;
  shimmerBeam: string;
  ambientOrb: string;
}

const TIER_CARD_THEMES: Record<string, TierCardTheme> = {
  BRONZE: {
    cardBg: 'bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-white/95 backdrop-blur-xs',
    leftStrip: 'border-l-4 border-l-amber-600',
    borderColor: 'border-amber-200/90 shadow-xs shadow-amber-900/5',
    logoWrapper: 'bg-amber-50 text-amber-700 border-amber-200',
    storeNameColor: 'text-slate-900',
    phoneColor: 'text-slate-500',
    dividerColor: 'border-amber-200/50',
    benefitLabelColor: 'text-slate-500',
    benefitValueBadge: 'bg-amber-50 text-amber-900 border-amber-200',
    tierBadgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    tierBadgeText: 'Bronze Partner',
    tierIcon: '',
    shimmerBeam: 'bg-gradient-to-r from-transparent via-amber-200/40 to-transparent',
    ambientOrb: 'bg-amber-500/15'
  },
  BASIC: {
    cardBg: 'bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-white/95 backdrop-blur-xs',
    leftStrip: 'border-l-4 border-l-amber-600',
    borderColor: 'border-amber-200/90 shadow-xs shadow-amber-900/5',
    logoWrapper: 'bg-amber-50 text-amber-700 border-amber-200',
    storeNameColor: 'text-slate-900',
    phoneColor: 'text-slate-500',
    dividerColor: 'border-amber-200/50',
    benefitLabelColor: 'text-slate-500',
    benefitValueBadge: 'bg-amber-50 text-amber-900 border-amber-200',
    tierBadgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    tierBadgeText: 'Basic Reseller',
    tierIcon: '',
    shimmerBeam: 'bg-gradient-to-r from-transparent via-amber-200/40 to-transparent',
    ambientOrb: 'bg-amber-500/15'
  },
  SILVER: {
    cardBg: 'bg-gradient-to-br from-slate-400/15 via-blue-400/5 to-white/95 backdrop-blur-xs',
    leftStrip: 'border-l-4 border-l-slate-400',
    borderColor: 'border-slate-300/90 shadow-xs shadow-slate-900/5',
    logoWrapper: 'bg-slate-100 text-slate-700 border-slate-300',
    storeNameColor: 'text-slate-900',
    phoneColor: 'text-slate-500',
    dividerColor: 'border-slate-200/70',
    benefitLabelColor: 'text-slate-500',
    benefitValueBadge: 'bg-slate-100 text-slate-800 border-slate-300',
    tierBadgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    tierBadgeText: 'Silver Merchant',
    tierIcon: '',
    shimmerBeam: 'bg-gradient-to-r from-transparent via-slate-200/50 to-transparent',
    ambientOrb: 'bg-slate-400/20'
  },
  GOLD: {
    cardBg: 'bg-gradient-to-br from-amber-400/20 via-yellow-400/10 to-white/95 backdrop-blur-xs',
    leftStrip: 'border-l-4 border-l-amber-400',
    borderColor: 'border-amber-300/90 shadow-xs shadow-amber-500/10',
    logoWrapper: 'bg-amber-50 text-amber-800 border-amber-300',
    storeNameColor: 'text-slate-900',
    phoneColor: 'text-slate-500',
    dividerColor: 'border-amber-200/60',
    benefitLabelColor: 'text-slate-500',
    benefitValueBadge: 'bg-amber-100/90 text-amber-950 border-amber-300 font-black',
    tierBadgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
    tierBadgeText: 'Gold Champion',
    tierIcon: '',
    shimmerBeam: 'bg-gradient-to-r from-transparent via-yellow-200/60 to-transparent',
    ambientOrb: 'bg-amber-400/25'
  },
  PLATINUM: {
    cardBg: 'bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-white/95 backdrop-blur-xs',
    leftStrip: 'border-l-4 border-l-indigo-600',
    borderColor: 'border-indigo-200/90 shadow-xs shadow-indigo-500/10',
    logoWrapper: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    storeNameColor: 'text-slate-900',
    phoneColor: 'text-slate-500',
    dividerColor: 'border-indigo-100',
    benefitLabelColor: 'text-slate-500',
    benefitValueBadge: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    tierBadgeClass: 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold',
    tierBadgeText: 'Platinum Sultan',
    tierIcon: '',
    shimmerBeam: 'bg-gradient-to-r from-transparent via-indigo-200/50 to-transparent',
    ambientOrb: 'bg-indigo-500/20'
  },
  DIAMOND: {
    cardBg: 'bg-gradient-to-br from-cyan-400/20 via-blue-400/10 to-white/95 backdrop-blur-xs',
    leftStrip: 'border-l-4 border-l-cyan-500',
    borderColor: 'border-cyan-200/90 shadow-xs shadow-cyan-500/10',
    logoWrapper: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    storeNameColor: 'text-slate-900',
    phoneColor: 'text-slate-500',
    dividerColor: 'border-cyan-100',
    benefitLabelColor: 'text-slate-500',
    benefitValueBadge: 'bg-cyan-50 text-cyan-900 border-cyan-200',
    tierBadgeClass: 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold',
    tierBadgeText: 'Diamond King',
    tierIcon: '',
    shimmerBeam: 'bg-gradient-to-r from-transparent via-cyan-200/60 to-transparent',
    ambientOrb: 'bg-cyan-400/25'
  }
};

export interface ResellerCustomerItem {
  id: string;
  name: string;
  phone: string;
  organization?: string;
  address?: string;
  totalOrders: number;
  totalPcs: number;
  totalSpend: number;
  lastOrderDate?: string;
  notes?: string;
}

export interface ResellerExpenseItem {
  id: string;
  date: string;
  title: string;
  amount: number;
  category: 'ONGKIR' | 'PACKAGING' | 'MARKETING' | 'OPERASIONAL';
  notes?: string;
}

export interface WorkshopFabricStock {
  id: string;
  name: string;
  category: 'Kaos' | 'Polo / Wangki' | 'Kemeja PDH' | 'Jaket / Hoodie' | 'Jersey Sublim' | string;
  gramasi?: string;
  characteristics: string;
  advantages?: string[];
  stockStatus: 'READY' | 'LIMITED' | 'PO';
  resellerPriceEstimate?: string;
  recommendedRetailPrice?: string;
  badge?: string;
  code?: string;
  unit?: string;
  supplierName?: string;
}

const WORKSHOP_FABRIC_PRESETS: WorkshopFabricStock[] = [
  {
    id: 'combed-24s',
    name: 'Cotton Combed 24s Soft Reactive',
    category: 'Kaos',
    gramasi: '175 - 185 gsm',
    characteristics: 'Serat kapas alami 100%, ketebalan pas (tidak terawang & tidak gerah), menyerap keringat maksimal.',
    advantages: ['Cocok sablon DTF, Discharge & Plastisol', 'Warna hitam reaktif pekat tidak mudah pudar', 'Standar distro & clothing brand lokal'],
    stockStatus: 'READY',
    resellerPriceEstimate: 'Rp 45.000 - Rp 52.000 / pcs',
    recommendedRetailPrice: 'Rp 75.000 - Rp 95.000 / pcs',
    badge: 'Terlaris'
  },
  {
    id: 'combed-30s',
    name: 'Cotton Combed 30s Super Soft',
    category: 'Kaos',
    gramasi: '140 - 150 gsm',
    characteristics: 'Lebih tipis dan lentur dari 24s, sangat sejuk saat cuaca panas, jatuh bahan lembut.',
    advantages: ['Favorit event jalan sehat & komunitas motor', 'Hasil sablon meresap sempurna', 'Harga modal paling ekonomis'],
    stockStatus: 'READY',
    resellerPriceEstimate: 'Rp 42.000 - Rp 48.000 / pcs',
    recommendedRetailPrice: 'Rp 65.000 - Rp 85.000 / pcs',
    badge: 'Ekonomis'
  },
  {
    id: 'dryfit-milano',
    name: 'Dryfit Milano Premium Zigzag',
    category: 'Jersey Sublim',
    gramasi: '150 - 160 gsm',
    characteristics: 'Tekstur anyaman zigzag eksklusif, cepat kering (Quick-Dry), anti-bakteri, warna print tajam.',
    advantages: ['Full printing sublim warna cerah hidup', 'Anti kusut & tidak perlu disetrika', 'Paling dicari tim futsal & badminton'],
    stockStatus: 'READY',
    resellerPriceEstimate: 'Rp 60.000 - Rp 75.000 / pcs',
    recommendedRetailPrice: 'Rp 100.000 - Rp 135.000 / pcs',
    badge: 'Sublim Favorit'
  },
  {
    id: 'dryfit-brazil',
    name: 'Dryfit Brazil / Bintik Jarum',
    category: 'Jersey Sublim',
    gramasi: '140 - 150 gsm',
    characteristics: 'Bercorak bintik jarum halus, elastisitas tinggi, bobot sangat ringan untuk olahraga lari/sepeda.',
    advantages: ['Ventilasi udara mikro maksimal', 'Ringan di badan saat basah keringat', 'Cocok jersey lari maraton'],
    stockStatus: 'READY',
    resellerPriceEstimate: 'Rp 58.000 - Rp 70.000 / pcs',
    recommendedRetailPrice: 'Rp 95.000 - Rp 125.000 / pcs'
  },
  {
    id: 'lacoste-cotton',
    name: 'Lacoste Cotton Pique 20s/24s',
    category: 'Polo / Wangki',
    gramasi: '210 - 230 gsm',
    characteristics: 'Pori-pori heksagonal khas polo shirt branded, kombinasi kapas alami tebal & kokoh berwibawa.',
    advantages: ['Bordir komputer dada rapi presisi', 'Kerah rajut tebal tidak melintir', 'Standar seragam BUMN, Bank & Eksekutif'],
    stockStatus: 'READY',
    resellerPriceEstimate: 'Rp 68.000 - Rp 85.000 / pcs',
    recommendedRetailPrice: 'Rp 115.000 - Rp 150.000 / pcs',
    badge: 'Corporate'
  },
  {
    id: 'american-drill',
    name: 'American Drill 1919 Original',
    category: 'Kemeja PDH',
    gramasi: '215 gsm',
    characteristics: 'Anyaman serat twill diagonal rapat, tahan gesekan, tidak mudah kusut, warna awet tahunan.',
    advantages: ['Kemeja lapangan PDL/PDH kokoh', 'Bordir punggung & logo instansi rapi', 'Pilihan utama instansi pemerintah & kampus'],
    stockStatus: 'READY',
    resellerPriceEstimate: 'Rp 78.000 - Rp 95.000 / pcs',
    recommendedRetailPrice: 'Rp 135.000 - Rp 175.000 / pcs',
    badge: 'Seragam Kantor'
  },
  {
    id: 'fleece-cotton',
    name: 'Cotton Fleece 280-300 Gsm',
    category: 'Jaket / Hoodie',
    gramasi: '280 - 300 gsm',
    characteristics: 'Permukaan luar halus lembut, bagian dalam berbulu hangat tebal nyaman.',
    advantages: ['Hoodie & Zipper jacket premium', 'Hangat untuk cuaca dingin/ruang ber-AC', 'Bisa sablon DTF atau bordir'],
    stockStatus: 'LIMITED',
    resellerPriceEstimate: 'Rp 95.000 - Rp 120.000 / pcs',
    recommendedRetailPrice: 'Rp 165.000 - Rp 220.000 / pcs'
  }
];

export const ResellerPortalClient: React.FC = () => {
  // Session Reseller
  const [reseller, setReseller] = useState<ResellerApplicationData | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  // Auth Form State
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Register Form State (Data Lengkap, Identitas KTP/KTM, Akun & Password)
  const [regFullName, setRegFullName] = useState('');
  const [regStoreName, setRegStoreName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegPasswordConfirm, setShowRegPasswordConfirm] = useState(false);
  const [regCity, setRegCity] = useState('');
  const [regInstagram, setRegInstagram] = useState('');
  const [regSalesOption, setRegSalesOption] = useState('KEDUANYA');
  const [regReason, setRegReason] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  // Verifikasi Identitas (KTP / KTM Mahasiswa / Kartu Pelajar)
  const [regIdentityType, setRegIdentityType] = useState<'KTP' | 'KTM' | 'KARTU_PELAJAR'>('KTP');
  const [regIdentityNumber, setRegIdentityNumber] = useState('');
  const [regInstitutionName, setRegInstitutionName] = useState('');
  const [regIdentityPhotoUrl, setRegIdentityPhotoUrl] = useState('');
  const [regIdentityPhotoName, setRegIdentityPhotoName] = useState('');
  const [regIdentityUploading, setRegIdentityUploading] = useState(false);

  // Skrining Kualifikasi & Penjualan
  const [regApplicantCategory, setRegApplicantCategory] = useState<'MAHASISWA' | 'PELAJAR' | 'KOMUNITAS' | 'BISNIS' | 'UMUM'>('MAHASISWA');
  const [regTargetMarket, setRegTargetMarket] = useState('');
  const [regEstimatedVolume, setRegEstimatedVolume] = useState('50 - 200 Pcs');

  // Deteksi Koordinat GPS Titik Outlet / Toko Mitra
  const [regLatitude, setRegLatitude] = useState<number | null>(null);
  const [regLongitude, setRegLongitude] = useState<number | null>(null);
  const [regGpsAddress, setRegGpsAddress] = useState<string>('');
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);

  const handleDetectGps = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsStatusMsg('Fitur Geolocation tidak didukung browser ini.');
      return;
    }
    setIsDetectingGps(true);
    setGpsStatusMsg('Mendeteksi sinyal satelit GPS outlet/toko Anda...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setRegLatitude(lat);
        setRegLongitude(lng);
        setIsDetectingGps(false);
        setGpsStatusMsg(`Koordinat Terkunci: ${lat.toFixed(5)}, ${lng.toFixed(5)} (Akurasi: ±${Math.round(pos.coords.accuracy)}m)`);
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`);
          if (res.ok) {
            const data = await res.json();
            if (data?.display_name) {
              setRegGpsAddress(data.display_name);
              const foundCity = data.address?.city || data.address?.town || data.address?.municipality || data.address?.county || '';
              if (foundCity && !regCity) {
                setRegCity(foundCity);
              }
            }
          }
        } catch (err) {
          console.warn('Nominatim reverse geocode error:', err);
        }
      },
      (err) => {
        setIsDetectingGps(false);
        setGpsStatusMsg('Izin akses lokasi ditolak / timeout. Anda tetap dapat mendaftar dengan mengisi kota manual.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Status Pendaftaran Berhasil & Menunggu Verifikasi
  const [pendingRegistrationData, setPendingRegistrationData] = useState<any | null>(null);

  // Portal Navigation Tabs & Layout State
  const [activeTab, setActiveTab] = useState<
    'beranda' | 'monitoring' | 'spk_baru' | 'database_konsumen' | 'keuangan_pribadi' | 'kalkulator' | 'tagihan_dompet' | 'katalog_bahan' | 'pengaturan_toko' | 'bank_aset' | 'tabel_produk' | 'laporan_laba_rugi'
  >('beranda');
  const [keuanganSubView, setKeuanganSubView] = useState<'LABA_RUGI' | 'PIUTANG_KAS'>('LABA_RUGI');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isTierModalOpen, setIsTierModalOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);

  // Target Penjualan Bulanan State
  const [monthlyTarget, setMonthlyTarget] = useState<number>(100);
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [tempTarget, setTempTarget] = useState<number>(100);

  // CRM Database Konsumen State
  const [manualCustomers, setManualCustomers] = useState<ResellerCustomerItem[]>([]);
  const [crmSearch, setCrmSearch] = useState('');
  const [isAddCustomerModalOpen, setIsAddCustomerModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustOrg, setNewCustOrg] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustNotes, setNewCustNotes] = useState('');
  const [selectedFollowUpCust, setSelectedFollowUpCust] = useState<ResellerCustomerItem | null>(null);

  // Keuangan & Laba Rugi Pribadi State
  const [manualExpenses, setManualExpenses] = useState<ResellerExpenseItem[]>([]);
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [newExpTitle, setNewExpTitle] = useState('');
  const [newExpAmount, setNewExpAmount] = useState<number>(0);
  const [newExpCategory, setNewExpCategory] = useState<'ONGKIR' | 'PACKAGING' | 'MARKETING' | 'OPERASIONAL'>('ONGKIR');
  const [newExpNotes, setNewExpNotes] = useState('');

  // PWA Install State
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState<any>(null);
  const [isPwaInstalled, setIsPwaInstalled] = useState(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);

  // Monitoring Pipeline Filter & Photo Viewer
  const [monitoringStageFilter, setMonitoringStageFilter] = useState<string>('ALL');
  const [monitoringSearch, setMonitoringSearch] = useState<string>('');
  const [viewingPhotoUrl, setViewingPhotoUrl] = useState<string | null>(null);

  // Pabrik Virtual & Gamifikasi State
  const [productionViewMode, setProductionViewMode] = useState<'kanban' | 'table'>('table');
  const [shareLinkCopied, setShareLinkCopied] = useState<string | null>(null);
  const [isClaimBonusModalOpen, setIsClaimBonusModalOpen] = useState(false);
  const [isSimulasiKomisiModalOpen, setIsSimulasiKomisiModalOpen] = useState(false);
  const [simulatedPcs, setSimulatedPcs] = useState<number>(100);
  const [activeStationFilter, setActiveStationFilter] = useState<string>('ALL');
  const [claimSuccessMsg, setClaimSuccessMsg] = useState<string | null>(null);
  const [justSubmittedOrder, setJustSubmittedOrder] = useState<MockOrder | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);

  // Quotation & Nego Harga Khusus State
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
  const [isNegotiationModalOpen, setIsNegotiationModalOpen] = useState(false);
  const [resellerProposals, setResellerProposals] = useState<ResellerPriceProposal[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_reseller_price_proposals');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  // Modals for Printing Invoice & Label Resi Dropship
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<MockOrder | null>(null);
  const [selectedShippingLabelOrder, setSelectedShippingLabelOrder] = useState<MockOrder | null>(null);
  const [invoiceType, setInvoiceType] = useState<'CLIENT' | 'FACTORY'>('CLIENT');
  const [invoiceClientCustomPrice, setInvoiceClientCustomPrice] = useState<number>(0);
  const [copiedBank, setCopiedBank] = useState<string | null>(null);

  // Billing Tab Filter
  const [billingFilter, setBillingFilter] = useState<'ALL' | 'UNPAID' | 'PAID'>('ALL');
  const [billingSearch, setBillingSearch] = useState<string>('');

  // Store Settings (White-Label) State
  const [storeBrandName, setStoreBrandName] = useState<string>('');
  const [storePhone, setStorePhone] = useState<string>('');
  const [storeEmail, setStoreEmail] = useState<string>('');
  const [storeCity, setStoreCity] = useState<string>('');
  const [storeAddress, setStoreAddress] = useState<string>('');
  const [storeTagline, setStoreTagline] = useState<string>('');
  const [storeFooterNote, setStoreFooterNote] = useState<string>('');
  const [storeLogoUrl, setStoreLogoUrl] = useState<string>('');
  const [isUploadingLogo, setIsUploadingLogo] = useState<boolean>(false);
  const [showLogoUrlInput, setShowLogoUrlInput] = useState<boolean>(false);
  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const [storeBankName, setStoreBankName] = useState<string>('');
  const [storeBankAccount, setStoreBankAccount] = useState<string>('');
  const [storeBankHolder, setStoreBankHolder] = useState<string>('');
  const [saveSettingsNotice, setSaveSettingsNotice] = useState<string | null>(null);

  // Marketing Kit & Anti-Freeloader Protection State
  const [isCatalogGeneratorModalOpen, setIsCatalogGeneratorModalOpen] = useState(false);
  const [catalogMarkupPercent, setCatalogMarkupPercent] = useState<number>(25);
  const [catalogSelectedCategory, setCatalogSelectedCategory] = useState<string>('ALL');
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositStatus, setDepositStatus] = useState<'ACTIVE' | 'TRIAL'>('TRIAL');
  const [depositNotice, setDepositNotice] = useState<string | null>(null);

  // Custom Images Map & Fabric Modal for Katalog Kain (Sinkron https://www.alhijaz-management-system.com/katalog?tab=kain)
  const [customFabricImages, setCustomFabricImages] = useState<Record<string, string>>({});
  const [selectedFabricModal, setSelectedFabricModal] = useState<FabricItem | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadImages = async () => {
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('armey_catalog_custom_images');
          if (cached) {
            setCustomFabricImages(JSON.parse(cached));
          }
        } catch {}
      }
      try {
        const res = await fetch('/api/catalog/images');
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.images && isMounted) {
            setCustomFabricImages(data.images);
          }
        }
      } catch (err) {
        console.warn('Gagal memuat gambar katalog bahan:', err);
      }
    };
    loadImages();
    return () => {
      isMounted = false;
    };
  }, []);

  // Kalkulator State
  const [calcProduct, setCalcProduct] = useState<ProductPreset>(RESELLER_PRODUCT_PRESETS[0]);
  const [calcFabric, setCalcFabric] = useState<string>(RESELLER_PRODUCT_PRESETS[0].fabrics[0]);
  const [calcApplication, setCalcApplication] = useState<string>(RESELLER_PRODUCT_PRESETS[0].applications[0]);
  const [calcSleeve, setCalcSleeve] = useState<'SHORT' | 'LONG'>('SHORT');
  const [calcQty, setCalcQty] = useState<number>(36);
  const [calcClientPrice, setCalcClientPrice] = useState<number>(RESELLER_PRODUCT_PRESETS[0].baseRetailPrice);
  const [copySuccess, setCopySuccess] = useState(false);

  // Master Data ERP Synchronization
  const [masterProducts, setMasterProducts] = useState<MasterProduct[]>([]);
  const [masterMaterials, setMasterMaterials] = useState<MasterMaterial[]>([]);

  // Multi-Item SPK State (Keranjang Pesanan Klien)
  const [queuedItems, setQueuedItems] = useState<OrderItem[]>([]);
  const [isCompressingMockup, setIsCompressingMockup] = useState(false);
  const [mockupFileName, setMockupFileName] = useState('');

  // Order / SPK Baru State
  const [spkCustomerName, setSpkCustomerName] = useState('');
  const [spkCustomerPhone, setSpkCustomerPhone] = useState('');
  const [spkCustomerAddress, setSpkCustomerAddress] = useState('');
  const [spkProduct, setSpkProduct] = useState<ProductPreset>(RESELLER_PRODUCT_PRESETS[0]);
  const [spkFabric, setSpkFabric] = useState<string>(RESELLER_PRODUCT_PRESETS[0].fabrics[0]);
  const [spkColor, setSpkColor] = useState('Hitam Jet Black');
  const [spkSleeve, setSpkSleeve] = useState<'SHORT' | 'LONG'>('SHORT');
  const [spkApplication, setSpkApplication] = useState<string>(RESELLER_PRODUCT_PRESETS[0].applications[0]);
  const [spkSizes, setSpkSizes] = useState<{ [key: string]: number }>({
    S: 6,
    M: 12,
    L: 12,
    XL: 6,
    XXL: 0,
    XXXL: 0
  });
  const [spkMockupUrl, setSpkMockupUrl] = useState('');
  const [spkNotes, setSpkNotes] = useState('');
  const [isSubmittingSpk, setIsSubmittingSpk] = useState(false);
  const [spkSubmitSuccess, setSpkSubmitSuccess] = useState<string | null>(null);

  // Monitoring Orders State
  const [myOrders, setMyOrders] = useState<MockOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);

  // Load Master Data ERP for Products & Materials
  useEffect(() => {
    try {
      const localMd = getStoredMasterData();
      if (localMd && localMd.products && localMd.products.length > 0) {
        setMasterProducts(localMd.products);
        setMasterMaterials(localMd.materials || []);
      }
      fetchMasterDataFromServer().then((srvMd) => {
        if (srvMd && srvMd.products && srvMd.products.length > 0) {
          setMasterProducts(srvMd.products);
          setMasterMaterials(srvMd.materials || []);
        }
      }).catch(() => {});
    } catch (err) {
      console.warn('Gagal memuat master data di portal reseller:', err);
    }
  }, []);

  // Dynamic Products List (Master Data ERP + Fallback)
  const dynamicProductsList: ProductPreset[] = useMemo(() => {
    if (!masterProducts || masterProducts.length === 0) {
      return RESELLER_PRODUCT_PRESETS;
    }
    return masterProducts
      .filter((p) => p.isActive !== false)
      .map((p) => {
        const fabrics = (p.supportedFabricsOrMedia && p.supportedFabricsOrMedia.length > 0)
          ? p.supportedFabricsOrMedia
          : ['Cotton Combed 24s Super Soft', 'Cotton Combed 30s Reaktif', 'American Drill Grade A', 'Nagata Drill', 'Lacoste Pique CVC', 'Fleece Cotton'];
        
        const applications = (p.supportedDecorations && p.supportedDecorations.length > 0)
          ? p.supportedDecorations
          : ['Sablon DTF High Density', 'Bordir Komputer Tatami', 'Sablon Plastisol Doff', 'Sublimasi Fullprint'];

        return {
          id: p.id,
          name: p.name,
          category: p.categoryId === 'KONVEKSI' ? 'Konveksi' : p.categoryId === 'SUBLIME' ? 'Sublime' : 'Apparel',
          baseRetailPrice: p.baseSellingPrice || p.baseCost || 65000,
          fabrics,
          applications,
          desc: p.description || `${p.name} standar atelier garmen AL HIJAZ`,
          badge: p.sku
        };
      });
  }, [masterProducts]);

  // Available Fabrics for current product (Master Materials + Product supported fabrics)
  const availableFabrics = useMemo(() => {
    const fromProd = spkProduct?.fabrics || [];
    const fromMaster = masterMaterials
      .filter((m) => m.materialType === 'FABRIC' && m.isActive !== false)
      .map((m) => m.name);
    const combined = Array.from(new Set([...fromProd, ...fromMaster]));
    return combined.length > 0 ? combined : ['Cotton Combed 24s Super Soft', 'Cotton Combed 30s Reaktif', 'American Drill Grade A', 'Nagata Drill', 'Lacoste Pique CVC', 'Fleece Cotton', 'Taslan JN'];
  }, [spkProduct, masterMaterials]);

  // Katalog Bahan Filter & Search State (Sinkron dengan https://www.alhijaz-management-system.com/katalog?tab=kain)
  const [fabricSearchQuery, setFabricSearchQuery] = useState('');
  const [fabricCategoryFilter, setFabricCategoryFilter] = useState<'ALL' | 'katun' | 'drill' | 'fleece' | 'dryfit' | 'canvas'>('ALL');

  const filteredFabrics = useMemo(() => {
    return OFFICIAL_FABRIC_CATALOG.filter((item) => {
      const matchSearch =
        fabricSearchQuery === '' || 
        item.name.toLowerCase().includes(fabricSearchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(fabricSearchQuery.toLowerCase()) ||
        item.pabrik.toLowerCase().includes(fabricSearchQuery.toLowerCase()) ||
        item.categoryLabel.toLowerCase().includes(fabricSearchQuery.toLowerCase()) ||
        item.recommendedFor.some((r) => r.toLowerCase().includes(fabricSearchQuery.toLowerCase()));
      
      const matchCat = fabricCategoryFilter === 'ALL' || item.category === fabricCategoryFilter;

      return matchSearch && matchCat;
    });
  }, [fabricSearchQuery, fabricCategoryFilter]);

  // 1. Initial Session Load (Wajib masukkan password setiap aplikasi dibuka kembali)
  useEffect(() => {
    try {
      // Hapus sesi login permanen lama di localStorage
      localStorage.removeItem('armey_reseller_session');

      // Ambil sesi sementara yang aktif selama tab belum ditutup
      const saved = sessionStorage.getItem('armey_reseller_session');
      if (saved) {
        const parsed: ResellerApplicationData = JSON.parse(saved);
        setReseller(parsed);
      }

      // Bersihkan username tersimpan agar form selalu bersih kosong saat dibuka
      localStorage.removeItem('armey_reseller_last_login');
    } catch (e) {
      console.warn('Gagal membaca sesi reseller:', e);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  // 2. Fetch Orders for Reseller
  const loadResellerOrders = async (currentReseller: ResellerApplicationData) => {
    setLoadingOrders(true);
    try {
      const activeStoreName = storeBrandName || currentReseller.storeName || currentReseller.fullName;
      const orders = await getResellerOrdersAction({
        resellerId: currentReseller.id,
        resellerPhone: currentReseller.phone,
        resellerName: currentReseller.fullName,
        storeName: activeStoreName
      });

      // Synchronize with local client submitted orders for instantaneous reactivity
      let localOrders: MockOrder[] = [];
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const cleanPhone = (currentReseller.phone || '').replace(/\D/g, '');
            const cleanName = (currentReseller.fullName || '').trim().toLowerCase();
            const cleanStore = (activeStoreName || '').trim().toLowerCase();
            localOrders = parsed.filter((o: MockOrder) => {
              if (o.resellerId === currentReseller.id) return true;
              if (cleanPhone && (
                (o.resellerPhone && o.resellerPhone.replace(/\D/g, '') === cleanPhone) ||
                (o.customerPhone && o.customerPhone.replace(/\D/g, '') === cleanPhone && o.isResellerOrder)
              )) return true;
              if (cleanName && o.resellerName?.trim().toLowerCase() === cleanName) return true;
              if (cleanStore && (
                (o.dropshipSenderName && o.dropshipSenderName.trim().toLowerCase() === cleanStore) ||
                (o.organization && o.organization.trim().toLowerCase() === cleanStore) ||
                (o.resellerStoreName && o.resellerStoreName.trim().toLowerCase() === cleanStore)
              )) return true;
              return false;
            });
          }
        }
      } catch (err) {
        console.warn('Gagal membaca local submitted orders:', err);
      }

      // Merge and deduplicate by ID
      const orderMap = new Map<string, MockOrder>();
      orders.forEach(o => orderMap.set(o.id, o));
      localOrders.forEach(o => orderMap.set(o.id, { ...(orderMap.get(o.id) || {}), ...o }));

      setMyOrders(Array.from(orderMap.values()));
    } catch (e) {
      console.warn('Gagal memuat pesanan reseller:', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (reseller) {
      loadResellerOrders(reseller);

      // Listen for order updates in ERP or active tab
      const handleSyncEvent = () => {
        loadResellerOrders(reseller);
      };
      window.addEventListener('armey_order_updated', handleSyncEvent);
      window.addEventListener('storage', handleSyncEvent);

      // Load saved store profile from localStorage if exists, else from reseller object
      try {
        const savedSettings = localStorage.getItem(`armey_reseller_settings_${reseller.id}`);
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          setStoreBrandName(parsed.storeBrandName || reseller.storeName || reseller.fullName);
          setStoreLogoUrl(parsed.storeLogoUrl || '');
          setStorePhone(parsed.storePhone || reseller.phone);
          setStoreEmail(parsed.storeEmail || reseller.email || '');
          setStoreCity(parsed.storeCity || '');
          setStoreAddress(parsed.storeAddress || reseller.address || '');
          setStoreTagline(parsed.storeTagline || 'Custom Apparel & Merchandise Berkualitas');
          setStoreFooterNote(parsed.storeFooterNote || 'Terima kasih atas pesanan Anda. Harap sertakan video unboxing tanpa jeda saat membuka paket.');
          setStoreBankName(parsed.storeBankName || reseller.bankName || 'BCA');
          setStoreBankAccount(parsed.storeBankAccount || reseller.bankAccountNumber || '');
          setStoreBankHolder(parsed.storeBankHolder || reseller.bankAccountHolder || reseller.fullName);
        } else {
          setStoreBrandName(reseller.storeName || reseller.fullName);
          setStoreLogoUrl('');
          setStorePhone(reseller.phone);
          setStoreEmail(reseller.email || '');
          setStoreCity('');
          setStoreAddress(reseller.address || '');
          setStoreTagline('Custom Apparel & Merchandise Berkualitas');
          setStoreFooterNote('Terima kasih atas pesanan Anda. Harap sertakan video unboxing tanpa jeda saat membuka paket.');
          setStoreBankName(reseller.bankName || 'BCA');
          setStoreBankAccount(reseller.bankAccountNumber || '');
          setStoreBankHolder(reseller.bankAccountHolder || reseller.fullName);
        }

        // Cek status deposit komitmen
        const savedDeposit = localStorage.getItem(`armey_reseller_deposit_${reseller.id}`);
        if (savedDeposit === 'ACTIVE') {
          setDepositStatus('ACTIVE');
        }
      } catch (err) {
        console.warn('Gagal memuat pengaturan toko:', err);
      }

      return () => {
        window.removeEventListener('armey_order_updated', handleSyncEvent);
        window.removeEventListener('storage', handleSyncEvent);
      };
    }
  }, [reseller]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setLoginLoading(true);

    try {
      const res = await authenticateReseller({
        username: loginIdentifier,
        password: loginPassword,
        phone: loginIdentifier
      });

      if (!res.success || !res.reseller) {
        setAuthError(res.error || 'Login gagal. Periksa username dan password Anda.');
        setLoginLoading(false);
        return;
      }

      setReseller(res.reseller);
      sessionStorage.setItem('armey_reseller_session', JSON.stringify(res.reseller));
      setAuthSuccess('Login berhasil! Mengalihkan ke dashboard...');

      // Jika diakses dari domain landing page lain, arahkan langsung ke www.alhijaz-management-system.com/reseller
      if (typeof window !== 'undefined' && window.location.hostname !== 'www.alhijaz-management-system.com' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        window.location.href = 'https://www.alhijaz-management-system.com/reseller';
        return;
      }
    } catch (err: any) {
      setAuthError(err.message || 'Terjadi kesalahan sistem saat login.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Quick Demo Login
  const handleQuickDemoLogin = async () => {
    setAuthError('');
    setLoginLoading(true);
    try {
      const res = await authenticateReseller({
        username: 'demo.reseller',
        password: 'armey2026'
      });
      if (res.success && res.reseller) {
        setReseller(res.reseller);
        sessionStorage.setItem('armey_reseller_session', JSON.stringify(res.reseller));
        localStorage.setItem('armey_reseller_last_login', 'demo.reseller');
        if (typeof window !== 'undefined' && window.location.hostname !== 'www.alhijaz-management-system.com' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
          window.location.href = 'https://www.alhijaz-management-system.com/reseller';
          return;
        }
      }
    } catch (err) {
      console.warn('Quick demo error:', err);
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    sessionStorage.removeItem('armey_reseller_session');
    localStorage.removeItem('armey_reseller_session');
    setReseller(null);
    setMyOrders([]);
    setActiveTab('kalkulator');
  };

  // Handle Upload Foto Dokumen Identitas (KTP / KTM / Kartu Pelajar)
  const handleIdentityPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRegIdentityUploading(true);
    setAuthError('');
    try {
      setRegIdentityPhotoName(file.name);
      // Kompresi resolusi tinggi namun ringan (~100-200 KB)
      const compressedDataUrl = await compressImageClient(file, 1200, 1200, 0.82);
      setRegIdentityPhotoUrl(compressedDataUrl);
    } catch (err: any) {
      console.error('Gagal memproses foto identitas:', err);
      setAuthError('Gagal memproses file foto: ' + (err.message || 'Format tidak didukung'));
    } finally {
      setRegIdentityUploading(false);
      e.target.value = '';
    }
  };

  // Handle Register dengan Validasi Identitas & Pembuatan Akun
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!regEmail.trim()) {
      setAuthError('Email aktif wajib diisi sebagai identitas akun login Anda.');
      return;
    }

    if (regPassword.length < 6) {
      setAuthError('Kata sandi (password) minimal 6 karakter demi keamanan akun.');
      return;
    }

    if (regPassword !== regPasswordConfirm) {
      setAuthError('Konfirmasi kata sandi tidak cocok. Harap periksa kembali pengetikan kata sandi Anda.');
      return;
    }

    if (!regIdentityPhotoUrl) {
      const docLabel = regIdentityType === 'KTM' ? 'Kartu Tanda Mahasiswa (KTM)' : regIdentityType === 'KARTU_PELAJAR' ? 'Kartu Pelajar' : 'KTP';
      setAuthError(`Wajib mengunggah foto ${docLabel} untuk verifikasi identitas resmi.`);
      return;
    }

    setRegLoading(true);

    try {
      const res = await submitResellerApplicationAction({
        fullName: regFullName.trim(),
        storeName: (regStoreName || regFullName).trim(),
        phone: regPhone.trim(),
        email: regEmail.trim(),
        address: regCity.trim(),
        latitude: regLatitude || undefined,
        longitude: regLongitude || undefined,
        gpsAddress: regGpsAddress || undefined,
        isOfficialPartner: true,
        instagram: regInstagram.trim(),
        ktpNumber: regIdentityNumber.trim() || '-',
        ktpPhotoUrl: regIdentityPhotoUrl,
        identityType: regIdentityType,
        identityNumber: regIdentityNumber.trim(),
        identityPhotoUrl: regIdentityPhotoUrl,
        institutionName: regInstitutionName.trim(),
        applicantCategory: regApplicantCategory,
        targetMarket: regTargetMarket.trim(),
        estimatedVolume: regEstimatedVolume,
        salesExperience: regApplicantCategory === 'MAHASISWA' ? 'Mahasiswa / Organisasi Kampus' : 'Mitra Pendaftar Portal Web',
        reason: regReason.trim() || 'Ingin bermitra konveksi tangan pertama dengan sistem produksi estafet AL HIJAZ GARMENT',
        salesOption: regSalesOption,
        password: regPassword,
        username: regEmail.trim()
      });

      if (!res.success) {
        setAuthError(res.error || 'Pendaftaran gagal disimpan.');
        setRegLoading(false);
        return;
      }

      setPendingRegistrationData({
        ...res.data,
        waUrl: res.waUrl
      });
      setAuthSuccess('Pendaftaran berhasil! Akun Anda sedang diverifikasi oleh Tim AL HIJAZ (Maksimal 1x24 jam).');
    } catch (err: any) {
      setAuthError(err.message || 'Gagal mengajukan pendaftaran.');
    } finally {
      setRegLoading(false);
    }
  };

  // Total Statistics
  const totalVolumePcs = useMemo(() => {
    return myOrders.reduce((sum, o) => sum + (o.totalQty || o.quantity || 0), 0);
  }, [myOrders]);

  const totalOmsetNominal = useMemo(() => {
    return myOrders.reduce((sum, o) => sum + (o.totalPrice || o.totalAmount || 0), 0);
  }, [myOrders]);

  // Dynamic Tier Progression based on Volume Pcs or reseller profile tier
  const currentTierKey = useMemo(() => {
    if (totalVolumePcs >= 500) return 'DIAMOND';
    if (totalVolumePcs >= 250) return 'PLATINUM';
    if (totalVolumePcs >= 120) return 'GOLD';
    if (totalVolumePcs >= 50) return 'SILVER';
    if (totalVolumePcs >= 12) return 'BRONZE';
    const profileTier = (reseller?.tier || 'BRONZE').toUpperCase();
    return TIER_DISCOUNTS[profileTier] ? profileTier : 'BRONZE';
  }, [totalVolumePcs, reseller]);

  const currentTier = TIER_DISCOUNTS[currentTierKey] || TIER_DISCOUNTS.BRONZE;

  const tierCardTheme = useMemo(() => {
    return TIER_CARD_THEMES[currentTierKey] || TIER_CARD_THEMES.BRONZE;
  }, [currentTierKey]);

  // Next Tier calculation
  const nextTierInfo = useMemo(() => {
    const tierKeys = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'];
    const currentIndex = tierKeys.indexOf(currentTierKey);
    if (currentIndex >= 0 && currentIndex < tierKeys.length - 1) {
      const nextKey = tierKeys[currentIndex + 1];
      const nextRule = TIER_DISCOUNTS[nextKey];
      const remainingPcs = Math.max(0, nextRule.minQty - totalVolumePcs);
      const prevMin = currentIndex === 0 ? 0 : TIER_DISCOUNTS[tierKeys[currentIndex]].minQty;
      const progressPercent = Math.min(
        100,
        Math.max(0, Math.round(((totalVolumePcs - prevMin) / (nextRule.minQty - prevMin)) * 100))
      );
      return {
        nextTier: nextRule,
        nextTierKey: nextKey,
        remainingPcs,
        progressPercent
      };
    }
    return null; // Already max tier (Diamond)
  }, [currentTierKey, totalVolumePcs]);

  // Gamified Monthly Commission Summary
  const monthlyCommissionSummary = useMemo(() => {
    const discountSaved = totalVolumePcs * currentTier.discountPerPcs;
    const isTargetAchieved = totalVolumePcs >= currentTier.minQty;
    const cashBonusEarned = isTargetAchieved ? currentTier.cashBonus : 0;
    const totalExtraEarnings = discountSaved + cashBonusEarned;

    return {
      discountSaved,
      cashBonusEarned,
      totalExtraEarnings,
      isTargetAchieved
    };
  }, [totalVolumePcs, currentTier]);

  // Status Reseller VIP vs Trial (Anti-Freeloader Feature Gating)
  const isVipReseller = useMemo(() => {
    if (!reseller) return false;
    return depositStatus === 'ACTIVE' || myOrders.length > 0;
  }, [reseller, depositStatus, myOrders]);

  // Handler Copy Link Lacak Klien (White-Label)
  const handleShareTrackingLink = (order: MockOrder) => {
    if (typeof window === 'undefined') return;
    const trackingUrl = `${window.location.origin}/track/${order.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(trackingUrl);
      setShareLinkCopied(order.spkNumber || order.id);
      setTimeout(() => setShareLinkCopied(null), 3000);
    }
  };

  // Handler Share WhatsApp Link Lacak Klien
  const handleWhatsAppShareTracking = (order: MockOrder) => {
    if (typeof window === 'undefined') return;
    const trackingUrl = `${window.location.origin}/track/${order.id}`;
    const storeName = storeBrandName || reseller?.storeName || 'Vendor Apparel';
    const text = `Halo Kak ${order.customerName}! Kami dari ${storeName}. Pesanan apparel Anda (No. SPK: ${order.spkNumber} - ${order.productType}) saat ini sedang aktif dikerjakan di workshop.\n\nAnda dapat memantau live progres pengerjaan pesanan secara transparan melalui tautan tracking resmi berikut:\n${trackingUrl}\n\nTerima kasih atas kepercayaannya.`;
    const waUrl = `https://wa.me/${(order.customerPhone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  // Helper Aging DP (Siklus 3 - 7 Hari Menunggu DP Konsumen)
  const getDaysWaitingDp = (orderDateStr?: string) => {
    if (!orderDateStr) return 1;
    const created = new Date(orderDateStr).getTime();
    if (isNaN(created)) return 1;
    const diff = Date.now() - created;
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
  };

  // Handler Kirim Invoice Resmi via WhatsApp ke Konsumen (White-Label)
  const handleSendWhatsAppInvoice = (order: MockOrder, customUnitPrice?: number) => {
    const phone = order.customerPhone || '';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const targetPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const storeName = storeBrandName || reseller?.storeName || 'Atelier Custom';
    const totalQty = order.totalQty || order.quantity || 12;
    const unitPrice = customUnitPrice || order.basePricePerPcs || 65000;
    const grandTotal = unitPrice * totalQty;
    const dpAmount = Math.round(grandTotal * 0.5);

    const bankName = reseller?.bankName || 'BCA / Mandiri';
    const bankAcc = reseller?.bankAccountNumber || '-';
    const bankHolder = reseller?.bankAccountHolder || storeName;

    let productDetailsSection = `• *Produk:* ${order.productType}\n• *Jumlah:* ${totalQty} Pcs\n• *Harga Satuan:* ${formatRupiah(unitPrice)}`;
    if (order.items && order.items.length > 0) {
      productDetailsSection = `*Rincian Item Pesanan (${order.items.length} Macam - Total ${totalQty} Pcs):*\n` + order.items.map((it, idx) => {
        const itQty = it.totalQty || it.quantity || 1;
        const itPrice = customUnitPrice || it.unitPrice || order.basePricePerPcs || 65000;
        return `${idx + 1}. *${it.productType}* (${it.fabricType || 'Standar'})\n   • Jumlah: ${itQty} pcs × ${formatRupiah(itPrice)} = ${formatRupiah(itQty * itPrice)}`;
      }).join('\n');
    }

    const msg = `Halo Kak ${order.customerName}, terima kasih atas kepercayaannya memesan di *${storeName}*.\n\nBerikut rincian resmi Faktur/Invoice pesanan Anda:\n*No. Invoice:* INV-${order.spkNumber}\n${productDetailsSection}\n*Total Tagihan:* ${formatRupiah(grandTotal)}\n\n*Ketentuan Pembayaran DP 50%:* ${formatRupiah(dpAmount)}\nRekening Pembayaran Resmi:\n• *Bank:* ${bankName}\n• *No. Rekening:* ${bankAcc}\n• *Atas Nama:* ${bankHolder}\n\n*Catatan Pabrik:* Pengerjaan pola, potong bahan kain, dan workshop produksi langsung diproses setelah konfirmasi DP diterima. Invoice ini berlaku selama 7 hari kalender.\n\nTerima kasih banyak kak.`;

    const waUrl = targetPhone 
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');
  };

  // Handler Follow-up WhatsApp untuk Konsumen yang belum DP (Hari 3 - 7)
  const handleSendWhatsAppFollowUpDp = (order: MockOrder, dayCount: number) => {
    const phone = order.customerPhone || '';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const targetPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const storeName = storeBrandName || reseller?.storeName || 'Atelier Custom';
    
    let msg = '';
    if (dayCount <= 3) {
      msg = `Halo Kak ${order.customerName}, salam hangat dari *${storeName}*.\n\nIzin konfirmasi untuk pesanan ${order.productType} (${order.totalQty || order.quantity} pcs) dengan nomor Invoice *#${order.spkNumber}*.\n\nApakah dokumen invoice yang kami kirimkan sudah diterima dengan baik oleh bagian panitia/keuangan? Apabila ada rincian yang perlu disesuaikan, silakan infokan kami ya kak.\n\nTerima kasih banyak kak.`;
    } else if (dayCount <= 5) {
      msg = `Halo Kak ${order.customerName}, kami dari *${storeName}* ingin menginfokan bahwa slot antrean potong & alokasi bahan kain pesanan *#${order.spkNumber}* (${order.productType}) sudah kami amankan di jadwal produksi workshop minggu ini.\n\nAgar antrean pengerjaan tidak tergeser oleh pesanan lain, mohon bantuan konfirmasi transfer DP-nya ya kak.\n\nTerima kasih atas kerjasamanya.`;
    } else {
      msg = `Halo Kak ${order.customerName}, salam dari *${storeName}*.\n\nMenindaklanjuti Invoice *#${order.spkNumber}* (${order.productType}), sistem kami mencatat masa tunggu DP telah memasuki hari ke-${dayCount}.\n\nMohon konfirmasinya apakah pesanan ini tetap lanjut diproduksi kak? Apabila belum ada konfirmasi pembayaran DP, alokasi bahan kain terpaksa kami alihkan ke antrean lain terlebih dahulu.\n\nJika butuh penyesuaian termin, jangan ragu hubungi kami ya kak. Terima kasih.`;
    }

    const waUrl = targetPhone 
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');
  };

  // Financial Summary for Billing & Wallet
  const financialSummary = useMemo(() => {
    let totalOrderValue = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    let unpaidOrdersCount = 0;
    let totalPcs = 0;

    myOrders.forEach((o) => {
      const price = Number(o.totalPrice) || 0;
      const dp = Number(o.dpAmount) || 0;
      const qty = Number(o.totalQty) || 0;
      totalPcs += qty;
      totalOrderValue += price;

      if (o.paymentStatus === 'PAID') {
        totalPaid += price;
      } else if (o.paymentStatus === 'DP_PAID') {
        totalPaid += dp;
        totalRemaining += Math.max(0, price - dp);
        unpaidOrdersCount++;
      } else {
        totalRemaining += price;
        unpaidOrdersCount++;
      }
    });

    return {
      totalOrderValue,
      totalPaid,
      totalRemaining,
      unpaidOrdersCount,
      totalPcs,
      estimatedSavedDiscount: totalPcs * currentTier.discountPerPcs
    };
  }, [myOrders, currentTier]);

  // Filtered Billing Orders
  const filteredBillingOrders = useMemo(() => {
    return myOrders.filter((order) => {
      if (billingFilter === 'UNPAID' && order.paymentStatus === 'PAID') return false;
      if (billingFilter === 'PAID' && order.paymentStatus !== 'PAID') return false;

      if (billingSearch.trim()) {
        const query = billingSearch.toLowerCase();
        const spk = (order.spkNumber || '').toLowerCase();
        const cust = (order.customerName || '').toLowerCase();
        const prod = (order.productType || '').toLowerCase();
        return spk.includes(query) || cust.includes(query) || prod.includes(query);
      }

      return true;
    });
  }, [myOrders, billingFilter, billingSearch]);

  // Filtered Monitoring Orders
  const filteredMonitoringOrders = useMemo(() => {
    return myOrders.filter((order) => {
      if (monitoringStageFilter !== 'ALL') {
        if (monitoringStageFilter === 'ANTREAN') {
          const s = order.productionStatus;
          if (s !== 'WAITING_DP' && s !== 'WAITING_DESIGN' && s !== 'WAITING_APPROVAL' && s !== 'WAITING_PURCHASING') return false;
        } else if (order.productionStatus !== monitoringStageFilter) {
          return false;
        }
      }

      if (monitoringSearch.trim()) {
        const query = monitoringSearch.toLowerCase();
        const spk = (order.spkNumber || '').toLowerCase();
        const cust = (order.customerName || '').toLowerCase();
        const prod = (order.productType || '').toLowerCase();
        return spk.includes(query) || cust.includes(query) || prod.includes(query);
      }

      return true;
    });
  }, [myOrders, monitoringStageFilter, monitoringSearch]);

  // Handler Simpan Profil Toko White-Label
  const handleSaveStoreSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reseller) return;
    const settingsData = {
      storeBrandName,
      storeLogoUrl,
      storePhone,
      storeEmail,
      storeCity,
      storeAddress,
      storeTagline,
      storeFooterNote,
      storeBankName,
      storeBankAccount,
      storeBankHolder
    };
    try {
      localStorage.setItem(`armey_reseller_settings_${reseller.id}`, JSON.stringify(settingsData));
      const updatedReseller: ResellerApplicationData = {
        ...reseller,
        storeName: storeBrandName,
        phone: storePhone,
        email: storeEmail,
        address: storeAddress,
        bankName: storeBankName,
        bankAccountNumber: storeBankAccount,
        bankAccountHolder: storeBankHolder,
        ...((storeLogoUrl ? { logoUrl: storeLogoUrl, customLogoUrl: storeLogoUrl } : {}) as any)
      };
      setReseller(updatedReseller);
      sessionStorage.setItem('armey_reseller_session', JSON.stringify(updatedReseller));
      setSaveSettingsNotice('Profil toko white-label & rekening berhasil disimpan!');
      setTimeout(() => setSaveSettingsNotice(null), 4000);
    } catch (err) {
      console.warn('Gagal menyimpan profil:', err);
    }
  };

  // Handler Upload / Ganti Logo Toko Reseller
  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    try {
      // 1. Kompresi gambar client-side dengan mempertahankan transparansi PNG (max 400x400)
      const compressedDataUrl = await compressImageClient(file, 400, 400, 0.88);
      setStoreLogoUrl(compressedDataUrl);

      // 2. Upload ke storage server secara asinkron
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', 'logos');
        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.url) {
            setStoreLogoUrl(json.url);
          }
        }
      } catch (uploadErr) {
        console.warn('Fallback ke compressed base64 dataUrl:', uploadErr);
      }
    } catch (err) {
      console.error('Gagal memproses file logo:', err);
    } finally {
      setIsUploadingLogo(false);
      if (e.target) e.target.value = '';
    }
  };

  // Handler Aktivasi Deposit Komitmen (100% Saldo Pemotong Pesanan)
  const handleActivateDeposit = () => {
    if (!reseller) return;
    try {
      localStorage.setItem(`armey_reseller_deposit_${reseller.id}`, 'ACTIVE');
      setDepositStatus('ACTIVE');
      setDepositNotice('Selamat! Saldo Deposit Rp 250.000 aktif dan otomatis memotong tagihan SPK pertama Anda. Akses VIP terbuka penuh!');
      setTimeout(() => setDepositNotice(null), 6000);
      setIsDepositModalOpen(false);
    } catch (err) {
      console.warn('Gagal aktivasi deposit:', err);
    }
  };

  // Copy Rekening Bank
  const handleCopyBank = (rekening: string, bankName: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(rekening);
      setCopiedBank(bankName);
      setTimeout(() => setCopiedBank(null), 3000);
    }
  };

  // Listen to PWA install prompt
  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsPwaInstalled(true);
      setDeferredPwaPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleTriggerPwaInstall = () => {
    if (deferredPwaPrompt) {
      deferredPwaPrompt.prompt();
      deferredPwaPrompt.userChoice.then((choice: any) => {
        if (choice.outcome === 'accepted') {
          setIsPwaInstalled(true);
        }
        setDeferredPwaPrompt(null);
      });
    } else {
      setIsPwaModalOpen(true);
    }
  };

  // Simpan Target Bulanan
  const handleSaveTarget = () => {
    if (!reseller) return;
    const targetVal = Math.max(tempTarget, 10);
    setMonthlyTarget(targetVal);
    setIsEditingTarget(false);
    try {
      localStorage.setItem(`armey_reseller_target_${reseller.id}`, targetVal.toString());
    } catch (e) {
      console.warn('Error saving target:', e);
    }
  };

  // CRM: Auto-extract customers from myOrders + manualCustomers
  const allCustomers = useMemo(() => {
    const customerMap: Record<string, ResellerCustomerItem> = {};

    myOrders.forEach((o) => {
      const key = (o.customerPhone || o.customerName || '').trim();
      if (!key) return;

      const orderPrice = Number(o.totalPrice) || 0;
      const orderQty = Number(o.totalQty) || Number(o.quantity) || 0;

      if (!customerMap[key]) {
        customerMap[key] = {
          id: `cust-auto-${o.id}`,
          name: o.customerName,
          phone: o.customerPhone,
          organization: o.organization || '-',
          address: o.shippingAddress || '-',
          totalOrders: 1,
          totalPcs: orderQty,
          totalSpend: orderPrice,
          lastOrderDate: o.orderDate || '-',
          notes: `Pesanan Terakhir: ${o.spkNumber} (${o.productType})`
        };
      } else {
        customerMap[key].totalOrders += 1;
        customerMap[key].totalPcs += orderQty;
        customerMap[key].totalSpend += orderPrice;
      }
    });

    manualCustomers.forEach((c) => {
      const key = (c.phone || c.name).trim();
      if (!customerMap[key]) {
        customerMap[key] = c;
      }
    });

    const list = Object.values(customerMap);
    if (!crmSearch.trim()) return list;

    const query = crmSearch.toLowerCase();
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query) ||
        (c.organization && c.organization.toLowerCase().includes(query))
    );
  }, [myOrders, manualCustomers, crmSearch]);

  // Tambah Konsumen Baru ke CRM
  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reseller || !newCustName.trim() || !newCustPhone.trim()) return;

    const newCust: ResellerCustomerItem = {
      id: `cust-man-${Date.now()}`,
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      organization: newCustOrg.trim() || '-',
      address: newCustAddress.trim() || '-',
      totalOrders: 0,
      totalPcs: 0,
      totalSpend: 0,
      lastOrderDate: formatDateIndo(new Date().toISOString()),
      notes: newCustNotes.trim() || 'Konsumen ditambahkan secara manual'
    };

    const updated = [newCust, ...manualCustomers];
    setManualCustomers(updated);
    try {
      localStorage.setItem(`armey_reseller_crm_${reseller.id}`, JSON.stringify(updated));
    } catch (e) {
      console.warn('Error saving customer:', e);
    }

    setNewCustName('');
    setNewCustPhone('');
    setNewCustOrg('');
    setNewCustAddress('');
    setNewCustNotes('');
    setIsAddCustomerModalOpen(false);
  };

  // Hapus Konsumen Manual
  const handleDeleteCustomer = (id: string) => {
    if (!reseller) return;
    const updated = manualCustomers.filter((c) => c.id !== id);
    setManualCustomers(updated);
    try {
      localStorage.setItem(`armey_reseller_crm_${reseller.id}`, JSON.stringify(updated));
    } catch (e) {
      console.warn('Error deleting customer:', e);
    }
  };

  // Keuangan: Ringkasan Laba Rugi Pribadi & Hutang Piutang Konsumen
  const profitLossSummary = useMemo(() => {
    let clientRevenue = 0;
    let factoryHppCost = 0;
    let accountsReceivable = 0;
    const receivableOrders: MockOrder[] = [];

    myOrders.forEach((o) => {
      const hpp = Number(o.totalPrice) || 0;
      const estimatedClientPrice = Math.round(hpp * 1.3);
      clientRevenue += estimatedClientPrice;
      factoryHppCost += hpp;

      if (o.paymentStatus !== 'PAID') {
        const dp = Number(o.dpAmount) || Math.round(estimatedClientPrice * 0.5);
        const remainingPiutang = estimatedClientPrice - dp;
        accountsReceivable += Math.max(0, remainingPiutang);
        receivableOrders.push(o);
      }
    });

    const totalOperationalExpenses = manualExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const grossProfit = Math.max(0, clientRevenue - factoryHppCost);
    const netProfit = Math.max(0, grossProfit - totalOperationalExpenses);
    const netProfitMargin = clientRevenue > 0 ? Math.round((netProfit / clientRevenue) * 100) : 0;

    return {
      clientRevenue,
      factoryHppCost,
      totalOperationalExpenses,
      grossProfit,
      netProfit,
      netProfitMargin,
      accountsReceivable,
      receivableOrders
    };
  }, [myOrders, manualExpenses]);

  // TODAY_STR for status calculation
  const TODAY_STR = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Dashboard Target Omset State (Default Rp 50.000.000)
  const [monthlyTargetNominal, setMonthlyTargetNominal] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('armey_reseller_target_nominal');
      if (saved) return Number(saved) || 50000000;
    }
    return 50000000;
  });
  const [isEditingTargetNominal, setIsEditingTargetNominal] = useState(false);
  const [tempTargetNominalInput, setTempTargetNominalInput] = useState('50000000');

  // Dashboard Filter & Pagination States
  const [dashboardSubTab, setDashboardSubTab] = useState<'ORDERS' | 'FINANCE' | 'CUSTOMERS'>('ORDERS');
  const [divisionFilter, setDivisionFilter] = useState<string>('ALL');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'URGENT' | 'PRODUCTION' | 'WAITING_PAYMENT'>('ALL');
  const [orderCurrentPage, setOrderCurrentPage] = useState<number>(1);
  const [orderPageSize, setOrderPageSize] = useState<number>(10);

  // Financial Helpers for Reseller
  const resellerPeriodOmzet = profitLossSummary.clientRevenue || totalOmsetNominal;
  const resellerPeriodNetProfit = profitLossSummary.netProfit;
  const resellerNetProfitMargin = profitLossSummary.netProfitMargin;
  const resellerTotalPiutangAmount = profitLossSummary.accountsReceivable;
  const resellerTargetAchievementRate = monthlyTargetNominal > 0 ? Math.min(100, Math.round((resellerPeriodOmzet / monthlyTargetNominal) * 100)) : 0;
  const resellerTotalKasMasuk = Math.max(0, resellerPeriodOmzet - resellerTotalPiutangAmount);
  const resellerTotalKasKeluar = profitLossSummary.factoryHppCost + profitLossSummary.totalOperationalExpenses;
  const resellerNetKasLikuid = Math.max(0, resellerTotalKasMasuk - resellerTotalKasKeluar);

  // Division counts for 7-Station Atelier Relay (Real Reseller Orders)
  const divisionCounts = useMemo(() => {
    const counts = {
      marketing: 0,
      desain: 0,
      purchasing: 0,
      cutting: 0,
      application: 0,
      sewing: 0,
      qcShipping: 0,
    };
    myOrders.forEach((ord) => {
      if (ord.productionStatus === 'COMPLETED' || ord.status === 'DONE' || ord.status === 'CANCELLED') return;
      const status = ord.productionStatus as string;
      if (status === 'WAITING_DP' || status === 'PENDING') counts.marketing++;
      else if (status === 'DESIGN_MOCKUP' || status === 'WAITING_DESIGN' || status === 'WAITING_APPROVAL') counts.desain++;
      else if (status === 'WAITING_PURCHASING') counts.purchasing++;
      else if (status === 'CUTTING') counts.cutting++;
      else if (status === 'APPLICATION') counts.application++;
      else if (status === 'SEWING') counts.sewing++;
      else if (status === 'QC_PACKING' || status === 'WAITING_FINAL_PAYMENT' || status === 'WAITING_SHIPPING' || status === 'SHIPPED') counts.qcShipping++;
    });
    return counts;
  }, [myOrders]);

  const activeRunningOrders = useMemo(() => {
    return myOrders.filter(o => o.productionStatus !== 'COMPLETED' && o.status !== 'DONE' && o.status !== 'CANCELLED');
  }, [myOrders]);

  const overdueOrUrgentOrders = useMemo(() => {
    return myOrders.filter((ord) => {
      const isOverdue = ord.deadline && ord.deadline <= TODAY_STR && ord.productionStatus !== 'COMPLETED';
      return isOverdue || ord.isUrgent;
    });
  }, [myOrders, TODAY_STR]);

  const readyToCollectOrders = useMemo(() => {
    return myOrders.filter((ord) => {
      return (
        ord.paymentStatus !== 'PAID' &&
        (ord.productionStatus === 'QC_PACKING' || ord.productionStatus === 'WAITING_FINAL_PAYMENT' || (ord.productionStatus as string) === 'WAITING_SHIPPING' || (ord.productionStatus as string) === 'SHIPPED')
      );
    });
  }, [myOrders]);

  // Orders and Transactions for AnnualPerformanceGradientChart
  const resellerChartOrders: MockOrder[] = useMemo(() => {
    return myOrders.map((o) => {
      const baseCost = Number(o.totalPrice) || 0;
      const clientPrice = (o as any).clientTotalPrice || Math.round(baseCost * 1.3);
      return {
        ...o,
        totalPrice: clientPrice,
        orderDate: o.orderDate || o.deadline || new Date().toISOString().split('T')[0]
      };
    });
  }, [myOrders]);

  const resellerTransactions: FinancialTransactionItem[] = useMemo(() => {
    const list: FinancialTransactionItem[] = [];
    myOrders.forEach((o) => {
      const orderDate = o.orderDate || o.deadline || new Date().toISOString().split('T')[0];
      const factoryCost = Number(o.totalPrice) || 0;
      if (factoryCost > 0) {
        list.push({
          id: `tx-cost-${o.id}`,
          date: orderDate,
          type: 'EXPENSE',
          category: 'Modal Pabrik AL HIJAZ',
          amount: factoryCost,
          description: `Modal SPK #${o.spkNumber || o.id}`
        });
      }
    });

    manualExpenses.forEach((exp) => {
      list.push({
        id: exp.id,
        date: exp.date || new Date().toISOString().split('T')[0],
        type: 'EXPENSE',
        category: exp.category || 'Operasional Toko',
        amount: Number(exp.amount) || 0,
        description: exp.title || 'Pengeluaran Toko'
      });
    });

    return list;
  }, [myOrders, manualExpenses]);

  // Display orders for the dashboard table (matching Screenshot 3)
  const displayOrders = useMemo(() => {
    return myOrders.filter((ord) => {
      if (divisionFilter !== 'ALL') {
        const status = ord.productionStatus as string;
        if (divisionFilter === 'MARKETING' && !(status === 'WAITING_DP' || status === 'PENDING')) return false;
        if (divisionFilter === 'DESAIN' && !(status === 'DESIGN_MOCKUP' || status === 'WAITING_DESIGN' || status === 'WAITING_APPROVAL')) return false;
        if (divisionFilter === 'PURCHASING' && status !== 'WAITING_PURCHASING') return false;
        if (divisionFilter === 'CUTTING' && status !== 'CUTTING') return false;
        if (divisionFilter === 'APPLICATION' && status !== 'APPLICATION') return false;
        if (divisionFilter === 'SEWING' && status !== 'SEWING') return false;
        if (divisionFilter === 'QC_SHIPPING' && !(status === 'QC_PACKING' || status === 'WAITING_FINAL_PAYMENT' || status === 'WAITING_SHIPPING' || status === 'SHIPPED')) return false;
      }

      if (orderStatusFilter === 'URGENT') {
        const isOverdue = ord.deadline && ord.deadline <= TODAY_STR && ord.productionStatus !== 'COMPLETED';
        if (!isOverdue && !ord.isUrgent) return false;
      } else if (orderStatusFilter === 'PRODUCTION') {
        const isWip = ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(ord.productionStatus || '');
        if (!isWip) return false;
      } else if (orderStatusFilter === 'WAITING_PAYMENT') {
        if (ord.paymentStatus === 'PAID') return false;
      }

      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase();
        const spk = (ord.spkNumber || ord.id || '').toLowerCase();
        const cust = (ord.customerName || '').toLowerCase();
        const ph = (ord.customerPhone || '').toLowerCase();
        const prod = (ord.productType || '').toLowerCase();
        const fabric = (ord.fabricType || '').toLowerCase();
        if (!spk.includes(q) && !cust.includes(q) && !ph.includes(q) && !prod.includes(q) && !fabric.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [myOrders, divisionFilter, orderStatusFilter, orderSearch, TODAY_STR]);

  const paginatedDisplayOrders = useMemo(() => {
    const start = (orderCurrentPage - 1) * orderPageSize;
    return displayOrders.slice(start, start + orderPageSize);
  }, [displayOrders, orderCurrentPage, orderPageSize]);

  const MoneyDisplay = ({
    amount,
    size = 'lg',
    color = 'text-slate-900',
    prefixColor = 'text-slate-400',
    className = '',
  }: {
    amount: number;
    size?: '2xl' | 'xl' | 'lg' | 'md' | 'sm' | 'xs';
    color?: string;
    prefixColor?: string;
    className?: string;
  }) => {
    const formatted = formatRupiah(amount || 0);
    const clean = formatted.replace(/\u00A0/g, ' ').trim();
    const match = clean.match(/^(Rp\.?)\s*(.*)$/i);
    const prefix = match ? match[1] : 'Rp';
    const number = match ? match[2] : clean.replace(/^Rp\.?\s*/i, '');

    const sizeStyles = {
      '2xl': {
        container: 'text-xl sm:text-2xl font-bold tracking-tight',
        prefix: 'text-xs font-semibold mr-1.5',
      },
      'xl': {
        container: 'text-lg sm:text-xl font-bold tracking-tight',
        prefix: 'text-xs font-medium mr-1',
      },
      'lg': {
        container: 'text-base sm:text-lg font-bold tracking-tight',
        prefix: 'text-[11px] font-medium mr-1',
      },
      'md': {
        container: 'text-xs sm:text-sm font-bold tracking-tight',
        prefix: 'text-[10px] font-medium mr-1',
      },
      'sm': {
        container: 'text-xs font-semibold tracking-tight',
        prefix: 'text-[10px] mr-0.5',
      },
      'xs': {
        container: 'text-[11px] font-medium tracking-tight',
        prefix: 'text-[9px] mr-0.5',
      },
    };

    const currentStyle = sizeStyles[size] || sizeStyles.lg;

    return (
      <span className={`inline-flex items-baseline font-sans tabular-nums ${currentStyle.container} ${color} ${className}`}>
        <span className={`${currentStyle.prefix} ${prefixColor} select-none`}>{prefix}</span>
        <span>{number}</span>
      </span>
    );
  };

  const renderStatusBadge = (status?: string) => {
    switch (status) {
      case 'WAITING_DP':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">Menunggu DP</span>;
      case 'DESIGN_MOCKUP':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-200">Desain & Mockup</span>;
      case 'WAITING_PURCHASING':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">Bahan Baku</span>;
      case 'CUTTING':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-orange-50 text-orange-700 border border-orange-200">Pemotongan</span>;
      case 'APPLICATION':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">Sablon / Bordir</span>;
      case 'SEWING':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">Jahit & Perakitan</span>;
      case 'QC_PACKING':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-50 text-teal-700 border border-teal-200">Finishing / Steam</span>;
      case 'WAITING_FINAL_PAYMENT':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-yellow-50 text-yellow-800 border border-yellow-200">Siap Kirim (Tagih Pelunasan)</span>;
      case 'SHIPPED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-50 text-cyan-700 border border-cyan-200">Dikirim</span>;
      case 'COMPLETED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">Selesai</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">{status || 'Diproses'}</span>;
    }
  };

  // Tambah Pengeluaran Kas Operasional Toko
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reseller || !newExpTitle.trim() || newExpAmount <= 0) return;

    const newExp: ResellerExpenseItem = {
      id: `exp-${Date.now()}`,
      date: formatDateIndo(new Date().toISOString()),
      title: newExpTitle.trim(),
      amount: newExpAmount,
      category: newExpCategory,
      notes: newExpNotes.trim()
    };

    const updated = [newExp, ...manualExpenses];
    setManualExpenses(updated);
    try {
      localStorage.setItem(`armey_reseller_expenses_${reseller.id}`, JSON.stringify(updated));
    } catch (e) {
      console.warn('Error saving expense:', e);
    }

    setNewExpTitle('');
    setNewExpAmount(0);
    setNewExpNotes('');
    setIsAddExpenseModalOpen(false);
  };

  // Hapus Pengeluaran Kas
  const handleDeleteExpense = (id: string) => {
    if (!reseller) return;
    const updated = manualExpenses.filter((e) => e.id !== id);
    setManualExpenses(updated);
    try {
      localStorage.setItem(`armey_reseller_expenses_${reseller.id}`, JSON.stringify(updated));
    } catch (e) {
      console.warn('Error deleting expense:', e);
    }
  };

  // Pipeline Workshop Stages Summary
  const pipelineSummary = useMemo(() => {
    const counts = {
      all: myOrders.length,
      antrean: 0,
      cutting: 0,
      application: 0,
      sewing: 0,
      packing: 0,
      shipping: 0,
      completed: 0
    };

    myOrders.forEach((o) => {
      const s = o.productionStatus;
      if (s === 'WAITING_DP' || s === 'WAITING_DESIGN' || s === 'WAITING_APPROVAL' || s === 'WAITING_PURCHASING') counts.antrean++;
      else if (s === 'CUTTING') counts.cutting++;
      else if (s === 'APPLICATION') counts.application++;
      else if (s === 'SEWING') counts.sewing++;
      else if (s === 'QC_PACKING' || s === 'WAITING_FINAL_PAYMENT') counts.packing++;
      else if (s === 'WAITING_SHIPPING') counts.shipping++;
      else if (s === 'COMPLETED') counts.completed++;
    });

    return counts;
  }, [myOrders]);

  // Kalkulator Computations
  const calcResults = useMemo(() => {
    const srpUnit = calcProduct.baseRetailPrice;
    const discountUnit = currentTier.discountPerPcs;
    const sleeveExtra = calcSleeve === 'LONG' ? 10000 : 0;
    
    // Total modal unit reseller
    const resellerCostUnit = Math.max(srpUnit - discountUnit + sleeveExtra, 20000);
    const totalCostNominal = resellerCostUnit * calcQty;

    // Reseller selling calculation
    const clientPriceUnit = calcClientPrice || srpUnit;
    const totalRevenueNominal = clientPriceUnit * calcQty;
    const totalNetProfit = Math.max(totalRevenueNominal - totalCostNominal, 0);

    return {
      srpUnit,
      discountUnit,
      sleeveExtra,
      resellerCostUnit,
      totalCostNominal,
      clientPriceUnit,
      totalRevenueNominal,
      totalNetProfit,
      marginPercent: totalRevenueNominal > 0 ? Math.round((totalNetProfit / totalRevenueNominal) * 100) : 0
    };
  }, [calcProduct, currentTier, calcSleeve, calcQty, calcClientPrice]);

  // Copy Penawaran ke WhatsApp
  const handleCopyWhatsAppOffer = () => {
    const text = [
      `*PENAWARAN RESMI PEMBUATAN APPAREL / SERAGAM*`,
      `Oleh: *${reseller?.storeName || reseller?.fullName || 'Mitra Apparel'}*`,
      ``,
      `*Rincian Spesifikasi:*`,
      `• Produk: *${calcProduct.name}*`,
      `• Pilihan Bahan: *${calcFabric}*`,
      `• Varian Lengan: *${calcSleeve === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'}*`,
      `• Sablon / Bordir: *${calcApplication}*`,
      `• Jumlah Pemesanan: *${calcQty} Pcs*`,
      ``,
      `*Harga Penawaran:*`,
      `• Harga Satuan: *${formatRupiah(calcResults.clientPriceUnit)} / pcs*`,
      `• Total Investasi: *${formatRupiah(calcResults.totalRevenueNominal)}*`,
      ``,
      `*Keunggulan Layanan:*`,
      `• Jahitan rapi standar garment ekspor`,
      `• Gratis preview visual & revisi mockup desain`,
      `• Estimasi pengerjaan on-time dengan monitoring produksi live`,
      ``,
      `Silakan konfirmasi ukuran dan detail desain untuk segera kami masukkan antrean produksi. Terima kasih.`
    ].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 3000);
    }
  };

  // Transfer Kalkulator ke SPK Baru
  const handleApplyCalcToSpk = () => {
    setSpkProduct(calcProduct);
    setSpkFabric(calcFabric);
    setSpkSleeve(calcSleeve);
    setSpkApplication(calcApplication);
    setActiveTab('spk_baru');
  };

  // Mockup File Upload Handler with Compression
  const handleMockupFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingMockup(true);
    setMockupFileName(file.name);
    try {
      const compressed = await compressImageClient(file, 1200, 1200, 0.78);
      setSpkMockupUrl(compressed);
    } catch (err) {
      console.warn('Gagal kompresi foto mockup, menggunakan fallback FileReader:', err);
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setSpkMockupUrl(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsCompressingMockup(false);
    }
  };

  // SPK Baru Computations untuk Item yang sedang aktif
  const currentItemQty = useMemo(() => {
    return Object.values(spkSizes).reduce((a, b) => a + (Number(b) || 0), 0);
  }, [spkSizes]);

  const currentItemCostEstimate = useMemo(() => {
    const srpUnit = spkProduct.baseRetailPrice;
    const discountUnit = currentTier.discountPerPcs;
    const sleeveExtra = spkSleeve === 'LONG' ? 10000 : 0;
    const baseUnit = Math.max(srpUnit - discountUnit + sleeveExtra, 20000);

    let jumboExtraTotal = 0;
    if (spkSizes['XXL']) jumboExtraTotal += spkSizes['XXL'] * 5000;
    if (spkSizes['XXXL']) jumboExtraTotal += spkSizes['XXXL'] * 10000;

    const totalCost = (baseUnit * currentItemQty) + jumboExtraTotal;
    const dpRequired = Math.round(totalCost * 0.5);

    return {
      baseUnit,
      totalCost,
      dpRequired
    };
  }, [spkProduct, currentTier, spkSleeve, spkSizes, currentItemQty]);

  // Handler: Tambahkan produk saat ini ke antrean multi-item SPK
  const handleAddItemToQueue = () => {
    if (currentItemQty <= 0) {
      alert('Mohon masukkan minimal 1 pcs ukuran baju untuk produk ini terlebih dahulu.');
      return;
    }

    const newItem: OrderItem = {
      id: `item-${Date.now()}-${queuedItems.length + 1}`,
      productType: spkProduct.name,
      fabricType: spkFabric,
      fabricColor: spkColor,
      sleeveType: spkSleeve,
      applicationType: spkApplication,
      quantity: currentItemQty,
      totalQty: currentItemQty,
      unitPrice: currentItemCostEstimate.baseUnit,
      totalPrice: currentItemCostEstimate.totalCost,
      subtotal: currentItemCostEstimate.totalCost,
      mockupUrl: spkMockupUrl || undefined,
      sizes: Object.entries(spkSizes)
        .filter(([_, qty]) => (Number(qty) || 0) > 0)
        .map(([size, qty]) => ({
          size,
          qty: Number(qty),
          surcharge: size === 'XXL' ? 5000 : size === 'XXXL' ? 10000 : 0
        })),
      notes: spkNotes
    };

    setQueuedItems((prev) => [...prev, newItem]);

    // Reset ukuran & mockup untuk produk berikutnya
    setSpkSizes({
      S: 0,
      M: 0,
      L: 0,
      XL: 0,
      XXL: 0,
      XXXL: 0
    });
    setSpkMockupUrl('');
    setMockupFileName('');
    setSpkNotes('');
  };

  // Handler: Hapus item dari antrean multi-item
  const handleRemoveItemFromQueue = (index: number) => {
    setQueuedItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Combined Totals (Semua item di antrean + item aktif jika ada)
  const combinedTotalQty = useMemo(() => {
    const fromQueue = queuedItems.reduce((acc, it) => acc + (it.totalQty || it.quantity || 0), 0);
    return fromQueue + currentItemQty;
  }, [queuedItems, currentItemQty]);

  const combinedTotalCost = useMemo(() => {
    const fromQueue = queuedItems.reduce((acc, it) => acc + (it.subtotal || it.totalPrice || 0), 0);
    const fromCurrent = currentItemQty > 0 ? currentItemCostEstimate.totalCost : 0;
    return fromQueue + fromCurrent;
  }, [queuedItems, currentItemQty, currentItemCostEstimate]);

  const combinedDpRequired = useMemo(() => {
    return Math.round(combinedTotalCost * 0.5);
  }, [combinedTotalCost]);

  // Submit SPK Baru (Mendukung Multi-Item & Single Item)
  const handleSubmitSpk = async (e: React.FormEvent) => {
    e.preventDefault();

    // Susun semua item yang akan dikirim
    const allItemsToSubmit: OrderItem[] = [...queuedItems];
    if (currentItemQty > 0) {
      allItemsToSubmit.push({
        id: `item-${Date.now()}-${allItemsToSubmit.length + 1}`,
        productType: spkProduct.name,
        fabricType: spkFabric,
        fabricColor: spkColor,
        sleeveType: spkSleeve,
        applicationType: spkApplication,
        quantity: currentItemQty,
        totalQty: currentItemQty,
        unitPrice: currentItemCostEstimate.baseUnit,
        totalPrice: currentItemCostEstimate.totalCost,
        subtotal: currentItemCostEstimate.totalCost,
        mockupUrl: spkMockupUrl || undefined,
        sizes: Object.entries(spkSizes)
          .filter(([_, qty]) => (Number(qty) || 0) > 0)
          .map(([size, qty]) => ({
            size,
            qty: Number(qty),
            surcharge: size === 'XXL' ? 5000 : size === 'XXXL' ? 10000 : 0
          })),
        notes: spkNotes
      });
    }

    if (allItemsToSubmit.length === 0) {
      alert('Mohon masukkan minimal 1 produk dengan rincian ukuran.');
      return;
    }

    const finalTotalQty = allItemsToSubmit.reduce((acc, it) => acc + (it.totalQty || it.quantity || 0), 0);
    if (finalTotalQty < 12) {
      alert(`Total kuantitas pesanan (${finalTotalQty} pcs) belum mencapai minimal pemesanan reseller (min. 12 pcs).`);
      return;
    }

    setIsSubmittingSpk(true);
    setSpkSubmitSuccess(null);

    try {
      const generatedSpk = generateSpkNumber(myOrders);
      const finalTotalCost = allItemsToSubmit.reduce((acc, it) => acc + (it.subtotal || it.totalPrice || 0), 0);
      const primaryItem = allItemsToSubmit[0];
      const multiSuffix = allItemsToSubmit.length > 1 ? ` (+${allItemsToSubmit.length - 1} produk lainnya)` : '';

      // Agregasi ukuran seluruh item untuk kompatibilitas data
      const aggregatedSizes: { size: string; qty: number; surcharge: number }[] = [];
      allItemsToSubmit.forEach((item) => {
        if (item.sizes) {
          item.sizes.forEach((sz) => {
            const existing = aggregatedSizes.find((s) => s.size === sz.size);
            if (existing) {
              existing.qty += sz.qty;
            } else {
              aggregatedSizes.push({ size: sz.size, qty: sz.qty, surcharge: sz.surcharge || 0 });
            }
          });
        }
      });

      const newOrderPayload: MockOrder = {
        id: `ord-reseller-${Date.now()}`,
        spkNumber: generatedSpk,
        quotationNumber: `Q-RES-${Date.now().toString().slice(-6)}`,
        customerName: spkCustomerName,
        customerPhone: spkCustomerPhone,
        customerAddress: spkCustomerAddress,
        organization: `${reseller?.storeName || 'Reseller'} Dropship`,
        productType: `${primaryItem.productType}${multiSuffix}`,
        fabricType: primaryItem.fabricType,
        fabricColor: primaryItem.fabricColor || 'Sesuai Rincian Item',
        sleeveType: primaryItem.sleeveType || 'SHORT',
        applicationType: primaryItem.applicationType || 'Sesuai Rincian Item',
        sizes: aggregatedSizes,
        totalQty: finalTotalQty,
        quantity: finalTotalQty,
        basePricePerPcs: Math.round(finalTotalCost / finalTotalQty),
        moqSurchargePerPcs: 0,
        totalPrice: finalTotalCost,
        totalAmount: finalTotalCost,
        dpAmount: 0,
        remainingAmount: finalTotalCost,
        paymentStatus: 'UNPAID',
        productionStatus: 'WAITING_DP',
        designStatus: 'DRAFT',
        mockupUrl: primaryItem.mockupUrl || spkMockupUrl || undefined,
        deadline: new Date(Date.now() + 14 * 86400000).toISOString(),
        orderDate: new Date().toISOString(),
        notes: allItemsToSubmit
          .map((it, idx) => `[Item ${idx + 1}: ${it.productType} (${it.fabricType}) - ${it.totalQty} pcs${it.notes ? ` - Catatan: ${it.notes}` : ''}]`)
          .join('\n'),
        orderSource: 'Reseller Portal (Dropship)',
        // Data Khusus Reseller Dropship & Multi-Item
        isResellerOrder: true,
        resellerId: reseller?.id,
        resellerName: reseller?.fullName,
        resellerPhone: reseller?.phone,
        dropshipSenderName: reseller?.storeName || reseller?.fullName,
        dropshipSenderPhone: reseller?.phone,
        resellerTier: currentTierKey,
        resellerDiscountApplied: currentTier.discountPerPcs * finalTotalQty,
        items: allItemsToSubmit
      };

      const result = await createNewOrder(newOrderPayload);

      if (result.success && result.data) {
        setSpkSubmitSuccess(
          `SPK ${generatedSpk} (${allItemsToSubmit.length} produk, total ${finalTotalQty} pcs) berhasil dibuat dan otomatis terdaftar di antrean workshop produksi AL HIJAZ!`
        );
        setJustSubmittedOrder(result.data);
        if (reseller) {
          loadResellerOrders(reseller);
        }
        setSpkCustomerName('');
        setSpkCustomerPhone('');
        setSpkCustomerAddress('');
        setSpkMockupUrl('');
        setMockupFileName('');
        setSpkNotes('');
        setQueuedItems([]);
        setSpkSizes({
          S: 6,
          M: 12,
          L: 12,
          XL: 6,
          XXL: 0,
          XXXL: 0
        });
      } else {
        alert(result.error || 'Gagal mengirim SPK pesanan.');
      }
    } catch (err: any) {
      alert(`Terjadi kesalahan: ${err.message}`);
    } finally {
      setIsSubmittingSpk(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/30 flex flex-col items-center justify-center p-4">
        <RefreshCw className="h-8 w-8 text-amber-500 animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Portal Mitra Reseller AL HIJAZ GARMENT...</p>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: AUTH GATE (LOGIN / DAFTAR RESELLER) - HIGH-IMPACT SHOWCASE
  // =========================================================================
  if (!reseller) {
    return (
      <ResellerAuthGateView
        authTab={authTab}
        setAuthTab={setAuthTab}
        authError={authError}
        setAuthError={setAuthError}
        authSuccess={authSuccess}
        loginIdentifier={loginIdentifier}
        setLoginIdentifier={setLoginIdentifier}
        loginPassword={loginPassword}
        setLoginPassword={setLoginPassword}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        loginLoading={loginLoading}
        handleLogin={handleLogin}
        handleQuickDemoLogin={handleQuickDemoLogin}
        pendingRegistrationData={pendingRegistrationData}
        setPendingRegistrationData={setPendingRegistrationData}
        handleRegister={handleRegister}
        regFullName={regFullName}
        setRegFullName={setRegFullName}
        regStoreName={regStoreName}
        setRegStoreName={setRegStoreName}
        regPhone={regPhone}
        setRegPhone={setRegPhone}
        regCity={regCity}
        setRegCity={setRegCity}
        regInstagram={regInstagram}
        setRegInstagram={setRegInstagram}
        regLatitude={regLatitude}
        regLongitude={regLongitude}
        handleDetectGps={handleDetectGps}
        isDetectingGps={isDetectingGps}
        gpsStatusMsg={gpsStatusMsg}
        regIdentityType={regIdentityType}
        setRegIdentityType={setRegIdentityType}
        regIdentityNumber={regIdentityNumber}
        setRegIdentityNumber={setRegIdentityNumber}
        regInstitutionName={regInstitutionName}
        setRegInstitutionName={setRegInstitutionName}
        regIdentityPhotoUrl={regIdentityPhotoUrl}
        regIdentityPhotoName={regIdentityPhotoName}
        regIdentityUploading={regIdentityUploading}
        handleIdentityPhotoUpload={handleIdentityPhotoUpload}
        regApplicantCategory={regApplicantCategory}
        setRegApplicantCategory={setRegApplicantCategory}
        regEstimatedVolume={regEstimatedVolume}
        setRegEstimatedVolume={setRegEstimatedVolume}
        regTargetMarket={regTargetMarket}
        setRegTargetMarket={setRegTargetMarket}
        regSalesOption={regSalesOption}
        setRegSalesOption={setRegSalesOption}
        regEmail={regEmail}
        setRegEmail={setRegEmail}
        regPassword={regPassword}
        setRegPassword={setRegPassword}
        regPasswordConfirm={regPasswordConfirm}
        setRegPasswordConfirm={setRegPasswordConfirm}
        showRegPassword={showRegPassword}
        setShowRegPassword={setShowRegPassword}
        showRegPasswordConfirm={showRegPasswordConfirm}
        setShowRegPasswordConfirm={setShowRegPasswordConfirm}
        regLoading={regLoading}
      />
    );
  }

  // =========================================================================
  // VIEW 2: PORTAL RESELLER (AFTER LOGIN) - FRESH LIGHT WITH ORNAMENTS
  // =========================================================================
  return (
    <div className="h-screen w-full bg-gradient-to-br from-[#faf8ff] via-[#f5f3ff] to-[#eef2ff] text-slate-800 flex flex-col md:flex-row relative selection:bg-purple-500 selection:text-white overflow-hidden">
      {/* Background Atmosphere: Diffused Luxury Light Orbs & Crisp Micro-Grid matching Login Gate */}
      <div className="fixed -top-40 -left-40 w-[650px] h-[650px] bg-purple-300/30 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed top-1/4 -right-40 w-[650px] h-[650px] bg-indigo-300/25 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed -bottom-40 left-1/3 w-[550px] h-[550px] bg-purple-200/35 rounded-full blur-[130px] pointer-events-none" />
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#e0e7ff_1px,transparent_1px),linear-gradient(to_bottom,#e0e7ff_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_85%_75%_at_50%_35%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />

      {/* Atelier Craftsmanship & Garment Manufacturing Background Ornaments */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0">
        {/* Subtle Tailor Cutting Seam Guides & Stitch Lines */}
        <svg className="absolute w-full h-full opacity-35" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="atelier-stitch" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 0 20 L 40 20" fill="none" stroke="#c084fc" strokeWidth="0.75" strokeDasharray="3 5" opacity="0.4" />
            </pattern>
            <pattern id="atelier-crosshairs" width="160" height="160" patternUnits="userSpaceOnUse">
              <path d="M 80 72 L 80 88 M 72 80 L 88 80" fill="none" stroke="#a855f7" strokeWidth="1" opacity="0.35" />
              <circle cx="80" cy="80" r="1.5" fill="#a855f7" opacity="0.4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#atelier-crosshairs)" />
        </svg>

        {/* Tailor Curved Pattern Blueprint Lines */}
        <svg className="absolute top-10 right-10 w-[520px] h-[520px] text-purple-600/10" viewBox="0 0 500 500" fill="none" stroke="currentColor">
          {/* Garment Neckline & Raglan Arc */}
          <path d="M 50 120 C 180 40, 320 40, 450 120" strokeWidth="1.5" strokeDasharray="6 6" />
          <path d="M 70 160 C 200 90, 300 90, 430 160" strokeWidth="1" strokeDasharray="3 3" />
          {/* Tailor Measurement Tick Marks */}
          <path d="M 120 75 L 120 85 M 170 60 L 170 70 M 220 52 L 220 62 M 270 52 L 270 62 M 320 60 L 320 70 M 370 75 L 370 85" strokeWidth="1.2" />
          <text x="210" y="44" fill="currentColor" fontSize="8" fontFamily="monospace" letterSpacing="2" opacity="0.7">PATTERN CURVE - 24S</text>
        </svg>

        <svg className="absolute bottom-20 left-12 w-[460px] h-[460px] text-indigo-600/10 hidden md:block" viewBox="0 0 500 500" fill="none" stroke="currentColor">
          {/* Garment Hip / Hemline Curve */}
          <path d="M 40 380 C 180 440, 320 440, 460 380" strokeWidth="1.5" strokeDasharray="6 6" />
          <path d="M 60 350 C 190 410, 310 410, 440 350" strokeWidth="1" strokeDasharray="4 4" />
          <text x="190" y="450" fill="currentColor" fontSize="8" fontFamily="monospace" letterSpacing="2" opacity="0.7">HEM SPEC // TOLERANCE ±0.5CM</text>
        </svg>

        {/* Minimalist Watermark: Atelier Shears / Tailor Scissor Blueprint Outline */}
        <div className="absolute top-1/3 -right-16 w-80 h-80 opacity-[0.035] text-purple-900 pointer-events-none rotate-12">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full">
            <circle cx="6" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <line x1="20" y1="4" x2="8.12" y2="15.88" />
            <line x1="14.47" y1="14.48" x2="20" y2="20" />
            <line x1="8.12" y1="8.12" x2="12" y2="12" />
          </svg>
        </div>

        {/* Minimalist Watermark: Garment Apparel Contour Outline */}
        <div className="absolute bottom-1/4 -left-20 w-80 h-80 opacity-[0.03] text-indigo-950 pointer-events-none -rotate-6">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full">
            <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
          </svg>
        </div>

        {/* Precision Coordinate Tags in Corners */}
        <div className="absolute top-4 left-72 text-[9px] font-mono tracking-widest text-purple-900/15 uppercase font-bold hidden lg:block">
          AL HIJAZ ATELIER SPEC // FABRIC 100% COMBED & DRILL // REF. 2026-HQ
        </div>
        <div className="absolute bottom-4 right-12 text-[9px] font-mono tracking-widest text-indigo-900/15 uppercase font-bold hidden lg:block">
          ESTAFET WORKSHOP PROTOCOL // CUTTING - SEWING - EMBROIDERY - FINISHING
        </div>
      </div>

      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR RESELLER LENGKAP SEPERTI DASHBOARD INTERNAL ERP */}
      <aside className={`
        fixed md:static top-0 left-0 z-50 md:z-20 h-full w-72 min-w-[18rem] bg-white/95 backdrop-blur-xl border-r border-purple-100/90 shadow-[4px_0_30px_rgba(124,58,237,0.03)] flex flex-col justify-between p-3.5 overflow-y-auto shrink-0 transition-transform duration-300
        ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="space-y-4">
          {/* Header Brand */}
          <div className="px-2 py-1.5 flex items-center justify-between border-b border-purple-50 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-purple-600/30">
                AR
              </div>
              <div>
                <h1 className="text-xs font-black tracking-tight text-slate-900 uppercase">AL HIJAZ GARMENT</h1>
                <p className="text-[10px] font-bold text-purple-700 tracking-wider uppercase">PORTAL MITRA RESELLER</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="md:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Unified Reseller Identity Card */}
          <div className="p-3 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-2 transition-all">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-purple-100/70 border border-purple-200 text-purple-700 flex items-center justify-center font-bold shrink-0 overflow-hidden p-0.5 shadow-2xs">
                {storeLogoUrl ? (
                  <img src={storeLogoUrl} alt="Logo Brand" className="max-h-full max-w-full object-contain" />
                ) : (
                  <Store className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-xs truncate text-slate-900 block" title={storeBrandName || reseller.storeName || reseller.fullName}>
                    {storeBrandName || reseller.storeName || reseller.fullName}
                  </span>
                  <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${tierCardTheme.tierBadgeClass}`}>
                    {tierCardTheme.tierBadgeText}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 truncate block mt-0.5">
                  {reseller.fullName}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[10px]">
              <span className="text-slate-500 font-medium">Diskon Tier:</span>
              <span className="font-mono font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded">
                -{formatRupiah(currentTier.discountPerPcs)}/pcs
              </span>
            </div>
          </div>

          {/* Main Navigation Menu */}
          <div className="space-y-4">
            {/* Section 1: Operasional & Produksi */}
            <div className="space-y-1">
              <span className="px-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400 block pt-1">
                Operasional & Order
              </span>

              {/* ASISTEN OWNER (TANYA MEY) */}
              <button
                type="button"
                onClick={() => {
                  setIsAiAssistantOpen(true);
                  setIsMobileSidebarOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer bg-purple-50 hover:bg-purple-100/80 text-purple-950 border border-purple-200 shadow-2xs group"
              >
                <div className="flex items-center gap-2.5">
                  <MeyAnimatedAvatar size="sm" isTalking={false} showOnlineBadge={false} />
                  <span>Asisten Owner</span>
                </div>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-purple-700 text-white tracking-wide">
                  MEY AI
                </span>
              </button>

              {/* 1. Beranda & Target */}
              <button
                type="button"
                onClick={() => { setActiveTab('beranda'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'beranda'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BarChart3 className={`h-4 w-4 ${activeTab === 'beranda' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Beranda & Target</span>
                </div>
                {activeTab === 'beranda' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 2. Tabel Produksi Live */}
              <button
                type="button"
                onClick={() => { setActiveTab('monitoring'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'monitoring'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Package className={`h-4 w-4 ${activeTab === 'monitoring' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Tabel Produksi Live</span>
                </div>
                {myOrders.length > 0 && (
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                    activeTab === 'monitoring' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-800'
                  }`}>
                    {myOrders.length}
                  </span>
                )}
              </button>

              {/* 3. Buat SPK Baru */}
              <button
                type="button"
                onClick={() => { setActiveTab('spk_baru'); setIsOrderModalOpen(true); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'spk_baru'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <PlusCircle className={`h-4 w-4 ${activeTab === 'spk_baru' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Buat SPK Dropship</span>
                </div>
                {activeTab === 'spk_baru' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 4. Kalkulator & Margin */}
              <button
                type="button"
                onClick={() => { setActiveTab('kalkulator'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'kalkulator'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Calculator className={`h-4 w-4 ${activeTab === 'kalkulator' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Kalkulator & Margin</span>
                </div>
                {activeTab === 'kalkulator' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>
            </div>

            {/* Section 2: CRM & Keuangan Pribadi Reseller */}
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <span className="px-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Manajemen Bisnis Reseller
              </span>

              {/* 5. Database Konsumen (CRM) */}
              <button
                type="button"
                onClick={() => { setActiveTab('database_konsumen'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'database_konsumen'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className={`h-4 w-4 ${activeTab === 'database_konsumen' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Buku Pelanggan (CRM)</span>
                </div>
                {allCustomers.length > 0 ? (
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                    activeTab === 'database_konsumen' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {allCustomers.length}
                  </span>
                ) : (
                  activeTab === 'database_konsumen' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />
                )}
              </button>

              {/* 6. Laporan Laba Rugi Otomatis Tersinkronisasi */}
              <button
                type="button"
                onClick={() => { setActiveTab('laporan_laba_rugi'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'laporan_laba_rugi'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <TrendingUp className={`h-4 w-4 ${activeTab === 'laporan_laba_rugi' ? 'text-white' : 'text-emerald-600'}`} />
                  <span>Laporan Laba Rugi</span>
                </div>
                {activeTab === 'laporan_laba_rugi' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 6b. Keuangan & Piutang Pribadi */}
              <button
                type="button"
                onClick={() => { setActiveTab('keuangan_pribadi'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'keuangan_pribadi'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Wallet className={`h-4 w-4 ${activeTab === 'keuangan_pribadi' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Keuangan & Piutang</span>
                </div>
                {activeTab === 'keuangan_pribadi' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 7. Tagihan & Invoice Dropship */}
              <button
                type="button"
                onClick={() => { setActiveTab('tagihan_dompet'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'tagihan_dompet'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Receipt className={`h-4 w-4 ${activeTab === 'tagihan_dompet' ? 'text-white' : 'text-amber-600'}`} />
                  <span>Tagihan & Invoice</span>
                </div>
                {financialSummary.unpaidOrdersCount > 0 ? (
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    {financialSummary.unpaidOrdersCount} Pending
                  </span>
                ) : (
                  activeTab === 'tagihan_dompet' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />
                )}
              </button>
            </div>

            {/* Section 3: Katalog, Toko & Aset */}
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <span className="px-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Katalog & Toko White-Label
              </span>

              {/* 8. Katalog & Stok Kain Workshop */}
              <button
                type="button"
                onClick={() => { setActiveTab('katalog_bahan'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'katalog_bahan'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className={`h-4 w-4 ${activeTab === 'katalog_bahan' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Katalog & Stok Kain</span>
                </div>
                {activeTab === 'katalog_bahan' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 8B. Tabel Produk & Estimasi Harga Jual (121 Item) */}
              <button
                type="button"
                onClick={() => { setActiveTab('tabel_produk'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'tabel_produk'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Tag className={`h-4 w-4 ${activeTab === 'tabel_produk' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Tabel Produk & Harga</span>
                </div>
                {activeTab === 'tabel_produk' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 9. Pengaturan Toko White-Label */}
              <button
                type="button"
                onClick={() => { setActiveTab('pengaturan_toko'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'pengaturan_toko'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Settings className={`h-4 w-4 ${activeTab === 'pengaturan_toko' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Pengaturan Toko</span>
                </div>
                {activeTab === 'pengaturan_toko' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>

              {/* 10. Senjata Promosi & Mockup */}
              <button
                type="button"
                onClick={() => { setActiveTab('bank_aset'); setIsMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'bank_aset'
                    ? 'bg-purple-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-purple-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Download className={`h-4 w-4 ${activeTab === 'bank_aset' ? 'text-white' : 'text-purple-600'}`} />
                  <span>Senjata Promosi & Aset</span>
                </div>
                {activeTab === 'bank_aset' && <ChevronRight className="h-3.5 w-3.5 text-white/80" />}
              </button>
            </div>
          </div>

          {/* Banner PWA Install di HP */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleTriggerPwaInstall}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                  <Smartphone className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-slate-800 block truncate group-hover:text-indigo-600">
                    Pasang Aplikasi di HP
                  </span>
                  <span className="text-[9px] text-slate-500 block truncate">
                    Akses cepat tanpa browser (PWA)
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Informasi & Kontak Workshop */}
          <div className="space-y-1 pt-2 border-t border-slate-100">
            <span className="px-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Pusat Panduan
            </span>

            <button
              type="button"
              onClick={() => setIsTierModalOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>Jenjang Tier & Diskon</span>
            </button>

            <a
              href="https://wa.me/6282125633154?text=Halo%20Admin%20Workshop%20ARMEY,%20saya%20mitra%20reseller%20ingin%20konsultasi%20pesanan"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-all"
            >
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-emerald-600" />
                <span>CS Workshop AL HIJAZ</span>
              </div>
              <span className="font-mono text-[10px] text-slate-500 font-medium">0821-2563-3154</span>
            </a>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-3 border-t border-slate-100 space-y-1.5">
          <Link
            href="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            <span>Portal Utama ERP</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-rose-500" />
            <span>Keluar Akun Mitra</span>
          </button>
        </div>
      </aside>

      {/* MAIN COLUMN: TOP NAVBAR + CONTENT */}
      <div className="flex-1 h-full flex flex-col min-w-0 overflow-y-auto relative">
        {/* TOP NAVBAR RESELLER */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer shrink-0"
              title="Buka Menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 truncate max-w-[150px] xs:max-w-[190px] sm:max-w-none">
                  {activeTab === 'beranda' && 'Beranda & Target Penjualan'}
                  {activeTab === 'monitoring' && 'Monitoring SPK'}
                  {activeTab === 'spk_baru' && 'Input SPK Baru'}
                  {activeTab === 'kalkulator' && 'Kalkulator Harga'}
                  {activeTab === 'database_konsumen' && 'Buku Pelanggan'}
                  {activeTab === 'laporan_laba_rugi' && 'Laporan Laba Rugi'}
                  {activeTab === 'keuangan_pribadi' && 'Keuangan & Piutang'}
                  {activeTab === 'tagihan_dompet' && 'Manajemen Tagihan'}
                  {activeTab === 'tabel_produk' && 'Tabel Produk'}
                  {activeTab === 'katalog_bahan' && 'Katalog Stok Kain'}
                  {activeTab === 'pengaturan_toko' && 'Pengaturan Toko'}
                  {activeTab === 'bank_aset' && 'Bank Aset Promosi'}
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-800 border border-purple-200 shrink-0">
                  <ShieldCheck className="h-3 w-3 text-purple-600" />
                  Mitra Resmi
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block truncate">
                Portal Reseller • <span className="text-slate-600 font-semibold">{storeBrandName || reseller.storeName || reseller.fullName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span>Diskon: <strong className="text-purple-700 font-mono">-{formatRupiah(currentTier.discountPerPcs)}/pcs</strong></span>
            </div>

            <button
              type="button"
              onClick={() => setIsOrderModalOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xs:inline">Buat SPK Baru</span>
              <span className="xs:hidden">SPK Baru</span>
            </button>
          </div>
        </header>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 relative z-10">
        {/* ========================================================================= */}
        {/* TAB 0: BERANDA & RINGKASAN TARGET BISNIS RESELLER (MEKARI / PAPER.ID STYLE) */}
        {/* ========================================================================= */}
        {activeTab === 'beranda' && (
          <div className="space-y-6">
            {depositNotice && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-2xs animate-in fade-in">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>{depositNotice}</span>
              </div>
            )}

            {/* Top Merchant Profile & Welcome Card (Clean Luxury Glass Atelier) */}
            <div className="bg-white/95 backdrop-blur-xl border border-purple-100/90 rounded-3xl p-4 sm:p-6 shadow-[0_10px_35px_rgba(124,58,237,0.06)] flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-purple-400/10 via-indigo-400/5 to-transparent rounded-full blur-3xl pointer-events-none" />
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 relative z-10 min-w-0 flex-1">
                <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center font-black text-lg sm:text-xl shadow-md shadow-purple-600/30 ring-4 ring-purple-100/80 shrink-0 overflow-hidden p-1">
                  {storeLogoUrl ? (
                    <img src={storeLogoUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
                  ) : (
                    (storeBrandName || reseller.storeName || reseller.fullName || 'M').charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate max-w-[200px] xs:max-w-[260px] sm:max-w-none">
                      {storeBrandName || reseller.storeName || reseller.fullName}
                    </h1>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 ${currentTier.badge}`}>
                      <Award className="h-3 w-3" />
                      <span>{currentTier.label}</span>
                    </span>
                    {isVipReseller ? (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shrink-0">
                        <ShieldCheck className="h-3 w-3 text-emerald-600" /> PRO VERIFIED
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1 shrink-0">
                        <ShieldAlert className="h-3 w-3 text-amber-600" /> TRIAL MITRA
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2 flex-wrap text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold text-purple-950 bg-purple-50/90 px-2 py-0.5 rounded-lg border border-purple-200/60 text-[11px]">
                      <User className="h-3 w-3 text-purple-600 shrink-0" />
                      <span className="truncate max-w-[130px] sm:max-w-none">Pemilik: <strong>{reseller.fullName}</strong></span>
                    </span>
                    <span className="inline-flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200 text-slate-600 font-mono text-[10px] sm:text-[11px] shrink-0">
                      ID: #{reseller.id}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200 text-slate-600 font-mono text-[10px] sm:text-[11px] shrink-0">
                      WA: {reseller.phone}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-purple-50 flex items-center justify-between gap-2 flex-wrap text-[10px] sm:text-xs text-slate-500">
                    <span>Diskon Modal: <strong className="text-emerald-600 font-mono font-bold">-{formatRupiah(currentTier.discountPerPcs)}/pcs</strong></span>
                    <span className="text-slate-400">CS AL HIJAZ: <strong className="text-slate-700 font-mono">0821-2563-3154</strong></span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: 2x2 Clean Grid on Mobile, Flex on Desktop */}
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full lg:w-auto shrink-0 relative z-10 pt-2 sm:pt-0 border-t sm:border-t-0 border-purple-100/70">
                <button
                  type="button"
                  onClick={() => setIsAiAssistantOpen(true)}
                  className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-800 hover:to-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-purple-600/25 active:scale-95"
                >
                  <MeyAnimatedAvatar size="sm" isTalking={false} showOnlineBadge={false} />
                  <span>Asisten Owner</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCatalogGeneratorModalOpen(true)}
                  className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 text-xs font-bold border border-purple-200/90 flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                  <span>E-Katalog</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('kalkulator')}
                  className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Calculator className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                  <span>Kalkulator</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(true)}
                  className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md shadow-purple-600/25 active:scale-95"
                >
                  <PlusCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Buat SPK Baru</span>
                </button>
              </div>
            </div>

            {/* Anti-Freeloader VIP vs Trial Banner (Luxury Dual-Tone Glass Banner) */}
            {isVipReseller ? (
              <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-white/90 backdrop-blur-xl border border-emerald-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 shadow-[0_8px_25px_rgba(16,185,129,0.06)] relative overflow-hidden">
                <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-emerald-600 text-white flex items-center justify-center font-black shadow-md shadow-emerald-500/25 shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span className="font-black text-emerald-950 text-xs sm:text-sm">Status Kemitraan: PRO VERIFIED</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-300 shrink-0">Akses Penuh VIP</span>
                    </div>
                    <p className="text-[11px] text-emerald-800/90 mt-0.5 leading-relaxed">
                      {depositStatus === 'ACTIVE' 
                        ? 'Saldo Deposit Aktif Rp 250.000 (Otomatis memotong tagihan SPK pertama Anda). Generator E-Katalog & Download Foto HD aktif penuh.' 
                        : 'Akun Anda aktif terverifikasi dengan riwayat transaksi SPK di workshop AL HIJAZ. Seluruh fasilitas VIP & white-label terbuka penuh.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCatalogGeneratorModalOpen(true)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all shrink-0 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                  <span>Generator E-Katalog</span>
                </button>
              </div>
            ) : (
              <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 backdrop-blur-xl border border-purple-200/90 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 shadow-[0_8px_25px_rgba(124,58,237,0.05)] relative overflow-hidden">
                <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center font-black shadow-md shadow-amber-500/25 shrink-0 mt-0.5 sm:mt-0">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span className="font-black text-slate-900 text-xs sm:text-sm">Aktivasi Saldo Kemitraan VIP</span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2.5 py-0.5 rounded-full border border-amber-300 shrink-0">Trial Mode</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                      Aktivasi Saldo Deposit Rp 250.000 (<strong>100% jadi saldo potong order SPK pertama Anda</strong>) untuk membuka Generator E-Katalog White-Label & Download Foto HD Tanpa Watermark!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDepositModalOpen(true)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-500/20 shrink-0 transition-all active:scale-95"
                >
                  <Zap className="h-4 w-4" />
                  <span>Aktivasi Saldo VIP Rp 250.000</span>
                </button>
              </div>
            )}

            {/* ========================================================================= */}
            {/* 1. TOP BENTO METRIC CARDS (Executive KPI Glass Cards)                     */}
            {/* ========================================================================= */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Card 1: NET PROFIT RIIL */}
              <div className="bg-white/95 backdrop-blur-xl border border-purple-100/90 hover:border-emerald-300 rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(124,58,237,0.04)] hover:shadow-[0_16px_40px_rgba(16,185,129,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />
                <div className="space-y-3 relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                        <TrendingUp className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 truncate">Net Profit Riil</span>
                    </div>
                    <span className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0 ${resellerPeriodNetProfit >= 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                      {resellerNetProfitMargin.toFixed(1)}% Bersih
                    </span>
                  </div>
                  <div className="pt-0.5">
                    <MoneyDisplay
                      amount={resellerPeriodNetProfit}
                      size="2xl"
                      color={resellerPeriodNetProfit >= 0 ? "text-emerald-600" : "text-rose-600"}
                    />
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-purple-50 flex items-center justify-between text-[11px] text-slate-500 relative z-10">
                  <span>Gross Omzet:</span>
                  <span className="font-bold text-slate-700 font-mono">{formatRupiah(resellerPeriodOmzet)}</span>
                </div>
              </div>

              {/* Card 2: GROSS REVENUE */}
              <div className="bg-white/95 backdrop-blur-xl border border-purple-100/90 hover:border-purple-300 rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(124,58,237,0.04)] hover:shadow-[0_16px_40px_rgba(124,58,237,0.15)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition-all pointer-events-none" />
                <div className="space-y-3 relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100 shrink-0">
                        <DollarSign className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 truncate">Gross Revenue</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                      {myOrders.length} SPK Aktif
                    </span>
                  </div>
                  <div className="pt-0.5">
                    <MoneyDisplay
                      amount={resellerPeriodOmzet}
                      size="2xl"
                      color="text-slate-900"
                    />
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-purple-50 flex items-center justify-between text-[11px] text-slate-500 relative z-10">
                  <span>Target Bulanan:</span>
                  <span className="font-bold text-purple-700 font-mono">{formatRupiah(monthlyTargetNominal)}</span>
                </div>
              </div>

              {/* Card 3: KAS LIKUID BERSIH */}
              <div className="bg-white/95 backdrop-blur-xl border border-purple-100/90 hover:border-cyan-300 rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(124,58,237,0.04)] hover:shadow-[0_16px_40px_rgba(6,182,212,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all pointer-events-none" />
                <div className="space-y-3 relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center border border-cyan-100 shrink-0">
                        <Wallet className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 truncate">Kas Likuid Bersih</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200 shrink-0">
                      <ShieldCheck className="h-3 w-3" />
                      Arus Kas Aman
                    </span>
                  </div>
                  <div className="pt-0.5">
                    <MoneyDisplay
                      amount={resellerNetKasLikuid}
                      size="2xl"
                      color="text-cyan-700"
                    />
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-purple-50 flex items-center justify-between text-[11px] text-slate-500 relative z-10">
                  <span>Masuk: <b className="font-mono text-slate-700">{formatRupiah(resellerTotalKasMasuk)}</b></span>
                  <span>Keluar: <b className="font-mono text-slate-700">{formatRupiah(resellerTotalKasKeluar)}</b></span>
                </div>
              </div>

              {/* Card 4: PIUTANG KONSUMEN */}
              <div className="bg-white/95 backdrop-blur-xl border border-purple-100/90 hover:border-amber-300 rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(124,58,237,0.04)] hover:shadow-[0_16px_40px_rgba(245,158,11,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all pointer-events-none" />
                <div className="space-y-3 relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 shrink-0">
                        <Clock className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 truncate">Piutang Konsumen</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                      {myOrders.filter(o => o.paymentStatus !== 'PAID').length} Belum Lunas
                    </span>
                  </div>
                  <div className="pt-0.5">
                    <MoneyDisplay
                      amount={resellerTotalPiutangAmount}
                      size="2xl"
                      color="text-amber-600"
                    />
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-purple-50 flex items-center justify-between text-[11px] text-slate-500 relative z-10">
                  <span>Status Penagihan:</span>
                  <button 
                    onClick={() => {
                      setOrderStatusFilter('WAITING_PAYMENT');
                      document.getElementById('reseller-orders-bento')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="font-bold text-amber-600 hover:text-amber-700 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Follow Up</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 2. GRAFIK KINERJA TAHUNAN (AnnualPerformanceGradientChart) */}
            {/* ========================================================================= */}
            <div className="w-full">
              <AnnualPerformanceGradientChart
                orders={resellerChartOrders}
                transactions={resellerTransactions}
              />
            </div>

            {/* ========================================================================= */}
            {/* 3. RADAR ANTREAN WORKSHOP & 7 DIVISI RELAY PIPELINE (Screenshot 2) */}
            {/* ========================================================================= */}
            <div className="space-y-5">
              {/* Radar Antrean Workshop 4 Meja Kerja */}
              <div className="w-full">
                <ProductionBottleneckRadar orders={myOrders} />
              </div>

              {/* 7 Divisi Atelier Relay Pipeline Cards */}
              <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                        WORKSHOP RELAY PIPELINE (7 DIVISI ATELIER)
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Live Sync
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Klik stasiun divisi untuk memfilter antrean pesanan aktif di tabel monitoring
                      </p>
                    </div>
                  </div>

                  {divisionFilter !== 'ALL' && (
                    <button
                      onClick={() => setDivisionFilter('ALL')}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Reset Filter ({divisionFilter})</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {[
                    { id: 'MARKETING', label: '1. Marketing / CS', count: divisionCounts.marketing, color: 'border-purple-200 bg-purple-50/40 text-purple-800 hover:border-purple-400', icon: MessageSquare },
                    { id: 'DESAIN', label: '2. Desain & Pola', count: divisionCounts.desain, color: 'border-purple-200 bg-purple-50/40 text-purple-800 hover:border-purple-400', icon: Edit3 },
                    { id: 'PURCHASING', label: '3. Purchasing Kain', count: divisionCounts.purchasing, color: 'border-amber-200 bg-amber-50/40 text-amber-800 hover:border-amber-400', icon: ShoppingBag },
                    { id: 'CUTTING', label: '4. Cutting Meja', count: divisionCounts.cutting, color: 'border-orange-200 bg-orange-50/40 text-orange-800 hover:border-orange-400', icon: Scissors },
                    { id: 'APPLICATION', label: '5. Sablon & Bordir', count: divisionCounts.application, color: 'border-emerald-200 bg-emerald-50/40 text-emerald-800 hover:border-emerald-400', icon: Sparkles },
                    { id: 'SEWING', label: '6. Jahit & Assembly', count: divisionCounts.sewing, color: 'border-indigo-200 bg-indigo-50/40 text-indigo-800 hover:border-indigo-400', icon: Shirt },
                    { id: 'QC_SHIPPING', label: '7. Finishing & Kirim', count: divisionCounts.qcShipping, color: 'border-cyan-200 bg-cyan-50/40 text-cyan-800 hover:border-cyan-400', icon: Package },
                  ].map((st) => {
                    const isSelected = divisionFilter === st.id;
                    const StIcon = st.icon;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setDivisionFilter(isSelected ? 'ALL' : st.id);
                          document.getElementById('reseller-orders-bento')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                          isSelected
                            ? 'ring-2 ring-purple-600 border-purple-500 bg-purple-50/90 shadow-sm'
                            : st.color
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <StIcon className="h-4 w-4 text-current" />
                          <span className={`text-xs font-black px-2 py-0.5 rounded-full ${isSelected ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white' : 'bg-white/80 border border-slate-200 text-slate-800'}`}>
                            {st.count} SPK
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-slate-800 leading-tight">
                          {st.label}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                          <span>{st.count > 0 ? 'Sedang Diproses' : 'Antrean Kosong'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 4. DUAL BENTO LAYOUT (Screenshot 3) */}
            {/* ========================================================================= */}
            <div id="reseller-orders-bento" className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
              {/* Bento Kiri (Col 8): Monitoring SPK & Pesanan Atelier (Live Tracking) */}
              <div className="lg:col-span-8 bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden flex flex-col">
                {/* Header Gelap Mewah (Dark Header Slate-900) */}
                <div className="bg-slate-900 text-white p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-400/30">
                          <Activity className="h-3 w-3 animate-spin" />
                          Live Tracking Atelier
                        </span>
                        {divisionFilter !== 'ALL' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                            Divisi: {divisionFilter}
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg sm:xl font-black tracking-tight text-white mt-1">
                        Monitoring SPK & Pesanan Atelier
                      </h2>
                      <p className="text-xs text-slate-400">
                        Menampilkan {displayOrders.length} SPK terbitan {storeBrandName || reseller?.storeName || 'Toko Anda'} yang tersinkronisasi di pabrik AL HIJAZ ERP
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setActiveTab('spk_baru')}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer shrink-0 shadow-purple-600/20"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Order Baru</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter Sub-Tabs & Search Bar */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                      {[
                        { id: 'ALL', label: 'Semua SPK', count: myOrders.length, icon: null },
                        { id: 'URGENT', label: 'Butuh Tindakan', count: overdueOrUrgentOrders.length, icon: AlertCircle },
                        { id: 'PRODUCTION', label: 'Di Meja Produksi', count: myOrders.filter(o => ['CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus || '')).length, icon: Layers },
                        { id: 'WAITING_PAYMENT', label: 'Menunggu Pelunasan', count: myOrders.filter(o => o.paymentStatus !== 'PAID').length, icon: Wallet },
                      ].map((tab) => {
                        const active = orderStatusFilter === tab.id;
                        const TabIcon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setOrderStatusFilter(tab.id as any);
                              setOrderCurrentPage(1);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                              active
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800 hover:text-white'
                            }`}
                          >
                            {TabIcon && <TabIcon className="h-3.5 w-3.5" />}
                            <span>{tab.label}</span>
                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-slate-900 text-white' : 'bg-slate-700 text-slate-300'}`}>
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative min-w-[220px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => {
                          setOrderSearch(e.target.value);
                          setOrderCurrentPage(1);
                        }}
                        placeholder="Cari SPK, Pemesan, Bahan..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-white placeholder-slate-400 text-xs focus:outline-hidden focus:border-indigo-500 transition-colors"
                      />
                      {orderSearch && (
                        <button
                          type="button"
                          onClick={() => setOrderSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Table Content */}
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-black text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">SPK & Tanggal</th>
                        <th className="py-3 px-4">Konsumen</th>
                        <th className="py-3 px-4">Item & Spesifikasi</th>
                        <th className="py-3 px-4">Status & Meja Kerja</th>
                        <th className="py-3 px-4 text-right">Nilai & Bayar</th>
                        <th className="py-3 px-4 text-center">Aksi Cepat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedDisplayOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center">
                            <div className="max-w-xs mx-auto space-y-3">
                              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                                <Package className="h-6 w-6" />
                              </div>
                              <p className="text-sm font-bold text-slate-700">Tidak ada SPK yang sesuai filter</p>
                              <p className="text-xs text-slate-400">
                                Ubah kata kunci pencarian atau klik Reset Filter untuk menampilkan seluruh pesanan.
                              </p>
                              {(orderSearch || divisionFilter !== 'ALL' || orderStatusFilter !== 'ALL') && (
                                <button
                                  onClick={() => {
                                    setOrderSearch('');
                                    setDivisionFilter('ALL');
                                    setOrderStatusFilter('ALL');
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs hover:bg-indigo-100 cursor-pointer transition-all"
                                >
                                  Reset Semua Filter
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        paginatedDisplayOrders.map((order) => {
                          const baseCost = Number(order.totalPrice) || 0;
                          const clientPrice = (order as any).clientTotalPrice || Math.round(baseCost * 1.3);
                          const isPaid = order.paymentStatus === 'PAID';
                          const isOverdue = order.deadline && order.deadline <= TODAY_STR && order.productionStatus !== 'COMPLETED';

                          return (
                            <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                              {/* SPK & Tanggal */}
                              <td className="py-3.5 px-4 align-top">
                                <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                                  <span>#{order.spkNumber || order.id}</span>
                                  {order.isUrgent && (
                                    <span className="px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                                      Urgent
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  <span>{order.orderDate || order.deadline || 'Hari ini'}</span>
                                </div>
                              </td>

                              {/* Konsumen & Kontak */}
                              <td className="py-3.5 px-4 align-top">
                                <div className="font-bold text-slate-800">
                                  {order.customerName || 'Konsumen Umum'}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  {order.customerPhone || '-'}
                                </div>
                              </td>

                              {/* Item & Spesifikasi */}
                              <td className="py-3.5 px-4 align-top">
                                <div className="font-bold text-slate-900">
                                  {order.productType || 'Custom Order'} ({order.totalQty || 0} Pcs)
                                </div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                                  {order.fabricType || 'Bahan Standar'} {order.sablonDetails ? `• ${order.sablonDetails}` : ''}
                                </div>
                              </td>

                              {/* Status & Meja Kerja */}
                              <td className="py-3.5 px-4 align-top">
                                <div>
                                  {renderStatusBadge(order.productionStatus || order.status)}
                                </div>
                                {order.deadline && (
                                  <div className={`text-[10px] font-bold mt-1 flex items-center gap-1 ${isOverdue ? 'text-rose-600 font-black' : 'text-slate-500'}`}>
                                    <span>Deadline: {order.deadline}</span>
                                    {isOverdue && (
                                      <span className="inline-flex items-center gap-0.5 text-rose-600 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200 animate-pulse font-bold">
                                        <AlertTriangle className="h-2.5 w-2.5" />
                                        <span>Terlambat</span>
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>

                              {/* Nilai & Bayar */}
                              <td className="py-3.5 px-4 align-top text-right">
                                <div className="font-mono font-bold text-slate-900">
                                  {formatRupiah(clientPrice)}
                                </div>
                                <div className="mt-1">
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black ${
                                    isPaid 
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}>
                                    {isPaid ? 'LUNAS' : 'BELUM LUNAS'}
                                  </span>
                                </div>
                              </td>

                              {/* Aksi Cepat */}
                              <td className="py-3.5 px-4 align-top text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => {
                                      setSelectedInvoiceOrder(order);
                                      setInvoiceType('CLIENT');
                                      const totalQty = order.totalQty || order.quantity || 12;
                                      setInvoiceClientCustomPrice(order.basePricePerPcs || Math.round((Number(order.totalPrice || 0) / totalQty) * 1.3));
                                    }}
                                    title="Cetak Invoice Putih / Reseller"
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
                                  >
                                    <Receipt className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setSelectedShippingLabelOrder(order)}
                                    title="Cetak Label Pengiriman Dropship"
                                    className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 cursor-pointer transition-colors"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                  </button>
                                  <Link
                                    href={`/track/${order.id}`}
                                    target="_blank"
                                    title="Tracking Real-time Workshop"
                                    className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer transition-colors"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Table Pagination */}
                {displayOrders.length > 0 && (
                  <div className="p-3 border-t border-slate-100 bg-slate-50/50">
                    <DataTablePagination
                      currentPage={orderCurrentPage}
                      totalItems={displayOrders.length}
                      pageSize={orderPageSize}
                      onPageChange={setOrderCurrentPage}
                      onPageSizeChange={(newSize) => {
                        setOrderPageSize(newSize);
                        setOrderCurrentPage(1);
                      }}
                      pageSizeOptions={[5, 10, 20, 50]}
                    />
                  </div>
                )}
              </div>

              {/* Bento Kanan (Col 4): Target Omset, Action Radar Kritis & Launchpad */}
              <div className="lg:col-span-4 space-y-5">
                {/* 1. TARGET OMSET BULAN INI (Gauge / Progress Card) */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                        <Target className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500">Target Omset Bulan Ini</span>
                    </div>

                    {!isEditingTargetNominal ? (
                      <button
                        onClick={() => {
                          setTempTargetNominalInput(String(monthlyTargetNominal));
                          setIsEditingTargetNominal(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Ubah Target Omset"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {isEditingTargetNominal ? (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <label className="text-[11px] font-bold text-slate-600">Nominal Target Baru (Rp):</label>
                      <input
                        type="number"
                        value={tempTargetNominalInput}
                        onChange={(e) => setTempTargetNominalInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono font-bold focus:outline-hidden focus:border-indigo-500"
                        placeholder="50000000"
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => {
                            const val = Number(tempTargetNominalInput) || 0;
                            if (val > 0) {
                              setMonthlyTargetNominal(val);
                              if (typeof window !== 'undefined') {
                                localStorage.setItem('armey_reseller_target_nominal', String(val));
                              }
                            }
                            setIsEditingTargetNominal(false);
                          }}
                          className="px-3 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs cursor-pointer shadow-xs shadow-purple-600/20"
                        >
                          Simpan
                        </button>
                        <button
                          onClick={() => setIsEditingTargetNominal(false)}
                          className="px-3 py-1 rounded-lg bg-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-300 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-baseline justify-between mb-1">
                        <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tracking-tight">
                          {resellerTargetAchievementRate}%
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Target</span>
                          <div className="font-mono font-bold text-xs text-slate-700">{formatRupiah(monthlyTargetNominal)}</div>
                        </div>
                      </div>

                      {/* Progress Bar with Gradient */}
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/80 my-2">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-emerald-500 transition-all duration-500"
                          style={{ width: `${Math.min(100, resellerTargetAchievementRate)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <span>Tercapai: <b className="font-mono text-emerald-600">{formatRupiah(resellerPeriodOmzet)}</b></span>
                        <span>Sisa: <b className="font-mono text-slate-700">{formatRupiah(Math.max(0, monthlyTargetNominal - resellerPeriodOmzet))}</b></span>
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-[11px] text-indigo-900 font-medium flex items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
                    <span>
                      {resellerTargetAchievementRate >= 100 
                        ? 'Target tercapai! Performa penjualan tokomu luar biasa bulan ini!' 
                        : `Ayo capai sisa omset ${formatRupiah(Math.max(0, monthlyTargetNominal - resellerPeriodOmzet))} untuk unlock tier komisi & bonus loyalitas.`}
                    </span>
                  </div>
                </div>

                {/* 2. ACTION RADAR KRITIS (Alert & Urgent Tasks) */}
                <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                        <AlertTriangle className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500">Action Radar Kritis</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {overdueOrUrgentOrders.length + readyToCollectOrders.length} Butuh Aksi
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {/* Item 1: Overdue / Urgent Orders */}
                    <div className="p-3 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-xs font-extrabold text-rose-900 flex items-center gap-1.5">
                          <span>Pesanan Menjelang / Melewati Deadline</span>
                        </div>
                        <div className="text-[11px] text-rose-700">
                          {overdueOrUrgentOrders.length} SPK memerlukan prioritas atau konfirmasi
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setOrderStatusFilter('URGENT');
                          document.getElementById('reseller-orders-bento')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer transition-colors shrink-0"
                      >
                        Lihat
                      </button>
                    </div>

                    {/* Item 2: Ready to Collect / Tagih Pelunasan */}
                    <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                          <span>Siap Tagih Pelunasan Konsumen</span>
                        </div>
                        <div className="text-[11px] text-amber-700">
                          {readyToCollectOrders.length} pesanan siap packing / dikirim namun belum lunas
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setOrderStatusFilter('WAITING_PAYMENT');
                          document.getElementById('reseller-orders-bento')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer transition-colors shrink-0"
                      >
                        Tagih
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. LAUNCHPAD OPERASIONAL RESELLER */}
                <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-md space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-400">Launchpad Operasional</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                      Pintasan Menu
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => setActiveTab('spk_baru')}
                      className="p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-left transition-all cursor-pointer group"
                    >
                      <PlusCircle className="h-5 w-5 text-indigo-400 mb-1 group-hover:scale-110 transition-transform" />
                      <div className="text-xs font-bold text-white">Order SPK Baru</div>
                      <div className="text-[10px] text-slate-400">Pesan ke workshop</div>
                    </button>

                    <button
                      onClick={() => setActiveTab('kalkulator')}
                      className="p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-left transition-all cursor-pointer group"
                    >
                      <Calculator className="h-5 w-5 text-cyan-400 mb-1 group-hover:scale-110 transition-transform" />
                      <div className="text-xs font-bold text-white">Hitung HPP & Margin</div>
                      <div className="text-[10px] text-slate-400">Simulasi harga jual</div>
                    </button>

                    <button
                      onClick={() => setActiveTab('database_konsumen')}
                      className="p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-left transition-all cursor-pointer group"
                    >
                      <Users className="h-5 w-5 text-purple-400 mb-1 group-hover:scale-110 transition-transform" />
                      <div className="text-xs font-bold text-white">Data Pelanggan</div>
                      <div className="text-[10px] text-slate-400">{manualCustomers.length} Konsumen aktif</div>
                    </button>

                    <button
                      onClick={() => setActiveTab('keuangan_pribadi')}
                      className="p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-left transition-all cursor-pointer group"
                    >
                      <CreditCard className="h-5 w-5 text-emerald-400 mb-1 group-hover:scale-110 transition-transform" />
                      <div className="text-xs font-bold text-white">Laba & Beban Kas</div>
                      <div className="text-[10px] text-slate-400">Laporan kas toko</div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* PAPAN INFORMASI PROMO & POSTER HARIAN PABRIK AL HIJAZ (DAILY BROADCAST HUB)  */}
            {/* Paling bawah Beranda: Rasio 9:16 & 1:1, Carousel Slide, & Tombol Download */}
            {/* ========================================================================= */}
            <DailyPromoBroadcastBoard
              reseller={reseller}
              storeBrandName={storeBrandName}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: KALKULATOR HARGA & SIMULASI MARGIN */}
        {/* ========================================================================= */}
        {activeTab === 'kalkulator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sisi Kiri: Form Input Spesifikasi Fresh White */}
            <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-7 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">Simulator Harga & Potensi Cuan</h2>
                    <p className="text-[11px] text-slate-500">Hitung harga modal reseller dan margin keuntungan bersih sebelum closing klien</p>
                  </div>
                </div>
              </div>

              {/* 1. Pilih Produk */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">
                  1. Pilih Jenis Pakaian
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {RESELLER_PRODUCT_PRESETS.map((p) => {
                    const isSelected = calcProduct.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCalcProduct(p);
                          setCalcFabric(p.fabrics[0]);
                          setCalcApplication(p.applications[0]);
                          setCalcClientPrice(p.baseRetailPrice);
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                          isSelected
                            ? 'bg-amber-50/80 border-amber-400 text-slate-950 ring-2 ring-amber-400/20 shadow-xs'
                            : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100/60'
                        }`}
                      >
                        {p.badge && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-amber-400 text-slate-950">
                            {p.badge}
                          </span>
                        )}
                        <span className="block text-xs font-bold text-slate-900 line-clamp-1 pr-8">{p.name}</span>
                        <span className="block text-[11px] text-slate-500 mt-1 font-mono">
                          Retail: {formatRupiah(p.baseRetailPrice)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Pilihan Bahan & Sablon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    2. Pilihan Bahan Kain
                  </label>
                  <select
                    value={calcFabric}
                    onChange={(e) => setCalcFabric(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-medium"
                  >
                    {calcProduct.fabrics.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    3. Sablon / Bordir
                  </label>
                  <select
                    value={calcApplication}
                    onChange={(e) => setCalcApplication(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-medium"
                  >
                    {calcProduct.applications.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 3. Varian Lengan & Jumlah Qty */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    4. Varian Lengan
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCalcSleeve('SHORT')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                        calcSleeve === 'SHORT'
                          ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Lengan Pendek
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalcSleeve('LONG')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                        calcSleeve === 'LONG'
                          ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Lengan Panjang (+10rb)
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      5. Jumlah Order (Pcs)
                    </label>
                    <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {calcQty} Pcs
                    </span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="500"
                    step="2"
                    value={calcQty}
                    onChange={(e) => setCalcQty(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                    <span>Min: 12 Pcs</span>
                    <span>100 Pcs</span>
                    <span>500 Pcs</span>
                  </div>
                </div>
              </div>

              {/* 4. Target Harga Jual Anda ke Klien */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Target Harga Penawaran ke Klien Anda (Per Pcs):
                  </label>
                  <span className="text-[10px] text-slate-500">Bisa diubah bebas</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Rp</span>
                  <input
                    type="number"
                    value={calcClientPrice}
                    onChange={(e) => setCalcClientPrice(Number(e.target.value))}
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setCalcClientPrice(calcProduct.baseRetailPrice)}
                    className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    Reset SRP
                  </button>
                </div>
              </div>
            </div>

            {/* Sisi Kanan: Live Calculation & Action (High-Contrast Punchy Result Box) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5 relative overflow-hidden">
                {/* Ornamental glow inside */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-40 h-40 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-center justify-between border-b border-slate-800 pb-3 relative z-10">
                  <span className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    Hasil Kalkulasi Reseller
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${currentTier.badge}`}>
                    {currentTier.label}
                  </span>
                </div>

                {/* Ringkasan Biaya Satuan */}
                <div className="space-y-2.5 text-xs relative z-10">
                  <div className="flex justify-between text-slate-300">
                    <span>Harga Pasaran Standar (SRP):</span>
                    <span className="font-mono">{formatRupiah(calcResults.srpUnit)} / pcs</span>
                  </div>

                  <div className="flex justify-between text-emerald-400 font-bold">
                    <span>Diskon Khusus Mitra ({currentTier.label}):</span>
                    <span className="font-mono">- {formatRupiah(calcResults.discountUnit)} / pcs</span>
                  </div>

                  {calcResults.sleeveExtra > 0 && (
                    <div className="flex justify-between text-amber-300">
                      <span>Tambahan Lengan Panjang:</span>
                      <span className="font-mono">+ {formatRupiah(calcResults.sleeveExtra)} / pcs</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                    <span className="font-bold text-white">Harga Modal Bersih Anda:</span>
                    <span className="text-base font-black font-mono text-amber-400">
                      {formatRupiah(calcResults.resellerCostUnit)} <span className="text-xs font-normal text-slate-400">/ pcs</span>
                    </span>
                  </div>
                </div>

                {/* Box Besar: Total Cuan Bersih Reseller */}
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 space-y-2 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                      <TrendingUp className="h-4 w-4" />
                      Estimasi Untung Bersih Anda:
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-300 font-bold">
                      Margin {calcResults.marginPercent}%
                    </span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-black font-mono text-emerald-300">
                    {formatRupiah(calcResults.totalNetProfit)}
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Total setor ke AL HIJAZ: <b className="text-white font-mono">{formatRupiah(calcResults.totalCostNominal)}</b> &bull; Total tagihan ke klien: <b className="text-white font-mono">{formatRupiah(calcResults.totalRevenueNominal)}</b>
                  </p>
                </div>

                {/* Smart Alert jika Target Klien < Modal Normal Pabrik */}
                {calcClientPrice < calcResults.resellerCostUnit && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs space-y-1 relative z-10 animate-fadeIn shadow-sm">
                    <p className="font-black text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>Target Klien di Bawah Modal Normal Pabrik!</span>
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      Jangan tolak order! Klik <b>Ajukan Nego Harga Khusus</b> di bawah agar tim produksi AL HIJAZ bisa membantu rekayasa gramasi bahan atau memberikan diskon volume tender.
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-2.5 pt-2 relative z-10">
                  {/* Row 1: Cetak Quotation & Ajukan Nego */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsQuotationModalOpen(true)}
                      className="py-3 px-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm active:scale-98"
                    >
                      <Printer className="h-3.5 w-3.5 text-purple-600" />
                      <span>Cetak Quotation PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsNegotiationModalOpen(true)}
                      className="py-3 px-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm active:scale-98"
                    >
                      <Sliders className="h-3.5 w-3.5 text-slate-950" />
                      <span>Ajukan Rekayasa Anggaran</span>
                    </button>
                  </div>

                  {/* Row 2: Salin Format WhatsApp */}
                  <button
                    type="button"
                    onClick={handleCopyWhatsAppOffer}
                    className="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
                  >
                    {copySuccess ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Format WhatsApp Tersalin! Siap Kirim</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        <span>Salin Format Penawaran ke WA Klien</span>
                      </>
                    )}
                  </button>

                  {/* Row 3: Lanjut Buat SPK */}
                  <button
                    type="button"
                    onClick={handleApplyCalcToSpk}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
                  >
                    <ArrowRight className="h-4 w-4" />
                    <span>Lanjut Buat SPK dengan Spek Ini</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Riwayat Pengajuan Nego Harga Khusus Reseller */}
            {resellerProposals.length > 0 && (
              <div className="lg:col-span-12 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-7 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                      <Sliders className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        Riwayat Pengajuan Nego Harga Khusus ({resellerProposals.length})
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Pantau status peninjauan budget klien dan rekomendasi solusi bahan dari tim produksi AL HIJAZ
                      </p>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <th className="py-2.5 px-3">Kode & Tanggal</th>
                        <th className="py-2.5 px-3">Item & Spek</th>
                        <th className="py-2.5 px-3 text-center">Jumlah</th>
                        <th className="py-2.5 px-3">Target Konsumen</th>
                        <th className="py-2.5 px-3">Modal Normal</th>
                        <th className="py-2.5 px-3">Status Review Tim AL HIJAZ</th>
                        <th className="py-2.5 px-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {resellerProposals.map((prop) => (
                        <tr key={prop.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-3 font-mono font-bold text-slate-800">
                            #{prop.id}
                            <span className="block text-[10px] text-slate-400 font-normal">
                              {formatDateIndo(prop.createdAt)}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-start gap-2">
                              {prop.photoUrl && (
                                <a
                                  href={prop.photoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Lihat foto mockup"
                                  className="shrink-0"
                                >
                                  <img
                                    src={prop.photoUrl}
                                    alt="Foto Desain"
                                    className="h-10 w-10 rounded-lg object-cover border border-slate-300 shadow-2xs hover:scale-105 transition-transform"
                                  />
                                </a>
                              )}
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">{prop.productName}</span>
                                <span className="text-[11px] text-slate-500 block">
                                  {prop.fabricName} &bull; {prop.applicationName}
                                </span>
                                {prop.clientName && (
                                  <span className="text-[10px] text-indigo-600 font-semibold block">
                                    Klien: {prop.clientName} ({prop.projectCategory})
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-bold font-mono">
                            {prop.qty} Pcs
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-amber-700">
                            {formatRupiah(prop.clientTargetBudgetPerPcs)}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-600">
                            {formatRupiah(prop.currentResellerCostPerPcs)}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
                              prop.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : prop.status === 'COUNTER_OFFER'
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : prop.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse'
                            }`}>
                              {prop.status === 'APPROVED' ? 'Disetujui (ACC)' : prop.status === 'COUNTER_OFFER' ? 'Solusi Rekayasa Biaya' : prop.status === 'REJECTED' ? 'Belum Masuk' : 'Menunggu Review'}
                            </span>
                            {prop.adminNotes && (
                              <p className="text-[10px] text-slate-600 mt-1 italic max-w-xs">
                                Catatan: &ldquo;{prop.adminNotes}&rdquo;
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                const waMsg = `Halo Admin Produksi AL HIJAZ, saya ingin follow up pengajuan nego #${prop.id} untuk produk ${prop.productName} (${prop.qty} pcs). Terima kasih!`;
                                const waUrl = createWhatsAppDirectUrl('6282125633154', waMsg);
                                window.open(waUrl, '_blank');
                              }}
                              className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                            >
                              Chat Admin AL HIJAZ
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: BUAT SPK BARU (STANDAR ERP AL HIJAZ & SINKRON WORKSHOP)              */}
        {/* ========================================================================= */}
        {activeTab === 'spk_baru' && (
          <div className="space-y-6">
            {/* SPK Command Center Hero Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black uppercase tracking-wider">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Sistem SPK & Pricing Otomatis (Standar ERP AL HIJAZ)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Input SPK Pesanan Baru
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Formulir SPK ini 100% sama dan terintegrasi langsung dengan antrean workshop pabrik: master data bahan kain & HPP realtime, posisi sablon/bordir (dada kiri/kanan, punggung, lengan, kerah), pola cutingan & kancing, matrix ukuran & roster Excel otomatis berurutan tanpa gender, kalkulator ongkir seluruh Indonesia, serta sistem multi-item invoice.
                </p>
                <div className="flex items-center gap-2 pt-1 text-xs text-slate-600 flex-wrap">
                  <span className="font-bold text-slate-900">Identitas Pengirim Dropship:</span>
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                    {storeBrandName || reseller.storeName || reseller.fullName} ({reseller.phone})
                  </span>
                  <span className="text-[11px] text-emerald-600 font-bold">• 100% White-Label Bebas Atribut AL HIJAZ</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(true)}
                  className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-purple-600/25 transition-all active:scale-95"
                >
                  <PlusCircle className="h-5 w-5" />
                  <span>Buka Formulir SPK Baru</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('monitoring')}
                  className="px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Package className="h-4 w-4 text-slate-500" />
                  <span>Lihat Tabel Produksi ({myOrders.length} SPK)</span>
                </button>
              </div>
            </div>

            {/* 6 Fitur Sinkronisasi ERP & Workshop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2">
                <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">3 Kategori Bisnis Lengkap</h3>
                <p className="text-xs text-slate-500">
                  Pilih lini bisnis Konveksi (Kaos, Kemeja PDH, Jaket, Rompi, Hoodie), Percetakan (Brosur, Banner), hingga Sublime Digital Fullprint.
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                  <Shirt className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Master Kain & Live HPP Sync</h3>
                <p className="text-xs text-slate-500">
                  Sinkron langsung dengan stok kain Knitto & pabrik garmen rekanan Bandung. Estimasi biaya bahan per kg dan modal transparan.
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2">
                <div className="h-9 w-9 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center font-bold">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Posisi Logo & Desain Akurat</h3>
                <p className="text-xs text-slate-500">
                  Atur spesifikasi sablon DTF / bordir komputer di dada kiri (utama & tambahan), dada kanan, punggung belakang, lengan, dan kerah.
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2">
                <div className="h-9 w-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center font-bold">
                  <Scissors className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Pola Cutingan, Kancing & Aksesoris</h3>
                <p className="text-xs text-slate-500">
                  Pilih pola jahitan Standar, Oversize, atau Boxy. Lengkap dengan jenis kancing PDH/jas dan aksesoris (resleting YKK, furing, scoutlite).
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2">
                <div className="h-9 w-9 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center font-bold">
                  <CheckSquare className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Matrix Ukuran & Roster Excel</h3>
                <p className="text-xs text-slate-500">
                  Data size otomatis berurutan dari XS sampai 7XL. Dilengkapi template Excel 9-kolom bersih tanpa kolom gender yang membingungkan.
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2">
                <div className="h-9 w-9 rounded-xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center font-bold">
                  <Truck className="h-5 w-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Ekspedisi & Ongkir Seluruh RI</h3>
                <p className="text-xs text-slate-500">
                  Kalkulasi berat otomatis dengan pilihan ekspedisi J&T, JNE, SiCepat, Kargo partai besar, atau sistem pembayaran ongkir COD / DFOD.
                </p>
              </div>
            </div>

            {/* Riwayat SPK Terbaru Anda */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                    <FileText className="h-5 w-5 text-slate-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Daftar SPK yang Telah Anda Terbitkan</h3>
                    <p className="text-xs text-slate-500">Semua SPK langsung masuk antrean workshop dan muncul di tabel produksi</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-purple-600/20"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>+ Tambah SPK</span>
                </button>
              </div>

              {myOrders.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 space-y-3">
                  <Package className="h-8 w-8 text-slate-300 mx-auto" />
                  <p>Belum ada SPK yang diterbitkan. Klik tombol di bawah untuk membuat SPK pertama Anda!</p>
                  <button
                    type="button"
                    onClick={() => setIsOrderModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-purple-600/20 inline-flex items-center gap-1.5"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Mulai Buat SPK Sekarang</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myOrders.slice(0, 10).map((order) => (
                    <div key={order.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 px-2 rounded-xl transition-colors">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs bg-slate-100 px-2 py-0.5 rounded-md text-slate-800 border border-slate-200/60">
                            {order.spkNumber}
                          </span>
                          <span className="font-bold text-xs text-slate-900">{order.customerName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold border border-slate-200">
                            {order.productionStatus || 'WAITING_DP'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          {order.productType} &bull; <b className="text-slate-700">{order.totalQty || order.quantity} Pcs</b> &bull; {formatRupiah(order.totalPrice || order.totalAmount || 0)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedInvoiceOrder(order);
                            setInvoiceType('CLIENT');
                            const totalQty = order.totalQty || order.quantity || 12;
                            setInvoiceClientCustomPrice(order.basePricePerPcs || Math.round((Number(order.totalPrice || 0) / totalQty) * 1.3));
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 cursor-pointer transition-colors"
                        >
                          Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedShippingLabelOrder(order)}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] font-bold border border-purple-200 cursor-pointer transition-colors"
                        >
                          Resi
                        </button>
                        <Link
                          href={`/track/${order.id}`}
                          target="_blank"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          Track
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: LIVE PRODUCTION PIPELINE KHUSUS RESELLER (PABRIK VIRTUAL SENDIRI) */}
        {/* ========================================================================= */}
        {activeTab === 'monitoring' && (
          <div className="space-y-6">
            {/* Factory Cockpit Header */}
            <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 rounded-3xl p-5 sm:p-6 text-white border border-slate-800 shadow-md space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                    <Activity className="h-3 w-3 animate-pulse" />
                    <span>Lantai Atelier Workshop Terintegrasi</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2.5">
                    <span>Pabrik Virtual Toko Anda</span>
                    <span className="text-xs bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase">
                      Dedicated Line
                    </span>
                  </h2>
                  <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                    Setiap SPK dropship Anda dikerjakan di line konveksi garmen atelier AL HIJAZ. Pantau stasiun pengerjaan fisik, operator siaga, hingga inspeksi QC 4-titik secara transparan.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => reseller && loadResellerOrders(reseller)}
                    disabled={loadingOrders}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all border border-white/10 shadow-xs"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                    <span>Segarkan Pabrik</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('spk_baru')}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>+ Masukkan SPK Baru</span>
                  </button>
                </div>
              </div>

              {/* 4 Pulse Live Machine & Line Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-white/10 text-xs">
                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] text-slate-400 block font-semibold">Line Sewing Workshop:</span>
                  <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>12 Operator Siaga</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] text-slate-400 block font-semibold">Aplikasi Sablon & Bordir:</span>
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                    <span>Tajima & Epson F-Series</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] text-slate-400 block font-semibold">Total SPK Anda di Pabrik:</span>
                  <div className="font-mono font-black text-white">
                    {myOrders.length} SPK ({totalVolumePcs} Pcs)
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-0.5">
                  <span className="text-[10px] text-slate-400 block font-semibold">Garansi & Quality Control:</span>
                  <div className="font-bold text-cyan-300 flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>100% Retur Cacat Pabrik</span>
                  </div>
                </div>
              </div>
            </div>

            {/* View Mode Switcher: Tabel Spreadsheet (Persis ERP) vs Kanban Pabrik Virtual */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setProductionViewMode('table')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    productionViewMode === 'table'
                      ? 'bg-white text-slate-950 shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Tabel Progres Produksi (ERP Live)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProductionViewMode('kanban')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    productionViewMode === 'kanban'
                      ? 'bg-white text-slate-950 shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-purple-600" />
                  <span>Lantai Produksi (Kanban Workshop)</span>
                </button>
              </div>

              {productionViewMode === 'kanban' && (
                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={monitoringSearch}
                    onChange={(e) => setMonitoringSearch(e.target.value)}
                    placeholder="Cari SPK / Klien / Produk..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Copy Notification Toast */}
            {shareLinkCopied && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Link live tracking white-label untuk pesanan <b>{shareLinkCopied}</b> berhasil disalin ke clipboard! Siap dibagikan ke pembeli Anda.</span>
              </div>
            )}

            {/* ========================================================================= */}
            {/* MODE 1: KANBAN LANTAI PRODUKSI (PABRIK VIRTUAL 6 STASIUN) */}
            {/* ========================================================================= */}
            {productionViewMode === 'kanban' && (
              <div className="space-y-4">
                {/* Kanban Horizontal Scroll / Responsive Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-start">
                  {[
                    {
                      id: 'antrean',
                      name: '1. Antrean & Kain',
                      icon: Layers,
                      color: 'border-slate-300 bg-slate-50/50',
                      badge: 'bg-slate-200 text-slate-800',
                      sub: 'Gudang Bahan & Pola',
                      operator: 'Operator: Kang Agus',
                      filterFn: (o: MockOrder) => ['WAITING_DP', 'WAITING_DESIGN', 'WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(o.productionStatus)
                    },
                    {
                      id: 'cutting',
                      name: '2. Meja Potong',
                      icon: Scissors,
                      color: 'border-blue-200 bg-blue-50/20',
                      badge: 'bg-blue-100 text-blue-900',
                      sub: 'Spreading 10m & KM 8"',
                      operator: 'Operator: Kang Asep',
                      filterFn: (o: MockOrder) => o.productionStatus === 'CUTTING'
                    },
                    {
                      id: 'application',
                      name: '3. Sablon & Bordir',
                      icon: Flame,
                      color: 'border-purple-200 bg-purple-50/20',
                      badge: 'bg-purple-100 text-purple-900',
                      sub: 'Tajima & Sublim Heat',
                      operator: 'Operator: Kang Rahmat',
                      filterFn: (o: MockOrder) => o.productionStatus === 'APPLICATION'
                    },
                    {
                      id: 'sewing',
                      name: '4. Meja Jahit',
                      icon: Shirt,
                      color: 'border-orange-200 bg-orange-50/20',
                      badge: 'bg-orange-100 text-orange-900',
                      sub: 'Juki Line & Overdeck',
                      operator: 'Operator: Bu Eni & Tim',
                      filterFn: (o: MockOrder) => o.productionStatus === 'SEWING'
                    },
                    {
                      id: 'packing',
                      name: '5. QC & Packing',
                      icon: ShieldCheck,
                      color: 'border-teal-200 bg-teal-50/20',
                      badge: 'bg-teal-100 text-teal-900',
                      sub: 'Steam Uap & Polybag',
                      operator: 'Chief QC: Teh Nining',
                      filterFn: (o: MockOrder) => ['QC_PACKING', 'WAITING_FINAL_PAYMENT'].includes(o.productionStatus)
                    },
                    {
                      id: 'shipping',
                      name: '6. Dispatch Kirim',
                      icon: Truck,
                      color: 'border-emerald-200 bg-emerald-50/20',
                      badge: 'bg-emerald-100 text-emerald-900',
                      sub: 'Pick-Up Ekspedisi',
                      operator: 'Koordinator: Kang Budi',
                      filterFn: (o: MockOrder) => ['WAITING_SHIPPING', 'COMPLETED'].includes(o.productionStatus)
                    }
                  ].map((station) => {
                    const StationIcon = station.icon;
                    const stationOrders = filteredMonitoringOrders.filter(station.filterFn);

                    return (
                      <div
                        key={station.id}
                        className={`rounded-3xl border p-3.5 space-y-3 flex flex-col min-h-[380px] ${station.color}`}
                      >
                        {/* Station Header */}
                        <div className="space-y-1 pb-2 border-b border-slate-200/80">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                              <StationIcon className="h-4 w-4 text-slate-700" />
                              <span>{station.name}</span>
                            </div>
                            <span className={`text-[10px] font-mono font-black px-2 py-0.2 rounded-full ${station.badge}`}>
                              {stationOrders.length}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>{station.sub}</span>
                            <span className="font-medium text-slate-400">{station.operator}</span>
                          </div>
                        </div>

                        {/* Order Cards List in Station */}
                        <div className="space-y-2.5 flex-1">
                          {stationOrders.length === 0 ? (
                            <div className="py-10 text-center text-[11px] text-slate-400 italic">
                              Line stasiun kosong
                            </div>
                          ) : (
                            stationOrders.map((order) => {
                              return (
                                <div
                                  key={order.id}
                                  className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all space-y-2.5"
                                >
                                  {/* Card Top Pill */}
                                  <div className="flex items-start justify-between gap-1.5">
                                    <span className="font-mono font-black text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 block truncate">
                                      {order.spkNumber}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded shrink-0">
                                      {order.totalQty || order.quantity} Pcs
                                    </span>
                                  </div>

                                  {/* Title & Product Spec */}
                                  <div>
                                    <div className="font-black text-xs text-slate-900 truncate">
                                      {order.customerName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate mt-0.5">
                                      {order.productType}
                                    </div>
                                  </div>

                                  {/* DP Aging Alert (Siklus 3 - 7 Hari Menunggu DP) */}
                                  {order.paymentStatus === 'UNPAID' && (() => {
                                    const daysWaiting = getDaysWaitingDp(order.orderDate);
                                    return (
                                      <div className="pt-1 border-t border-slate-100">
                                        {daysWaiting <= 2 ? (
                                          <div className="p-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] flex items-center justify-between">
                                            <span className="font-bold flex items-center gap-1">
                                              <Clock className="h-3 w-3 text-emerald-600" />
                                              Menunggu DP (Hari ke-{daysWaiting})
                                            </span>
                                            <span className="text-[9px] text-emerald-600 font-medium">Sisa {Math.max(1, 7 - daysWaiting)} hr</span>
                                          </div>
                                        ) : daysWaiting <= 4 ? (
                                          <div className="p-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-[10px] space-y-1.5">
                                            <div className="flex items-center justify-between font-black">
                                              <span className="flex items-center gap-1 text-amber-800">
                                                <Clock className="h-3 w-3 text-amber-600 animate-spin" />
                                                Hari ke-{daysWaiting} Belum Ada DP
                                              </span>
                                              <span className="text-[9px] bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded font-bold">Follow-Up</span>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleSendWhatsAppFollowUpDp(order, daysWaiting)}
                                              className="w-full py-1 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] flex items-center justify-center gap-1 shadow-2xs cursor-pointer transition-all"
                                            >
                                              <MessageSquare className="h-2.5 w-2.5" />
                                              <span>Follow-up Konsumen WA</span>
                                            </button>
                                          </div>
                                        ) : daysWaiting <= 7 ? (
                                          <div className="p-2 rounded-xl bg-orange-50 border border-orange-300 text-orange-950 text-[10px] space-y-1.5">
                                            <div className="flex items-center justify-between font-black">
                                              <span className="flex items-center gap-1 text-orange-800">
                                                <Flame className="h-3 w-3 text-orange-600 animate-pulse" />
                                                Hari ke-{daysWaiting} (Slot Kritis)
                                              </span>
                                              <span className="text-[9px] bg-rose-100 text-rose-800 px-1.5 py-0.2 rounded font-black">Sisa {Math.max(0, 7 - daysWaiting)} hr</span>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleSendWhatsAppFollowUpDp(order, daysWaiting)}
                                              className="w-full py-1 px-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-black text-[10px] flex items-center justify-center gap-1 shadow-2xs cursor-pointer transition-all"
                                            >
                                              <Zap className="h-2.5 w-2.5" />
                                              <span>Push Urgensi DP ke WA</span>
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-[10px] space-y-1">
                                            <div className="flex items-center justify-between font-black">
                                              <span className="flex items-center gap-1 text-rose-700">
                                                <Info className="h-3 w-3 text-rose-600" />
                                                Lewat 7 Hari (Hari ke-{daysWaiting})
                                              </span>
                                              <span className="text-[9px] bg-rose-200 text-rose-900 px-1.5 py-0.2 rounded font-bold">Pending Expired</span>
                                            </div>
                                            <p className="text-[9px] text-rose-700 leading-tight">
                                              Slot antrean produksi ditangguhkan. Hubungi konsumen atau admin AL HIJAZ.
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}

                                  {/* 4 QC Check Points Badges */}
                                  <div className="grid grid-cols-2 gap-1 text-[9px] font-medium pt-1 border-t border-slate-100">
                                    <span className="flex items-center gap-1 text-slate-600">
                                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                                      <span>Pola & Ukuran</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-slate-600">
                                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                                      <span>Sablon/Bordir</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-slate-600">
                                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                                      <span>Jahit Rapi</span>
                                    </span>
                                    <span className="flex items-center gap-1 text-slate-600">
                                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                                      <span>Packing Toko</span>
                                    </span>
                                  </div>

                                  {/* Action Buttons */}
                                  <div className="pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedInvoiceOrder(order);
                                        setInvoiceType('CLIENT');
                                        const totalQty = order.totalQty || order.quantity || 12;
                                        setInvoiceClientCustomPrice(order.basePricePerPcs || Math.round((Number(order.totalPrice || 0) / totalQty) * 1.3));
                                      }}
                                      className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all border border-emerald-200"
                                      title="Buka / Cetak Invoice Resmi Konsumen"
                                    >
                                      <Receipt className="h-3 w-3 text-emerald-700" />
                                      <span>Invoice</span>
                                    </button>

                                    {order.mockupUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setViewingPhotoUrl(order.mockupUrl || null)}
                                        className="p-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                        title="Bukti Foto Workshop"
                                      >
                                        <Camera className="h-3 w-3" />
                                        <span>Foto</span>
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleShareTrackingLink(order)}
                                      className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                      title="Salin Link Tracking White-Label"
                                    >
                                      <Share2 className="h-3 w-3 text-indigo-600" />
                                      <span>Link Lacak</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleWhatsAppShareTracking(order)}
                                      className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                      title="Bagikan Status ke WA Klien"
                                    >
                                      <MessageSquare className="h-3 w-3 text-emerald-600" />
                                      <span>WA Klien</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* MODE 2: TABEL SPREADSHEET PRODUKSI LIVE (100% PERSIS ERP AL HIJAZ GARMENT) */}
            {/* ========================================================================= */}
            {productionViewMode === 'table' && (
              <div className="space-y-4">
                <ProductionSpreadsheetTable
                  orders={myOrders}
                  titlePrefix={`PROGRES PRODUKSI ${(storeBrandName || reseller?.storeName || reseller?.fullName || 'AL HIJAZ GARMENT').toUpperCase()}`}
                  subtitle="CV AL HIJAZ GARMENT INDONESIA \u2022 SINKRONISASI REAL-TIME DARI ORDER AKTIF"
                  isResellerPortal={true}
                  onOpenNewOrder={() => setActiveTab('spk_baru')}
                  onViewSpk={(order) => {
                    setSelectedInvoiceOrder(order);
                    setInvoiceType('CLIENT');
                    const totalQty = order.totalQty || order.quantity || 12;
                    setInvoiceClientCustomPrice(order.basePricePerPcs || Math.round((Number(order.totalPrice || 0) / totalQty) * 1.3));
                  }}
                  onUpdateResi={(orderId, courier, trackingNumber) => {
                    setMyOrders((prev) =>
                      prev.map((o) => (o.id === orderId ? { ...o, courier, trackingNumber, shippingCourier: courier as any, shippingTrackingNumber: trackingNumber } : o))
                    );
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: BUKU PELANGGAN & CRM PRIBADI RESELLER */}
        {/* ========================================================================= */}
        {activeTab === 'database_konsumen' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-purple-600" />
                  <span>Buku Pelanggan & CRM Pribadi Anda</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Data otomatis terhimpun dari SPK yang Anda buat + kontak manual. Siap untuk follow-up repeat order & penagihan via WhatsApp!
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-purple-600/20 transition-all"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>+ Tambah Konsumen</span>
                </button>
              </div>
            </div>

            {/* 3 KPI Cards Pelanggan */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-bold">Total Basis Pelanggan</span>
                  <Users className="h-4 w-4 text-purple-500" />
                </div>
                <div className="text-2xl font-black font-mono text-slate-900">
                  {allCustomers.length} <span className="text-xs font-normal text-slate-500">Kontak</span>
                </div>
                <span className="text-[10px] text-slate-400 block">Klien terdaftar di portofolio toko Anda</span>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-emerald-600">
                  <span className="text-[11px] font-bold">Pelanggan Repeat Order</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-black font-mono text-emerald-700">
                  {allCustomers.filter((c) => c.totalOrders > 1).length}{' '}
                  <span className="text-xs font-normal text-slate-500">Klien</span>
                </div>
                <span className="text-[10px] text-slate-400 block">Klien yang memesan lebih dari 1 kali</span>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-amber-600">
                  <span className="text-[11px] font-bold">Akumulasi Belanja Klien</span>
                  <ShoppingBag className="h-4 w-4 text-amber-500" />
                </div>
                <div className="text-2xl font-black font-mono text-amber-900">
                  {formatRupiah(allCustomers.reduce((sum, c) => sum + c.totalSpend, 0))}
                </div>
                <span className="text-[10px] text-slate-400 block">Total omset dari seluruh pelanggan Anda</span>
              </div>
            </div>

            {/* Search Bar & Table Konsumen */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={crmSearch}
                    onChange={(e) => setCrmSearch(e.target.value)}
                    placeholder="Cari nama, no. WA, atau instansi..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 font-medium"
                  />
                </div>
                <span className="text-xs text-slate-400">
                  Total {allCustomers.length} pelanggan
                </span>
              </div>

              {allCustomers.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
                  <Users className="h-10 w-10 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-800">Belum Ada Data Pelanggan</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Data pelanggan otomatis terisi saat Anda membuat SPK baru, atau Anda bisa menambahkannya secara manual.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddCustomerModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-purple-600/20"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Tambah Pelanggan Baru</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {allCustomers.map((cust) => (
                    <div
                      key={cust.id}
                      className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 hover:border-purple-300 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">{cust.name}</span>
                          {cust.organization && cust.organization !== '-' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                              {cust.organization}
                            </span>
                          )}
                          {cust.totalOrders > 1 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Loyal ({cust.totalOrders}x Order)
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="font-mono text-slate-700 font-semibold">{cust.phone}</span>
                          <span>&bull;</span>
                          <span>Total Pcs: <b>{cust.totalPcs} pcs</b></span>
                          <span>&bull;</span>
                          <span>Total Belanja: <b>{formatRupiah(cust.totalSpend)}</b></span>
                        </div>

                        {cust.address && cust.address !== '-' && (
                          <div className="text-[11px] text-slate-400 truncate max-w-md">
                            Alamat: {cust.address}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedFollowUpCust(cust)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 border border-emerald-300 cursor-pointer transition-all"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Follow-Up WA</span>
                        </button>

                        <a
                          href={`https://wa.me/${cust.phone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-all"
                          title="Chat WA Langsung"
                        >
                          <Phone className="h-4 w-4" />
                        </a>

                        {cust.id.startsWith('cust-man-') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomer(cust.id)}
                            className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer transition-all"
                            title="Hapus Konsumen"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB KHUSUS: LAPORAN LABA RUGI OTOMATIS TERSINKRONISASI ERP */}
        {/* ========================================================================= */}
        {activeTab === 'laporan_laba_rugi' && (
          <ResellerProfitLossStatement
            reseller={reseller}
            orders={myOrders}
            expenses={manualExpenses}
            onRefreshOrders={() => reseller && loadResellerOrders(reseller)}
            onAddExpense={(newExp) => {
              const item: ResellerExpenseItem = {
                id: `exp_${Date.now()}`,
                ...newExp,
              };
              const updated = [item, ...manualExpenses];
              setManualExpenses(updated);
              if (reseller) {
                try {
                  localStorage.setItem(`armey_reseller_expenses_${reseller.id}`, JSON.stringify(updated));
                } catch (e) {
                  console.warn('Gagal menyimpan beban:', e);
                }
              }
            }}
            onDeleteExpense={handleDeleteExpense}
            storeBrandName={storeBrandName || reseller?.storeName}
            storePhone={storePhone || reseller?.phone}
            storeLogoUrl={storeLogoUrl}
            isSyncing={loadingOrders}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 6: LAPORAN KEUANGAN & LABA RUGI PRIBADI RESELLER */}
        {/* ========================================================================= */}
        {activeTab === 'keuangan_pribadi' && (
          <div className="space-y-6">
            {/* Sub-Nav Switcher: Laporan Laba Rugi vs Buku Piutang & Kas */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setKeuanganSubView('LABA_RUGI')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    keuanganSubView === 'LABA_RUGI'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Laporan Laba Rugi (P&L Otomatis)</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                    keuanganSubView === 'LABA_RUGI' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    Sync ERP
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setKeuanganSubView('PIUTANG_KAS')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    keuanganSubView === 'PIUTANG_KAS'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs shadow-purple-600/25'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>Buku Piutang & Beban Kas Toko</span>
                </button>
              </div>

              <div className="text-[11px] text-slate-400 hidden sm:block">
                Terhubung ke SPK dropship &amp; rekening kas toko Anda
              </div>
            </div>

            {/* KONTEN SUB-VIEW 1: LAPORAN LABA RUGI OTOMATIS TERSINKRONISASI */}
            {keuanganSubView === 'LABA_RUGI' ? (
              <ResellerProfitLossStatement
                reseller={reseller}
                orders={myOrders}
                expenses={manualExpenses}
                onRefreshOrders={() => reseller && loadResellerOrders(reseller)}
                onAddExpense={(newExp) => {
                  const item: ResellerExpenseItem = {
                    id: `exp_${Date.now()}`,
                    ...newExp,
                  };
                  const updated = [item, ...manualExpenses];
                  setManualExpenses(updated);
                  if (reseller) {
                    try {
                      localStorage.setItem(`armey_reseller_expenses_${reseller.id}`, JSON.stringify(updated));
                    } catch (e) {
                      console.warn('Gagal menyimpan beban:', e);
                    }
                  }
                }}
                onDeleteExpense={handleDeleteExpense}
                storeBrandName={storeBrandName || reseller?.storeName}
                storePhone={storePhone || reseller?.phone}
                storeLogoUrl={storeLogoUrl}
                isSyncing={loadingOrders}
              />
            ) : (
              /* KONTEN SUB-VIEW 2: BUKU PIUTANG KLIEN & BUKU KAS OPERASIONAL */
              <div className="space-y-6">
                <div className="border-b border-slate-200/80 pb-3">
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-indigo-600" />
                    <span>Buku Piutang Konsumen & Catatan Kas Toko</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pantau pesanan yang belum dilunasi klien serta beban operasional harian toko reseller Anda.
                  </p>
                </div>

                {/* 4 P&L Headline Metric Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[11px] font-bold">Estimasi Omset Jual (Klien)</span>
                      <ShoppingBag className="h-4 w-4 text-slate-400" />
                    </div>
                    <div className="text-lg sm:text-xl font-black font-mono text-slate-900">
                      {formatRupiah(profitLossSummary.clientRevenue)}
                    </div>
                    <span className="text-[10px] text-slate-400 block">Total penjualan ke konsumen</span>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-indigo-600">
                      <span className="text-[11px] font-bold">Total HPP Modal Pabrik</span>
                      <Receipt className="h-4 w-4 text-indigo-500" />
                    </div>
                    <div className="text-lg sm:text-xl font-black font-mono text-indigo-900">
                      {formatRupiah(profitLossSummary.factoryHppCost)}
                    </div>
                    <span className="text-[10px] text-slate-400 block">Biaya produksi ke AL HIJAZ GARMENT</span>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-rose-600">
                      <span className="text-[11px] font-bold">Beban Operasional Toko</span>
                      <Wallet className="h-4 w-4 text-rose-500" />
                    </div>
                    <div className="text-lg sm:text-xl font-black font-mono text-rose-900">
                      {formatRupiah(profitLossSummary.totalOperationalExpenses)}
                    </div>
                    <span className="text-[10px] text-slate-400 block">Ongkir, stiker, packaging, dll</span>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-500 to-teal-700 text-white rounded-2xl p-4 shadow-md space-y-1">
                    <div className="flex items-center justify-between text-emerald-100">
                      <span className="text-[11px] font-bold">Estimasi Laba Bersih (Cuan)</span>
                      <Trophy className="h-4 w-4 text-amber-300" />
                    </div>
                    <div className="text-lg sm:text-xl font-black font-mono text-white">
                      {formatRupiah(profitLossSummary.netProfit)}
                    </div>
                    <span className="text-[10px] text-emerald-200 block font-semibold">
                      Margin Bersih: ~{profitLossSummary.netProfitMargin}%
                    </span>
                  </div>
                </div>

                {/* DUA SUB-BAGIAN: BUKU PIUTANG KLIEN & BUKU KAS OPERASIONAL */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* SISI KIRI: BUKU PIUTANG KONSUMEN (UNPAID ORDERS) */}
                  <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          <span>Buku Piutang Konsumen Anda</span>
                        </h3>
                        <p className="text-[11px] text-slate-500">Sisa pembayaran pesanan yang belum dilunasi oleh klien Anda</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Total Piutang:</span>
                        <span className="text-xs font-mono font-black text-rose-600">
                          {formatRupiah(profitLossSummary.accountsReceivable)}
                        </span>
                      </div>
                    </div>

                    {profitLossSummary.receivableOrders.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400 space-y-1">
                        <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
                        <p className="font-bold text-slate-700">Semua Tagihan Klien Bersih / Lunas!</p>
                        <p className="text-[11px]">Tidak ada piutang klien yang menggantung saat ini.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {profitLossSummary.receivableOrders.map((o) => {
                          const hpp = Number(o.totalPrice) || 0;
                          const clientEst = Math.round(hpp * 1.3);
                          const dpEst = Number(o.dpAmount) || Math.round(clientEst * 0.5);
                          const remainingPiutang = Math.max(0, clientEst - dpEst);

                          return (
                            <div
                              key={o.id}
                              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-[11px] px-1.5 py-0.2 rounded bg-white text-slate-800 border border-slate-200">
                                    {o.spkNumber}
                                  </span>
                                  <span className="font-bold text-slate-900">{o.customerName}</span>
                                </div>
                                <span className="text-[11px] text-slate-500 block mt-0.5">
                                  {o.productType} &bull; {o.totalQty || o.quantity} Pcs &bull; WA: {o.customerPhone}
                                </span>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <span className="text-[10px] text-slate-400 block">Sisa Belum Dibayar:</span>
                                  <span className="font-mono font-black text-rose-600 text-xs">
                                    {formatRupiah(remainingPiutang)}
                                  </span>
                                </div>

                                <a
                                  href={`https://wa.me/${(o.customerPhone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                                    `Halo Kak ${o.customerName}, kami dari ${storeBrandName || reseller?.storeName || 'Vendor Apparel'}. Menginfokan pesanan SPK ${o.spkNumber} (${o.productType}) saat ini sedang dalam progres. Untuk sisa tagihan sebesar ${formatRupiah(remainingPiutang)} dapat ditransfer menjelang pengiriman ya kak. Terima kasih!`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs cursor-pointer"
                                >
                                  <MessageSquare className="h-3 w-3" />
                                  <span>Tagih WA</span>
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* SISI KANAN: BUKU KAS BEBAN OPERASIONAL RESELLER */}
                  <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Receipt className="h-3.5 w-3.5 text-purple-600" />
                          <span>Catatan Beban Operasional Toko</span>
                        </h3>
                        <p className="text-[11px] text-slate-500">Biaya ongkir subsidi, packaging stiker, pulsa kuota, dll</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddExpenseModalOpen(true)}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-xs shadow-purple-600/20"
                      >
                        <PlusCircle className="h-3 w-3" />
                        <span>+ Beban</span>
                      </button>
                    </div>

                    {manualExpenses.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                        <Wallet className="h-8 w-8 text-slate-300 mx-auto" />
                        <p className="font-semibold text-slate-700">Belum Ada Beban yang Dicatat</p>
                        <p className="text-[11px]">Catat pengeluaran tambahan agar perhitungan laba bersih toko Anda akurat.</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                        {manualExpenses.map((exp) => (
                          <div
                            key={exp.id}
                            className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900">{exp.title}</span>
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700">
                                  {exp.category}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">{exp.date}</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-slate-900 text-xs">
                                -{formatRupiah(exp.amount)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteExpense(exp.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 8: KATALOG DIGITAL & STOK KAIN WORKSHOP AL HIJAZ */}
        {/* ========================================================================= */}
        {activeTab === 'katalog_bahan' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200/80 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-cyan-600" />
                <span>Katalog Bahan & Status Stok Gudang Workshop AL HIJAZ</span>
              </h2>
              <p className="text-xs text-slate-500">
                Informasi ketersediaan bahan baku premium langsung dari pabrik konveksi. Gunakan sebagai acuan edukasi saat menjawab pertanyaan calon pembeli Anda!
              </p>
            </div>

            {/* Auto-Branded Catalog Generator Banner */}
            <div className="bg-gradient-to-r from-slate-950 via-cyan-950 to-slate-900 rounded-3xl p-5 text-white border border-cyan-800/80 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-400/30 text-cyan-300 text-[10px] font-black uppercase">
                  <Sparkles className="h-3 w-3" />
                  <span>White-Label Marketing Kit</span>
                </div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <span>Auto-Branded E-Katalog Generator</span>
                  <span className="text-[10px] bg-cyan-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase">100% Brand Anda</span>
                </h3>
                <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                  Generate katalog digital lengkap dengan logo toko Anda, nomor WhatsApp Anda, dan harga jual yang sudah di-markup. 100% bersih tanpa identitas pabrik AL HIJAZ!
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!isVipReseller) {
                    setIsDepositModalOpen(true);
                  } else {
                    setIsCatalogGeneratorModalOpen(true);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-slate-950 font-black text-xs flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-95 shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                <span>Buka Generator E-Katalog</span>
              </button>
            </div>

            {/* Filter & Pencarian Bahan Master */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={fabricSearchQuery}
                    onChange={(e) => setFabricSearchQuery(e.target.value)}
                    placeholder="Cari bahan kain (contoh: combed 24s, drill, ripstop, fleece, dryfit, pabrik knitto)..."
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:bg-white"
                  />
                  {fabricSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setFabricSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-500 font-bold shrink-0 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-emerald-600" />
                  <span>Menampilkan <strong>{filteredFabrics.length}</strong> dari {OFFICIAL_FABRIC_CATALOG.length} Bahan Kain Resmi</span>
                </div>
              </div>

              {/* Kategori Filter Chips - Sinkron dengan /katalog?tab=kain */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                {[
                  { key: 'ALL', label: `Semua (${OFFICIAL_FABRIC_CATALOG.length})` },
                  { key: 'katun', label: 'Katun Combed' },
                  { key: 'drill', label: 'Drill & Ripstop' },
                  { key: 'fleece', label: 'Fleece & Jaket' },
                  { key: 'dryfit', label: 'Sport & Olahraga' },
                  { key: 'canvas', label: 'Kanvas, Parasut & Puring' }
                ].map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setFabricCategoryFilter(cat.key as any)}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                      fabricCategoryFilter === cat.key
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Kain (50 Bahan Kain Resmi AL HIJAZ GARMENT) */}
            {filteredFabrics.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
                <Layers className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-700">Bahan kain tidak ditemukan</p>
                <p className="text-xs text-slate-400 mt-1">Coba gunakan kata kunci pencarian atau kategori lain</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredFabrics.map((fabric, idx) => {
                  const customImg = customFabricImages[fabric.id];

                  return (
                    <div
                      key={fabric.id}
                      className="group relative rounded-3xl bg-white border border-slate-200 hover:border-emerald-500/60 p-5 transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
                    >
                      <div>
                        {/* Visual / Tekstur Kain atau Foto Kustom */}
                        <div className="relative mb-4 rounded-2xl overflow-hidden group/img">
                          {customImg ? (
                            <div className="relative w-full h-40 sm:h-44 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
                              <img
                                src={customImg}
                                alt={fabric.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[9px] font-bold text-emerald-300 border border-emerald-500/30">
                                Serat Asli
                              </span>
                            </div>
                          ) : (
                            <DefaultFabricVisual item={fabric} />
                          )}
                        </div>

                        {/* Top Header Card */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {fabric.categoryLabel}
                            </span>
                            <span className="text-[10px] font-mono font-bold text-slate-400">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>

                          {fabric.badge && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 shadow-xs flex items-center gap-1">
                              <Star className="h-3 w-3 fill-slate-950" />
                              {fabric.badge}
                            </span>
                          )}
                        </div>

                        {/* Nama Kain & Pabrik */}
                        <h3 className="text-base font-black text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {fabric.name}
                        </h3>
                        <p className="text-xs font-semibold text-emerald-600 mt-0.5 mb-2">
                          Pabrik / Asal: {fabric.pabrik}
                        </p>

                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 mb-3">
                          {fabric.desc}
                        </p>

                        {/* Detail Spesifikasi Kain (GSM & Komposisi) */}
                        <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] mb-3">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Gramasi:</span>
                            <span className="font-bold text-slate-800">{fabric.gsm}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Komposisi:</span>
                            <span className="font-bold text-slate-800 truncate block">{fabric.composition}</span>
                          </div>
                        </div>

                        {/* Rating Karakteristik */}
                        <div className="space-y-1.5 mb-3 text-[10px] bg-slate-50/60 p-2.5 rounded-xl border border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600 font-medium">Kelembutan:</span>
                            <div className="flex gap-0.5 text-emerald-600">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-2.5 w-2.5 ${i < fabric.characteristics.softness ? 'fill-current opacity-100' : 'opacity-25'}`}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-600 font-medium">Kesejukan (Adem):</span>
                            <div className="flex gap-0.5 text-teal-600">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-2.5 w-2.5 ${i < fabric.characteristics.breathability ? 'fill-current opacity-100' : 'opacity-25'}`}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-600 font-medium">Ketahanan:</span>
                            <div className="flex gap-0.5 text-amber-500">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-2.5 w-2.5 ${i < fabric.characteristics.durability ? 'fill-current opacity-100' : 'opacity-25'}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Rekomendasi Penggunaan */}
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 mb-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                            Cocok Untuk:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {fabric.recommendedFor.map((rec, rIdx) => (
                              <span
                                key={rIdx}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700"
                              >
                                {rec}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Footer & Swatches */}
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-500 mr-1 font-medium">Warna:</span>
                            {fabric.swatches.slice(0, 5).map((color, colIdx) => (
                              <span
                                key={colIdx}
                                className="h-3.5 w-3.5 rounded-full border border-slate-300 shadow-2xs"
                                style={{ backgroundColor: color }}
                              />
                            ))}
                            {fabric.swatches.length > 5 && (
                              <span className="text-[10px] text-slate-400 font-mono">+{fabric.swatches.length - 5}</span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedFabricModal(fabric)}
                            className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                            title="Lihat Detail Kain & Karakteristik"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            <span>Detail</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSpkFabric(fabric.name);
                              setActiveTab('spk_baru');
                            }}
                            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-all shadow-xs"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>Pesan di SPK</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const found = dynamicProductsList.find((p) => p.fabrics.includes(fabric.name));
                              if (found) {
                                setCalcProduct(found);
                              }
                              setCalcFabric(fabric.name);
                              setActiveTab('kalkulator');
                            }}
                            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-all"
                          >
                            <Calculator className="h-3.5 w-3.5 text-slate-600" />
                            <span>Kalkulator</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: TABEL PRODUK & ESTIMASI HARGA JUAL */}
        {/* ========================================================================= */}
        {activeTab === 'tabel_produk' && (
          <ProductCatalogTable
            isReseller={true}
            onSelectForOrder={(prod) => {
              const found = dynamicProductsList.find((p) => p.id === prod.id || p.name === prod.name);
              if (found) {
                setSpkProduct(found);
                setSpkFabric(found.fabrics[0] || 'Cotton Combed 24s Super Soft');
                setSpkApplication(found.applications[0] || 'Sablon DTF High Density');
              }
              setActiveTab('spk_baru');
            }}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 4: BANK ASET & MATERI PROMOSI */}
        {/* ========================================================================= */}
        {activeTab === 'bank_aset' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200/80 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Download className="h-4 w-4 text-amber-500" />
                <span>Senjata Penjualan & Asset Bank Reseller</span>
              </h2>
              <p className="text-xs text-slate-500">Template mockup polosan, panduan size chart, dan foto bahan kain bebas watermark untuk Anda pasang di media sosial</p>
            </div>

            {/* Anti-Freeloader Watermark Alert for Trial */}
            {!isVipReseller ? (
              <div className="p-4 rounded-3xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black shrink-0">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-black text-amber-950 text-sm block">Akun Trial: Download Foto HD Terproteksi Watermark</span>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Untuk mengunduh foto & mockup resolusi tinggi (HD) tanpa watermark serta mengakses Auto-Branded Catalog Generator, aktifkan <strong>Saldo Deposit Rp 250.000</strong> (100% jadi saldo pemotong SPK pertama Anda).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDepositModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0 cursor-pointer shadow-xs transition-all"
                >
                  Buka Akses HD VIP
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span><strong>Akses VIP Aktif:</strong> Anda bebas mengunduh seluruh file template mockup HD dan foto kain tanpa watermark.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-xs hover:shadow-md transition-all">
                <div className="h-10 w-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <Shirt className="h-5 w-5" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Template Mockup Polosan</h3>
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${isVipReseller ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                    {isVipReseller ? 'HD Clean' : 'Preview Watermark'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  File PNG transparan & PSD mockup (Kaos, Jersey, Kemeja PDH, Hoodie) siap tempel logo konsumen Anda.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (!isVipReseller) {
                      setIsDepositModalOpen(true);
                    } else {
                      alert('Mengunduh paket template mockup polosan HD AL HIJAZ RESELLER (ZIP)...');
                    }
                  }}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    isVipReseller
                      ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs'
                      : 'bg-amber-400 hover:bg-amber-500 text-slate-950'
                  }`}
                >
                  {isVipReseller ? (
                    <>
                      <Download className="h-3.5 w-3.5 text-amber-400" />
                      <span>Download File Mockup (ZIP HD)</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-3.5 w-3.5 text-slate-950" />
                      <span>Buka Akses HD (Aktivasi Deposit)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-xs hover:shadow-md transition-all">
                <div className="h-10 w-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Tabel Size Chart Standar</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Panduan ukuran resmi Lebar Dada & Panjang Badan konveksi (S sampai 5XL) untuk dibagikan ke calon klien.
                </p>
                <button
                  type="button"
                  onClick={() => alert('Membuka tabel size chart standar AL HIJAZ GARMENT...')}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Eye className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Lihat Tabel Size Chart</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-xs hover:shadow-md transition-all">
                <div className="h-10 w-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <FileText className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Buku Pintar Bahan Kain</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Penjelasan perbedaan Dryfit Milano vs Brazil, Cotton Combed 24s vs 30s, dan American Drill agar Anda lihai closing.
                </p>
                <button
                  type="button"
                  onClick={() => alert('Membuka katalog digital karakteristik bahan kain...')}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Buka Panduan Bahan Kain</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: MANAJEMEN DOMPET, TAGIHAN & RESI DROPSHIP */}
        {/* ========================================================================= */}
        {activeTab === 'tagihan_dompet' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-emerald-600" />
                  <span>Manajemen Tagihan & Invoice Dropship</span>
                </h2>
                <p className="text-xs text-slate-500">Kelola status pembayaran DP, pelunasan SPK, cetak invoice ke pelanggan, dan cetak label resi pengiriman white-label</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => reseller && loadResellerOrders(reseller)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                  <span>Segarkan</span>
                </button>
              </div>
            </div>

            {/* 4 Financial Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-bold">Total Nilai Order</span>
                  <ShoppingBag className="h-4 w-4 text-slate-400" />
                </div>
                <div className="text-lg sm:text-xl font-black font-mono text-slate-900">
                  {formatRupiah(financialSummary.totalOrderValue)}
                </div>
                <span className="text-[10px] text-slate-400 block">{myOrders.length} SPK Diterbitkan</span>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-emerald-600">
                  <span className="text-[11px] font-bold">Sudah Dibayar (DP/Lunas)</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="text-lg sm:text-xl font-black font-mono text-emerald-700">
                  {formatRupiah(financialSummary.totalPaid)}
                </div>
                <span className="text-[10px] text-slate-400 block">Diterima Kas Workshop</span>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-amber-600">
                  <span className="text-[11px] font-bold">Sisa Tagihan Menunggu</span>
                  <Clock className="h-4 w-4 text-amber-500" />
                </div>
                <div className="text-lg sm:text-xl font-black font-mono text-amber-900">
                  {formatRupiah(financialSummary.totalRemaining)}
                </div>
                <span className="text-[10px] text-amber-700 font-semibold block">{financialSummary.unpaidOrdersCount} SPK Perlu Pelunasan</span>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-indigo-600">
                  <span className="text-[11px] font-bold">Total Pcs & Diskon</span>
                  <Trophy className="h-4 w-4 text-indigo-500" />
                </div>
                <div className="text-lg sm:text-xl font-black font-mono text-indigo-900">
                  {financialSummary.totalPcs} Pcs
                </div>
                <span className="text-[10px] text-indigo-700 font-bold block">Hemat {formatRupiah(financialSummary.estimatedSavedDiscount)}</span>
              </div>
            </div>

            {/* Rekening Pembayaran Resmi AL HIJAZ GARMENT */}
            <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 rounded-3xl p-5 sm:p-6 text-white border border-slate-800 space-y-4 shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <span>Rekening Resmi Pembayaran Workshop Produksi</span>
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                        Terverifikasi
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">Pembayaran DP 50% atau Pelunasan wajib ditransfer hanya ke rekening perusahaan resmi di bawah ini</p>
                  </div>
                </div>

                <a
                  href={`https://wa.me/6282125633154?text=${encodeURIComponent(
                    `Halo Admin Keuangan AL HIJAZ GARMENT, saya mitra reseller ${storeBrandName || reseller?.storeName || reseller?.fullName} ingin konfirmasi pembayaran DP/Pelunasan pesanan.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Konfirmasi Bukti Transfer via WA</span>
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                {/* BCA */}
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black tracking-wider text-amber-300">BANK BCA</span>
                      <span className="text-[10px] text-slate-400">014</span>
                    </div>
                    <div className="font-mono font-black text-base text-white tracking-wide mt-0.5">
                      233-098-7711
                    </div>
                    <span className="text-[11px] text-slate-300">a/n AL HIJAZ GARMENT</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyBank('2330987711', 'BCA')}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  >
                    {copiedBank === 'BCA' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedBank === 'BCA' ? 'Tersalin' : 'Salin Rek'}</span>
                  </button>
                </div>

                {/* Mandiri */}
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black tracking-wider text-amber-300">BANK MANDIRI</span>
                      <span className="text-[10px] text-slate-400">008</span>
                    </div>
                    <div className="font-mono font-black text-base text-white tracking-wide mt-0.5">
                      1300-019-882-991
                    </div>
                    <span className="text-[11px] text-slate-300">a/n AL HIJAZ GARMENT</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyBank('1300019882991', 'Mandiri')}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  >
                    {copiedBank === 'Mandiri' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedBank === 'Mandiri' ? 'Tersalin' : 'Salin Rek'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Filter & List of Invoices / Orders */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setBillingFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      billingFilter === 'ALL'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua ({myOrders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingFilter('UNPAID')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      billingFilter === 'UNPAID'
                        ? 'bg-white text-amber-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Menunggu Bayar ({financialSummary.unpaidOrdersCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingFilter('PAID')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      billingFilter === 'PAID'
                        ? 'bg-white text-emerald-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Lunas ({myOrders.length - financialSummary.unpaidOrdersCount})
                  </button>
                </div>

                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={billingSearch}
                    onChange={(e) => setBillingSearch(e.target.value)}
                    placeholder="Cari SPK / Nama Pelanggan..."
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 w-full sm:w-64"
                  />
                </div>
              </div>

              {filteredBillingOrders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-2">
                  <Receipt className="h-8 w-8 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-800">Tidak Ada Tagihan Ditemukan</h3>
                  <p className="text-xs text-slate-400">Tidak ada riwayat tagihan SPK yang sesuai dengan filter pencarian ini.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredBillingOrders.map((order) => {
                    const price = Number(order.totalPrice) || 0;
                    const dp = Number(order.dpAmount) || 0;
                    const remaining = Number(order.remainingAmount) || (order.paymentStatus === 'PAID' ? 0 : price - dp);

                    return (
                      <div
                        key={order.id}
                        className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 hover:border-amber-300 hover:shadow-xs transition-all space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                              {order.spkNumber}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              {order.customerName}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              &bull; {order.productType} ({order.totalQty || order.quantity} Pcs)
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {order.paymentStatus === 'PAID' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                                LUNAS
                              </span>
                            ) : order.paymentStatus === 'DP_PAID' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                                DP 50% TERBAYAR
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-900 border border-rose-300">
                                MENUNGGU PEMBAYARAN
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="grid grid-cols-3 gap-4 text-xs">
                            <div>
                              <span className="text-slate-400 block text-[10px]">Total Biaya Modal:</span>
                              <span className="font-mono font-black text-slate-900 text-sm">
                                {formatRupiah(price)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">Sudah Dibayar:</span>
                              <span className="font-mono font-bold text-emerald-700">
                                {formatRupiah(order.paymentStatus === 'PAID' ? price : dp)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">Sisa Tagihan:</span>
                              <span className="font-mono font-black text-rose-600">
                                {formatRupiah(order.paymentStatus === 'PAID' ? 0 : remaining)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedInvoiceOrder(order);
                                setInvoiceType('CLIENT');
                                const totalQty = order.totalQty || order.quantity || 12;
                                setInvoiceClientCustomPrice(order.basePricePerPcs || Math.round((price / totalQty) * 1.3));
                              }}
                              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                            >
                              <Receipt className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Cetak Invoice</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedShippingLabelOrder(order)}
                              className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-purple-200"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Cetak Resi</span>
                            </button>

                            <a
                              href={`https://wa.me/6282125633154?text=${encodeURIComponent(
                                `Halo Admin Keuangan AL HIJAZ GARMENT, saya konfirmasi pembayaran untuk pesanan:\n• No SPK: ${order.spkNumber}\n• Klien: ${order.customerName}\n• Nominal: ${formatRupiah(remaining > 0 ? remaining : price)}\n\nMohon dicek bukti transfer terlampir. Terima kasih!`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-all"
                              title="Konfirmasi Pembayaran SPK via WhatsApp"
                            >
                              <Phone className="h-4 w-4" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: PENGATURAN TOKO & WHITE-LABEL DROPSHIP */}
        {/* ========================================================================= */}
        {activeTab === 'pengaturan_toko' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200/80 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Settings className="h-4 w-4 text-purple-600" />
                <span>Pengaturan Identitas Toko & White-Label Dropship</span>
              </h2>
              <p className="text-xs text-slate-500">
                Informasi toko Anda di bawah ini yang akan otomatis tercetak pada Resi Pengiriman Paket Fisik dan Dokumen Invoice Pelanggan. Pabrik AL HIJAZ menjamin 100% white-label tanpa jejak vendor.
              </p>
            </div>

            {saveSettingsNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{saveSettingsNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form Input Pengaturan Toko */}
              <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Formulir Profil Usaha Anda
                </h3>

                <form onSubmit={handleSaveStoreSettings} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Brand / Toko Anda (Dropship) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={storeBrandName}
                      onChange={(e) => setStoreBrandName(e.target.value)}
                      placeholder="Contoh: Juara Apparel Indonesia"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                    <span className="text-[10px] text-slate-400">Nama toko inilah yang akan muncul di resi pengirim & kop katalog</span>
                  </div>

                  {/* Logo Brand Toko (Upload / Edit / URL) */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                          <ImageIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-slate-800">
                            Logo Toko / Brand Reseller (White-Label)
                          </label>
                          <span className="text-[10px] text-slate-500">
                            Otomatis muncul di resi dropship, invoice penawaran, dan e-katalog klien Anda
                          </span>
                        </div>
                      </div>

                      {storeLogoUrl && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          Logo Terpasang
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
                      {/* Preview Avatar Box */}
                      <div className="relative group shrink-0">
                        <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-1.5 flex items-center justify-center overflow-hidden shadow-xs">
                          {storeLogoUrl ? (
                            <img
                              src={storeLogoUrl}
                              alt="Logo Toko"
                              className="max-h-full max-w-full object-contain"
                              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                            />
                          ) : (
                            <div className="text-center p-2 text-slate-400">
                              <Store className="h-7 w-7 mx-auto mb-1 opacity-40" />
                              <span className="text-[9px] font-bold block leading-tight">Belum Ada Logo</span>
                            </div>
                          )}
                        </div>

                        {isUploadingLogo && (
                          <div className="absolute inset-0 bg-slate-900/60 rounded-2xl flex items-center justify-center text-white">
                            <RefreshCw className="h-5 w-5 animate-spin" />
                          </div>
                        )}
                      </div>

                      {/* Action Buttons & Info */}
                      <div className="flex-1 space-y-2 text-center sm:text-left w-full">
                        <input
                          ref={logoFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <button
                            type="button"
                            disabled={isUploadingLogo}
                            onClick={() => logoFileInputRef.current?.click()}
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs shadow-purple-600/20 transition-all active:scale-95 disabled:opacity-50"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>{storeLogoUrl ? 'Ganti File Logo' : 'Upload File Logo'}</span>
                          </button>

                          {storeLogoUrl && (
                            <button
                              type="button"
                              onClick={() => setStoreLogoUrl('')}
                              className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center gap-1 cursor-pointer transition-all border border-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus Logo</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setShowLogoUrlInput(!showLogoUrlInput)}
                            className="px-2.5 py-2 rounded-xl text-slate-500 hover:text-slate-700 text-xs font-semibold cursor-pointer underline hover:no-underline"
                          >
                            {showLogoUrlInput ? 'Tutup URL' : 'Atau Tempel URL Link'}
                          </button>
                        </div>

                        <p className="text-[10px] text-slate-500">
                          Mendukung PNG transparan, JPG, WebP. Gambar otomatis dioptimalkan untuk cetak thermal & invoice digital.
                        </p>

                        {/* Optional URL Input */}
                        {showLogoUrlInput && (
                          <div className="pt-1.5">
                            <input
                              type="url"
                              value={storeLogoUrl}
                              onChange={(e) => setStoreLogoUrl(e.target.value)}
                              placeholder="https://domainanda.com/logo.png atau link gambar online"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nomor WhatsApp Toko <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={storePhone}
                        onChange={(e) => setStorePhone(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Email Usaha
                      </label>
                      <input
                        type="email"
                        value={storeEmail}
                        onChange={(e) => setStoreEmail(e.target.value)}
                        placeholder="halo@brandanda.com"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Rekening Pembayaran Klien Reseller */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-3">
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="h-4 w-4 text-amber-600" />
                      <span className="text-xs font-bold text-amber-900">Rekening Tujuan Pembayaran Klien Anda</span>
                    </div>
                    <p className="text-[10px] text-amber-700 leading-relaxed">
                      Nomor rekening ini akan dicantumkan pada Invoice tagihan ke konsumen Anda (bukan rekening pabrik AL HIJAZ).
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Bank</label>
                        <input
                          type="text"
                          value={storeBankName}
                          onChange={(e) => setStoreBankName(e.target.value)}
                          placeholder="BCA / Mandiri / BRI"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Nomor Rekening</label>
                        <input
                          type="text"
                          value={storeBankAccount}
                          onChange={(e) => setStoreBankAccount(e.target.value)}
                          placeholder="1234567890"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Atas Nama (A/N)</label>
                        <input
                          type="text"
                          value={storeBankHolder}
                          onChange={(e) => setStoreBankHolder(e.target.value)}
                          placeholder="Nama Pemilik"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Kota / Domisili Pengirim
                      </label>
                      <input
                        type="text"
                        value={storeCity}
                        onChange={(e) => setStoreCity(e.target.value)}
                        placeholder="Contoh: Bandung / Jakarta"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Slogan / Tagline Brand
                      </label>
                      <input
                        type="text"
                        value={storeTagline}
                        onChange={(e) => setStoreTagline(e.target.value)}
                        placeholder="Solusi Custom Apparel Berkualitas"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Alamat Lengkap Toko / Pengirim
                    </label>
                    <textarea
                      rows={2}
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      placeholder="Contoh: Jl. Riau No. 45, Citarum, Kota Bandung, Jawa Barat"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Catatan Kaki Resi (Footer Memo Paket)
                    </label>
                    <textarea
                      rows={2}
                      value={storeFooterNote}
                      onChange={(e) => setStoreFooterNote(e.target.value)}
                      placeholder="Contoh: Terima kasih sudah belanja di toko kami! Video unboxing tanpa jeda diperlukan untuk klaim komplain."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Simpan Pengaturan Toko White-Label</span>
                  </button>
                </form>
              </div>

              {/* Live Interactive Preview Resi Pengiriman Fisik */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 text-purple-600" />
                    <span>Simulasi Resi Paket Fisik (Live)</span>
                  </h3>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                    100% White-Label
                  </span>
                </div>

                {/* Resi Box Container */}
                <div className="bg-white border-2 border-dashed border-slate-300 rounded-3xl p-5 shadow-sm space-y-4">
                  {/* Mock Sticker Thermal Resi */}
                  <div className="bg-white border-2 border-slate-900 rounded-2xl p-4 text-slate-900 font-sans text-xs space-y-3 shadow-xs">
                    {/* Header Resi */}
                    <div className="border-b-2 border-slate-900 pb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {storeLogoUrl ? (
                          <div className="h-9 w-9 rounded-lg border border-slate-300 bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                            <img src={storeLogoUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
                          </div>
                        ) : null}
                        <div className="min-w-0">
                          <div className="font-black text-sm tracking-tight text-slate-900 truncate">
                            {storeBrandName || 'NAMA TOKO ANDA'}
                          </div>
                          <div className="text-[10px] text-slate-500 font-medium truncate">
                            {storeTagline || 'Custom Apparel & Merchandise'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-slate-900 text-white block">
                          J&T / SICEPAT
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono">NON-COD</span>
                      </div>
                    </div>

                    {/* Barcode Mock */}
                    <div className="bg-slate-50 border border-slate-300 rounded-lg p-2 text-center space-y-1">
                      <div className="h-8 flex items-center justify-center gap-1 overflow-hidden opacity-80">
                        {Array.from({ length: 36 }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-full bg-slate-900 ${i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'}`}
                          />
                        ))}
                      </div>
                      <div className="font-mono font-bold text-[10px] tracking-widest text-slate-700">
                        SPK-202610-AL HIJAZ-DEMO
                      </div>
                    </div>

                    {/* Sender Box */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-0.5">
                      <span className="text-[9px] font-black uppercase text-slate-500 block">
                        PENGIRIM (FROM):
                      </span>
                      <div className="font-black text-slate-900">
                        {storeBrandName || 'Nama Toko Anda'}
                      </div>
                      <div className="font-mono text-slate-700">
                        {storePhone || '08xxxxxxxxxx'}
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        {storeAddress || storeCity || 'Bandung, Jawa Barat'}
                      </div>
                    </div>

                    {/* Receiver Box */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-0.5">
                      <span className="text-[9px] font-black uppercase text-slate-500 block">
                        PENERIMA (TO):
                      </span>
                      <div className="font-black text-slate-900">
                        Budi Santoso (Klien Anda)
                      </div>
                      <div className="font-mono text-slate-700">
                        0812-3456-7890
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        Jl. Gatot Subroto No. 88, Menteng, Jakarta Selatan, DKI Jakarta (12930)
                      </div>
                    </div>

                    {/* Package Info */}
                    <div className="border-t border-b border-slate-200 py-1.5 flex justify-between text-[10px]">
                      <span>Isi: <strong>Kaos Custom Combed 24s (24 Pcs)</strong></span>
                      <span>Berat: <strong>6.0 Kg</strong></span>
                    </div>

                    {/* Footer Memo */}
                    <div className="text-[9px] text-slate-500 italic text-center leading-tight">
                      &ldquo;{storeFooterNote || 'Terima kasih telah berbelanja di toko kami!'}&rdquo;
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                    Lihat bagaimana paket Anda terlihat bersih di mata pelanggan. <strong>Sama sekali tidak ada tulisan AL HIJAZ GARMENT</strong> sehingga pelanggan akan setia repeat order ke brand Anda!
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FOOTER RESELLER PORTAL */}
        <footer className="pt-8 pb-6 border-t border-purple-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3 mt-12">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-slate-800 tracking-tight">AL HIJAZ GARMENT</span>
            <span>&bull;</span>
            <span>Portal Kemitraan Reseller Resmi &copy; 2026 AL HIJAZ GARMENT</span>
            <span>&bull;</span>
            <span>Pemilik: <strong className="text-purple-900 font-bold">{reseller.fullName}</strong></span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sistem ERP Terhubung
            </span>
            <span>CS AL HIJAZ: <strong className="font-mono text-slate-700">0821-2563-3154</strong></span>
          </div>
        </footer>
      </main>
      </div>

      {/* ========================================================================= */}
      {/* MODAL PRINTABLE: INVOICE DROPSHIP */}
      {/* ========================================================================= */}
      {selectedInvoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden my-auto border border-slate-200">
            {/* Header Control Modal (No-Print) */}
            <div className="bg-slate-900 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <Receipt className="h-5 w-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-black">Cetak Dokumen Invoice</h3>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedInvoiceOrder.spkNumber}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-white/10 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setInvoiceType('CLIENT')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      invoiceType === 'CLIENT'
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ke Klien Pembeli
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceType('FACTORY')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      invoiceType === 'FACTORY'
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Modal Pabrik
                  </button>
                </div>

                {invoiceType === 'CLIENT' && (
                  <button
                    type="button"
                    onClick={() => handleSendWhatsAppInvoice(selectedInvoiceOrder, invoiceClientCustomPrice)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
                    title="Kirim Rincian Tagihan & Rekening via WhatsApp"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Kirim WA</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs shadow-purple-600/25"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedInvoiceOrder(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Customizer Option for Client Invoice */}
            {invoiceType === 'CLIENT' && (
              <div className="bg-emerald-50/70 border-b border-emerald-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-900">Atur Harga Jual Satuan ke Klien Anda:</span>
                  <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-emerald-300">
                    <span className="text-slate-400 font-mono text-[11px]">Rp</span>
                    <input
                      type="number"
                      step={1000}
                      value={invoiceClientCustomPrice}
                      onChange={(e) => setInvoiceClientCustomPrice(Number(e.target.value) || 0)}
                      className="w-28 text-xs font-mono font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-emerald-800 font-medium">
                  {(() => {
                    const totalQty = selectedInvoiceOrder.totalQty || selectedInvoiceOrder.quantity || 12;
                    const totalClient = invoiceClientCustomPrice * totalQty;
                    const totalFactory = Number(selectedInvoiceOrder.totalPrice) || 0;
                    const netMargin = Math.max(0, totalClient - totalFactory);
                    return `Cuan Bersih Anda: ${formatRupiah(netMargin)} (${totalClient > 0 ? Math.round((netMargin / totalClient) * 100) : 0}%)`;
                  })()}
                </div>
              </div>
            )}

            {/* Printable Invoice Paper Area */}
            <div id="invoice-printable-area" className="p-6 sm:p-8 space-y-6 text-slate-900 font-sans text-xs max-h-[75vh] overflow-y-auto">
              {/* Header Toko Reseller */}
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">
                    {invoiceType === 'CLIENT' 
                      ? (storeBrandName || reseller?.storeName || reseller?.fullName || 'TOKO RESELLER') 
                      : 'AL HIJAZ GARMENT'}
                  </h1>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {invoiceType === 'CLIENT'
                      ? (storeTagline || 'Custom Apparel & Merchandise')
                      : 'Atelier Garment & Konveksi Terintegrasi'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-tight">
                    {invoiceType === 'CLIENT'
                      ? `${storeAddress || storeCity || 'Bandung'} • WA: ${storePhone || reseller?.phone || '-'}`
                      : 'Jl. Raya Cigondewah No. 18, Bandung • Keuangan Workshop'}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 block">
                    FAKTUR / INVOICE
                  </span>
                  <span className="font-mono font-black text-base text-slate-900 block mt-0.5">
                    INV-{selectedInvoiceOrder.spkNumber}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Tanggal: {selectedInvoiceOrder.orderDate ? formatDateIndo(selectedInvoiceOrder.orderDate) : formatDateIndo(new Date().toISOString())}
                  </span>
                </div>
              </div>

              {/* Bill To & Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                    DITUJUKAN KEPADA:
                  </span>
                  <div className="font-bold text-slate-900">
                    {selectedInvoiceOrder.customerName}
                  </div>
                  <div className="font-mono text-slate-600">
                    {selectedInvoiceOrder.customerPhone}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5 leading-tight">
                    {selectedInvoiceOrder.shippingAddress || 'Alamat tujuan pesanan'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                    STATUS PEMBAYARAN:
                  </span>
                  <span className={`inline-block font-mono font-black text-xs px-2.5 py-1 rounded-full ${
                    selectedInvoiceOrder.paymentStatus === 'PAID'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : selectedInvoiceOrder.paymentStatus === 'DP_PAID'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                  }`}>
                    {selectedInvoiceOrder.paymentStatus === 'PAID' ? 'LUNAS (PAID)' : selectedInvoiceOrder.paymentStatus === 'DP_PAID' ? 'DP TERBAYAR' : 'BELUM BAYAR'}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-2">
                    Metode: Transfer Bank
                  </span>
                </div>
              </div>

              {/* Table of Items */}
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-900 text-slate-700">
                    <th className="py-2">Deskripsi Produk & Spesifikasi</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Harga Satuan</th>
                    <th className="py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedInvoiceOrder.items && selectedInvoiceOrder.items.length > 0 ? (
                    selectedInvoiceOrder.items.map((item, idx) => {
                      const itemQty = item.totalQty || item.quantity || 1;
                      const itemUnitPrice = invoiceType === 'CLIENT'
                        ? (invoiceClientCustomPrice || item.unitPrice || 65000)
                        : (item.unitPrice || Math.round((item.subtotal || 0) / itemQty));
                      const itemSubtotal = itemUnitPrice * itemQty;

                      return (
                        <tr key={item.id || idx}>
                          <td className="py-3">
                            <span className="font-bold text-slate-900 block">
                              {idx + 1}. {item.productType}
                            </span>
                            <span className="text-[11px] text-slate-500 block">
                              Bahan: {item.fabricType || 'Standar Garment'} &bull; Sablon: {item.applicationType || 'DTF Premium'}
                            </span>
                            {item.notes && (
                              <span className="text-[10px] text-slate-400 block mt-0.5 italic">
                                Catatan: {item.notes}
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-center font-mono font-bold">
                            {itemQty} pcs
                          </td>
                          <td className="py-3 text-right font-mono">
                            {formatRupiah(itemUnitPrice)}
                          </td>
                          <td className="py-3 text-right font-mono font-black text-slate-900">
                            {formatRupiah(itemSubtotal)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    (() => {
                      const totalQty = selectedInvoiceOrder.totalQty || selectedInvoiceOrder.quantity || 12;
                      const unitPrice = invoiceType === 'CLIENT'
                        ? (invoiceClientCustomPrice || 65000)
                        : Math.round((Number(selectedInvoiceOrder.totalPrice) || 0) / totalQty);
                      const subtotal = unitPrice * totalQty;

                      return (
                        <tr>
                          <td className="py-3">
                            <span className="font-bold text-slate-900 block">
                              {selectedInvoiceOrder.productType}
                            </span>
                            <span className="text-[11px] text-slate-500 block">
                              Bahan: {selectedInvoiceOrder.fabricType || 'Standar Garment'} &bull; Sablon: {selectedInvoiceOrder.applicationType || 'DTF Premium'}
                            </span>
                            {selectedInvoiceOrder.notes && (
                              <span className="text-[10px] text-slate-400 block mt-0.5 italic">
                                Catatan: {selectedInvoiceOrder.notes}
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-center font-mono font-bold">
                            {totalQty} pcs
                          </td>
                          <td className="py-3 text-right font-mono">
                            {formatRupiah(unitPrice)}
                          </td>
                          <td className="py-3 text-right font-mono font-black text-slate-900">
                            {formatRupiah(subtotal)}
                          </td>
                        </tr>
                      );
                    })()
                  )}
                </tbody>
              </table>

              {/* Invoice Totals & Payment Instructions */}
              <div className="border-t-2 border-slate-900 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                {/* Bank Account & 7-Day Validity Terms */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    <span>Instruksi Pembayaran & Produksi:</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-tight">
                    • <strong>DP Minimal 50%:</strong> Pengerjaan pola, potong bahan kain, dan workshop dimulai setelah konfirmasi pembayaran DP diterima.
                  </p>
                  <p className="text-[11px] text-slate-600 leading-tight">
                    • <strong>Masa Berlaku Invoice:</strong> Dokumen tagihan ini berlaku selama <strong>7 hari kalender</strong> sejak tanggal diterbitkan.
                  </p>
                  <div className="pt-1.5 border-t border-slate-200 text-[11px] space-y-0.5">
                    <span className="text-slate-500 font-semibold block text-[10px] uppercase">Rekening Pembayaran:</span>
                    <span className="font-bold text-slate-900 block font-mono">
                      {reseller?.bankName || 'BCA / Mandiri'}: {reseller?.bankAccountNumber || '-'}
                    </span>
                    <span className="text-slate-500 text-[10px] block">
                      a.n {reseller?.bankAccountHolder || storeBrandName || reseller?.fullName || 'Toko Reseller'}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <div className="w-full sm:w-64 space-y-1.5 text-xs">
                    {(() => {
                      const totalQty = selectedInvoiceOrder.totalQty || selectedInvoiceOrder.quantity || 12;
                      let grandTotal = 0;
                      if (selectedInvoiceOrder.items && selectedInvoiceOrder.items.length > 0) {
                        grandTotal = selectedInvoiceOrder.items.reduce((acc, it) => {
                          const itQty = it.totalQty || it.quantity || 1;
                          const itPrice = invoiceType === 'CLIENT'
                            ? (invoiceClientCustomPrice || it.unitPrice || 65000)
                            : (it.unitPrice || Math.round((it.subtotal || 0) / itQty));
                          return acc + (itPrice * itQty);
                        }, 0);
                      } else {
                        const unitPrice = invoiceType === 'CLIENT'
                          ? (invoiceClientCustomPrice || 65000)
                          : Math.round((Number(selectedInvoiceOrder.totalPrice) || 0) / totalQty);
                        grandTotal = unitPrice * totalQty;
                      }
                      const dp = Number(selectedInvoiceOrder.dpAmount) || Math.round(grandTotal * 0.5);
                      const remaining = selectedInvoiceOrder.paymentStatus === 'PAID' ? 0 : Math.max(0, grandTotal - dp);

                      return (
                        <>
                          <div className="flex justify-between text-slate-600">
                            <span>Total Tagihan:</span>
                            <span className="font-mono font-bold text-slate-900">{formatRupiah(grandTotal)}</span>
                          </div>
                          {selectedInvoiceOrder.paymentStatus !== 'UNPAID' && (
                            <div className="flex justify-between text-emerald-700">
                              <span>DP / Pembayaran Masuk:</span>
                              <span className="font-mono font-bold">-{formatRupiah(selectedInvoiceOrder.paymentStatus === 'PAID' ? grandTotal : dp)}</span>
                            </div>
                          )}
                          <div className="flex justify-between border-t border-slate-300 pt-1.5 text-sm font-black text-slate-900">
                            <span>Sisa Pelunasan:</span>
                            <span className="font-mono text-rose-600">{formatRupiah(remaining)}</span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="border-t border-slate-200 pt-4 text-[10px] text-slate-500 space-y-1">
                <div className="font-bold text-slate-700">Ketentuan & Garansi:</div>
                <p>1. Barang yang diproduksi telah melalui tahapan Quality Control (QC) ketat.</p>
                <p>2. Segala bentuk komplain wajib menyertakan rekaman video unboxing utuh tanpa jeda.</p>
                <p className="italic text-slate-400 mt-2">Dokumen ini sah dan diterbitkan secara digital oleh sistem.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL PRINTABLE: LABEL RESI PENGIRIMAN (STICKER PAKET 100x150MM) */}
      {/* ========================================================================= */}
      {selectedShippingLabelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden my-auto border border-slate-200">
            {/* Header Control Modal (No-Print) */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Printer className="h-4 w-4 text-purple-400" />
                <h3 className="text-xs font-black">Cetak Label Resi Pengiriman (Sticker)</h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs shadow-purple-600/25"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Label (Ctrl+P)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedShippingLabelOrder(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Printable Thermal Label Area */}
            <div id="shipping-label-printable-area" className="p-6 bg-slate-100 flex justify-center">
              <div className="w-[360px] bg-white border-2 border-slate-900 rounded-2xl p-4 text-slate-900 font-sans text-xs space-y-3 shadow-md">
                {/* Header Resi */}
                <div className="border-b-2 border-slate-900 pb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {storeLogoUrl ? (
                      <div className="h-9 w-9 rounded-lg border border-slate-300 bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                        <img src={storeLogoUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
                      </div>
                    ) : null}
                    <div className="min-w-0">
                      <div className="font-black text-sm tracking-tight text-slate-900 truncate">
                        {storeBrandName || reseller?.storeName || reseller?.fullName || 'TOKO RESELLER'}
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium truncate">
                        {storeTagline || 'Custom Apparel & Merchandise'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-slate-900 text-white block">
                      {selectedShippingLabelOrder.courier || selectedShippingLabelOrder.shippingCourier || 'J&T / SICEPAT'}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">NON-COD</span>
                  </div>
                </div>

                {/* Barcode Mock */}
                <div className="bg-slate-50 border border-slate-300 rounded-lg p-2 text-center space-y-1">
                  <div className="h-8 flex items-center justify-center gap-1 overflow-hidden opacity-80">
                    {Array.from({ length: 36 }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-full bg-slate-900 ${i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'}`}
                      />
                    ))}
                  </div>
                  <div className="font-mono font-bold text-[10px] tracking-widest text-slate-700">
                    {selectedShippingLabelOrder.trackingNumber || selectedShippingLabelOrder.spkNumber}
                  </div>
                </div>

                {/* Sender Box */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-0.5">
                  <span className="text-[9px] font-black uppercase text-slate-500 block">
                    PENGIRIM (FROM):
                  </span>
                  <div className="font-black text-slate-900">
                    {storeBrandName || reseller?.storeName || reseller?.fullName || 'Toko Reseller'}
                  </div>
                  <div className="font-mono text-slate-700">
                    {storePhone || reseller?.phone || '08xxxxxxxxxx'}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight">
                    {storeAddress || storeCity || reseller?.address || 'Bandung, Jawa Barat'}
                  </div>
                </div>

                {/* Receiver Box */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-0.5">
                  <span className="text-[9px] font-black uppercase text-slate-500 block">
                    PENERIMA (TO):
                  </span>
                  <div className="font-black text-slate-900">
                    {selectedShippingLabelOrder.customerName}
                  </div>
                  <div className="font-mono text-slate-700">
                    {selectedShippingLabelOrder.customerPhone}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight">
                    {selectedShippingLabelOrder.shippingAddress || 'Alamat tujuan penerima pesanan'}
                  </div>
                </div>

                {/* Package Info */}
                <div className="border-t border-b border-slate-200 py-1.5 flex justify-between text-[10px]">
                  <span>Isi: <strong>{selectedShippingLabelOrder.productType} ({selectedShippingLabelOrder.totalQty || selectedShippingLabelOrder.quantity || 12} Pcs)</strong></span>
                  <span>Berat: <strong>{(((selectedShippingLabelOrder.totalQty || selectedShippingLabelOrder.quantity || 12) * 0.25)).toFixed(1)} Kg</strong></span>
                </div>

                {/* Footer Memo */}
                <div className="text-[9px] text-slate-500 italic text-center leading-tight">
                  &ldquo;{storeFooterNote || 'Terima kasih atas pesanan Anda. Harap buat video unboxing utuh tanpa jeda saat membuka paket.'}&rdquo;
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL JENJANG TIER & DISKON */}
      {isTierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-6 relative max-h-[90vh] overflow-y-auto">
            {/* Close button */}
            <button
              type="button"
              onClick={() => setIsTierModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Jenjang Tier & Benefit Diskon Reseller
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Sistem level kemitraan AL HIJAZ GARMENT. Dapatkan potongan harga modal per pcs lebih besar seiring pertumbuhan omset Anda!
                </p>
              </div>
            </div>

            {/* Grid Tier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {Object.entries(TIER_DISCOUNTS).map(([key, item]) => {
                const isCurrent = currentTierKey === key;
                return (
                  <div
                    key={key}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-300/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-amber-500" />
                        <span className="text-xs font-black text-slate-900">{item.label}</span>
                      </div>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950">
                          Level Anda Saat Ini
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span>Syarat Akumulasi Order:</span>
                        <span className="font-bold text-slate-800">&ge; {item.minQty} pcs</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Diskon Khusus:</span>
                        <span className="text-sm font-black">-{formatRupiah(item.discountPerPcs)} / pcs</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Keuntungan Dropship White-Label */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Jaminan 100% White-Label & Dropship Aman</span>
              </h4>
              <ul className="text-xs text-slate-600 space-y-1.5 pl-6 list-disc">
                <li>Resi pengiriman & lakban kemasan paket hanya menggunakan nama toko / brand Anda.</li>
                <li>Pabrik AL HIJAZ GARMENT tidak akan menyisipkan brosur atau kontak internal kami ke pembeli Anda.</li>
                <li>Garansi retur / reparasi gratis apabila terjadi cacat produksi dari pihak konveksi kami.</li>
              </ul>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsTierModalOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-all"
              >
                Mengerti & Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: PANDUAN INSTALASI APLIKASI DI HP (PWA) */}
      {/* ========================================================================= */}
      {isPwaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsPwaModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Smartphone className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Pasang Aplikasi di Layar Utama HP
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Akses portal reseller tanpa perlu mengetik URL browser berulang kali. Lebih cepat, ringan, dan praktis seperti aplikasi native!
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Android Guide */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span className="h-6 w-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-[11px]">
                    1
                  </span>
                  <span>Pengguna Android (Google Chrome)</span>
                </div>
                <ol className="list-decimal pl-7 space-y-1 text-slate-600">
                  <li>Buka link portal ini di browser <b>Google Chrome</b>.</li>
                  <li>Ketuk ikon titik tiga (<b>⋮</b>) di pojok kanan atas browser.</li>
                  <li>Pilih opsi <b>&ldquo;Instal Aplikasi&rdquo;</b> atau <b>&ldquo;Tambahkan ke Layar Utama&rdquo;</b>.</li>
                  <li>Ikon <b>AL HIJAZ Partner</b> akan otomatis muncul di layar HP Anda.</li>
                </ol>
              </div>

              {/* iOS Guide */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span className="h-6 w-6 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-black text-[11px]">
                    2
                  </span>
                  <span>Pengguna iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal pl-7 space-y-1 text-slate-600">
                  <li>Buka link portal ini menggunakan browser <b>Safari</b>.</li>
                  <li>Ketuk tombol <b>Share</b> (ikon kotak dengan panah ke atas) di bagian bawah layar.</li>
                  <li>Gulir ke bawah dan ketuk opsi <b>&ldquo;Add to Home Screen&rdquo; (Tambah ke Layar Utama)</b>.</li>
                  <li>Ketuk <b>Add</b> di pojok kanan atas. Selesai!</li>
                </ol>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsPwaModalOpen(false)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-all"
              >
                Tutup Panduan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: TAMBAH PELANGGAN MANUAL KE CRM */}
      {/* ========================================================================= */}
      {isAddCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsAddCustomerModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Tambah Konsumen Baru ke CRM
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Simpan profil calon pembeli atau relasi Anda untuk mempermudah follow-up di masa depan.
                </p>
              </div>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Pelanggan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Contoh: Bpk. Bambang Setiadi"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    No. WhatsApp <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Instansi / Komunitas / Kampus
                  </label>
                  <input
                    type="text"
                    value={newCustOrg}
                    onChange={(e) => setNewCustOrg(e.target.value)}
                    placeholder="Contoh: PT Telkom / Himpunan ITB"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Pengiriman (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  placeholder="Jl. Merdeka No. 45, Coblong, Kota Bandung"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Preferensi Konsumen
                </label>
                <input
                  type="text"
                  value={newCustNotes}
                  onChange={(e) => setNewCustNotes(e.target.value)}
                  placeholder="Contoh: Suka bahan Cotton Combed 24s warna gelap, ukuran rata-rata L"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-500 hover:text-slate-800 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-purple-600/20 transition-all"
                >
                  Simpan ke Buku Pelanggan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: GENERATOR TEMPLATE FOLLOW-UP WHATSAPP */}
      {/* ========================================================================= */}
      {selectedFollowUpCust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedFollowUpCust(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Follow-Up WhatsApp Konsumen
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kirim pesan sopan & profesional ke <b>{selectedFollowUpCust.name}</b> ({selectedFollowUpCust.phone})
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Pilih Template Pesan Siap Kirim:
              </span>

              {/* 3 Template Pilihan */}
              {[
                {
                  id: 'tanya_kabar',
                  label: 'Tanya Kepuasan Pesanan',
                  text: `Halo Kak ${selectedFollowUpCust.name}, salam dari ${storeBrandName || reseller?.storeName || 'Vendor Apparel'}. Bagaimana kabar dan pesanan pakaian custom kemarin kak? Semoga nyaman digunakan dan memuaskan. Kalau ada agenda seragam atau merchandise baru, kami siap bantu lagi dengan promo khusus.`
                },
                {
                  id: 'repeat_order',
                  label: 'Penawaran Repeat Order / Diskon',
                  text: `Halo Kak ${selectedFollowUpCust.name}! Kami dari ${storeBrandName || reseller?.storeName || 'Vendor Apparel'} sedang ada promo potongan harga khusus untuk pelanggan setia kami. Rencana ada kebutuhan kaos, polo shirt, jersey, kemeja PDH, atau jaket untuk instansi/komunitas kakak dalam waktu dekat? Siap kami buatkan mockup gratis.`
                },
                {
                  id: 'reminder_tagihan',
                  label: 'Pengingat Pembayaran / Invoice',
                  text: `Halo Kak ${selectedFollowUpCust.name}, kami menginfokan dari ${storeBrandName || reseller?.storeName || 'Vendor Apparel'}. Terkait pesanan pakaian kemarin, berikut kami konfirmasi status tagihannya ya kak. Mohon dicek kembali, dan apabila ada yang perlu disesuaikan segera kabari kami. Terima kasih banyak atas kerjasamanya.`
                }
              ].map((tmpl) => (
                <div key={tmpl.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{tmpl.label}</span>
                    <a
                      href={`https://wa.me/${selectedFollowUpCust.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(tmpl.text)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                    >
                      <MessageSquare className="h-3 w-3" />
                      <span>Kirim ke WA</span>
                    </a>
                  </div>
                  <p className="text-[11px] text-slate-600 italic bg-white p-2.5 rounded-xl border border-slate-200/60 leading-relaxed">
                    &ldquo;{tmpl.text}&rdquo;
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedFollowUpCust(null)}
                className="px-5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer transition-all"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CATAT BEBAN PENGELUARAN KAS OPERASIONAL */}
      {/* ========================================================================= */}
      {isAddExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 relative">
            <button
              type="button"
              onClick={() => setIsAddExpenseModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Catat Beban Operasional Toko
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Catat biaya tambahan di luar HPP pabrik untuk akurasi laporan laba bersih.
                </p>
              </div>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Keperluan / Pengeluaran <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newExpTitle}
                  onChange={(e) => setNewExpTitle(e.target.value)}
                  placeholder="Contoh: Subsidi Ongkir Klien J&T Express"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Beban
                  </label>
                  <select
                    value={newExpCategory}
                    onChange={(e) => setNewExpCategory(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500 font-medium"
                  >
                    <option value="ONGKIR">Ongkos Kirim</option>
                    <option value="PACKAGING">Packaging / Stiker</option>
                    <option value="MARKETING">Iklan / Marketing</option>
                    <option value="OPERASIONAL">Operasional Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nominal (Rp) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={1000}
                    value={newExpAmount || ''}
                    onChange={(e) => setNewExpAmount(Math.max(0, parseInt(e.target.value) || 0))}
                    placeholder="35000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={newExpNotes}
                  onChange={(e) => setNewExpNotes(e.target.value)}
                  placeholder="Terkait SPK-202610-001"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-500 hover:text-slate-800 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={newExpAmount <= 0}
                  className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-xs transition-all disabled:opacity-50"
                >
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: WORKSHOP PHOTO VIEWER (LIGHTBOX) */}
      {/* ========================================================================= */}
      {viewingPhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full p-4 shadow-2xl space-y-3 relative text-white">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold text-white">Bukti Visual Produksi & Mockup Workshop AL HIJAZ</span>
              </div>
              <button
                type="button"
                onClick={() => setViewingPhotoUrl(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black/50 flex items-center justify-center max-h-[70vh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewingPhotoUrl}
                alt="Bukti Foto Workshop"
                className="max-h-[68vh] w-auto object-contain rounded-xl"
              />
            </div>

            <div className="pt-1 flex items-center justify-between text-xs text-slate-400">
              <span>Foto diambil langsung dari tahapan produksi atelier workshop AL HIJAZ.</span>
              <a
                href={viewingPhotoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-400 hover:text-amber-300 font-bold inline-flex items-center gap-1"
              >
                <span>Buka Ukuran Penuh</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: KLAIM BONUS KOMISI & CASHBACK BULANAN */}
      {/* ========================================================================= */}
      {isClaimBonusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsClaimBonusModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md shadow-amber-400/20 font-black">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Pengajuan Klaim Bonus Komisi & Cashback Tunai
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reward prestasi kemitraan bulan ini untuk toko <b>{storeBrandName || reseller?.storeName || reseller?.fullName}</b>
                </p>
              </div>
            </div>

            {/* Rincian Reward */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Level Kemitraan:</span>
                <span className="font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-600" />
                  <span>{currentTier.label}</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Akumulasi Penjualan:</span>
                <span className="font-mono font-bold text-slate-900">{totalVolumePcs} Pcs</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Hemat Diskon Modal:</span>
                <span className="font-mono font-bold text-slate-900">{formatRupiah(monthlyCommissionSummary.discountSaved)}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Bonus Komisi Tunai Tier:</span>
                <span className="font-mono font-bold text-emerald-700">+{formatRupiah(monthlyCommissionSummary.cashBonusEarned)}</span>
              </div>
              <div className="pt-2 border-t border-amber-200 flex items-center justify-between text-xs">
                <span className="font-black text-amber-950">Total Cuan Tambahan:</span>
                <span className="font-mono font-black text-base text-amber-950">
                  {formatRupiah(monthlyCommissionSummary.totalExtraEarnings)}
                </span>
              </div>
            </div>

            {/* Syarat & Ketentuan Singkat */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Pencairan Cepat via Transfer Bank:</span>
              </div>
              <p>
                Klaim bonus komisi ditransfer langsung ke rekening Anda setiap akhir bulan atau dapat dipotongkan ke saldo pembayaran DP SPK berikutnya.
              </p>
            </div>

            {/* WhatsApp Claim Button */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsClaimBonusModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-slate-500 hover:text-slate-800 text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>

              <a
                href={`https://wa.me/6282125633154?text=${encodeURIComponent(
                  `Halo Admin Keuangan AL HIJAZ GARMENT, saya mitra reseller ${storeBrandName || reseller?.storeName || reseller?.fullName} (No. WA: ${reseller?.phone}) ingin mengajukan klaim bonus komisi bulanan:\n\n• Level Tier: ${currentTier.label}\n• Total Akumulasi: ${totalVolumePcs} Pcs\n• Nilai Bonus Komisi: ${formatRupiah(monthlyCommissionSummary.cashBonusEarned)}\n• Total Ekstra Cuan: ${formatRupiah(monthlyCommissionSummary.totalExtraEarnings)}\n\nMohon diproses ke rekening bank terdaftar kami. Terima kasih banyak!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsClaimBonusModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/20 transition-all"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Ajukan Klaim via WhatsApp Keuangan</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: SIMULATOR TARGET & POTENSI CUAN KOMISI INTERAKTIF */}
      {/* ========================================================================= */}
      {isSimulasiKomisiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsSimulasiKomisiModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Simulator Cuan & Bonus Komisi Penjualan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Geser target quantity pesanan pakaian untuk melihat estimasi margin laba bersih + bonus cash komisi Anda.
                </p>
              </div>
            </div>

            {/* Slider Pcs */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Simulasi Target Bulanan:</span>
                <span className="text-lg font-black font-mono text-indigo-700 bg-white px-3 py-1 rounded-xl border border-indigo-200 shadow-2xs">
                  {simulatedPcs} Pcs
                </span>
              </div>

              <input
                type="range"
                min={12}
                max={600}
                step={6}
                value={simulatedPcs}
                onChange={(e) => setSimulatedPcs(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />

              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>Min: 12 Pcs</span>
                <span>50 Pcs (Silver)</span>
                <span>120 Pcs (Gold)</span>
                <span>250 Pcs (Platinum)</span>
                <span>500+ Pcs (Diamond)</span>
              </div>
            </div>

            {/* Dynamic Calculated Breakdown */}
            {(() => {
              const simTierKey = simulatedPcs >= 500 ? 'DIAMOND' : simulatedPcs >= 250 ? 'PLATINUM' : simulatedPcs >= 120 ? 'GOLD' : simulatedPcs >= 50 ? 'SILVER' : 'BRONZE';
              const simTier = TIER_DISCOUNTS[simTierKey];
              const avgRetailPerPcs = 115000;
              const avgHppPerPcs = 75000;
              const projectedRevenue = simulatedPcs * avgRetailPerPcs;
              const projectedHpp = simulatedPcs * (avgHppPerPcs - simTier.discountPerPcs);
              const grossProfit = projectedRevenue - projectedHpp;
              const cashBonus = simTier.cashBonus;
              const totalNetTakeHome = grossProfit + cashBonus;

              return (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="text-slate-500">Tier yang Dicapai:</span>
                      <span className="font-black text-slate-900 flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-amber-600" />
                        <span>{simTier.label}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block">Estimasi Omset Jual:</span>
                        <strong className="font-mono text-slate-800">{formatRupiah(projectedRevenue)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Total Modal HPP Pabrik:</span>
                        <strong className="font-mono text-slate-800">{formatRupiah(projectedHpp)}</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div>
                        <span className="text-slate-400 block">Keuntungan Margin Jual:</span>
                        <strong className="font-mono text-emerald-700">{formatRupiah(grossProfit)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Bonus Komisi Cash Tier:</span>
                        <strong className="font-mono text-amber-600">+{formatRupiah(cashBonus)}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Big Total Box */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-between shadow-md">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-100 block">
                        Estimasi Total Cuan Bersih Anda:
                      </span>
                      <span className="text-2xl font-black font-mono">
                        {formatRupiah(totalNetTakeHome)}
                      </span>
                    </div>
                    <span className="text-xs bg-white/20 text-white font-bold px-3 py-1 rounded-full">
                      ~{Math.round((totalNetTakeHome / projectedRevenue) * 100)}% Margin
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsSimulasiKomisiModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-slate-500 hover:text-slate-800 text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>

              <button
                type="button"
                onClick={() => {
                  setMonthlyTarget(simulatedPcs);
                  if (reseller) {
                    try {
                      localStorage.setItem(`armey_reseller_target_${reseller.id}`, simulatedPcs.toString());
                    } catch (e) {}
                  }
                  setIsSimulasiKomisiModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-purple-600/20 transition-all"
              >
                Terapkan Sebagai Target Saya
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 8: TIKET SPK & PENERBITAN INVOICE RESMI (WHITE-LABEL TOKO RESELLER)  */}
      {/* ========================================================================= */}
      {justSubmittedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setJustSubmittedOrder(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  <span>Tiket Pabrik Terdaftar</span>
                </div>
                <h3 className="text-base font-black text-slate-900">
                  SPK Resmi Berhasil Masuk Antrean Pabrik!
                </h3>
                <p className="text-xs text-slate-500">
                  Pesanan telah tersinkron di antrean workshop ERP. Invoice resmi siap Anda bagikan ke konsumen.
                </p>
              </div>
            </div>

            {/* Rincian SPK */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500">Nomor Registrasi SPK:</span>
                <span className="font-mono font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  {justSubmittedOrder.spkNumber}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Pemesan (Konsumen):</span>
                <span className="font-bold text-slate-900">{justSubmittedOrder.customerName} ({justSubmittedOrder.customerPhone})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Spesifikasi Item:</span>
                <span className="font-semibold text-slate-800 truncate max-w-[220px]">{justSubmittedOrder.productType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Total Volume:</span>
                <span className="font-mono font-black text-slate-900">{justSubmittedOrder.totalQty || justSubmittedOrder.quantity} Pcs</span>
              </div>
            </div>

            {/* Siklus 7 Hari DP Notice */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <Clock className="h-4 w-4 text-amber-600 animate-spin" />
                <span>Masa Berlaku Invoice: 7 Hari Kalender</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Antrean potong kain & alokasi bahan di workshop AL HIJAZ diamankan selama 7 hari. Segera bagikan invoice resmi ini ke konsumen Anda untuk konfirmasi DP 50%.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedInvoiceOrder(justSubmittedOrder);
                  setInvoiceType('CLIENT');
                  const totalQty = justSubmittedOrder.totalQty || justSubmittedOrder.quantity || 12;
                  setInvoiceClientCustomPrice(justSubmittedOrder.basePricePerPcs || Math.round((Number(justSubmittedOrder.totalPrice || 0) / totalQty) * 1.3));
                  setJustSubmittedOrder(null);
                }}
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md"
              >
                <Receipt className="h-4 w-4 text-amber-400" />
                <span>Buka & Cetak Invoice Resmi Konsumen (Atur Harga Jual)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSendWhatsAppInvoice(justSubmittedOrder);
                }}
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md shadow-emerald-500/20"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Kirim Rincian Tagihan & Rekening via WhatsApp Konsumen</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setJustSubmittedOrder(null);
                  setActiveTab('monitoring');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Layers className="h-4 w-4 text-slate-500" />
                <span>Masuk ke Lantai Produksi (Monitoring Pabrik)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 9: AUTO-BRANDED E-KATALOG GENERATOR (WHITE-LABEL MARKETING KIT)     */}
      {/* ========================================================================= */}
      {isCatalogGeneratorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full my-auto shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
            {/* Header Control Modal (No-Print) */}
            <div className="bg-slate-900 text-white p-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center font-black">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black">Auto-Branded E-Katalog Generator</h3>
                  <p className="text-[10px] text-slate-400">100% White-Label &bull; Brand: {storeBrandName || reseller?.storeName || 'Toko Anda'}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-purple-600/20"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / PDF (Ctrl+P)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const storeName = storeBrandName || reseller?.storeName || 'Atelier Store';
                    const phone = storePhone || reseller?.phone || '';
                    const listText = RESELLER_PRODUCT_PRESETS
                      .filter(p => catalogSelectedCategory === 'ALL' || p.category === catalogSelectedCategory)
                      .map((p, idx) => {
                        const price = Math.round((p.baseRetailPrice * (1 + catalogMarkupPercent / 100)) / 1000) * 1000;
                        return `${idx + 1}. *${p.name}*\n   • Mulai Rp ${price.toLocaleString('id-ID')}/pcs (Min. 12 pcs)\n   • Bahan: ${p.fabrics[0]}\n   • Aplikasi: ${p.applications[0]}`;
                      })
                      .join('\n\n');

                    const text = `Halo! Kami dari *${storeName}*.\n\nBerikut Katalog Resmi Pemesanan Custom Apparel & Konveksi (Koleksi 2026):\n\n${listText}\n\n• Bebas custom desain, warna kain, dan ukuran (S-5XL).\n• Konsultasi & Order WA: https://wa.me/${phone.replace(/\D/g, '')}\n\nTerima kasih.`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Share WA Klien</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCatalogGeneratorModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Config Toolbar Bar (No-Print) */}
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              {/* Category Selector */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-600">Kategori:</span>
                {['ALL', 'Kaos', 'Polo', 'Jersey', 'Kemeja', 'Jaket'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatalogSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      catalogSelectedCategory === cat
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {cat === 'ALL' ? 'Semua Produk' : cat}
                  </button>
                ))}
              </div>

              {/* Markup Margin Control */}
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="font-bold text-slate-700 text-[11px]">Markup Margin Jual:</span>
                {[15, 20, 25, 35].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setCatalogMarkupPercent(pct)}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all cursor-pointer ${
                      catalogMarkupPercent === pct
                        ? 'bg-amber-400 text-slate-950 font-black'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    +{pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Printable Catalog Canvas Area */}
            <div id="catalog-printable-area" className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 font-sans text-slate-900 bg-white">
              {/* Header White-Label Reseller Brand */}
              <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {storeLogoUrl ? (
                    <img src={storeLogoUrl} alt="Logo Brand" className="h-14 w-14 object-contain rounded-xl border border-slate-200 p-1" />
                  ) : (
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white flex items-center justify-center font-black text-lg shadow-md">
                      {(storeBrandName || reseller?.storeName || 'A').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {storeBrandName || reseller?.storeName || reseller?.fullName || 'TOKO RESELLER APPAREL'}
                    </h1>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {storeTagline || 'Spesialis Konveksi Custom Seragam, Kaos, Polo & Merchandise'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {storeCity || storeAddress || 'Bandung'} &bull; WhatsApp Order: <strong>{storePhone || reseller?.phone || '-'}</strong>
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    EDISI KOLEKSI 2026
                  </span>
                  <span className="font-black text-sm text-slate-900 block mt-0.5">
                    KATALOG RESMI
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200 inline-block mt-1">
                    Bebas Custom Logo & Desain
                  </span>
                </div>
              </div>

              {/* Grid Product Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {RESELLER_PRODUCT_PRESETS
                  .filter(p => catalogSelectedCategory === 'ALL' || p.category === catalogSelectedCategory)
                  .map((product) => {
                    const clientPrice = Math.round((product.baseRetailPrice * (1 + catalogMarkupPercent / 100)) / 1000) * 1000;
                    const marginPerPcs = clientPrice - product.baseRetailPrice;

                    return (
                      <div key={product.id} className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-white shadow-2xs flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              {product.category}
                            </span>
                            {product.badge && (
                              <span className="text-[9px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                                {product.badge}
                              </span>
                            )}
                          </div>

                          <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
                            {product.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                            {product.desc}
                          </p>

                          {/* Pilihan Bahan & Sablon */}
                          <div className="p-2.5 rounded-xl bg-slate-50 space-y-1 text-[10px]">
                            <div className="text-slate-700 font-semibold">
                              &bull; <strong>Pilihan Bahan:</strong> {product.fabrics[0]}
                            </div>
                            <div className="text-slate-700 font-semibold">
                              &bull; <strong>Aplikasi:</strong> {product.applications[0]}
                            </div>
                          </div>
                        </div>

                        {/* Price Tag */}
                        <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Harga Penawaran:</span>
                            <span className="font-mono font-black text-base text-slate-950">
                              {formatRupiah(clientPrice)}
                            </span>
                            <span className="text-[9px] text-slate-400 block">/ pcs (Min. 12 pcs)</span>
                          </div>

                          <div className="text-right">
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 block">
                              Profit: +{formatRupiah(marginPerPcs)}/pcs
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Footer Terms & Order Steps */}
              <div className="border-t-2 border-slate-900 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
                <div className="space-y-1">
                  <h5 className="font-black text-slate-900">Alur Pemesanan Mudah:</h5>
                  <p className="text-[11px] leading-relaxed">
                    1. Konsultasi Desain & Bahan &bull; 2. ACC Mockup Visual 3D &bull; 3. Produksi Workshop Standar Garmen &bull; 4. QC Ketat & Pengiriman Cepat.
                  </p>
                </div>
                <div className="space-y-1 text-left sm:text-right">
                  <h5 className="font-black text-slate-900">Garansi & Layanan:</h5>
                  <p className="text-[11px] leading-relaxed">
                    Setiap pengerjaan melalui uji mutu Quality Control 4-Titik. Melayani pengiriman ke seluruh kota di Indonesia.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 10: AKTIVASI SALDO DEPOSIT KOMITMEN (ANTI-FREELOADER FILTER)        */}
      {/* ========================================================================= */}
      {isDepositModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsDepositModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-black shadow-md shadow-amber-400/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
                  <span>Komitmen Kemitraan</span>
                </div>
                <h3 className="text-base font-black text-slate-900">
                  Aktivasi Saldo Deposit Reseller VIP
                </h3>
                <p className="text-xs text-slate-500">
                  100% Saldo Deposit yang otomatis memotong tagihan SPK pesanan pertama Anda!
                </p>
              </div>
            </div>

            {/* Penjelasan Transparan */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-300 text-xs text-amber-950 space-y-2">
              <div className="font-bold flex items-center gap-1.5 text-amber-900 text-sm">
                <span>Nominal Deposit: Rp 250.000</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                <strong>Catatan Penting:</strong> Ini <u>BUKAN</u> biaya pendaftaran atau uang hangus. Saldo Rp 250.000 ini akan langsung menjadi pengurang (diskon potongan) saat Anda menerbitkan pesanan SPK pertama Anda di pabrik AL HIJAZ.
              </p>
            </div>

            {/* Keuntungan VIP Yang Terbuka */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-900 block">Fasilitas Eksklusif yang Terbuka:</span>
              <div className="grid grid-cols-1 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-700"><strong>Download Foto HD Bebas Watermark:</strong> Unduh seluruh template mockup & aset promosi polos.</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-700"><strong>Auto-Branded Catalog Generator:</strong> Cetak brosur digital berlogo toko Anda sendiri & atur margin markup bebas.</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-700"><strong>Penerbitan Invoice Tanpa Batas:</strong> Terbitkan invoice resmi berlogo toko ke konsumen tanpa kuota.</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-700"><strong>Live Factory Floor Tracking:</strong> Akses tautan live monitoring pengerjaan pabrik white-label.</span>
                </div>
              </div>
            </div>

            {/* Rekening Tujuan Transfer Pabrik */}
            <div className="p-3.5 rounded-2xl bg-slate-900 text-white text-xs space-y-1.5">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">Rekening Resmi Pabrik AL HIJAZ GARMENT:</span>
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-amber-300 block text-sm">BCA: 0831-7310-3143</span>
                  <span className="text-[10px] text-slate-300 block">a.n AL HIJAZ GARMENT</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText('083173103143');
                    alert('Nomor rekening BCA berhasil disalin!');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold cursor-pointer"
                >
                  Salin Rekening
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <a
                href={`https://wa.me/6282125633154?text=${encodeURIComponent(
                  `Halo Admin AL HIJAZ GARMENT, saya mitra reseller ${storeBrandName || reseller?.storeName || reseller?.fullName} (No WA: ${reseller?.phone}) ingin konfirmasi setoran Saldo Deposit Komitmen Kemitraan sebesar Rp 250.000 ke rekening AL HIJAZ. Mohon verifikasi aktivasi akun VIP saya. Bukti transfer terlampir. Terima kasih!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleActivateDeposit}
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-500/20 transition-all"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Konfirmasi Transfer via WhatsApp Admin Pabrik</span>
              </a>

              <button
                type="button"
                onClick={handleActivateDeposit}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Verifikasi & Aktifkan Saldo Deposit Instan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DETAIL BAHAN KAIN RESELLER (SINKRON DENGAN KATALOG UTAMA)          */}
      {/* ========================================================================= */}
      {selectedFabricModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in select-none">
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedFabricModal(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Foto di Modal Detail Kain */}
            <div className="mb-4 rounded-2xl overflow-hidden">
              {customFabricImages[selectedFabricModal.id] ? (
                <div className="w-full h-44 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                  <img
                    src={customFabricImages[selectedFabricModal.id]}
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
            <p className="text-xs font-semibold text-emerald-400 mt-0.5">Pabrik / Asal: {selectedFabricModal.pabrik}</p>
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

            <div className="mt-6 flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedFabricModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Tutup
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const found = dynamicProductsList.find((p) => p.fabrics.includes(selectedFabricModal.name));
                    if (found) {
                      setCalcProduct(found);
                    }
                    setCalcFabric(selectedFabricModal.name);
                    setSelectedFabricModal(null);
                    setActiveTab('kalkulator');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Calculator className="h-3.5 w-3.5 text-slate-400" />
                  <span>Kalkulator</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSpkFabric(selectedFabricModal.name);
                    setSelectedFabricModal(null);
                    setActiveTab('spk_baru');
                  }}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg shadow-emerald-600/30 cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Pesan di SPK</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL SPK STANDAR ERP AL HIJAZ (FULL SYNC DENGAN WORKSHOP & HPP)           */}
      {/* ========================================================================= */}
      <OrderFormModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        onSaveOrder={async (newOrder) => {
          try {
            const result = await createNewOrder(newOrder);
            if (result.success && result.data) {
              setMyOrders((prev) => [result.data!, ...prev]);
              setJustSubmittedOrder(result.data!);
              // Auto-save to manualCustomers CRM if phone not yet exists
              if (newOrder.customerName && newOrder.customerPhone) {
                const cleanPh = newOrder.customerPhone.replace(/\D/g, '');
                setManualCustomers((prev) => {
                  if (prev.some((c) => c.phone.replace(/\D/g, '') === cleanPh)) return prev;
                  return [{
                    id: `cust-${Date.now()}`,
                    name: newOrder.customerName,
                    phone: newOrder.customerPhone,
                    address: newOrder.shippingAddress || newOrder.destinationAddress || '',
                    totalOrders: 1,
                    totalPcs: newOrder.totalQty || newOrder.quantity || 12,
                    totalSpend: Number(newOrder.totalPrice) || 0,
                    notes: 'Tersimpan otomatis dari SPK Baru'
                  }, ...prev];
                });
              }
            }
          } catch (err) {
            console.error('Gagal simpan order dari SPK form:', err);
          }
        }}
        existingOrderCount={myOrders.length}
        onDownloadInvoice={(ord) => {
          setSelectedInvoiceOrder(ord);
          setInvoiceType('CLIENT');
          const totalQty = ord.totalQty || ord.quantity || 12;
          setInvoiceClientCustomPrice(ord.basePricePerPcs || Math.round((Number(ord.totalPrice || 0) / totalQty) * 1.3));
        }}
        onDownloadSpk={(ord) => {
          setSelectedInvoiceOrder(ord);
          setInvoiceType('FACTORY');
        }}
        currentRole="marketing"
        resellerContext={{
          isResellerOrder: true,
          resellerId: reseller.id,
          resellerName: reseller.fullName,
          resellerPhone: reseller.phone,
          storeName: storeBrandName || reseller.storeName || reseller.fullName,
          resellerTier: currentTierKey,
          discountPerPcs: currentTier.discountPerPcs
        }}
      />

      {/* Modal Surat Penawaran Resmi (White-Label Quotation PDF) */}
      <ResellerQuotationModal
        isOpen={isQuotationModalOpen}
        onClose={() => setIsQuotationModalOpen(false)}
        quotationNumber={`QTO-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(myOrders.length + 1).padStart(3, '0')}`}
        reseller={{
          fullName: reseller.fullName,
          storeName: storeBrandName || reseller.storeName || reseller.fullName,
          phone: storePhone || reseller.phone,
          address: storeAddress || reseller.address || storeCity || 'Bandung, Jawa Barat',
          city: storeCity || reseller.cityName || 'Bandung',
          bankName: storeBankName || reseller.bankName || 'BCA',
          bankAccountNumber: storeBankAccount || reseller.bankAccountNumber || '8420-XXXX-XXXX',
          bankAccountHolder: storeBankHolder || reseller.bankAccountHolder || reseller.fullName,
          partnerCode: reseller.partnerCode,
          tier: currentTier.label
        }}
        item={{
          productName: calcProduct.name,
          fabricName: calcFabric,
          sleeveType: calcSleeve,
          applicationName: calcApplication,
          qty: calcQty,
          unitPrice: calcClientPrice || calcProduct.baseRetailPrice,
          subtotal: (calcClientPrice || calcProduct.baseRetailPrice) * calcQty
        }}
      />

      {/* Modal Pengajuan Nego Harga Khusus / Proyek ke Pabrik AL HIJAZ */}
      <ResellerNegotiationModal
        isOpen={isNegotiationModalOpen}
        onClose={() => setIsNegotiationModalOpen(false)}
        reseller={{
          id: reseller.id,
          fullName: reseller.fullName,
          storeName: storeBrandName || reseller.storeName || reseller.fullName,
          phone: storePhone || reseller.phone
        }}
        productName={calcProduct.name}
        fabricName={calcFabric}
        sleeveType={calcSleeve}
        applicationName={calcApplication}
        qty={calcQty}
        currentResellerCost={calcResults.resellerCostUnit}
        initialTargetBudget={calcClientPrice < calcResults.resellerCostUnit ? calcClientPrice : Math.round(calcResults.resellerCostUnit * 0.9)}
        onSuccess={(newProp) => {
          setResellerProposals((prev) => [newProp, ...prev]);
        }}
      />

      {/* Floating AI Assistant Launcher Button (MEY Animated 3D Avatar matching www.alhijaz-management-system.com) */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={() => setIsAiAssistantOpen(true)}
          className="group flex items-center gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-purple-800 via-indigo-700 to-purple-900 hover:from-purple-700 hover:to-indigo-600 text-white shadow-2xl shadow-purple-950/60 border-2 border-purple-400/60 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
          title="TANYA MEY - Asisten Owner 24 Jam AL HIJAZ"
        >
          {/* 3D Animated Cartoon Avatar with Blinking Eyes & Specular Sheen */}
          <MeyAnimatedAvatar
            size="md"
            isTalking={false}
            showOnlineBadge={true}
          />
          <div className="hidden sm:flex flex-col text-left leading-tight pr-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm font-black tracking-wide text-white">Asisten Owner</span>
              <span className="text-[9px] font-extrabold px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full">AI</span>
            </div>
            <span className="text-[10px] text-purple-200 font-medium">Asisten Pribadi 24 Jam AL HIJAZ</span>
          </div>
        </button>
      </div>

      {/* ASISTEN AI TOKO MITRA RESELLER (ERP SYNCHRONIZED) */}
      <ArmeyResellerAiAssistant
        isOpen={isAiAssistantOpen}
        onClose={() => setIsAiAssistantOpen(false)}
        orders={myOrders}
        reseller={reseller}
        currentTier={currentTier}
        resellerPeriodOmzet={resellerPeriodOmzet}
        resellerPeriodNetProfit={resellerPeriodNetProfit}
        resellerTotalPiutangAmount={resellerTotalPiutangAmount}
        manualCustomers={manualCustomers}
        manualExpenses={manualExpenses}
      />

      <Footer variant="dark" className="mt-10" />
    </div>
  );
};
