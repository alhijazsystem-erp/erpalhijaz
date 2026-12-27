export type BuyerPaymentSystem = 'COD' | 'SETIAP_SABTU' | 'TEMPO_14_HARI' | 'CUSTOM';

export type BuyerOrderCategory = 'Gamis' | 'Jaket' | 'Kemeja' | 'One set' | 'Celana';

export interface BuyerOrderHistoryItem {
  id: string;
  codePo: string;
  articleName: string;
  photoUrl: string;
  pricePerPcs: number;
  qty: number;
  totalInvoice: number;
  date: string;
}

export interface CommercialBuyerProfile {
  id: string;
  uniqueCode: string;
  ownerName: string;
  ownerPhone: string;
  picProduksiName: string;
  picProduksiPhone: string;
  brands: string[];
  paymentSystem: BuyerPaymentSystem;
  paymentNote: string;
  address: string;
  mapLat: string;
  mapLng: string;
  mapLink: string;
  orderCategories: BuyerOrderCategory[];
  orderHistory: BuyerOrderHistoryItem[];
  isPriority?: boolean;
  lastOrderDate?: string;
  updatedAt: string;
}

export interface SupplierProductItem {
  id: string;
  productName: string;
  photoUrl: string;
  pricePerPcs: number;
  unit: string;
}

export interface CommercialSupplierProfile {
  id: string;
  uniqueCode: string;
  storeName: string;
  ownerName: string;
  phone: string;
  address: string;
  suppliedProducts: SupplierProductItem[];
  updatedAt: string;
}

export const BUYER_ORDER_CATEGORY_OPTIONS: BuyerOrderCategory[] = [
  'Gamis',
  'Jaket',
  'Kemeja',
  'One set',
  'Celana',
];

export const BUYER_PAYMENT_SYSTEM_LABELS: Record<BuyerPaymentSystem, string> = {
  COD: 'COD (Cash on Delivery)',
  SETIAP_SABTU: 'Setiap Hari Sabtu',
  TEMPO_14_HARI: 'Tempo 14 Hari dari Nota Pengiriman',
  CUSTOM: 'Kesepakatan Khusus',
};

export function createInitialBuyerProfiles(): CommercialBuyerProfile[] {
  return [
    {
      id: 'byr-001',
      uniqueCode: 'BYR-AHG-001',
      ownerName: 'H. Ahmad Fauzi (PT Busana Syariah Nusantara)',
      ownerPhone: '0812-8899-1122',
      picProduksiName: 'Ibu Rina (Merchandising)',
      picProduksiPhone: '0813-7766-5544',
      brands: ['Busana Syariah', 'Nusantara Modest'],
      paymentSystem: 'TEMPO_14_HARI',
      paymentNote: 'Jatuh tempo 14 hari setelah surat jalan diterima',
      address: 'Jl. Soekarno Hatta No. 120, Bandung, Jawa Barat',
      mapLat: '-6.9412',
      mapLng: '107.6191',
      mapLink: 'https://maps.google.com/?q=-6.9412,107.6191',
      orderCategories: ['Gamis', 'One set'],
      orderHistory: [
        {
          id: 'hist-1',
          codePo: 'CMT-AHG-2026-001',
          articleName: 'Gamis Twill Premium Series A',
          photoUrl: '',
          pricePerPcs: 22000,
          qty: 1200,
          totalInvoice: 26400000,
          date: '2026-12-10',
        },
      ],
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function createInitialSupplierProfiles(): CommercialSupplierProfile[] {
  return [
    {
      id: 'sup-ahg-001',
      uniqueCode: 'SUP-AHG-001',
      storeName: 'Toko Tekstil & Aksesoris Barokah',
      ownerName: 'Pak Hendra',
      phone: '0811-2233-4455',
      address: 'Pasar Baru Trade Center Lt. 2, Bandung',
      suppliedProducts: [
        {
          id: 'sprod-1',
          productName: 'Benang Jahit Astra 40/2',
          photoUrl: '',
          pricePerPcs: 3500,
          unit: 'Cones',
        },
        {
          id: 'sprod-2',
          productName: 'Resleting Jepang YKK 50cm',
          photoUrl: '',
          pricePerPcs: 4200,
          unit: 'Pcs',
        },
      ],
      updatedAt: new Date().toISOString(),
    },
  ];
}

export interface CommercialBrandMaster {
  id: string;
  brandCode: string;
  brandName: string;
  buyerId: string;
  buyerName: string;
  category: BuyerOrderCategory | 'Multi-Kategori';
  country: string;
  socialMedia: string;
  status: 'ACTIVE' | 'INACTIVE';
  startDate: string;
  notes: string;
  updatedAt: string;
}

export type ArInvoiceStatus = 'NOT_YET_DUE' | 'PARTIAL' | 'OVERDUE' | 'PAID';

export interface CustomerArMonitoringItem {
  id: string;
  codePo: string;
  buyerName: string;
  brandName: string;
  invoiceNumber: string;
  totalInvoice: number;
  paidDp: number;
  dueDate: string;
  collectionTargetDate: string;
  notes: string;
  updatedAt: string;
}

export function computeArStatus(item: CustomerArMonitoringItem, todayIso = new Date().toISOString().slice(0, 10)): ArInvoiceStatus {
  const outstanding = Math.max(0, (item.totalInvoice || 0) - (item.paidDp || 0));
  if (outstanding <= 0 && item.totalInvoice > 0) return 'PAID';
  if (item.dueDate && item.dueDate < todayIso && outstanding > 0) return 'OVERDUE';
  if ((item.paidDp || 0) > 0 && outstanding > 0) return 'PARTIAL';
  return 'NOT_YET_DUE';
}

export function computeArSummary(items: CustomerArMonitoringItem[]) {
  const todayIso = new Date().toISOString().slice(0, 10);
  let totalInvoice = 0;
  let totalPaid = 0;
  let notYetDue = 0;
  let overdue = 0;
  let partialCount = 0;
  let overdueCount = 0;

  for (const item of items) {
    const inv = Math.max(0, item.totalInvoice || 0);
    const paid = Math.min(inv, Math.max(0, item.paidDp || 0));
    const out = Math.max(0, inv - paid);
    totalInvoice += inv;
    totalPaid += paid;

    const status = computeArStatus(item, todayIso);
    if (status === 'OVERDUE') {
      overdue += out;
      overdueCount += 1;
    } else if (status === 'PARTIAL') {
      notYetDue += out;
      partialCount += 1;
    } else if (status === 'NOT_YET_DUE') {
      notYetDue += out;
    }
  }

  const totalOutstanding = Math.max(0, totalInvoice - totalPaid);
  const collectionAchievementPct = totalInvoice > 0 ? Math.round((totalPaid / totalInvoice) * 100) : 0;

  return {
    totalInvoice,
    totalPaid,
    totalOutstanding,
    notYetDue,
    overdue,
    partialCount,
    overdueCount,
    collectionAchievementPct,
  };
}

export function createInitialBrandMasters(): CommercialBrandMaster[] {
  return [
    {
      id: 'brd-001',
      brandCode: 'BRD-BSN-01',
      brandName: 'Busana Syariah',
      buyerId: 'byr-001',
      buyerName: 'PT Busana Syariah Nusantara',
      category: 'Gamis',
      country: 'Indonesia',
      socialMedia: '@busanasyariah.id',
      status: 'ACTIVE',
      startDate: '2025-03-01',
      notes: 'Brand utama seri gamis premium & one set',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'brd-002',
      brandCode: 'BRD-NSM-02',
      brandName: 'Nusantara Modest',
      buyerId: 'byr-001',
      buyerName: 'PT Busana Syariah Nusantara',
      category: 'One set',
      country: 'Malaysia & Indonesia',
      socialMedia: '@nusantaramodest',
      status: 'ACTIVE',
      startDate: '2026-01-15',
      notes: 'Lini ekspor Asia Tenggara',
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function createInitialArMonitoringItems(): CustomerArMonitoringItem[] {
  return [
    {
      id: 'ar-001',
      codePo: 'CMT-AHG-2026-001',
      buyerName: 'PT Busana Syariah Nusantara',
      brandName: 'Busana Syariah',
      invoiceNumber: 'INV/AHG/2026/12-001',
      totalInvoice: 26400000,
      paidDp: 13200000,
      dueDate: '2027-01-10',
      collectionTargetDate: '2027-01-05',
      notes: 'DP 50% sudah masuk, pelunasan H+14 setelah kirim',
      updatedAt: new Date().toISOString(),
    },
  ];
}

export type QuotationApprovalStatus = 'PENDING' | 'APPROVED' | 'REVISION' | 'REJECTED';
export type QuotationOrderNature = 'NEW' | 'REPEAT';
export type OwnerQuotationApprovalStatus =
  | 'DRAFT'
  | 'WAITING_OWNER'
  | 'APPROVED_OWNER'
  | 'REVISE_PRICE_OWNER'
  | 'REJECTED_OWNER';

export interface CmtChecklistRow {
  id: string;
  label: string;
  handler: 'Buyer' | 'Garment' | '';
}

export interface CmtChecklistSection {
  items: CmtChecklistRow[];
  specialInstruction: string;
}

export interface CmtAgreementData {
  rejectJadiPrice: string;
  rejectJadiInstruction: string;
  rejectTidakJadiPrice: string;
  rejectTidakJadiInstruction: string;
  paymentSystem: string;
  paymentSpecialInstruction: string;
  persiapan: CmtChecklistSection;
  bahanBaku: CmtChecklistSection;
  proses: CmtChecklistSection;
  delivery: CmtChecklistSection;
}

export function createDefaultCmtAgreement(): CmtAgreementData {
  return {
    rejectJadiPrice: 'Harga Normal / Potong Tagihan',
    rejectJadiInstruction: 'Dikembalikan / dihitung sesuai kesepakatan',
    rejectTidakJadiPrice: 'Diperbaiki (Rework)',
    rejectTidakJadiInstruction: 'Wajib rework sebelum packing',
    paymentSystem: 'DP 50% di awal, pelunasan saat barang siap kirim',
    paymentSpecialInstruction: '',
    persiapan: {
      items: [
        { id: 'prep-1', label: 'Sample disediakan oleh', handler: 'Buyer' },
        { id: 'prep-2', label: 'Patrun disediakan oleh', handler: 'Garment' },
        { id: 'prep-3', label: 'Spesifikasi ukuran disediakan oleh', handler: 'Buyer' },
      ],
      specialInstruction: '',
    },
    bahanBaku: {
      items: [
        { id: 'mat-1', label: 'Kain disediakan oleh', handler: 'Buyer' },
        { id: 'mat-2', label: 'Benang jait disediakan oleh', handler: 'Garment' },
        { id: 'mat-3', label: 'Resleting disediakan oleh', handler: 'Buyer' },
        { id: 'mat-4', label: 'Kain keras/kain kapas/vislin disediakan oleh', handler: 'Garment' },
        { id: 'mat-5', label: 'Kancing disediakan oleh', handler: 'Buyer' },
        { id: 'mat-6', label: 'Label disediakan Oleh', handler: 'Buyer' },
        { id: 'mat-7', label: 'Size disediakan oleh', handler: 'Buyer' },
        { id: 'mat-8', label: 'Handtag disediakan oleh', handler: 'Buyer' },
        { id: 'mat-9', label: 'Tali handtag disediakan oleh', handler: 'Buyer' },
        { id: 'mat-10', label: 'Polybag/plastik disediakan oleh', handler: 'Garment' },
      ],
      specialInstruction: '',
    },
    proses: {
      items: [
        { id: 'proc-1', label: 'Cutting bahan dilakukan oleh', handler: 'Garment' },
        { id: 'proc-2', label: 'Buang benang dilakukan oleh', handler: 'Garment' },
        { id: 'proc-3', label: 'Finishing dilakukan oleh (Licin, Packing, pasang tag)', handler: 'Garment' },
      ],
      specialInstruction: '',
    },
    delivery: {
      items: [
        { id: 'del-1', label: 'Pengiriman bahan baku dilakukan oleh', handler: 'Buyer' },
        { id: 'del-2', label: 'Pengiriman produk jadi dilakukan oleh', handler: 'Garment' },
      ],
      specialInstruction: '',
    },
  };
}

export interface QuotationArticleRow {
  id: string;
  articleName: string;
  brandName: string;
  category: BuyerOrderCategory;
  qty: number;
  unitPrice: number;
  estTurunJob: string;
  targetDeliveryDate: string;
}

export interface QuotationRevisionSnapshot {
  rev: number;
  date: string;
  unitPrice: number;
  estimatedQty: number;
  note: string;
}

export interface QuotationSizeEntry {
  id: string;
  label: string;
  qty: number;
}

export interface QuotationWaitingListItem {
  id: string;
  quotationNo: string;
  orderNature?: QuotationOrderNature;
  ownerApprovalStatus?: OwnerQuotationApprovalStatus;
  ownerRevisedPrice?: number;
  ownerApprovalNote?: string;
  ownerReviewedAt?: string;
  revisionNo?: number;
  revisionReason?: string;
  revisionHistory?: QuotationRevisionSnapshot[];
  validUntil?: string;
  businessModel?: 'CMT' | 'FOB';
  fabricInHouseDate?: string;
  estHppPerPcs?: number;
  minPricePerPcs?: number;
  buyerName: string;
  buyerPhone?: string;
  buyerAddress?: string;
  brandName: string;
  articleName: string;
  category: BuyerOrderCategory;
  estimatedQty: number;
  sizeBreakdown?: { S: number; M: number; L: number; XL: number; XXL: number };
  customSizes?: QuotationSizeEntry[];
  extraArticles?: QuotationArticleRow[];
  colorBreakdown: string;
  bookingLine: string;
  unitPrice: number;
  estTurunJob?: string;
  targetDeliveryDate: string;
  buyerApproval: QuotationApprovalStatus;
  photoUrl: string;
  detailPhotos?: string[];
  notes: string;
  cmtAgreement?: CmtAgreementData;
  convertedToPoCode?: string;
  updatedAt: string;
}

export function createInitialQuotationItems(): QuotationWaitingListItem[] {
  return [
    {
      id: 'quo-001',
      quotationNo: 'QUO/AHG/2026/12-001',
      orderNature: 'NEW',
      ownerApprovalStatus: 'WAITING_OWNER',
      revisionNo: 1,
      revisionReason: '',
      revisionHistory: [],
      validUntil: '2027-01-05',
      businessModel: 'CMT',
      fabricInHouseDate: '2026-12-26',
      estHppPerPcs: 16500,
      minPricePerPcs: 21000,
      buyerName: 'PT Busana Syariah Nusantara',
      buyerPhone: '0812-8899-1122',
      buyerAddress: 'Jl. Soekarno Hatta No. 120, Bandung, Jawa Barat',
      brandName: 'Nusantara Modest',
      articleName: 'One Set Tunik Linen Series B',
      category: 'One set',
      estimatedQty: 800,
      sizeBreakdown: { S: 150, M: 250, L: 250, XL: 100, XXL: 50 },
      extraArticles: [],
      colorBreakdown: 'Sage (300), Cream (300), Espresso (200)',
      bookingLine: 'Line 2',
      unitPrice: 24000,
      estTurunJob: '2026-12-28',
      targetDeliveryDate: '2027-01-20',
      buyerApproval: 'PENDING',
      photoUrl: '',
      detailPhotos: [],
      notes: 'Menunggu ACC final warna Sage & kancing batok dari Buyer',
      cmtAgreement: createDefaultCmtAgreement(),
      updatedAt: new Date().toISOString(),
    },
  ];
}
