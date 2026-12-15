import { 
  BusinessCategory, 
  MasterProduct, 
  MasterMaterial,
  MasterServiceRate,
  MasterLaborRate,
  MasterDataArchitectureState
} from './masterDataTypes';
import { getStoredMasterData } from './masterDataService';

export interface HppCalculationParams {
  category: BusinessCategory;
  productName: string;
  productSku?: string;
  qty: number;
  
  // Spesifikasi Detail Bahan
  fabricOrMediaName?: string;
  customFabricPrice?: number;
  
  // Pilihan Proses Borongan & Jahit (Internal vs Maklon Luar)
  cuttingType?: string;
  sewingType?: 'INTERNAL' | 'MAKLON';
  customMaklonSewingCost?: number; // Override tarif maklon jahit jika mitra punya tarif khusus
  
  // Tambahan Dekorasi (Sablon / Bordir)
  decorations?: {
    technique: string; // e.g. 'SABLON_DTF', 'BORDIR_TITIK', 'BORDIR_PUNGGUNG'
    pointsOrMeterCount: number;
  }[];
  
  // Fitur Tambahan & Variasi Pola
  isLongSleeve?: boolean;
  hasLining?: boolean;
  hasReflector?: boolean;
  hasTwoColors?: boolean;
  jumboPcsCount?: number;
  
  // Aksesoris Tambahan
  accessoriesList?: string[];
  
  // Percetakan spesifik
  printSquareMeters?: number;
  printRimsCount?: number;
  
  // Overrides opsional
  customOverheadPerPcs?: number;
}

export interface HppBreakdownResult {
  rawMaterialCost: number;       // Biaya bahan baku kain/kertas/media per unit (BOM Bahan)
  accessoryCost: number;         // Aksesoris & penolong per unit (BOM Aksesoris)
  cuttingCost: number;           // Biaya cutting per unit (Ongkos Potong)
  sewingCost: number;            // Biaya jahit per unit (Ongkos Jahit Internal / Maklon)
  decorationCost: number;        // Total sablon/bordir/print press per unit (Dekorasi)
  finishingQcCost: number;       // Finishing, steam uap, packing per unit
  overheadCost: number;          // Overhead operasional workshop per unit
  
  estimatedHppPerUnit: number;   // Total HPP per unit (Pcs/Meter/Rim)
  totalEstimatedHpp: number;     // HPP Total Pesanan = estimatedHppPerUnit * qty
  
  recommendedBasePricePerUnit: number; // Rekomendasi harga jual dasar
  totalSellingPrice: number;     // Total Penjualan
  estimatedGrossProfit: number;  // Keuntungan Kotor = Total Penjualan - Total HPP
  grossMarginPct: number;        // Persentase Margin Kotor (%)
  
  // Flag sumber kalkulasi & mode jahit
  isCalculatedFromBom: boolean;
  sewingModeUsed: 'INTERNAL' | 'MAKLON';
  consumptionMetersOrKg: number;
  bomComponentsSummary?: {
    fabricItems: number;
    accessoryItems: number;
    laborItems: number;
    serviceItems: number;
  };
}

/**
 * Mesin Kalkulasi Otomatis HPP Berbasis BOM Konveksi & Atelier
 * Formula Resmi AL HIJAZ GARMENT:
 * HPP per Pcs = (Konsumsi Kain x Harga Kain) + Aksesoris + Upah Potong + Upah Jahit (Internal / Maklon) + Dekorasi + Finishing/QC + Overhead
 */
export function calculateDynamicOrderHpp(
  params: HppCalculationParams,
  masterDataState?: MasterDataArchitectureState
): HppBreakdownResult {
  const master = masterDataState || getStoredMasterData();
  const qty = Math.max(1, params.qty || 1);
  const pName = (params.productName || '').toLowerCase();
  const isMaklon = params.sewingType === 'MAKLON';

  // 1. Cari data produk master (berdasarkan SKU atau nama produk)
  const matchedProduct = master.products.find((p) => {
    if (params.productSku && p.sku?.toLowerCase() === params.productSku.toLowerCase()) return true;
    return p.name.toLowerCase() === params.productName.toLowerCase();
  });

  let rawMaterialCost = 0;
  let accessoryCost = 0;
  let cuttingCost = 0;
  let sewingCost = 0;
  let decorationCost = 0;
  let finishingQcCost = 0;
  let isCalculatedFromBom = false;
  let consumptionMetersOrKg = 1.35;

  // 2. TENTUKAN KONSUMSI KAIN STANDAR BERDASARKAN POLA (YIELD RATIO)
  let fabricConsumption = 1.35; // Default meter kain
  let isKgUnit = false;

  if (pName.includes('kaos') || pName.includes('t-shirt')) {
    fabricConsumption = 0.33; // 1 kg = 3 pcs kaos combed 24s
    isKgUnit = true;
  } else if (pName.includes('polo')) {
    fabricConsumption = 0.38; // 1 kg = 2.6 pcs polo lacoste
    isKgUnit = true;
  } else if (pName.includes('jaket') || pName.includes('hoodie') || pName.includes('varsity')) {
    fabricConsumption = 0.58; // 1 kg = 1.7 pcs hoodie fleece
    isKgUnit = true;
  } else if (pName.includes('kemeja') || pName.includes('pdh') || pName.includes('pdl') || pName.includes('korsa')) {
    fabricConsumption = params.isLongSleeve ? 1.60 : 1.35; // Meter
    isKgUnit = false;
  } else if (pName.includes('almamater') || pName.includes('blazer') || pName.includes('jas')) {
    fabricConsumption = 1.70; // Meter High Twist
    isKgUnit = false;
  } else if (pName.includes('rompi') || pName.includes('vest')) {
    fabricConsumption = 1.25; // Meter Drill/Ripstop
    isKgUnit = false;
  } else if (pName.includes('olahraga') || pName.includes('training')) {
    fabricConsumption = 2.35; // 1.1m baju + 1.25m celana
    isKgUnit = false;
  } else if (pName.includes('jersey')) {
    fabricConsumption = 1.20; // Meter Dryfit
    isKgUnit = false;
  }

  consumptionMetersOrKg = fabricConsumption;

  // 3. JIKA PRODUK MEMILIKI BILL OF MATERIALS (BOM) AKTIF DARI MASTER
  if (matchedProduct && matchedProduct.bom && matchedProduct.bom.length > 0) {
    isCalculatedFromBom = true;

    matchedProduct.bom.forEach((bomItem) => {
      const itemSubtotal = bomItem.subtotalPerPcs || (bomItem.quantityPerPcs * bomItem.unitCost);
      switch (bomItem.componentType) {
        case 'FABRIC':
          rawMaterialCost += itemSubtotal;
          break;
        case 'ACCESSORY':
          accessoryCost += itemSubtotal;
          break;
        case 'LABOR':
          if (bomItem.componentName.toLowerCase().includes('potong') || bomItem.componentName.toLowerCase().includes('cut')) {
            cuttingCost += itemSubtotal;
          } else {
            sewingCost += itemSubtotal;
          }
          break;
        case 'SERVICE':
          if (bomItem.componentName.toLowerCase().includes('finishing') || bomItem.componentName.toLowerCase().includes('qc') || bomItem.componentName.toLowerCase().includes('steam')) {
            finishingQcCost += itemSubtotal;
          } else {
            decorationCost += itemSubtotal;
          }
          break;
      }
    });

    // Override bahan kain jika dipilih custom fabric
    if (params.customFabricPrice && params.customFabricPrice > 0) {
      rawMaterialCost = params.customFabricPrice;
    } else if (params.fabricOrMediaName) {
      const customMat = master.materials.find(
        (m) => m.name.toLowerCase() === params.fabricOrMediaName?.toLowerCase() && m.isActive
      );
      if (customMat) {
        const ratio = customMat.conversionRatioToPcs || fabricConsumption;
        rawMaterialCost = Math.round(customMat.purchasePricePerUnit * ratio);
      }
    }
  } else {
    // 4. KALKULASI DARI STANDAR RASIO PEMAKAIAN BAHAN KAIN
    if (params.customFabricPrice && params.customFabricPrice > 0) {
      rawMaterialCost = params.customFabricPrice;
    } else if (params.fabricOrMediaName) {
      const matchedMat = master.materials.find(
        (m) => m.name.toLowerCase() === params.fabricOrMediaName?.toLowerCase() && m.isActive
      );
      if (matchedMat) {
        const ratio = matchedMat.conversionRatioToPcs || fabricConsumption;
        rawMaterialCost = Math.round(matchedMat.purchasePricePerUnit * ratio);
      } else {
        // Fallback rata-rata harga kain
        const defaultRate = isKgUnit ? 95000 : 38000;
        rawMaterialCost = Math.round(defaultRate * fabricConsumption);
      }
    } else {
      const defaultRate = isKgUnit ? 95000 : 38000;
      rawMaterialCost = Math.round(defaultRate * fabricConsumption);
    }

    // Ongkos Potong (Cutting)
    if (pName.includes('jaket') || pName.includes('varsity') || pName.includes('almamater')) {
      cuttingCost = 3500;
    } else if (pName.includes('kemeja') || pName.includes('rompi') || pName.includes('olahraga')) {
      cuttingCost = 2500;
    } else {
      cuttingCost = 1000; // Kaos / Jersey
    }

    // Aksesoris Dasar (Kancing, Kain Keras, Benang, Hangtag, Plastik)
    if (pName.includes('almamater') || pName.includes('blazer')) {
      accessoryCost = 22000; // Kancing cor logam, busa pundak, kufner, furing
    } else if (pName.includes('jaket') || pName.includes('varsity')) {
      accessoryCost = 18000; // Rib katun, snap button, furing
    } else if (pName.includes('rompi')) {
      accessoryCost = 12000; // Resleting YKK, furing jaring
    } else if (pName.includes('kemeja') || pName.includes('pdh') || pName.includes('pdl')) {
      accessoryCost = 4500; // Kancing, kain keras kerah
    } else if (pName.includes('polo')) {
      accessoryCost = 4500; // Kerah rajut + manset
    } else {
      accessoryCost = 1500; // Kaos / Jersey
    }

    // Finishing & QC Dasar
    finishingQcCost = 2500;
  }

  // 5. PENYESUAIAN ONGKOS JAHIT (INTERNAL WORKSHOP VS MAKLON JAHIT LUAR)
  if (isMaklon) {
    if (params.customMaklonSewingCost && params.customMaklonSewingCost > 0) {
      sewingCost = params.customMaklonSewingCost;
    } else {
      // Standar Biaya Maklon Jahit Luar (CMT Partner)
      if (pName.includes('almamater') || pName.includes('blazer')) {
        sewingCost = 42000;
      } else if (pName.includes('jaket') || pName.includes('varsity')) {
        sewingCost = 36000;
      } else if (pName.includes('rompi')) {
        sewingCost = 22000;
      } else if (pName.includes('kemeja') || pName.includes('pdh') || pName.includes('pdl')) {
        sewingCost = 27000;
      } else if (pName.includes('olahraga')) {
        sewingCost = 20000;
      } else if (pName.includes('polo')) {
        sewingCost = 11000;
      } else if (pName.includes('jersey')) {
        sewingCost = 9500;
      } else {
        sewingCost = 7000; // Kaos Combed Maklon
      }
    }
  } else {
    // Standar Upah Borongan Jahit Internal AL HIJAZ
    if (pName.includes('almamater') || pName.includes('blazer')) {
      sewingCost = 32000;
    } else if (pName.includes('jaket') || pName.includes('varsity')) {
      sewingCost = 28000;
    } else if (pName.includes('rompi')) {
      sewingCost = 16000;
    } else if (pName.includes('kemeja') || pName.includes('pdh') || pName.includes('pdl')) {
      sewingCost = 22000;
    } else if (pName.includes('olahraga')) {
      sewingCost = 15000;
    } else if (pName.includes('polo')) {
      sewingCost = 7500;
    } else if (pName.includes('jersey')) {
      sewingCost = 6500;
    } else {
      sewingCost = 4500; // Kaos Combed Internal
    }
  }

  // 6. PENYESUAIAN VARIASI & FITUR TAMBAHAN
  if (params.isLongSleeve) {
    if (pName.includes('kaos') || pName.includes('polo')) {
      rawMaterialCost += 6000;
      sewingCost += 2000;
    }
  }
  if (params.hasLining && !pName.includes('almamater') && !pName.includes('jaket')) {
    accessoryCost += 12000; // Tambah furing dalam
  }
  if (params.hasReflector) {
    accessoryCost += 7500; // Tambah pita scotlight 3M
  }
  if (params.hasTwoColors) {
    cuttingCost += 1500;
    sewingCost += 2000; // Kombinasi 2 warna bahan
  }

  // Surcharge ukuran jumbo (XXL / 3XL / 4XL)
  if (params.jumboPcsCount && params.jumboPcsCount > 0) {
    const jumboSurchargeTotal = params.jumboPcsCount * 5000;
    accessoryCost += Math.round(jumboSurchargeTotal / qty);
  }

  // 7. KALKULASI DEKORASI DINAMIS (SABLON & BORDIR)
  if (params.decorations && params.decorations.length > 0) {
    let orderDecorationsTotal = 0;
    params.decorations.forEach((dec) => {
      const count = Math.max(0, dec.pointsOrMeterCount || 1);
      const decTech = dec.technique.toUpperCase();
      
      if (decTech.includes('BORDIR') || decTech.includes('TITIK')) {
        // Bordir per titik Tajima: Rp 4.000 / titik
        orderDecorationsTotal += 4000 * count;
      } else if (decTech.includes('PUNGGUNG_BESAR')) {
        orderDecorationsTotal += 12000 * count;
      } else if (decTech.includes('DTF_2') || decTech.includes('DTF_DUA')) {
        orderDecorationsTotal += 18000;
      } else if (decTech.includes('DTF')) {
        orderDecorationsTotal += 10000;
      } else if (decTech.includes('PLASTISOL')) {
        orderDecorationsTotal += 12000;
      } else {
        const matchedService = master.serviceRates.find(
          (s) => s.code === dec.technique || s.name.toLowerCase().includes(dec.technique.toLowerCase())
        );
        if (matchedService) {
          orderDecorationsTotal += (matchedService.ratePerUnit * count) / (matchedService.billingBasis === 'PER_METER' ? qty : 1);
        } else {
          orderDecorationsTotal += 4000 * count;
        }
      }
    });
    decorationCost += Math.round(orderDecorationsTotal);
  }

  // 8. DISKON SKALA KUANTITAS PRODUKSI (VOLUME DISCOUNT)
  let qtyDiscount = 0;
  if (qty >= 250) {
    qtyDiscount = 6000;
  } else if (qty >= 100) {
    qtyDiscount = 4000;
  } else if (qty >= 50) {
    qtyDiscount = 2000;
  } else if (qty < 24) {
    qtyDiscount = -3000; // Surcharge order sedikit di bawah 2 lusin
  }

  // 9. OVERHEAD WORKSHOP (Listrik, oli mesin, jarum, penyusutan)
  const overheadCost = params.customOverheadPerPcs !== undefined 
    ? params.customOverheadPerPcs 
    : (isMaklon ? 2000 : 3500); // Maklon overhead lebih hemat karena jahit di luar

  // 10. TOTAL HPP PER UNIT & TOTAL PESANAN
  const baseCalculatedHpp = (
    rawMaterialCost +
    accessoryCost +
    cuttingCost +
    sewingCost +
    decorationCost +
    finishingQcCost +
    overheadCost -
    qtyDiscount
  );

  const estimatedHppPerUnit = Math.max(18000, Math.round(baseCalculatedHpp));
  const totalEstimatedHpp = estimatedHppPerUnit * qty;

  // 11. REKOMENDASI HARGA JUAL DASAR DENGAN TARGET MARGIN 30% - 38%
  const targetMarginPct = matchedProduct?.defaultProfitMarginPct || 35;
  const rawRecommendedPrice = estimatedHppPerUnit / (1 - (targetMarginPct / 100));
  const recommendedBasePricePerUnit = Math.ceil(rawRecommendedPrice / 1000) * 1000;
  const totalSellingPrice = recommendedBasePricePerUnit * qty;
  const estimatedGrossProfit = totalSellingPrice - totalEstimatedHpp;
  const grossMarginPct = totalSellingPrice > 0 ? Math.round((estimatedGrossProfit / totalSellingPrice) * 100) : 0;

  return {
    rawMaterialCost,
    accessoryCost,
    cuttingCost,
    sewingCost,
    decorationCost,
    finishingQcCost,
    overheadCost,
    estimatedHppPerUnit,
    totalEstimatedHpp,
    recommendedBasePricePerUnit,
    totalSellingPrice,
    estimatedGrossProfit,
    grossMarginPct,
    isCalculatedFromBom,
    sewingModeUsed: isMaklon ? 'MAKLON' : 'INTERNAL',
    consumptionMetersOrKg,
  };
}
