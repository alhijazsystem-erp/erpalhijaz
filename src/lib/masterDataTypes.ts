/**
 * Master Data Architecture & Schema Types
 * AL HIJAZ GARMENT ERP - Single Source of Truth
 * 5 Menu Utama Terpusat Khusus Konveksi & Atelier (with BOM & RBAC Owner Only)
 */

export type BusinessCategory = 'KONVEKSI' | 'PERCETAKAN' | 'SUBLIME';

export interface ProductCategory {
  id: string;
  code: BusinessCategory;
  name: string;
  description: string;
  iconName: string;
  isActive: boolean;
  orderIndex: number;
}

// -------------------------------------------------------------
// 1. MENU 1: MASTER PRODUK / KATALOG MODEL (with BOM & SIZE CHART)
// -------------------------------------------------------------

export interface ProductBomItem {
  id: string;
  componentType: 'FABRIC' | 'ACCESSORY' | 'SERVICE' | 'LABOR';
  componentId?: string;
  componentName: string;
  quantityPerPcs: number; // e.g. 1.5 meter kain, 8 pcs kancing, 0.2 m kain keras
  unit: string; // meter, yard, kg, pcs, gross, lusin, roll
  unitCost: number; // Harga satuan bahan / tarif borongan
  subtotalPerPcs: number; // quantityPerPcs * unitCost
  notes?: string;
}

export interface SizeChartItem {
  size: string; // S, M, L, XL, XXL, 3XL, 4XL, 5XL, 6XL, 7XL, Custom
  chestWidthCm: number; // Lebar Dada (cm)
  bodyLengthCm: number; // Panjang Badan (cm)
  sleeveShortCm?: number; // Panjang Lengan Pendek (cm)
  sleeveLongCm?: number; // Panjang Lengan Panjang (cm)
  shoulderWidthCm?: number; // Lebar Bahu (cm)
  notes?: string;
}

export interface MasterProduct {
  id: string;
  categoryId: BusinessCategory;
  sku: string; // e.g. KMS-01, KAS-02, JKT-01
  code?: string; // alias sku
  name: string;
  description?: string;
  unit: string; // pcs, lembar, meter, rim
  minOrderQty: number;
  baseCost: number; // Dasar Estimasi HPP Total
  baseSellingPrice: number; // Rekomendasi Harga Jual Dasar
  defaultProfitMarginPct: number;
  isActive: boolean;

  // Bill of Materials (BOM) & Size Chart Standar
  bom: ProductBomItem[];
  sizeChart: SizeChartItem[];

  // Opsi Spesifikasi Tambahan
  imageUrl?: string;
  supportedFabricsOrMedia?: string[];
  supportedDecorations?: string[];
  supportedCuttings?: string[];

  updatedAt: string;
  createdAt: string;
}

// -------------------------------------------------------------
// 2. MENU 2: MASTER BAHAN BAKU, AKSESORIS & SUPPLIER
// -------------------------------------------------------------

export interface MasterSupplier {
  id: string;
  code: string; // e.g. SUP-01
  name: string;
  picName: string;
  picWhatsapp: string;
  address: string;
  paymentTerms: 'CASH' | 'TEMPO_14_HARI' | 'TEMPO_30_HARI' | 'DP_50_PELUNASAN';
  notes?: string;
  isActive: boolean;
  updatedAt: string;
}

export interface MasterMaterial {
  id: string;
  code: string; // e.g. KAN-DRL-01, ACC-KNC-01
  name: string;
  materialType: 'FABRIC' | 'ACCESSORY';
  categoryId?: BusinessCategory;
  colorVariant?: string; // e.g. "Navy", "Hitam", "Maroon", "Putih"
  rollCode?: string; // e.g. "ROLL-UN-24"
  unit: 'yard' | 'meter' | 'kg' | 'gross' | 'lusin' | 'roll' | 'pcs' | 'pasang';
  purchasePricePerUnit: number;
  supplierId?: string;
  supplierName?: string;
  conversionRatioToPcs?: number; // Konsumsi bahan standar per pcs pakaian
  notes?: string;
  isActive: boolean;
  updatedAt: string;
}

// Backward compatibility alias
export type MasterRawMaterial = MasterMaterial;
export type MasterAccessoryCost = MasterMaterial;

// -------------------------------------------------------------
// 3. MENU 3: MASTER JASA & OPERASIONAL TAMBAHAN (SABLON, BORDIR, FINISHING)
// -------------------------------------------------------------

export interface MasterServiceRate {
  id: string;
  category: 'SABLON' | 'BORDIR' | 'FINISHING_MAKLON' | 'LAINNYA';
  code: string; // e.g. SBL-DTF-01, BRD-STITCH-01
  name: string;
  billingBasis: 'PER_METER' | 'PER_TITIK' | 'PER_WARNA' | 'PER_STITCH_COUNT' | 'PER_PCS';
  ratePerUnit: number; // e.g. Rp 35.000 / meter, Rp 3.500 / titik
  description?: string;
  isActive: boolean;
  updatedAt: string;
}

// Backward compatibility alias
export interface MasterCuttingCost {
  id: string;
  productType: string;
  patternComplexity: 'SIMPLE' | 'STANDARD' | 'COMPLEX';
  costPerPcs: number;
  isActive: boolean;
  updatedAt: string;
}

export interface MasterSewingCost {
  id: string;
  productType: string;
  type: 'INTERNAL' | 'MAKLON';
  costPerPcs: number;
  leadTimeDays?: number;
  notes?: string;
  isActive: boolean;
  updatedAt: string;
}

export interface MasterDecorationCost {
  id: string;
  technique: string;
  label: string;
  unit: string;
  costPerUnit: number;
  description?: string;
  isActive: boolean;
  updatedAt: string;
}

export interface MasterFinishingCost {
  id: string;
  serviceName: string;
  costPerPcs: number;
  includedItems?: string[];
  isActive: boolean;
  updatedAt: string;
}

// -------------------------------------------------------------
// 4. MENU 4: MASTER PELANGGAN (CUSTOMER CRM)
// -------------------------------------------------------------

export interface MasterCustomer {
  id: string;
  code: string; // e.g. CUST-001
  fullName: string;
  customerType: 'BRAND_OWNER' | 'INSTANSI' | 'KOMUNITAS' | 'PERORANGAN' | 'RESELLER';
  organization?: string;
  whatsapp: string;
  email?: string;
  shippingAddress: string;
  expeditionPreference?: string; // e.g. J&T Cargo, Dakota, Indah Cargo
  totalOrdersCount: number;
  outstandingReceivable: number; // Total piutang berjalan (Rp)
  notes?: string;
  isActive: boolean;
  updatedAt: string;
}

// -------------------------------------------------------------
// 5. MENU 5: MASTER SDM & TARIF UPAH BORONGAN (LABOR COSTING)
// -------------------------------------------------------------

export interface MasterEmployeeLabor {
  id: string;
  employeeCode: string; // e.g. EMP-PROD-01
  fullName: string;
  division: 'PRODUKSI' | 'CUTTING' | 'SABLON' | 'BORDIR' | 'JAHIT' | 'QC_FINISHING' | 'PACKING';
  wageType: 'BORONGAN' | 'BULANAN';
  monthlyBaseSalary?: number;
  phone?: string;
  isActive: boolean;
  updatedAt: string;
}

export interface MasterLaborRate {
  id: string;
  processType: 'CUTTING' | 'SEWING' | 'BUTTONING' | 'FINISHING_QC' | 'OBRAS' | 'STEAM_PACKING';
  productType: string; // Kaos, Kemeja PDH, Jaket, Rompi
  complexityLevel: 'SIMPLE' | 'STANDARD' | 'COMPLEX';
  ratePerPcs: number; // e.g. Jahit Kemeja Rp 12.000, Potong Kemeja Rp 1.500
  notes?: string;
  isActive: boolean;
  updatedAt: string;
}

// -------------------------------------------------------------
// CONTAINER STATE MASTER DATA TERPUSAT (5-CORE MODULES)
// -------------------------------------------------------------

export interface MasterDataArchitectureState {
  categories: ProductCategory[];
  
  // 1. Master Produk & BOM (Size Chart)
  products: MasterProduct[];
  
  // 2. Master Bahan, Aksesoris & Supplier
  materials: MasterMaterial[];
  suppliers: MasterSupplier[];
  
  // 3. Master Jasa & Operasional (Sablon, Bordir, Maklon)
  serviceRates: MasterServiceRate[];
  
  // 4. Master Pelanggan CRM
  customers: MasterCustomer[];
  
  // 5. Master SDM & Tarif Upah Borongan
  laborEmployees: MasterEmployeeLabor[];
  laborRates: MasterLaborRate[];

  // Backward Compatibility Fields
  rawMaterials?: MasterMaterial[];
  cuttings?: MasterCuttingCost[];
  sewings?: MasterSewingCost[];
  decorations?: MasterDecorationCost[];
  finishings?: MasterFinishingCost[];
  accessories?: MasterMaterial[];

  lastUpdated: string;
  version: number;
}
