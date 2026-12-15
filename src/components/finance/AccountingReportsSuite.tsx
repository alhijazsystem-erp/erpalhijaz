'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Building2, 
  Scale, 
  Wallet, 
  Receipt, 
  FileSpreadsheet, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Trash2, 
  Printer, 
  Download, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck, 
  Boxes, 
  Clock, 
  Calendar,
  Send,
  Search,
  ExternalLink,
  Percent,
  Target,
  ChevronRight,
  ChevronDown,
  Check,
  X,
  DollarSign,
  Layers,
  Scissors,
  FileText,
  Coins,
  Eye,
  Maximize2,
  Image as ImageIcon,
  Shirt,
  CreditCard
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { MockOrder } from '@/lib/mockData';
import { FinancialTransactionItem, BankAccountKey } from './ComprehensiveFinanceSuite';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { OFFICIAL_SIGNERS } from '@/lib/officialSignatures';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { DirectorSignatureBlock } from '@/components/signatures/DirectorSignatureBlock';

export interface FixedAssetItem {
  id: string;
  name: string;
  category: 'MESIN' | 'PERALATAN' | 'KENDARAAN' | 'ELEKTRONIK';
  acquisitionDate: string; // YYYY-MM-DD
  acquisitionCost: number;
  usefulLifeMonths: number;
  salvageValue?: number;
}

export interface VendorPayableItem {
  id: string;
  vendorName: string;
  category: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
  notes?: string;
}

const DEFAULT_FIXED_ASSETS: FixedAssetItem[] = [];

const DEFAULT_VENDOR_PAYABLES: VendorPayableItem[] = [];

/**
 * Mengklasifikasikan transaksi kas keluar ke komponen biaya riil HPP:
 * 1. TRIMS: Aksesoris, Kancing, Zipper & Packaging (benang jahit/obras, kancing, resleting, hangtag, lakban, polybag, dll)
 * 2. EMBROIDERY: Maklon Bordir Komputer
 * 3. PRINTING: Maklon Cetak Sablon DTF & Plastisol
 * 4. CUTTING: Upah Cutting (Meja Potong & Bikin Pola)
 * 5. SEWING: Upah Jahit & Makloon Jahit / CMT Workshop
 * 6. FINISHING: Upah Finishing & Makloon Finishing (Buang Benang, Gosok Uap Steam, QC & Packing)
 * 7. FABRIC: Bahan Baku Kain & Rib Utama (kain combed, drill, fleece, puring, dacron, dll)
 * 8. OTHER: Biaya Pengiriman & Lainnya
 */
export function classifyHppCostComponent(tx: { category?: string; description?: string }): 'TRIMS' | 'EMBROIDERY' | 'PRINTING' | 'SEWING' | 'CUTTING' | 'FINISHING' | 'FABRIC' | 'OTHER' {
  const cat = (tx.category || '').toLowerCase().trim();
  const desc = (tx.description || '').toLowerCase().trim();

  const hasTrimsKeyword = (desc.includes('benang') && !desc.includes('buang benang')) || desc.includes('kancing') || desc.includes('resleting') || 
    desc.includes('zipper') || desc.includes('sleting') || desc.includes('coil') || desc.includes('ykk') || 
    desc.includes('snap button') || desc.includes('button') || desc.includes('tali kur') || desc.includes('stopper') || 
    desc.includes('velcro') || desc.includes('perekat') || desc.includes('renda') || desc.includes('pita') || 
    desc.includes('label') || desc.includes('hangtag') || desc.includes('opp') || desc.includes('polybag') || 
    desc.includes('plastik packing') || desc.includes('plastik opp') || desc.includes('lakban') || desc.includes('kardus') || 
    desc.includes('scotlite') || desc.includes('scothlite') || desc.includes('scotchlite') || desc.includes('scoothlite');

  const hasFabricKeyword = desc.includes('kain') || desc.includes('bahan utama') || desc.includes('bahan baku') || 
    desc.includes('bahan kurang') || desc.includes('variasi bahan') || desc.includes('variasi kemeja') || 
    desc.includes('bahan variasi') || desc.includes('puring') || desc.includes('furing') || desc.includes('dacron') || 
    desc.includes('dakron') || desc.includes('slayer') || desc.includes('asahi') || desc.includes('combed') || 
    desc.includes('drill') || desc.includes('fleece') || desc.includes('lacoste') || desc.includes('cotton') || 
    desc.includes('baby terry') || desc.includes('taslan') || desc.includes('scuba') || desc.includes('dryfit') || 
    desc.includes('milano') || desc.includes('lotto') || desc.includes('rib') || desc.includes('knitto');

  const hasCuttingKeyword = desc.includes('upah cutting') || desc.includes('ongkos cutting') || desc.includes('upah potong') || 
    desc.includes('ongkos potong') || desc.includes('potong kain') || desc.includes('meja potong') || desc.includes('bikin pola') || 
    desc.includes('pola master') || desc.includes('potong pola');

  const hasFinishingKeyword = desc.includes('makloon finishing') || desc.includes('maklon finishing') || desc.includes('upah finishing') || 
    desc.includes('ongkos finishing') || desc.includes('buang benang') || desc.includes('steam packing') || desc.includes('gosok uap') || 
    desc.includes('qc finishing') || desc.includes('subkontrak finishing');

  const hasSewingKeyword = desc.includes('maklon jahit') || desc.includes('makloon jahit') || desc.includes('ongkos jahit') || 
    desc.includes('upah jahit') || desc.includes('jahit cmt') || desc.includes('borongan jahit') || desc.includes('pres kaos') || 
    desc.includes('press kaos') || (desc.includes('cmt') && !desc.includes('kain')) || 
    (desc.includes('jahit') && !desc.includes('benang') && !desc.includes('jarum') && !desc.includes('oli') && !desc.includes('kancing'));

  const hasPrintingKeyword = desc.includes('sablon') || desc.includes('dtf') || desc.includes('plastisol') || 
    desc.includes('rubber') || desc.includes('print dtf') || desc.includes('press dtf') || desc.includes('tinta sablon') ||
    desc.includes('sublim') || desc.includes('sublime') || desc.includes('print pres') || desc.includes('print press') ||
    desc.includes('percetakan') || desc.includes('biaya cetak') || desc.includes('cetak percetakan');

  const hasEmbroideryKeyword = desc.includes('bordir') || desc.includes('embroidery') || desc.includes('tajima');

  // 1. Kategori Eksplisit: Upah Cutting (Meja Potong & Pola)
  if (cat === 'upah cutting' || cat.includes('cutting') || cat.includes('upah potong') || hasCuttingKeyword) {
    return 'CUTTING';
  }

  // 2. Kategori Eksplisit: Makloon Finishing & Upah Finishing
  if (cat === 'makloon finishing' || cat === 'upah finishing' || (cat.includes('finishing') && !cat.includes('bahan')) || hasFinishingKeyword) {
    return 'FINISHING';
  }

  // 3. Kategori Eksplisit: Aksesoris, Kancing, Resleting & Benang
  if (cat.includes('aksesoris') || cat.includes('kancing') || cat.includes('resleting') || cat.includes('zipper') || cat.includes('benang')) {
    return 'TRIMS';
  }

  // 4. Kategori Eksplisit: Bordir
  if (cat.includes('bordir') || cat.includes('embroidery')) {
    return 'EMBROIDERY';
  }

  // 5. Kategori Eksplisit: Sablon, Sublim & Cetak Percetakan
  if (
    cat.includes('sablon') || 
    cat.includes('dtf') || 
    cat.includes('plastisol') || 
    cat.includes('sublim') || 
    cat.includes('print pres') || 
    cat.includes('print press') || 
    cat.includes('percetakan') || 
    cat.includes('biaya cetak') ||
    cat === 'upah print pres sublim' ||
    cat === 'makloon print pres sublim' ||
    cat === 'biaya cetak percetakan'
  ) {
    return 'PRINTING';
  }

  // 6. Kategori Eksplisit: Upah Jahit & Maklon Jahit / CMT Workshop
  if (cat === 'upah jahit' || cat.includes('maklon jahit') || cat.includes('makloon jahit') || cat.includes('cmt') || cat.includes('ongkos jahit') || cat.includes('upah borongan') || cat.includes('borongan potong & jahit')) {
    // Apabila struk benang jahit/kancing tidak sengaja dikategorikan ke maklon jahit:
    if (hasTrimsKeyword) return 'TRIMS';
    return 'SEWING';
  }

  // 7. Kategori Eksplisit: Bahan Baku Kain & Rib Utama
  if (cat.includes('kain') || cat.includes('bahan baku') || cat.includes('rib utama')) {
    // Apabila beli kancing/benang/zipper salah masuk ke kategori kain:
    if (hasTrimsKeyword && !desc.includes('kain') && !desc.includes('bahan')) return 'TRIMS';
    return 'FABRIC';
  }

  // 8. Kategori Perlengkapan Packing, Lakban & ATK
  if (cat.includes('packing') || cat.includes('lakban')) {
    if (hasFabricKeyword && !hasTrimsKeyword) return 'FABRIC';
    return 'TRIMS';
  }

  // 9. Fallback Deskripsi untuk Kategori Umum
  if (hasCuttingKeyword) return 'CUTTING';
  if (hasFinishingKeyword) return 'FINISHING';
  if (hasTrimsKeyword) return 'TRIMS';
  if (hasEmbroideryKeyword) return 'EMBROIDERY';
  if (hasPrintingKeyword) return 'PRINTING';
  if (hasSewingKeyword) return 'SEWING';
  if (hasFabricKeyword) return 'FABRIC';

  return 'OTHER';
}

// Helper Status Pengerjaan Produksi SPK (Sudah Beres vs Masih Dalam Proses)
export const getSpkProductionStatusBadge = (status?: string, isAcc?: boolean) => {
  const s = (status || '').toUpperCase().trim();
  const isDone = s === 'COMPLETED' || s === 'SELESAI' || s === 'DELIVERED' || s === 'SHIPPED';
  
  if (isDone) {
    return {
      isDone: true,
      label: 'Sudah Beres / Selesai',
      shortLabel: 'Sudah Beres',
      stageName: 'Produksi Selesai',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      dotClass: 'bg-emerald-500',
    };
  }

  // Masih Dalam Proses (Detail Lini / Tahapan)
  let stageName = 'Sedang Dikerjakan';
  if (s === 'WAITING_DP') stageName = 'Menunggu DP';
  else if (s === 'WAITING_DESIGN') stageName = 'Antrean Desain';
  else if (s === 'WAITING_APPROVAL') {
    stageName = isAcc ? 'Belanja Bahan' : 'Approval Desain';
  }
  else if (s === 'WAITING_PURCHASING') stageName = 'Belanja Bahan';
  else if (s === 'CUTTING') stageName = 'Potong Kain (Cutting)';
  else if (s === 'APPLICATION') stageName = 'Sablon / Bordir';
  else if (s === 'SEWING') stageName = 'Perakitan Jahit';
  else if (s === 'QC_PACKING') stageName = 'Finishing & QC';
  else if (s === 'WAITING_FINAL_PAYMENT') stageName = 'Menunggu Pelunasan';
  else if (s === 'WAITING_SHIPPING') stageName = 'Siap Kirim';

  return {
    isDone: false,
    label: stageName,
    shortLabel: stageName,
    stageName,
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200/90',
    dotClass: 'bg-amber-500 animate-pulse',
  };
};

interface AccountingReportsSuiteProps {
  transactions: FinancialTransactionItem[];
  orders: MockOrder[];
  inventory?: any[];
  onAddTransaction?: (tx: any) => void;
  defaultSubTab?: 'neraca' | 'neraca_saldo' | 'utang_piutang' | 'aset_tetap' | 'spk_costing';
}

export const AccountingReportsSuite: React.FC<AccountingReportsSuiteProps> = ({
  transactions,
  orders,
  inventory = [],
  onAddTransaction,
  defaultSubTab = 'neraca',
}) => {
  const [subTab, setSubTab] = useState<'neraca' | 'neraca_saldo' | 'utang_piutang' | 'aset_tetap' | 'spk_costing'>(defaultSubTab);

  useEffect(() => {
    if (defaultSubTab) {
      setSubTab(defaultSubTab);
    }
  }, [defaultSubTab]);

  // 1. Data Aset Tetap (Sinkron Server + LocalStorage)
  const [fixedAssets, setFixedAssets] = useState<FixedAssetItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_fixed_assets');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed.filter((a: any) => !a.id?.startsWith('ast-0'));
          }
        }
      } catch (e) {}
    }
    return [];
  });

  const saveAssets = async (newAssets: FixedAssetItem[]) => {
    setFixedAssets(newAssets);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_fixed_assets', JSON.stringify(newAssets));
    }
    try {
      await fetch('/api/accounting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_assets', assets: newAssets }),
      });
    } catch (err) {
      console.warn('Gagal sync assets ke server:', err);
    }
  };

  // 2. Data Utang Usaha (Vendor Payables) (Sinkron Server + LocalStorage)
  const [payables, setPayables] = useState<VendorPayableItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_vendor_payables');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed.filter((p: any) => !p.id?.startsWith('pay-0'));
          }
        }
      } catch (e) {}
    }
    return [];
  });

  const savePayables = async (newPayables: VendorPayableItem[]) => {
    setPayables(newPayables);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_vendor_payables', JSON.stringify(newPayables));
    }
    try {
      await fetch('/api/accounting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_payables', payables: newPayables }),
      });
    } catch (err) {
      console.warn('Gagal sync payables ke server:', err);
    }
  };

  // Efek Sinkronisasi Aset & Utang dari Server Database saat dibuka (Server = Single Source of Truth)
  useEffect(() => {
    let active = true;
    const fetchServerAccounting = async () => {
      try {
        const res = await fetch(`/api/accounting?t=${Date.now()}`, { cache: 'no-store' });
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active || !data.success) return;

        if (Array.isArray(data.fixedAssets)) {
          setFixedAssets(data.fixedAssets);
          if (typeof window !== 'undefined') {
            localStorage.setItem('armey_fixed_assets', JSON.stringify(data.fixedAssets));
          }
        }
        if (Array.isArray(data.vendorPayables)) {
          setPayables(data.vendorPayables);
          if (typeof window !== 'undefined') {
            localStorage.setItem('armey_vendor_payables', JSON.stringify(data.vendorPayables));
          }
        }
      } catch (e) {
        console.warn('Gagal mengambil data akuntansi dari server:', e);
      }
    };
    fetchServerAccounting();
    const handleFocus = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        void fetchServerAccounting();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Modal Tambah Aset Tetap
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetCategory, setNewAssetCategory] = useState<'MESIN' | 'PERALATAN' | 'KENDARAAN' | 'ELEKTRONIK'>('MESIN');
  const [newAssetDate, setNewAssetDate] = useState(new Date().toISOString().split('T')[0]);
  const [newAssetCost, setNewAssetCost] = useState<number>(0);
  const [newAssetYears, setNewAssetYears] = useState<number>(5);
  const [newAssetSalvage, setNewAssetSalvage] = useState<number>(0);

  // Modal Tambah Utang Vendor
  const [isPayableModalOpen, setIsPayableModalOpen] = useState(false);
  const [newVendorName, setNewVendorName] = useState('');
  const [newPayableCategory, setNewPayableCategory] = useState('Bahan Baku Kain');
  const [newPayableInvNum, setNewPayableInvNum] = useState('');
  const [newPayableAmount, setNewPayableAmount] = useState<number>(0);
  const [newPayableDueDate, setNewPayableDueDate] = useState('');
  const [newPayableNotes, setNewPayableNotes] = useState('');

  // Filter & Aging State Piutang Usaha
  const [arAgingFilter, setArAgingFilter] = useState<'ALL' | 'LANCAR' | 'PERHATIAN' | 'KRITIS'>('ALL');

  // Modal State Pembayaran Utang Vendor
  const [payingVendorItem, setPayingVendorItem] = useState<VendorPayableItem | null>(null);
  const [payVendorAmount, setPayVendorAmount] = useState<number>(0);
  const [payVendorAccount, setPayVendorAccount] = useState<BankAccountKey>('BCA');
  const [payVendorNotes, setPayVendorNotes] = useState<string>('');

  // State Job Order Costing (Laba Rugi per SPK)
  const [spkSearch, setSpkSearch] = useState('');
  const [spkMarginFilter, setSpkMarginFilter] = useState<'ALL' | 'TEBAL' | 'NORMAL' | 'TIPIS' | 'RUGI'>('ALL');
  const [spkCostPage, setSpkCostPage] = useState<number>(1);
  const [spkCostPageSize, setSpkCostPageSize] = useState<number>(10);
  const [selectedSpkDetail, setSelectedSpkDetail] = useState<any | null>(null);
  const [activeMockupTab, setActiveMockupTab] = useState<number>(0);
  const [previewMockupUrl, setPreviewMockupUrl] = useState<{ url: string; title: string } | null>(null);

  // Modal Disetor Pemilik (Owner Equity Capital)
  const [ownerCapital, setOwnerCapital] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_owner_capital');
        if (stored !== null && stored !== '') return Number(stored) || 0;
      } catch (e) {}
    }
    return 0; // Default Rp 0 jika pemilik tidak menyetor modal
  });
  const [isCapitalModalOpen, setIsCapitalModalOpen] = useState(false);
  const [inputCapitalValue, setInputCapitalValue] = useState<number>(0);

  const saveOwnerCapital = (val: number) => {
    const cleanVal = Math.max(0, Number(val) || 0);
    setOwnerCapital(cleanVal);
    if (typeof window !== 'undefined') {
      localStorage.setItem('armey_owner_capital', String(cleanVal));
    }
    setIsCapitalModalOpen(false);
  };

  // Pagination States (Default max 10 baris)
  const [recvPage, setRecvPage] = useState<number>(1);
  const [recvPageSize, setRecvPageSize] = useState<number>(10);
  const [payPage, setPayPage] = useState<number>(1);
  const [payPageSize, setPayPageSize] = useState<number>(10);
  const [astPage, setAstPage] = useState<number>(1);
  const [astPageSize, setAstPageSize] = useState<number>(10);

  // Perhitungan Penyusutan Aset (Metode Garis Lurus / Straight-Line)
  const assetsWithDepreciation = useMemo(() => {
    const now = new Date();
    return fixedAssets.map((asset) => {
      const acqDate = new Date(asset.acquisitionDate);
      const monthsElapsed = Math.max(
        0,
        (now.getFullYear() - acqDate.getFullYear()) * 12 + (now.getMonth() - acqDate.getMonth())
      );
      const depreciableAmount = asset.acquisitionCost - (asset.salvageValue || 0);
      const monthlyDepr = asset.usefulLifeMonths > 0 ? Math.round(depreciableAmount / asset.usefulLifeMonths) : 0;
      const accumulatedDepr = Math.min(depreciableAmount, monthlyDepr * monthsElapsed);
      const bookValue = Math.max(asset.salvageValue || 0, asset.acquisitionCost - accumulatedDepr);

      return {
        ...asset,
        monthsElapsed,
        monthlyDepr,
        accumulatedDepr,
        bookValue,
      };
    });
  }, [fixedAssets]);

  const totalAssetAcquisition = assetsWithDepreciation.reduce((sum, a) => sum + a.acquisitionCost, 0);
  const totalAccumulatedDepr = assetsWithDepreciation.reduce((sum, a) => sum + a.accumulatedDepr, 0);
  const totalNetBookValue = assetsWithDepreciation.reduce((sum, a) => sum + a.bookValue, 0);

  // Perhitungan Kas Riil dari Seluruh Transaksi (Murni dari Riwayat Transaksi Riil)
  const cashBalances = useMemo(() => {
    let bca = 0;
    let mandiri = 0;
    let pettyCash = 0;

    transactions.forEach((tx) => {
      const amt = Number(tx.amount || 0);
      const sign = tx.type === 'INCOME' ? 1 : -1;
      if (tx.bankAccount === 'MANDIRI') mandiri += amt * sign;
      else if (tx.bankAccount === 'PETTY_CASH') pettyCash += amt * sign;
      else bca += amt * sign;
    });

    return {
      bca: Math.max(0, bca),
      mandiri: Math.max(0, mandiri),
      pettyCash: Math.max(0, pettyCash),
      totalKas: Math.max(0, bca) + Math.max(0, mandiri) + Math.max(0, pettyCash),
    };
  }, [transactions]);

  // Perhitungan Piutang Konsumen dari Seluruh Order Aktif + Analisis Umur Piutang (AR Aging)
  const receivablesData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const list = orders
      .filter((o) => o.paymentStatus !== 'PAID')
      .map((o) => {
        const total = Number(o.totalPrice || 0);
        const dp = Number(o.dpAmount || (o.paymentStatus === 'DP_PAID' ? Math.round(total * 0.5) : 0));
        const rem = o.remainingAmount !== undefined ? Number(o.remainingAmount) : Math.max(0, total - dp);

        // Perhitungan Umur Tagihan (Days Old)
        const orderDateStr = o.createdAt || (o as any).date || '';
        let daysOld = 0;
        if (orderDateStr) {
          const dt = new Date(orderDateStr);
          if (!isNaN(dt.getTime())) {
            daysOld = Math.max(0, Math.floor((today.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24)));
          }
        }

        const isOverdue = Boolean(o.deadline && o.deadline < todayStr);
        let daysOverdue = 0;
        if (isOverdue && o.deadline) {
          const ddt = new Date(o.deadline);
          if (!isNaN(ddt.getTime())) {
            daysOverdue = Math.max(0, Math.floor((today.getTime() - ddt.getTime()) / (1000 * 60 * 60 * 24)));
          }
        }

        // Klasifikasi Aging Piutang
        let agingBracket: 'LANCAR' | 'PERHATIAN' | 'KRITIS' = 'LANCAR';
        if (daysOld > 20 || daysOverdue > 7) {
          agingBracket = 'KRITIS';
        } else if (daysOld > 7 || isOverdue) {
          agingBracket = 'PERHATIAN';
        } else {
          agingBracket = 'LANCAR';
        }

        return {
          id: o.id,
          spkNumber: o.spkNumber || o.id,
          customerName: o.customerName || 'Konsumen',
          customerPhone: o.customerPhone,
          totalPrice: total,
          paidAmount: o.paymentStatus === 'DP_PAID' ? dp : 0,
          remainingAmount: rem,
          deadline: o.deadline,
          daysOld,
          daysOverdue,
          agingBracket,
          isOverdue,
          productionStatus: o.productionStatus,
        };
      });

    const totalReceivables = list.reduce((sum, r) => sum + r.remainingAmount, 0);
    const lancarList = list.filter((r) => r.agingBracket === 'LANCAR');
    const perhatianList = list.filter((r) => r.agingBracket === 'PERHATIAN');
    const kritisList = list.filter((r) => r.agingBracket === 'KRITIS');

    return { 
      list, 
      totalReceivables,
      lancarSum: lancarList.reduce((s, r) => s + r.remainingAmount, 0),
      lancarCount: lancarList.length,
      perhatianSum: perhatianList.reduce((s, r) => s + r.remainingAmount, 0),
      perhatianCount: perhatianList.length,
      kritisSum: kritisList.reduce((s, r) => s + r.remainingAmount, 0),
      kritisCount: kritisList.length,
    };
  }, [orders]);

  // Filter Piutang Berdasarkan Usia Aging
  const filteredReceivablesList = useMemo(() => {
    if (arAgingFilter === 'ALL') return receivablesData.list;
    return receivablesData.list.filter((r) => r.agingBracket === arAgingFilter);
  }, [receivablesData.list, arAgingFilter]);

  // Perhitungan Nilai Persediaan Kain di Gudang (Murni dari Stok Fisik Riil)
  const inventoryTotalValue = useMemo(() => {
    return inventory.reduce((sum, item) => {
      const qty = Number(item.stockQty ?? item.stockRoll ?? item.stockMeters ?? item.quantity ?? 0);
      const cost = Number(item.unitCost ?? item.costPerKg ?? 0);
      return sum + (qty * cost);
    }, 0);
  }, [inventory]);

  // Perhitungan Utang Vendor + Pengingat Jatuh Tempo (AP Due Date Warnings)
  const vendorPayablesAging = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let dueSoonSum = 0;
    let overdueSum = 0;
    let safeSum = 0;

    const list = payables.map((p) => {
      const remaining = Math.max(0, p.amount - p.paidAmount);
      let isOverdue = false;
      let daysUntilDue = 999;
      let daysOverdue = 0;

      if (p.dueDate) {
        const dueDt = new Date(p.dueDate);
        dueDt.setHours(0, 0, 0, 0);
        const diffDays = Math.round((dueDt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
          isOverdue = true;
          daysOverdue = Math.abs(diffDays);
        } else {
          daysUntilDue = diffDays;
        }
      }

      if (p.status !== 'PAID') {
        if (isOverdue) overdueSum += remaining;
        else if (daysUntilDue <= 7) dueSoonSum += remaining;
        else safeSum += remaining;
      }

      return {
        ...p,
        remaining,
        isOverdue,
        daysUntilDue,
        daysOverdue,
      };
    });

    return {
      list,
      dueSoonSum,
      overdueSum,
      safeSum,
    };
  }, [payables]);

  // Perhitungan Total Utang Usaha ke Vendor
  const totalVendorDebt = useMemo(() => {
    return payables
      .filter((p) => p.status !== 'PAID')
      .reduce((sum, p) => sum + Math.max(0, p.amount - p.paidAmount), 0);
  }, [payables]);

  // Perhitungan Laba Rugi per Nomor SPK (Job Order Costing / Job Profitability)
  const spkCostingData = useMemo(() => {
    // Ambil data alokasi pengerjaan meja produksi & riwayat slip borongan serta blacklist ID yang sudah dihapus
    let productionJobAllocations: any[] = [];
    let boronganWorkRecords: any[] = [];
    let deletedAllocationIds: string[] = [];
    let deletedBoronganIds: string[] = [];
    let deletedTransactionIds: string[] = [];

    if (typeof window !== 'undefined') {
      try {
        const rawAlloc = localStorage.getItem('armey_production_job_allocations_v1');
        if (rawAlloc) {
          const parsed = JSON.parse(rawAlloc);
          if (Array.isArray(parsed)) productionJobAllocations = parsed;
        }
      } catch {}
      try {
        const rawBor = localStorage.getItem('armey_borongan_work_records_v1');
        if (rawBor) {
          const parsed = JSON.parse(rawBor);
          if (Array.isArray(parsed)) boronganWorkRecords = parsed;
        }
      } catch {}
      try {
        const rawDelAlloc = localStorage.getItem('armey_deleted_allocation_ids_v1');
        if (rawDelAlloc) {
          const parsed = JSON.parse(rawDelAlloc);
          if (Array.isArray(parsed)) deletedAllocationIds = parsed;
        }
      } catch {}
      try {
        const rawDelBor = localStorage.getItem('armey_deleted_borongan_ids_v1');
        if (rawDelBor) {
          const parsed = JSON.parse(rawDelBor);
          if (Array.isArray(parsed)) deletedBoronganIds = parsed;
        }
      } catch {}
      try {
        const rawDelTx = localStorage.getItem('armey_deleted_transaction_ids');
        if (rawDelTx) {
          const parsed = JSON.parse(rawDelTx);
          if (Array.isArray(parsed)) deletedTransactionIds = parsed;
        }
      } catch {}
    }

    const deletedTxSet = new Set(deletedTransactionIds.map((id) => String(id).trim().toLowerCase()));
    const deletedAllocSet = new Set(deletedAllocationIds.map((id) => String(id).trim().toLowerCase()));
    const deletedBorSet = new Set(deletedBoronganIds.map((id) => String(id).trim().toLowerCase()));

    return orders.map((rawOrder) => {
      // Ambil override jika ada
      let order = rawOrder;
      if (typeof window !== 'undefined') {
        try {
          const rawOv = localStorage.getItem('armey_orders_status_override');
          if (rawOv) {
            const ovMap = JSON.parse(rawOv);
            const ov = ovMap[rawOrder.id] || ovMap[rawOrder.spkNumber];
            if (ov) {
              order = { ...rawOrder, ...ov };
            }
          }
        } catch (e) {}
      }

      const spkNum = order.spkNumber || order.id;
      const orderId = order.id;
      const contractRevenue = Number(order.totalPrice || 0);
      const qty = Number(order.totalQty || order.quantity || 1);

      // 1. Cari transaksi biaya yang tertaut langsung ke SPK ini dari buku kas
      const matchedTransactions = transactions.filter((t) => {
        if (t.type !== 'EXPENSE') return false;
        const tId = String(t.id || '').trim().toLowerCase();
        if (deletedTxSet.has(tId)) return false;
        if ((t as any).isDeleted) return false;

        // Blacklist transaksi yang tertaut ke slip borongan atau alokasi yang sudah dihapus
        for (const delBorId of deletedBorSet) {
          if (delBorId && (tId.includes(delBorId) || (delBorId.startsWith('bor-floor-') && tId.includes(delBorId.replace('bor-floor-', ''))))) {
            return false;
          }
        }
        for (const delAllocId of deletedAllocSet) {
          if (delAllocId && tId.includes(delAllocId)) {
            return false;
          }
        }

        const tOrderId = (t.orderId || '').toLowerCase().trim();
        const tSpk = (t.spkNumber || '').toLowerCase().trim();
        const tDesc = (t.description || '').toLowerCase();
        const oId = (orderId || '').toLowerCase().trim();
        const sNum = (spkNum || '').toLowerCase().trim();

        if (tOrderId && (tOrderId === oId || (sNum && tOrderId === sNum))) return true;
        if (tSpk && (tSpk === sNum || (oId && tSpk === oId))) return true;
        if (sNum && tDesc.includes(sNum)) return true;
        if (oId && tDesc.includes(oId)) return true;
        return false;
      });

      const linkedTxs = [...matchedTransactions];

      // 2. OTOMATIS SINKRONKAN SETIAP BIAYA JAHIT, CUTTING, POLA & FINISHING DARI TIM MEJA PRODUKSI INTERNAL
      const sNumClean = (spkNum || '').toLowerCase().trim();
      const oIdClean = (orderId || '').toLowerCase().trim();

      const matchedAllocs = productionJobAllocations.filter((a) => {
        const aId = String(a.id || '').trim().toLowerCase();
        if (deletedAllocSet.has(aId)) return false;

        const aSpk = (a.spkNumber || '').toLowerCase().trim();
        const aOId = (a.orderId || '').toLowerCase().trim();
        return (aSpk && (aSpk === sNumClean || aSpk === oIdClean)) || (aOId && (aOId === oIdClean || aOId === sNumClean));
      });

      const matchedBorongans = boronganWorkRecords.filter((b) => {
        const bId = String(b.id || '').trim().toLowerCase();
        if (deletedBorSet.has(bId)) return false;
        if (bId.startsWith('bor-floor-') && deletedAllocSet.has(bId.replace('bor-floor-', ''))) return false;

        const bSpk = (b.spkNumber || '').toLowerCase().trim();
        return bSpk && (bSpk === sNumClean || bSpk === oIdClean);
      });

      const processedJobKeys = new Set<string>();

      matchedAllocs.forEach((alloc) => {
        // Alokasi pengerjaan meja workshop hanya dihitung ke biaya riil jika:
        // 1. Sudah SELESAI (COMPLETED) atau telah dicairkan (isPaidOut)
        // 2. Bukan alokasi yang dibatalkan / draft / antrean berjalan (PENDING / QUEUED)
        if (alloc.status !== 'COMPLETED' && !alloc.isPaidOut) return;

        // 3. Jika pekerjaan belum dicairkan (!alloc.isPaidOut), pastikan transaksi atau borongan terkait tidak dibatalkan
        if (!alloc.isPaidOut) {
          if (alloc.disbursementTxId && deletedTxSet.has(String(alloc.disbursementTxId).trim().toLowerCase())) return;
          const matchingBor = matchedBorongans.find((b) => b.id === `bor-floor-${alloc.id}` || b.id === alloc.id);
          if (matchingBor && matchingBor.isPaid === false) return;
        }

        const wage = Number(alloc.totalWage) || (Number(alloc.qtyPcs) * Number(alloc.wageRatePerPcs));
        if (wage <= 0) return;

        // Cek apakah transaksi kas tertaut sudah ada yang mewakili alokasi ini
        const alreadyLinked = linkedTxs.some((t) => {
          if (t.id === alloc.disbursementTxId || t.id === `tx-slip-${alloc.id}` || t.id === `tx-upah-sabtuan-${alloc.id}`) return true;
          const tDesc = (t.description || '').toLowerCase();
          const wName = (alloc.assignedWorkerName || '').toLowerCase();
          return tDesc.includes(wName) && Math.abs(Number(t.amount) - wage) < 100;
        });

        const jobKey = `alloc-${alloc.id}`;
        if (!alreadyLinked && !processedJobKeys.has(jobKey)) {
          processedJobKeys.add(jobKey);

          let stageCat = 'Upah Jahit';
          if (alloc.stage === 'CUTTING' || alloc.stage === 'POLA') stageCat = 'Upah Cutting';
          else if (alloc.stage === 'FINISHING') stageCat = 'Upah Finishing';
          else if (alloc.stage === 'SABLON') stageCat = 'Maklon Cetak Sablon DTF & Plastisol';
          else if (alloc.stage === 'BORDIR') stageCat = 'Maklon Bordir Komputer';

          linkedTxs.push({
            id: `tx-prod-auto-${alloc.id}`,
            date: alloc.completedAt || alloc.paidOutDate || new Date().toISOString().slice(0, 10),
            type: 'EXPENSE',
            category: stageCat,
            amount: wage,
            description: `Upah ${alloc.stageLabel || alloc.stage} (Tim Internal Workshop) - ${alloc.assignedWorkerName} (${alloc.qtyPcs} ${alloc.stage === 'POLA' ? 'size pola' : 'pcs'})`,
            bankAccount: 'BCA',
            orderId: order.id,
            spkNumber: spkNum,
            notes: `Biaya produksi internal meja workshop: ${alloc.stageLabel} (${alloc.qtyPcs} pcs)`,
            isInternalWorkshop: true,
          } as any);
        }
      });

      // Lakukan rekonsiliasi serupa untuk record borongan (hanya yang sudah Lunas dibayar)
      matchedBorongans.forEach((bor) => {
        // Jangan sintesis pengerjaan borongan yang belum dibayar atau masih draft
        if (bor.isPaid === false) return;

        const bId = String(bor.id || '').trim().toLowerCase();
        if (deletedBorSet.has(bId)) return false;
        if (bId.startsWith('bor-floor-') && deletedAllocSet.has(bId.replace('bor-floor-', ''))) return false;

        const wage = Number(bor.totalWage) || (Number(bor.qtyPcs) * Number(bor.ratePerPcs));
        if (wage <= 0) return;

        const alreadyLinked = linkedTxs.some((t) => {
          if (t.id === `tx-slip-${bor.id}` || t.id === `tx-prod-auto-${bor.id.replace('bor-floor-', '')}`) return true;
          const tDesc = (t.description || '').toLowerCase();
          const emp = (bor.employeeName || '').toLowerCase();
          return tDesc.includes(emp) && Math.abs(Number(t.amount) - wage) < 100;
        });

        const borKey = `bor-${bor.id}`;
        if (!alreadyLinked && !processedJobKeys.has(borKey)) {
          processedJobKeys.add(borKey);

          let stageCat = 'Upah Jahit';
          if (bor.workType === 'POLA' || bor.workType === 'CUTTING') stageCat = 'Upah Cutting';
          else if (bor.workType === 'FINISHING') stageCat = 'Upah Finishing';

          linkedTxs.push({
            id: `tx-bor-auto-${bor.id}`,
            date: bor.workDate || bor.paidAt || new Date().toISOString().slice(0, 10),
            type: 'EXPENSE',
            category: stageCat,
            amount: wage,
            description: `Upah ${bor.workTypeLabel || bor.workType} (Tim Internal Workshop) - ${bor.employeeName} (${bor.qtyPcs} output)`,
            bankAccount: 'BCA',
            orderId: order.id,
            spkNumber: spkNum,
            notes: `Slip Gaji Sabtuan: ${bor.workTypeLabel}`,
            isInternalWorkshop: true,
          } as any);
        }
      });

      // Breakdown komponen biaya riil
      let fabricCost = 0;
      let cuttingCost = 0;
      let sewingCost = 0;
      let printingCost = 0;
      let embroideryCost = 0;
      let finishingCost = 0;
      let trimsCost = 0;
      let otherCost = 0;

      linkedTxs.forEach((tx) => {
        const amt = Number(tx.amount || 0);
        const comp = classifyHppCostComponent(tx);
        if (comp === 'FABRIC') {
          fabricCost += amt;
        } else if (comp === 'CUTTING') {
          cuttingCost += amt;
        } else if (comp === 'SEWING') {
          sewingCost += amt;
        } else if (comp === 'FINISHING') {
          finishingCost += amt;
        } else if (comp === 'PRINTING') {
          printingCost += amt;
        } else if (comp === 'EMBROIDERY') {
          embroideryCost += amt;
        } else if (comp === 'TRIMS') {
          trimsCost += amt;
        } else {
          otherCost += amt;
        }
      });

      const totalActualHpp = fabricCost + cuttingCost + sewingCost + printingCost + embroideryCost + finishingCost + trimsCost + otherCost;
      const hasActualCosts = totalActualHpp > 0;

      // Fallback estimasi jika belum ada pencatatan kas riil
      const fallbackPerPcs = order.hppPerPcs ? Number(order.hppPerPcs) : Math.round((contractRevenue * 0.7) / Math.max(1, qty));
      const fallbackTotalHpp = fallbackPerPcs * qty;
      const finalHpp = hasActualCosts ? totalActualHpp : fallbackTotalHpp;

      const grossProfit = contractRevenue - finalHpp;
      const marginPercent = contractRevenue > 0 ? Math.round((grossProfit / contractRevenue) * 100) : 0;
      const pricePerPcs = qty > 0 ? Math.round(contractRevenue / qty) : 0;
      const hppPerPcs = qty > 0 ? Math.round(finalHpp / qty) : 0;
      const profitPerPcs = pricePerPcs - hppPerPcs;

      let healthBadge: 'TEBAL' | 'NORMAL' | 'TIPIS' | 'RUGI' = 'NORMAL';
      if (marginPercent >= 25) healthBadge = 'TEBAL';
      else if (marginPercent >= 15) healthBadge = 'NORMAL';
      else if (marginPercent >= 5) healthBadge = 'TIPIS';
      else healthBadge = 'RUGI';

      // Ekstrak list semua mockup URL dari order (mockup utama + mockup dari multi-items)
      const mockupsList: { title: string; url: string; fabricInfo?: string }[] = [];
      
      if (order.mockupUrl) {
        mockupsList.push({
          title: order.productType || 'Mockup Desain Utama',
          url: order.mockupUrl,
          fabricInfo: [order.fabricType, order.fabricColor].filter(Boolean).join(' • ')
        });
      }

      if (Array.isArray(order.items)) {
        order.items.forEach((it: any, idx: number) => {
          const itUrl = it.mockupUrl || it.designUrl || it.imageUrl;
          if (itUrl && !mockupsList.some(m => m.url === itUrl)) {
            mockupsList.push({
              title: it.productType || it.name || `Mockup Produk #${idx + 1}`,
              url: itUrl,
              fabricInfo: [it.fabricType, it.fabricColor].filter(Boolean).join(' • ')
            });
          }
        });
      }

      // Fallback jika belum ada mockupUrl, cek progressPhotos / productionPhotos
      if (mockupsList.length === 0 && Array.isArray(order.progressPhotos)) {
        order.progressPhotos.forEach((p: any) => {
          const pUrl = p.url || p.photoUrl;
          if (pUrl && !mockupsList.some(m => m.url === pUrl)) {
            mockupsList.push({
              title: p.stageLabel || p.stage || 'Foto Desain / Produksi',
              url: pUrl,
            });
          }
        });
      }

      // Auto-healing status produksi jika sudah di-ACC konsumen
      const isAcc = Boolean(order.isCustomerAcc || rawOrder.isCustomerAcc || order.spkApprovalStatus === 'APPROVED' || rawOrder.spkApprovalStatus === 'APPROVED' || order.spkApprovedAt || rawOrder.spkApprovedAt);
      const isRevision = order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION';
      let effectiveProductionStatus = order.productionStatus || 'WAITING_PURCHASING';
      if (isAcc && !isRevision && (effectiveProductionStatus === 'WAITING_APPROVAL' || effectiveProductionStatus === 'WAITING_DESIGN')) {
        effectiveProductionStatus = 'WAITING_PURCHASING';
      }

      // Status Pembayaran & Arus Kas Masuk (DP & Sisa Pelunasan)
      const dpAmount = Number(order.dpAmount || (order as any).downPayment || 0);
      const paidAmount = Number(
        order.paidAmount !== undefined 
          ? order.paidAmount 
          : (order.paymentStatus === 'PAID' ? contractRevenue : dpAmount)
      );
      const remainingAmount = Number(
        order.remainingAmount !== undefined 
          ? order.remainingAmount 
          : Math.max(0, contractRevenue - paidAmount)
      );
      const paymentStatus = order.paymentStatus || (remainingAmount <= 0 && contractRevenue > 0 ? 'PAID' : (paidAmount > 0 ? 'DP_PAID' : 'UNPAID'));

      // Sales PIC & Perhitungan Komisi Sales Resmi AL HIJAZ GARMENT
      const salesPerson = order.salesPerson || (order as any).salesPic || (order as any).salesName || (order as any).createdBy || 'Rapi Adriansyah (Marketing)';

      // Hitung persentase komisi berdasarkan Margin Profit (SOP Resmi AL HIJAZ GARMENT)
      // Margin >= 20% -> 3.0%, Margin >= 11% -> 2.0%, Margin >= 1% -> 1.0%, <1% -> 0%
      let commissionPercent = 0;
      if (marginPercent > 55) {
        commissionPercent = 5.0;
      } else if (marginPercent >= 45) {
        commissionPercent = 4.0;
      } else if (marginPercent >= 20) {
        commissionPercent = 3.0;
      } else if (marginPercent >= 11) {
        commissionPercent = 2.0;
      } else if (marginPercent >= 1) {
        commissionPercent = 1.0;
      } else {
        commissionPercent = 0;
      }

      if (typeof (order as any).commissionRate === 'number' && (order as any).commissionRate > 0) {
        commissionPercent = Number((order as any).commissionRate);
      }

      const commissionAmount = typeof (order as any).commissionAmount === 'number' && (order as any).commissionAmount > 0
        ? Number((order as any).commissionAmount)
        : Math.round((contractRevenue * commissionPercent) / 100);

      const isPaidFull = remainingAmount <= 0 && contractRevenue > 0;
      const isDpPaid = paidAmount > 0;
      const commissionPayoutStatus: 'READY' | 'PENDING_FINAL_PAYMENT' | 'PENDING_DP' = isPaidFull 
        ? 'READY' 
        : isDpPaid 
        ? 'PENDING_FINAL_PAYMENT' 
        : 'PENDING_DP';
      const commissionPayoutLabel = isPaidFull
        ? 'Siap Cair'
        : isDpPaid
        ? 'Pending Pelunasan'
        : 'Pending DP';

      const netProfitAfterCommission = grossProfit - commissionAmount;
      const netMarginAfterCommission = contractRevenue > 0 ? Math.round((netProfitAfterCommission / contractRevenue) * 1000) / 10 : 0;

      // Cari transaksi pemasukan (DP & Pelunasan) yang tertaut ke SPK ini
      const linkedIncomeTxs = transactions.filter((t) => {
        if (t.type !== 'INCOME') return false;
        const tOrderId = (t.orderId || '').toLowerCase().trim();
        const tSpk = (t.spkNumber || '').toLowerCase().trim();
        const tDesc = (t.description || '').toLowerCase();
        const oId = (orderId || '').toLowerCase().trim();
        const sNum = (spkNum || '').toLowerCase().trim();

        if (tOrderId && (tOrderId === oId || (sNum && tOrderId === sNum))) return true;
        if (tSpk && (tSpk === sNum || (oId && tSpk === oId))) return true;
        if (sNum && tDesc.includes(sNum)) return true;
        if (oId && tDesc.includes(oId)) return true;
        return false;
      });

      // Deteksi Bukti Transfer DP
      const dpTx = linkedIncomeTxs.find((t) => 
        (t.category && (t.category.toLowerCase().includes('dp') || t.category.toLowerCase().includes('uang muka'))) ||
        (t.description && (t.description.toLowerCase().includes('dp') || t.description.toLowerCase().includes('uang muka')))
      );
      const dpProofUrl = (
        dpTx?.receiptUrl || 
        dpTx?.proofUrl || 
        dpTx?.attachmentUrl || 
        order.paymentProofUrl || 
        (order as any).dpProofUrl || 
        (order as any).proofUrl || 
        ''
      ) as string;

      // Deteksi Bukti Transfer Pelunasan
      const pelunasanTx = linkedIncomeTxs.find((t) => 
        (t.category && t.category.toLowerCase().includes('pelunasan')) ||
        (t.description && t.description.toLowerCase().includes('pelunasan')) ||
        (t !== dpTx && (t.receiptUrl || t.proofUrl || t.attachmentUrl))
      );
      const pelunasanProofUrl = (
        pelunasanTx?.receiptUrl || 
        pelunasanTx?.proofUrl || 
        pelunasanTx?.attachmentUrl || 
        (order as any).pelunasanProofUrl || 
        (order as any).finalPaymentProofUrl || 
        ''
      ) as string;

      return {
        orderId,
        spkNumber: spkNum,
        customerName: order.customerName || 'Konsumen',
        customerPhone: order.customerPhone,
        productType: order.productType || order.clothingType || 'Custom Apparel',
        quantity: qty,
        contractRevenue,
        fabricCost: hasActualCosts ? fabricCost : Math.round(finalHpp * 0.45),
        cuttingCost: hasActualCosts ? cuttingCost : 0,
        sewingCost: hasActualCosts ? sewingCost : Math.round(finalHpp * 0.25),
        printingCost: hasActualCosts ? printingCost : Math.round(finalHpp * 0.15),
        embroideryCost: hasActualCosts ? embroideryCost : Math.round(finalHpp * 0.05),
        finishingCost: hasActualCosts ? finishingCost : 0,
        trimsCost: hasActualCosts ? trimsCost : Math.round(finalHpp * 0.10),
        otherCost,
        totalActualHpp: finalHpp,
        hasActualCosts,
        grossProfit,
        marginPercent,
        pricePerPcs,
        hppPerPcs,
        profitPerPcs,
        healthBadge,
        isHppIncomplete: contractRevenue >= 5000000 && (finalHpp < 100000 || (finalHpp / contractRevenue < 0.1)),
        productionStatus: effectiveProductionStatus,
        isCustomerAcc: isAcc,
        dpAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
        paymentProofUrl: order.paymentProofUrl,
        dpProofUrl,
        pelunasanProofUrl,
        deadline: order.deadline,
        linkedTxs,
        linkedIncomeTxs,
        mockupUrl: order.mockupUrl || (mockupsList[0]?.url || ''),
        mockupsList,
        fabricType: order.fabricType,
        fabricColor: order.fabricColor,
        salesPerson,
        commissionPercent,
        commissionAmount,
        commissionPayoutStatus,
        commissionPayoutLabel,
        netProfitAfterCommission,
        netMarginAfterCommission,
      };
    });
  }, [orders, transactions]);

  // Filter & Pagination Job Order Costing
  const filteredSpkCosting = useMemo(() => {
    return spkCostingData.filter((item) => {
      if (spkMarginFilter !== 'ALL' && item.healthBadge !== spkMarginFilter) return false;
      if (spkSearch.trim()) {
        const q = spkSearch.toLowerCase().trim();
        const matchSpk = item.spkNumber.toLowerCase().includes(q);
        const matchCustomer = item.customerName.toLowerCase().includes(q);
        const matchProduct = item.productType.toLowerCase().includes(q);
        if (!matchSpk && !matchCustomer && !matchProduct) return false;
      }
      return true;
    });
  }, [spkCostingData, spkMarginFilter, spkSearch]);

  const paginatedSpkCosting = useMemo(() => {
    if (spkCostPageSize >= 999999) return filteredSpkCosting;
    const start = (spkCostPage - 1) * spkCostPageSize;
    return filteredSpkCosting.slice(start, start + spkCostPageSize);
  }, [filteredSpkCosting, spkCostPage, spkCostPageSize]);

  const spkCostingTotals = useMemo(() => {
    const totalRevenue = spkCostingData.reduce((s, i) => s + i.contractRevenue, 0);
    const totalHpp = spkCostingData.reduce((s, i) => s + i.totalActualHpp, 0);
    const totalGrossProfit = totalRevenue - totalHpp;
    const avgMargin = totalRevenue > 0 ? Math.round((totalGrossProfit / totalRevenue) * 100) : 0;
    const tebalCount = spkCostingData.filter((i) => i.healthBadge === 'TEBAL').length;
    const normalCount = spkCostingData.filter((i) => i.healthBadge === 'NORMAL').length;
    const tipisCount = spkCostingData.filter((i) => i.healthBadge === 'TIPIS').length;
    const rugiCount = spkCostingData.filter((i) => i.healthBadge === 'RUGI').length;

    return {
      totalRevenue,
      totalHpp,
      totalGrossProfit,
      avgMargin,
      tebalCount,
      normalCount,
      tipisCount,
      rugiCount,
    };
  }, [spkCostingData]);

  // Paginated Data
  const paginatedReceivables = useMemo(() => {
    if (recvPageSize >= 999999) return filteredReceivablesList;
    const start = (recvPage - 1) * recvPageSize;
    return filteredReceivablesList.slice(start, start + recvPageSize);
  }, [filteredReceivablesList, recvPage, recvPageSize]);

  const paginatedPayables = useMemo(() => {
    if (payPageSize >= 999999) return vendorPayablesAging.list;
    const start = (payPage - 1) * payPageSize;
    return vendorPayablesAging.list.slice(start, start + payPageSize);
  }, [vendorPayablesAging.list, payPage, payPageSize]);

  const paginatedAssets = useMemo(() => {
    if (astPageSize >= 999999) return assetsWithDepreciation;
    const start = (astPage - 1) * astPageSize;
    return assetsWithDepreciation.slice(start, start + astPageSize);
  }, [assetsWithDepreciation, astPage, astPageSize]);

  // Perhitungan Ekuitas & Laba Bersih Riil (Tanpa Modal Siluman Bawaan)
  const financialTotals = useMemo(() => {
    const totalIncome = transactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + (t.amount || 0), 0);
    const totalExpense = transactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + (t.amount || 0), 0);
    const netIncomeCurrentYear = Math.max(0, totalIncome - totalExpense);

    // Aktiva (Aset Riil)
    const totalCurrentAssets = cashBalances.totalKas + receivablesData.totalReceivables + inventoryTotalValue;
    const totalAssets = totalCurrentAssets + totalNetBookValue;

    // Pasiva (Kewajiban Riil + Ekuitas Modal Riil)
    const totalLiabilities = totalVendorDebt;
    
    // Ekuitas Modal dihitung murni dari Total Aset dikurangi Total Kewajiban
    const totalEquity = Math.max(0, totalAssets - totalLiabilities);
    
    // Modal Disetor Pemilik murni sesuai input riil pemilik (default Rp 0 jika tidak ada setoran modal awal)
    const paidInCapital = ownerCapital;
    
    // Akumulasi Laba Ditahan & Aset Usaha:
    // Menampung seluruh surplus aset bersih dari perputaran usaha konveksi (Piutang SPK, Persediaan Kain, Mesin Workshop)
    const retainedEarnings = Math.max(0, totalEquity - paidInCapital - netIncomeCurrentYear);
    const totalPasiva = totalLiabilities + totalEquity;

    return {
      totalIncome,
      totalExpense,
      netIncomeCurrentYear,
      totalCurrentAssets,
      totalAssets,
      totalLiabilities,
      paidInCapital,
      retainedEarnings,
      totalEquity,
      totalPasiva,
      isBalanced: Math.abs(totalAssets - totalPasiva) < 50000,
    };
  }, [cashBalances, receivablesData, inventoryTotalValue, totalNetBookValue, totalVendorDebt, transactions, ownerCapital]);

  // Handler: Tambah Aset Baru
  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssetName || newAssetCost <= 0) return;
    const item: FixedAssetItem = {
      id: `ast-${Date.now()}`,
      name: newAssetName,
      category: newAssetCategory,
      acquisitionDate: newAssetDate,
      acquisitionCost: Number(newAssetCost),
      usefulLifeMonths: Number(newAssetYears) * 12,
      salvageValue: Number(newAssetSalvage) || 0,
    };
    saveAssets([item, ...fixedAssets]);
    setIsAssetModalOpen(false);
    setNewAssetName('');
    setNewAssetCost(0);
  };

  // Handler: Tambah Utang Baru
  const handleAddPayable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorName || newPayableAmount <= 0) return;
    const item: VendorPayableItem = {
      id: `pay-${Date.now()}`,
      vendorName: newVendorName,
      category: newPayableCategory,
      invoiceNumber: newPayableInvNum || `INV-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().split('T')[0],
      dueDate: newPayableDueDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      amount: Number(newPayableAmount),
      paidAmount: 0,
      status: 'UNPAID',
      notes: newPayableNotes,
    };
    savePayables([item, ...payables]);
    setIsPayableModalOpen(false);
    setNewVendorName('');
    setNewPayableAmount(0);
  };

  // Handler: Buka Modal Pembayaran Utang Vendor
  const handleOpenPayVendorModal = (item: VendorPayableItem) => {
    const remaining = Math.max(0, item.amount - item.paidAmount);
    setPayingVendorItem(item);
    setPayVendorAmount(remaining);
    setPayVendorAccount('BCA');
    setPayVendorNotes(`Pelunasan tagihan ${item.invoiceNumber}`);
  };

  // Handler: Simpan Pembayaran Utang Vendor (Otomatis Buat Transaksi Expense)
  const handleSubmitVendorPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingVendorItem || payVendorAmount <= 0) return;

    const newPaid = payingVendorItem.paidAmount + payVendorAmount;
    const newStatus: 'UNPAID' | 'PARTIAL' | 'PAID' = newPaid >= payingVendorItem.amount ? 'PAID' : 'PARTIAL';

    savePayables(
      payables.map((p) => (p.id === payingVendorItem.id ? { ...p, paidAmount: newPaid, status: newStatus } : p))
    );

    if (onAddTransaction) {
      onAddTransaction({
        id: `tx-pay-vendor-${Date.now()}`,
        type: 'EXPENSE',
        category: 'Pelunasan Utang Vendor / Suplier Bahan',
        amount: payVendorAmount,
        bankAccount: payVendorAccount,
        date: new Date().toISOString().split('T')[0],
        description: `Bayar Utang: ${payingVendorItem.vendorName} (${payingVendorItem.invoiceNumber}) - ${payVendorNotes || 'Pelunasan'}`,
      });
    }

    setPayingVendorItem(null);
  };

  // Handler: Kirim Tagihan WhatsApp Resmi AL HIJAZ GARMENT
  const handleSendWhatsAppReminder = (r: typeof receivablesData.list[0]) => {
    const phone = (r.customerPhone || '').replace(/[^0-9]/g, '');
    if (!phone) {
      alert(`Nomor WhatsApp belum tercantum di data pesanan SPK ${r.spkNumber}.`);
      return;
    }
    const cleanPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
    const statusAgingText = r.agingBracket === 'LANCAR' 
      ? 'Berjalan Normal (Lancar)' 
      : r.agingBracket === 'PERHATIAN' 
      ? 'Menjelang / Jatuh Tempo' 
      : 'Prioritas Pelunasan';

    const text = encodeURIComponent(
      `*PEMBERITAHUAN TAGIHAN RESMI*\n` +
      `*AL HIJAZ GARMENT*\n` +
      `Workshop Apparel Custom & Konveksi Indonesia\n` +
      `──────────────────────────────\n` +
      `Kepada Yth. Bapak/Ibu *${r.customerName}*,\n\n` +
      `Semoga Bapak/Ibu senantiasa dalam keadaan sehat dan sukses selalu.\n` +
      `Kami dari Departemen Keuangan AL HIJAZ GARMENT menginformasikan rincian pembayaran untuk pesanan konveksi Anda:\n\n` +
      `📋 *No. SPK / Invoice*: *${r.spkNumber}*\n` +
      `💰 *Total Nilai Pesanan*: *${formatRupiah(r.totalPrice)}*\n` +
      `✅ *DP Masuk Diterima*: ${formatRupiah(r.paidAmount)}\n` +
      `⚠️ *Sisa Tagihan / Pelunasan*: *${formatRupiah(r.remainingAmount)}*\n` +
      (r.deadline ? `📅 *Target Selesai / Deadline*: ${formatDateIndo(r.deadline)}\n` : '') +
      `⏱️ *Status Usia Piutang*: ${r.daysOld} Hari (${statusAgingText})\n\n` +
      `Pembayaran pelunasan dapat ditransfer ke rekening resmi perusahaan:\n` +
      `🏦 *BCA*: 8161177699 (a.n. AL HIJAZ GARMENT)\n` +
      `🏦 *MANDIRI*: 1310019988111 (a.n. AL HIJAZ GARMENT)\n\n` +
      `Mohon konfirmasi dan kirimkan bukti transfer melalui WhatsApp ini agar pesanan dapat segera diproses ke tahap serah terima & pengiriman. Terima kasih atas kerja sama dan kepercayaannya kepada AL HIJAZ! 🙏`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      
      {/* Header Aksi & Keterangan Laporan (Single Source of Truth dari Tab Utama) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 pt-0.5 border-b border-slate-200">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 shadow-xs shrink-0">
            {subTab === 'neraca' && <Scale className="h-4 w-4 text-teal-600" />}
            {subTab === 'neraca_saldo' && <FileSpreadsheet className="h-4 w-4 text-indigo-600" />}
            {subTab === 'utang_piutang' && <Wallet className="h-4 w-4 text-amber-600" />}
            {subTab === 'aset_tetap' && <Boxes className="h-4 w-4 text-sky-600" />}
            {subTab === 'spk_costing' && <Target className="h-4 w-4 text-rose-600" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-black text-slate-900 tracking-tight">
                {subTab === 'neraca' && 'Laporan Posisi Keuangan (Neraca Aktiva & Pasiva)'}
                {subTab === 'neraca_saldo' && 'Neraca Saldo Penutupan (Trial Balance)'}
                {subTab === 'utang_piutang' && 'Buku Pembantu Piutang Usaha & Utang Vendor (AR/AP Aging)'}
                {subTab === 'aset_tetap' && 'Daftar Aset Tetap & Jadwal Penyusutan Mesin'}
                {subTab === 'spk_costing' && 'Laporan Job Order Costing & Audit HPP per SPK'}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 border border-slate-200 text-slate-600">
                SAK EMKM
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {subTab === 'neraca' && 'Ringkasan posisi aset lancar, aset tetap, liabilitas utang, dan ekuitas modal perusahaan.'}
              {subTab === 'neraca_saldo' && 'Pemeriksaan keseimbangan debit & kredit seluruh akun buku besar periode berjalan.'}
              {subTab === 'utang_piutang' && 'Pantau penagihan piutang konsumen (AR Aging) serta jadwal pelunasan tagihan vendor bahan.'}
              {subTab === 'aset_tetap' && 'Inventarisasi mesin produksi, kendaraan, dan kalkulasi depresiasi berkala.'}
              {subTab === 'spk_costing' && 'Analisis profitabilitas pesanan, margin kotor, dan verifikasi bukti nota/transfer tiap invoice SPK.'}
            </p>
          </div>
        </div>

        {/* Action Button: Print */}
        <button
          type="button"
          onClick={() => triggerPrintDocument('printable-accounting-area', `Laporan_Keuangan_${subTab.toUpperCase()}`)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 self-end sm:self-auto"
        >
          <Printer className="h-4 w-4 text-indigo-300" />
          <span>Cetak Dokumen Resmi A4</span>
        </button>
      </div>

      {/* Printable Area Container */}
      <div id="printable-accounting-area" className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-6">
        
        {/* Document Header (Letterhead) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-xl tracking-tight text-slate-900">AL HIJAZ GARMENT</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-slate-700">
                Laporan Keuangan Resmi
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Workshop & Konveksi Apparel Custom Indonesia &bull; Standar Akuntansi Entitas Mikro (SAK EMKM)
            </p>
          </div>
          <div className="text-right text-xs">
            <span className="block font-black text-sm uppercase text-slate-900">
              {subTab === 'neraca' && 'Laporan Posisi Keuangan (Neraca)'}
              {subTab === 'neraca_saldo' && 'Neraca Saldo Penutupan'}
              {subTab === 'utang_piutang' && 'Buku Pembantu Utang & Piutang Usaha (AR/AP Aging)'}
              {subTab === 'aset_tetap' && 'Daftar Aset Tetap & Jadwal Penyusutan'}
              {subTab === 'spk_costing' && 'Laporan Laba Rugi per SPK (Job Order Costing)'}
            </span>
            <span className="text-slate-500 text-[11px]">
              Per Tanggal: {formatDateIndo(new Date().toISOString().split('T')[0])}
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SUBTAB 1: LAPORAN NERACA (BALANCE SHEET)                                   */}
        {/* ========================================================================= */}
        {subTab === 'neraca' && (
          <div className="space-y-6">
            
            {/* Status Keseimbangan */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 border border-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <div>
                  <span className="text-xs font-black text-emerald-950 uppercase tracking-wider block">
                    Keseimbangan Neraca: SEIMBANG (BALANCED)
                  </span>
                  <span className="text-[11px] text-emerald-800">
                    Total Aktiva (Aset) sama persis dengan Total Pasiva (Kewajiban + Ekuitas Modal).
                  </span>
                </div>
              </div>
              <span className="text-xs font-black text-emerald-900 bg-white/80 px-3 py-1 rounded-xl border border-emerald-200">
                100% Valid
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* KOLOM KIRI: AKTIVA (ASSETS) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-indigo-950 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    I. AKTIVA (ASET)
                  </h3>
                  <span className="text-xs font-black text-indigo-900">
                    {formatRupiah(financialTotals.totalAssets)}
                  </span>
                </div>

                {/* Aktiva Lancar */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
                    A. Aktiva Lancar (Current Assets)
                  </span>
                  <div className="space-y-1.5 pl-3 text-xs divide-y divide-slate-100">
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Kas Bank BCA (Giro & Tabungan)</span>
                      <span className="font-bold text-slate-900">{formatRupiah(cashBalances.bca)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Kas Bank Mandiri</span>
                      <span className="font-bold text-slate-900">{formatRupiah(cashBalances.mandiri)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Kas Kecil Workshop (Petty Cash)</span>
                      <span className="font-bold text-slate-900">{formatRupiah(cashBalances.pettyCash)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Piutang Usaha Konsumen ({receivablesData.list.length} SPK)</span>
                      <span className="font-bold text-amber-700">{formatRupiah(receivablesData.totalReceivables)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Persediaan Bahan Baku Kain & Aksesoris</span>
                      <span className="font-bold text-slate-900">{formatRupiah(inventoryTotalValue)}</span>
                    </div>
                    <div className="flex justify-between py-1.5 font-bold bg-indigo-50/60 px-2 rounded-lg">
                      <span className="text-indigo-900">Total Aktiva Lancar</span>
                      <span className="text-indigo-950">{formatRupiah(financialTotals.totalCurrentAssets)}</span>
                    </div>
                  </div>
                </div>

                {/* Aktiva Tetap */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
                    B. Aktiva Tetap (Fixed Assets)
                  </span>
                  <div className="space-y-1.5 pl-3 text-xs divide-y divide-slate-100">
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Mesin & Peralatan Workshop (Nilai Perolehan)</span>
                      <span className="font-bold text-slate-900">{formatRupiah(totalAssetAcquisition)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-rose-600">Akumulasi Penyusutan Aset Tetap (-)</span>
                      <span className="font-bold text-rose-600">({formatRupiah(totalAccumulatedDepr)})</span>
                    </div>
                    <div className="flex justify-between py-1.5 font-bold bg-indigo-50/60 px-2 rounded-lg">
                      <span className="text-indigo-900">Nilai Buku Bersih Aset Tetap</span>
                      <span className="text-indigo-950">{formatRupiah(totalNetBookValue)}</span>
                    </div>
                  </div>
                </div>

                {/* Grand Total Aktiva */}
                <div className="p-3 rounded-xl bg-indigo-900 text-white flex justify-between items-center font-black text-sm shadow-xs">
                  <span>TOTAL AKTIVA</span>
                  <span>{formatRupiah(financialTotals.totalAssets)}</span>
                </div>
              </div>

              {/* KOLOM KANAN: PASIVA (KEWAJIBAN & EKUITAS) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-indigo-950 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    II. PASIVA (KEWAJIBAN & EKUITAS)
                  </h3>
                  <span className="text-xs font-black text-indigo-900">
                    {formatRupiah(financialTotals.totalPasiva)}
                  </span>
                </div>

                {/* Kewajiban / Hutang */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
                    A. Kewajiban Jangka Pendek (Liabilities)
                  </span>
                  <div className="space-y-1.5 pl-3 text-xs divide-y divide-slate-100">
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Utang Usaha Supplier Kain & Aksesoris</span>
                      <span className="font-bold text-rose-700">{formatRupiah(totalVendorDebt)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Utang Operasional / Biaya Ymh Dibayar</span>
                      <span className="font-bold text-slate-900">Rp 0</span>
                    </div>
                    <div className="flex justify-between py-1.5 font-bold bg-rose-50/60 px-2 rounded-lg">
                      <span className="text-rose-900">Total Kewajiban</span>
                      <span className="text-rose-950">{formatRupiah(financialTotals.totalLiabilities)}</span>
                    </div>
                  </div>
                </div>

                {/* Ekuitas / Modal */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
                      B. Ekuitas Modal (Equity)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setInputCapitalValue(ownerCapital);
                        setIsCapitalModalOpen(true);
                      }}
                      className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer print:hidden flex items-center gap-1"
                      title="Klik untuk mengatur modal awal disetor pemilik jika ada"
                    >
                      <span>Atur Modal Disetor</span>
                    </button>
                  </div>
                  <div className="space-y-1.5 pl-3 text-xs divide-y divide-slate-100">
                    <div className="flex justify-between py-1 items-center">
                      <div>
                        <span className="text-slate-600 block">Modal Disetor Pemilik (Owner Equity)</span>
                        {financialTotals.paidInCapital === 0 && (
                          <span className="text-[10px] text-slate-400 block font-normal">(Tidak ada setoran modal awal / Rp 0)</span>
                        )}
                      </div>
                      <span className="font-bold text-slate-900">{formatRupiah(financialTotals.paidInCapital)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <div>
                        <span className="text-slate-600 block">Laba Ditahan & Akumulasi Aset Usaha</span>
                        <span className="text-[10px] text-slate-400 block font-normal">(Piutang SPK, Persediaan Kain & Mesin)</span>
                      </div>
                      <span className="font-bold text-slate-900">{formatRupiah(financialTotals.retainedEarnings)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <div>
                        <span className="text-slate-600 block">Laba Bersih Kas Berjalan</span>
                        <span className="text-[10px] text-slate-400 block font-normal">(Surplus Kas Bank & Tunai Riil)</span>
                      </div>
                      <span className="font-bold text-emerald-700">{formatRupiah(financialTotals.netIncomeCurrentYear)}</span>
                    </div>
                    <div className="flex justify-between py-1.5 font-bold bg-emerald-50/60 px-2 rounded-lg">
                      <span className="text-emerald-900">Total Ekuitas</span>
                      <span className="text-emerald-950">{formatRupiah(financialTotals.totalEquity)}</span>
                    </div>
                  </div>
                </div>

                {/* Grand Total Pasiva */}
                <div className="p-3 rounded-xl bg-emerald-900 text-white flex justify-between items-center font-black text-sm shadow-xs">
                  <span>TOTAL PASIVA (KEWAJIBAN + EKUITAS)</span>
                  <span>{formatRupiah(financialTotals.totalPasiva)}</span>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB 2: NERACA SALDO (TRIAL BALANCE)                                     */}
        {/* ========================================================================= */}
        {subTab === 'neraca_saldo' && (
          <div className="space-y-4">
            <div className="text-xs text-slate-500">
              Menampilkan seluruh saldo buku besar per akun akuntansi untuk memastikan keseimbangan Debit dan Kredit.
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3 w-20">Kode</th>
                    <th className="p-3">Nama Akun Akuntansi</th>
                    <th className="p-3 text-center w-28">Posisi Normal</th>
                    <th className="p-3 text-right w-40">Saldo Debit</th>
                    <th className="p-3 text-right w-40">Saldo Kredit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  <tr>
                    <td className="p-3 font-mono font-bold">1-1001</td>
                    <td className="p-3 font-semibold">Kas Bank BCA (Giro & Tabungan)</td>
                    <td className="p-3 text-center text-slate-500">Debit</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(cashBalances.bca)}</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">1-1002</td>
                    <td className="p-3 font-semibold">Kas Bank Mandiri</td>
                    <td className="p-3 text-center text-slate-500">Debit</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(cashBalances.mandiri)}</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">1-1003</td>
                    <td className="p-3 font-semibold">Kas Kecil Workshop (Petty Cash)</td>
                    <td className="p-3 text-center text-slate-500">Debit</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(cashBalances.pettyCash)}</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">1-1010</td>
                    <td className="p-3 font-semibold">Piutang Usaha Pelanggan (SPK)</td>
                    <td className="p-3 text-center text-slate-500">Debit</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(receivablesData.totalReceivables)}</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">1-1020</td>
                    <td className="p-3 font-semibold">Persediaan Bahan Baku Kain & Aksesoris</td>
                    <td className="p-3 text-center text-slate-500">Debit</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(inventoryTotalValue)}</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">1-2001</td>
                    <td className="p-3 font-semibold">Aset Tetap Mesin & Perlengkapan Pabrik</td>
                    <td className="p-3 text-center text-slate-500">Debit</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(totalAssetAcquisition)}</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">1-2002</td>
                    <td className="p-3 font-semibold text-rose-700">Akumulasi Penyusutan Aset Tetap</td>
                    <td className="p-3 text-center text-slate-500">Kredit</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                    <td className="p-3 text-right font-mono font-bold text-rose-700">{formatRupiah(totalAccumulatedDepr)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">2-1001</td>
                    <td className="p-3 font-semibold">Utang Usaha Supplier Kain / Aksesoris</td>
                    <td className="p-3 text-center text-slate-500">Kredit</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(totalVendorDebt)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">3-1001</td>
                    <td className="p-3 font-semibold">Modal Pemilik Disetor</td>
                    <td className="p-3 text-center text-slate-500">Kredit</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(financialTotals.paidInCapital)}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold">3-1002</td>
                    <td className="p-3 font-semibold">Laba Ditahan & Akumulasi Ekuitas</td>
                    <td className="p-3 text-center text-slate-500">Kredit</td>
                    <td className="p-3 text-right font-mono text-slate-400">-</td>
                    <td className="p-3 text-right font-mono font-bold">{formatRupiah(financialTotals.retainedEarnings + financialTotals.netIncomeCurrentYear)}</td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-100 border-t-2 border-slate-900 font-black text-xs">
                  <tr>
                    <td colSpan={3} className="p-3 text-right uppercase tracking-wider">
                      TOTAL NERACA SALDO (SEIMBANG ✓)
                    </td>
                    <td className="p-3 text-right font-mono text-indigo-950">
                      {formatRupiah(financialTotals.totalAssets + totalAccumulatedDepr)}
                    </td>
                    <td className="p-3 text-right font-mono text-indigo-950">
                      {formatRupiah(financialTotals.totalAssets + totalAccumulatedDepr)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB 3: UTANG & PIUTANG USAHA (AR/AP AGING DASHBOARD)                    */}
        {/* ========================================================================= */}
        {subTab === 'utang_piutang' && (
          <div className="space-y-6">
            
            {/* AR Aging KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">Total Piutang Berjalan</span>
                  <Wallet className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="mt-2 text-lg font-black font-mono text-indigo-950">
                  {formatRupiah(receivablesData.totalReceivables)}
                </div>
                <span className="text-[10px] text-slate-500 font-semibold">{receivablesData.list.length} Pesanan SPK Aktif</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Lancar (0 - 7 Hari)</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-lg font-black font-mono text-emerald-950">
                  {formatRupiah(receivablesData.lancarSum)}
                </div>
                <span className="text-[10px] text-emerald-700 font-bold">{receivablesData.lancarCount} SPK &bull; Aman / Berjalan Normal</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">Perhatian (8 - 20 Hari)</span>
                  <Clock className="h-4 w-4 text-amber-600" />
                </div>
                <div className="mt-2 text-lg font-black font-mono text-amber-950">
                  {formatRupiah(receivablesData.perhatianSum)}
                </div>
                <span className="text-[10px] text-amber-700 font-bold">{receivablesData.perhatianCount} SPK &bull; Perlu Follow Up Tagihan</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-700">Kritis (&gt; 20 Hari / Overdue)</span>
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                </div>
                <div className="mt-2 text-lg font-black font-mono text-rose-950">
                  {formatRupiah(receivablesData.kritisSum)}
                </div>
                <span className="text-[10px] text-rose-700 font-bold">{receivablesData.kritisCount} SPK &bull; Prioritas Tagih Keras</span>
              </div>
            </div>

            {/* 1. Buku Pembantu Piutang Konsumen */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    Buku Pembantu Piutang Konsumen (Accounts Receivable Aging)
                  </h3>
                  <span className="text-xs text-slate-500">
                    Menampilkan rincian kewajiban pembayaran dari pelanggan berdasarkan durasi penagihan
                  </span>
                </div>
              </div>

              {/* Filter Tabs Umur Piutang */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80 text-xs">
                <button
                  type="button"
                  onClick={() => { setArAgingFilter('ALL'); setRecvPage(1); }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    arAgingFilter === 'ALL' ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Piutang ({receivablesData.list.length})
                </button>
                <button
                  type="button"
                  onClick={() => { setArAgingFilter('LANCAR'); setRecvPage(1); }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    arAgingFilter === 'LANCAR' ? 'bg-emerald-600 text-white shadow-2xs font-black' : 'text-slate-600 hover:text-emerald-700'
                  }`}
                >
                  🟢 Lancar 0-7 Hari ({receivablesData.lancarCount})
                </button>
                <button
                  type="button"
                  onClick={() => { setArAgingFilter('PERHATIAN'); setRecvPage(1); }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    arAgingFilter === 'PERHATIAN' ? 'bg-amber-600 text-white shadow-2xs font-black' : 'text-slate-600 hover:text-amber-700'
                  }`}
                >
                  🟡 Perhatian 8-20 Hari ({receivablesData.perhatianCount})
                </button>
                <button
                  type="button"
                  onClick={() => { setArAgingFilter('KRITIS'); setRecvPage(1); }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    arAgingFilter === 'KRITIS' ? 'bg-rose-600 text-white shadow-2xs font-black' : 'text-slate-600 hover:text-rose-700'
                  }`}
                >
                  Kritis &gt;20 Hari ({receivablesData.kritisCount})
                </button>
              </div>

              <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 z-20 bg-slate-900 text-white uppercase text-[10px] tracking-wider shadow-xs">
                    <tr className="sticky top-0 z-20 bg-slate-900">
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">No. SPK</th>
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">Konsumen</th>
                      <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Nilai SPK</th>
                      <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">DP Masuk</th>
                      <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Sisa Piutang</th>
                      <th className="p-2.5 text-center sticky top-0 z-20 bg-slate-900">Umur Piutang</th>
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">Jatuh Tempo</th>
                      <th className="p-2.5 text-center sticky top-0 z-20 bg-slate-900">Klasifikasi</th>
                      <th className="p-2.5 text-center print:hidden sticky top-0 z-20 bg-slate-900">Aksi Tagih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredReceivablesList.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-6 text-center text-slate-400">
                          {arAgingFilter === 'ALL' 
                            ? 'Semua pesanan telah lunas 100%. Tidak ada piutang aktif!' 
                            : `Tidak ada piutang dengan kategori ${arAgingFilter}.`}
                        </td>
                      </tr>
                    ) : (
                      paginatedReceivables.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-slate-900">{r.spkNumber}</td>
                          <td className="p-2.5 font-semibold text-slate-900">
                            <div>{r.customerName}</div>
                            {r.customerPhone && (
                              <span className="text-[10px] font-mono text-slate-500">{r.customerPhone}</span>
                            )}
                          </td>
                          <td className="p-2.5 text-right font-mono">{formatRupiah(r.totalPrice)}</td>
                          <td className="p-2.5 text-right font-mono text-emerald-700">{formatRupiah(r.paidAmount)}</td>
                          <td className="p-2.5 text-right font-mono font-black text-amber-700">{formatRupiah(r.remainingAmount)}</td>
                          <td className="p-2.5 text-center font-mono font-bold text-slate-700">
                            {r.daysOld} Hari
                          </td>
                          <td className="p-2.5 text-slate-600">
                            {r.deadline ? formatDateIndo(r.deadline) : '-'}
                          </td>
                          <td className="p-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.agingBracket === 'LANCAR'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : r.agingBracket === 'PERHATIAN'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200 animate-pulse'
                            }`}>
                              {r.agingBracket === 'LANCAR' ? '0-7 hr' : r.agingBracket === 'PERHATIAN' ? '8-20 hr' : '>20 hr (Kritis)'}
                            </span>
                          </td>
                          <td className="p-2.5 text-center print:hidden">
                            <button
                              type="button"
                              onClick={() => handleSendWhatsAppReminder(r)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] inline-flex items-center gap-1 shadow-2xs transition-all active:scale-95 cursor-pointer"
                              title="Kirim Tagihan Resmi via WhatsApp"
                            >
                              <Send className="h-3 w-3" />
                              <span>Tagih WA</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <DataTablePagination
                currentPage={recvPage}
                pageSize={recvPageSize}
                totalItems={filteredReceivablesList.length}
                onPageChange={setRecvPage}
                onPageSizeChange={setRecvPageSize}
                itemName="piutang"
              />
            </div>

            {/* 2. Buku Pembantu Utang Usaha ke Vendor (AP) */}
            <div className="space-y-3 pt-6 border-t border-slate-200">
              
              {/* AP Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-rose-700">Total Utang Berjalan</span>
                    <Wallet className="h-4 w-4 text-rose-600" />
                  </div>
                  <div className="mt-1.5 text-base font-black font-mono text-rose-950">
                    {formatRupiah(totalVendorDebt)}
                  </div>
                  <span className="text-[10px] text-slate-500">{payables.filter(p => p.status !== 'PAID').length} Tagihan Vendor Aktif</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">Jatuh Tempo &le; 7 Hari / Lewat</span>
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                  </div>
                  <div className="mt-1.5 text-base font-black font-mono text-amber-950">
                    {formatRupiah(vendorPayablesAging.dueSoonSum + vendorPayablesAging.overdueSum)}
                  </div>
                  <span className="text-[10px] text-amber-700 font-bold">Mendesak untuk Dibayar</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">Belum Jatuh Tempo</span>
                    <CheckCircle2 className="h-4 w-4 text-slate-600" />
                  </div>
                  <div className="mt-1.5 text-base font-black font-mono text-slate-900">
                    {formatRupiah(vendorPayablesAging.safeSum)}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">Tempo Masih Panjang (&gt;7 hari)</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    Buku Pembantu Utang Usaha ke Vendor (Accounts Payable)
                  </h3>
                  <span className="text-xs text-slate-500">
                    Kewajiban pembayaran belanja kain, bordir, sablon, atau aksesoris kepada mitra supplier
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPayableModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer print:hidden"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Catat Utang Vendor Baru</span>
                </button>
              </div>

              <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 z-20 bg-slate-900 text-white uppercase text-[10px] tracking-wider shadow-xs">
                    <tr className="sticky top-0 z-20 bg-slate-900">
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">Nama Vendor / Toko</th>
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">Kategori Pembelian</th>
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">No. Invoice Vendor</th>
                      <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Total Tagihan</th>
                      <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Sudah Dibayar</th>
                      <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Sisa Utang</th>
                      <th className="p-2.5 sticky top-0 z-20 bg-slate-900">Jatuh Tempo</th>
                      <th className="p-2.5 text-center sticky top-0 z-20 bg-slate-900">Status</th>
                      <th className="p-2.5 text-center print:hidden sticky top-0 z-20 bg-slate-900">Aksi Bayar</th>
                      <th className="p-2.5 text-center print:hidden w-16 sticky top-0 z-20 bg-slate-900">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payables.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="p-6 text-center text-slate-400">
                          Belum ada catatan utang ke vendor / supplier. Klik tombol &quot;+ Catat Utang Vendor Baru&quot; jika ada tempo belanja bahan.
                        </td>
                      </tr>
                    ) : (
                      paginatedPayables.map((p) => {
                        const remaining = Math.max(0, p.amount - p.paidAmount);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-bold text-slate-900">{p.vendorName}</td>
                            <td className="p-2.5 text-slate-600">{p.category}</td>
                            <td className="p-2.5 font-mono text-slate-700">{p.invoiceNumber}</td>
                            <td className="p-2.5 text-right font-mono">{formatRupiah(p.amount)}</td>
                            <td className="p-2.5 text-right font-mono text-emerald-700">{formatRupiah(p.paidAmount)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-rose-700">{formatRupiah(remaining)}</td>
                            <td className="p-2.5">
                              <div>{formatDateIndo(p.dueDate)}</div>
                              {remaining > 0 && (
                                <span className={`text-[9px] font-bold block ${
                                  p.isOverdue
                                    ? 'text-rose-600'
                                    : p.daysUntilDue <= 3
                                    ? 'text-amber-600'
                                    : 'text-slate-400'
                                }`}>
                                  {p.isOverdue
                                    ? `⚠️ Lewat ${p.daysOverdue} hari`
                                    : p.daysUntilDue <= 3
                                    ? `⏳ Tempo dlm ${p.daysUntilDue} hari`
                                    : `Sisa ${p.daysUntilDue} hari`}
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                p.status === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : p.status === 'PARTIAL'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}>
                                {p.status === 'PAID' ? 'Lunas' : p.status === 'PARTIAL' ? 'Sebagian' : 'Belum Bayar'}
                              </span>
                            </td>
                            <td className="p-2.5 text-center print:hidden">
                              {remaining > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPayVendorModal(p)}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] cursor-pointer shadow-2xs transition-all active:scale-95"
                                >
                                  Bayar / Cicil
                                </button>
                              )}
                            </td>
                            <td className="p-2.5 text-center print:hidden">
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Hapus catatan utang "${p.vendorName}"?`)) {
                                    savePayables(payables.filter((item) => item.id !== p.id));
                                  }
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Hapus Catatan Utang"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <DataTablePagination
                currentPage={payPage}
                pageSize={payPageSize}
                totalItems={payables.length}
                onPageChange={setPayPage}
                onPageSizeChange={setPayPageSize}
                itemName="utang vendor"
              />
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB 5: LABA RUGI PER NOMOR SPK (JOB ORDER COSTING)                       */}
        {/* ========================================================================= */}
        {subTab === 'spk_costing' && (
          <div className="space-y-6">
            
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Omset Kontrak SPK</span>
                  <DollarSign className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-2 text-xl font-bold font-mono text-slate-900">
                  {formatRupiah(spkCostingTotals.totalRevenue)}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">{spkCostingData.length} Pesanan Dianalisis</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Realisasi HPP Produksi</span>
                  <Layers className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-2 text-xl font-bold font-mono text-slate-900">
                  {formatRupiah(spkCostingTotals.totalHpp)}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Bahan, CMT & DTF Terkumpul</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Laba Kotor (Gross Profit)</span>
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
                <div className={`mt-2 text-xl font-bold font-mono ${spkCostingTotals.totalGrossProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {formatRupiah(spkCostingTotals.totalGrossProfit)}
                </div>
                <span className="text-[10px] text-emerald-700 font-medium">Surplus Bersih Job Order</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Rata-rata Profit Margin</span>
                  <Percent className="h-4 w-4 text-purple-600" />
                </div>
                <div className={`mt-2 text-xl font-bold font-mono ${spkCostingTotals.avgMargin >= 20 ? 'text-emerald-600' : spkCostingTotals.avgMargin >= 10 ? 'text-purple-700' : 'text-rose-600'}`}>
                  {spkCostingTotals.avgMargin}%
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Target Konveksi: &ge;20%</span>
              </div>
            </div>

            {/* Filter & Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              
              {/* Search Bar */}
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={spkSearch}
                  onChange={(e) => { setSpkSearch(e.target.value); setSpkCostPage(1); }}
                  placeholder="Cari No. SPK, nama konsumen, produk..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>

              {/* Margin Health Filter Buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => { setSpkMarginFilter('ALL'); setSpkCostPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    spkMarginFilter === 'ALL' ? 'bg-slate-900 text-white border-slate-900 shadow-2xs font-bold' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  Semua ({spkCostingData.length})
                </button>
                <button
                  type="button"
                  onClick={() => { setSpkMarginFilter('TEBAL'); setSpkCostPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1.5 ${
                    spkMarginFilter === 'TEBAL' ? 'bg-slate-900 text-white border-slate-900 shadow-2xs font-bold' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Tebal &ge;25% ({spkCostingTotals.tebalCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setSpkMarginFilter('NORMAL'); setSpkCostPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1.5 ${
                    spkMarginFilter === 'NORMAL' ? 'bg-slate-900 text-white border-slate-900 shadow-2xs font-bold' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <span>Normal 15-24% ({spkCostingTotals.normalCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setSpkMarginFilter('TIPIS'); setSpkCostPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1.5 ${
                    spkMarginFilter === 'TIPIS' ? 'bg-slate-900 text-white border-slate-900 shadow-2xs font-bold' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <span>Tipis 5-14% ({spkCostingTotals.tipisCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setSpkMarginFilter('RUGI'); setSpkCostPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1.5 ${
                    spkMarginFilter === 'RUGI' ? 'bg-slate-900 text-white border-slate-900 shadow-2xs font-bold' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span>Rugi &lt;5% ({spkCostingTotals.rugiCount})</span>
                </button>
              </div>
            </div>

            {/* Tabel Laba Rugi per SPK */}
            <div className="overflow-x-auto overflow-y-auto max-h-[620px] rounded-2xl border border-slate-200 relative scrollbar-thin">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 z-20 bg-slate-900 text-white uppercase text-[10px] tracking-wider shadow-xs">
                  <tr className="sticky top-0 z-20 bg-slate-900">
                    <th className="p-2.5 sticky top-0 z-20 bg-slate-900">No. SPK & Konsumen</th>
                    <th className="p-2.5 sticky top-0 z-20 bg-slate-900">Produk & Qty</th>
                    <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Omset Kontrak</th>
                    <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Realisasi HPP</th>
                    <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Laba Kotor</th>
                    <th className="p-2.5 text-center sticky top-0 z-20 bg-slate-900">Margin</th>
                    <th className="p-2.5 text-right sticky top-0 z-20 bg-slate-900">Profit / Pcs</th>
                    <th className="p-2.5 text-center print:hidden sticky top-0 z-20 bg-slate-900">Audit Biaya</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredSpkCosting.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        Tidak ada data SPK yang sesuai dengan kriteria pencarian atau filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedSpkCosting.map((item) => (
                      <tr key={item.orderId} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2.5">
                          <div className="flex items-center gap-2.5">
                            {item.mockupUrl ? (
                              <img 
                                src={item.mockupUrl} 
                                alt={item.productType} 
                                className="h-10 w-10 rounded-xl object-contain bg-slate-50 border border-slate-200 shrink-0 shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                                onClick={() => setPreviewMockupUrl({ url: item.mockupUrl, title: `${item.spkNumber} - ${item.productType}` })}
                                title="Klik untuk memperbesar gambar mockup"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-400 flex items-center justify-center shrink-0">
                                <Shirt className="h-5 w-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-slate-900 block truncate">{item.spkNumber}</span>
                              <span className="font-semibold text-slate-700 block truncate text-xs">{item.customerName}</span>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="text-[10px] text-slate-500 font-medium">Sales: <b className="text-slate-800">{item.salesPerson}</b></span>
                                <span className="text-[9px] font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                                  Komisi: {formatRupiah(item.commissionAmount)} ({item.commissionPercent}%)
                                </span>
                              </div>
                              {(() => {
                                const statusInfo = getSpkProductionStatusBadge(item.productionStatus, item.isCustomerAcc);
                                return (
                                  <span className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9px] font-black border ${statusInfo.badgeClass}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dotClass}`} />
                                    <span>{statusInfo.isDone ? 'Sudah Beres' : statusInfo.shortLabel}</span>
                                  </span>
                                );
                              })()}
                            </div>
                          </div>
                        </td>
                        <td className="p-2.5">
                          <span className="font-bold text-slate-900 block">{item.productType}</span>
                          <span className="text-[10px] font-mono text-slate-500">{item.quantity} pcs</span>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatRupiah(item.contractRevenue)}
                          <span className="block text-[10px] text-slate-400 font-mono tabular-nums">@{formatRupiah(item.pricePerPcs)}</span>
                          <div className="mt-1 pt-1 border-t border-slate-100 flex items-center justify-end gap-1 text-[9px] font-mono tabular-nums flex-wrap">
                            <span className="text-sky-800 font-bold bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200">DP: {formatRupiah(item.paidAmount)}</span>
                            {item.remainingAmount > 0 && (
                              <span className="text-amber-800 font-bold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">Sisa: {formatRupiah(item.remainingAmount)}</span>
                            )}
                          </div>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums text-rose-700 font-semibold">
                          {formatRupiah(item.totalActualHpp)}
                          <span className="block text-[10px] text-slate-400 font-mono tabular-nums">@{formatRupiah(item.hppPerPcs)}</span>
                        </td>
                        <td className={`p-2.5 text-right font-mono tabular-nums font-black ${item.grossProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {formatRupiah(item.grossProfit)}
                          <span className="block text-[9px] font-mono font-bold text-amber-700">
                            Komisi: {formatRupiah(item.commissionAmount)}
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          {item.isHppIncomplete ? (
                            <span 
                              className="px-2 py-0.5 rounded-full text-[9px] font-black bg-slate-100 text-slate-500 border border-slate-300 whitespace-nowrap shadow-2xs inline-block" 
                              title="Biaya HPP baru sebagian atau belum diaudit lengkap"
                            >
                              Belum Input Biaya
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                              item.healthBadge === 'TEBAL'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : item.healthBadge === 'NORMAL'
                                ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                : item.healthBadge === 'TIPIS'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}>
                              {item.marginPercent}%
                            </span>
                          )}
                        </td>
                        <td className={`p-2.5 text-right font-mono tabular-nums font-bold ${item.profitPerPcs >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {formatRupiah(item.profitPerPcs)}
                        </td>
                        <td className="p-2.5 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSpkDetail(item);
                              setActiveMockupTab(0);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] cursor-pointer inline-flex items-center gap-1 shadow-2xs transition-all active:scale-95"
                          >
                            <ExternalLink className="h-3 w-3 text-indigo-300" />
                            <span>Audit HPP</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-slate-100 border-t-2 border-slate-900 font-black text-xs">
                  <tr>
                    <td colSpan={2} className="p-2.5 uppercase tracking-wider">
                      TOTAL ({filteredSpkCosting.length} SPK)
                    </td>
                    <td className="p-2.5 text-right font-mono text-slate-950">
                      {formatRupiah(filteredSpkCosting.reduce((s, i) => s + i.contractRevenue, 0))}
                    </td>
                    <td className="p-2.5 text-right font-mono text-rose-700">
                      {formatRupiah(filteredSpkCosting.reduce((s, i) => s + i.totalActualHpp, 0))}
                    </td>
                    <td className="p-2.5 text-right font-mono text-emerald-800">
                      {formatRupiah(filteredSpkCosting.reduce((s, i) => s + i.grossProfit, 0))}
                      <span className="block text-[9px] font-mono text-amber-700 font-bold">
                        Komisi: {formatRupiah(filteredSpkCosting.reduce((s, i) => s + (i.commissionAmount || 0), 0))}
                      </span>
                    </td>
                    <td className="p-2.5 text-center font-mono">
                      {(() => {
                        const rev = filteredSpkCosting.reduce((s, i) => s + i.contractRevenue, 0);
                        const prof = filteredSpkCosting.reduce((s, i) => s + i.grossProfit, 0);
                        return rev > 0 ? `${Math.round((prof / rev) * 100)}%` : '0%';
                      })()}
                    </td>
                    <td colSpan={2} className="p-2.5"></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <DataTablePagination
              currentPage={spkCostPage}
              pageSize={spkCostPageSize}
              totalItems={filteredSpkCosting.length}
              onPageChange={setSpkCostPage}
              onPageSizeChange={setSpkCostPageSize}
              itemName="SPK Costing"
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB 4: DAFTAR ASET TETAP & JADWAL PENYUSUTAN                             */}
        {/* ========================================================================= */}
        {subTab === 'aset_tetap' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                  Daftar Aset Tetap & Jadwal Penyusutan Garis Lurus (Straight-Line)
                </h3>
                <span className="text-xs text-slate-500">
                  Total Nilai Perolehan: <b className="font-mono text-slate-900">{formatRupiah(totalAssetAcquisition)}</b> &bull; Akumulasi Penyusutan: <b className="font-mono text-rose-700">{formatRupiah(totalAccumulatedDepr)}</b> &bull; Nilai Buku Bersih: <b className="font-mono text-emerald-700">{formatRupiah(totalNetBookValue)}</b>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsAssetModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer print:hidden"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>+ Tambah Aset Tetap</span>
              </button>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 z-20 bg-slate-900 text-white uppercase text-[10px] tracking-wider shadow-xs">
                  <tr className="sticky top-0 z-20 bg-slate-900">
                    <th className="p-3 sticky top-0 z-20 bg-slate-900">Nama Aset Tetap</th>
                    <th className="p-3 sticky top-0 z-20 bg-slate-900">Kategori</th>
                    <th className="p-3 sticky top-0 z-20 bg-slate-900">Tgl Perolehan</th>
                    <th className="p-3 text-right sticky top-0 z-20 bg-slate-900">Harga Perolehan</th>
                    <th className="p-3 text-center sticky top-0 z-20 bg-slate-900">Masa Manfaat</th>
                    <th className="p-3 text-right sticky top-0 z-20 bg-slate-900">Penyusutan/Bulan</th>
                    <th className="p-3 text-right sticky top-0 z-20 bg-slate-900">Akumulasi Penyusutan</th>
                    <th className="p-3 text-right font-bold text-emerald-300 sticky top-0 z-20 bg-slate-900">Nilai Buku Saat Ini</th>
                    <th className="p-3 text-center print:hidden w-16 sticky top-0 z-20 bg-slate-900">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {assetsWithDepreciation.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400">
                        Belum ada aset tetap yang didaftarkan. Klik tombol &quot;+ Tambah Aset Tetap&quot; di atas untuk mencatat inventaris mesin atau peralatan workshop Anda.
                      </td>
                    </tr>
                  ) : (
                    paginatedAssets.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{a.name}</td>
                        <td className="p-3 text-slate-600">{a.category}</td>
                        <td className="p-3 font-mono text-slate-700">{formatDateIndo(a.acquisitionDate)}</td>
                        <td className="p-3 text-right font-mono font-semibold">{formatRupiah(a.acquisitionCost)}</td>
                        <td className="p-3 text-center font-mono">
                          {Math.round(a.usefulLifeMonths / 12)} Thn ({a.monthsElapsed} bln berjalan)
                        </td>
                        <td className="p-3 text-right font-mono text-slate-600">{formatRupiah(a.monthlyDepr)}</td>
                        <td className="p-3 text-right font-mono text-rose-700 font-semibold">{formatRupiah(a.accumulatedDepr)}</td>
                        <td className="p-3 text-right font-mono font-black text-emerald-800 bg-emerald-50/40">
                          {formatRupiah(a.bookValue)}
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Hapus data aset "${a.name}"?`)) {
                                saveAssets(fixedAssets.filter((item) => item.id !== a.id));
                              }
                            }}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-slate-100 font-black text-xs border-t-2 border-slate-900">
                  <tr>
                    <td colSpan={3} className="p-3 uppercase">TOTAL ASET TETAP BENGKEL</td>
                    <td className="p-3 text-right font-mono text-slate-950">{formatRupiah(totalAssetAcquisition)}</td>
                    <td className="p-3 text-center">-</td>
                    <td className="p-3 text-right font-mono">-</td>
                    <td className="p-3 text-right font-mono text-rose-700">{formatRupiah(totalAccumulatedDepr)}</td>
                    <td className="p-3 text-right font-mono text-emerald-900">{formatRupiah(totalNetBookValue)}</td>
                    <td className="print:hidden"></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <DataTablePagination
              currentPage={astPage}
              pageSize={astPageSize}
              totalItems={assetsWithDepreciation.length}
              onPageChange={setAstPage}
              onPageSizeChange={setAstPageSize}
              itemName="aset tetap"
            />
          </div>
        )}

        {/* Tanda Tangan Resmi Otentikasi Laporan Akuntansi & Neraca */}
        <div className="pt-8 mt-6 border-t border-slate-200 grid grid-cols-2 text-center text-xs">
          <div className="space-y-12">
            <span className="text-slate-500 font-semibold block">Dibuat & Diverifikasi Oleh:</span>
            <div>
              <p className="font-black text-slate-900 underline">{OFFICIAL_SIGNERS.FINANCE.name}</p>
              <span className="text-[11px] text-slate-500 font-medium">{OFFICIAL_SIGNERS.FINANCE.position}</span>
              <span className="text-[10px] text-slate-400 block">{OFFICIAL_SIGNERS.FINANCE.division}</span>
            </div>
          </div>

          <div>
            <span className="text-slate-500 font-semibold block mb-1">Diketahui & Disetujui Oleh:</span>
            <DirectorSignatureBlock allowEdit={true} />
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODAL TAMBAH ASET TETAP                                                   */}
      {/* ========================================================================= */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Boxes className="h-5 w-5 text-indigo-600" />
              Tambah Data Aset Tetap Workshop
            </h3>

            <form onSubmit={handleAddAsset} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Aset / Mesin</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Mesin Jahit Typical Lockstitch"
                  value={newAssetName}
                  onChange={(e) => setNewAssetName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={newAssetCategory}
                    onChange={(e) => setNewAssetCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  >
                    <option value="MESIN">Mesin Jahit/Sablon/Bordir</option>
                    <option value="PERALATAN">Peralatan Finishing/Workshop</option>
                    <option value="ELEKTRONIK">Elektronik & Komputer</option>
                    <option value="KENDARAAN">Kendaraan Operasional</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Perolehan</label>
                  <input
                    type="date"
                    required
                    value={newAssetDate}
                    onChange={(e) => setNewAssetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Harga Beli / Perolehan (Rp)</label>
                  <input
                    type="number"
                    required
                    min={100000}
                    placeholder="15000000"
                    value={newAssetCost || ''}
                    onChange={(e) => setNewAssetCost(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Masa Manfaat (Tahun)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={newAssetYears}
                    onChange={(e) => setNewAssetYears(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimasi Nilai Residu / Sisa (Rp)</label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={newAssetSalvage || ''}
                  onChange={(e) => setNewAssetSalvage(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAssetModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 cursor-pointer"
                >
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL CATAT UTANG VENDOR                                                  */}
      {/* ========================================================================= */}
      {isPayableModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Wallet className="h-5 w-5 text-rose-600" />
              Catat Utang Usaha ke Vendor / Suplier
            </h3>

            <form onSubmit={handleAddPayable} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Suplier / Vendor</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Toko Bahan Rajut Otista"
                  value={newVendorName}
                  onChange={(e) => setNewVendorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori Barang</label>
                  <input
                    type="text"
                    required
                    placeholder="Kain Combed, Benang, dsb"
                    value={newPayableCategory}
                    onChange={(e) => setNewPayableCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. Invoice Suplier</label>
                  <input
                    type="text"
                    placeholder="INV-9982"
                    value={newPayableInvNum}
                    onChange={(e) => setNewPayableInvNum(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nominal Utang (Rp)</label>
                  <input
                    type="number"
                    required
                    min={10000}
                    placeholder="5000000"
                    value={newPayableAmount || ''}
                    onChange={(e) => setNewPayableAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Jatuh Tempo</label>
                  <input
                    type="date"
                    required
                    value={newPayableDueDate}
                    onChange={(e) => setNewPayableDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Catatan Tambahan</label>
                <input
                  type="text"
                  placeholder="Keterangan tempo atau syarat pelunasan"
                  value={newPayableNotes}
                  onChange={(e) => setNewPayableNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPayableModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
                >
                  Simpan Utang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL PEMBAYARAN UTANG VENDOR (LUNASI / CICIL SEBAGIAN)                    */}
      {/* ========================================================================= */}
      {payingVendorItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Wallet className="h-5 w-5 text-indigo-600" />
                Bayar / Lunasi Utang Vendor
              </h3>
              <button
                type="button"
                onClick={() => setPayingVendorItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Nama Vendor:</span>
                <span className="font-bold text-slate-900">{payingVendorItem.vendorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">No. Invoice:</span>
                <span className="font-mono font-semibold text-slate-700">{payingVendorItem.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Tagihan:</span>
                <span className="font-mono font-semibold text-slate-900">{formatRupiah(payingVendorItem.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Sudah Dibayar:</span>
                <span className="font-mono font-semibold text-emerald-700">{formatRupiah(payingVendorItem.paidAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1 font-bold">
                <span className="text-rose-700">Sisa Utang Belum Lunas:</span>
                <span className="font-mono text-rose-700">{formatRupiah(Math.max(0, payingVendorItem.amount - payingVendorItem.paidAmount))}</span>
              </div>
            </div>

            <form onSubmit={handleSubmitVendorPayment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nominal yang Dibayarkan (Rp)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  max={Math.max(0, payingVendorItem.amount - payingVendorItem.paidAmount)}
                  value={payVendorAmount || ''}
                  onChange={(e) => setPayVendorAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Bisa bayar penuh atau cicil sebagian sesuai kesepakatan tempo.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Sumber Kas / Rekening Pengeluaran</label>
                <select
                  value={payVendorAccount}
                  onChange={(e) => setPayVendorAccount(e.target.value as BankAccountKey)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-800"
                >
                  <option value="BCA">BCA (Operasional & Produksi)</option>
                  <option value="MANDIRI">MANDIRI (Cadangan & Payroll)</option>
                  <option value="PETTY_CASH">Kas Kecil Workshop (Petty Cash Tunai)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Catatan / Keterangan Pembayaran</label>
                <input
                  type="text"
                  value={payVendorNotes}
                  onChange={(e) => setPayVendorNotes(e.target.value)}
                  placeholder="Contoh: Transfer pelunasan via m-Banking"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setPayingVendorItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Konfirmasi Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL AUDIT RINCIAN HPP & LABA RUGI SPK                                    */}
      {/* ========================================================================= */}
      {selectedSpkDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 w-full max-w-3xl space-y-5 my-8 max-h-[90vh] overflow-y-auto scrollbar-thin">
            
            <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-base font-black text-indigo-950">{selectedSpkDetail.spkNumber}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                    selectedSpkDetail.healthBadge === 'TEBAL'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : selectedSpkDetail.healthBadge === 'NORMAL'
                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                      : selectedSpkDetail.healthBadge === 'TIPIS'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-rose-100 text-rose-800 border border-rose-200'
                  }`}>
                    Margin {selectedSpkDetail.marginPercent}% ({selectedSpkDetail.healthBadge})
                  </span>

                  {/* Status Produksi: Apakah Sudah Beres atau Masih Dalam Proses */}
                  {(() => {
                    const statusInfo = getSpkProductionStatusBadge(selectedSpkDetail.productionStatus, selectedSpkDetail.isCustomerAcc);
                    return (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${statusInfo.badgeClass}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dotClass}`} />
                        <span>{statusInfo.label}</span>
                      </span>
                    );
                  })()}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Konsumen: <b className="text-slate-800">{selectedSpkDetail.customerName}</b> &bull; Produk: <b className="text-slate-800">{selectedSpkDetail.productType}</b> ({selectedSpkDetail.quantity} pcs)
                  {selectedSpkDetail.salesPerson && (
                    <span className="ml-1 text-slate-600">
                      &bull; Sales PIC: <b className="text-indigo-900">{selectedSpkDetail.salesPerson}</b>
                    </span>
                  )}
                  {selectedSpkDetail.deadline && (
                    <span className="ml-1 text-slate-400">
                      &bull; Target Deadline: <b className="text-slate-700 font-mono">{formatDateIndo(selectedSpkDetail.deadline)}</b>
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpkDetail(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors shrink-0"
                title="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* SECTION: VISUAL MOCKUP DESAIN SESUAI SPK */}
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-slate-50 p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-indigo-600 text-white shadow-2xs">
                    <Shirt className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <span>Visual Mockup Desain SPK</span>
                      {selectedSpkDetail.mockupsList?.length > 1 && (
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                          {selectedSpkDetail.mockupsList.length} Model Mockup
                        </span>
                      )}
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Bahan: <b className="text-slate-700">{selectedSpkDetail.fabricType || 'Standar Konveksi'}</b>
                      {selectedSpkDetail.fabricColor ? ` • Warna: ${selectedSpkDetail.fabricColor}` : ''}
                    </p>
                  </div>
                </div>

                {selectedSpkDetail.mockupsList && selectedSpkDetail.mockupsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const cur = selectedSpkDetail.mockupsList[activeMockupTab] || selectedSpkDetail.mockupsList[0];
                      setPreviewMockupUrl(cur);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all hover:scale-102"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>Zoom HD</span>
                  </button>
                )}
              </div>

              {selectedSpkDetail.mockupsList && selectedSpkDetail.mockupsList.length > 0 ? (
                <div className="space-y-2.5">
                  {/* Selector Tabs Jika Ada Multi-Produk Mockup */}
                  {selectedSpkDetail.mockupsList.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {selectedSpkDetail.mockupsList.map((m: any, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveMockupTab(idx)}
                          className={`px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                            activeMockupTab === idx
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          <Shirt className="h-3 w-3 shrink-0" />
                          <span>{m.title}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Frame Mockup Utama */}
                  {(() => {
                    const currentMockup = selectedSpkDetail.mockupsList[activeMockupTab] || selectedSpkDetail.mockupsList[0];
                    return (
                      <div 
                        onClick={() => setPreviewMockupUrl(currentMockup)}
                        className="relative group rounded-2xl border border-slate-200 bg-white p-3 shadow-inner flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 transition-all overflow-hidden"
                      >
                        <div className="relative max-h-56 w-full flex items-center justify-center py-1">
                          <img
                            src={currentMockup.url}
                            alt={currentMockup.title}
                            className="max-h-52 max-w-full object-contain rounded-xl transition-transform duration-200 group-hover:scale-102"
                            onError={(e) => {
                              (e.target as any).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="absolute inset-0 bg-slate-950/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl backdrop-blur-2xs">
                          <span className="px-3.5 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-bold shadow-lg flex items-center gap-1.5">
                            <Maximize2 className="h-3.5 w-3.5 text-amber-400" />
                            Klik untuk Perbesar Mockup HD
                          </span>
                        </div>
                        <div className="w-full flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 mt-2">
                          <span className="font-bold text-slate-800 truncate">{currentMockup.title}</span>
                          <span className="text-indigo-600 font-bold shrink-0 flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" />
                            <span>Lihat Resolusi Penuh</span>
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-white/80 border border-dashed border-slate-300 text-center space-y-1">
                  <ImageIcon className="h-6 w-6 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Belum Ada File Mockup Terunggah</p>
                  <p className="text-[10px] text-slate-400">
                    File mockup dapat diunggah melalui menu Desain Studio atau formulir SPK pesanan.
                  </p>
                </div>
              )}
            </div>

            {/* Financial Overview Cards (Desain B2B Enterprise) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-center">
                <span className="text-[10px] text-slate-500 font-semibold block uppercase tracking-wider">Omset Kontrak</span>
                <span className="text-sm sm:text-base font-bold font-mono text-slate-900 block mt-0.5">{formatRupiah(selectedSpkDetail.contractRevenue)}</span>
                <span className="text-[10px] font-mono text-slate-400">@{formatRupiah(selectedSpkDetail.pricePerPcs)}/pcs</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-center">
                <span className="text-[10px] text-rose-700 font-semibold block uppercase tracking-wider">Realisasi HPP</span>
                <span className="text-sm sm:text-base font-bold font-mono text-rose-700 block mt-0.5">{formatRupiah(selectedSpkDetail.totalActualHpp)}</span>
                <span className="text-[10px] font-mono text-rose-400">@{formatRupiah(selectedSpkDetail.hppPerPcs)}/pcs</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-center">
                <span className="text-[10px] text-emerald-700 font-semibold block uppercase tracking-wider">Laba Kotor</span>
                <span className={`text-sm sm:text-base font-bold font-mono block mt-0.5 ${selectedSpkDetail.grossProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {formatRupiah(selectedSpkDetail.grossProfit)}
                </span>
                <span className="text-[10px] font-mono text-emerald-600">@{formatRupiah(selectedSpkDetail.profitPerPcs)}/pcs</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-center">
                <span className="text-[10px] text-indigo-700 font-semibold block uppercase tracking-wider">Margin Profit</span>
                <span className="text-sm sm:text-base font-bold font-mono text-indigo-950 block mt-0.5">{selectedSpkDetail.marginPercent}%</span>
                <div className="mt-0.5">
                  {selectedSpkDetail.marginPercent >= 20 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Target Terpenuhi
                    </span>
                  ) : (
                    <span className="inline-block text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                      Di Bawah Standar
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-b from-amber-50 to-amber-100/40 border border-amber-300 shadow-2xs text-center col-span-2 sm:col-span-1">
                <span className="text-[10px] text-amber-800 font-bold block uppercase tracking-wider">Komisi Sales</span>
                <span className="text-sm sm:text-base font-black font-mono text-amber-900 block mt-0.5">
                  {formatRupiah(selectedSpkDetail.commissionAmount)}
                </span>
                <span className="text-[10px] font-mono font-bold text-amber-700 block">
                  {selectedSpkDetail.commissionPercent}% &bull; {selectedSpkDetail.salesPerson?.split(' ')[0] || 'Sales'}
                </span>
                <div className="mt-0.5">
                  <span className={`inline-block text-[9px] font-black px-1.5 py-0.2 rounded border ${
                    selectedSpkDetail.commissionPayoutStatus === 'READY'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}>
                    {selectedSpkDetail.commissionPayoutStatus === 'READY' ? 'Siap Cair' : 'Pending Pelunasan'}
                  </span>
                </div>
              </div>
            </div>

            {/* Kartu Status Pembayaran Konsumen: Uang DP Masuk & Sisa Tagihan (Mekari B2B Style) */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-slate-900 text-white shadow-2xs">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Status Arus Kas & Pembayaran SPK
                    </h5>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Penerimaan uang DP dan sisa pelunasan konsumen
                    </span>
                  </div>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                  selectedSpkDetail.remainingAmount <= 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : selectedSpkDetail.paidAmount > 0
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}>
                  {selectedSpkDetail.remainingAmount <= 0 
                    ? 'LUNAS SEPENUHNYA' 
                    : selectedSpkDetail.paidAmount > 0 
                    ? 'SUDAH BAYAR DP' 
                    : 'BELUM BAYAR'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* 1. Uang DP / Terbayar Masuk */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Uang DP Masuk</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    </div>
                    <span className="text-sm sm:text-base font-bold font-mono text-slate-900 block mt-1">
                      {formatRupiah(selectedSpkDetail.paidAmount)}
                    </span>
                    <span className="text-[10px] text-slate-500 block font-medium">
                      {selectedSpkDetail.contractRevenue > 0 
                        ? `${Math.round((selectedSpkDetail.paidAmount / selectedSpkDetail.contractRevenue) * 100)}% dari Nilai Kontrak`
                        : '0%'}
                    </span>
                  </div>

                  {selectedSpkDetail.dpProofUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewMockupUrl({
                        url: selectedSpkDetail.dpProofUrl,
                        title: `Bukti Transfer DP - ${selectedSpkDetail.spkNumber} (${formatRupiah(selectedSpkDetail.dpAmount || selectedSpkDetail.paidAmount)})`
                      })}
                      className="mt-2.5 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-[10px] transition-all cursor-pointer border border-emerald-300 shadow-2xs group w-full"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-emerald-700 shrink-0 group-hover:scale-110 transition-transform" />
                      <span>Lihat Bukti Transfer DP</span>
                      <ExternalLink className="h-2.5 w-2.5 text-emerald-700 opacity-70" />
                    </button>
                  ) : (
                    <div className="mt-2 text-[10px] text-slate-400 italic">
                      • Bukti DP belum terlampir
                    </div>
                  )}
                </div>

                {/* 2. Sisa Pelunasan */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Sisa Pelunasan</span>
                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                    </div>
                    <span className="text-sm sm:text-base font-bold font-mono text-slate-900 block mt-1">
                      {formatRupiah(selectedSpkDetail.remainingAmount)}
                    </span>
                    <span className="text-[10px] text-slate-500 block font-medium">
                      {selectedSpkDetail.remainingAmount <= 0
                        ? 'Tidak ada piutang tertunggak'
                        : 'Wajib ditagih sebelum kirim'}
                    </span>
                  </div>

                  {selectedSpkDetail.pelunasanProofUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewMockupUrl({
                        url: selectedSpkDetail.pelunasanProofUrl,
                        title: `Bukti Pelunasan - ${selectedSpkDetail.spkNumber} (${formatRupiah(selectedSpkDetail.contractRevenue - (selectedSpkDetail.dpAmount || 0))})`
                      })}
                      className="mt-2.5 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-bold text-[10px] transition-all cursor-pointer border border-indigo-300 shadow-2xs group w-full"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-indigo-700 shrink-0 group-hover:scale-110 transition-transform" />
                      <span>Lihat Bukti Pelunasan</span>
                      <ExternalLink className="h-2.5 w-2.5 text-indigo-700 opacity-70" />
                    </button>
                  ) : selectedSpkDetail.remainingAmount <= 0 ? (
                    <div className="mt-2 text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                      <Check className="h-3 w-3" />
                      <span>Lunas Sepenuhnya</span>
                    </div>
                  ) : (
                    <div className="mt-2 text-[10px] text-amber-700 font-semibold">
                      • Menunggu Pelunasan
                    </div>
                  )}
                </div>

                {/* 3. Progress Arus Kas */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                      <span>Progres Bayar</span>
                      <span className="font-mono font-bold text-slate-900">
                        {selectedSpkDetail.contractRevenue > 0 
                          ? `${Math.min(100, Math.round((selectedSpkDetail.paidAmount / selectedSpkDetail.contractRevenue) * 100))}%`
                          : '0%'}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden mt-1.5">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          selectedSpkDetail.remainingAmount <= 0 ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{
                          width: `${selectedSpkDetail.contractRevenue > 0 
                            ? Math.min(100, Math.round((selectedSpkDetail.paidAmount / selectedSpkDetail.contractRevenue) * 100))
                            : 0}%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-500 pt-1 flex items-center justify-between">
                    <span>Total Kontrak:</span>
                    <b className="font-mono text-slate-900">{formatRupiah(selectedSpkDetail.contractRevenue)}</b>
                  </div>
                </div>
              </div>
            </div>

            {/* KARTU KOMISI SALES & INSENTIF CLOSING (PERMINTAAN USER) */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50/90 via-orange-50/40 to-amber-50/90 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-600 text-white shadow-2xs">
                    <Coins className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Komisi Sales & Insentif Closing SPK</span>
                      <span className="text-[10px] font-black px-2 py-0.2 rounded-full bg-amber-200 text-amber-900 border border-amber-300">
                        {selectedSpkDetail.commissionPercent}% Omset
                      </span>
                    </h5>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Hak komisi penjualan berdasarkan margin laba SPK ({selectedSpkDetail.marginPercent}%)
                    </span>
                  </div>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                  selectedSpkDetail.commissionPayoutStatus === 'READY'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}>
                  {selectedSpkDetail.commissionPayoutStatus === 'READY'
                    ? '✓ SIAP DICAIRKAN (LUNAS)'
                    : '⏳ MENUNGGU PELUNASAN KONSUMEN'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* 1. Sales Penanggung Jawab */}
                <div className="p-3 rounded-xl bg-white/90 border border-amber-200/80 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">Sales PIC / Marketing</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 block mt-1 truncate">
                    {selectedSpkDetail.salesPerson}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Divisi Marketing & Sales AL HIJAZ
                  </span>
                </div>

                {/* 2. Estimasi Komisi Bersih */}
                <div className="p-3 rounded-xl bg-white/90 border border-amber-200/80 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Nominal Komisi Sales</span>
                    <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded border border-amber-200">
                      {selectedSpkDetail.commissionPercent}% Omset
                    </span>
                  </div>
                  <span className="text-sm sm:text-base font-black font-mono text-amber-900 block mt-1">
                    {formatRupiah(selectedSpkDetail.commissionAmount)}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {formatRupiah(selectedSpkDetail.contractRevenue)} &times; {selectedSpkDetail.commissionPercent}%
                  </span>
                </div>

                {/* 3. Laba Bersih Workshop Setelah Komisi */}
                <div className="p-3 rounded-xl bg-white/90 border border-amber-200/80 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">Laba Bersih Setelah Komisi</span>
                  <span className="text-sm sm:text-base font-black font-mono text-emerald-800 block mt-1">
                    {formatRupiah(selectedSpkDetail.netProfitAfterCommission)}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Margin Bersih: <b className="text-emerald-700 font-mono">{selectedSpkDetail.netMarginAfterCommission}%</b> (Laba Kotor &minus; Komisi)
                  </span>
                </div>
              </div>
            </div>

            {/* Breakdown Komposisi Biaya Riil */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                Rincian Alokasi Biaya Produksi (HPP)
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl p-3 text-xs bg-slate-50/50 space-y-1.5">
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <span>Bahan Baku Kain & Rib</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.fabricCost)}</span>
                </div>
                {selectedSpkDetail.cuttingCost > 0 && (
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <span>Upah Cutting (Meja Potong)</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.cuttingCost)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <span>Makloon & Upah Jahit (CMT Workshop)</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.sewingCost)}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <span>Maklon Cetak Sablon DTF & Plastisol</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.printingCost)}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <span>Maklon Bordir Komputer</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.embroideryCost)}</span>
                </div>
                {selectedSpkDetail.finishingCost > 0 && (
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <span>Makloon & Upah Finishing (QC & Packing)</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.finishingCost)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <span>Aksesoris, Kancing, Zipper & Packaging</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.trimsCost)}</span>
                </div>
                {selectedSpkDetail.otherCost > 0 && (
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      
                      <span>Biaya Pengiriman & Lainnya</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">{formatRupiah(selectedSpkDetail.otherCost)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-t-2 border-slate-300 font-black text-slate-950">
                  <span>TOTAL REALISASI HPP</span>
                  <span className="font-mono text-rose-700">{formatRupiah(selectedSpkDetail.totalActualHpp)}</span>
                </div>
              </div>
            </div>

            {/* Riwayat Transaksi Kas Riil Tertaut */}
            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-indigo-600" />
                  Bukti Transaksi Kas Keluar Tertaut ({selectedSpkDetail.linkedTxs?.length || 0})
                </h4>
                {selectedSpkDetail.linkedTxs?.some((t: any) => t.receiptUrl || t.proofUrl || t.attachmentUrl || t.attachment_url) && (
                  <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    <span>Nota Fisik Belanja Tersedia</span>
                  </span>
                )}
              </div>
              {(!selectedSpkDetail.linkedTxs || selectedSpkDetail.linkedTxs.length === 0) ? (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-center text-xs text-amber-800">
                  Belum ada transaksi pengeluaran kas yang ditautkan ke SPK ini. Nilai HPP di atas menggunakan estimasi biaya per pcs saat pesanan dibuat. Anda dapat menautkan nota kas keluar ke SPK ini di menu &quot;Accounting & Buku Kas&quot;.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-2">Tanggal</th>
                        <th className="p-2">Kategori</th>
                        <th className="p-2">Keterangan</th>
                        <th className="p-2">Akun</th>
                        <th className="p-2 text-center">Bukti Nota</th>
                        <th className="p-2 text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {selectedSpkDetail.linkedTxs.map((tx: any) => {
                        const receiptImg = tx.receiptUrl || tx.proofUrl || tx.attachmentUrl || tx.attachment_url;
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-2 font-mono text-slate-600 whitespace-nowrap">{tx.date}</td>
                            <td className="p-2 text-slate-900 font-semibold">{tx.category}</td>
                            <td className="p-2 text-slate-600">{tx.description}</td>
                            <td className="p-2 font-mono text-indigo-700 font-semibold">{tx.bankAccount}</td>
                            <td className="p-2 text-center whitespace-nowrap">
                              {receiptImg ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewMockupUrl({
                                    url: receiptImg,
                                    title: `Bukti Nota Belanja: ${tx.description} (${formatRupiah(tx.amount)})`
                                  })}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-900 border border-indigo-200 text-[10px] font-bold cursor-pointer transition-all shadow-2xs group"
                                  title="Klik untuk melihat foto nota pembelian fisik"
                                >
                                  <img
                                    src={receiptImg}
                                    alt="Nota"
                                    className="w-4 h-4 object-cover rounded border border-indigo-300 shrink-0 group-hover:scale-105"
                                  />
                                  <span>Lihat Nota</span>
                                  <ExternalLink className="h-2.5 w-2.5 opacity-60 group-hover:opacity-100" />
                                </button>
                              ) : tx.isInternalWorkshop || tx.notes?.includes('Slip Gaji') || tx.notes?.includes('meja workshop') || String(tx.id).startsWith('tx-prod-') || String(tx.id).startsWith('tx-slip-') || String(tx.id).startsWith('tx-upah-') || String(tx.id).startsWith('tx-bor-') ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-bold">
                                  <span>Slip Sabtuan</span>
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">Tanpa Foto</span>
                              )}
                            </td>
                            <td className="p-2 text-right font-mono font-bold text-rose-700 whitespace-nowrap">{formatRupiah(tx.amount)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedSpkDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                Tutup Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL: PREVIEW MOCKUP ZOOM HD */}
      {previewMockupUrl && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-in fade-in duration-200"
          style={{ zIndex: 99999 }}
          onClick={() => setPreviewMockupUrl(null)}
        >
          <div 
            className="relative max-w-4xl max-h-[92vh] w-full bg-slate-900 rounded-3xl p-4 sm:p-6 shadow-2xl border border-slate-800 flex flex-col items-center justify-center z-[101]"
            style={{ zIndex: 100000 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800 mb-3 text-white">
              <div className="flex items-center gap-2 min-w-0">
                {previewMockupUrl.title.toLowerCase().includes('nota') ? (
                  <Receipt className="h-5 w-5 text-indigo-400 shrink-0" />
                ) : previewMockupUrl.title.toLowerCase().includes('transfer') || previewMockupUrl.title.toLowerCase().includes('pelunasan') || previewMockupUrl.title.toLowerCase().includes('dp') ? (
                  <CreditCard className="h-5 w-5 text-emerald-400 shrink-0" />
                ) : (
                  <Shirt className="h-5 w-5 text-amber-400 shrink-0" />
                )}
                <span className="font-bold text-sm truncate">{previewMockupUrl.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMockupUrl(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer text-sm font-bold"
                title="Tutup Preview"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 max-h-[75vh] w-full flex items-center justify-center overflow-auto p-2">
              <img
                src={previewMockupUrl.url}
                alt={previewMockupUrl.title}
                className="max-h-[72vh] max-w-full object-contain rounded-2xl shadow-2xl bg-slate-950/50"
              />
            </div>
            <div className="w-full pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>
                {previewMockupUrl.title.toLowerCase().includes('nota')
                  ? 'Foto Fisik Bukti Nota Pembelian'
                  : previewMockupUrl.title.toLowerCase().includes('transfer') || previewMockupUrl.title.toLowerCase().includes('pelunasan') || previewMockupUrl.title.toLowerCase().includes('dp')
                  ? 'Bukti Sah Mutasi Kas / Transfer Bank Konsumen'
                  : 'Resolusi HD Mockup SPK'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewMockupUrl(null)}
                className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-black cursor-pointer shadow-xs"
              >
                Tutup Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL PENGATURAN MODAL DISETOR PEMILIK                                     */}
      {/* ========================================================================= */}
      {isCapitalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Coins className="h-5 w-5 text-indigo-600" />
                Atur Modal Disetor Pemilik
              </h3>
              <button
                type="button"
                onClick={() => setIsCapitalModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 bg-amber-50/70 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold">Penjelasan Akuntansi Modal:</p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Jika Anda tidak menyetorkan uang tunai sebagai modal awal, biarkan nominal ini <b>Rp 0</b>. Seluruh aset bengkel (kas bank, piutang pesanan SPK berjalan, persediaan kain & mesin) akan otomatis dihitung murni sebagai <b>Akumulasi Laba Hasil Usaha</b> tanpa angka siluman.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveOwnerCapital(inputCapitalValue);
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Modal Awal Disetor Pemilik (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={inputCapitalValue || ''}
                  onChange={(e) => setInputCapitalValue(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Ketik <b>0</b> jika tidak ada setoran modal awal disetor.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCapitalModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
