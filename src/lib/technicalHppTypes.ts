import { GarmentSopOrder } from './garmentSopTypes';

export type HppCostCategory =
  | 'BAHAN_BAKU'
  | 'AKSESORIS'
  | 'JASA_CMT'
  | 'FINISHING_PACKING'
  | 'OVERHEAD_LAIN';

export const HPP_CATEGORY_LABELS: Record<HppCostCategory, string> = {
  BAHAN_BAKU: '1. Bahan Baku / Kain',
  AKSESORIS: '2. Aksesoris & Trimmings',
  JASA_CMT: '3. Jasa Cutting & Sewing',
  FINISHING_PACKING: '4. Finishing, Steam & Packing',
  OVERHEAD_LAIN: '5. Overhead & Operasional',
};

export interface HppLineItem {
  id: string;
  category: HppCostCategory;
  itemName: string;
  consumptionPerPcs: number;
  unit: string;
  unitPrice: number;
  wastePercent: number;
  notes: string;
}

export interface TechnicalHppSheetRecord {
  id: string;
  orderId: string;
  sheetCode: string;
  articleName: string;
  buyerName: string;
  estQty: number;
  targetMarginPercent: number;
  status: 'DRAFT_PENAWARAN' | 'FINAL_COSTING';
  items: HppLineItem[];
  notes: string;
  updatedAt: string;
}

export function computeHppRowPerPcs(item: HppLineItem): number {
  const qty = Number(item.consumptionPerPcs) || 0;
  const price = Number(item.unitPrice) || 0;
  const waste = Number(item.wastePercent) || 0;
  return Math.round(qty * (1 + waste / 100) * price);
}

export function createInitialTechnicalHppSheet(order: GarmentSopOrder): TechnicalHppSheetRecord {
  const isCmt = order.businessModel === 'CMT';
  return {
    id: `hpp-${order.id}-${Date.now()}`,
    orderId: order.id,
    sheetCode: `HPP-${order.code}`,
    articleName: order.productName,
    buyerName: order.buyerName,
    estQty: order.estimatedQty || 500,
    targetMarginPercent: 25,
    status: 'DRAFT_PENAWARAN',
    notes: 'Perhitungan HPP penawaran awal (sebelum harga fix).',
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'hi-1',
        category: 'BAHAN_BAKU',
        itemName: isCmt ? 'Kain Utama (Dihandle Buyer)' : 'Kain Utama (Twill / Katun)',
        consumptionPerPcs: isCmt ? 0 : 1.75,
        unit: 'Yard',
        unitPrice: isCmt ? 0 : 28000,
        wastePercent: isCmt ? 0 : 3,
        notes: isCmt ? 'CMT: Bahan dari Buyer' : 'Lebar 150cm',
      },
      {
        id: 'hi-2',
        category: 'AKSESORIS',
        itemName: 'Benang Jahit & Obras (Alokasi / Pcs)',
        consumptionPerPcs: 1,
        unit: 'Set',
        unitPrice: 1200,
        wastePercent: 5,
        notes: 'Matching warna kain',
      },
      {
        id: 'hi-3',
        category: 'AKSESORIS',
        itemName: 'Label, Hangtag & Plastik OPP',
        consumptionPerPcs: 1,
        unit: 'Set',
        unitPrice: 950,
        wastePercent: 2,
        notes: '',
      },
      {
        id: 'hi-4',
        category: 'JASA_CMT',
        itemName: 'Jasa Cutting + Gelar + Numbering',
        consumptionPerPcs: 1,
        unit: 'Pcs',
        unitPrice: 2000,
        wastePercent: 0,
        notes: '',
      },
      {
        id: 'hi-5',
        category: 'JASA_CMT',
        itemName: 'Jasa Sewing / Jahit Line',
        consumptionPerPcs: 1,
        unit: 'Pcs',
        unitPrice: 8500,
        wastePercent: 0,
        notes: 'Estimasi line balancing',
      },
      {
        id: 'hi-6',
        category: 'FINISHING_PACKING',
        itemName: 'Buang Benang, Steam & Packing Karung',
        consumptionPerPcs: 1,
        unit: 'Pcs',
        unitPrice: 1800,
        wastePercent: 0,
        notes: '',
      },
      {
        id: 'hi-7',
        category: 'OVERHEAD_LAIN',
        itemName: 'Listrik, Maintenance Mesin & QC',
        consumptionPerPcs: 1,
        unit: 'Pcs',
        unitPrice: 1200,
        wastePercent: 0,
        notes: '',
      },
    ],
  };
}
