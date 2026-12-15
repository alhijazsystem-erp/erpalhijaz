'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Wallet, 
  Building2, 
  ArrowUpRight, 
  ArrowDownRight, 
  Plus, 
  Minus, 
  Sparkles, 
  Filter, 
  Search, 
  Download, 
  Printer, 
  CheckCircle2, 
  Receipt, 
  Calendar, 
  FileSpreadsheet, 
  CreditCard, 
  TrendingUp, 
  Layers, 
  AlertCircle,
  Eye,
  Trash2,
  Edit2,
  X,
  Coins,
  ShieldCheck,
  Scale,
  ArrowRightLeft,
  Boxes,
  Camera,
  Upload,
  ExternalLink,
  RefreshCw,
  ArrowUpDown,
  ShoppingCart,
  Target,
  Volume2
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { playFinanceSuccessSound } from '@/lib/audioNotifications';
import { UserRole } from '@/lib/types';
import { triggerPrintDocument } from '@/lib/printPdfHelper';
import { MockOrder } from '@/lib/mockData';
import { AccountingReportsSuite } from '@/components/finance/AccountingReportsSuite';
import { ArmeyAppLogo } from '@/components/common/ArmeyAppLogo';
import { ImageLightboxModal, LightboxPhoto } from '@/components/common/ImageLightboxModal';
import { compressImageClient } from '@/lib/imageCompression';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { deduplicateTransactionsList } from '@/lib/orderFinanceReconciler';
import {
  PlCategoryId,
  PL_CATEGORIES_META,
  matchesPlCategory,
  calculatePlBreakdown,
  PlCategorySummaryItem,
} from '@/lib/plCategoryMatcher';

export type BankAccountKey = 'BCA' | 'MANDIRI' | 'PETTY_CASH';

export interface BankAccountMetadata {
  key: BankAccountKey;
  name: string;
  accountNumber: string;
  holderName: string;
  type: 'BANK' | 'CASH';
  badgeBg: string;
  badgeText: string;
  borderCol: string;
  gradientCol: string;
  accentCol: string;
}

export const OFFICIAL_BANK_ACCOUNTS: Record<BankAccountKey, BankAccountMetadata> = {
  BCA: {
    key: 'BCA',
    name: 'KAS BANK BCA',
    accountNumber: '2833-303-856',
    holderName: 'AL HIJAZ GARMENT',
    type: 'BANK',
    badgeBg: 'bg-blue-100 text-blue-900 border-blue-200',
    badgeText: 'text-blue-700',
    borderCol: 'border-blue-200',
    gradientCol: 'from-blue-900 via-indigo-950 to-slate-900',
    accentCol: 'text-blue-400',
  },
  MANDIRI: {
    key: 'MANDIRI',
    name: 'KAS BANK MANDIRI',
    accountNumber: '132-05-5700775-5',
    holderName: 'AL HIJAZ GARMENT',
    type: 'BANK',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-200',
    badgeText: 'text-amber-700',
    borderCol: 'border-amber-200',
    gradientCol: 'from-amber-950 via-slate-900 to-sky-950',
    accentCol: 'text-amber-400',
  },
  PETTY_CASH: {
    key: 'PETTY_CASH',
    name: 'PETTY CASH (KAS KECIL)',
    accountNumber: 'Brankas Tunai Workshop',
    holderName: 'AL HIJAZ GARMENT',
    type: 'CASH',
    badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    badgeText: 'text-emerald-700',
    borderCol: 'border-emerald-200',
    gradientCol: 'from-emerald-950 via-slate-900 to-teal-950',
    accentCol: 'text-emerald-400',
  },
};

export interface FinancialTransactionItem {
  id: string;
  date: string;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  description: string;
  bankAccount?: BankAccountKey;
  receiptUrl?: string;
  proofUrl?: string;
  attachmentUrl?: string;
  attachment_url?: string;
  foto_bukti?: string;
  orderId?: string;
  spkNumber?: string;
  operatorRole?: string;
  operatorName?: string;
  createdAt?: string;
}

interface ComprehensiveFinanceSuiteProps {
  currentRole: UserRole;
  transactions: FinancialTransactionItem[];
  orders?: MockOrder[];
  inventory?: any[];
  onAddTransaction: (tx: FinancialTransactionItem) => void;
  onUpdateTransaction?: (tx: FinancialTransactionItem) => void;
  onDeleteTransaction?: (txId: string) => void;
  onOpenReceiptOcr: () => void;
  onRefreshTransactions?: () => void | Promise<void>;
  initialTab?: 'buku_kas' | 'cash_flow' | 'accounting' | 'neraca' | 'neraca_saldo' | 'utang_piutang' | 'aset_tetap' | 'spk_costing';
}

export const FINANCE_CATEGORIES = {
  INCOME: [
    'Penerimaan Uang Muka (DP Order)',
    'Penerimaan Tambahan DP (DP Ke-2)',
    'Pelunasan Pesanan Konveksi',
    'Penjualan Retail / Ready Stock',
    'Cashback / Diskon Suplier Bahan',
    'Mutasi Antar Kas & Bank',
    'Pendapatan Lain-lain',
  ],
  EXPENSE: [
    'Bahan Baku Kain & Rib Utama',
    'Aksesoris, Kancing, Resleting & Benang',
    'Upah Cutting',
    'Upah Jahit',
    'Upah Finishing',
    'Upah Print Pres Sublim',
    'Makloon Jahit & CMT (Subkontrak)',
    'Maklon Cetak Sablon DTF & Plastisol',
    'Makloon Print Pres Sublim',
    'Maklon Bordir Komputer',
    'Makloon Finishing',
    'Biaya Cetak Percetakan',
    'Upah Borongan Potong & Jahit',
    'Gaji Staf Kantor & Manajemen',
    'Beban Sewa Kantor & Workshop',
    'Listrik Workshop 3 Phase & Internet',
    'Bensin, Transport & Ekspedisi Kargo',
    'Pemeliharaan & Servis Mesin Pabrik',
    'Perlengkapan Packing, Lakban & ATK',
    'Biaya Konsumsi & Lembur Workshop',
    'Biaya Administrasi Bank & Payment Gateway',
    'Mutasi Antar Kas & Bank',
    'Pengeluaran Lainnya',
  ],
};

/**
 * Normalisasi cerdas kategori pengeluaran (EXPENSE) agar transaksi dari:
 * - Scan OCR bon/struk (SPBU BBM, bon makan siang, toko kain, dll)
 * - Input manual teks bebas
 * - Varian nama kategori lama
 * Otomatis terpetakan dan terjumlahkan ke pos akun akuntansi yang tepat!
 */
export function mapExpenseToStandardCategory(rawCategory: string = '', rawDesc: string = ''): string {
  const cat = (rawCategory || '').trim();
  const desc = (rawDesc || '').trim();
  const combined = `${cat} ${desc}`.toLowerCase();

  // 1. Bensin, Transport & Ekspedisi Kargo (Mencakup BBM, SPBU, Pertalite, Pertamax, Solar, Tol, Parkir, Ojek, Kargo, Ongkir)
  if (
    cat === 'Bensin, Transport & Ekspedisi Kargo' ||
    cat === 'Bensin, Transport & Ekspedisi' ||
    combined.includes('bensin') ||
    combined.includes('bbm') ||
    combined.includes('spbu') ||
    combined.includes('pertalite') ||
    combined.includes('pertamax') ||
    combined.includes('solar') ||
    combined.includes('pertamina') ||
    combined.includes('shell') ||
    combined.includes('transport') ||
    combined.includes('ekspedisi') ||
    combined.includes('kargo') ||
    combined.includes('cargo') ||
    combined.includes('ongkir') ||
    combined.includes('tol') ||
    combined.includes('parkir') ||
    combined.includes('jne') ||
    combined.includes('jnt') ||
    combined.includes('sicepat') ||
    combined.includes('grab') ||
    combined.includes('gojek') ||
    combined.includes('ojek') ||
    combined.includes('maxim')
  ) {
    return 'Bensin, Transport & Ekspedisi Kargo';
  }

  // 2. Biaya Konsumsi & Lembur Workshop (Mencakup Makan Siang, Warung, Resto, Kopi, Snack, Dapur, Galon, Lembur)
  if (
    cat === 'Biaya Konsumsi & Lembur Workshop' ||
    cat === 'Konsumsi & Dapur' ||
    combined.includes('konsumsi') ||
    combined.includes('makan') ||
    combined.includes('warung') ||
    combined.includes('resto') ||
    combined.includes('nasi') ||
    combined.includes('kopi') ||
    combined.includes('dapur') ||
    combined.includes('snack') ||
    combined.includes('galon') ||
    combined.includes('air minum') ||
    combined.includes('catering') ||
    combined.includes('lembur')
  ) {
    return 'Biaya Konsumsi & Lembur Workshop';
  }

  // 3a. Maklon Bordir Komputer
  if (
    cat === 'Maklon Bordir Komputer' ||
    combined.includes('bordir') ||
    combined.includes('tajima') ||
    combined.includes('embroidery') ||
    combined.includes('stik bordir')
  ) {
    return 'Maklon Bordir Komputer';
  }

  // 3b. Maklon Cetak Sablon DTF & Plastisol
  if (
    cat === 'Maklon Cetak Sablon DTF & Plastisol' ||
    cat === 'Tinta & Sablon' ||
    combined.includes('sablon') ||
    combined.includes('dtf') ||
    combined.includes('plastisol') ||
    combined.includes('transfer film') ||
    combined.includes('tinta')
  ) {
    return 'Maklon Cetak Sablon DTF & Plastisol';
  }

  // 3c. Makloon Finishing (Subkontrak Steam, Gosok, QC & Packing Luar)
  if (
    cat === 'Makloon Finishing' ||
    combined.includes('maklon finishing') ||
    combined.includes('makloon finishing') ||
    combined.includes('subkontrak finishing') ||
    ((combined.includes('maklon') || combined.includes('makloon')) && (combined.includes('finishing') || combined.includes('steam') || combined.includes('gosok') || combined.includes('packing')))
  ) {
    return 'Makloon Finishing';
  }

  // 3d. Makloon Jahit & CMT (Subkontrak)
  if (
    cat === 'Makloon Jahit & CMT (Subkontrak)' ||
    combined.includes('maklon jahit') ||
    combined.includes('makloon jahit') ||
    combined.includes('cmt') ||
    (combined.includes('maklon') && combined.includes('jahit')) ||
    (combined.includes('makloon') && combined.includes('jahit'))
  ) {
    return 'Makloon Jahit & CMT (Subkontrak)';
  }

  // 3e. Upah Cutting (Meja Potong Kain & Pola)
  if (
    cat === 'Upah Cutting' ||
    combined.includes('upah cutting') ||
    combined.includes('ongkos cutting') ||
    combined.includes('upah potong') ||
    combined.includes('ongkos potong') ||
    combined.includes('potong kain') ||
    combined.includes('meja potong') ||
    combined.includes('bikin pola')
  ) {
    return 'Upah Cutting';
  }

  // 3f. Upah Jahit (Penjahit & Operator Sewing)
  if (
    cat === 'Upah Jahit' ||
    combined.includes('upah jahit') ||
    combined.includes('ongkos jahit') ||
    combined.includes('upah penjahit') ||
    combined.includes('jahit rakit') ||
    combined.includes('sewing')
  ) {
    return 'Upah Jahit';
  }

  // 3g. Upah Finishing (Buang Benang, Kancing, Gosok Steam, QC & Packing)
  if (
    cat === 'Upah Finishing' ||
    combined.includes('upah finishing') ||
    combined.includes('ongkos finishing') ||
    combined.includes('buang benang') ||
    combined.includes('pasang kancing') ||
    combined.includes('steam packing') ||
    combined.includes('gosok uap') ||
    combined.includes('qc finishing')
  ) {
    return 'Upah Finishing';
  }

  // 3h. Upah Print Pres Sublim (Pekerjaan Pres & Sublimasi Tim Internal Workshop)
  if (
    cat === 'Upah Print Pres Sublim' ||
    combined.includes('upah print pres') ||
    combined.includes('upah print press') ||
    combined.includes('upah sublim') ||
    combined.includes('ongkos pres sublim') ||
    combined.includes('ongkos press sublim') ||
    (combined.includes('upah') && combined.includes('sublim'))
  ) {
    return 'Upah Print Pres Sublim';
  }

  // 3i. Makloon Print Pres Sublim (Subkontrak Printing Sublimasi Luar)
  if (
    cat === 'Makloon Print Pres Sublim' ||
    combined.includes('maklon sublim') ||
    combined.includes('makloon sublim') ||
    combined.includes('print sublim') ||
    combined.includes('cetak sublim') ||
    combined.includes('press sublim') ||
    combined.includes('pres sublim') ||
    combined.includes('sublimasi') ||
    combined.includes('sublim') ||
    ((combined.includes('maklon') || combined.includes('makloon')) && (combined.includes('pres') || combined.includes('press') || combined.includes('sublim')))
  ) {
    return 'Makloon Print Pres Sublim';
  }

  // 3j. Biaya Cetak Percetakan (Nota, Brosur, Banner, Stiker, Dokumen & Percetakan Luar)
  if (
    cat === 'Biaya Cetak Percetakan' ||
    combined.includes('biaya cetak percetakan') ||
    combined.includes('biaya percetakan') ||
    combined.includes('percetakan') ||
    combined.includes('cetak nota') ||
    combined.includes('cetak brosur') ||
    combined.includes('cetak banner') ||
    combined.includes('cetak stiker') ||
    combined.includes('cetak spanduk') ||
    combined.includes('fotocopy') ||
    combined.includes('print dokumen')
  ) {
    return 'Biaya Cetak Percetakan';
  }

  // Fallback Maklon umum lama
  if (cat === 'Maklon Sablon DTF & Bordir Tajima' || combined.includes('maklon') || combined.includes('makloon')) {
    return 'Maklon Cetak Sablon DTF & Plastisol';
  }

  // 4. Bahan Baku Kain & Rib Utama
  if (
    cat === 'Bahan Baku Kain & Rib Utama' ||
    (cat === 'Bahan Baku & Aksesoris' && (combined.includes('kain') || combined.includes('cotton') || combined.includes('combed') || combined.includes('drill'))) ||
    combined.includes('kain') ||
    combined.includes('combed') ||
    combined.includes('drill') ||
    combined.includes('fleece') ||
    combined.includes('lacoste') ||
    combined.includes('cotton') ||
    combined.includes('rib') ||
    combined.includes('bahan baku')
  ) {
    return 'Bahan Baku Kain & Rib Utama';
  }

  // 5. Aksesoris, Kancing, Resleting & Benang
  if (
    cat === 'Aksesoris, Kancing, Resleting & Benang' ||
    cat === 'Bahan Baku & Aksesoris' ||
    combined.includes('aksesoris') ||
    combined.includes('kancing') ||
    combined.includes('resleting') ||
    combined.includes('zipper') ||
    combined.includes('benang') ||
    combined.includes('label') ||
    combined.includes('hangtag') ||
    combined.includes('tali')
  ) {
    return 'Aksesoris, Kancing, Resleting & Benang';
  }

  // 6. Upah Borongan Potong & Jahit
  if (
    cat === 'Upah Borongan Potong & Jahit' ||
    combined.includes('borongan') ||
    combined.includes('jahit') ||
    combined.includes('potong') ||
    combined.includes('cutting') ||
    combined.includes('sewing') ||
    combined.includes('finishing') ||
    combined.includes('upah penjahit')
  ) {
    return 'Upah Borongan Potong & Jahit';
  }

  // 7. Gaji Staf Kantor & Manajemen
  if (
    cat === 'Gaji Staf Kantor & Manajemen' ||
    cat === 'Gaji & Upah' ||
    combined.includes('gaji') ||
    combined.includes('payroll') ||
    combined.includes('staf') ||
    combined.includes('manajemen') ||
    combined.includes('admin') ||
    combined.includes('kasbon')
  ) {
    return 'Gaji Staf Kantor & Manajemen';
  }

  // 8. Beban Sewa Kantor & Workshop
  if (
    cat === 'Beban Sewa Kantor & Workshop' ||
    cat === 'Beban Sewa Kantor' ||
    cat === 'Sewa Kantor' ||
    cat === 'Sewa Gedung' ||
    cat === 'Sewa Tempat' ||
    cat === 'Sewa Workshop' ||
    combined.includes('sewa kantor') ||
    combined.includes('sewa workshop') ||
    combined.includes('sewa gedung') ||
    combined.includes('sewa tempat') ||
    combined.includes('sewa ruko') ||
    combined.includes('sewa gudang') ||
    combined.includes('sewa pabrik') ||
    combined.includes('sewa bangunan') ||
    combined.includes('kontrakan') ||
    (combined.includes('sewa') && (combined.includes('kantor') || combined.includes('workshop') || combined.includes('gedung') || combined.includes('ruko') || combined.includes('bangunan') || combined.includes('tempat') || combined.includes('toko') || combined.includes('pabrik')))
  ) {
    return 'Beban Sewa Kantor & Workshop';
  }

  // 8. Listrik Workshop 3 Phase & Internet
  if (
    cat === 'Listrik Workshop 3 Phase & Internet' ||
    combined.includes('listrik') ||
    combined.includes('pln') ||
    combined.includes('token') ||
    combined.includes('internet') ||
    combined.includes('wifi') ||
    combined.includes('indihome')
  ) {
    return 'Listrik Workshop 3 Phase & Internet';
  }

  // 9. Pemeliharaan & Servis Mesin Pabrik
  if (
    cat === 'Pemeliharaan & Servis Mesin Pabrik' ||
    cat === 'Perawatan Mesin' ||
    combined.includes('servis') ||
    combined.includes('maintenance') ||
    combined.includes('mesin') ||
    combined.includes('oli') ||
    combined.includes('jarum') ||
    combined.includes('sparepart') ||
    combined.includes('dinamo') ||
    combined.includes('obras')
  ) {
    return 'Pemeliharaan & Servis Mesin Pabrik';
  }

  // 10. Perlengkapan Packing, Lakban & ATK
  if (
    cat === 'Perlengkapan Packing, Lakban & ATK' ||
    cat === 'Perlengkapan Packing & ATK' ||
    combined.includes('packing') ||
    combined.includes('lakban') ||
    combined.includes('atk') ||
    combined.includes('plastik') ||
    combined.includes('kardus') ||
    combined.includes('spidol') ||
    combined.includes('nota') ||
    combined.includes('kertas')
  ) {
    return 'Perlengkapan Packing, Lakban & ATK';
  }

  // 11. Biaya Administrasi Bank & Payment Gateway
  if (
    cat === 'Biaya Administrasi Bank & Payment Gateway' ||
    combined.includes('admin bank') ||
    combined.includes('administrasi') ||
    combined.includes('biaya transfer') ||
    combined.includes('payment gateway') ||
    combined.includes('midtrans')
  ) {
    return 'Biaya Administrasi Bank & Payment Gateway';
  }

  // 12. Mutasi Antar Kas & Bank
  if (
    cat === 'Mutasi Antar Kas & Bank' ||
    combined.includes('mutasi') ||
    combined.includes('tarik tunai') ||
    combined.includes('setor tunai')
  ) {
    return 'Mutasi Antar Kas & Bank';
  }

  // Default pengeluaran operasional umum lainnya (termasuk "Operasional Workshop" tanpa rincian khusus)
  return 'Pengeluaran Lainnya';
}

/**
 * Normalisasi kategori penerimaan (INCOME)
 */
export function mapIncomeToStandardCategory(rawCategory: string = '', rawDesc: string = ''): string {
  const cat = (rawCategory || '').trim();
  const desc = (rawDesc || '').trim();
  const combined = `${cat} ${desc}`.toLowerCase();

  if (
    cat === 'Penerimaan Tambahan DP (DP Ke-2)' ||
    combined.includes('tambahan dp') ||
    combined.includes('dp ke-2') ||
    combined.includes('dp 2') ||
    combined.includes('dp kedua')
  ) {
    return 'Penerimaan Tambahan DP (DP Ke-2)';
  }

  if (
    cat === 'Penerimaan Uang Muka (DP Order)' ||
    combined.includes('dp') ||
    combined.includes('uang muka') ||
    combined.includes('down payment')
  ) {
    return 'Penerimaan Uang Muka (DP Order)';
  }

  if (
    cat === 'Pelunasan Pesanan Konveksi' ||
    combined.includes('pelunasan') ||
    combined.includes('lunas') ||
    combined.includes('sisa bayar')
  ) {
    return 'Pelunasan Pesanan Konveksi';
  }

  if (
    cat === 'Penjualan Retail / Ready Stock' ||
    combined.includes('retail') ||
    combined.includes('ready stock') ||
    combined.includes('eceran') ||
    combined.includes('toko')
  ) {
    return 'Penjualan Retail / Ready Stock';
  }

  if (
    cat === 'Cashback / Diskon Suplier Bahan' ||
    combined.includes('cashback') ||
    combined.includes('diskon') ||
    combined.includes('suplier') ||
    combined.includes('potongan')
  ) {
    return 'Cashback / Diskon Suplier Bahan';
  }

  if (
    cat === 'Mutasi Antar Kas & Bank' ||
    combined.includes('mutasi')
  ) {
    return 'Mutasi Antar Kas & Bank';
  }

  return 'Pendapatan Lain-lain';
}

// Helper untuk mengurutkan transaksi secara kronologis presisi & stabil
const getTxNumericTimestamp = (tx: FinancialTransactionItem): number => {
  if (tx.createdAt) {
    const t = new Date(tx.createdAt).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  const matchNum = String(tx.id || '').match(/(\d{10,13})/);
  if (matchNum) {
    const parsed = parseInt(matchNum[1], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  if (tx.date) {
    const d = new Date(tx.date).getTime();
    if (!isNaN(d)) return d;
  }
  return 0;
};

const compareTxChronological = (a: FinancialTransactionItem, b: FinancialTransactionItem): number => {
  // Bandingkan tanggal transaksi YYYY-MM-DD
  const dateComp = (a.date || '').localeCompare(b.date || '');
  if (dateComp !== 0) return dateComp;

  // Jika tanggal sama, bandingkan timestamp waktu pembuatan / id numerik
  const tA = getTxNumericTimestamp(a);
  const tB = getTxNumericTimestamp(b);
  if (tA !== tB) return tA - tB;

  // Tie breaker stabil: id string
  return String(a.id || '').localeCompare(String(b.id || ''));
};

export const ComprehensiveFinanceSuite: React.FC<ComprehensiveFinanceSuiteProps> = ({
  currentRole,
  transactions,
  orders = [],
  inventory = [],
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onOpenReceiptOcr,
  onRefreshTransactions,
  initialTab = 'buku_kas',
}) => {
  const [activeTab, setActiveTab] = useState<'buku_kas' | 'cash_flow' | 'accounting' | 'neraca' | 'neraca_saldo' | 'utang_piutang' | 'aset_tetap' | 'spk_costing'>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<'ALL' | BankAccountKey>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<PlCategoryId | null>(null);
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');
  const [isSyncingServer, setIsSyncingServer] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const handleSyncServer = async () => {
    setIsSyncingServer(true);
    setSyncFeedback(null);
    try {
      // 1. Fetch data mutasi terbaru dari API server (Server adalah Single Source of Truth)
      const res = await fetch(`/api/transactions?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const data = await res.json();
        const serverTxs = Array.isArray(data) ? data : (data.data || []);
        const serverDeletedIds = Array.isArray(data.deletedIds) ? data.deletedIds : [];
        if (typeof window !== 'undefined') {
          try {
            const curDelRaw = localStorage.getItem('armey_deleted_transaction_ids');
            const curDel = curDelRaw ? JSON.parse(curDelRaw) : [];
            const mergedDel = Array.from(new Set([...curDel, ...serverDeletedIds].map((s: any) => String(s).trim()))).filter(Boolean);
            localStorage.setItem('armey_deleted_transaction_ids', JSON.stringify(mergedDel));
            const mergedDelSet = new Set(mergedDel);
            const filteredServerTxs = (Array.isArray(serverTxs) ? serverTxs : []).filter((t: any) => t && t.id && !mergedDelSet.has(String(t.id).trim()));
            localStorage.setItem('armey_finance_transactions', JSON.stringify(filteredServerTxs));
          } catch (e) {}
        }
      }

      // 3. Panggil callback refresh parent jika ada
      if (onRefreshTransactions) {
        await onRefreshTransactions();
      }

      // 4. Trigger event storage agar modul lain dan page utama re-render seketika
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_finance_updated'));
      }

      setSyncFeedback('✅ Sinkronisasi Berhasil! Data kas cloud & HP telah diperbarui.');
      setTimeout(() => setSyncFeedback(null), 4000);
    } catch (err) {
      console.error('Error sync server:', err);
      setSyncFeedback('⚠️ Selesai dengan cache lokal.');
      setTimeout(() => setSyncFeedback(null), 3000);
    } finally {
      setIsSyncingServer(false);
    }
  };
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal State Tambah Transaksi Manual
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'INCOME' | 'EXPENSE'>('INCOME');
  const [formAccount, setFormAccount] = useState<BankAccountKey>('BCA');
  const [formCategory, setFormCategory] = useState(FINANCE_CATEGORIES.INCOME[0]);
  const [formAmount, setFormAmount] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formReceiptUrl, setFormReceiptUrl] = useState('');
  const [formOrderId, setFormOrderId] = useState('');
  const [formSpkNumber, setFormSpkNumber] = useState('');

  // Modal State Popup Sukses Catat Transaksi (Pemasukan / Pengeluaran)
  const [recordedSuccessTx, setRecordedSuccessTx] = useState<FinancialTransactionItem | null>(null);

  // Modal State Mutasi Antar Kas & Bank
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferFrom, setTransferFrom] = useState<BankAccountKey>('BCA');
  const [transferTo, setTransferTo] = useState<BankAccountKey>('MANDIRI');
  const [transferAmount, setTransferAmount] = useState<number>(0);
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [transferNotes, setTransferNotes] = useState('');

  // Modal State Edit Transaksi (Perbaikan Salah Input Nominal / Kategori)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinancialTransactionItem | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editAccount, setEditAccount] = useState<BankAccountKey>('BCA');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editDescription, setEditDescription] = useState('');
  const [editReceiptUrl, setEditReceiptUrl] = useState('');
  const [editOrderId, setEditOrderId] = useState('');
  const [editSpkNumber, setEditSpkNumber] = useState('');

  // Fallback orders jika prop orders belum selesai termuat dari server
  const [localFallbackOrders, setLocalFallbackOrders] = useState<MockOrder[]>([]);
  useEffect(() => {
    if (orders.length === 0 && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          setLocalFallbackOrders(JSON.parse(stored));
        }
      } catch {}
    }
  }, [orders.length]);

  const activeOrders = orders.length > 0 ? orders : localFallbackOrders;

  // Lightbox Photo Modal State
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);

  // Handler: Upload Bukti Nota Gambar untuk Form Tambah Transaksi
  const handleReceiptFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingReceipt(true);
    try {
      const compressed = await compressImageClient(file, 1400, 1400, 0.85);
      setFormReceiptUrl(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = (rev) => {
        if (rev.target?.result) setFormReceiptUrl(rev.target.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingReceipt(false);
      e.target.value = '';
    }
  };

  // Handler: Upload Bukti Nota Gambar untuk Form Edit Transaksi
  const handleEditReceiptFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingReceipt(true);
    try {
      const compressed = await compressImageClient(file, 1400, 1400, 0.85);
      setEditReceiptUrl(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = (rev) => {
        if (rev.target?.result) setEditReceiptUrl(rev.target.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingReceipt(false);
      e.target.value = '';
    }
  };

  // Modal State Hapus Transaksi
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingTx, setDeletingTx] = useState<FinancialTransactionItem | null>(null);

  const handleOpenEditModal = (tx: FinancialTransactionItem) => {
    setEditingTx(tx);
    setEditDate(tx.date || new Date().toISOString().split('T')[0]);
    setEditAccount(tx.bankAccount || 'BCA');
    setEditCategory(tx.category);
    setEditAmount(tx.amount || 0);
    setEditDescription(tx.description || '');
    setEditReceiptUrl(tx.receiptUrl || (tx as any).proofUrl || (tx as any).attachmentUrl || (tx as any).attachment_url || '');

    // Resolusi Relasi No. SPK yang sudah tersimpan
    const initialOrderId = tx.orderId || '';
    const initialSpkNumber = tx.spkNumber || '';
    let resolvedOrderId = initialOrderId;
    let resolvedSpk = initialSpkNumber;

    const allOrdersList = orders.length > 0 ? orders : localFallbackOrders;

    if (!resolvedOrderId && resolvedSpk) {
      const match = allOrdersList.find(
        (o) => (o.spkNumber && o.spkNumber.toLowerCase() === resolvedSpk.toLowerCase()) || o.id === resolvedSpk
      );
      if (match) {
        resolvedOrderId = match.id;
        resolvedSpk = match.spkNumber || match.id;
      }
    } else if (resolvedOrderId && !resolvedSpk) {
      const match = allOrdersList.find((o) => o.id === resolvedOrderId);
      if (match) {
        resolvedSpk = match.spkNumber || match.id;
      }
    }

    setEditOrderId(resolvedOrderId);
    setEditSpkNumber(resolvedSpk);
    setIsEditModalOpen(true);
  };

  const handleSaveEditTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    if (!editAmount || editAmount <= 0) {
      alert('Mohon masukkan nominal yang valid (lebih dari Rp 0).');
      return;
    }

    const updated: FinancialTransactionItem = {
      ...editingTx,
      date: editDate,
      bankAccount: editAccount,
      category: editCategory,
      amount: Number(editAmount),
      orderId: editOrderId && editOrderId !== '__MANUAL__' ? editOrderId : undefined,
      spkNumber: editSpkNumber.trim() || undefined,
      description: editDescription.trim() || `${editingTx.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'} (${editCategory})`,
      receiptUrl: editReceiptUrl.trim() || undefined,
    };

    if (onUpdateTransaction) {
      onUpdateTransaction(updated);
    }
    setIsEditModalOpen(false);
    setEditingTx(null);
  };

  const handleOpenDeleteModal = (tx: FinancialTransactionItem) => {
    setDeletingTx(tx);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!deletingTx) return;
    if (onDeleteTransaction) {
      onDeleteTransaction(deletingTx.id);
    }
    setIsDeleteModalOpen(false);
    setDeletingTx(null);
  };

  // 0. DEDUPLIKASI KETAT TRANSAKSI: Mencegah duplikasi data tampil di UI Buku Kas & Neraca Saldo
  const cleanTransactions = useMemo(() => {
    const { cleanList } = deduplicateTransactionsList(transactions, orders);
    return cleanList;
  }, [transactions, orders]);

  // 1. Kalkulasi Saldo Masing-masing Kas Bank (100% Real-Time & Balance)
  const bankStats = useMemo(() => {
    const stats: Record<BankAccountKey, { income: number; expense: number; balance: number; count: number }> = {
      BCA: { income: 0, expense: 0, balance: 0, count: 0 },
      MANDIRI: { income: 0, expense: 0, balance: 0, count: 0 },
      PETTY_CASH: { income: 0, expense: 0, balance: 0, count: 0 },
    };

    cleanTransactions.forEach((tx) => {
      // Default fallback jika data transaksi lama belum memiliki field bankAccount
      const accKey: BankAccountKey = tx.bankAccount || 'BCA';
      const target = stats[accKey] || stats.BCA;
      target.count += 1;
      if (tx.type === 'INCOME') {
        target.income += tx.amount || 0;
      } else {
        target.expense += tx.amount || 0;
      }
    });

    stats.BCA.balance = stats.BCA.income - stats.BCA.expense;
    stats.MANDIRI.balance = stats.MANDIRI.income - stats.MANDIRI.expense;
    stats.PETTY_CASH.balance = stats.PETTY_CASH.income - stats.PETTY_CASH.expense;

    const totalIncome = stats.BCA.income + stats.MANDIRI.income + stats.PETTY_CASH.income;
    const totalExpense = stats.BCA.expense + stats.MANDIRI.expense + stats.PETTY_CASH.expense;
    const totalBalance = totalIncome - totalExpense;

    return {
      accounts: stats,
      totalIncome,
      totalExpense,
      totalBalance,
    };
  }, [cleanTransactions]);

  // 2. Rekapitulasi Kategori Arus Kas Standar PSAK Laporan Laba Rugi
  const plBreakdown = useMemo(() => {
    return calculatePlBreakdown(cleanTransactions);
  }, [cleanTransactions]);

  // Handler Interaktif Klik Kategori Laba Rugi (Drill-Down ke Tabel Transaksi)
  const handleCategoryClick = (catId: PlCategoryId) => {
    if (selectedCategoryFilter === catId) {
      // Toggle off jika sudah aktif
      setSelectedCategoryFilter(null);
      setTypeFilter('ALL');
    } else {
      setSelectedCategoryFilter(catId);
      const meta = PL_CATEGORIES_META[catId];
      // Sesuaikan typeFilter agar tidak memblokir kategori yang dipilih
      setTypeFilter(meta.type);
      setTxPage(1);

      // Auto scroll halus ke seksi tabel mutasi agar pengguna langsung melihat rinciannya
      if (typeof window !== 'undefined') {
        setTimeout(() => {
          const tableSection = document.getElementById('cash-flow-table-section');
          if (tableSection) {
            tableSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
      }
    }
  };

  // 3. Filter Transaksi & Perhitungan Saldo Berjalan (Running Balance)
  const filteredTransactions = useMemo(() => {
    const list = cleanTransactions.filter((tx) => {
      if (!tx || !tx.id) return false;
      const amt = Number(tx.amount || 0);
      if (amt < 1000) return false; // Abaikan transaksi siluman / phantom < Rp 1.000
      if (!tx.category || String(tx.category).trim() === '') return false;
      if (!tx.description || String(tx.description).trim() === '' || String(tx.description).trim() === '-') return false;

      const accKey: BankAccountKey = tx.bankAccount || 'BCA';
      if (selectedAccountFilter !== 'ALL' && accKey !== selectedAccountFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) {
        return false;
      }
      // Filter Kategori Laporan Laba Rugi (PSAK)
      if (selectedCategoryFilter && !matchesPlCategory(tx, selectedCategoryFilter)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const descMatch = (tx.description || '').toLowerCase().includes(q);
        const catMatch = (tx.category || '').toLowerCase().includes(q);
        const amtMatch = (tx.amount || 0).toString().includes(q);
        const spkMatch = (tx.spkNumber || '').toLowerCase().includes(q) || (tx.orderId || '').toLowerCase().includes(q);
        if (!descMatch && !catMatch && !amtMatch && !spkMatch) return false;
      }
      return true;
    });

    // Urutkan transaksi secara stabil sesuai sortOrder (DESC: terbaru di atas, ASC: terlama di atas)
    return list.sort((a, b) => {
      const comp = compareTxChronological(a, b);
      return sortOrder === 'ASC' ? comp : -comp;
    });
  }, [cleanTransactions, selectedAccountFilter, typeFilter, selectedCategoryFilter, searchQuery, sortOrder]);

  // Pagination State untuk Buku Kas Umum (Max 10 baris per halaman)
  const [txPage, setTxPage] = useState<number>(1);
  const [txPageSize, setTxPageSize] = useState<number>(10);

  React.useEffect(() => {
    setTxPage(1);
  }, [selectedAccountFilter, typeFilter, selectedCategoryFilter, searchQuery, sortOrder]);

  const paginatedTransactions = useMemo(() => {
    if (txPageSize >= 999999) return filteredTransactions;
    const start = (txPage - 1) * txPageSize;
    return filteredTransactions.slice(start, start + txPageSize);
  }, [filteredTransactions, txPage, txPageSize]);

  // Saldo Berjalan (Running Balance): Dihitung dari transaksi terlama ke terbaru (kronologis ASC)
  // Menghasilkan saldo konsolidasi (seluruh kas/bank) dan saldo spesifik per rekening
  const runningBalances = useMemo(() => {
    // Urutkan seluruh transaksi kronologis murni (terlama -> terbaru)
    const chronologicalAll = [...cleanTransactions].sort(compareTxChronological);

    // 1. Saldo Konsolidasi (ALL)
    const consolidatedMap: Record<string, number> = {};
    let consolidatedBal = 0;
    chronologicalAll.forEach((tx) => {
      if (tx.type === 'INCOME') {
        consolidatedBal += tx.amount || 0;
      } else {
        consolidatedBal -= tx.amount || 0;
      }
      consolidatedMap[tx.id] = consolidatedBal;
    });

    // 2. Saldo per Rekening (BCA, MANDIRI, PETTY_CASH)
    const byAccountMap: Record<string, number> = {};
    const accBalances: Record<string, number> = {
      BCA: 0,
      MANDIRI: 0,
      PETTY_CASH: 0,
    };

    chronologicalAll.forEach((tx) => {
      const accKey = tx.bankAccount || 'BCA';
      if (accBalances[accKey] === undefined) accBalances[accKey] = 0;
      if (tx.type === 'INCOME') {
        accBalances[accKey] += tx.amount || 0;
      } else {
        accBalances[accKey] -= tx.amount || 0;
      }
      byAccountMap[tx.id] = accBalances[accKey];
    });

    return {
      consolidated: consolidatedMap,
      byAccount: byAccountMap,
    };
  }, [cleanTransactions]);

  // Handler Buka Modal Input Kas
  const handleOpenAddModal = (type: 'INCOME' | 'EXPENSE') => {
    setModalType(type);
    setFormCategory(type === 'INCOME' ? FINANCE_CATEGORIES.INCOME[0] : FINANCE_CATEGORIES.EXPENSE[0]);
    setFormAmount(0);
    setFormDescription('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormReceiptUrl('');
    setFormOrderId('');
    setFormSpkNumber('');
    setIsModalOpen(true);
  };

  // Handler Simpan Transaksi Baru
  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAmount || formAmount <= 0) {
      alert('Mohon masukkan nominal yang valid (lebih dari 0).');
      return;
    }

    const newTx: FinancialTransactionItem = {
      id: `tx-${Date.now()}`,
      date: formDate,
      type: modalType,
      category: formCategory,
      amount: Number(formAmount),
      description: formDescription.trim() || `${modalType === 'INCOME' ? 'Penerimaan Kas' : 'Pengeluaran'} (${formCategory})`,
      bankAccount: formAccount,
      receiptUrl: formReceiptUrl.trim() || undefined,
      orderId: formOrderId || undefined,
      spkNumber: formSpkNumber || undefined,
      operatorRole: 'admin',
      operatorName: 'Admin / Keuangan',
      createdAt: new Date().toISOString(),
    };

    onAddTransaction(newTx);
    setIsModalOpen(false);
    setRecordedSuccessTx(newTx);
    playFinanceSuccessSound(newTx.type);
  };

  // Handler Mutasi Antar Kas & Bank (BCA <-> MANDIRI <-> PETTY CASH)
  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferAmount || transferAmount <= 0) {
      alert('Mohon masukkan nominal mutasi yang valid (lebih dari Rp 0).');
      return;
    }
    if (transferFrom === transferTo) {
      alert('Rekening asal dan rekening tujuan mutasi tidak boleh sama.');
      return;
    }

    const fromAcc = OFFICIAL_BANK_ACCOUNTS[transferFrom];
    const toAcc = OFFICIAL_BANK_ACCOUNTS[transferTo];

    // Cek saldo rekening asal
    const currentBalanceFrom = bankStats.accounts[transferFrom].balance;
    if (transferAmount > currentBalanceFrom) {
      const confirmExceed = confirm(
        `⚠️ Peringatan: Nominal mutasi (${formatRupiah(transferAmount)}) melebihi saldo berjalan saat ini di ${fromAcc.name} (${formatRupiah(currentBalanceFrom)}).\n\nApakah Anda yakin tetap ingin melanjutkan mutasi ini?`
      );
      if (!confirmExceed) return;
    }

    const timestamp = new Date().toISOString();
    const notesDetail = transferNotes.trim() ? ` - ${transferNotes.trim()}` : '';

    // 1. Transaksi Pengeluaran dari Rekening Asal (EXPENSE)
    const txExpense: FinancialTransactionItem = {
      id: `tx-out-${Date.now()}`,
      date: transferDate,
      type: 'EXPENSE',
      category: 'Mutasi Antar Kas & Bank',
      amount: Number(transferAmount),
      description: `Mutasi Kas Keluar ke ${toAcc.name} (${toAcc.accountNumber})${notesDetail}`,
      bankAccount: transferFrom,
      createdAt: timestamp,
    };

    // 2. Transaksi Pemasukan ke Rekening Tujuan (INCOME)
    const txIncome: FinancialTransactionItem = {
      id: `tx-in-${Date.now() + 1}`,
      date: transferDate,
      type: 'INCOME',
      category: 'Mutasi Antar Kas & Bank',
      amount: Number(transferAmount),
      description: `Mutasi Kas Masuk dari ${fromAcc.name} (${fromAcc.accountNumber})${notesDetail}`,
      bankAccount: transferTo,
      createdAt: timestamp,
    };

    onAddTransaction(txExpense);
    setTimeout(() => {
      onAddTransaction(txIncome);
    }, 100);

    playFinanceSuccessSound('INCOME');
    alert(`MUTASI ANTAR KAS & BANK BERHASIL!\n\nNominal: ${formatRupiah(transferAmount)}\nDari: ${fromAcc.name}\nKe: ${toAcc.name}\n\nTotal saldo kas konsolidasi tetap stabil (tidak berubah) karena hanya perpindahan saldo antar rekening.`);
    setIsTransferModalOpen(false);
    setTransferAmount(0);
    setTransferNotes('');
  };

  // Handler Cetak / Export Rekap Buku Kas
  const handlePrintBukuKas = () => {
    triggerPrintDocument('printable-finance', 'Buku_Kas_Keuangan_ARMEY_CUSTOM');
  };

  // Render Tabel Mutasi Transaksi (Digunakan bersama di Buku Kas & Arus Kas)
  const renderTransactionsTableSection = (title: string, subtitle: string) => {
    return (
      <div id="cash-flow-table-section" className="space-y-4">
        {/* Header Seksi & Toolbar Filter */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Receipt className="h-4 w-4 text-indigo-600" />
                <span>{title}</span>
              </h3>
              <p className="text-[11px] text-slate-500">{subtitle}</p>
            </div>

            {/* Filter Cepat: Semua, Pemasukan Saja, Pengeluaran Saja */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('ALL');
                  setSelectedCategoryFilter(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  typeFilter === 'ALL' && !selectedCategoryFilter
                    ? 'bg-slate-900 text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua Transaksi ({cleanTransactions.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('INCOME');
                  if (selectedCategoryFilter && PL_CATEGORIES_META[selectedCategoryFilter].type !== 'INCOME') {
                    setSelectedCategoryFilter(null);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  typeFilter === 'INCOME' && !selectedCategoryFilter
                    ? 'bg-emerald-600 text-white shadow-xs font-black ring-2 ring-emerald-300'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span>+ Pemasukan Saja ({cleanTransactions.filter((t) => t.type === 'INCOME').length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('EXPENSE');
                  if (selectedCategoryFilter && PL_CATEGORIES_META[selectedCategoryFilter].type !== 'EXPENSE') {
                    setSelectedCategoryFilter(null);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  typeFilter === 'EXPENSE' && !selectedCategoryFilter
                    ? 'bg-rose-600 text-white shadow-xs font-black ring-2 ring-rose-300'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                <ArrowDownRight className="h-3.5 w-3.5" />
                <span>- Pengeluaran Saja ({cleanTransactions.filter((t) => t.type === 'EXPENSE').length})</span>
              </button>
            </div>
          </div>

          {/* Baris Filter Akun & Kolom Pencarian */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                <Filter className="h-3.5 w-3.5 text-indigo-600" />
                Filter Rekening:
              </span>

              <button
                type="button"
                onClick={() => setSelectedAccountFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedAccountFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Semua Akun
              </button>

              <button
                type="button"
                onClick={() => setSelectedAccountFilter('BCA')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedAccountFilter === 'BCA'
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                BCA (2833-303-856)
              </button>

              <button
                type="button"
                onClick={() => setSelectedAccountFilter('MANDIRI')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedAccountFilter === 'MANDIRI'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                Mandiri (132-05-5700775-5)
              </button>

              <button
                type="button"
                onClick={() => setSelectedAccountFilter('PETTY_CASH')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedAccountFilter === 'PETTY_CASH'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                Petty Cash (Kasir)
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari transaksi / ket / no SPK..."
                className="rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 w-full sm:w-64"
              />
            </div>
          </div>
        </div>

        {/* Banner Rincian Filter Kategori Aktif (Laba Rugi PSAK) */}
        {selectedCategoryFilter && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-indigo-50/90 border-2 border-indigo-400 text-indigo-950 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0 shadow-xs">
                <Filter className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded-md">
                    Rincian Kategori Laba Rugi Aktif
                  </span>
                  <h4 className="text-xs font-black text-indigo-950">
                    {PL_CATEGORIES_META[selectedCategoryFilter].label}
                  </h4>
                </div>
                <p className="text-[11px] text-indigo-800 mt-0.5">
                  Menampilkan rincian <b className="font-bold text-slate-900">{filteredTransactions.length} transaksi</b> dengan total nominal{' '}
                  <b className="font-mono font-bold text-indigo-950">
                    {formatRupiah(filteredTransactions.reduce((acc, t) => acc + (t.amount || 0), 0))}
                  </b>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryFilter(null);
                setTypeFilter('ALL');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 hover:text-rose-800 border border-rose-200 hover:border-rose-300 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
              title="Hapus filter dan tampilkan seluruh transaksi kembali"
            >
              <X className="h-3.5 w-3.5" />
              <span>Hapus Filter (Tampilkan Semua)</span>
            </button>
          </div>
        )}

        {/* Tabel Mutasi Buku Kas Lengkap dengan Saldo Berjalan (Running Balance) & Sticky Header */}
        <div className="overflow-x-auto overflow-y-auto max-h-[580px] rounded-2xl border border-slate-200 relative scrollbar-thin">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-20 shadow-xs">
              <tr className="sticky top-0 z-20 bg-slate-900 text-white">
                <th className="sticky top-0 z-20 bg-slate-900 p-3">
                  <button
                    type="button"
                    onClick={() => setSortOrder((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'))}
                    className="inline-flex items-center gap-1.5 hover:text-indigo-300 transition-colors uppercase font-bold tracking-wider cursor-pointer select-none"
                    title="Klik untuk membalik urutan transaksi (Terbaru / Terlama)"
                  >
                    <span>Tanggal</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    <span className="text-[9px] font-medium text-indigo-300 lowercase bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
                      {sortOrder === 'DESC' ? 'terbaru' : 'terlama'}
                    </span>
                  </button>
                </th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3">Akun Kas / Bank</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3">Kategori Akuntansi</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3">Keterangan & Belanja SPK</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3 text-right text-emerald-300">Pemasukan (Debit)</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3 text-right text-rose-300">Pengeluaran (Kredit)</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3 text-right text-indigo-200">Saldo Berjalan</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3 text-center">Bukti Fisik / Nota</th>
                <th className="sticky top-0 z-20 bg-slate-900 p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center">
                    <div className="flex flex-col items-center justify-center space-y-2 text-slate-400">
                      <Wallet className="h-8 w-8 text-slate-300" />
                      <p className="text-xs font-bold text-slate-600">
                        {selectedCategoryFilter
                          ? `Tidak ditemukan transaksi untuk kategori "${PL_CATEGORIES_META[selectedCategoryFilter].label}" pada filter ini.`
                          : 'Belum ada transaksi di akun atau filter yang dipilih.'}
                      </p>
                      {selectedCategoryFilter ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategoryFilter(null);
                            setTypeFilter('ALL');
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-all cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reset Filter Kategori (Tampilkan Semua)</span>
                        </button>
                      ) : (
                        <p className="text-[11px] text-slate-400">
                          Klik tombol <b>+ Kas Masuk</b> atau <b>- Kas Keluar</b> di atas untuk mencatat mutasi keuangan baru.
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => {
                  const accKey: BankAccountKey = tx.bankAccount || 'BCA';
                  const accMeta = OFFICIAL_BANK_ACCOUNTS[accKey] || OFFICIAL_BANK_ACCOUNTS.BCA;
                  const runningBal = selectedAccountFilter === 'ALL'
                    ? (runningBalances.consolidated[tx.id] ?? 0)
                    : (runningBalances.byAccount[tx.id] ?? 0);

                  // Resolusi SPK untuk menampilkan belanja SPK mana
                  const linkedOrder = activeOrders.find(
                    (o) => (tx.spkNumber && (o.spkNumber === tx.spkNumber || o.id === tx.spkNumber)) ||
                           (tx.orderId && (o.id === tx.orderId || o.spkNumber === tx.orderId))
                  );

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono text-slate-600 whitespace-nowrap">
                        {tx.date}
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${accMeta.badgeBg}`}>
                          {accMeta.name}
                        </span>
                      </td>

                      <td className="p-3 font-bold text-slate-800">
                        {tx.category}
                      </td>

                      <td className="p-3 text-slate-600 max-w-sm" title={tx.description}>
                        <div className="font-semibold text-slate-800 leading-snug">{tx.description}</div>
                        {tx.type === 'EXPENSE' ? (
                          (tx.spkNumber || tx.orderId) ? (
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <span className="inline-flex items-center gap-1 text-[10px] text-rose-800 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md font-bold">
                                <ShoppingCart className="h-3 w-3 text-rose-600 shrink-0" />
                                <span>Belanja SPK: <b className="font-mono">{tx.spkNumber || tx.orderId}</b></span>
                                {linkedOrder && (
                                  <span className="text-slate-600 font-normal">
                                    • {linkedOrder.customerName} ({linkedOrder.productType || 'Custom'})
                                  </span>
                                )}
                              </span>
                            </div>
                          ) : (
                            <div className="mt-1">
                              <span className="inline-flex items-center gap-1 text-[9px] text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded font-medium">
                                <span>Biaya Operasional Umum / Non-SPK</span>
                              </span>
                            </div>
                          )
                        ) : (
                          (tx.spkNumber || tx.orderId) && (
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <span className="inline-flex items-center gap-1 text-[10px] text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md font-mono font-bold">
                                <Boxes className="h-3 w-3 text-indigo-600 shrink-0" />
                                <span>SPK: {tx.spkNumber || tx.orderId}</span>
                                {linkedOrder && (
                                  <span className="text-slate-600 font-sans font-normal">
                                    • {linkedOrder.customerName}
                                  </span>
                                )}
                              </span>
                            </div>
                          )
                        )}
                      </td>

                      {/* Debit (Masuk) */}
                      <td className="p-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {tx.type === 'INCOME' ? `+${formatRupiah(tx.amount)}` : '-'}
                      </td>

                      {/* Kredit (Keluar) */}
                      <td className="p-3 text-right font-mono font-bold text-rose-700 whitespace-nowrap">
                        {tx.type === 'EXPENSE' ? `-${formatRupiah(tx.amount)}` : '-'}
                      </td>

                      {/* Running Balance */}
                      <td className="p-3 text-right font-mono font-black text-indigo-950 whitespace-nowrap">
                        {formatRupiah(runningBal)}
                      </td>

                      {/* Bukti Fisik / Nota */}
                      <td className="p-3 text-center whitespace-nowrap">
                        {(() => {
                          const proof = tx.receiptUrl || (tx as any).proofUrl || (tx as any).attachmentUrl || (tx as any).attachment_url;
                          if (proof) {
                            const isImg = proof.startsWith('data:image/') || /\.(jpe?g|png|webp|gif|svg)($|\?)/i.test(proof);
                            return (
                              <div className="flex flex-col items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setLightboxPhoto({
                                    url: proof,
                                    stageLabel: tx.type === 'INCOME' ? 'Bukti Penerimaan Kas (DP / Pelunasan)' : 'Bukti Nota / Kuitansi Pengeluaran',
                                    caption: `${tx.category} - ${tx.description} (${formatRupiah(tx.amount)})`,
                                    operatorName: tx.spkNumber ? `SPK: ${tx.spkNumber}` : undefined,
                                    timestamp: tx.date,
                                  })}
                                  className="relative group rounded-lg overflow-hidden border border-slate-200 shadow-2xs hover:border-indigo-500 hover:ring-2 hover:ring-indigo-300 transition-all cursor-pointer"
                                  title="Klik untuk Perbesar Bukti Transaksi"
                                >
                                  {isImg ? (
                                    <img
                                      src={proof}
                                      alt="Bukti Transaksi"
                                      className="w-10 h-10 object-cover bg-slate-100 group-hover:scale-110 transition-transform duration-200"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 bg-indigo-50 flex items-center justify-center text-indigo-700 font-black text-[9px]">
                                      DOC
                                    </div>
                                  )}
                                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <Eye className="h-3.5 w-3.5 text-white" />
                                  </div>
                                </button>
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  <span>Ada Bukti</span>
                                </span>
                              </div>
                            );
                          }

                          return (
                            <div className="flex flex-col items-center justify-center gap-1">
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                Tanpa Bukti
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(tx)}
                                className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-0.5 cursor-pointer"
                                title="Unggah bukti nota untuk transaksi ini"
                              >
                                <Upload className="h-2.5 w-2.5" />
                                <span>+ Lampirkan</span>
                              </button>
                            </div>
                          );
                        })()}
                      </td>

                      {/* Aksi Edit & Hapus Transaksi */}
                      <td className="p-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-colors cursor-pointer"
                            title="Edit Transaksi (Perbaiki Nominal / Kategori / Keterangan)"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDeleteModal(tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                            title="Hapus Transaksi"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Kontrol Paginasi Tabel */}
        <DataTablePagination
          currentPage={txPage}
          pageSize={txPageSize}
          totalItems={filteredTransactions.length}
          onPageChange={setTxPage}
          onPageSizeChange={setTxPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          itemName="Transaksi"
        />

        {/* Ringkasan Subtotal Baris Terfilter */}
        {filteredTransactions.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-600 font-semibold">
              Menampilkan <b>{filteredTransactions.length}</b> mutasi transaksi kas
            </span>
            <div className="flex items-center gap-4 font-mono font-bold mt-2 sm:mt-0">
              <span className="text-emerald-700">
                Total Masuk: +{formatRupiah(filteredTransactions.filter((t) => t.type === 'INCOME').reduce((a, b) => a + (b.amount || 0), 0))}
              </span>
              <span className="text-rose-700">
                Total Keluar: -{formatRupiah(filteredTransactions.filter((t) => t.type === 'EXPENSE').reduce((a, b) => a + (b.amount || 0), 0))}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. HEADER UTAMA KEUANGAN */}
      <div className="relative overflow-hidden rounded-3xl bg-[#2A1810] text-white p-5 sm:p-7 shadow-sm border border-[#3D251A]">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2 rounded-2xl bg-white shadow-xs flex items-center justify-center shrink-0">
              <ArmeyAppLogo size="sm" showBadge={false} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black uppercase tracking-wider text-white">
                  Buku Kas, Cash Flow & Akuntansi Multi-Bank
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 border border-emerald-400/30">
                  Realtime Balance
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Pengelolaan 3 Kas Resmi AL HIJAZ GARMENT (Bank BCA, Bank Mandiri, dan Petty Cash Workshop). Terintegrasi langsung dengan mutasi order, OCR nota struk, dan payroll.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              onClick={() => handleOpenAddModal('INCOME')}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Kas Masuk</span>
            </button>
            <button
              onClick={() => handleOpenAddModal('EXPENSE')}
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
              <span>- Kas Keluar</span>
            </button>
            <button
              onClick={() => setIsTransferModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
              title="Pindahkan saldo antar kas / rekening bank tanpa merubah total saldo kas"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span>Mutasi Antar Kas / Bank</span>
            </button>
            <button
              onClick={onOpenReceiptOcr}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>AI Scan Struk</span>
            </button>
            <button
              onClick={handlePrintBukuKas}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 px-3 py-2 text-xs font-bold transition-all border border-white/15 cursor-pointer"
              title="Cetak Buku Kas"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              onClick={handleSyncServer}
              disabled={isSyncingServer}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white px-3.5 py-2 text-xs font-bold transition-all border border-emerald-500/50 shadow-sm active:scale-95 cursor-pointer disabled:opacity-50"
              title="Sinkronisasi Data Transaksi Kas Masuk & Keluar dengan Server Cloud & HP"
            >
              <RefreshCw className={`h-4 w-4 text-emerald-300 ${isSyncingServer ? 'animate-spin' : ''}`} />
              <span>{isSyncingServer ? 'Sinkron...' : 'Sync Server Cloud'}</span>
            </button>
          </div>
        </div>

        {syncFeedback && (
          <div className="mt-3 p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-bold flex items-center justify-between animate-in fade-in">
            <span>{syncFeedback}</span>
            <button
              onClick={() => setSyncFeedback(null)}
              className="text-emerald-400 hover:text-white p-0.5 rounded cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* 2. 3 REKENING KAS RESMI + TOTAL LIKUIDITAS KONSOLIDASI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KARTU 1: KAS BANK BCA */}
        <div 
          onClick={() => setSelectedAccountFilter(selectedAccountFilter === 'BCA' ? 'ALL' : 'BCA')}
          className={`rounded-2xl p-5 border transition-all cursor-pointer relative overflow-hidden group ${
            selectedAccountFilter === 'BCA'
              ? 'bg-purple-50/70 border-purple-600 ring-1 ring-purple-300 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              Bank BCA
            </span>
            <span className="text-[10px] text-slate-400 font-mono font-bold">
              {bankStats.accounts.BCA.count} Mutasi
            </span>
          </div>

          <div className="mt-3">
            <h3 className="text-xs font-bold text-slate-600">KAS BANK BCA (Rek. Utama)</h3>
            <p className="text-[11px] font-mono font-bold text-slate-800 tracking-wider">
              2833-303-856
            </p>
            <p className="text-[10px] text-slate-400 truncate">a.n AL HIJAZ GARMENT</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Saldo Terkini di Bank:
            </span>
            <p className="text-xl font-bold text-slate-900 font-mono mt-0.5">
              {formatRupiah(bankStats.accounts.BCA.balance)}
            </p>
            <div className="flex items-center justify-between text-[10px] font-mono mt-2 text-slate-500">
              <span className="text-emerald-700 font-bold">+{formatRupiah(bankStats.accounts.BCA.income)}</span>
              <span className="text-rose-700 font-bold">-{formatRupiah(bankStats.accounts.BCA.expense)}</span>
            </div>
          </div>
        </div>

        {/* KARTU 2: KAS BANK MANDIRI */}
        <div 
          onClick={() => setSelectedAccountFilter(selectedAccountFilter === 'MANDIRI' ? 'ALL' : 'MANDIRI')}
          className={`rounded-2xl p-5 border transition-all cursor-pointer relative overflow-hidden group ${
            selectedAccountFilter === 'MANDIRI'
              ? 'bg-purple-50/70 border-purple-600 ring-1 ring-purple-300 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              Bank Mandiri
            </span>
            <span className="text-[10px] text-slate-400 font-mono font-bold">
              {bankStats.accounts.MANDIRI.count} Mutasi
            </span>
          </div>

          <div className="mt-3">
            <h3 className="text-xs font-bold text-slate-600">KAS BANK MANDIRI (Operasional)</h3>
            <p className="text-[11px] font-mono font-bold text-slate-800 tracking-wider">
              132-05-5700775-5
            </p>
            <p className="text-[10px] text-slate-400 truncate">a.n AL HIJAZ GARMENT</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Saldo Terkini di Bank:
            </span>
            <p className="text-xl font-bold text-slate-900 font-mono mt-0.5">
              {formatRupiah(bankStats.accounts.MANDIRI.balance)}
            </p>
            <div className="flex items-center justify-between text-[10px] font-mono mt-2 text-slate-500">
              <span className="text-emerald-700 font-bold">+{formatRupiah(bankStats.accounts.MANDIRI.income)}</span>
              <span className="text-rose-700 font-bold">-{formatRupiah(bankStats.accounts.MANDIRI.expense)}</span>
            </div>
          </div>
        </div>

        {/* KARTU 3: PETTY CASH (KAS KECIL) */}
        <div 
          onClick={() => setSelectedAccountFilter(selectedAccountFilter === 'PETTY_CASH' ? 'ALL' : 'PETTY_CASH')}
          className={`rounded-2xl p-5 border transition-all cursor-pointer relative overflow-hidden group ${
            selectedAccountFilter === 'PETTY_CASH'
              ? 'bg-purple-50/70 border-purple-600 ring-1 ring-purple-300 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              Petty Cash
            </span>
            <span className="text-[10px] text-slate-400 font-mono font-bold">
              {bankStats.accounts.PETTY_CASH.count} Mutasi
            </span>
          </div>

          <div className="mt-3">
            <h3 className="text-xs font-bold text-slate-600">PETTY CASH (Kas Kecil Tunai)</h3>
            <p className="text-[11px] font-mono font-bold text-slate-800 tracking-wider">
              Brankas Kasir Workshop
            </p>
            <p className="text-[10px] text-slate-400 truncate">Untuk belanja harian, bensin & konsumsi</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Saldo Fisik di Kasir:
            </span>
            <p className="text-xl font-bold text-slate-900 font-mono mt-0.5">
              {formatRupiah(bankStats.accounts.PETTY_CASH.balance)}
            </p>
            <div className="flex items-center justify-between text-[10px] font-mono mt-2 text-slate-500">
              <span className="text-emerald-700 font-bold">+{formatRupiah(bankStats.accounts.PETTY_CASH.income)}</span>
              <span className="text-rose-700 font-bold">-{formatRupiah(bankStats.accounts.PETTY_CASH.expense)}</span>
            </div>
          </div>
        </div>

        {/* KARTU 4: TOTAL SALDO KONSOLIDASI (100% BALANCE) */}
        <div className="rounded-2xl p-5 border border-slate-800 bg-slate-900 text-white shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-15">
            <Scale className="h-16 w-16 text-white" />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-900/60 text-purple-200 border border-purple-700/50">
              Konsolidasi
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              100% Balance
            </span>
          </div>

          <div className="mt-3">
            <h3 className="text-xs font-bold text-slate-300">TOTAL LIKUIDITAS KAS</h3>
            <p className="text-[11px] text-slate-300">
              BCA + Mandiri + Kas Kecil
            </p>
            <p className="text-[10px] text-slate-400">Total Arus Dana Perusahaan</p>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Total Saldo Bersih:
            </span>
            <p className="text-2xl font-black text-white font-mono mt-0.5 tracking-tight">
              {formatRupiah(bankStats.totalBalance)}
            </p>
            <div className="flex items-center justify-between text-[10px] font-mono mt-2 text-slate-300">
              <span className="text-emerald-400 font-bold">In: +{formatRupiah(bankStats.totalIncome)}</span>
              <span className="text-rose-400 font-bold">Out: -{formatRupiah(bankStats.totalExpense)}</span>
            </div>
          </div>
        </div>

      </div>

      {/* 3. TABS NAVIGASI MENU KEUANGAN */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-2.5 scrollbar-none">
        <button
          onClick={() => setActiveTab('buku_kas')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'buku_kas'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <Receipt className={`h-4 w-4 ${activeTab === 'buku_kas' ? 'text-white' : 'text-indigo-600'}`} />
          <span>Buku Kas Umum</span>
        </button>

        <button
          onClick={() => setActiveTab('cash_flow')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'cash_flow'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <TrendingUp className={`h-4 w-4 ${activeTab === 'cash_flow' ? 'text-white' : 'text-emerald-600'}`} />
          <span>Arus Kas & Bank</span>
        </button>

        <button
          onClick={() => setActiveTab('accounting')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'accounting'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <FileSpreadsheet className={`h-4 w-4 ${activeTab === 'accounting' ? 'text-white' : 'text-blue-600'}`} />
          <span>Jurnal & Laba Rugi</span>
        </button>

        <button
          onClick={() => setActiveTab('neraca')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'neraca'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <Scale className={`h-4 w-4 ${activeTab === 'neraca' ? 'text-white' : 'text-teal-600'}`} />
          <span>Laporan Neraca</span>
        </button>

        <button
          onClick={() => setActiveTab('neraca_saldo')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'neraca_saldo'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <FileSpreadsheet className={`h-4 w-4 ${activeTab === 'neraca_saldo' ? 'text-white' : 'text-indigo-500'}`} />
          <span>Neraca Saldo</span>
        </button>

        <button
          onClick={() => setActiveTab('utang_piutang')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'utang_piutang'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <Wallet className={`h-4 w-4 ${activeTab === 'utang_piutang' ? 'text-white' : 'text-amber-600'}`} />
          <span>Utang & Piutang</span>
        </button>

        <button
          onClick={() => setActiveTab('spk_costing')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'spk_costing'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <Target className={`h-4 w-4 ${activeTab === 'spk_costing' ? 'text-white' : 'text-rose-600'}`} />
          <span>Laba Rugi per SPK</span>
        </button>

        <button
          onClick={() => setActiveTab('aset_tetap')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'aset_tetap'
              ? 'bg-purple-700 text-white shadow-xs font-bold'
              : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-medium'
          }`}
        >
          <Boxes className={`h-4 w-4 ${activeTab === 'aset_tetap' ? 'text-white' : 'text-sky-600'}`} />
          <span>Aset & Penyusutan</span>
        </button>
      </div>

      {/* 4. TAB KONTEN 1: BUKU KAS UMUM & MUTASI SALDO */}
      {activeTab === 'buku_kas' && (
        <div id="printable-finance" className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          {renderTransactionsTableSection(
            'Buku Kas Umum & Mutasi Saldo',
            'Pencatatan seluruh penerimaan dan pengeluaran kas operasional pabrik konveksi AL HIJAZ GARMENT'
          )}
        </div>
      )}

      {/* 5. TAB KONTEN 2: ARUS KAS & LIKUIDITAS BANK */}
      {activeTab === 'cash_flow' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Rekapitulasi Arus Kas Operasional */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">Arus Kas Masuk</h4>
                  <p className="text-[10px] text-slate-500">Penerimaan dari pesanan & penjualan</p>
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-900 font-mono">
                {formatRupiah(bankStats.totalIncome)}
              </p>
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Masuk ke Rek. BCA:</span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(bankStats.accounts.BCA.income)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Masuk ke Rek. Mandiri:</span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(bankStats.accounts.MANDIRI.income)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Masuk ke Petty Cash:</span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(bankStats.accounts.PETTY_CASH.income)}</span>
                </div>
              </div>
            </div>

            {/* Rekapitulasi Arus Kas Keluar */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-800">
                  <ArrowDownRight className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">Arus Kas Keluar</h4>
                  <p className="text-[10px] text-slate-500">Biaya bahan, maklon, gaji & operasional</p>
                </div>
              </div>
              <p className="text-2xl font-black text-rose-900 font-mono">
                {formatRupiah(bankStats.totalExpense)}
              </p>
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Keluar dari Rek. BCA:</span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(bankStats.accounts.BCA.expense)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Keluar dari Rek. Mandiri:</span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(bankStats.accounts.MANDIRI.expense)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Keluar dari Petty Cash:</span>
                  <span className="font-mono font-bold text-slate-900">{formatRupiah(bankStats.accounts.PETTY_CASH.expense)}</span>
                </div>
              </div>
            </div>

            {/* Arus Kas Bersih (Net Cash Flow) */}
            <div className="rounded-3xl border border-indigo-200 bg-indigo-50/70 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-600 text-white">
                  <Coins className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950">Net Cash Flow</h4>
                  <p className="text-[10px] text-indigo-700">Surplus / Defisit Kas Berjalan</p>
                </div>
              </div>
              <p className={`text-2xl font-black font-mono ${bankStats.totalBalance >= 0 ? 'text-indigo-950' : 'text-rose-700'}`}>
                {formatRupiah(bankStats.totalBalance)}
              </p>
              <div className="pt-2 border-t border-indigo-200/80 text-[11px] text-indigo-900 leading-relaxed">
                Seluruh arus dana masuk dan keluar telah terealisasi dan tercatat sinkron ke rekening bank resmi AL HIJAZ GARMENT.
              </div>
            </div>

          </div>

          {/* SEKSI INTERAKTIF: KLASIFIKASI ARUS KAS SESUAI LAPORAN LABA RUGI (PSAK) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            {/* Header Seksi Klasifikasi */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-100 text-indigo-900 text-[10px] font-black uppercase tracking-wider border border-indigo-200">
                    Standar Laba Rugi PSAK
                  </span>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="h-4 w-4 text-indigo-600" />
                    <span>Klasifikasi Kas Masuk & Keluar</span>
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Klik kartu kategori atau sub-kategori di bawah untuk langsung membuka rincian transaksi terkait di tabel mutasi.
                </p>
              </div>

              {/* Status Filter Aktif */}
              <div className="flex items-center gap-2">
                {selectedCategoryFilter ? (
                  <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
                    <span className="text-xs font-bold text-indigo-950">
                      Filter Aktif: <b className="text-indigo-600">{PL_CATEGORIES_META[selectedCategoryFilter].shortLabel}</b>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategoryFilter(null);
                        setTypeFilter('ALL');
                      }}
                      className="p-1 rounded-lg hover:bg-indigo-100 text-indigo-700 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Reset filter kategori"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl">
                    Semua Kategori Ditampilkan (Belum Ada Filter)
                  </span>
                )}
              </div>
            </div>

            {/* 3 Kolom Master Kategori: Pemasukan (Revenue), HPP (Biaya Bahan/Maklon), dan Beban Operasional (OPEX) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              
              {/* KOLOM 1: PEMASUKAN USAHA (REVENUE) */}
              <div className={`rounded-2xl border transition-all p-4 space-y-3 flex flex-col justify-between ${
                selectedCategoryFilter === 'INCOME_ALL' || plBreakdown.revenue.subCategories.some(s => s.id === selectedCategoryFilter)
                  ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-300'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}>
                <div className="space-y-3">
                  {/* Master Card Pendapatan */}
                  <div
                    onClick={() => handleCategoryClick('INCOME_ALL')}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                      selectedCategoryFilter === 'INCOME_ALL'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-300'
                        : 'bg-white border-emerald-200 text-slate-900 hover:border-emerald-400 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        selectedCategoryFilter === 'INCOME_ALL'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}>
                        I. PENDAPATAN (REVENUE)
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        selectedCategoryFilter === 'INCOME_ALL' ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {plBreakdown.revenue.master.count} Transaksi
                      </span>
                    </div>

                    <div className="mt-2">
                      <h4 className={`text-xs font-bold ${selectedCategoryFilter === 'INCOME_ALL' ? 'text-emerald-100' : 'text-slate-600'}`}>
                        Total Pemasukan Kas
                      </h4>
                      <p className={`text-xl font-black font-mono tracking-tight mt-0.5 ${
                        selectedCategoryFilter === 'INCOME_ALL' ? 'text-white' : 'text-emerald-900'
                      }`}>
                        {formatRupiah(plBreakdown.totalRevenue)}
                      </p>
                    </div>

                    <div className={`mt-2 pt-2 border-t flex items-center justify-between text-[10px] ${
                      selectedCategoryFilter === 'INCOME_ALL' ? 'border-emerald-500/50 text-emerald-100' : 'border-slate-100 text-slate-500'
                    }`}>
                      <span>{selectedCategoryFilter === 'INCOME_ALL' ? 'Sedang difilter' : 'Klik untuk rincian semua'}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </div>
                  </div>

                  {/* Sub-Kategori Rincian Pemasukan */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 block">
                      Rincian Pos Pemasukan:
                    </span>
                    {plBreakdown.revenue.subCategories.map((item) => {
                      const isSelected = selectedCategoryFilter === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleCategoryClick(item.id)}
                          className={`p-2.5 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between group ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm font-bold ring-2 ring-emerald-300'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <span className={`block truncate ${isSelected ? 'text-white font-black' : 'font-semibold text-slate-800'}`}>
                              {item.shortLabel}
                            </span>
                            <span className={`text-[10px] ${isSelected ? 'text-emerald-100' : 'text-slate-400'}`}>
                              {item.count} Transaksi
                            </span>
                          </div>
                          <span className={`font-mono font-bold whitespace-nowrap text-right ${
                            isSelected ? 'text-white font-black' : 'text-emerald-800'
                          }`}>
                            {formatRupiah(item.totalAmount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-200/60 flex items-center justify-between">
                  <span>Penerimaan Kas AL HIJAZ</span>
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                </div>
              </div>

              {/* KOLOM 2: HARGA POKOK PENJUALAN (HPP / COGS) */}
              <div className={`rounded-2xl border transition-all p-4 space-y-3 flex flex-col justify-between ${
                selectedCategoryFilter === 'HPP_ALL' || plBreakdown.hpp.subCategories.some(s => s.id === selectedCategoryFilter)
                  ? 'border-amber-500 bg-amber-50/40 ring-1 ring-amber-300'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}>
                <div className="space-y-3">
                  {/* Master Card HPP */}
                  <div
                    onClick={() => handleCategoryClick('HPP_ALL')}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                      selectedCategoryFilter === 'HPP_ALL'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-300'
                        : 'bg-white border-amber-200 text-slate-900 hover:border-amber-400 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        selectedCategoryFilter === 'HPP_ALL'
                          ? 'bg-amber-700 text-white'
                          : 'bg-amber-100 text-amber-900'
                      }`}>
                        II. BIAYA POKOK (HPP / COGS)
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        selectedCategoryFilter === 'HPP_ALL' ? 'bg-amber-700 text-amber-100' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {plBreakdown.hpp.master.count} Transaksi
                      </span>
                    </div>

                    <div className="mt-2">
                      <h4 className={`text-xs font-bold ${selectedCategoryFilter === 'HPP_ALL' ? 'text-amber-100' : 'text-slate-600'}`}>
                        Total HPP (Bahan & Maklon)
                      </h4>
                      <p className={`text-xl font-black font-mono tracking-tight mt-0.5 ${
                        selectedCategoryFilter === 'HPP_ALL' ? 'text-white' : 'text-amber-900'
                      }`}>
                        {formatRupiah(plBreakdown.totalHpp)}
                      </p>
                    </div>

                    <div className={`mt-2 pt-2 border-t flex items-center justify-between text-[10px] ${
                      selectedCategoryFilter === 'HPP_ALL' ? 'border-amber-500/50 text-amber-100' : 'border-slate-100 text-slate-500'
                    }`}>
                      <span>{selectedCategoryFilter === 'HPP_ALL' ? 'Sedang difilter' : 'Klik untuk rincian semua HPP'}</span>
                      <ArrowDownRight className="h-3 w-3" />
                    </div>
                  </div>

                  {/* Sub-Kategori Rincian HPP */}
                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 block">
                      Rincian Pos Biaya Pokok:
                    </span>
                    {plBreakdown.hpp.subCategories.map((item) => {
                      const isSelected = selectedCategoryFilter === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleCategoryClick(item.id)}
                          className={`p-2.5 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between group ${
                            isSelected
                              ? 'bg-amber-600 text-white border-amber-600 shadow-sm font-bold ring-2 ring-amber-300'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-amber-300 hover:bg-amber-50/30'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <span className={`block truncate ${isSelected ? 'text-white font-black' : 'font-semibold text-slate-800'}`}>
                              {item.shortLabel}
                            </span>
                            <span className={`text-[10px] ${isSelected ? 'text-amber-100' : 'text-slate-400'}`}>
                              {item.count} Transaksi
                            </span>
                          </div>
                          <span className={`font-mono font-bold whitespace-nowrap text-right ${
                            isSelected ? 'text-white font-black' : 'text-amber-900'
                          }`}>
                            {formatRupiah(item.totalAmount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-200/60 flex items-center justify-between">
                  <span>Biaya Langsung Produksi SPK</span>
                  <Layers className="h-3 w-3 text-amber-600" />
                </div>
              </div>

              {/* KOLOM 3: BEBAN OPERASIONAL (OPEX) */}
              <div className={`rounded-2xl border transition-all p-4 space-y-3 flex flex-col justify-between ${
                selectedCategoryFilter === 'OPEX_ALL' || plBreakdown.opex.subCategories.some(s => s.id === selectedCategoryFilter)
                  ? 'border-rose-500 bg-rose-50/40 ring-1 ring-rose-300'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}>
                <div className="space-y-3">
                  {/* Master Card Beban Operasional */}
                  <div
                    onClick={() => handleCategoryClick('OPEX_ALL')}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                      selectedCategoryFilter === 'OPEX_ALL'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-300'
                        : 'bg-white border-rose-200 text-slate-900 hover:border-rose-400 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        selectedCategoryFilter === 'OPEX_ALL'
                          ? 'bg-rose-700 text-white'
                          : 'bg-rose-100 text-rose-900'
                      }`}>
                        III. BEBAN OPERASIONAL (OPEX)
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        selectedCategoryFilter === 'OPEX_ALL' ? 'bg-rose-700 text-rose-100' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {plBreakdown.opex.master.count} Transaksi
                      </span>
                    </div>

                    <div className="mt-2">
                      <h4 className={`text-xs font-bold ${selectedCategoryFilter === 'OPEX_ALL' ? 'text-rose-100' : 'text-slate-600'}`}>
                        Total Beban Operasional Pabrik
                      </h4>
                      <p className={`text-xl font-black font-mono tracking-tight mt-0.5 ${
                        selectedCategoryFilter === 'OPEX_ALL' ? 'text-white' : 'text-rose-900'
                      }`}>
                        {formatRupiah(plBreakdown.totalOpex)}
                      </p>
                    </div>

                    <div className={`mt-2 pt-2 border-t flex items-center justify-between text-[10px] ${
                      selectedCategoryFilter === 'OPEX_ALL' ? 'border-rose-500/50 text-rose-100' : 'border-slate-100 text-slate-500'
                    }`}>
                      <span>{selectedCategoryFilter === 'OPEX_ALL' ? 'Sedang difilter' : 'Klik untuk rincian semua'}</span>
                      <ArrowDownRight className="h-3 w-3" />
                    </div>
                  </div>

                  {/* Sub-Kategori Rincian OPEX */}
                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 block">
                      Rincian Pos Operasional & Staf:
                    </span>
                    {plBreakdown.opex.subCategories.map((item) => {
                      const isSelected = selectedCategoryFilter === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleCategoryClick(item.id)}
                          className={`p-2.5 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between group ${
                            isSelected
                              ? 'bg-rose-600 text-white border-rose-600 shadow-sm font-bold ring-2 ring-rose-300'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-rose-300 hover:bg-rose-50/30'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <span className={`block truncate ${isSelected ? 'text-white font-black' : 'font-semibold text-slate-800'}`}>
                              {item.shortLabel}
                            </span>
                            <span className={`text-[10px] ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                              {item.count} Transaksi
                            </span>
                          </div>
                          <span className={`font-mono font-bold whitespace-nowrap text-right ${
                            isSelected ? 'text-white font-black' : 'text-rose-900'
                          }`}>
                            {formatRupiah(item.totalAmount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-200/60 flex items-center justify-between">
                  <span>Gaji, Utilitas & Operasional Pabrik</span>
                  <Building2 className="h-3 w-3 text-rose-600" />
                </div>
              </div>

            </div>
          </div>

          {/* TABEL MUTASI ARUS KAS (DAPAT DIFILTER PEMASUKAN & PENGELUARAN) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            {renderTransactionsTableSection(
              'Tabel Mutasi Arus Kas (Pemasukan & Pengeluaran)',
              'Filter dan pantau mutasi arus kas masuk pesanan dan pengeluaran belanja bahan per SPK'
            )}
          </div>
        </div>
      )}

      {/* 6. TAB KONTEN 3: AKUNTANSI & JURNAL RINGKAS */}
      {activeTab === 'accounting' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                Rekapitulasi Akun Akuntansi Berjalan
              </h3>
              <p className="text-xs text-slate-500">
                Pengelompokan transaksi kas ke dalam akun pendapatan dan beban riil.
              </p>
            </div>
          </div>

          {(() => {
            // Hitung subtotal tiap kategori menggunakan pemetaan normalisasi cerdas
            const incomeMap: Record<string, number> = {};
            FINANCE_CATEGORIES.INCOME.forEach((cat) => { incomeMap[cat] = 0; });
            cleanTransactions.forEach((t) => {
              if (t.type === 'INCOME') {
                const stdCat = mapIncomeToStandardCategory(t.category, t.description);
                incomeMap[stdCat] = (incomeMap[stdCat] || 0) + (Number(t.amount) || 0);
              }
            });
            const totalIncomeAccounts = Object.values(incomeMap).reduce((a, b) => a + b, 0);

            const expenseMap: Record<string, number> = {};
            FINANCE_CATEGORIES.EXPENSE.forEach((cat) => { expenseMap[cat] = 0; });
            cleanTransactions.forEach((t) => {
              if (t.type === 'EXPENSE') {
                const stdCat = mapExpenseToStandardCategory(t.category, t.description);
                expenseMap[stdCat] = (expenseMap[stdCat] || 0) + (Number(t.amount) || 0);
              }
            });
            const totalExpenseAccounts = Object.values(expenseMap).reduce((a, b) => a + b, 0);
            const netOperatingProfit = totalIncomeAccounts - totalExpenseAccounts;

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Akun Pendapatan */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between pb-2 border-b border-emerald-200/80 mb-2">
                        <h4 className="font-bold text-emerald-950 uppercase tracking-wider">
                          Akun Pendapatan (Revenue)
                        </h4>
                        <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-bold">
                          Kredit (CR)
                        </span>
                      </div>
                      <div className="space-y-1.5 divide-y divide-emerald-100 max-h-72 overflow-y-auto pr-1">
                        {FINANCE_CATEGORIES.INCOME.map((cat) => {
                          const subTotal = incomeMap[cat] || 0;
                          return (
                            <div key={cat} className="pt-1.5 flex justify-between items-center text-slate-700">
                              <span>{cat}</span>
                              <span className="font-mono font-bold text-emerald-800">{formatRupiah(subTotal)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="pt-3 border-t-2 border-emerald-300 flex justify-between items-center text-xs font-black text-emerald-950 bg-emerald-100/60 p-2.5 rounded-xl">
                      <span>TOTAL AKUN PENDAPATAN</span>
                      <span className="font-mono text-sm">{formatRupiah(totalIncomeAccounts)}</span>
                    </div>
                  </div>

                  {/* Akun Beban Utama */}
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between pb-2 border-b border-rose-200/80 mb-2">
                        <h4 className="font-bold text-rose-950 uppercase tracking-wider">
                          Akun Beban Pokok & Operasional (HPP & OPEX)
                        </h4>
                        <span className="text-[10px] bg-rose-200 text-rose-900 px-2 py-0.5 rounded-full font-bold">
                          Debit (DR)
                        </span>
                      </div>
                      <div className="space-y-1.5 divide-y divide-rose-100 max-h-72 overflow-y-auto pr-1">
                        {FINANCE_CATEGORIES.EXPENSE.map((cat) => {
                          const subTotal = expenseMap[cat] || 0;
                          return (
                            <div key={cat} className="pt-1.5 flex justify-between items-center text-slate-700">
                              <span className={subTotal > 0 ? 'font-medium text-slate-900' : ''}>{cat}</span>
                              <span className={`font-mono font-bold ${subTotal > 0 ? 'text-rose-900 font-black' : 'text-slate-400'}`}>
                                {formatRupiah(subTotal)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="pt-3 border-t-2 border-rose-300 flex justify-between items-center text-xs font-black text-rose-950 bg-rose-100/60 p-2.5 rounded-xl">
                      <span>TOTAL AKUN BEBAN & BIAYA</span>
                      <span className="font-mono text-sm">-{formatRupiah(totalExpenseAccounts)}</span>
                    </div>
                  </div>
                </div>

                {/* Card Ikhtisar Laba / Rugi Bersih Berjalan */}
                <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  netOperatingProfit >= 0
                    ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-950'
                    : 'border-rose-200 bg-gradient-to-r from-rose-50 to-red-50 text-rose-950'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl text-white ${netOperatingProfit >= 0 ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                      <Scale className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider">
                        {netOperatingProfit >= 0 ? 'Surplus Laba Bersih Berjalan (Net Profit)' : 'Defisit Operasional Berjalan (Net Loss)'}
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        Total Pendapatan ({formatRupiah(totalIncomeAccounts)}) dikurangi Seluruh Beban Operasional ({formatRupiah(totalExpenseAccounts)})
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Hasil Usaha Berjalan</span>
                    <span className={`font-mono text-lg font-black ${netOperatingProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {formatRupiah(netOperatingProfit)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 5. TAB KONTEN 4: LAPORAN AKUNTANSI, NERACA, UTANG PIUTANG, ASET & LABA RUGI PER SPK */}
      {['neraca', 'neraca_saldo', 'utang_piutang', 'aset_tetap', 'spk_costing'].includes(activeTab) && (
        <AccountingReportsSuite
          transactions={cleanTransactions}
          orders={orders}
          inventory={inventory}
          onAddTransaction={onAddTransaction}
          defaultSubTab={activeTab as any}
        />
      )}

      {/* 7. MODAL INPUT TRANSAKSI MANUAL (KAS MASUK / KAS KELUAR) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg max-h-[92dvh] rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col my-auto">
            {/* Header Modal */}
            <div className={`p-4 sm:p-5 text-white flex items-center justify-between shrink-0 ${
              modalType === 'INCOME'
                ? 'bg-gradient-to-r from-emerald-800 to-teal-950'
                : 'bg-gradient-to-r from-rose-800 to-indigo-950'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/20">
                  {modalType === 'INCOME' ? <Plus className="h-5 w-5" /> : <Minus className="h-5 w-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {modalType === 'INCOME' ? 'Catat Kas Masuk (Pemasukan)' : 'Catat Kas Keluar (Pengeluaran)'}
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Pilih rekening kas/bank tujuan agar saldo otomatis sinkron & balance
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleSaveTransaction} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs overscroll-contain">
              {/* Pilihan Rekening Bank */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Rekening Kas / Bank *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormAccount('BCA')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formAccount === 'BCA'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-black ring-2 ring-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">KAS BCA</span>
                    <span className="text-[10px] text-slate-400 block font-mono">2833-303-856</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormAccount('MANDIRI')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formAccount === 'MANDIRI'
                        ? 'border-amber-600 bg-amber-50 text-amber-900 font-black ring-2 ring-amber-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">KAS MANDIRI</span>
                    <span className="text-[10px] text-slate-400 block font-mono">132-05-5700775-5</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormAccount('PETTY_CASH')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formAccount === 'PETTY_CASH'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-black ring-2 ring-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">PETTY CASH</span>
                    <span className="text-[10px] text-slate-400 block font-mono">Kasir Workshop</span>
                  </button>
                </div>
              </div>

              {/* Nominal Transaksi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Transaksi (Rp) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formAmount || ''}
                    onChange={(e) => setFormAmount(Number(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-black text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                {formAmount > 0 && (
                  <p className="text-[11px] font-mono text-indigo-700 font-bold mt-1">
                    Terbaca: {formatRupiah(formAmount)}
                  </p>
                )}
              </div>

              {/* Kategori Akuntansi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kategori Akuntansi *
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:outline-none"
                >
                  {(modalType === 'INCOME' ? FINANCE_CATEGORIES.INCOME : FINANCE_CATEGORIES.EXPENSE).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Relasi No. SPK (Cost Tracking / Realisasi Belanja Bahan / DP) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700 flex items-center gap-1.5">
                    {modalType === 'EXPENSE' ? (
                      <>
                        <ShoppingCart className="h-3.5 w-3.5 text-rose-600" />
                        <span>Untuk Belanja SPK Mana?</span>
                      </>
                    ) : (
                      <>
                        <Boxes className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Relasi No. SPK Pesanan</span>
                      </>
                    )}
                  </label>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {modalType === 'EXPENSE' ? 'Kaitkan biaya bahan ke SPK' : 'Opsional'}
                  </span>
                </div>
                <select
                  value={formOrderId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setFormOrderId(selId);
                    if (selId === '__MANUAL__') {
                      setFormSpkNumber('');
                      return;
                    }
                    const matched = activeOrders.find((o) => o.id === selId);
                    setFormSpkNumber(matched ? (matched.spkNumber || matched.id) : '');
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">-- Tanpa Tautan SPK (Biaya Operasional Umum) --</option>
                  {activeOrders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.spkNumber || ord.id} - {ord.customerName} ({ord.productType || 'Custom'}, {ord.totalQty} pcs)
                    </option>
                  ))}
                  <option value="__MANUAL__">➕ Input No. SPK Manual (Ketik Sendiri)...</option>
                </select>
                {formOrderId === '__MANUAL__' && (
                  <div className="mt-2">
                    <input
                      type="text"
                      value={formSpkNumber}
                      onChange={(e) => setFormSpkNumber(e.target.value)}
                      placeholder="Masukkan No. SPK manual (contoh: SPK-202609-001)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                )}
                {formSpkNumber && formOrderId !== '__MANUAL__' && (
                  <p className="text-[10px] text-indigo-700 font-semibold mt-1 flex items-center gap-1">
                    <span>✓ Transaksi ditautkan ke SPK: <b>{formSpkNumber}</b> untuk realisasi HPP riil</span>
                  </p>
                )}
              </div>

              {/* Uraian Keterangan */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Keterangan / Uraian Rincian
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Misal: Belanja 3 rol kain combed 24s di KNT Otista..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* Tanggal Transaksi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tanggal Transaksi *
                </label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* Unggah Foto Bukti Nota Fisik / Struk Transfer */}
              <div className="rounded-2xl border border-dashed border-slate-300 p-3 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Camera className="h-4 w-4 text-indigo-600" />
                    <span>Lampiran Bukti Fisik / Nota / Transfer</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">Opsional (JPG / PNG)</span>
                </div>

                {formReceiptUrl ? (
                  <div className="relative rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {formReceiptUrl.startsWith('http') || formReceiptUrl.startsWith('data:') || formReceiptUrl.startsWith('/uploads') ? (
                        <img
                          src={formReceiptUrl}
                          alt="Bukti Nota"
                          className="w-12 h-12 object-cover rounded-lg border border-slate-200 bg-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-[10px] shrink-0">
                          DOC
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">Foto Bukti Terlampir</p>
                        <p className="text-[10px] text-emerald-600 font-medium">Tersimpan ke Buku Kas Umum</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer transition-colors" title="Ganti File">
                        <Upload className="h-4 w-4" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleReceiptFileUpload}
                          disabled={isUploadingReceipt}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormReceiptUrl('')}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                        title="Hapus Bukti"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="flex flex-col items-center justify-center p-3 border border-dashed border-slate-300 rounded-xl bg-white hover:bg-indigo-50/40 cursor-pointer transition-all text-center">
                      <Upload className="h-5 w-5 text-slate-400 mb-1" />
                      <span className="text-xs font-bold text-slate-700">
                        {isUploadingReceipt ? 'Memproses gambar...' : 'Pilih / Ambil Foto Nota Belanja'}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">Mendukung format JPG, PNG, WEBP</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleReceiptFileUpload}
                        disabled={isUploadingReceipt}
                      />
                    </label>
                    <input
                      type="url"
                      value={formReceiptUrl}
                      onChange={(e) => setFormReceiptUrl(e.target.value)}
                      placeholder="Atau tempel URL gambar jika ada..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Tombol Simpan - Sticky di Bawah agar Selalu Terlihat & Bisa Diklik di Layar HP */}
              <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-3 pb-2 -mx-4 -mb-4 px-4 sm:-mx-6 sm:-mb-6 sm:px-6 flex items-center justify-end gap-2 border-t border-slate-100 z-10 shadow-xs">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`rounded-xl px-5 py-2 text-xs font-bold text-white transition-all shadow-sm cursor-pointer ${
                    modalType === 'INCOME'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  Simpan Transaksi Kas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODAL MUTASI ANTAR KAS & REKENING BANK */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg max-h-[92dvh] rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-100 my-auto flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-sky-100 text-sky-700">
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Mutasi Antar Kas & Rekening Bank
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pindahkan saldo tanpa merubah total likuiditas kas perusahaan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteTransfer} className="flex-1 overflow-y-auto space-y-4 pt-4 text-xs overscroll-contain pr-1">
              {/* Rekening Asal (Sumber Dana) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">
                    1. Dari Rekening Kas (Sumber Dana) *
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Saldo: <b className="text-slate-800">{formatRupiah(bankStats.accounts[transferFrom].balance)}</b>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['BCA', 'MANDIRI', 'PETTY_CASH'] as BankAccountKey[]).map((key) => {
                    const acc = OFFICIAL_BANK_ACCOUNTS[key];
                    const isSelected = transferFrom === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setTransferFrom(key);
                          if (transferTo === key) {
                            setTransferTo(key === 'BCA' ? 'MANDIRI' : 'BCA');
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'border-sky-600 bg-sky-50 text-sky-900 font-black ring-2 ring-sky-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block font-bold">{key === 'PETTY_CASH' ? 'PETTY CASH' : acc.name.replace('KAS BANK ', '')}</span>
                        <span className="text-[10px] text-slate-400 block font-mono truncate">{acc.accountNumber}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ikon Arah Transfer */}
              <div className="flex items-center justify-center my-1">
                <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                  <ArrowRightLeft className="h-4 w-4 rotate-90 sm:rotate-0" />
                </div>
              </div>

              {/* Rekening Tujuan */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">
                    2. Ke Rekening Kas (Tujuan Mutasi) *
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Saldo: <b className="text-slate-800">{formatRupiah(bankStats.accounts[transferTo].balance)}</b>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['BCA', 'MANDIRI', 'PETTY_CASH'] as BankAccountKey[]).map((key) => {
                    const acc = OFFICIAL_BANK_ACCOUNTS[key];
                    const isSelected = transferTo === key;
                    const isDisabled = transferFrom === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setTransferTo(key)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          isDisabled
                            ? 'opacity-40 border-slate-200 bg-slate-100 cursor-not-allowed'
                            : isSelected
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-black ring-2 ring-emerald-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block font-bold">{key === 'PETTY_CASH' ? 'PETTY CASH' : acc.name.replace('KAS BANK ', '')}</span>
                        <span className="text-[10px] text-slate-400 block font-mono truncate">{acc.accountNumber}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nominal Mutasi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Mutasi yang Dipindahkan (Rp) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={transferAmount || ''}
                    onChange={(e) => setTransferAmount(Number(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-black text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                {transferAmount > 0 && (
                  <p className="text-[11px] font-mono text-sky-700 font-bold mt-1">
                    Terbaca: {formatRupiah(transferAmount)}
                  </p>
                )}
              </div>

              {/* Tanggal & Keperluan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Mutasi
                  </label>
                  <input
                    type="date"
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Catatan / Keperluan
                  </label>
                  <input
                    type="text"
                    value={transferNotes}
                    onChange={(e) => setTransferNotes(e.target.value)}
                    placeholder="Misal: Isi kas kecil workshop..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Penjelasan Balance */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Prinsip Akuntansi Mutasi Saldo:</span>
                </div>
                <p>
                  Sistem akan otomatis mencatat 2 jurnal berimbang (Pengeluaran dari <b>{OFFICIAL_BANK_ACCOUNTS[transferFrom].name}</b> dan Pemasukan ke <b>{OFFICIAL_BANK_ACCOUNTS[transferTo].name}</b>). Total saldo kas keseluruhan tetap stabil tanpa selisih.
                </p>
              </div>

              {/* Tombol Aksi - Sticky */}
              <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-3 pb-1 flex items-center justify-end gap-2 border-t border-slate-100 z-10">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  <span>Proses Mutasi Saldo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL EDIT TRANSAKSI (PERBAIKAN SALAH INPUT NOMINAL / KATEGORI)          */}
      {/* ========================================================================= */}
      {isEditModalOpen && editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-lg max-h-[92dvh] rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto">
            {/* Header Modal */}
            <div className="p-4 sm:p-5 text-white flex items-center justify-between shrink-0 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/10 text-white">
                  <Edit2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Edit & Perbaiki Transaksi
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Koreksi nominal, kategori, atau rekening kas bank ({editingTx.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingTx(null);
                }}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Edit */}
            <form onSubmit={handleSaveEditTransaction} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs overscroll-contain">
              {/* Pilihan Rekening Bank */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Rekening Kas / Bank *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditAccount('BCA')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      editAccount === 'BCA'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-black ring-2 ring-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">KAS BCA</span>
                    <span className="text-[10px] text-slate-400 block font-mono">2833-303-856</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditAccount('MANDIRI')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      editAccount === 'MANDIRI'
                        ? 'border-amber-600 bg-amber-50 text-amber-900 font-black ring-2 ring-amber-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">KAS MANDIRI</span>
                    <span className="text-[10px] text-slate-400 block font-mono">132-05-5700775-5</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditAccount('PETTY_CASH')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      editAccount === 'PETTY_CASH'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-black ring-2 ring-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-bold">PETTY CASH</span>
                    <span className="text-[10px] text-slate-400 block font-mono">Kasir Workshop</span>
                  </button>
                </div>
              </div>

              {/* Nominal Transaksi (Target Utama Koreksi) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Transaksi (Rp) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editAmount || ''}
                    onChange={(e) => setEditAmount(Number(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-black text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                {editAmount > 0 && (
                  <p className="text-[11px] font-mono text-indigo-700 font-bold mt-1">
                    Terbaca: {formatRupiah(editAmount)}
                  </p>
                )}
              </div>

              {/* Kategori Akuntansi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kategori Akuntansi *
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:outline-none"
                >
                  {(editingTx.type === 'INCOME' ? FINANCE_CATEGORIES.INCOME : FINANCE_CATEGORIES.EXPENSE).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Relasi No. SPK (Cost Tracking / Realisasi Belanja Bahan / Order) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700 flex items-center gap-1.5">
                    {editingTx.type === 'EXPENSE' ? (
                      <>
                        <ShoppingCart className="h-3.5 w-3.5 text-rose-600" />
                        <span>Untuk Belanja SPK Mana?</span>
                      </>
                    ) : (
                      <>
                        <Boxes className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Relasi No. SPK Pesanan</span>
                      </>
                    )}
                  </label>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {editingTx.type === 'EXPENSE' ? 'Kaitkan biaya bahan ke SPK' : 'Opsional'}
                  </span>
                </div>
                <select
                  value={editOrderId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setEditOrderId(selId);
                    if (selId === '__MANUAL__') {
                      setEditSpkNumber('');
                      return;
                    }
                    const matched = activeOrders.find((o) => o.id === selId);
                    setEditSpkNumber(matched ? (matched.spkNumber || matched.id) : '');
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">-- Tanpa Tautan SPK (Biaya Operasional Umum) --</option>
                  {/* Jika transaksi memiliki SPK tersimpan yang belum ada di daftar activeOrders */}
                  {editSpkNumber && !activeOrders.some((o) => o.id === editOrderId || o.spkNumber === editSpkNumber) && (
                    <option value={editOrderId || editSpkNumber}>
                      {editSpkNumber} (SPK Tersimpan)
                    </option>
                  )}
                  {activeOrders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.spkNumber || ord.id} - {ord.customerName} ({ord.productType || 'Custom'}, {ord.totalQty} pcs)
                    </option>
                  ))}
                  <option value="__MANUAL__">➕ Input No. SPK Manual (Ketik Sendiri)...</option>
                </select>

                {/* Input manual jika dipilih */}
                {editOrderId === '__MANUAL__' && (
                  <div className="mt-2">
                    <input
                      type="text"
                      value={editSpkNumber}
                      onChange={(e) => setEditSpkNumber(e.target.value)}
                      placeholder="Masukkan No. SPK manual (contoh: SPK-202609-001)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                )}

                {editSpkNumber && editOrderId !== '__MANUAL__' && (
                  <p className="text-[10px] text-indigo-700 font-semibold mt-1 flex items-center gap-1">
                    <span>✓ Transaksi ditautkan ke SPK: <b>{editSpkNumber}</b></span>
                  </p>
                )}
              </div>

              {/* Tanggal Transaksi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tanggal Transaksi *
                </label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* Keterangan Transaksi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Keterangan / Rincian Transaksi
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Keterangan perbaikan transaksi..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* Unggah Foto Bukti Nota Fisik / Struk Transfer */}
              <div className="rounded-2xl border border-dashed border-slate-300 p-3 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Camera className="h-4 w-4 text-indigo-600" />
                    <span>Lampiran Bukti Fisik / Nota / Transfer</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">Opsional (JPG / PNG)</span>
                </div>

                {editReceiptUrl ? (
                  <div className="relative rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {editReceiptUrl.startsWith('http') || editReceiptUrl.startsWith('data:') || editReceiptUrl.startsWith('/uploads') ? (
                        <img
                          src={editReceiptUrl}
                          alt="Bukti Nota"
                          className="w-12 h-12 object-cover rounded-lg border border-slate-200 bg-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-[10px] shrink-0">
                          DOC
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">Foto Bukti Terlampir</p>
                        <p className="text-[10px] text-emerald-600 font-medium">Tersimpan ke Buku Kas Umum</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer transition-colors" title="Ganti File">
                        <Upload className="h-4 w-4" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleEditReceiptFileUpload}
                          disabled={isUploadingReceipt}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditReceiptUrl('')}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                        title="Hapus Bukti"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="flex flex-col items-center justify-center p-3 border border-dashed border-slate-300 rounded-xl bg-white hover:bg-indigo-50/40 cursor-pointer transition-all text-center">
                      <Upload className="h-5 w-5 text-slate-400 mb-1" />
                      <span className="text-xs font-bold text-slate-700">
                        {isUploadingReceipt ? 'Memproses gambar...' : 'Pilih / Ambil Foto Nota Belanja'}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">Mendukung format JPG, PNG, WEBP</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleEditReceiptFileUpload}
                        disabled={isUploadingReceipt}
                      />
                    </label>
                    <input
                      type="url"
                      value={editReceiptUrl}
                      onChange={(e) => setEditReceiptUrl(e.target.value)}
                      placeholder="Atau tempel URL gambar jika ada..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Tombol Aksi - Sticky */}
              <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-3 pb-2 -mx-4 -mb-4 px-4 sm:-mx-6 sm:-mb-6 sm:px-6 flex items-center justify-end gap-2 border-t border-slate-100 z-10 shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingTx(null);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL KONFIRMASI HAPUS TRANSAKSI                                          */}
      {/* ========================================================================= */}
      {isDeleteModalOpen && deletingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-rose-200 overflow-hidden">
            <div className="p-5 text-white flex items-center justify-between bg-gradient-to-r from-rose-900 to-rose-950">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Hapus Transaksi Kas?
                  </h3>
                  <p className="text-[11px] text-rose-200">
                    Konfirmasi penghapusan data mutasi keuangan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeletingTx(null);
                }}
                className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px]">Jenis Transaksi:</span>
                  <span className={`font-black text-[11px] px-2 py-0.5 rounded-md ${
                    deletingTx.type === 'INCOME' 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {deletingTx.type === 'INCOME' ? 'Pemasukan (Debit)' : 'Pengeluaran (Kredit)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px]">Nominal:</span>
                  <span className="font-mono font-black text-sm text-slate-900">
                    {formatRupiah(deletingTx.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px]">Kategori:</span>
                  <span className="font-bold text-slate-800">{deletingTx.category}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px]">Tanggal:</span>
                  <span className="font-mono text-slate-700">{deletingTx.date}</span>
                </div>
                <div className="pt-1 border-t border-rose-200/60">
                  <span className="text-slate-500 text-[11px] block">Keterangan:</span>
                  <p className="font-medium text-slate-800 mt-0.5">{deletingTx.description || '-'}</p>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Penghapusan transaksi ini akan otomatis menyesuaikan saldo kas berjalan dan memperbarui Laporan Keuangan serta Laba Rugi.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeletingTx(null);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Transaksi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL NOTIFIKASI SUKSES INPUT TRANSAKSI (PEMASUKAN / PENGELUARAN)         */}
      {/* ========================================================================= */}
      {recordedSuccessTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto animate-in zoom-in-95 duration-200">
            {/* Header Dialog */}
            <div className={`p-5 text-white flex items-center justify-between shrink-0 ${
              recordedSuccessTx.type === 'INCOME'
                ? 'bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900'
                : 'bg-gradient-to-r from-rose-950 via-slate-900 to-indigo-950'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl border ${
                  recordedSuccessTx.type === 'INCOME'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : 'bg-rose-500/20 text-rose-300 border-rose-400/30'
                }`}>
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black uppercase tracking-wider">
                    {recordedSuccessTx.type === 'INCOME'
                      ? 'Pemasukan Kas Berhasil Dicatat!'
                      : 'Pengeluaran Kas Berhasil Dicatat!'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {recordedSuccessTx.type === 'INCOME'
                      ? 'Penerimaan dana kas masuk telah tersimpan ke sistem database'
                      : 'Pengeluaran kas operasional telah tersimpan ke sistem database'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => playFinanceSuccessSound(recordedSuccessTx.type)}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                  title="Dengarkan Ulang Nada Transaksi"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRecordedSuccessTx(null)}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                  title="Tutup Notifikasi"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Konten Keterangan & Rincian */}
            <div className="p-4 sm:p-6 space-y-4 text-xs">
              {/* Highlight Banner: Otomatis Tercatat di Laporan Keuangan */}
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wider">
                      Otomatis Tercatat di Seluruh Laporan Keuangan
                    </h4>
                    <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                      Data transaksi ini telah berhasil dicatat dan <b>OTOMATIS TERCATAT & TERKONEKSI</b> secara realtime ke seluruh pembukuan resmi AL HIJAZ GARMENT:
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-200/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200/60">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Buku Kas Umum</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200/60">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Arus Kas (Cash Flow)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200/60">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Laba Rugi & Jurnal</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 bg-white/90 px-2.5 py-1.5 rounded-xl border border-emerald-200/60">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Neraca Saldo Multi-Bank</span>
                  </div>
                </div>
              </div>

              {/* Rincian Transaksi */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                  <span className="text-slate-500 font-bold">Nominal {recordedSuccessTx.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}:</span>
                  <span className={`font-mono font-black text-lg ${
                    recordedSuccessTx.type === 'INCOME' ? 'text-emerald-700' : 'text-rose-700'
                  }`}>
                    {recordedSuccessTx.type === 'INCOME' ? '+' : '-'}{formatRupiah(recordedSuccessTx.amount)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Rekening Kas / Bank</span>
                    <span className="font-bold text-slate-800 text-[11px] flex items-center gap-1 mt-0.5">
                      {OFFICIAL_BANK_ACCOUNTS[recordedSuccessTx.bankAccount || 'BCA']?.name || recordedSuccessTx.bankAccount}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {OFFICIAL_BANK_ACCOUNTS[recordedSuccessTx.bankAccount || 'BCA']?.accountNumber}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Kategori & Tanggal</span>
                    <span className="font-bold text-slate-800 text-[11px] block mt-0.5">
                      {recordedSuccessTx.category}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {formatDateIndo(recordedSuccessTx.date) || recordedSuccessTx.date}
                    </span>
                  </div>
                </div>

                {recordedSuccessTx.spkNumber && (
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500">Tersambung ke SPK:</span>
                    <span className="font-mono font-black text-[11px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                      {recordedSuccessTx.spkNumber}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Keterangan / Uraian</span>
                  <p className="font-medium text-slate-800 text-[11px] mt-0.5">
                    {recordedSuccessTx.description || '-'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRecordedSuccessTx(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-center"
                >
                  Tutup & Kembali
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecordedSuccessTx(null);
                    setActiveTab('accounting');
                  }}
                  className="rounded-xl px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Lihat di Laporan Keuangan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL LIGHTBOX PREVIEW BUKTI FISIK / NOTA / TRANSFER BERESOLUSI PENUH     */}
      {/* ========================================================================= */}
      <ImageLightboxModal
        isOpen={!!lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
        photo={lightboxPhoto}
      />

    </div>
  );
};
