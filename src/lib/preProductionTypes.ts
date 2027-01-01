export type PreProdItemCategory =
  | 'BAHAN_BAKU'
  | 'AKSESORIS'
  | 'BORDIR_SABLON_WASHING'
  | 'KELENGKAPAN_LAIN';

export const PRE_PROD_CATEGORY_LABELS: Record<PreProdItemCategory, string> = {
  BAHAN_BAKU: 'Bahan Baku',
  AKSESORIS: 'Aksesoris',
  BORDIR_SABLON_WASHING: 'Bordir / Sablon / Washing',
  KELENGKAPAN_LAIN: 'Kelengkapan Lain',
};

export interface PreProductionCheckItem {
  id: string;
  category: PreProdItemCategory;
  itemName: string;
  provider: 'Buyer' | 'Garment';
  qtyNeeded: number;
  unit: string;
  qtyReady: number;
  isReady: boolean;
  linkedPrNumber?: string;
  buyerRequestedAt?: string;
  notes: string;
}

export interface PreProductionChecklistRecord {
  orderId: string;
  items: PreProductionCheckItem[];
  picName: string;
  notes: string;
  updatedAt: string;
}
