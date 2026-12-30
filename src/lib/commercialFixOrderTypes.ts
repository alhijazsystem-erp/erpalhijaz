import { GarmentSopOrder } from './garmentSopTypes';

export type OfferStatus = 'DRAFT_PENAWARAN' | 'REVISI_NEGOSIASI' | 'PENAWARAN_FIX';

export interface ConditionalHandlingPoint {
  id: string;
  label: string;
  handler: 'Buyer' | 'Garment' | 'Kondisional';
  note: string;
}

export interface SketchAnnotationPin {
  id: string;
  number: number;
  xPercent: number;
  yPercent: number;
  targetXPercent?: number;
  targetYPercent?: number;
  color?: string;
  strokeWidth?: 'thin' | 'medium' | 'thick';
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  endCap?: 'arrow' | 'dot' | 'none';
  label: string;
  specValue: string;
}

export interface FixOrderAccessoryItem {
  id: string;
  name: string;
  qtyPerPcs: string;
  handler: 'Garment' | 'Buyer';
  note: string;
  photoUrl: string;
}

export interface CriticalProcessAttachment {
  id: string;
  title: string;
  photoUrl: string;
  note: string;
}

export const FIX_ORDER_PROCESS_OPTIONS = [
  'Full CMT',
  'Cutting',
  'Bordir/Sablon',
  'Sewing',
  'Washing',
  'Buang Benang',
  'Lubang Kancing',
  'Pasang Aksesoris',
  'Ironing',
  'Packing',
  'Folding',
  'Pengebalan',
] as const;

export interface ColorSizeMatrixRow {
  id: string;
  colorName: string;
  S: number;
  M: number;
  L: number;
  XL: number;
  XXL: number;
  customSizes?: Record<string, number>;
}

export type PoIncoterm = 'CMT' | 'FOB' | 'CIF';
export type PoPaymentTerms = 'COD' | 'NET_30' | 'NET_60' | 'DP_50' | 'CUSTOM';
export type PoPriority = 'NORMAL' | 'HIGH' | 'URGENT';
export type StyleGender = 'Women' | 'Men' | 'Kids' | 'Unisex';

export interface ColorSampleMaterialCell {
  colorName: string;
  fabricCode: string;
  swatchUrl?: string;
}

export interface ColorSampleComboRow {
  id: string;
  comboNo: number;
  materials: ColorSampleMaterialCell[];
}

export interface FabricTestReport {
  testDate: string;
  inspectorName: string;
  supplierName: string;
  fabricNames: [string, string, string, string];
  widthTest: [string, string, string, string];
  widthNote: string;
  shrinkageTest: [string, string, string, string];
  shrinkageNote: string;
  bowingTest: [string, string, string, string];
  bowingNote: string;
  shadingTest: [string, string, string, string];
  shadingNote: string;
  conclusion: string;
}

export interface CommercialFixOrderRecord {
  orderId: string;
  updatedAt: string;

  // 1. Form Penawaran & Perjanjian Kerja
  offerStatus: OfferStatus;
  offerRevisionNo: number;
  offerRevisionNote: string;
  productDetailPhotos: string[];
  conditionalHandlingPoints: ConditionalHandlingPoint[];

  // 2. Fix Order — Identitas & Detail
  quotationRefNo?: string;
  buyerCode: string;
  buyerPhone: string;
  brandName: string;
  salesName: string;
  codePo: string;
  internalPoNumber?: string;
  customerPoNumber?: string;
  poDate?: string;
  receivedDate?: string;
  paymentTerms?: PoPaymentTerms;
  incoterm?: PoIncoterm;
  priority?: PoPriority;
  gender?: StyleGender;
  season?: string;
  year?: string;
  typeOrder: 'Repeat' | 'New' | 'Sample';
  category: 'Gamis' | 'Jaket' | 'Kemeja' | 'One set' | 'Celana' | 'Lainnya';
  datelineMassalOrSample: string;
  priceCmtOrSample: number;
  taxPercent?: number;
  additionalCost?: number;

  // 3. Target Produksi (Est Qty per Size & Matrix Warna x Size)
  colorSizeMatrix?: ColorSizeMatrixRow[];
  customSizeLabels?: string[];
  activeSizeColumns?: string[];
  targetQty: {
    S: number;
    M: number;
    L: number;
    XL: number;
    XXL: number;
    allSize: number;
  };

  // 3B. Status DP, Bahan Masuk & Gerbang PPIC
  dpAmount?: number;
  dpPaidDate?: string;
  dpStatus?: 'BELUM' | 'DP_MASUK' | 'LUNAS';
  fabricStatus?: 'BELUM_MASUK' | 'PARSIAL' | 'LENGKAP';
  fabricInDate?: string;
  fabricNotes?: string;
  sentToPpicAt?: string;

  // 4. Spesifikasi + Sketsa Annotasi Nomor
  specGuideText: string;
  sketchImageUrl: string;
  sketchPins: SketchAnnotationPin[];
  specTableRows?: Array<{
    id: string;
    no: number;
    description: string;
    values: Record<string, string>;
    note: string;
  }>;
  specNotes?: string;

  // 5. Detail Aksesoris per Pcs
  accessories: FixOrderAccessoryItem[];

  // 6. Lampiran Kritikal Proses
  criticalAttachments: CriticalProcessAttachment[];

  // 7. Proses
  selectedProcesses: string[];
  customProcessNote: string;

  // 8. Kesepakatan Reject & Delivery
  rejectJadiRule: string;
  rejectTidakJadiRule: string;
  deliveryRawHandler: 'Buyer' | 'Garment';
  deliveryFinishedHandler: 'Garment' | 'Buyer';
  deliveryPartialMaxGarment: number;
  exFactoryDate?: string;
  shipmentDate?: string;
  deliveryDate?: string;
  shipToAddress?: string;
  shipToMapLink?: string;
  allowPartialShipment?: boolean;
  buyerPoAttachmentUrl?: string;
  buyerPoAttachmentName?: string;
  colorSampleColumns?: number;
  colorSamples?: ColorSampleComboRow[];
  fabricTestReport?: FabricTestReport;
  generalNote: string;
}

export function createInitialCommercialFixOrder(order: GarmentSopOrder): CommercialFixOrderRecord {
  return {
    orderId: order.id,
    updatedAt: new Date().toISOString(),

    offerStatus: 'DRAFT_PENAWARAN',
    offerRevisionNo: 1,
    offerRevisionNote: '',
    productDetailPhotos: [],
    conditionalHandlingPoints: [
      { id: 'hp-1', label: 'Bahan Kain Utama', handler: order.businessModel === 'CMT' ? 'Buyer' : 'Garment', note: 'Sesuai PO' },
      { id: 'hp-2', label: 'Benang Jahit & Obras', handler: 'Garment', note: 'Matching warna kain' },
      { id: 'hp-3', label: 'Aksesoris (Resleting/Kancing/Label)', handler: 'Kondisional', note: 'Cek kesepakatan per item' },
    ],

    buyerCode: `BYR-${order.code.slice(-3)}`,
    buyerPhone: '',
    brandName: order.buyerName || '',
    salesName: '',
    codePo: order.code,
    internalPoNumber: order.code,
    customerPoNumber: '',
    poDate: new Date().toISOString().slice(0, 10),
    receivedDate: new Date().toISOString().slice(0, 10),
    paymentTerms: 'DP_50',
    incoterm: order.businessModel === 'CMT' ? 'CMT' : 'FOB',
    priority: 'NORMAL',
    gender: 'Women',
    season: 'All Season',
    year: String(new Date().getFullYear()),
    typeOrder: order.orderCategory === 'EXISTING' ? 'Repeat' : 'New',
    category: 'Gamis',
    datelineMassalOrSample: order.dueDate || '',
    priceCmtOrSample: order.negotiatedPricePerPcs || 0,
    taxPercent: 0,
    additionalCost: 0,

    colorSizeMatrix: [
      {
        id: 'mtx-1',
        colorName: 'Black',
        S: Math.round((order.estimatedQty || 0) * 0.15),
        M: Math.round((order.estimatedQty || 0) * 0.2),
        L: Math.round((order.estimatedQty || 0) * 0.15),
        XL: Math.round((order.estimatedQty || 0) * 0.1),
        XXL: 0,
      },
      {
        id: 'mtx-2',
        colorName: 'Navy',
        S: Math.round((order.estimatedQty || 0) * 0.1),
        M: Math.round((order.estimatedQty || 0) * 0.15),
        L: Math.round((order.estimatedQty || 0) * 0.1),
        XL: Math.round((order.estimatedQty || 0) * 0.05),
        XXL: 0,
      },
    ],

    targetQty: {
      S: Math.round((order.estimatedQty || 0) * 0.25),
      M: Math.round((order.estimatedQty || 0) * 0.35),
      L: Math.round((order.estimatedQty || 0) * 0.25),
      XL: Math.round((order.estimatedQty || 0) * 0.15),
      XXL: 0,
      allSize: 0,
    },

    specGuideText: '',
    sketchImageUrl: '',
    sketchPins: [],

    accessories: [
      {
        id: 'acc-1',
        name: 'Resleting / Karet / Kancing',
        qtyPerPcs: '1 Pcs',
        handler: 'Buyer',
        note: '',
        photoUrl: '',
      },
    ],

    criticalAttachments: [
      {
        id: 'crit-1',
        title: 'Kritikal Jahitan Kerah / Manset',
        photoUrl: '',
        note: '',
      },
    ],

    selectedProcesses: ['Full CMT', 'Cutting', 'Sewing', 'Buang Benang', 'Pasang Aksesoris', 'Ironing', 'Packing'],
    customProcessNote: '',

    rejectJadiRule: 'Harga CMT Full',
    rejectTidakJadiRule: 'Tidak menjadi tanggungan',
    deliveryRawHandler: 'Buyer',
    deliveryFinishedHandler: 'Garment',
    deliveryPartialMaxGarment: 2,
    exFactoryDate: order.dueDate || '',
    shipmentDate: order.dueDate || '',
    deliveryDate: order.dueDate || '',
    shipToAddress: '',
    shipToMapLink: '',
    allowPartialShipment: true,
    buyerPoAttachmentUrl: '',
    buyerPoAttachmentName: '',
    generalNote: '',
  };
}
