'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Package,
  Truck,
  Boxes,
  QrCode,
  Calculator,
  Printer,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Search,
  Filter,
  Check,
  AlertTriangle,
  ExternalLink,
  MessageSquare,
  FileText,
  Scan,
  Compass,
  Handshake,
  Tag,
  Camera,
  ShoppingBag,
  Coins,
  Flame,
  Eye,
  EyeOff,
  Plus,
  Image as ImageIcon,
  X,
  UserCheck,
  ThumbsUp,
  ThumbsDown,
  Trash2,
  Shirt,
  Receipt,
  DollarSign,
  Edit2,
  AlertCircle,
  RefreshCw,
  Upload,
  Building2,
  ShieldCheck,
  CheckCheck,
  Calendar
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage } from '@/lib/types';
import { formatRupiah } from '@/lib/utils';
import { PurchasingMaterialModal } from '@/components/inventory/PurchasingMaterialModal';
import {
  calculatePurchasingBonusSummary,
  getPressRecords,
  savePressRecord,
  approvePressRecord,
  rejectPressRecord,
  deletePressRecord,
  PRESS_RATES,
  PressCategoryType,
  PressTaskRecord
} from '@/lib/pressBonusService';

export function isPurchasingTransaction(tx: any): boolean {
  if (!tx || tx.type !== 'EXPENSE') return false;

  const role = String(tx.operatorRole || '').toLowerCase().trim();
  const opName = String(tx.operatorName || '').toLowerCase().trim();
  const txId = String(tx.id || '').toLowerCase().trim();
  const cat = String(tx.category || '').toLowerCase().trim();
  const desc = String(tx.description || '').toLowerCase().trim();

  // 1. FILTER PRIVASI MANAJEMEN: Tolak klaim reimburse staf, HPP costing otomatis, DP order, dan pelunasan piutang
  if (
    txId.startsWith('tx-rmb-') ||
    txId.startsWith('tx-hpp-') ||
    txId.startsWith('tx-cost-') ||
    txId.startsWith('tx-dp-') ||
    txId.startsWith('tx-pelunasan-')
  ) {
    return false;
  }

  // 2. FILTER RAHASIA PERUSAHAAN (MUTLAK DISEMBUNYIKAN DARI PURCHASING):
  // Upah penjahit, gaji staf, beban sewa, listrik/internet, makloon/CMT, dividen, pajak, kasbon
  const confidentialKeywords = [
    'gaji',
    'payroll',
    'thr',
    'dividen',
    'profit sharing',
    'sewa kantor',
    'sewa workshop',
    'sewa',
    'pajak',
    'bunga bank',
    'administrasi bank',
    'listrik',
    'wifi',
    'internet',
    'upah',
    'borongan',
    'makloon',
    'maklon',
    'cmt',
    'subkontrak',
    'kasbon',
  ];
  if (confidentialKeywords.some((k) => cat.includes(k) || desc.includes(k))) {
    return false;
  }

  // 3. JIKA SUDAH JELAS MERUPAKAN TRANSAKSI PURCHASING DARI ROLE / ID
  if (role === 'purchasing' || role === 'shipping' || role === 'logistik') {
    return true;
  }
  if (opName.includes('faisal') || opName.includes('purchasing') || opName.includes('logistik')) {
    return true;
  }
  if (txId.startsWith('tx-purchasing-') || txId.startsWith('tx-mat-')) {
    return true;
  }

  // 4. FILTER KATEGORI KHUSUS BELANJA OPERASIONAL PURCHASING & LOGISTIK:
  // Bahan baku kain, aksesoris/kancing/benang, bensin/transport/kargo/ongkir, packing/lakban
  const allowedCategories = [
    'bahan baku',
    'kain',
    'rib',
    'aksesoris',
    'kancing',
    'resleting',
    'benang',
    'bensin',
    'transport',
    'ekspedisi',
    'kargo',
    'ongkir',
    'packing',
    'lakban',
    'gudang',
    'pengadaan',
  ];
  if (allowedCategories.some((k) => cat.includes(k))) {
    return true;
  }

  // 5. PENCOCOKAN DESKRIPSI BARANG BELANJA BAHAN (Untuk Nota Hasil AI Scan OCR & Bon Fisik)
  const allowedDescKeywords = [
    'belanja bahan',
    'pembelian kain',
    'bahan utama',
    'puring',
    'kancing',
    'resleting',
    'busa',
    'bbm',
    'bensin',
    'ongkir',
    'lalamove',
    'plastik opp',
    'lakban',
    'benang',
    'tamim',
    'otista'
  ];
  if (allowedDescKeywords.some((k) => desc.includes(k))) {
    return true;
  }

  return false;
}

export type PurchasingTimeFilterPreset = 'THIS_MONTH' | 'LAST_MONTH' | 'TODAY' | 'ALL' | 'CUSTOM';

export function matchesPurchasingTimeFilter(
  txDate: string | undefined,
  filter: PurchasingTimeFilterPreset,
  customStart?: string,
  customEnd?: string
): boolean {
  if (filter === 'ALL') return true;
  if (!txDate) return false;

  const cleanDate = String(txDate).trim().split('T')[0];
  if (!cleanDate) return false;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based: 0 = Jan, 10 = Nov
  const date = now.getDate();

  const todayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
  const thisMonthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  const lastMonthNum = month === 0 ? 12 : month;
  const lastMonthYear = month === 0 ? year - 1 : year;
  const lastMonthStr = `${lastMonthYear}-${String(lastMonthNum).padStart(2, '0')}`;

  switch (filter) {
    case 'TODAY':
      return cleanDate === todayStr;
    case 'THIS_MONTH':
      return cleanDate.startsWith(thisMonthStr);
    case 'LAST_MONTH':
      return cleanDate.startsWith(lastMonthStr);
    case 'CUSTOM': {
      if (customStart && cleanDate < customStart) return false;
      if (customEnd && cleanDate > customEnd) return false;
      return true;
    }
    default:
      return true;
  }
}

interface PurchasingShippingDedicatedDashboardProps {
  orders: MockOrder[];
  onAdvanceRelay: (
    orderId: string, 
    nextStage: WorkflowStage, 
    notice?: string, 
    photos?: any[], 
    additionalUpdates?: Partial<MockOrder>
  ) => void;
  onViewSpk: (order: MockOrder) => void;
  onOpenBarcodeScanner?: (orderId?: string) => void;
  onOpenFabricCalc?: () => void;
  onOpenShippingLabel?: (order?: MockOrder) => void;
  onOpenSuratJalan?: (order?: MockOrder) => void;
  onOpenRelayPipeline?: () => void;
  onOpenReceiptOcr?: (prefill?: { orderId?: string; spkNumber?: string }) => void;
  onTabChange?: (tab: any) => void;
  currentRole?: string;
  transactions?: any[];
  onAddTransaction?: (tx: any) => void;
  onUpdateTransaction?: (tx: any) => void;
  onDeleteTransaction?: (txId: string) => void;
  initialMainTab?: 'OPERASIONAL' | 'EXPENSES' | 'PRESS_BONUS';
  activeDashboardTab?: string;
}

export const PurchasingShippingDedicatedDashboard: React.FC<PurchasingShippingDedicatedDashboardProps> = ({
  orders,
  onAdvanceRelay,
  onViewSpk,
  onOpenBarcodeScanner,
  onOpenFabricCalc,
  onOpenShippingLabel,
  onOpenSuratJalan,
  onOpenRelayPipeline,
  onOpenReceiptOcr,
  onTabChange,
  currentRole = 'purchasing',
  transactions = [],
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  initialMainTab,
  activeDashboardTab,
}) => {
  // Navigasi Utama Tab Divisi Purchasing
  const [mainNavTab, setMainNavTab] = useState<'OPERASIONAL' | 'EXPENSES' | 'PRESS_BONUS'>(
    initialMainTab || (activeDashboardTab === 'purchasing_expenses' ? 'EXPENSES' : 'OPERASIONAL')
  );

  useEffect(() => {
    if (activeDashboardTab === 'purchasing_expenses' || initialMainTab === 'EXPENSES') {
      setMainNavTab('EXPENSES');
    }
  }, [activeDashboardTab, initialMainTab]);

  const [activeTab, setActiveTab] = useState<'ALL' | 'PURCHASING' | 'SHIPPING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [resiInputs, setResiInputs] = useState<{ [orderId: string]: string }>({});
  const [courierInputs, setCourierInputs] = useState<{ [orderId: string]: string }>({});
  const [isSavingResi, setIsSavingResi] = useState<{ [orderId: string]: boolean }>({});
  const [isPurchasingModalOpen, setIsPurchasingModalOpen] = useState(false);
  const [selectedPurchasingOrder, setSelectedPurchasingOrder] = useState<MockOrder | null>(null);

  // ==================== STATE BONUS HEAT PRESS & LEMBUR ====================
  const [pressRecords, setPressRecords] = useState<PressTaskRecord[]>(() => getPressRecords());
  const [pressFilterTab, setPressFilterTab] = useState<'ALL' | 'PENDING_ACC' | 'APPROVED' | 'REJECTED'>('ALL');
  const [pressSearchQuery, setPressSearchQuery] = useState('');

  // Mode Privasi untuk Sensor Nominal
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('armey_purchasing_bonus_privacy') === 'true';
    }
    return false;
  });

  const togglePrivacyMode = () => {
    setIsPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('armey_purchasing_bonus_privacy', String(next));
      } catch {}
      return next;
    });
  };

  const formatPrivateBonus = (amount: number) => {
    if (isPrivacyMode) return 'Rp ••••••••';
    return formatRupiah(amount);
  };

  // Sinkronisasi realtime catatan press
  useEffect(() => {
    const handleSync = () => {
      setPressRecords(getPressRecords());
    };
    window.addEventListener('armey_press_bonus_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('armey_press_bonus_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const pressSummary = useMemo(() => {
    return calculatePurchasingBonusSummary('Faisal Akbar', 'THIS_MONTH');
  }, [pressRecords]);

  // Modal Input Catat Press Baru
  const [isNewPressModalOpen, setIsNewPressModalOpen] = useState(false);
  const [newPressSpk, setNewPressSpk] = useState('');
  const [newPressCustomer, setNewPressCustomer] = useState('');
  const [newPressCategory, setNewPressCategory] = useState<PressCategoryType>('KAOS');
  const [newPressQty, setNewPressQty] = useState<number>(1);
  const [newPressIsOvertime, setNewPressIsOvertime] = useState(false);
  const [newPressOvertimeHours, setNewPressOvertimeHours] = useState<number>(1);
  const [newPressNotes, setNewPressNotes] = useState('');
  const [newPressPhoto, setNewPressPhoto] = useState<string>('');

  // Modal Lihat Bukti Foto & ACC
  const [selectedProofRecord, setSelectedProofRecord] = useState<PressTaskRecord | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPressPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSavePressRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPressQty || newPressQty <= 0) {
      alert('Mohon masukkan jumlah pcs yang dipress (minimal 1 pcs).');
      return;
    }
    savePressRecord({
      employeeId: 'ARM-EMP-243354',
      employeeName: 'Faisal Akbar',
      spkNumber: newPressSpk.trim() || 'SPK-PRESS-MANUAL',
      customerName: newPressCustomer.trim() || 'Konsumen Workshop',
      category: newPressCategory,
      qty: Number(newPressQty),
      photoProofUrl: newPressPhoto || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&q=80',
      notes: newPressNotes.trim(),
      isOvertime: newPressIsOvertime,
      overtimeHours: newPressIsOvertime ? Number(newPressOvertimeHours || 0) : 0,
    });

    alert('✅ Catatan hasil press berhasil disimpan dan dikirimkan!\n\nStatus saat ini: MENUNGGU ACC ADMIN / OWNER.\nSetelah di-ACC, bonus akan otomatis masuk ke slip gaji & laporan keuangan.');
    setIsNewPressModalOpen(false);
    setNewPressSpk('');
    setNewPressCustomer('');
    setNewPressCategory('KAOS');
    setNewPressQty(1);
    setNewPressIsOvertime(false);
    setNewPressOvertimeHours(1);
    setNewPressNotes('');
    setNewPressPhoto('');
    setPressRecords(getPressRecords());
  };

  const handleApproveRecord = (id: string) => {
    approvePressRecord(id, 'Admin / Owner Workshop');
    setPressRecords(getPressRecords());
    if (selectedProofRecord && selectedProofRecord.id === id) {
      setSelectedProofRecord(null);
    }
    alert('✅ Pengajuan press disetujui (ACC)! Bonus telah cair dan otomatis tersinkron ke slip gaji & jurnal pengeluaran.');
  };

  const handleRejectRecord = (id: string) => {
    const reason = window.prompt('Masukkan alasan penolakan hasil press (misal: foto buram / jumlah tidak sesuai):');
    if (reason === null) return;
    rejectPressRecord(id, reason || 'Bukti foto atau jumlah belum sesuai standar');
    setPressRecords(getPressRecords());
    if (selectedProofRecord && selectedProofRecord.id === id) {
      setSelectedProofRecord(null);
    }
  };

  const handleDeleteRecord = (id: string) => {
    if (window.confirm('Hapus riwayat pengajuan press ini?')) {
      deletePressRecord(id);
      setPressRecords(getPressRecords());
      if (selectedProofRecord && selectedProofRecord.id === id) {
        setSelectedProofRecord(null);
      }
    }
  };

  const filteredPressRecords = useMemo(() => {
    let list = pressRecords;
    if (pressFilterTab === 'PENDING_ACC') list = list.filter((r) => r.status === 'PENDING_ACC');
    else if (pressFilterTab === 'APPROVED') list = list.filter((r) => r.status === 'APPROVED');
    else if (pressFilterTab === 'REJECTED') list = list.filter((r) => r.status === 'REJECTED');

    if (!pressSearchQuery.trim()) return list;
    const q = pressSearchQuery.toLowerCase().trim();
    return list.filter((r) => 
      (r.spkNumber && r.spkNumber.toLowerCase().includes(q)) ||
      (r.customerName && r.customerName.toLowerCase().includes(q)) ||
      (r.notes && r.notes.toLowerCase().includes(q)) ||
      r.categoryLabel.toLowerCase().includes(q)
    );
  }, [pressRecords, pressFilterTab, pressSearchQuery]);

  // ==================== OPERASIONAL RANTAI PASOK ====================
  const purchasingOrders = useMemo(() => {
    return orders.filter((o) => ['WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(o.productionStatus));
  }, [orders]);

  const shippingOrders = useMemo(() => {
    return orders.filter((o) => ['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(o.productionStatus));
  }, [orders]);

  const allOrders = useMemo(() => {
    let list: MockOrder[] = [];
    if (activeTab === 'PURCHASING') list = purchasingOrders;
    else if (activeTab === 'SHIPPING') list = shippingOrders;
    else list = orders.filter((o) => 
      ['WAITING_APPROVAL', 'WAITING_PURCHASING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(o.productionStatus)
    );

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((o) =>
      o.customerName.toLowerCase().includes(q) ||
      o.productType.toLowerCase().includes(q) ||
      (o.spkNumber && o.spkNumber.toLowerCase().includes(q)) ||
      (o.fabricType && o.fabricType.toLowerCase().includes(q))
    );
  }, [orders, activeTab, purchasingOrders, shippingOrders, searchQuery]);

  // ==================== STATE PENGELUARAN BELANJA PURCHASING ====================
  const [expenseSubTab, setExpenseSubTab] = useState<'RECORDED' | 'UNRECORDED'>('RECORDED');
  const [expenseSearchQuery, setExpenseSearchQuery] = useState('');
  const [expenseAccountFilter, setExpenseAccountFilter] = useState<'ALL' | 'BCA' | 'MANDIRI' | 'PETTY_CASH'>('ALL');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>('ALL');

  // Filter Periode Waktu Belanja Purchasing (Bulan Ini / Bulan Lalu / Hari Ini / Semua / Custom Tanggal)
  const [expenseTimeFilter, setExpenseTimeFilter] = useState<PurchasingTimeFilterPreset>('THIS_MONTH');
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });

  // Modal Lightbox Zoom Foto Bukti Nota
  const [selectedReceiptLightbox, setSelectedReceiptLightbox] = useState<{
    imageUrl: string;
    description: string;
    amount: number;
    date: string;
    spkNumber?: string;
    merchantName?: string;
    bankAccount?: string;
  } | null>(null);

  // Modal Edit Transaksi Belanja
  const [editingExpenseTx, setEditingExpenseTx] = useState<any | null>(null);

  // Modal Input Cepat Belanja Baru
  const [isQuickExpenseOpen, setIsQuickExpenseOpen] = useState(false);
  const [quickSpkNumber, setQuickSpkNumber] = useState('');
  const [quickMerchant, setQuickMerchant] = useState('Toko Bahan Otista / Suplier Bandung');
  const [quickDate, setQuickDate] = useState(new Date().toISOString().split('T')[0]);
  const [quickAccount, setQuickAccount] = useState<'BCA' | 'MANDIRI' | 'PETTY_CASH'>('BCA');
  const [quickCategory, setQuickCategory] = useState('Bahan Baku Kain & Rib Utama');
  const [quickAmount, setQuickAmount] = useState<number>(0);
  const [quickDescription, setQuickDescription] = useState('');
  const [quickReceiptPhoto, setQuickReceiptPhoto] = useState<string>('');

  // 1. Filter Transaksi Khusus Purchasing (Bahan Baku, Kain, Aksesoris, Kargo, dll)
  const purchasingTransactions = useMemo(() => {
    return (transactions || []).filter(isPurchasingTransaction);
  }, [transactions]);

  // 2. Transaksi Purchasing yang Lolos Filter Waktu Periode
  const timeFilteredPurchasingTransactions = useMemo(() => {
    return purchasingTransactions.filter((tx) =>
      matchesPurchasingTimeFilter(tx.date, expenseTimeFilter, customStartDate, customEndDate)
    );
  }, [purchasingTransactions, expenseTimeFilter, customStartDate, customEndDate]);

  // 3. Transaksi Terfilter Sesuai Waktu, Rekening, Kategori & Pencarian Teks
  const filteredPurchasingTransactions = useMemo(() => {
    let list = timeFilteredPurchasingTransactions;

    if (expenseAccountFilter !== 'ALL') {
      list = list.filter((t) => t.bankAccount === expenseAccountFilter);
    }

    if (expenseCategoryFilter !== 'ALL') {
      const catKey = expenseCategoryFilter.toLowerCase();
      list = list.filter((t) => {
        const c = (t.category || '').toLowerCase();
        const d = (t.description || '').toLowerCase();
        if (catKey.includes('bensin')) {
          return c.includes('bensin') || c.includes('transport') || c.includes('ekspedisi') || c.includes('kargo') || d.includes('ongkir') || d.includes('bbm') || d.includes('bensin');
        }
        if (catKey.includes('aksesoris')) {
          return c.includes('aksesoris') || c.includes('kancing') || c.includes('resleting') || c.includes('benang');
        }
        if (catKey.includes('packing')) {
          return c.includes('packing') || c.includes('lakban') || d.includes('plastik');
        }
        if (catKey.includes('operasional')) {
          return c.includes('operasional') || c.includes('lainnya') || c.includes('gudang');
        }
        return c.includes(catKey);
      });
    }

    if (expenseSearchQuery.trim()) {
      const q = expenseSearchQuery.toLowerCase().trim();
      list = list.filter((t) =>
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q)) ||
        (t.spkNumber && t.spkNumber.toLowerCase().includes(q)) ||
        (t.bankAccount && t.bankAccount.toLowerCase().includes(q)) ||
        (t.operatorName && t.operatorName.toLowerCase().includes(q)) ||
        (t.date && t.date.toLowerCase().includes(q))
      );
    }

    return list;
  }, [timeFilteredPurchasingTransactions, expenseAccountFilter, expenseCategoryFilter, expenseSearchQuery]);

  // 4. Deteksi SPK Aktif Produksi yang BELUM MEMILIKI Catatan Belanja Bahan
  const unrecordedOrders = useMemo(() => {
    const activeProductionOrders = orders.filter((o) =>
      ['WAITING_APPROVAL', 'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING'].includes(o.productionStatus)
    );

    return activeProductionOrders.filter((order) => {
      const hasExpense = purchasingTransactions.some((tx) => {
        if (tx.type !== 'EXPENSE') return false;
        if (tx.orderId && tx.orderId === order.id) return true;
        if (tx.spkNumber && order.spkNumber && tx.spkNumber.trim().toLowerCase() === order.spkNumber.trim().toLowerCase()) return true;
        return false;
      });
      return !hasExpense;
    });
  }, [orders, purchasingTransactions]);

  // 5. Kalkulasi Metrik Finansial Belanja sesuai Periode Terpilih
  const totalPurchasingExpensesInPeriod = useMemo(() => {
    return timeFilteredPurchasingTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [timeFilteredPurchasingTransactions]);

  // Handler Hapus Transaksi Belanja
  const handleDeleteExpense = (tx: any) => {
    if (!tx || !tx.id) return;
    if (window.confirm(`Hapus catatan pengeluaran "${tx.description}" (${formatRupiah(tx.amount)})?\n\nData transaksi akan otomatis terhapus dari Buku Kas & Cash Flow Keuangan.`)) {
      if (onDeleteTransaction) {
        onDeleteTransaction(tx.id);
      }
    }
  };

  // Handler Simpan Edit Transaksi Belanja
  const handleSaveEditExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpenseTx) return;

    if (onUpdateTransaction) {
      onUpdateTransaction(editingExpenseTx);
      alert('Perubahan data pengeluaran belanja berhasil disimpan dan disinkronkan ke Buku Kas & Cash Flow.');
    }
    setEditingExpenseTx(null);
  };

  // Handler Simpan Transaksi Belanja Cepat
  const handleSaveQuickExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAmount || quickAmount <= 0) {
      alert('Nominal belanja harus lebih dari Rp 0.');
      return;
    }

    const newTx = {
      id: `tx-purchasing-${Date.now()}`,
      type: 'EXPENSE',
      category: quickCategory,
      amount: Number(quickAmount),
      description: quickDescription.trim() || `Belanja Bahan: ${quickMerchant}${quickSpkNumber ? ' (SPK ' + quickSpkNumber + ')' : ''}`,
      date: quickDate,
      bankAccount: quickAccount,
      receiptUrl: quickReceiptPhoto || undefined,
      proofUrl: quickReceiptPhoto || undefined,
      attachmentUrl: quickReceiptPhoto || undefined,
      attachment_url: quickReceiptPhoto || undefined,
      spkNumber: quickSpkNumber.trim() || undefined,
      operatorRole: 'purchasing',
      operatorName: 'Faisal Akbar (Purchasing)',
      createdAt: new Date().toISOString(),
    };

    if (onAddTransaction) {
      onAddTransaction(newTx);
      alert(`Pengeluaran sebesar ${formatRupiah(quickAmount)} berhasil dicatat!\n\nOtomatis masuk ke Buku Kas (${quickAccount}) dan tersinkron ke Laporan Cash Flow.`);
    }

    setIsQuickExpenseOpen(false);
    setQuickSpkNumber('');
    setQuickMerchant('Toko Bahan Otista / Suplier Bandung');
    setQuickDate(new Date().toISOString().split('T')[0]);
    setQuickAccount('BCA');
    setQuickCategory('Bahan Baku Kain & Rib Utama');
    setQuickAmount(0);
    setQuickDescription('');
    setQuickReceiptPhoto('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner Purchasing & Shipping */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-800 via-emerald-800 to-slate-950 p-6 sm:p-8 text-white shadow-xl border border-teal-700/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-teal-200 text-xs font-black uppercase tracking-wider border border-white/20">
              <Boxes className="h-3.5 w-3.5 text-teal-300" />
              <span>Divisi Terpadu Purchasing, Heat Press & Logistik • Faisal Akbar</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Pusat Komando Purchasing, Heat Press & Shipping
            </h1>
            <p className="text-xs sm:text-sm text-teal-100 max-w-2xl font-medium leading-relaxed">
              Kelola pengadaan bahan kain gudang, catat hasil pekerjaan heat press & sablon harian/lembur berbonus langsung cair ke slip gaji, hingga pengemasan dan cetak resi ekspedisi.
            </p>
          </div>

          {/* Quick Action Tools */}
          <div className="flex flex-wrap items-center gap-2.5">
            {onTabChange && (
              <button
                type="button"
                onClick={() => onTabChange('inventory')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-teal-500/25 hover:bg-teal-500/35 text-white font-bold text-xs border border-teal-300/40 backdrop-blur-md transition-all cursor-pointer shadow-xs active:scale-95"
                title="Buka Stok Gudang Bahan Baku & Katalog Roll Kain"
              >
                <Boxes className="h-4 w-4 text-teal-300" />
                <span>Stok Gudang Bahan</span>
              </button>
            )}
            {onOpenBarcodeScanner && (
              <button
                type="button"
                onClick={() => onOpenBarcodeScanner()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-teal-900 hover:bg-teal-50 font-black text-xs shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                <Scan className="h-4 w-4 text-teal-600" />
                <span>Scan Barcode Roll</span>
              </button>
            )}
            {onOpenFabricCalc && (
              <button
                type="button"
                onClick={onOpenFabricCalc}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-black/30 hover:bg-black/40 text-white font-bold text-xs border border-white/30 backdrop-blur-md transition-all cursor-pointer"
              >
                <Calculator className="h-4 w-4 text-emerald-400" />
                <span>Hitung Yard/Kg Kain</span>
              </button>
            )}
            {onOpenShippingLabel && (
              <button
                type="button"
                onClick={() => onOpenShippingLabel()}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/20 transition-all cursor-pointer"
              >
                <Printer className="h-4 w-4 text-sky-300" />
                <span>Cetak Label Resi</span>
              </button>
            )}
            {onOpenSuratJalan && (
              <button
                type="button"
                onClick={() => onOpenSuratJalan()}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-teal-500/30 hover:bg-teal-500/40 text-white font-bold text-xs border border-teal-300/40 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Buat & Cetak Surat Jalan Ekspedisi"
              >
                <FileText className="h-4 w-4 text-amber-300" />
                <span>Bikin Surat Jalan</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedPurchasingOrder(null);
                setIsPurchasingModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-400 hover:from-amber-200 hover:to-yellow-300 text-slate-950 font-black text-xs shadow-lg transition-all active:scale-95 cursor-pointer"
              title="Catat Belanja Bahan Kain, Benang & Aksesoris"
            >
              <ShoppingBag className="h-4 w-4 text-slate-950" />
              <span>Catat Belanja Bahan</span>
            </button>
            {onOpenReceiptOcr && (
              <button
                type="button"
                onClick={() => onOpenReceiptOcr()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs shadow-lg transition-all active:scale-95 cursor-pointer"
                title="AI Scan otomatis nota belanja"
              >
                <Camera className="h-4 w-4 text-slate-950" />
                <span>AI Scan Nota</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ==================== 1.5. NAVIGASI UTAMA DIVISI PURCHASING ==================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMainNavTab('OPERASIONAL')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
              mainNavTab === 'OPERASIONAL'
                ? 'bg-gradient-to-r from-teal-700 to-emerald-700 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
            }`}
          >
            <Boxes className="h-4 w-4" />
            <span>Antrean Bahan & Shipping</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              mainNavTab === 'OPERASIONAL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {allOrders.length} SPK
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMainNavTab('EXPENSES')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
              mainNavTab === 'EXPENSES'
                ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
            }`}
          >
            <Receipt className="h-4 w-4" />
            <span>Pengeluaran Belanja Purchasing</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              mainNavTab === 'EXPENSES' ? 'bg-black/20 text-white' : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}>
              {purchasingTransactions.length} Nota
            </span>
            {unrecordedOrders.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse shadow-xs">
                {unrecordedOrders.length} SPK Belum Diinput
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMainNavTab('PRESS_BONUS')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
              mainNavTab === 'PRESS_BONUS'
                ? 'bg-gradient-to-r from-emerald-700 to-teal-800 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
            }`}
          >
            <Flame className="h-4 w-4 text-amber-400" />
            <span>Bonus Heat Press & Lembur</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black font-mono ${
              mainNavTab === 'PRESS_BONUS' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
            }`}>
              +{formatPrivateBonus(pressSummary.grandTotalApproved)}
            </span>
          </button>

          {onTabChange && (
            <button
              type="button"
              onClick={() => onTabChange('inventory')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black text-slate-700 hover:text-teal-700 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 transition-all cursor-pointer shadow-xs active:scale-95 ml-1"
              title="Akses modul lengkap Stok Gudang Bahan Baku & Katalog Roll Kain"
            >
              <Package className="h-4 w-4 text-teal-600" />
              <span>Stok Gudang Bahan Baku</span>
            </button>
          )}
        </div>

        {/* Live Sync Status Indicator */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Sync Keuangan Real-Time (Cash Flow & Kas)</span>
        </div>
      </div>

      {/* ==================== 2. SUITE PENGELUARAN BELANJA PURCHASING ==================== */}
      {mainNavTab === 'EXPENSES' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Header Card Rekap Finansial Purchasing */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-950 via-slate-900 to-teal-950 p-6 sm:p-7 text-white shadow-xl border-2 border-amber-500/30">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2.5 rounded-2xl bg-amber-400 text-slate-950 font-black shadow-md">
                      <Receipt className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 block">
                        Buku Kas Pengeluaran Khusus Purchasing • Faisal Akbar
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-white">
                        Riwayat Belanja Bahan Baku & Pengeluaran Logistik
                      </h3>
                    </div>
                  </div>

                  {/* Mode Privasi Sensor Toggle */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePrivacyMode}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border shadow-xs ${
                        isPrivacyMode
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-white/15 hover:bg-white/25 text-white border-white/20 backdrop-blur-md'
                      }`}
                      title={isPrivacyMode ? 'Buka nominal' : 'Sembunyikan nominal (Mode Privasi)'}
                    >
                      {isPrivacyMode ? <EyeOff className="h-4 w-4 text-slate-950 shrink-0" /> : <Eye className="h-4 w-4 text-amber-300 shrink-0" />}
                      <span>{isPrivacyMode ? 'Sensor ON' : 'Sensor OFF'}</span>
                    </button>
                  </div>
                </div>

                {/* Subtitle Deskripsi */}
                <p className="text-xs sm:text-sm text-amber-100 max-w-2xl font-medium leading-relaxed">
                  Data pengeluaran belanja bahan kain, aksesoris, kancing, benang, dan kargo yang diinput oleh tim purchasing. <b>100% tersinkron secara real-time</b> ke Buku Kas Umum dan Laporan Cash Flow Pengeluaran perusahaan.
                </p>

                {/* Filter Periode Waktu Belanja Purchasing */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 bg-black/40 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                    <Calendar className="h-4 w-4 text-amber-300 ml-1.5 mr-0.5" />
                    <span className="text-xs font-bold text-amber-200 mr-1 hidden sm:inline">Periode:</span>

                    <button
                      type="button"
                      onClick={() => setExpenseTimeFilter('THIS_MONTH')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        expenseTimeFilter === 'THIS_MONTH'
                          ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/40'
                          : 'text-amber-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Bulan Ini
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpenseTimeFilter('LAST_MONTH')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        expenseTimeFilter === 'LAST_MONTH'
                          ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/40'
                          : 'text-amber-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Bulan Lalu
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpenseTimeFilter('TODAY')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        expenseTimeFilter === 'TODAY'
                          ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/40'
                          : 'text-amber-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Hari Ini
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpenseTimeFilter('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        expenseTimeFilter === 'ALL'
                          ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/40'
                          : 'text-amber-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Semua
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpenseTimeFilter('CUSTOM')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        expenseTimeFilter === 'CUSTOM'
                          ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/40'
                          : 'text-amber-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Custom Tanggal
                    </button>
                  </div>

                  {/* Datepicker untuk Custom Tanggal */}
                  {expenseTimeFilter === 'CUSTOM' && (
                    <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-black/50 border border-amber-500/30 backdrop-blur-md animate-in fade-in duration-150">
                      <span className="text-xs font-bold text-amber-200">Rentang Tanggal:</span>
                      <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl border border-white/20">
                        <span className="text-[11px] text-amber-200 font-bold">Dari:</span>
                        <input
                          type="date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="bg-transparent text-white text-xs font-mono font-bold focus:outline-none [color-scheme:dark]"
                        />
                      </div>
                      <span className="text-xs text-amber-300 font-bold">s/d</span>
                      <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl border border-white/20">
                        <span className="text-[11px] text-amber-200 font-bold">Sampai:</span>
                        <input
                          type="date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="bg-transparent text-white text-xs font-mono font-bold focus:outline-none [color-scheme:dark]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          const y = now.getFullYear();
                          const m = String(now.getMonth() + 1).padStart(2, '0');
                          setCustomStartDate(`${y}-${m}-01`);
                          setCustomEndDate(`${y}-${m}-${String(now.getDate()).padStart(2, '0')}`);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                      >
                        Bulan Ini
                      </button>
                    </div>
                  )}
                </div>

                {/* 3 Cards Metrik Finansial */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3.5 rounded-2xl bg-amber-900/40 border border-amber-500/30 backdrop-blur-sm">
                    <span className="text-[11px] font-bold text-amber-200 block">
                      {expenseTimeFilter === 'THIS_MONTH' ? 'Total Belanja Bulan Ini:' :
                       expenseTimeFilter === 'LAST_MONTH' ? 'Total Belanja Bulan Lalu:' :
                       expenseTimeFilter === 'TODAY' ? 'Total Belanja Hari Ini:' :
                       expenseTimeFilter === 'ALL' ? 'Total Belanja (Semua Waktu):' :
                       'Total Belanja (Kustom Tanggal):'}
                    </span>
                    <span className="text-2xl font-black text-amber-300 font-mono block mt-1">
                      {formatPrivateBonus(totalPurchasingExpensesInPeriod)}
                    </span>
                    <span className="text-[10px] text-amber-200/80 block mt-1">
                      Dari {timeFilteredPurchasingTransactions.length} nota belanja terdata
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-900/40 border border-emerald-500/30 backdrop-blur-sm">
                    <span className="text-[11px] font-bold text-emerald-200 block">
                      {expenseTimeFilter === 'THIS_MONTH' ? 'Nota Bulan Ini:' :
                       expenseTimeFilter === 'LAST_MONTH' ? 'Nota Bulan Lalu:' :
                       expenseTimeFilter === 'TODAY' ? 'Nota Hari Ini:' :
                       expenseTimeFilter === 'ALL' ? 'Semua Nota Diinput:' :
                       'Nota Periode Terpilih:'}
                    </span>
                    <span className="text-2xl font-black text-emerald-300 font-mono block mt-1">
                      {timeFilteredPurchasingTransactions.length} <span className="text-xs font-sans text-white">Transaksi</span>
                    </span>
                    <span className="text-[10px] text-emerald-200/80 block mt-1">
                      ✓ 100% Tercatat di Buku Kas
                    </span>
                  </div>

                  <div className={`p-3.5 rounded-2xl border backdrop-blur-sm ${
                    unrecordedOrders.length > 0
                      ? 'bg-rose-950/50 border-rose-500/40'
                      : 'bg-teal-900/40 border-teal-500/30'
                  }`}>
                    <span className={`text-[11px] font-bold block ${unrecordedOrders.length > 0 ? 'text-rose-200' : 'text-teal-200'}`}>
                      SPK Belum Diinput Belanjanya:
                    </span>
                    <span className={`text-2xl font-black font-mono block mt-1 ${unrecordedOrders.length > 0 ? 'text-rose-300' : 'text-teal-300'}`}>
                      {unrecordedOrders.length} <span className="text-xs font-sans text-white">SPK Aktif</span>
                    </span>
                    <span className={`text-[10px] block mt-1 font-bold ${unrecordedOrders.length > 0 ? 'text-rose-300' : 'text-teal-200/80'}`}>
                      {unrecordedOrders.length > 0 ? '⚠ Perlu Segera Diinput' : '✓ Semua SPK Lengkap'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtab Switcher & Quick Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExpenseSubTab('RECORDED')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  expenseSubTab === 'RECORDED'
                    ? 'bg-amber-500 text-slate-950 shadow-xs ring-2 ring-amber-400/30'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Receipt className="h-4 w-4" />
                <span>Nota Belanja Sudah Diinput</span>
                <span className="px-2 py-0.5 rounded-full bg-black/15 text-[10px] font-black">
                  {filteredPurchasingTransactions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setExpenseSubTab('UNRECORDED')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  expenseSubTab === 'UNRECORDED'
                    ? 'bg-rose-600 text-white shadow-xs ring-2 ring-rose-400/30'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <AlertCircle className="h-4 w-4 text-rose-500" />
                <span>SPK Belum Ada Catatan Belanja</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  unrecordedOrders.length > 0 ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-200 text-slate-700'
                }`}>
                  {unrecordedOrders.length} SPK
                </span>
              </button>
            </div>

            {/* Quick Actions Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedPurchasingOrder(null);
                  setIsPurchasingModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
                title="Catat Belanja Bahan Kain Masuk Gudang"
              >
                <ShoppingBag className="h-4 w-4 text-teal-600" />
                <span>+ Catat Belanja Masuk Gudang</span>
              </button>

              {onOpenReceiptOcr && (
                <button
                  type="button"
                  onClick={() => onOpenReceiptOcr()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs transition-all cursor-pointer shadow-xs active:scale-95"
                  title="Scan AI otomatis nota belanja fisik"
                >
                  <Camera className="h-4 w-4 text-slate-950" />
                  <span>AI Scan Nota Bon</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsQuickExpenseOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
                title="Input Cepat Biaya Toko Manual"
              >
                <Plus className="h-4 w-4" />
                <span>+ Input Biaya Cepat</span>
              </button>
            </div>
          </div>

          {/* SUBTAB 1: DAFTAR NOTA BELANJA YANG SUDAH DIINPUT */}
          {expenseSubTab === 'RECORDED' && (
            <div className="rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden space-y-4 p-5">
              {/* Filter Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Rekening Filter */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setExpenseAccountFilter('ALL')}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        expenseAccountFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semua Akun
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpenseAccountFilter('BCA')}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        expenseAccountFilter === 'BCA' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      BCA
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpenseAccountFilter('MANDIRI')}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        expenseAccountFilter === 'MANDIRI' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Mandiri
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpenseAccountFilter('PETTY_CASH')}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        expenseAccountFilter === 'PETTY_CASH' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Petty Cash
                    </button>
                  </div>

                  {/* Kategori Filter */}
                  <select
                    value={expenseCategoryFilter}
                    onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="ALL">Semua Kategori Belanja</option>
                    <option value="Bahan Baku Kain">Bahan Baku Kain & Rib</option>
                    <option value="Aksesoris">Aksesoris, Kancing & Benang</option>
                    <option value="Packing">Perlengkapan Packing & Lakban</option>
                    <option value="Bensin">Bensin & Kargo Ekspedisi</option>
                    <option value="Operasional">Alat & Operasional Gudang</option>
                  </select>

                  {/* Filter Periode Waktu di Tabel */}
                  <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-900 shadow-xs">
                    <Calendar className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <select
                      value={expenseTimeFilter}
                      onChange={(e) => setExpenseTimeFilter(e.target.value as any)}
                      className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
                    >
                      <option value="THIS_MONTH">Bulan Ini</option>
                      <option value="LAST_MONTH">Bulan Lalu</option>
                      <option value="TODAY">Hari Ini</option>
                      <option value="ALL">Semua Waktu</option>
                      <option value="CUSTOM">Custom Tanggal...</option>
                    </select>
                  </div>

                  {/* Datepicker Inline jika Custom Tanggal aktif */}
                  {expenseTimeFilter === 'CUSTOM' && (
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-300">
                      <input
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className="bg-white px-2 py-0.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-mono font-bold focus:outline-none"
                        title="Tanggal Mulai"
                      />
                      <span className="text-slate-400 font-bold">-</span>
                      <input
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        className="bg-white px-2 py-0.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-mono font-bold focus:outline-none"
                        title="Tanggal Akhir"
                      />
                    </div>
                  )}
                </div>

                {/* Pencarian Transaksi */}
                <div className="relative min-w-[240px]">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari SPK, suplier, bon..."
                    value={expenseSearchQuery}
                    onChange={(e) => setExpenseSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Tabel Transaksi Belanja Purchasing */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-900 text-white font-black">
                      <th className="p-3.5 text-center">TANGGAL</th>
                      <th className="p-3.5 text-center">AKUN KAS / BANK</th>
                      <th className="p-3.5">NO. SPK & KLIEN</th>
                      <th className="p-3.5">KATEGORI BIAYA</th>
                      <th className="p-3.5">KETERANGAN & SUPLIER</th>
                      <th className="p-3.5 text-right">PENGELUARAN (RP)</th>
                      <th className="p-3.5 text-center">BUKTI FISIK NOTA</th>
                      <th className="p-3.5 text-center">SINKRONISASI KAS</th>
                      <th className="p-3.5 text-center">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPurchasingTransactions.map((tx: any) => {
                      const proofPhoto = tx.receiptUrl || tx.proofUrl || tx.attachmentUrl || tx.attachment_url;
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3.5 text-center font-mono font-bold text-slate-700 whitespace-nowrap">
                            {tx.date || '-'}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black border ${
                              tx.bankAccount === 'BCA'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : tx.bankAccount === 'MANDIRI'
                                ? 'bg-amber-50 text-amber-900 border-amber-200'
                                : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                            }`}>
                              {tx.bankAccount === 'BCA' ? 'KAS BANK BCA' : tx.bankAccount === 'MANDIRI' ? 'KAS MANDIRI' : 'PETTY CASH KASIR'}
                            </span>
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            {tx.spkNumber ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const ord = orders.find((o) => o.spkNumber === tx.spkNumber || o.id === tx.orderId);
                                  if (ord) onViewSpk(ord);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-mono font-black text-[11px] hover:bg-teal-100 transition-colors cursor-pointer"
                                title="Klik untuk lihat rincian SPK"
                              >
                                <span>{tx.spkNumber}</span>
                                <ExternalLink className="h-3 w-3" />
                              </button>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Umum Workshop</span>
                            )}
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold text-[10px] border border-slate-200">
                              {tx.category || 'Belanja Bahan'}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span className="font-bold text-slate-900 block leading-snug">
                              {tx.description || '-'}
                            </span>
                            {tx.operatorName && (
                              <span className="text-[10px] text-slate-500 block">
                                Dicatat oleh: {tx.operatorName}
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-right font-mono font-black text-rose-600 text-sm whitespace-nowrap">
                            - {formatPrivateBonus(tx.amount || 0)}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            {proofPhoto ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedReceiptLightbox({
                                    imageUrl: proofPhoto,
                                    description: tx.description,
                                    amount: tx.amount,
                                    date: tx.date,
                                    spkNumber: tx.spkNumber,
                                    bankAccount: tx.bankAccount,
                                  })
                                }
                                className="group inline-flex items-center gap-1.5 p-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                                title="Klik untuk Zoom Foto Nota"
                              >
                                <img
                                  src={proofPhoto}
                                  alt="Bukti Nota"
                                  className="w-10 h-10 object-cover rounded-lg border border-slate-300 shadow-2xs group-hover:scale-105 transition-transform"
                                />
                                <span className="text-[10px] text-teal-700 font-bold group-hover:underline">
                                  Lihat Bon
                                </span>
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[10px] italic">Tanpa Foto</span>
                            )}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-black">
                              <CheckCheck className="h-3 w-3 text-emerald-600" />
                              <span>Tersinkron Cash Flow</span>
                            </span>
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingExpenseTx({ ...tx })}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800 transition-colors cursor-pointer"
                                title="Edit Transaksi Belanja Ini"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteExpense(tx)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Hapus Transaksi Belanja"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredPurchasingTransactions.length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-12 text-center text-slate-400 italic">
                          Belum ada data pengeluaran belanja purchasing pada filter ini.
                          Klik tombol &quot;+ Catat Belanja Masuk Gudang&quot; atau &quot;AI Scan Nota Bon&quot; untuk menambahkan nota pengeluaran baru.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBTAB 2: DAFTAR SPK YANG BELUM ADA CATATAN BELANJA BAHAN */}
          {expenseSubTab === 'UNRECORDED' && (
            <div className="space-y-4">
              {/* Alert Banner Penjelasan */}
              <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <h4 className="font-black text-sm text-amber-950">
                    Deteksi Otomatis: SPK Aktif yang Belum Memiliki Catatan Belanja Bahan
                  </h4>
                  <p className="text-amber-800 leading-relaxed font-medium">
                    Sistem mendeteksi <b>{unrecordedOrders.length} SPK</b> yang saat ini aktif di alur produksi (Waiting Purchasing, Cutting, Sablon, Jahit, QC) namun <b>belum tercatat transaksi nota pembelian bahan baku/aksesorisnya</b> di ERP.
                    Silakan klik tombol <b>&quot;+ Catat Belanja Bahan&quot;</b> atau <b>&quot;AI Scan Nota SPK Ini&quot;</b> agar seluruh biaya belanja tersinkron rapi ke Buku Kas dan HPP SPK.
                  </p>
                </div>
              </div>

              {/* Grid Kartu SPK yang Belum Diinput Belanjanya */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {unrecordedOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-3xl border-2 border-dashed border-amber-300 bg-white p-5 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-black text-teal-700 block">
                            {order.spkNumber || order.id}
                          </span>
                          <h4 className="font-black text-sm text-slate-900 leading-snug mt-0.5">
                            {order.customerName}
                          </h4>
                          <p className="text-[11px] text-slate-500">{order.organization || 'Konsumen Perorangan'}</p>
                        </div>

                        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                          BELUM INPUT BELANJA
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-slate-600">Produk:</span>
                          <span className="text-slate-900">{order.productType} ({order.totalQty} Pcs)</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Kebutuhan Bahan:</span>
                          <span className="font-semibold text-teal-700">{order.fabricType || 'Standar'} - {order.fabricColor || 'Warna'}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Estimasi Kebutuhan:</span>
                          <span className="font-bold text-slate-800">
                            {order.totalQty ? Math.ceil(order.totalQty * 0.3) : 10} Kg Kain
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200">
                          <span className="text-slate-500">Deadline Produksi:</span>
                          <span className="font-bold text-rose-600">{order.deadline || '-'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Tombol Aksi Cepat 1-Klik */}
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPurchasingOrder(order);
                          setIsPurchasingModalOpen(true);
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20 active:scale-95 transition-all cursor-pointer"
                        title="Catat Belanja Bahan untuk SPK ini otomatis masuk ke Gudang & Kas"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        <span>+ Catat Belanja SPK Ini</span>
                      </button>

                      {onOpenReceiptOcr && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenReceiptOcr({
                              orderId: order.id,
                              spkNumber: order.spkNumber || order.id,
                            });
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
                          title="Scan Foto Nota Belanja untuk SPK ini dengan AI"
                        >
                          <Camera className="h-3.5 w-3.5 text-amber-600" />
                          <span>AI Scan Nota Bon SPK Ini</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onViewSpk(order)}
                        className="w-full py-1.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs text-center transition-colors cursor-pointer"
                      >
                        Lihat Lembar SPK A4
                      </button>
                    </div>
                  </div>
                ))}

                {unrecordedOrders.length === 0 && (
                  <div className="col-span-full p-12 text-center rounded-3xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 space-y-2">
                    <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                    <h4 className="font-black text-slate-900 text-base">Luar Biasa! Seluruh SPK Telah Tercatat Belanjanya</h4>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Semua pesanan yang sedang aktif di lini produksi telah memiliki catatan pengeluaran nota belanja bahan. Tidak ada biaya belanja yang tertinggal!
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== 2. BAROMETER BONUS HEAT PRESS & LEMBUR (REQUEST USER) ==================== */}
      {mainNavTab === 'PRESS_BONUS' && (
      <div className="space-y-6 animate-in fade-in duration-200">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-6 sm:p-7 text-white shadow-xl border-2 border-emerald-500/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-400 text-slate-950 font-black shadow-md">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300 block">
                    Sistem Bonus Heat Press Kaos, Totebag & Syal Realtime
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white">
                    Bonus Press & Lembur Disetujui (ACC) Bulan Ini
                  </h3>
                </div>
              </div>

              {/* Action Buttons: Catat Press Baru & Privacy Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewPressModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 hover:from-emerald-300 hover:to-teal-200 text-slate-950 font-black text-xs shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4 text-slate-950 stroke-[3]" />
                  <span>+ Catat Hasil Press Baru</span>
                </button>

                <button
                  type="button"
                  onClick={togglePrivacyMode}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border shadow-sm ${
                    isPrivacyMode
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-white/15 hover:bg-white/25 text-white border-white/20 backdrop-blur-md'
                  }`}
                  title={isPrivacyMode ? 'Buka nominal' : 'Sembunyikan nominal (Mode Privasi)'}
                >
                  {isPrivacyMode ? <EyeOff className="h-4 w-4 text-slate-950 shrink-0" /> : <Eye className="h-4 w-4 text-emerald-300 shrink-0" />}
                  <span>{isPrivacyMode ? 'Sensor ON' : 'Sensor OFF'}</span>
                </button>
              </div>
            </div>

            {/* Total Bonus Realtime Display */}
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-black text-emerald-300 font-mono tracking-tight">
                {formatPrivateBonus(pressSummary.grandTotalApproved)}
              </span>
              <span className="text-xs sm:text-sm font-bold text-emerald-200 bg-emerald-900/60 px-3 py-1 rounded-xl border border-emerald-500/30">
                ✅ Dari {pressSummary.totalApprovedPcs} Pcs Disetujui ({pressSummary.approvedRecordsCount} Tugas ACC)
                {pressSummary.totalOvertimeBonus > 0 && ` • Termasuk Lembur ${formatPrivateBonus(pressSummary.totalOvertimeBonus)}`}
              </span>
            </div>

            {/* Rincian Tarif Per Kategori Press */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-2xl bg-emerald-900/40 border border-emerald-500/30 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
                    <Shirt className="h-3.5 w-3.5 text-emerald-300" />
                    Press Kaos
                  </span>
                  <span className="text-[10px] bg-emerald-500/30 text-emerald-200 font-black px-1.5 py-0.5 rounded border border-emerald-500/30">
                    Rp 1.500 / pcs
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{pressSummary.kaosPcs} Pcs</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(pressSummary.kaosBonus)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-teal-900/40 border border-teal-500/30 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-teal-200 flex items-center gap-1">
                    <ShoppingBag className="h-3.5 w-3.5 text-teal-300" />
                    Press Totebag
                  </span>
                  <span className="text-[10px] bg-teal-500/30 text-teal-200 font-black px-1.5 py-0.5 rounded border border-teal-500/30">
                    Rp 650 / pcs
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{pressSummary.totebagPcs} Pcs</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(pressSummary.totebagBonus)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-emerald-900/40 border border-emerald-500/30 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                    Press Syal / Slayer
                  </span>
                  <span className="text-[10px] bg-emerald-500/30 text-emerald-200 font-black px-1.5 py-0.5 rounded border border-emerald-500/30">
                    Rp 450 / pcs
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{pressSummary.syalPcs} Pcs</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(pressSummary.syalBonus)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-teal-900/40 border border-teal-500/30 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-teal-200 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-teal-300" />
                    Lembur Press
                  </span>
                  <span className="text-[10px] bg-teal-500/30 text-teal-200 font-black px-1.5 py-0.5 rounded border border-teal-500/30">
                    Rp 15.000 / jam
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">Tambahan</span>
                  <span className="text-xs font-mono font-bold text-emerald-300">
                    +{formatPrivateBonus(pressSummary.totalOvertimeBonus)}
                  </span>
                </div>
              </div>
            </div>

            {/* Info Sinkronisasi */}
            <div className="flex items-center gap-2 text-[11px] text-emerald-200/90 pt-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>
                <b>Alur Verifikasi:</b> Setelah selesai press & kirim bukti foto, <b>Admin/Owner meng-ACC</b> pengajuan &rarr; bonus otomatis cair ke <b>Slip Gaji Faisal Akbar</b> dan dicatat di <b>Jurnal Pengeluaran Keuangan</b>.
              </span>
            </div>
          </div>

          {/* Box Potensi Menunggu ACC */}
          <div className="lg:max-w-xs w-full p-4 rounded-2xl bg-emerald-900/40 border border-emerald-500/30 backdrop-blur-sm flex flex-col justify-between space-y-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 block">
                Potensi Menunggu ACC
              </span>
              <span className="text-2xl font-black text-emerald-300 font-mono block mt-1">
                +{formatPrivateBonus(pressSummary.totalPendingBonus)}
              </span>
              <p className="text-[11px] text-emerald-100/90 mt-1 leading-snug">
                {pressSummary.pendingRecordsCount} pengajuan press ({pressSummary.totalPendingPcs} pcs) menunggu verifikasi bukti foto dari Admin/Owner.
              </p>
            </div>

            <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs font-bold text-emerald-200">
              <span>Total Catatan Riwayat:</span>
              <span className="font-mono text-white">{pressRecords.length} Data</span>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== 3. TABEL RINCIAN RIWAYAT PRESS & VERIFIKASI ACC ==================== */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Tabel Rincian Riwayat Press Kaos, Totebag & Syal
              </h3>
              <p className="text-[11px] text-slate-500">
                Log pekerjaan heat press & lembur dengan verifikasi bukti foto resmi sebelum bonus cair ke slip gaji.
              </p>
            </div>
          </div>

          {/* Controls: Filter Tab & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setPressFilterTab('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  pressFilterTab === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({pressRecords.length})
              </button>
              <button
                type="button"
                onClick={() => setPressFilterTab('PENDING_ACC')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  pressFilterTab === 'PENDING_ACC' ? 'bg-amber-500 text-slate-950 font-black shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Menunggu ACC ({pressSummary.pendingRecordsCount})
              </button>
              <button
                type="button"
                onClick={() => setPressFilterTab('APPROVED')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  pressFilterTab === 'APPROVED' ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Di-ACC ({pressSummary.approvedRecordsCount})
              </button>
            </div>

            <div className="relative min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Cari SPK, klien..."
                value={pressSearchQuery}
                onChange={(e) => setPressSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-black text-[11px] uppercase tracking-wider">
                <th className="p-3.5">Tanggal & Jam</th>
                <th className="p-3.5">SPK & Klien</th>
                <th className="p-3.5">Kategori Press</th>
                <th className="p-3.5 text-center">Jumlah (Pcs)</th>
                <th className="p-3.5 text-right">Nilai Bonus</th>
                <th className="p-3.5 text-center">Shift / Lembur</th>
                <th className="p-3.5 text-center">Bukti Foto</th>
                <th className="p-3.5">Status Verifikasi</th>
                <th className="p-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredPressRecords.map((item) => {
                const isApproved = item.status === 'APPROVED';
                const isPending = item.status === 'PENDING_ACC';
                const isRejected = item.status === 'REJECTED';

                return (
                  <tr key={item.id} className="hover:bg-emerald-50/30 transition-colors">
                    <td className="p-3.5">
                      <span className="font-mono font-bold text-slate-800 block">{item.date}</span>
                      <span className="text-[10px] text-slate-400">{item.time} WIB</span>
                    </td>
                    <td className="p-3.5">
                      <span className="font-mono font-black text-emerald-800 block">{item.spkNumber || 'SPK Manual'}</span>
                      <span className="text-slate-700 font-bold block">{item.customerName}</span>
                      {item.notes && <span className="text-[10px] text-slate-400 italic block truncate max-w-xs">&quot;{item.notes}&quot;</span>}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black border ${
                        item.category === 'KAOS'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : item.category === 'TOTEBAG'
                          ? 'bg-orange-50 text-orange-800 border-orange-200'
                          : 'bg-yellow-50 text-yellow-800 border-yellow-200'
                      }`}>
                        {item.category === 'KAOS' && <Shirt className="h-3 w-3" />}
                        {item.category === 'TOTEBAG' && <ShoppingBag className="h-3 w-3" />}
                        {item.category === 'SYAL_SLAYER' && <Sparkles className="h-3 w-3" />}
                        <span>{item.categoryLabel}</span>
                      </span>
                    </td>
                    <td className="p-3.5 text-center font-bold font-mono text-slate-900 text-sm">
                      {item.qty} <span className="text-[10px] text-slate-500 font-normal">Pcs</span>
                    </td>
                    <td className="p-3.5 text-right font-mono">
                      {isApproved ? (
                        <div>
                          <span className="font-black text-emerald-700 text-xs block">
                            +{isPrivacyMode ? 'Rp •••••' : formatRupiah(item.totalBonus + (item.overtimeBonus || 0))}
                          </span>
                          <span className="text-[9px] text-emerald-600 font-bold block">
                            Cair Slip Gaji ✅
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="font-bold text-amber-600 text-xs block">
                            Potensi {isPrivacyMode ? 'Rp •••••' : formatRupiah(item.totalBonus + (item.overtimeBonus || 0))}
                          </span>
                          <span className="text-[9px] text-slate-400 block">
                            (Menunggu ACC)
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      {item.isOvertime ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-black">
                          <Clock className="h-3 w-3 text-rose-600" />
                          <span>Lembur {item.overtimeHours ? `(${item.overtimeHours}j)` : ''}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold">Shift Reguler</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      {item.photoProofUrl ? (
                        <button
                          type="button"
                          onClick={() => setSelectedProofRecord(item)}
                          className="relative group inline-block w-10 h-10 rounded-xl overflow-hidden border border-slate-300 hover:scale-105 transition-all cursor-pointer shadow-xs"
                          title="Klik untuk melihat bukti foto & verifikasi ACC"
                        >
                          <img src={item.photoProofUrl} alt="Bukti Press" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                            <Eye className="h-3.5 w-3.5" />
                          </div>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-300 italic">Tanpa Foto</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {isApproved ? (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            <span>DI-ACC RESMI</span>
                          </span>
                          {item.approvedBy && (
                            <span className="block text-[9px] text-emerald-700 mt-0.5 truncate max-w-xs">
                              Oleh: {item.approvedBy}
                            </span>
                          )}
                        </div>
                      ) : isPending ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-black animate-pulse">
                          <Clock className="h-3 w-3 text-amber-600" />
                          <span>MENUNGGU ACC</span>
                        </span>
                      ) : (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-black">
                            <X className="h-3 w-3 text-rose-600" />
                            <span>DITOLAK</span>
                          </span>
                          {item.rejectionReason && (
                            <span className="block text-[9px] text-rose-600 italic mt-0.5 truncate max-w-xs">
                              {item.rejectionReason}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedProofRecord(item)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Lihat Detail & Bukti"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {/* Tombol ACC Cepat untuk Admin / Owner / Verifikator */}
                        {isPending && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproveRecord(item.id)}
                              className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-xs"
                              title="Setujui (ACC) Hasil Press Ini"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectRecord(item.id)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                              title="Tolak Hasil Press"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteRecord(item.id)}
                          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus Catatan"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredPressRecords.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-400 italic">
                    Belum ada riwayat hasil press pada filter ini. Klik &quot;+ Catat Hasil Press Baru&quot; untuk menambahkan pekerjaan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      )}

      {/* ==================== 4. TOP METRIK OPERASIONAL PURCHASING & SHIPPING ==================== */}
      {mainNavTab === 'OPERASIONAL' && (
      <div className="space-y-6 animate-in fade-in duration-200">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* PO Kain Dibutuhkan */}
        <div 
          onClick={() => setActiveTab('PURCHASING')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer ${
            activeTab === 'PURCHASING' ? 'bg-teal-50 border-teal-400 shadow-md ring-2 ring-teal-400/30' : 'bg-white border-slate-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-teal-800">
              PO Kain Dibutuhkan
            </span>
            <div className="p-2.5 rounded-2xl bg-teal-100 text-teal-700">
              <Boxes className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-teal-950 mt-2">
            {purchasingOrders.length} <span className="text-sm text-teal-600 font-bold">SPK</span>
          </h3>
          <p className="text-[11px] text-teal-700 font-medium mt-1">
            Menunggu verifikasi roll kain & benang
          </p>
        </div>

        {/* Gudang Bahan Baku */}
        <div 
          onClick={() => onTabChange && onTabChange('inventory')}
          className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
              Stok Gudang Kain
            </span>
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-700">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-slate-900 mt-2">
            18 <span className="text-sm text-emerald-600 font-bold">Roll</span>
          </h3>
          <p className="text-[11px] text-slate-500 font-medium mt-1">
            Bahan baku siap dipotong
          </p>
        </div>

        {/* Siap Kirim (Shipping) */}
        <div 
          onClick={() => setActiveTab('SHIPPING')}
          className={`p-5 rounded-3xl border transition-all cursor-pointer ${
            activeTab === 'SHIPPING' ? 'bg-sky-50 border-sky-400 shadow-md ring-2 ring-sky-400/30' : 'bg-white border-slate-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-sky-800">
              Siap Kirim (Packing)
            </span>
            <div className="p-2.5 rounded-2xl bg-sky-100 text-sky-700">
              <Truck className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-sky-950 mt-2">
            {shippingOrders.length} <span className="text-sm text-sky-600 font-bold">Pesanan</span>
          </h3>
          <p className="text-[11px] text-sky-700 font-medium mt-1">
            QC selesai, perlu cetak label & resi
          </p>
        </div>

        {/* Resi Aktif Hari Ini */}
        <div 
          onClick={() => setActiveTab('SHIPPING')}
          className="p-5 rounded-3xl border border-slate-200 bg-white hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-indigo-800">
              Resi Ekspedisi
            </span>
            <div className="p-2.5 rounded-2xl bg-indigo-100 text-indigo-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-indigo-950 mt-2">
            {orders.filter((o) => o.productionStatus === 'COMPLETED').length} <span className="text-sm text-indigo-600 font-bold">Terkirim</span>
          </h3>
          <p className="text-[11px] text-slate-500 font-medium mt-1">
            Paket berhasil diserahkan ke kurir
          </p>
        </div>
      </div>

      {/* ==================== 5. FILTER TAB OPERASIONAL RANTAI PASOK ==================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'ALL' ? 'bg-teal-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Semua Alur ({allOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('PURCHASING')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'PURCHASING' ? 'bg-teal-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Pengadaan Kain ({purchasingOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('SHIPPING')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'SHIPPING' ? 'bg-sky-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Pengiriman Ekspedisi ({shippingOrders.length})
          </button>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari PO, kain, konsumen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* ==================== 6. DAFTAR KARTU ANTREAN SPK RANTAI PASOK ==================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {allOrders.map((order) => {
          const isPurchasingStep = ['WAITING_APPROVAL', 'WAITING_PURCHASING'].includes(order.productionStatus);
          const isShippingStep = ['QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING'].includes(order.productionStatus);

          return (
            <div
              key={order.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-black text-teal-700 block">
                      {order.spkNumber || order.id}
                    </span>
                    <h4 className="font-black text-sm text-slate-900 leading-snug mt-0.5">
                      {order.customerName}
                    </h4>
                    <p className="text-[11px] text-slate-500">{order.organization || 'Konsumen Perorangan'}</p>
                  </div>

                  <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black border ${
                    isPurchasingStep
                      ? 'bg-teal-100 text-teal-800 border-teal-300'
                      : 'bg-sky-100 text-sky-800 border-sky-300'
                  }`}>
                    {isPurchasingStep ? 'BELANJA KAIN' : 'SIAP EXPEDISI'}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-600">Produk:</span>
                    <span className="text-slate-900">{order.productType} ({order.totalQty} Pcs)</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Kebutuhan Bahan:</span>
                    <span className="font-semibold text-teal-700">{order.fabricType || 'Standar'} - {order.fabricColor || 'Warna'}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Estimasi Kebutuhan:</span>
                    <span className="font-bold text-slate-800">
                      {order.totalQty ? Math.ceil(order.totalQty * 0.3) : 10} Kg Kain
                    </span>
                  </div>
                </div>

                {isShippingStep && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Kurir Pengiriman:</span>
                      <select
                        value={courierInputs[order.id] || order.courier || 'J&T Cargo'}
                        onChange={(e) => setCourierInputs({ ...courierInputs, [order.id]: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none"
                      >
                        <option value="J&T Cargo">J&T Cargo (Pabrik)</option>
                        <option value="JNE Trucking">JNE Trucking (JTR)</option>
                        <option value="SiCepat Gokil">SiCepat Gokil</option>
                        <option value="Indah Logistik">Indah Logistik</option>
                        <option value="Lalamove / Deliveree">Lalamove / Deliveree</option>
                        <option value="Ambil Sendiri">Ambil Sendiri di Pabrik</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-600">Input Nomor Resi Pelacakan:</label>
                        <button
                          type="button"
                          disabled={isSavingResi[order.id]}
                          onClick={async () => {
                            const resi = (resiInputs[order.id] !== undefined ? resiInputs[order.id] : (order.trackingNumber || '')).trim();
                            const cour = (courierInputs[order.id] || order.courier || 'J&T Cargo').trim();
                            if (!resi) {
                              alert('Silakan ketik nomor resi terlebih dahulu.');
                              return;
                            }
                            setIsSavingResi((prev) => ({ ...prev, [order.id]: true }));
                            try {
                              const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  trackingNumber: resi,
                                  shippingTrackingNumber: resi,
                                  courier: cour,
                                  shippingCourier: cour,
                                  currentDepartmentNotice: `Nomor Resi Ekspedisi ${cour}: ${resi} telah diinput oleh Tim Shipping.`,
                                }),
                              });
                              if (res.ok) {
                                alert(`Nomor resi ${resi} (${cour}) berhasil disimpan dan disinkronkan ke server.`);
                              }
                            } catch (e) {
                              console.error(e);
                              alert('Gagal menyimpan nomor resi.');
                            } finally {
                              setIsSavingResi((prev) => ({ ...prev, [order.id]: false }));
                            }
                          }}
                          className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] shadow-2xs cursor-pointer disabled:opacity-50"
                        >
                          {isSavingResi[order.id] ? 'Menyimpan...' : 'Simpan Resi'}
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Contoh: JT99882211..."
                        value={resiInputs[order.id] !== undefined ? resiInputs[order.id] : (order.trackingNumber || '')}
                        onChange={(e) => setResiInputs({ ...resiInputs, [order.id]: e.target.value })}
                        className="rounded-xl border border-sky-300 bg-white p-2 text-xs font-mono font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewSpk(order)}
                    className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition-colors cursor-pointer text-center"
                  >
                    Detail SPK
                  </button>

                  {isPurchasingStep && onOpenBarcodeScanner && (
                    <button
                      type="button"
                      onClick={() => onOpenBarcodeScanner(order.id)}
                      className="p-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 transition-colors cursor-pointer"
                      title="Scan Barcode Bahan Masuk"
                    >
                      <Scan className="h-4 w-4" />
                    </button>
                  )}

                  {isShippingStep && onOpenShippingLabel && (
                    <button
                      type="button"
                      onClick={() => onOpenShippingLabel(order)}
                      className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-colors cursor-pointer"
                      title="Cetak Label Pengiriman"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {isPurchasingStep && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPurchasingOrder(order);
                      setIsPurchasingModalOpen(true);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    title="Input rincian belanja bahan & aksesoris untuk SPK ini otomatis ke Gudang Bahan Baku"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-teal-600" />
                    <span>Catat Belanja Bahan &rarr; Masuk Gudang</span>
                  </button>
                )}

                {/* Tombol Estafetkan */}
                {isPurchasingStep ? (
                  <button
                    type="button"
                    onClick={() => {
                      onAdvanceRelay(
                        order.id,
                        'CUTTING',
                        'Bahan kain, benang & aksesoris telah lengkap di gudang. Diteruskan ke Meja Potong / Cutting!'
                      );
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <span>Bahan Siap &rarr; Oper ke Meja Cutting</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const resi = (resiInputs[order.id] !== undefined ? resiInputs[order.id] : (order.trackingNumber || '')).trim();
                      const cour = (courierInputs[order.id] || order.courier || 'J&T Cargo').trim();
                      const noticeMsg = `Paket pesanan telah diserahkan ke ${cour} (${resi ? 'Resi: ' + resi : 'Siap Kirim'}). Pesanan selesai 100%!`;

                      try {
                        fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            productionStatus: 'COMPLETED',
                            currentDepartmentNotice: noticeMsg,
                            trackingNumber: resi,
                            shippingTrackingNumber: resi,
                            courier: cour,
                            shippingCourier: cour,
                            paymentStatus: 'PAID',
                            remainingAmount: 0,
                            isCustomerAcc: true,
                            spkApprovalStatus: 'APPROVED',
                          }),
                        }).catch(() => {});
                      } catch {}

                      onAdvanceRelay(
                        order.id,
                        'COMPLETED',
                        noticeMsg,
                        undefined,
                        {
                          trackingNumber: resi,
                          shippingTrackingNumber: resi,
                          courier: cour,
                          shippingCourier: cour as any,
                          paymentStatus: 'PAID',
                          remainingAmount: 0,
                        }
                      );
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <span>Serahkan ke Kurir &rarr; Order Selesai</span>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {allOrders.length === 0 && (
          <div className="col-span-full p-12 text-center rounded-3xl border border-dashed border-slate-300 bg-white space-y-2">
            <Boxes className="h-10 w-10 text-teal-400 mx-auto" />
            <h4 className="font-black text-slate-800 text-sm">Tidak Ada Antrean Rantai Pasok</h4>
            <p className="text-xs text-slate-500">Semua bahan baku dan paket ekspedisi telah terselesaikan!</p>
          </div>
        )}
      </div>
      </div>
      )}

      {/* ==================== 7. MODAL INPUT CATAT HASIL PRESS BARU ==================== */}
      {isNewPressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-6">
            <div className="flex items-center justify-between bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-emerald-300 stroke-[2.5]" />
                <h3 className="text-base font-black text-white">
                  Catat Hasil Press & Pengajuan Bonus
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNewPressModalOpen(false);
                  setNewPressSpk('');
                  setNewPressCustomer('');
                  setNewPressCategory('KAOS');
                  setNewPressQty(1);
                  setNewPressIsOvertime(false);
                  setNewPressOvertimeHours(1);
                  setNewPressNotes('');
                  setNewPressPhoto('');
                }}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePressRecord} className="p-6 space-y-4">
              {/* Petugas Press */}
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-amber-800 font-bold uppercase block">Petugas Heat Press:</span>
                  <span className="font-black text-slate-900">Faisal Akbar (Purchasing & Shipping)</span>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-amber-200 text-amber-900 font-bold text-[10px]">
                  ID: ARM-EMP-243354
                </span>
              </div>

              {/* Pilihan Kategori Press */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Kategori Pekerjaan Press:</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewPressCategory('KAOS')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      newPressCategory === 'KAOS'
                        ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/30 font-black text-amber-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Shirt className="h-5 w-5 mx-auto mb-1 text-amber-600" />
                    <span className="text-xs block font-bold">Press Kaos</span>
                    <span className="text-[10px] text-amber-700 font-black">Rp 1.500/pcs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewPressCategory('TOTEBAG')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      newPressCategory === 'TOTEBAG'
                        ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-500/30 font-black text-orange-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ShoppingBag className="h-5 w-5 mx-auto mb-1 text-orange-600" />
                    <span className="text-xs block font-bold">Press Totebag</span>
                    <span className="text-[10px] text-orange-700 font-black">Rp 650/pcs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewPressCategory('SYAL_SLAYER')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      newPressCategory === 'SYAL_SLAYER'
                        ? 'bg-yellow-50 border-yellow-500 ring-2 ring-yellow-500/30 font-black text-yellow-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Sparkles className="h-5 w-5 mx-auto mb-1 text-yellow-600" />
                    <span className="text-xs block font-bold">Press Syal/Slayer</span>
                    <span className="text-[10px] text-yellow-700 font-black">Rp 450/pcs</span>
                  </button>
                </div>
              </div>

              {/* Rujukan SPK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nomor SPK (Opsional):</label>
                  <select
                    value={newPressSpk}
                    onChange={(e) => {
                      const spk = e.target.value;
                      setNewPressSpk(spk);
                      const matched = orders.find((o) => o.spkNumber === spk);
                      if (matched) {
                        setNewPressCustomer(matched.customerName);
                        if (matched.totalQty) setNewPressQty(matched.totalQty);
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">-- Pilih dari Daftar SPK --</option>
                    {orders.map((o) => (
                      <option key={o.id} value={o.spkNumber || o.id}>
                        {o.spkNumber || o.id} - {o.customerName} ({o.productType})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nama Konsumen / Instansi:</label>
                  <input
                    type="text"
                    placeholder="Contoh: Telkom University"
                    value={newPressCustomer}
                    onChange={(e) => setNewPressCustomer(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
              </div>

              {/* Jumlah Qty & Kalkulasi Live Bonus */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Jumlah Pcs yang Selesai Dipress:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={newPressQty}
                      onChange={(e) => setNewPressQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-24 rounded-xl border border-amber-300 bg-white p-1.5 text-center text-sm font-black font-mono focus:outline-none"
                    />
                    <span className="text-xs font-bold text-slate-600">Pcs</span>
                  </div>
                </div>

                {/* Checkbox Lembur */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newPressIsOvertime}
                      onChange={(e) => setNewPressIsOvertime(e.target.checked)}
                      className="h-4 w-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-800">Dikerjakan Saat Lembur / Overtime Pabrik</span>
                  </label>

                  {newPressIsOvertime && (
                    <div className="flex items-center justify-between pl-6 text-xs animate-in fade-in duration-150">
                      <span className="text-slate-600 font-medium">Lama Jam Lembur (@ Rp 15.000/jam):</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={newPressOvertimeHours}
                          onChange={(e) => setNewPressOvertimeHours(Math.max(1, parseInt(e.target.value, 10) || 1))}
                          className="w-16 rounded-xl border border-rose-300 bg-white p-1 text-center text-xs font-mono font-bold"
                        />
                        <span className="text-slate-600 font-bold">Jam</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Total Estimasi Bonus */}
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Estimasi Bonus Total:</span>
                  <div className="text-right">
                    <span className="text-lg font-black text-emerald-700 font-mono">
                      +{formatRupiah((newPressQty * PRESS_RATES[newPressCategory].ratePerPcs) + (newPressIsOvertime ? newPressOvertimeHours * 15000 : 0))}
                    </span>
                    <span className="block text-[9px] text-slate-500">
                      {newPressQty} pcs × {formatRupiah(PRESS_RATES[newPressCategory].ratePerPcs)}
                      {newPressIsOvertime && ` + Lembur ${newPressOvertimeHours}j (${formatRupiah(newPressOvertimeHours * 15000)})`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Upload Foto Bukti Press */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Foto Bukti Hasil Press (Wajib untuk ACC):</span>
                  <span className="text-[10px] text-amber-700 font-medium">Bisa foto langsung dari HP</span>
                </label>

                <div className="flex items-center gap-3">
                  <label className="flex-1 flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-50 transition-colors cursor-pointer text-center">
                    <Camera className="h-6 w-6 text-amber-600 mb-1" />
                    <span className="text-xs font-bold text-amber-900">Ambil Foto / Pilih Gambar</span>
                    <span className="text-[10px] text-amber-700">Format JPG, PNG, WEBP</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>

                  {newPressPhoto && (
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-slate-300 shadow-sm shrink-0">
                      <img src={newPressPhoto} alt="Preview Bukti" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewPressPhoto('')}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-black transition-colors"
                        title="Hapus foto"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Catatan Tambahan */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Catatan Pengerjaan (Opsional):</label>
                <input
                  type="text"
                  placeholder="Contoh: Selesai batch 1 polyflex warna emas, hasil rapi presisi"
                  value={newPressNotes}
                  onChange={(e) => setNewPressNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Tombol Simpan */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewPressModalOpen(false);
                    setNewPressSpk('');
                    setNewPressCustomer('');
                    setNewPressCategory('KAOS');
                    setNewPressQty(1);
                    setNewPressIsOvertime(false);
                    setNewPressOvertimeHours(1);
                    setNewPressNotes('');
                    setNewPressPhoto('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 hover:from-emerald-300 hover:to-teal-200 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  Kirim Pengajuan Hasil Press
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 8. MODAL LIHAT BUKTI FOTO & VERIFIKASI ACC ==================== */}
      {selectedProofRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-6">
            <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-black text-white">
                  Verifikasi Bukti Foto Press & ACC
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProofRecord(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Foto Bukti Resolusi Penuh */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 flex items-center justify-center">
                {selectedProofRecord.photoProofUrl ? (
                  <img
                    src={selectedProofRecord.photoProofUrl}
                    alt="Bukti Foto"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6 text-slate-400 space-y-1">
                    <ImageIcon className="h-8 w-8 mx-auto" />
                    <p className="text-xs">Foto bukti tidak tersedia</p>
                  </div>
                )}
              </div>

              {/* Rincian Pengajuan */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Nomor SPK:</span>
                  <span className="font-mono font-black text-amber-700">{selectedProofRecord.spkNumber || 'SPK Manual'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Konsumen:</span>
                  <span className="font-bold text-slate-900">{selectedProofRecord.customerName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Kategori & Qty:</span>
                  <span className="font-black text-slate-900">{selectedProofRecord.categoryLabel} ({selectedProofRecord.qty} Pcs)</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Nilai Bonus Press:</span>
                  <span className="font-mono font-black text-emerald-700 text-sm">+{formatRupiah(selectedProofRecord.totalBonus)}</span>
                </div>
                {selectedProofRecord.isOvertime && (
                  <div className="flex justify-between items-center">
                    <span className="text-rose-600 font-bold">Bonus Lembur:</span>
                    <span className="font-mono font-black text-rose-700">+{formatRupiah(selectedProofRecord.overtimeBonus || 0)} ({selectedProofRecord.overtimeHours} Jam)</span>
                  </div>
                )}
                {selectedProofRecord.notes && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-500 block">Catatan Petugas:</span>
                    <p className="italic text-slate-700 font-medium mt-0.5">&quot;{selectedProofRecord.notes}&quot;</p>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-slate-500">Status Saat Ini:</span>
                  <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                    selectedProofRecord.status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : selectedProofRecord.status === 'PENDING_ACC'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {selectedProofRecord.status === 'APPROVED' ? 'DI-ACC RESMI' : selectedProofRecord.status === 'PENDING_ACC' ? 'MENUNGGU ACC' : 'DITOLAK'}
                  </span>
                </div>
              </div>

              {/* Action Buttons Verifikasi ACC oleh Admin/Owner */}
              <div className="pt-2 space-y-2">
                {selectedProofRecord.status === 'PENDING_ACC' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRejectRecord(selectedProofRecord.id)}
                      className="flex-1 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ThumbsDown className="h-4 w-4" />
                      <span>Tolak Bukti</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveRecord(selectedProofRecord.id)}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Setujui (ACC Bonus)</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedProofRecord(null)}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Tutup Tampilan Bukti
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Catat Belanja Bahan Baku & Aksesoris */}
      <PurchasingMaterialModal
        isOpen={isPurchasingModalOpen}
        onClose={() => {
          setIsPurchasingModalOpen(false);
          setSelectedPurchasingOrder(null);
        }}
        order={selectedPurchasingOrder}
        onSuccess={() => {
          setIsPurchasingModalOpen(false);
          setSelectedPurchasingOrder(null);
        }}
      />

      {/* ==================== MODAL LIGHTBOX FOTO NOTA ==================== */}
      {selectedReceiptLightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-6">
            <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-black text-white">
                  Bukti Fisik Nota Belanja
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceiptLightbox(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 max-h-[60vh] flex items-center justify-center">
                <img
                  src={selectedReceiptLightbox.imageUrl}
                  alt="Bukti Nota"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                {selectedReceiptLightbox.spkNumber && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-bold">Nomor SPK:</span>
                    <span className="font-mono font-black text-teal-800">{selectedReceiptLightbox.spkNumber}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold">Tanggal:</span>
                  <span className="font-bold text-slate-800">{selectedReceiptLightbox.date}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold">Keterangan:</span>
                  <span className="font-bold text-slate-900">{selectedReceiptLightbox.description}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="text-slate-500 font-bold">Nominal Belanja:</span>
                  <span className="font-mono font-black text-rose-700 text-sm">
                    {formatRupiah(selectedReceiptLightbox.amount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReceiptLightbox(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Tutup Tampilan Bukti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL EDIT TRANSAKSI BELANJA ==================== */}
      {editingExpenseTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-6">
            <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-black text-white">
                  Edit Catatan Pengeluaran Purchasing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingExpenseTx(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditExpense} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tanggal Transaksi:</label>
                <input
                  type="date"
                  value={editingExpenseTx.date || ''}
                  onChange={(e) => setEditingExpenseTx({ ...editingExpenseTx, date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Akun Kas / Pembayaran:</label>
                <select
                  value={editingExpenseTx.bankAccount || 'BCA'}
                  onChange={(e) => setEditingExpenseTx({ ...editingExpenseTx, bankAccount: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 font-bold"
                >
                  <option value="BCA">KAS BANK BCA (2833-303-856)</option>
                  <option value="MANDIRI">KAS BANK MANDIRI (132-05-5700775-5)</option>
                  <option value="PETTY_CASH">PETTY CASH (Kasir Workshop)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nomor SPK Terkait (Opsional):</label>
                <input
                  type="text"
                  value={editingExpenseTx.spkNumber || ''}
                  onChange={(e) => setEditingExpenseTx({ ...editingExpenseTx, spkNumber: e.target.value })}
                  placeholder="Contoh: SPK-202611-040"
                  className="w-full rounded-xl border border-slate-300 p-2 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori Akuntansi:</label>
                <input
                  type="text"
                  value={editingExpenseTx.category || ''}
                  onChange={(e) => setEditingExpenseTx({ ...editingExpenseTx, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nominal Pengeluaran (Rp):</label>
                <input
                  type="number"
                  min="1"
                  value={editingExpenseTx.amount || 0}
                  onChange={(e) => setEditingExpenseTx({ ...editingExpenseTx, amount: Number(e.target.value) })}
                  className="w-full rounded-xl border-2 border-amber-300 bg-amber-50/50 p-2 text-sm font-black font-mono text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan / Rincian:</label>
                <textarea
                  rows={2}
                  value={editingExpenseTx.description || ''}
                  onChange={(e) => setEditingExpenseTx({ ...editingExpenseTx, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 font-medium"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingExpenseTx(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-md cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL INPUT CEPAT TRANSAKSI BELANJA ==================== */}
      {isQuickExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-6">
            <div className="flex items-center justify-between bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                <h3 className="text-sm font-black text-white">
                  Input Cepat Belanja Bahan / Bon Toko
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickExpenseOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickExpense} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tautkan ke SPK (Opsional):</label>
                <select
                  value={quickSpkNumber}
                  onChange={(e) => setQuickSpkNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 font-semibold bg-white"
                >
                  <option value="">-- Tanpa Tautan SPK (Umum Workshop) --</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.spkNumber || o.id}>
                      {o.spkNumber || o.id} - {o.customerName} ({o.productType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Toko / Suplier:</label>
                  <input
                    type="text"
                    value={quickMerchant}
                    onChange={(e) => setQuickMerchant(e.target.value)}
                    placeholder="Nama toko..."
                    className="w-full rounded-xl border border-slate-300 p-2 font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Nota:</label>
                  <input
                    type="date"
                    value={quickDate}
                    onChange={(e) => setQuickDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Akun Kas / Pembayaran:</label>
                <select
                  value={quickAccount}
                  onChange={(e) => setQuickAccount(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 p-2 font-bold bg-white"
                >
                  <option value="BCA">KAS BANK BCA (2833-303-856)</option>
                  <option value="MANDIRI">KAS BANK MANDIRI (132-05-5700775-5)</option>
                  <option value="PETTY_CASH">PETTY CASH (Kasir Workshop)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori Belanja:</label>
                <select
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 font-bold bg-white"
                >
                  <option value="Bahan Baku Kain & Rib Utama">Bahan Baku Kain & Rib Utama</option>
                  <option value="Aksesoris, Kancing, Resleting & Benang">Aksesoris, Kancing, Resleting & Benang</option>
                  <option value="Perlengkapan Packing, Lakban & ATK">Perlengkapan Packing, Lakban & ATK</option>
                  <option value="Bensin, Transport & Ekspedisi Kargo">Bensin, Transport & Ekspedisi Kargo</option>
                  <option value="Alat & Perlengkapan Gudang / Toko">Alat & Perlengkapan Gudang / Toko</option>
                  <option value="Pengadaan Operasional Purchasing">Pengadaan Operasional Purchasing</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Total Biaya Pengeluaran (Rp):</label>
                <input
                  type="number"
                  min="1"
                  value={quickAmount || ''}
                  onChange={(e) => setQuickAmount(Number(e.target.value))}
                  placeholder="0"
                  className="w-full rounded-xl border-2 border-amber-300 bg-amber-50/50 p-2.5 text-base font-black font-mono text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan / Rincian Barang:</label>
                <textarea
                  rows={2}
                  value={quickDescription}
                  onChange={(e) => setQuickDescription(e.target.value)}
                  placeholder="Rincian belanja barang..."
                  className="w-full rounded-xl border border-slate-300 p-2 font-medium"
                />
              </div>

              {/* Upload Foto Bukti Nota */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Foto Bukti Nota Fisik (Opsional):</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 flex items-center justify-center gap-2 p-2.5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-50 cursor-pointer">
                    <Camera className="h-4 w-4 text-amber-600" />
                    <span className="font-bold text-amber-900">Pilih Foto / Buka Kamera</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setQuickReceiptPhoto(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                  {quickReceiptPhoto && (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-300 shrink-0">
                      <img src={quickReceiptPhoto} alt="Nota" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setQuickReceiptPhoto('')}
                        className="absolute top-0.5 right-0.5 p-0.5 bg-black/60 text-white rounded-full"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsQuickExpenseOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black shadow-md cursor-pointer"
                >
                  Simpan ke Buku Kas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
