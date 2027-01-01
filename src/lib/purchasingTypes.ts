export type PurchaseRequestStatus = 'OPEN' | 'QUOTED' | 'PO_CREATED' | 'CLOSED';

export interface PurchaseRequestItem {
  id: string;
  prNumber: string;
  requestDate: string;
  neededDate: string;
  poRefCode: string;
  materialName: string;
  category: 'Kain Utama' | 'Furing / Kombinasi' | 'Aksesoris' | 'Packing' | 'Lainnya';
  qtyRequested: number;
  unit: string;
  estimatedUnitPrice: number;
  requestedBy: string;
  status: PurchaseRequestStatus;
  notes: string;
  updatedAt: string;
}

export interface SupplierQuotationItem {
  id: string;
  prId: string;
  prNumber: string;
  materialName: string;
  supplierId: string;
  supplierName: string;
  quotedPrice: number;
  unit: string;
  leadTimeDays: number;
  minOrderQty: number;
  paymentTerms: string;
  quotationDate: string;
  notes: string;
  isSelected: boolean;
}

export type SupplierPoApprovalStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
export type MaterialDeliveryStatus = 'WAITING_APPROVAL' | 'ORDERED' | 'IN_TRANSIT' | 'PARTIAL_RECEIVED' | 'RECEIVED_FULL';
export type MaterialQcStatus = 'PENDING' | 'PASS' | 'CONDITIONAL' | 'REJECT';

export interface SupplierPurchaseOrderItem {
  id: string;
  poNumber: string;
  poDate: string;
  prId: string;
  prNumber: string;
  poRefCode: string;
  supplierId: string;
  supplierName: string;
  materialName: string;
  qtyOrdered: number;
  unit: string;
  unitPrice: number;
  totalAmount: number;
  expectedDeliveryDate: string;
  approvalStatus: SupplierPoApprovalStatus;
  approvedBy: string;
  approvedAt: string;
  deliveryStatus: MaterialDeliveryStatus;
  receivedQty: number;
  actualArrivalDate: string;
  supplierDeliveryNoteNo: string;
  qcStatus: MaterialQcStatus;
  notes: string;
  updatedAt: string;
}
