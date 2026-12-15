import { 
  WorkflowStage, 
  ProductionPhotoProof, 
  ShippingPaymentMethod, 
  CourierOption, 
  DesignPlacements, 
  MemberSizeItem,
  OrderItem,
  ProductionDelayIssue,
  OrderPaymentRecord
} from './types';

export interface MockOrder {
  id: string;
  spkNumber: string;
  quotationNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  organization: string;
  productType: string;
  fabricType: string;
  fabricColor: string;
  sleeveType: 'SHORT' | 'LONG';
  applicationType: string;
  sizes: { size: string; qty: number; surcharge: number }[];
  totalQty: number;
  basePricePerPcs: number;
  moqSurchargePerPcs: number;
  totalPrice: number;
  dpAmount: number;
  remainingAmount: number;
  paymentStatus: 'UNPAID' | 'DP_PAID' | 'PAID';
  payments?: OrderPaymentRecord[];
  productionStatus: WorkflowStage;
  designStatus: 'DRAFT' | 'WAITING_APPROVAL' | 'APPROVED' | 'REVISION';
  mockupUrl?: string;
  deadline: string;
  courier?: string;
  trackingNumber?: string;
  notes?: string;
  currentDepartmentNotice?: string;
  progressPhotos?: ProductionPhotoProof[];
  productionPhotos?: ProductionPhotoProof[];
  deletedPhotoUrls?: string[];
  orderDate?: string;
  salesPerson?: string;
  accessories?: string[];
  cuttingType?: string;
  buttonType?: string;
  orderSource?: string;
  voucherCode?: string;
  discountAmount?: number;
  primaryColorCode?: string;
  comboColorCode1?: string;
  comboColorCode2?: string;
  comboColorCode3?: string;
  fabricColorComb1?: string;
  fabricColorComb2?: string;
  liningColor?: string;
  designReferenceType?: 'PRICE_ESTIMATE' | 'FIXED_DESIGN';
  shippingPaymentMethod?: ShippingPaymentMethod;
  shippingCourier?: CourierOption;
  destinationRegion?: string;
  destinationAddress?: string;
  estimatedWeightKg?: number;
  shippingCost?: number;
  designPlacements?: DesignPlacements;
  memberRoster?: MemberSizeItem[];
  revisionNotes?: string;
  productionDelay?: ProductionDelayIssue;
  ai3dRealisticMockupUrl?: string;
  stageTimestamps?: Record<string, string>;
  // Persetujuan SPK Konsumen (Gatekeeper Sebelum Produksi Lanjut)
  spkApprovalStatus?: 'PENDING' | 'APPROVED' | 'REVISION_REQUESTED';
  spkApprovedAt?: string;
  spkApprovedBy?: string;
  spkRevisionNotes?: string;
  spkNotifiedAt?: string;
  // Multi-Product Invoice Extension (AL HIJAZ GARMENT)
  items?: OrderItem[];
  shippingTrackingNumber?: string;
  customerAddress?: string;
  purchasedMaterialsSummary?: string;
  cuttingUsageSummary?: string;
  // Penjadwalan & Antrean Produksi (Scheduling & Dispatch Kanban)
  scheduleStartDate?: string;
  scheduleEndDate?: string;
  productionPriority?: 'NORMAL' | 'URGENT' | 'HIGH';
  isHold?: boolean;
  holdReason?: string;
  holdTimestamp?: string;
  executionOrder?: number;
  assignedWorkstation?: string;
  [key: string]: any;
}

/**
 * Helper: Ambil seluruh item produk dalam pesanan (Backward-Compatible)
 * Jika order memiliki array `items` (>0), gunakan items tersebut.
 * Jika pesanan lama (single-product), sintesiskan 1 OrderItem dari field level-atas order.
 */
export function getOrderItems(order: MockOrder): OrderItem[] {
  if (order.items && order.items.length > 0) {
    return order.items;
  }
  return [
    {
      id: `${order.id}-item-1`,
      productType: order.productType || 'Pakaian Custom',
      fabricType: order.fabricType || 'Bahan Standar',
      fabricColor: order.fabricColor || 'Warna Standar',
      sleeveType: order.sleeveType || 'SHORT',
      applicationType: order.applicationType || '',
      cuttingType: order.cuttingType,
      buttonType: order.buttonType,
      accessories: order.accessories,
      sizes: order.sizes && order.sizes.length > 0 ? order.sizes : [{ size: 'All Size', qty: order.totalQty || 1, surcharge: 0 }],
      totalQty: order.totalQty || 1,
      basePricePerPcs: order.basePricePerPcs || 0,
      moqSurchargePerPcs: order.moqSurchargePerPcs || 0,
      subtotal: order.totalPrice || 0,
      mockupUrl: order.mockupUrl,
    },
  ];
}


export const initialOrders: MockOrder[] = [];

export const initialInventory: any[] = [];


export const initialTransactions: any[] = [];

export const initialEmployees: any[] = [];

export const initialMarketing: any[] = [];

export const initialResellers: any[] = [];

