/**
 * plCategoryMatcher.ts
 * Utilitas Klasifikasi & Filter Kategori Transaksi Arus Kas Sesuai Standar Laporan Laba Rugi (PSAK)
 * AL HIJAZ GARMENT - AL HIJAZ GARMENT
 */

export type PlGroup = 'REVENUE' | 'HPP' | 'OPEX';

export type PlCategoryId =
  // Pemasukan / Revenue
  | 'INCOME_ALL'
  | 'INCOME_PELUNASAN'
  | 'INCOME_DP'
  | 'INCOME_LAIN'
  // Harga Pokok Penjualan (HPP)
  | 'HPP_ALL'
  | 'HPP_KAIN'
  | 'HPP_AKSESORIS'
  | 'HPP_UPAH'
  | 'HPP_MAKLON_JAHIT'
  | 'HPP_SABLON'
  | 'HPP_BORDIR'
  // Beban Operasional (OPEX)
  | 'OPEX_ALL'
  | 'OPEX_GAJI'
  | 'OPEX_SEWA'
  | 'OPEX_UTILITAS'
  | 'OPEX_MARKETING'
  | 'OPEX_SERVIS'
  | 'OPEX_ATK_OPS'
  | 'OPEX_ADMIN_BANK';

export interface PlCategoryMeta {
  id: PlCategoryId;
  label: string;
  shortLabel: string;
  group: PlGroup;
  type: 'INCOME' | 'EXPENSE';
  isMaster?: boolean;
  description: string;
  badgeColor: string;
  activeColor: string;
}

export const PL_CATEGORIES_META: Record<PlCategoryId, PlCategoryMeta> = {
  // --- REVENUE ---
  INCOME_ALL: {
    id: 'INCOME_ALL',
    label: 'Total Seluruh Pemasukan (Revenue)',
    shortLabel: 'Semua Pemasukan',
    group: 'REVENUE',
    type: 'INCOME',
    isMaster: true,
    description: 'Seluruh pemasukan kas masuk pesanan dan penjualan',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    activeColor: 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-300',
  },
  INCOME_PELUNASAN: {
    id: 'INCOME_PELUNASAN',
    label: 'Pelunasan Pesanan Konveksi',
    shortLabel: 'Pelunasan SPK',
    group: 'REVENUE',
    type: 'INCOME',
    description: 'Pembayaran pelunasan sisa tagihan pesanan konveksi',
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
    activeColor: 'bg-teal-600 text-white border-teal-600 shadow-md ring-2 ring-teal-300',
  },
  INCOME_DP: {
    id: 'INCOME_DP',
    label: 'Pembayaran DP / Uang Muka',
    shortLabel: 'Uang Muka (DP)',
    group: 'REVENUE',
    type: 'INCOME',
    description: 'Penerimaan uang muka (DP awal & DP termin pesanan)',
    badgeColor: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    activeColor: 'bg-cyan-600 text-white border-cyan-600 shadow-md ring-2 ring-cyan-300',
  },
  INCOME_LAIN: {
    id: 'INCOME_LAIN',
    label: 'Pendapatan Bunga, Cashback & Lain-lain',
    shortLabel: 'Pendapatan Lain',
    group: 'REVENUE',
    type: 'INCOME',
    description: 'Penerimaan bunga bank, diskon/cashback suplier kain & lain-lain',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    activeColor: 'bg-emerald-700 text-white border-emerald-700 shadow-md ring-2 ring-emerald-400',
  },

  // --- HPP ---
  HPP_ALL: {
    id: 'HPP_ALL',
    label: 'Total Harga Pokok Penjualan (HPP / COGS)',
    shortLabel: 'Total Seluruh HPP',
    group: 'HPP',
    type: 'EXPENSE',
    isMaster: true,
    description: 'Total pengeluaran biaya langsung bahan baku & maklon produksi',
    badgeColor: 'bg-amber-50 text-amber-900 border-amber-300',
    activeColor: 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-300',
  },
  HPP_KAIN: {
    id: 'HPP_KAIN',
    label: 'Bahan Baku Kain & Rib Utama',
    shortLabel: 'Kain & Rib',
    group: 'HPP',
    type: 'EXPENSE',
    description: 'Pembelian kain combed, lacoste, fleece, drill, dan rib leher',
    badgeColor: 'bg-amber-50/80 text-amber-800 border-amber-200',
    activeColor: 'bg-amber-700 text-white border-amber-700 shadow-md ring-2 ring-amber-400',
  },
  HPP_AKSESORIS: {
    id: 'HPP_AKSESORIS',
    label: 'Aksesoris, Kancing, Resleting & Benang',
    shortLabel: 'Aksesoris & Trims',
    group: 'HPP',
    type: 'EXPENSE',
    description: 'Pengadaan benang, kancing, resleting/zipper, jarum, hangtag & label',
    badgeColor: 'bg-orange-50 text-orange-800 border-orange-200',
    activeColor: 'bg-orange-600 text-white border-orange-600 shadow-md ring-2 ring-orange-300',
  },
  HPP_UPAH: {
    id: 'HPP_UPAH',
    label: 'Upah Borongan Langsung (Potong & Jahit Internal)',
    shortLabel: 'Upah Borongan',
    group: 'HPP',
    type: 'EXPENSE',
    description: 'Upah meja potong cutting dan penjahit borongan internal workshop',
    badgeColor: 'bg-yellow-50 text-yellow-900 border-yellow-300',
    activeColor: 'bg-yellow-600 text-white border-yellow-600 shadow-md ring-2 ring-yellow-300',
  },
  HPP_MAKLON_JAHIT: {
    id: 'HPP_MAKLON_JAHIT',
    label: 'Maklon Jahit & CMT (Subkontrak Luar)',
    shortLabel: 'Maklon Jahit/CMT',
    group: 'HPP',
    type: 'EXPENSE',
    description: 'Biaya maklon jahit dan CMT ke mitra luar workshop',
    badgeColor: 'bg-stone-50 text-stone-800 border-stone-300',
    activeColor: 'bg-stone-700 text-white border-stone-700 shadow-md ring-2 ring-stone-400',
  },
  HPP_SABLON: {
    id: 'HPP_SABLON',
    label: 'Cetak Sablon, Sublim & Percetakan',
    shortLabel: 'Sablon & Percetakan',
    group: 'HPP',
    type: 'EXPENSE',
    description: 'Biaya cetak transfer film DTF, tinta plastisol, print sublim & percetakan',
    badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    activeColor: 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-300',
  },
  HPP_BORDIR: {
    id: 'HPP_BORDIR',
    label: 'Bordir Komputer (Tajima & Barudan)',
    shortLabel: 'Bordir Komputer',
    group: 'HPP',
    type: 'EXPENSE',
    description: 'Ongkos bordir komputer, stik bordir dan film punching',
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
    activeColor: 'bg-purple-600 text-white border-purple-600 shadow-md ring-2 ring-purple-300',
  },

  // --- OPEX ---
  OPEX_ALL: {
    id: 'OPEX_ALL',
    label: 'Total Seluruh Beban Operasional (OPEX)',
    shortLabel: 'Total Beban Operasional',
    group: 'OPEX',
    type: 'EXPENSE',
    isMaster: true,
    description: 'Total seluruh biaya operasional kantor, workshop, utilitas, gaji & admin',
    badgeColor: 'bg-rose-50 text-rose-900 border-rose-300',
    activeColor: 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-300',
  },
  OPEX_GAJI: {
    id: 'OPEX_GAJI',
    label: 'Gaji Staf Kantor, Manajemen & Kasbon',
    shortLabel: 'Gaji & Kasbon',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Payroll gaji tetap bulanan admin, staf kantor, manajemen, serta kasbon',
    badgeColor: 'bg-rose-50/80 text-rose-800 border-rose-200',
    activeColor: 'bg-rose-700 text-white border-rose-700 shadow-md ring-2 ring-rose-400',
  },
  OPEX_SEWA: {
    id: 'OPEX_SEWA',
    label: 'Beban Sewa Gedung & Workshop',
    shortLabel: 'Sewa Gedung',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Alokasi biaya sewa kontrakan workshop, ruko, gedung & bangunan',
    badgeColor: 'bg-red-50 text-red-800 border-red-200',
    activeColor: 'bg-red-600 text-white border-red-600 shadow-md ring-2 ring-red-300',
  },
  OPEX_UTILITAS: {
    id: 'OPEX_UTILITAS',
    label: 'Listrik Pabrik 3 Phase, Air & Internet',
    shortLabel: 'Listrik & Utilitas',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Token listrik PLN 3 phase mesin, tagihan air PDAM & paket internet fiber',
    badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
    activeColor: 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-300',
  },
  OPEX_MARKETING: {
    id: 'OPEX_MARKETING',
    label: 'Pemasaran, Iklan Ads & Komisi',
    shortLabel: 'Marketing & Iklan',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Biaya iklan Meta/TikTok Ads, Google Ads, dan komisi marketing/reseller',
    badgeColor: 'bg-pink-50 text-pink-800 border-pink-200',
    activeColor: 'bg-pink-600 text-white border-pink-600 shadow-md ring-2 ring-pink-300',
  },
  OPEX_SERVIS: {
    id: 'OPEX_SERVIS',
    label: 'Pemeliharaan & Servis Mesin Pabrik',
    shortLabel: 'Servis Mesin',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Servis rutin mesin obras/jahit, oli mesin, dinamo servo, & sparepart',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    activeColor: 'bg-slate-700 text-white border-slate-700 shadow-md ring-2 ring-slate-400',
  },
  OPEX_ATK_OPS: {
    id: 'OPEX_ATK_OPS',
    label: 'Operasional, ATK, Bensin & Konsumsi',
    shortLabel: 'ATK, Bensin & Ops',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Lakban, plastik packing, bensin BBM kargo, konsumsi makan siang & lembur',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    activeColor: 'bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-slate-400',
  },
  OPEX_ADMIN_BANK: {
    id: 'OPEX_ADMIN_BANK',
    label: 'Biaya Administrasi Bank & Payment Gateway',
    shortLabel: 'Admin Bank',
    group: 'OPEX',
    type: 'EXPENSE',
    description: 'Biaya admin bulanan bank BCA/Mandiri, biaya transfer & fee gateway',
    badgeColor: 'bg-gray-100 text-gray-800 border-gray-300',
    activeColor: 'bg-gray-700 text-white border-gray-700 shadow-md ring-2 ring-gray-400',
  },
};

/**
 * Mendeteksi grup Laba Rugi (REVENUE, HPP, OPEX) dan sub-kategori spesifik untuk suatu transaksi
 * Aturan ini 100% selaras dengan kalkulasi di ProfitAndLossStatementView.tsx
 */
export function getTxPlCategory(tx: {
  type: 'INCOME' | 'EXPENSE';
  category?: string;
  description?: string;
}): { group: PlGroup; subCategory: PlCategoryId } {
  const cat = (tx.category || '').toLowerCase();
  const desc = (tx.description || '').toLowerCase();
  const text = `${cat} ${desc}`;

  // 1. REVENUE / PEMASUKAN
  if (tx.type === 'INCOME') {
    if (text.includes('pelunasan') || text.includes('lunas') || text.includes('sisa bayar')) {
      return { group: 'REVENUE', subCategory: 'INCOME_PELUNASAN' };
    }
    if (text.includes('dp') || text.includes('uang muka') || text.includes('down payment')) {
      return { group: 'REVENUE', subCategory: 'INCOME_DP' };
    }
    return { group: 'REVENUE', subCategory: 'INCOME_LAIN' };
  }

  // 2. EXPENSE / PENGELUARAN
  // Evaluasi HPP terlebih dahulu sesuai aturan PSAK Konveksi

  // 2a. Maklon Sablon DTF, Sublim & Percetakan
  if (['sablon', 'dtf', 'plastisol', 'polyflex', 'film dtf', 'print dtf', 'tinta sablon', 'sublim', 'sublime', 'print pres', 'print press', 'percetakan', 'biaya cetak', 'cetak percetakan'].some((k) => text.includes(k))) {
    return { group: 'HPP', subCategory: 'HPP_SABLON' };
  }

  // 2b. Maklon Bordir Komputer
  if (['bordir', 'embroidery', 'tajima', 'stik bordir', 'punching bordir'].some((k) => text.includes(k))) {
    return { group: 'HPP', subCategory: 'HPP_BORDIR' };
  }

  // 2c. Makloon Jahit & CMT (Subkontrak)
  if (
    ['maklon jahit', 'makloon jahit', 'cmt jahit', 'sub jahit', 'ongkos jahit', 'jahit maklon', 'maklon', 'makloon', 'cmt'].some((k) => text.includes(k)) &&
    !['sablon', 'dtf', 'bordir', 'sublim', 'print pres', 'print press', 'percetakan'].some((k) => text.includes(k))
  ) {
    return { group: 'HPP', subCategory: 'HPP_MAKLON_JAHIT' };
  }

  // 2d. Bahan Baku Kain & Rib Utama
  if (['kain', 'bahan baku', 'fleece', 'lacoste', 'drill', 'combed', 'rib', 'cotton'].some((k) => text.includes(k))) {
    return { group: 'HPP', subCategory: 'HPP_KAIN' };
  }

  // 2e. Aksesoris & Perlengkapan Trims
  if (['aksesoris', 'benang', 'kancing', 'zipper', 'resleting', 'jarum', 'hangtag', 'label'].some((k) => text.includes(k))) {
    return { group: 'HPP', subCategory: 'HPP_AKSESORIS' };
  }

  // 2f. Upah Borongan Langsung (Potong & Jahit Internal)
  if (
    ['upah', 'borongan', 'ongkos potong', 'tukang potong', 'cutting', 'finishing', 'sewing', 'upah jahit', 'upah cutting'].some((k) => text.includes(k)) &&
    !['maklon', 'makloon', 'cmt', 'sablon', 'dtf', 'bordir'].some((k) => text.includes(k))
  ) {
    return { group: 'HPP', subCategory: 'HPP_UPAH' };
  }

  // 3. EXPENSE -> BEBAN OPERASIONAL (OPEX)
  // 3a. Gaji Staf Kantor, Manajemen & Kasbon
  if (['gaji', 'staf', 'manajemen', 'payroll', 'kasbon', 'admin'].some((k) => text.includes(k))) {
    return { group: 'OPEX', subCategory: 'OPEX_GAJI' };
  }

  // 3b. Beban Sewa Gedung & Workshop
  if (['sewa', 'kontrakan', 'gedung', 'ruko', 'bangunan', 'tempat', 'toko', 'gudang'].some((k) => text.includes(k))) {
    return { group: 'OPEX', subCategory: 'OPEX_SEWA' };
  }

  // 3c. Listrik Pabrik, Air & Internet
  if (['listrik', 'air', 'internet', 'pdam', 'pln', 'token', 'wifi'].some((k) => text.includes(k))) {
    return { group: 'OPEX', subCategory: 'OPEX_UTILITAS' };
  }

  // 3d. Pemasaran, Iklan Ads & Komisi
  if (['marketing', 'iklan', 'ads', 'komisi', 'reseller', 'promosi'].some((k) => text.includes(k))) {
    return { group: 'OPEX', subCategory: 'OPEX_MARKETING' };
  }

  // 3e. Pemeliharaan & Servis Mesin
  if (['servis', 'mesin', 'pemeliharaan', 'oli', 'sparepart', 'dinamo', 'obras'].some((k) => text.includes(k))) {
    return { group: 'OPEX', subCategory: 'OPEX_SERVIS' };
  }

  // 3f. Biaya Administrasi Bank & Payment Gateway
  if (['admin bank', 'biaya transfer', 'payment gateway', 'midtrans', 'administrasi'].some((k) => text.includes(k))) {
    return { group: 'OPEX', subCategory: 'OPEX_ADMIN_BANK' };
  }

  // 3g. Default: Operasional, ATK, Bensin/Transport, Konsumsi & Beban Umum Lainnya
  return { group: 'OPEX', subCategory: 'OPEX_ATK_OPS' };
}

/**
 * Mencocokkan apakah suatu transaksi memenuhi filter kategori Laba Rugi yang sedang dipilih
 */
export function matchesPlCategory(
  tx: { type: 'INCOME' | 'EXPENSE'; category?: string; description?: string },
  categoryId: PlCategoryId
): boolean {
  const { group, subCategory } = getTxPlCategory(tx);

  // Filter Master Grup
  if (categoryId === 'INCOME_ALL') return group === 'REVENUE';
  if (categoryId === 'HPP_ALL') return group === 'HPP';
  if (categoryId === 'OPEX_ALL') return group === 'OPEX';

  // Filter Sub-Kategori Spesifik
  return subCategory === categoryId;
}

export interface PlCategorySummaryItem {
  id: PlCategoryId;
  label: string;
  shortLabel: string;
  group: PlGroup;
  type: 'INCOME' | 'EXPENSE';
  isMaster?: boolean;
  totalAmount: number;
  count: number;
  description: string;
  badgeColor: string;
  activeColor: string;
}

export interface PlBreakdownSummary {
  revenue: {
    master: PlCategorySummaryItem;
    subCategories: PlCategorySummaryItem[];
  };
  hpp: {
    master: PlCategorySummaryItem;
    subCategories: PlCategorySummaryItem[];
  };
  opex: {
    master: PlCategorySummaryItem;
    subCategories: PlCategorySummaryItem[];
  };
  totalRevenue: number;
  totalHpp: number;
  totalOpex: number;
  grossProfit: number;
  netOperatingCashFlow: number;
}

/**
 * Menghitung rekapitulasi nominal & jumlah transaksi per kategori Laba Rugi
 */
export function calculatePlBreakdown(
  transactions: Array<{ type: 'INCOME' | 'EXPENSE'; amount?: number; category?: string; description?: string }>
): PlBreakdownSummary {
  // Map akumulator nominal & jumlah transaksi
  const totals: Record<PlCategoryId, { total: number; count: number }> = {
    INCOME_ALL: { total: 0, count: 0 },
    INCOME_PELUNASAN: { total: 0, count: 0 },
    INCOME_DP: { total: 0, count: 0 },
    INCOME_LAIN: { total: 0, count: 0 },

    HPP_ALL: { total: 0, count: 0 },
    HPP_KAIN: { total: 0, count: 0 },
    HPP_AKSESORIS: { total: 0, count: 0 },
    HPP_UPAH: { total: 0, count: 0 },
    HPP_MAKLON_JAHIT: { total: 0, count: 0 },
    HPP_SABLON: { total: 0, count: 0 },
    HPP_BORDIR: { total: 0, count: 0 },

    OPEX_ALL: { total: 0, count: 0 },
    OPEX_GAJI: { total: 0, count: 0 },
    OPEX_SEWA: { total: 0, count: 0 },
    OPEX_UTILITAS: { total: 0, count: 0 },
    OPEX_MARKETING: { total: 0, count: 0 },
    OPEX_SERVIS: { total: 0, count: 0 },
    OPEX_ATK_OPS: { total: 0, count: 0 },
    OPEX_ADMIN_BANK: { total: 0, count: 0 },
  };

  transactions.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    const { group, subCategory } = getTxPlCategory(tx);

    // Akumulasi Sub-kategori
    totals[subCategory].total += amt;
    totals[subCategory].count += 1;

    // Akumulasi Master
    if (group === 'REVENUE') {
      totals.INCOME_ALL.total += amt;
      totals.INCOME_ALL.count += 1;
    } else if (group === 'HPP') {
      totals.HPP_ALL.total += amt;
      totals.HPP_ALL.count += 1;
    } else if (group === 'OPEX') {
      totals.OPEX_ALL.total += amt;
      totals.OPEX_ALL.count += 1;
    }
  });

  const createItem = (id: PlCategoryId): PlCategorySummaryItem => {
    const meta = PL_CATEGORIES_META[id];
    return {
      ...meta,
      totalAmount: totals[id].total,
      count: totals[id].count,
    };
  };

  const revenueSub: PlCategoryId[] = ['INCOME_PELUNASAN', 'INCOME_DP', 'INCOME_LAIN'];
  const hppSub: PlCategoryId[] = ['HPP_KAIN', 'HPP_AKSESORIS', 'HPP_UPAH', 'HPP_MAKLON_JAHIT', 'HPP_SABLON', 'HPP_BORDIR'];
  const opexSub: PlCategoryId[] = ['OPEX_GAJI', 'OPEX_SEWA', 'OPEX_UTILITAS', 'OPEX_MARKETING', 'OPEX_SERVIS', 'OPEX_ATK_OPS', 'OPEX_ADMIN_BANK'];

  const totalRevenue = totals.INCOME_ALL.total;
  const totalHpp = totals.HPP_ALL.total;
  const totalOpex = totals.OPEX_ALL.total;
  const grossProfit = totalRevenue - totalHpp;
  const netOperatingCashFlow = grossProfit - totalOpex;

  return {
    revenue: {
      master: createItem('INCOME_ALL'),
      subCategories: revenueSub.map(createItem),
    },
    hpp: {
      master: createItem('HPP_ALL'),
      subCategories: hppSub.map(createItem),
    },
    opex: {
      master: createItem('OPEX_ALL'),
      subCategories: opexSub.map(createItem),
    },
    totalRevenue,
    totalHpp,
    totalOpex,
    grossProfit,
    netOperatingCashFlow,
  };
}
