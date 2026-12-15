import { MockOrder } from './mockData';

export interface ProductHppConfig {
  id: string;
  productType: string;

  // 1. Direct Material (Bahan Baku Pokok & Penolong)
  fabricCostPerPcs: number;          // Estimasi biaya kain per pcs
  accessoriesCost: number;           // Kancing, label, resleting, benang, furing
  wasteRejectCost?: number;          // +/- Toleransi susut potong & reject kain (Rejeck)

  // 2. Variable Cost (Ongkos Produksi Langsung & Maklon)
  cuttingCostPerPcs: number;         // Ongkos potong per pcs
  sewingCostPerPcs: number;          // Ongkos jahit per pcs
  accessoriesLaborCost?: number;     // Upah pasang kancing / aksesoris / finishing awal
  embroideryCostPerPoint: number;    // Biaya bordir per titik
  screenPrintCostA4: number;         // Biaya sablon per ukuran A4
  sublimPrintCost?: number;          // Makloon print pres sublim / DTF
  qcFinishingCost: number;           // Steam uap, plastik polybag, hangtag, packing

  // 3. Fixed Cost & Overhead Workshop
  managementCostPerPcs?: number;      // Manajemen / Fix Cost kantor per pcs (default 4000)
  electricityCostPerPcs?: number;     // Listrik & utilitas workshop per pcs (default 1000)
  rentMaintenanceCostPerPcs?: number; // Sewa workshop / pemeliharaan mesin per pcs
  overheadMaklonCost: number;        // Cadangan operasional workshop / maklon lainnya

  // 4. Struktur Pembentukan Harga Jual Standar & Target Margin
  targetProfitPercent?: number;       // Target Profit % yang diinginkan (default 30%)
  includePpn?: boolean;               // Toggle PPN (default false)
  ppnPercent?: number;                // PPN % (default 11%)
  marketingCommissionPerPcs?: number; // Komisi sales per pcs (default 800)
  distributionCostPerPcs?: number;    // Biaya distribusi / ongkir / packing ekspedisi (default 500)
  bankInstallmentOrReservePerPcs?: number; // Cicilan bank / cadangan modal mesin (default 0)
  defaultBaseSellingPrice: number;    // Acuan harga jual dasar
}

export const DEFAULT_HPP_CONFIGS: ProductHppConfig[] = [
  {
    id: 'hpp-kaos',
    productType: 'Kaos Oblong',
    fabricCostPerPcs: 28000,
    accessoriesCost: 1500,
    wasteRejectCost: 1500,
    cuttingCostPerPcs: 2500,
    sewingCostPerPcs: 6500,
    accessoriesLaborCost: 500,
    embroideryCostPerPoint: 3000,
    screenPrintCostA4: 4500,
    sublimPrintCost: 0,
    qcFinishingCost: 2000,
    managementCostPerPcs: 4000,
    electricityCostPerPcs: 1000,
    rentMaintenanceCostPerPcs: 500,
    overheadMaklonCost: 2000,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 800,
    distributionCostPerPcs: 500,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 65000,
  },
  {
    id: 'hpp-kaos-oversize',
    productType: 'Kaos Oversize',
    fabricCostPerPcs: 34000,
    accessoriesCost: 1500,
    wasteRejectCost: 2000,
    cuttingCostPerPcs: 3000,
    sewingCostPerPcs: 7500,
    accessoriesLaborCost: 500,
    embroideryCostPerPoint: 3000,
    screenPrintCostA4: 4500,
    sublimPrintCost: 0,
    qcFinishingCost: 2000,
    managementCostPerPcs: 4000,
    electricityCostPerPcs: 1000,
    rentMaintenanceCostPerPcs: 500,
    overheadMaklonCost: 2500,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 1000,
    distributionCostPerPcs: 500,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 75000,
  },
  {
    id: 'hpp-pdh',
    productType: 'Kemeja PDH/PDL',
    fabricCostPerPcs: 35000,
    accessoriesCost: 5000, // kancing, lidah pundak, saku
    wasteRejectCost: 2000,
    cuttingCostPerPcs: 2000,
    sewingCostPerPcs: 10000,
    accessoriesLaborCost: 1000,
    embroideryCostPerPoint: 3500,
    screenPrintCostA4: 0,
    sublimPrintCost: 0,
    qcFinishingCost: 2500,
    managementCostPerPcs: 4000,
    electricityCostPerPcs: 1000,
    rentMaintenanceCostPerPcs: 1000,
    overheadMaklonCost: 3000,
    targetProfitPercent: 30,
    includePpn: true,
    ppnPercent: 11,
    marketingCommissionPerPcs: 800,
    distributionCostPerPcs: 500,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 100000,
  },
  {
    id: 'hpp-almamater',
    productType: 'Jas Almamater',
    fabricCostPerPcs: 55000,
    accessoriesCost: 8000, // furing, busa pundak, kancing lambang
    wasteRejectCost: 3000,
    cuttingCostPerPcs: 5000,
    sewingCostPerPcs: 25000,
    accessoriesLaborCost: 2000,
    embroideryCostPerPoint: 4000,
    screenPrintCostA4: 0,
    sublimPrintCost: 0,
    qcFinishingCost: 4000,
    managementCostPerPcs: 5000,
    electricityCostPerPcs: 1500,
    rentMaintenanceCostPerPcs: 1500,
    overheadMaklonCost: 4000,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 1500,
    distributionCostPerPcs: 1000,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 135000,
  },
  {
    id: 'hpp-jaket',
    productType: 'Jaket',
    fabricCostPerPcs: 60000,
    accessoriesCost: 10000, // resleting ykk, furing, rib
    wasteRejectCost: 3000,
    cuttingCostPerPcs: 5000,
    sewingCostPerPcs: 22000,
    accessoriesLaborCost: 2000,
    embroideryCostPerPoint: 4000,
    screenPrintCostA4: 4000,
    sublimPrintCost: 0,
    qcFinishingCost: 4000,
    managementCostPerPcs: 5000,
    electricityCostPerPcs: 1500,
    rentMaintenanceCostPerPcs: 1500,
    overheadMaklonCost: 4000,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 1500,
    distributionCostPerPcs: 1000,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 145000,
  },
  {
    id: 'hpp-hoodie',
    productType: 'Hoodie',
    fabricCostPerPcs: 52000,
    accessoriesCost: 4500, // tali kur, stopper, rib
    wasteRejectCost: 2500,
    cuttingCostPerPcs: 4500,
    sewingCostPerPcs: 16000,
    accessoriesLaborCost: 1500,
    embroideryCostPerPoint: 3500,
    screenPrintCostA4: 5500,
    sublimPrintCost: 0,
    qcFinishingCost: 3500,
    managementCostPerPcs: 4000,
    electricityCostPerPcs: 1000,
    rentMaintenanceCostPerPcs: 1000,
    overheadMaklonCost: 3500,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 1200,
    distributionCostPerPcs: 800,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 120000,
  },
  {
    id: 'hpp-jersey',
    productType: 'Jersey Atasan',
    fabricCostPerPcs: 28000,
    accessoriesCost: 1500,
    wasteRejectCost: 1500,
    cuttingCostPerPcs: 2500,
    sewingCostPerPcs: 8000,
    accessoriesLaborCost: 500,
    embroideryCostPerPoint: 0,
    screenPrintCostA4: 0,
    sublimPrintCost: 14000, // Makloon print pres sublim fullprint
    qcFinishingCost: 2000,
    managementCostPerPcs: 4000,
    electricityCostPerPcs: 1000,
    rentMaintenanceCostPerPcs: 500,
    overheadMaklonCost: 2500,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 1000,
    distributionCostPerPcs: 500,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 75000,
  },
  {
    id: 'hpp-rompi',
    productType: 'Rompi',
    fabricCostPerPcs: 38000,
    accessoriesCost: 4000,
    wasteRejectCost: 2000,
    cuttingCostPerPcs: 3500,
    sewingCostPerPcs: 14000,
    accessoriesLaborCost: 1500,
    embroideryCostPerPoint: 3500,
    screenPrintCostA4: 0,
    sublimPrintCost: 0,
    qcFinishingCost: 2500,
    managementCostPerPcs: 4000,
    electricityCostPerPcs: 1000,
    rentMaintenanceCostPerPcs: 1000,
    overheadMaklonCost: 3000,
    targetProfitPercent: 30,
    includePpn: false,
    ppnPercent: 11,
    marketingCommissionPerPcs: 1000,
    distributionCostPerPcs: 500,
    bankInstallmentOrReservePerPcs: 0,
    defaultBaseSellingPrice: 95000,
  },
];

export async function fetchHppConfigsFromServer(): Promise<ProductHppConfig[]> {
  try {
    const res = await fetch('/api/hpp');
    const data = await res.json();
    if (res.ok && data.success && Array.isArray(data.data) && data.data.length > 0) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('armey_hpp_master_configs', JSON.stringify(data.data));
      }
      return data.data;
    }
  } catch (err) {
    console.warn('[HPP] Gagal fetch dari server, fallback ke local storage:', err);
  }
  return getStoredHppConfigs();
}

export async function saveHppConfigsToServer(configs: ProductHppConfig[]): Promise<boolean> {
  try {
    const res = await fetch('/api/hpp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_all', configs }),
    });
    const data = await res.json();
    return res.ok && data.success;
  } catch (err) {
    console.error('[HPP] Gagal menyimpan ke server DB:', err);
    return false;
  }
}

export function getStoredHppConfigs(): ProductHppConfig[] {
  if (typeof window === 'undefined') return DEFAULT_HPP_CONFIGS;
  try {
    const raw = localStorage.getItem('armey_hpp_master_configs');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_HPP_CONFIGS;
}

export function saveStoredHppConfigs(configs: ProductHppConfig[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('armey_hpp_master_configs', JSON.stringify(configs));
    window.dispatchEvent(new Event('armey_hpp_updated'));
    // Sinkronisasi otomatis ke server database di latar belakang
    saveHppConfigsToServer(configs).catch((e) => console.warn('Background HPP server sync failed:', e));
  } catch (e) {
    console.error('Failed saving HPP configs:', e);
  }
}

/**
 * Menghitung Total HPP per pcs berdasarkan komponen spesifikasi standar konveksi
 */
export function calculateItemHpp(params: {
  fabricCost: number;
  accessoriesCost: number;
  wasteRejectCost?: number;

  cuttingCost: number;
  sewingCost: number;
  accessoriesLaborCost?: number;
  embroideryPoints: number;
  embroideryCostPerPoint: number;
  screenPrintA4Count: number;
  screenPrintCostPerA4: number;
  sublimPrintCost?: number;
  qcFinishingCost: number;

  managementCost?: number;
  electricityCost?: number;
  rentMaintenanceCost?: number;
  overheadMaklonCost: number;
}): number {
  const directMaterial = (params.fabricCost || 0) + (params.accessoriesCost || 0) + (params.wasteRejectCost || 0);
  const variableCost = 
    (params.cuttingCost || 0) + 
    (params.sewingCost || 0) + 
    (params.accessoriesLaborCost || 0) +
    ((params.embroideryPoints || 0) * (params.embroideryCostPerPoint || 0)) +
    ((params.screenPrintA4Count || 0) * (params.screenPrintCostPerA4 || 0)) +
    (params.sublimPrintCost || 0) +
    (params.qcFinishingCost || 0);
  const overheadFixed = 
    (params.managementCost || 0) + 
    (params.electricityCost || 0) + 
    (params.rentMaintenanceCost || 0) + 
    (params.overheadMaklonCost || 0);

  return directMaterial + variableCost + overheadFixed;
}

export interface KonveksiHppInputParams {
  // 1. Direct Material
  fabricCost: number;
  accessoriesCost: number;
  wasteRejectCost: number;

  // 2. Variable Cost
  cuttingCost: number;
  sewingCost: number;
  accessoriesLaborCost: number;
  embroideryPoints: number;
  embroideryCostPerPoint: number;
  screenPrintA4Count: number;
  screenPrintCostPerA4: number;
  sublimPrintCost: number;
  qcFinishingCost: number;

  // 3. Fixed Cost & Overhead
  managementCost: number;
  electricityCost: number;
  rentMaintenanceCost: number;
  overheadMaklonCost: number;

  // 4. Struktur Pembentukan Harga Jual
  targetProfitPercent: number;
  includePpn: boolean;
  ppnPercent: number;
  commissionPerPcs: number;
  distributionCost: number;
  bankInstallmentOrReserve: number;

  // Target Harga Jual Aktual & Kuantitas Pesanan
  actualSellingPrice?: number;
  orderQuantity?: number;
}

export interface KonveksiHppCalculationResult {
  // Subtotal Biaya
  subtotalDirectMaterial: number;
  subtotalVariableCost: number;
  subtotalFixedOverhead: number;
  totalHpp: number; // JUMLAH BIAYA POKOK PRODUKSI

  // Struktur Pembentukan Harga Jual (Cost-Plus)
  profitPercent: number;
  profitAmount: number;
  includePpn: boolean;
  ppnPercent: number;
  ppnAmount: number;
  commissionPerPcs: number;
  distributionCost: number;
  bankInstallmentOrReserve: number;

  // Rekomendasi Harga Jual Standar
  standardSellingPrice: number;        // Total = HPP + Profit + PPN + Komisi + Distribusi + Cicilan
  standardSellingPriceBeforePpn: number; // HPP + Profit + Komisi + Distribusi + Cicilan (Tanpa PPN)

  // Analisis Harga Jual Aktual Konsumen
  targetSellingPrice: number;
  orderQuantity: number;
  profitPerPcs: number;                // targetSellingPrice - totalHpp
  grossMarginPercent: number;          // ((targetSellingPrice - totalHpp) / targetSellingPrice) * 100
  netProfitPerPcs: number;             // targetSellingPrice - totalHpp - ppnAmount - commissionPerPcs - distributionCost - bankInstallmentOrReserve
  netMarginPercent: number;

  // Proyeksi Total Nilai SPK
  totalRevenue: number;
  totalHppOrder: number;
  totalGrossProfit: number;
  totalNetProfit: number;
  totalCommissionOrder: number;

  // SOP & Status
  isMarginHealthy: boolean;            // grossMarginPercent >= 20
  recommendedMinPriceSop: number;      // totalHpp / 0.8
}

export function calculateKonveksiFullHppAndPricing(
  params: KonveksiHppInputParams
): KonveksiHppCalculationResult {
  const directMaterial = Math.max(0, (params.fabricCost || 0) + (params.accessoriesCost || 0) + (params.wasteRejectCost || 0));
  
  const variableCost = Math.max(
    0,
    (params.cuttingCost || 0) +
    (params.sewingCost || 0) +
    (params.accessoriesLaborCost || 0) +
    ((params.embroideryPoints || 0) * (params.embroideryCostPerPoint || 0)) +
    ((params.screenPrintA4Count || 0) * (params.screenPrintCostPerA4 || 0)) +
    (params.sublimPrintCost || 0) +
    (params.qcFinishingCost || 0)
  );

  const fixedOverhead = Math.max(
    0,
    (params.managementCost || 0) +
    (params.electricityCost || 0) +
    (params.rentMaintenanceCost || 0) +
    (params.overheadMaklonCost || 0)
  );

  const totalHpp = directMaterial + variableCost + fixedOverhead;

  // Struktur Pembentukan Harga Jual (Cost-Plus)
  const profitPercent = Number(params.targetProfitPercent) || 0;
  const profitAmount = Math.round(totalHpp * (profitPercent / 100));

  const includePpn = Boolean(params.includePpn);
  const ppnPercent = includePpn ? (Number(params.ppnPercent) || 11) : 0;
  // Sesuai standar industri konveksi (gambar referensi user): PPN dihitung dari HPP (70.000 x 11% = 7.700)
  const ppnAmount = includePpn ? Math.round(totalHpp * (ppnPercent / 100)) : 0;

  const commissionPerPcs = Math.max(0, Number(params.commissionPerPcs) || 0);
  const distributionCost = Math.max(0, Number(params.distributionCost) || 0);
  const bankInstallmentOrReserve = Math.max(0, Number(params.bankInstallmentOrReserve) || 0);

  const standardSellingPriceBeforePpn = totalHpp + profitAmount + commissionPerPcs + distributionCost + bankInstallmentOrReserve;
  const standardSellingPrice = standardSellingPriceBeforePpn + ppnAmount;

  // Harga Jual Aktual Konsumen
  const targetSellingPrice = params.actualSellingPrice && params.actualSellingPrice > 0
    ? params.actualSellingPrice
    : standardSellingPrice;

  const qty = Math.max(1, Number(params.orderQuantity) || 1);

  const profitPerPcs = targetSellingPrice - totalHpp;
  const grossMarginPercent = targetSellingPrice > 0
    ? Math.round(((targetSellingPrice - totalHpp) / targetSellingPrice) * 1000) / 10
    : 0;

  const netProfitPerPcs = targetSellingPrice - totalHpp - ppnAmount - commissionPerPcs - distributionCost - bankInstallmentOrReserve;
  const netMarginPercent = targetSellingPrice > 0
    ? Math.round((netProfitPerPcs / targetSellingPrice) * 1000) / 10
    : 0;

  const totalRevenue = targetSellingPrice * qty;
  const totalHppOrder = totalHpp * qty;
  const totalGrossProfit = profitPerPcs * qty;
  const totalNetProfit = netProfitPerPcs * qty;
  const totalCommissionOrder = commissionPerPcs * qty;

  const isMarginHealthy = grossMarginPercent >= 20;
  const recommendedMinPriceSop = Math.ceil((totalHpp / 0.8) / 1000) * 1000;

  return {
    subtotalDirectMaterial: directMaterial,
    subtotalVariableCost: variableCost,
    subtotalFixedOverhead: fixedOverhead,
    totalHpp,

    profitPercent,
    profitAmount,
    includePpn,
    ppnPercent,
    ppnAmount,
    commissionPerPcs,
    distributionCost,
    bankInstallmentOrReserve,

    standardSellingPrice,
    standardSellingPriceBeforePpn,

    targetSellingPrice,
    orderQuantity: qty,
    profitPerPcs,
    grossMarginPercent,
    netProfitPerPcs,
    netMarginPercent,

    totalRevenue,
    totalHppOrder,
    totalGrossProfit,
    totalNetProfit,
    totalCommissionOrder,

    isMarginHealthy,
    recommendedMinPriceSop,
  };
}

/**
 * Menghitung margin keuntungan (%) dan persentase komisi marketing yang didapat
 * Aturan:
 * - Margin >= 30% -> Komisi 3% dari total pendapatan
 * Aturan Skema Komisi Sales AL HIJAZ (Resmi Terbaru):
 * - Margin > 55%  -> Komisi 5.0%
 * - Margin 45% - 55% (>= 45%) -> Komisi 4.0%
 * - Margin 20% - 44% (>= 20%) -> Komisi 3.0%
 * - Margin 11% - 19% (>= 11%) -> Komisi 2.0%
 * - Margin 1% - 10% (>= 1%)   -> Komisi 1.0%
 * - Margin < 1%   -> Komisi 0%
 */
export function calculateMarginAndCommission(sellingPrice: number, totalHpp: number) {
  if (sellingPrice <= 0) {
    return {
      marginPercent: 0,
      profitPerPcs: 0,
      commissionPercent: 0,
      isLowMargin: true,
      marginBadge: 'danger',
    };
  }

  const profitPerPcs = sellingPrice - totalHpp;
  const marginPercent = Math.round((profitPerPcs / sellingPrice) * 1000) / 10; // 1 desimal

  let commissionPercent = 0;
  if (marginPercent > 55) {
    commissionPercent = 5.0;
  } else if (marginPercent >= 45) {
    commissionPercent = 4.0;
  } else if (marginPercent >= 20) {
    commissionPercent = 3.0;
  } else if (marginPercent >= 11) {
    commissionPercent = 2.0;
  } else if (marginPercent >= 1) {
    commissionPercent = 1.0;
  } else {
    commissionPercent = 0;
  }

  const isLowMargin = marginPercent < 1;

  return {
    marginPercent,
    profitPerPcs,
    commissionPercent,
    isLowMargin,
    marginBadge: marginPercent > 55 ? 'gold' : marginPercent >= 45 ? 'emerald' : marginPercent >= 20 ? 'blue' : marginPercent >= 11 ? 'indigo' : marginPercent >= 1 ? 'amber' : 'danger',
  };
}

/**
 * Menghitung HPP Efektif dan Margin Laba Resmi per SPK
 * SINKRONISASI MUTLAK:
 * 1. Prioritas 1: Jika pesanan memiliki metadata kalkulasi resmi (o.grossMarginPct > 0 atau o.totalEstimatedHpp > 0)
 * 2. Prioritas 2: Jika ada biaya belanja riil di transaksi kas (realized >= 40% dari omzet atau pesanan selesai)
 * 3. Prioritas 3: Estimasi berdasarkan tipe produk & kuantitas pesanan (dengan skala diskon kuantitas grosir massal)
 * 4. Fallback Standar Industri Konveksi: Margin laba kotor 30% (HPP = 70% Omzet)
 */
export function resolveOrderHppAndMargin(
  order: MockOrder,
  transactions?: any[],
  configs?: ProductHppConfig[]
): {
  effectiveHpp: number;
  marginPercent: number;
  commissionPercent: number;
  commissionAmount: number;
} {
  const totalPrice = Number(order.totalPrice || (order as any).pricing?.totalPrice || 0);
  const qty = Math.max(1, Number(order.totalQty || (order as any).quantity || 1));

  if (totalPrice <= 0) {
    return { effectiveHpp: 0, marginPercent: 0, commissionPercent: 0, commissionAmount: 0 };
  }

  // 1. Cek realisasi kas riil jika ada pencatatan yang signifikan (>= 40% omzet atau order selesai)
  const linkedExpenses = (transactions || [])
    .filter((t: any) => t.type === 'EXPENSE' && (
      t.orderId === order.id || 
      (order.spkNumber && t.spkNumber && t.spkNumber.toLowerCase() === order.spkNumber.toLowerCase()) ||
      (order.spkNumber && t.description && t.description.toLowerCase().includes(order.spkNumber.toLowerCase()))
    ))
    .reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);

  if (linkedExpenses >= totalPrice * 0.4 || order.productionStatus === 'COMPLETED') {
    const profit = Math.max(0, totalPrice - linkedExpenses);
    const margin = Math.round((profit / totalPrice) * 1000) / 10;
    const { commissionPercent } = calculateMarginAndCommission(totalPrice, linkedExpenses);
    const commissionAmount = Math.round((totalPrice * commissionPercent) / 100);
    return { effectiveHpp: linkedExpenses, marginPercent: margin, commissionPercent, commissionAmount };
  }

  // 2. Cek metadata HPP & Margin yang sudah tersimpan di entitas pesanan (dari kalkulator / pricing engine)
  const oAny = order as any;
  if (typeof oAny.grossMarginPct === 'number' && oAny.grossMarginPct > 0) {
    const marginPercent = Math.round(oAny.grossMarginPct * 10) / 10;
    const totalEstHpp = oAny.totalEstimatedHpp && oAny.totalEstimatedHpp > 0 
      ? Number(oAny.totalEstimatedHpp) 
      : Math.round(totalPrice * (1 - marginPercent / 100));
    const { commissionPercent } = calculateMarginAndCommission(totalPrice, totalEstHpp);
    const commissionAmount = Math.round((totalPrice * commissionPercent) / 100);
    return { effectiveHpp: totalEstHpp, marginPercent, commissionPercent, commissionAmount };
  }

  if (typeof oAny.totalEstimatedHpp === 'number' && oAny.totalEstimatedHpp > 0 && oAny.totalEstimatedHpp < totalPrice) {
    const profit = totalPrice - oAny.totalEstimatedHpp;
    const marginPercent = Math.round((profit / totalPrice) * 1000) / 10;
    const { commissionPercent } = calculateMarginAndCommission(totalPrice, oAny.totalEstimatedHpp);
    const commissionAmount = Math.round((totalPrice * commissionPercent) / 100);
    return { effectiveHpp: oAny.totalEstimatedHpp, marginPercent, commissionPercent, commissionAmount };
  }

  // 3. Hitung estimasi HPP per pcs dari master config
  const currentConfigs = configs || getStoredHppConfigs();
  const prodTypeLower = (order.productType || '').toLowerCase();
  const fabricLower = (order.fabricType || '').toLowerCase();
  const notesLower = (order.notes || '').toLowerCase();

  const isCmt = Boolean(
    (order as any).isCmt || 
    fabricLower.includes('cmt') || 
    notesLower.includes('cmt') || 
    fabricLower.includes('bahan dari sana')
  );

  const isSouvenirOrNonApparel = 
    /lanyard|tali|id card|art paper|kartu|stiker|pin|mug|gantungan/i.test(prodTypeLower) ||
    /lanyard|art paper/i.test(fabricLower);

  let baseHppPerPcs: number;

  if (isCmt) {
    // Pesanan CMT: Bahan disediakan klien. Biaya HPP riil adalah potong, jahit, benang, finishing (~65% dari harga jasa CMT)
    baseHppPerPcs = Math.round((totalPrice / qty) * 0.65);
  } else if (isSouvenirOrNonApparel) {
    // Merchandise / Souvenir: Estimasi HPP standar 60% dari harga per pcs
    baseHppPerPcs = Math.round((totalPrice / qty) * 0.60);
  } else {
    baseHppPerPcs = getHppForProductType(order.productType, currentConfigs);
  }

  // Diskon skala kuantitas grosir (bulk volume discount)
  // Untuk order ratusan / ribuan pcs, biaya potong, jahit massal dan harga kain rol jauh lebih murah
  let volumeDiscountPct = 0;
  if (qty >= 1000) {
    volumeDiscountPct = 0.28; // Diskon 28% untuk tender ribuan pcs
  } else if (qty >= 250) {
    volumeDiscountPct = 0.20; // Diskon 20% untuk order > 250 pcs
  } else if (qty >= 100) {
    volumeDiscountPct = 0.12; // Diskon 12% untuk order > 100 pcs
  } else if (qty >= 50) {
    volumeDiscountPct = 0.06;
  }

  const bulkHppPerPcs = Math.round(baseHppPerPcs * (1 - volumeDiscountPct));
  let calculatedTotalHpp = bulkHppPerPcs * qty;

  // Fallback pengaman: Jika hasil HPP lebih besar atau sama dengan harga jual (margin < 20%)
  // padahal harga jual adalah harga wajar konveksi:
  // gunakan standar margin kotor konveksi resmi AL HIJAZ (30% margin laba kotor)
  const tentativeProfit = totalPrice - calculatedTotalHpp;
  const tentativeMargin = totalPrice > 0 ? (tentativeProfit / totalPrice) * 100 : 0;

  if (tentativeMargin < 20) {
    // Standar SOP AL HIJAZ GARMENT: Margin target minimal pesanan konveksi adalah 30%
    calculatedTotalHpp = Math.round(totalPrice * 0.70);
  }

  const finalProfit = Math.max(0, totalPrice - calculatedTotalHpp);
  const marginPercent = Math.round((finalProfit / totalPrice) * 1000) / 10;
  const { commissionPercent } = calculateMarginAndCommission(totalPrice, calculatedTotalHpp);
  const commissionAmount = Math.round((totalPrice * commissionPercent) / 100);

  return {
    effectiveHpp: calculatedTotalHpp,
    marginPercent,
    commissionPercent,
    commissionAmount,
  };
}

export interface MarketingCommissionReport {
  orderId: string;
  spkNumber: string;
  customerName: string;
  productType: string;
  totalQty: number;
  totalRevenue: number;
  estimatedHppTotal: number;
  profitTotal: number;
  marginPercent: number;
  commissionPercent: number;
  commissionAmount: number;
  orderDate: string;
  salesPerson: string;
  isPaid?: boolean;
  paymentStatus?: string;
  remainingAmount?: number;
}

/**
 * Menghitung rekapitulasi komisi seluruh marketing dari daftar pesanan
 */
export function getMarketingCommissions(
  orders: MockOrder[],
  filterPeriod: 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM' = 'THIS_MONTH',
  customStartDate?: string,
  customEndDate?: string,
  targetSalesPerson?: string
): {
  reports: MarketingCommissionReport[];
  totalCommission: number;
  totalRevenue: number;
  totalOrders: number;
  averageMargin: number;
} {
  const configs = getStoredHppConfigs();
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

  const reports: MarketingCommissionReport[] = [];

  orders.forEach((o) => {
    if (!o.totalPrice || o.totalPrice <= 0) return;
    const orderDateStr = (o.orderDate ? String(o.orderDate) : todayStr).split('T')[0];

    // Filter tanggal
    if (filterPeriod === 'TODAY' && orderDateStr !== todayStr) return;
    if (filterPeriod === 'THIS_MONTH' && (orderDateStr < thisMonthStart || orderDateStr > thisMonthEnd)) return;
    if (filterPeriod === 'LAST_MONTH' && (orderDateStr < lastMonthStart || orderDateStr > lastMonthEnd)) return;
    if (filterPeriod === 'CUSTOM') {
      if (customStartDate && orderDateStr < customStartDate) return;
      if (customEndDate && orderDateStr > customEndDate) return;
    }

    // Filter sales person jika dispesifikasikan
    const sales = o.salesPerson || o.createdBy || 'Tim Marketing';
    if (targetSalesPerson && targetSalesPerson !== 'ALL' && !sales.toLowerCase().includes(targetSalesPerson.toLowerCase())) {
      return;
    }

    // Hitung perkiraan HPP & Margin secara tersinkronisasi
    const { effectiveHpp, marginPercent, commissionPercent, commissionAmount } = resolveOrderHppAndMargin(o, undefined, configs);

    const totalQty = o.totalQty || 1;
    const totalRevenue = o.totalPrice || 0;
    const profitTotal = Math.max(0, totalRevenue - effectiveHpp);

    reports.push({
      orderId: o.id,
      spkNumber: o.spkNumber || o.id,
      customerName: o.customerName || 'Konsumen',
      productType: o.productType || 'Pakaian Custom',
      totalQty,
      totalRevenue,
      estimatedHppTotal: effectiveHpp,
      profitTotal,
      marginPercent,
      commissionPercent,
      commissionAmount,
      orderDate: orderDateStr,
      salesPerson: sales,
    });
  });

  const totalCommission = reports.reduce((acc, r) => acc + r.commissionAmount, 0);
  const totalRevenue = reports.reduce((acc, r) => acc + r.totalRevenue, 0);
  const averageMargin = reports.length > 0 ? Math.round((reports.reduce((acc, r) => acc + r.marginPercent, 0) / reports.length) * 10) / 10 : 0;

  return {
    reports,
    totalCommission,
    totalRevenue,
    totalOrders: reports.length,
    averageMargin,
  };
}

/**
 * Mengambil acuan HPP per pcs untuk jenis produk tertentu
 */
export function getHppForProductType(productType: string, configs?: ProductHppConfig[]): number {
  const currentConfigs = configs || getStoredHppConfigs();
  const norm = (productType || '').toLowerCase();
  const matched = currentConfigs.find((c) => norm.includes(c.productType.toLowerCase()) || c.productType.toLowerCase().includes(norm)) || currentConfigs[0];
  if (!matched) return 45000;
  return calculateItemHpp({
    fabricCost: matched.fabricCostPerPcs,
    accessoriesCost: matched.accessoriesCost,
    wasteRejectCost: matched.wasteRejectCost || 0,
    cuttingCost: matched.cuttingCostPerPcs,
    sewingCost: matched.sewingCostPerPcs,
    accessoriesLaborCost: matched.accessoriesLaborCost || 0,
    embroideryPoints: 1,
    embroideryCostPerPoint: matched.embroideryCostPerPoint,
    screenPrintA4Count: 1,
    screenPrintCostPerA4: matched.screenPrintCostA4,
    sublimPrintCost: matched.sublimPrintCost || 0,
    qcFinishingCost: matched.qcFinishingCost,
    managementCost: matched.managementCostPerPcs || 0,
    electricityCost: matched.electricityCostPerPcs || 0,
    rentMaintenanceCost: matched.rentMaintenanceCostPerPcs || 0,
    overheadMaklonCost: matched.overheadMaklonCost,
  });
}

/**
 * Normalisasi dan kecocokan nama sales person dengan karyawan
 */
export function isSalesPersonMatch(salesRaw?: string, empRaw?: string): boolean {
  if (!salesRaw || !empRaw) return false;
  const cleanStr = (str: string) => 
    str.toLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(/[.,]/g, ' ')
      .replace(/\b(s\.sos|s\.i\.kom|se|s\.e|s\.kom|marketing|digital|sales)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const s = cleanStr(salesRaw);
  const e = cleanStr(empRaw);
  if (!s || !e) return false;
  if (s === e || s.includes(e) || e.includes(s)) return true;

  const sTokens = s.split(' ').filter((w) => w.length >= 3);
  const eTokens = e.split(' ').filter((w) => w.length >= 3);
  return sTokens.some((tok) => eTokens.includes(tok));
}

/**
 * Menghitung akumulasi komisi pesanan untuk seorang karyawan tertentu (Marketing / Sales)
 * Otomatis memperhitungkan realisasi biaya belanja nota riil jika ada
 */
export function calculateEmployeeCommissionForOrders(
  employeeName: string,
  orders: MockOrder[],
  transactions: any[] = [],
  period: 'THIS_MONTH' | 'ALL' = 'THIS_MONTH',
  targetMonth?: string
): {
  totalCommission: number;
  paidCommission: number;
  pendingCommission: number;
  allCommission: number;
  orderCount: number;
  paidCount: number;
  pendingCount: number;
  details: MarketingCommissionReport[];
  paidDetails: MarketingCommissionReport[];
  pendingDetails: MarketingCommissionReport[];
} {
  const configs = getStoredHppConfigs();
  const now = new Date();
  const thisMonthPrefix = now.toISOString().slice(0, 7);
  const effectiveMonthPrefix = targetMonth || thisMonthPrefix;

  const details: MarketingCommissionReport[] = [];
  const paidDetails: MarketingCommissionReport[] = [];
  const pendingDetails: MarketingCommissionReport[] = [];

  (orders || []).forEach((o) => {
    if (!o.totalPrice || o.totalPrice <= 0) return;

    // Filter kecocokan karyawan sales / marketing
    const sales = o.salesPerson || o.createdBy || '';
    if (!isSalesPersonMatch(sales, employeeName)) return;

    // SPK valid: DP telah dibayar atau pesanan telah berjalan di lini produksi
    const isValidSpk = o.totalPrice > 0 && (
      o.paymentStatus === 'DP_PAID' || 
      o.paymentStatus === 'PAID' || 
      (o.paymentStatus as any) === 'PAID_FULL' ||
      o.productionStatus !== 'WAITING_DP'
    );
    if (!isValidSpk) return;

    // Filter tanggal periode penggajian berjalan
    const orderDateStr = (o.orderDate ? String(o.orderDate) : (o.deadline || now.toISOString().split('T')[0])).split('T')[0];
    const orderMonthPrefix = orderDateStr.slice(0, 7);

    if (targetMonth) {
      if (orderMonthPrefix !== effectiveMonthPrefix) {
        return;
      }
    } else if (period === 'THIS_MONTH') {
      const isThisMonth = orderMonthPrefix === thisMonthPrefix;
      const isCompleted = o.productionStatus === 'COMPLETED';
      // Jika order ada tanggal spesifik dan bukan bulan ini serta belum selesai, lewati
      if (!isThisMonth && !isCompleted && o.orderDate && o.orderDate.slice(0, 7) !== thisMonthPrefix) {
        return;
      }
    }

    // Hitung perkiraan HPP & Margin secara tersinkronisasi
    const { effectiveHpp, marginPercent, commissionPercent, commissionAmount } = resolveOrderHppAndMargin(o, transactions, configs);

    // Kriteria Ketat Pencairan Komisi:
    // HANYA dicairkan jika pesanan sudah LUNAS 100% (paymentStatus PAID/PAID_FULL atau sisa tagihan 0 atau status selesai)
    const isPaid = Boolean(
      o.paymentStatus === 'PAID' || 
      (o.paymentStatus as any) === 'PAID_FULL' || 
      (o.remainingAmount !== undefined && o.remainingAmount <= 0) ||
      o.productionStatus === 'COMPLETED'
    );

    const reportItem: MarketingCommissionReport = {
      orderId: o.id,
      spkNumber: o.spkNumber || o.id,
      customerName: o.customerName || 'Konsumen',
      productType: o.productType || 'Pakaian Custom',
      totalQty: o.totalQty || 1,
      totalRevenue: o.totalPrice,
      estimatedHppTotal: effectiveHpp,
      profitTotal: Math.max(0, o.totalPrice - effectiveHpp),
      marginPercent,
      commissionPercent,
      commissionAmount,
      orderDate: orderDateStr,
      salesPerson: o.salesPerson || o.createdBy || employeeName,
      isPaid,
      paymentStatus: o.paymentStatus || 'UNPAID',
      remainingAmount: o.remainingAmount || 0,
    };

    details.push(reportItem);

    if (isPaid) {
      paidDetails.push(reportItem);
    } else {
      pendingDetails.push(reportItem);
    }
  });

  const paidCommission = paidDetails.reduce((sum, d) => sum + d.commissionAmount, 0);
  const pendingCommission = pendingDetails.reduce((sum, d) => sum + d.commissionAmount, 0);
  const allCommission = paidCommission + pendingCommission;

  // Nilai totalCommission yang diekspos secara default adalah paidCommission (Hanya SPK Lunas!)
  // Ini otomatis melindungi payroll & cash flow kas perusahaan dari piutang macet
  const totalCommission = paidCommission;

  return {
    totalCommission,
    paidCommission,
    pendingCommission,
    allCommission,
    orderCount: details.length,
    paidCount: paidDetails.length,
    pendingCount: pendingDetails.length,
    details,
    paidDetails,
    pendingDetails,
  };
}
