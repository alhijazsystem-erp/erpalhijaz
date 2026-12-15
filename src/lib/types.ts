export type UserRole = 
  | 'owner' 
  | 'admin' 
  | 'marketing' 
  | 'desain' 
  | 'purchasing' 
  | 'produksi'
  | 'content'
  | 'digital_marketing'
  | 'shipping'
  | 'potong'
  | 'sablon'
  | 'bordir'
  | 'jahit'
  | 'finishing'
  | 'cutting'
  | 'sewing'
  | 'cutting_sewing'
  | 'lobang_kancing'
  | 'steam'
  | 'packing'
  | 'buang_benang'
  | 'ppic'
  | 'admin_ppic'
  | 'sample_maker'
  | 'admin_produksi'
  | 'spv_cutting'
  | 'loading'
  | 'spv_produksi'
  | 'spv_line'
  | 'karu'
  | 'helper'
  | 'qc_inline'
  | 'gudang'
  | (string & {});

/**
 * Tahapan Rantai Estafet Antar-Divisi (End-to-End Workflow Pipeline)
 * Setiap tahapan memiliki Divisi Penanggung Jawab (Responsible Department)
 */
export type WorkflowStage = 
  | 'WAITING_DP'              // Divisi: Marketing / Keuangan (Tagih DP 50%)
  | 'WAITING_DESIGN'          // Divisi: Desain (Buat Mockup & Kirim Link Approval)
  | 'WAITING_APPROVAL'        // Pihak: Customer (Menunggu Klien Approve Desain)
  | 'WAITING_PURCHASING'      // Divisi: Purchasing (Belanja Bahan Kain & Aksesoris via Barcode)
  | 'CUTTING'                 // Divisi: Produksi - Potong Kain & Barcode Cutting
  | 'APPLICATION'             // Divisi: Produksi - Sablon / Bordir
  | 'SEWING'                  // Divisi: Produksi - Penjahitan
  | 'QC_PACKING'              // Divisi: Produksi - Finishing, Quality Control & Packing
  | 'WAITING_FINAL_PAYMENT'   // Divisi: Keuangan (Tagih Pelunasan Sebelum Kirim)
  | 'WAITING_SHIPPING'        // Divisi: Shipping (Kirim Paket & Input Resi)
  | 'COMPLETED';              // Selesai & Terkirim

export const WORKSHOP_STAGES_BEYOND_DESIGN: WorkflowStage[] = [
  'WAITING_PURCHASING',
  'CUTTING',
  'APPLICATION',
  'SEWING',
  'QC_PACKING',
  'WAITING_FINAL_PAYMENT',
  'WAITING_SHIPPING',
  'COMPLETED',
];

export type PaymentStatus = 'UNPAID' | 'DP_PAID' | 'PAID';

export interface OrderPaymentRecord {
  id: string;
  type: 'DP_AWAL' | 'DP_LANJUTAN' | 'PELUNASAN';
  title: string;
  amount: number;
  date: string;
  method: 'BCA' | 'MANDIRI' | 'PETTY_CASH' | 'QRIS' | string;
  proofUrl?: string;
  notes?: string;
  operatorName?: string;
  createdAt?: string;
}

export type DesignStatus = 'DRAFT' | 'WAITING_APPROVAL' | 'APPROVED' | 'REVISION';

export interface SizeBreakdown {
  size: string;
  qty: number;
}

export interface PricingCalculationResult {
  basePricePerPcs: number;
  totalQty: number;
  isMoqApplies: boolean;
  moqSurchargePerPcs: number;
  totalMoqSurcharge: number;
  sleeveType: 'SHORT' | 'LONG';
  sleeveSurchargePerPcs: number;
  totalSleeveSurcharge: number;
  sizeSurcharges: { size: string; qty: number; unitSurcharge: number; subtotal: number }[];
  totalSizeSurcharge: number;
  totalOrderPrice: number;
  recommendedDpAmount: number;
  remainingAmount: number;
}

export interface ReceiptOCRResult {
  merchantName: string;
  date: string;
  totalAmount: number;
  items: { description: string; amount: number }[];
  category: string;
  confidenceScore: number;
  engine?: 'gemini' | 'tesseract' | 'manual';
  isHandwritten?: boolean;
  notes?: string;
  noKey?: boolean;
}

export interface ProductionPhotoProof {
  id: string;
  stage: WorkflowStage | string;
  stageLabel: string;
  photoUrl: string;
  url?: string;
  stageName?: string;
  uploadedBy?: string;
  caption: string;
  timestamp: string;
  operatorName: string;
  [key: string]: any;
}

export type ShippingPaymentMethod = 'NON_COD' | 'COD' | 'FREE_SHIPPING';

export type CourierOption = 
  | 'J&T Express'
  | 'JNE'
  | 'J&T Cargo'
  | 'SiCepat'
  | 'Lalamove'
  | 'GoSend'
  | 'Travel'
  | 'Ambil ke Kantor';

export interface DesignPlacementItem {
  enabled: boolean;
  type?: string;           // Misal: 'Bordir Komputer', 'Sablon DTF', 'Sablon Plastisol'
  description?: string;    // Ukuran / catatan warna / instruksi
  fileUrl?: string;        // Data URL atau link file logo
  fileName?: string;       // Nama file logo yang diupload
  productionFileUrl?: string;
  productionFileName?: string;
  dimensions?: string;
  size?: string;
}

export interface DesignPlacements {
  chestLeft?: DesignPlacementItem;    // Logo Dada Kiri Utama
  chestLeft2?: DesignPlacementItem;   // Logo Dada Kiri Ke-2 / Tambahan
  chestRight?: DesignPlacementItem;   // Logo Dada Kanan Utama
  chestRight2?: DesignPlacementItem;  // Logo Dada Kanan Ke-2 / Tambahan
  sleeveLeft?: DesignPlacementItem;   // Logo Lengan Kiri
  sleeveRight?: DesignPlacementItem;  // Logo Lengan Kanan
  back?: DesignPlacementItem;         // Logo / Desain Belakang
  other?: DesignPlacementItem;        // Logo Tambahan / Kerah / Lainnya
  [key: string]: DesignPlacementItem | undefined;
}

export interface MemberSizeItem {
  no: number;
  nama: string;
  ukuran: string;
  jabatan?: string;
  nim?: string;
  catatan?: string;
  gender?: 'L' | 'P' | string;
  sleeveLength?: 'Pendek' | 'Panjang' | string;
  keterangan?: string;
}

export interface OrderItem {
  id?: string;
  productType: string;
  fabricType: string;
  fabricColor?: string;
  sleeveType?: 'SHORT' | 'LONG';
  applicationType?: string;
  quantity?: number;
  totalQty?: number;
  unitPrice?: number;
  totalPrice?: number;
  subtotal?: number;
  basePricePerPcs?: number;
  moqSurchargePerPcs?: number;
  mockupUrl?: string;
  cuttingType?: string;
  buttonType?: string;
  accessories?: any;
  designPlacements?: DesignPlacements;
  sizes?: { size: string; qty: number; surcharge?: number }[];
  notes?: string;
  [key: string]: any;
}

export interface ProductionDelayIssue {
  id?: string;
  hasDelay?: boolean;
  department?: string;
  reasonCategory?: string;
  originalDeadline?: string;
  revisedDeadline?: string;
  notes?: string;
  reportedAt?: string;
  stage?: string;
  issueCategory?: string;
  description?: string;
  impactDays?: number;
  reportedBy?: string;
  resolutionStatus?: 'OPEN' | 'RESOLVED';
  resolvedAt?: string;
  resolutionNote?: string;
  [key: string]: any;
}

export interface InventoryMaterialItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: 'Kain' | 'Aksesoris' | 'Benang' | 'Kancing' | 'Resleting' | 'Rib' | 'Packaging' | string;
  unit: 'Kg' | 'Rol' | 'Yard' | 'Meter' | 'Pcs' | 'Lusin' | 'Gross' | 'Cones' | 'Pack' | string;
  colorName?: string;        // Nama warna (misal: Hitam, Navy, Merah, Maroon)
  colorCode?: string;        // Kode warna (misal: Reaktif 01, 24B, 726GT)
  purchaseType: 'ROLAN' | 'ECERAN' | 'PACK' | 'BUNGKUS' | 'DUS' | 'GROSS' | 'LUSIN' | string;
  totalPurchasedQty: number; // Total jumlah yang dibeli saat purchasing
  usedQty: number;           // Total jumlah yang telah dipakai saat cutting/produksi
  remainingQty: number;      // Sisa bahan riil (totalPurchasedQty - usedQty)
  stockQty: number;          // Stok aktif tersedia di gudang
  minStock: number;          // Batas minimum peringatan stok menipis
  unitCost: number;          // Harga beli satuan (Rp)
  totalCost?: number;        // Total belanja (unitCost * totalPurchasedQty)
  supplierName?: string;     // Toko kain / vendor supplier
  spkNumber?: string;        // Nomor SPK terkait alokasi bahan
  orderId?: string;          // ID order terkait
  receiptPhotoUrl?: string;  // Foto bukti nota belanja bahan
  expenseTransactionId?: string; // ID transaksi pengeluaran di Buku Kas
  notes?: string;            // Catatan potongan / sisa bahan
  isReal: boolean;
  createdAt: string;
  updatedAt?: string;
  [key: string]: any;
}

export type { MakloonCategory, MakloonTaskItem } from './partnerData';


