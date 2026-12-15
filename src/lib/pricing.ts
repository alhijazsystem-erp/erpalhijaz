import { SizeBreakdown, PricingCalculationResult } from './types';

/**
 * Aturan Biaya Tambahan Kenaikan Size Jumbo di AL HIJAZ GARMENT:
 * Base sizes: S, M, L, XL = Rp 0 extra
 * XXL = +Rp 5.000
 * 3XL = +Rp 10.000
 * 4XL = +Rp 15.000
 * 5XL = +Rp 20.000
 * Setiap kenaikan level size di atas XL bertambah Rp 5.000
 */
export function getJumboSizeSurcharge(size?: string | null): number {
  if (!size || typeof size !== 'string') return 0;
  const cleanSize = size.toUpperCase().trim();
  switch (cleanSize) {
    case 'S':
    case 'M':
    case 'L':
    case 'XL':
    case 'ALL SIZE':
      return 0;
    case 'XXL':
    case '2XL':
      return 5000;
    case '3XL':
    case 'XXXL':
      return 10000;
    case '4XL':
    case 'XXXXL':
      return 15000;
    case '5XL':
    case 'XXXXXL':
      return 20000;
    case '6XL':
    case 'XXXXXXL':
      return 25000;
    case '7XL':
    case 'XXXXXXXL':
      return 30000;
    default:
      if (cleanSize.includes('XL')) {
        // Ekstraksi angka jika misal "8XL", "9XL", "10XL"
        const match = cleanSize.match(/(\d+)XL/);
        if (match && match[1]) {
          const xCount = parseInt(match[1], 10);
          if (xCount > 1) {
            return (xCount - 1) * 5000;
          }
        }
      }
      return 0;
  }
}

/**
 * Mesin Kalkulasi Harga Pesanan Konveksi AL HIJAZ GARMENT
 */
export function calculateOrderPrice(params: {
  basePricePerPcs: number;
  sizes: SizeBreakdown[];
  sleeveType: 'SHORT' | 'LONG';
}): PricingCalculationResult {
  const { basePricePerPcs, sizes, sleeveType } = params;

  // 1. Hitung Total Quantity dari size breakdown
  const totalQty = sizes.reduce((acc, item) => acc + (Number(item.qty) || 0), 0);

  // 2. Evaluasi Aturan Minimum Order (MOQ)
  // Min 20 pcs. Jika < 20 pcs, penambahan Rp 15.000 per pcs
  const isMoqApplies = totalQty > 0 && totalQty < 20;
  const moqSurchargePerPcs = isMoqApplies ? 15000 : 0;
  const totalMoqSurcharge = moqSurchargePerPcs * totalQty;

  // 3. Evaluasi Aturan Lengan Panjang
  // Penambahan Rp 10.000 per pcs
  const sleeveSurchargePerPcs = sleeveType === 'LONG' ? 10000 : 0;
  const totalSleeveSurcharge = sleeveSurchargePerPcs * totalQty;

  // 4. Evaluasi Kenaikan Size Jumbo (XXL, 3XL, dst)
  let totalSizeSurcharge = 0;
  const sizeSurcharges = sizes.map((item) => {
    const qty = Number(item.qty) || 0;
    const unitSurcharge = getJumboSizeSurcharge(item.size);
    const subtotal = unitSurcharge * qty;
    totalSizeSurcharge += subtotal;
    return {
      size: item.size,
      qty,
      unitSurcharge,
      subtotal,
    };
  });

  // 5. Total Akumulasi Harga Pesanan
  const baseTotal = basePricePerPcs * totalQty;
  const totalOrderPrice = baseTotal + totalMoqSurcharge + totalSleeveSurcharge + totalSizeSurcharge;

  // DP Standar 50%
  const recommendedDpAmount = Math.round(totalOrderPrice * 0.5);
  const remainingAmount = totalOrderPrice - recommendedDpAmount;

  return {
    basePricePerPcs,
    totalQty,
    isMoqApplies,
    moqSurchargePerPcs,
    totalMoqSurcharge,
    sleeveType,
    sleeveSurchargePerPcs,
    totalSleeveSurcharge,
    sizeSurcharges,
    totalSizeSurcharge,
    totalOrderPrice,
    recommendedDpAmount,
    remainingAmount,
  };
}
