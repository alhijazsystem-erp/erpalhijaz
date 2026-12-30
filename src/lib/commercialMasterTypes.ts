export type BuyerPaymentSystem = 'COD' | 'SETIAP_SABTU' | 'TEMPO_14_HARI' | 'CUSTOM';

export type BuyerOrderCategory = 'Gamis' | 'Jaket' | 'Kemeja' | 'One set' | 'Celana' | (string & {});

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
  return [];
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
  return [];
}

export function createInitialArMonitoringItems(): CustomerArMonitoringItem[] {
  return [];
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

export interface QuotationColorMatrixRow {
  id: string;
  colorName: string;
  sizes: Record<string, number>;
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
  salesName?: string;
  buyerPhone?: string;
  buyerAddress?: string;
  brandName: string;
  articleName: string;
  category: BuyerOrderCategory;
  estimatedQty: number;
  sizeBreakdown?: { S: number; M: number; L: number; XL: number; XXL: number };
  customSizes?: QuotationSizeEntry[];
  colorMatrix?: QuotationColorMatrixRow[];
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
  return [];
}
