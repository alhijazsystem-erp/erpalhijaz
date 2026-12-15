import { MockOrder } from './mockData';

export type DesignCategoryType = 'KONVEKSI' | 'PERCETAKAN' | 'SUBLIME';

export interface DesignBonusRule {
  category: DesignCategoryType;
  label: string;
  bonusAmount: number;
  description: string;
}

export const DESIGN_BONUS_RATES: Record<DesignCategoryType, DesignBonusRule> = {
  KONVEKSI: {
    category: 'KONVEKSI',
    label: 'Mockup Konveksi',
    bonusAmount: 10000,
    description: 'Kaos, Polo, Kemeja PDH/PDL, Jaket, Hoodie, Rompi, Jas Almamater, Seragam B2B',
  },
  SUBLIME: {
    category: 'SUBLIME',
    label: 'Mockup Sublime Full Printing',
    bonusAmount: 10000,
    description: 'Jersey Futsal/Bola, Jersey Sepeda, Running, Hijab Printing, Bendera/Giant Flag',
  },
  PERCETAKAN: {
    category: 'PERCETAKAN',
    label: 'Mockup Percetakan & Packaging',
    bonusAmount: 8000,
    description: 'Banner, Spanduk, Brosur, Stiker, Hangtag, Paperbag, Box Packaging, Kartu Nama',
  },
};

/**
 * Mendeteksi kategori desain dari jenis produk / order
 */
export function resolveDesignCategory(order: MockOrder): DesignCategoryType {
  const pType = (order.productType || '').toLowerCase();
  const desc = (order.notes || order.customerName || '').toLowerCase();
  const cat = ((order as any).category || '').toLowerCase();

  const combined = `${pType} ${desc} ${cat}`;

  // 1. Cek Kategori Sublime
  if (
    combined.includes('sublim') ||
    combined.includes('jersey') ||
    combined.includes('futsal') ||
    combined.includes('sepeda') ||
    combined.includes('hijab') ||
    combined.includes('bendera') ||
    combined.includes('full print') ||
    combined.includes('giant flag')
  ) {
    return 'SUBLIME';
  }

  // 2. Cek Kategori Percetakan
  if (
    combined.includes('banner') ||
    combined.includes('spanduk') ||
    combined.includes('brosur') ||
    combined.includes('stiker') ||
    combined.includes('sticker') ||
    combined.includes('hangtag') ||
    combined.includes('paperbag') ||
    combined.includes('kartu nama') ||
    combined.includes('percetakan') ||
    combined.includes('box packaging') ||
    combined.includes('packaging') ||
    combined.includes('polymailer') ||
    combined.includes('label tenun')
  ) {
    return 'PERCETAKAN';
  }

  // 3. Default: Konveksi Pakaian
  return 'KONVEKSI';
}

/**
 * Cek apakah order ini sudah berhasil di-ACC konsumen untuk pencairan bonus desain
 */
export function isDesignMockupApproved(order: MockOrder): boolean {
  // 1. Flag eksplisit approval
  if (order.isCustomerAcc === true) return true;
  if (order.spkApprovalStatus === 'APPROVED') return true;
  if (order.designStatus === 'APPROVED') return true;

  // 2. Jika sudah melewati stasiun DP, Desain, dan Approval Konsumen (berarti sudah ACC dan lanjut produksi)
  const productionStagesPastApproval = [
    'WAITING_PURCHASING',
    'CUTTING',
    'APPLICATION',
    'SEWING',
    'QC_PACKING',
    'WAITING_FINAL_PAYMENT',
    'WAITING_SHIPPING',
    'COMPLETED',
  ];

  if (productionStagesPastApproval.includes(order.productionStatus)) {
    return true;
  }

  return false;
}

export interface DesignBonusItem {
  orderId: string;
  spkNumber: string;
  customerName: string;
  productType: string;
  category: DesignCategoryType;
  categoryLabel: string;
  bonusAmount: number;
  isApproved: boolean;
  statusText: string;
  orderDate: string;
  designerName: string;
}

export interface DesignerBonusSummary {
  designerName: string;
  totalBonus: number;
  totalAccCount: number;
  totalQueueCount: number;
  konveksiAccCount: number;
  sublimeAccCount: number;
  percetakanAccCount: number;
  konveksiBonus: number;
  sublimeBonus: number;
  percetakanBonus: number;
  potentialPendingBonus: number;
  details: DesignBonusItem[];
}

/**
 * Menghitung akumulasi bonus desain untuk desainer resmi (Fariz Arsy)
 * berdasarkan order yang telah di-ACC konsumen pada periode berjalan
 */
export function calculateDesignerBonus(
  orders: MockOrder[],
  designerName = 'Fariz Arsy',
  periodMonthPrefix?: string
): DesignerBonusSummary {
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  // Normalisasi filter periode:
  // Jika 'THIS_MONTH' atau tidak dispesifikasikan, targetkan bulan berjalan (e.g. '2026-10')
  // Jika 'ALL', hitung seluruh order tanpa membatasi tanggal
  const isAll = !periodMonthPrefix || periodMonthPrefix === 'ALL';
  const targetPrefix = periodMonthPrefix === 'THIS_MONTH' ? currentMonthStr : (periodMonthPrefix || currentMonthStr);

  let totalBonus = 0;
  let totalAccCount = 0;
  let totalQueueCount = 0;
  let konveksiAccCount = 0;
  let sublimeAccCount = 0;
  let percetakanAccCount = 0;
  let konveksiBonus = 0;
  let sublimeBonus = 0;
  let percetakanBonus = 0;
  let potentialPendingBonus = 0;

  const details: DesignBonusItem[] = [];

  (orders || []).forEach((o) => {
    // Jangan proses order yang belum bayar DP dan belum ada mockup
    if (o.productionStatus === 'WAITING_DP' && !o.mockupDesign) return;

    const orderDateStr = (o.orderDate || o.deadline || currentMonthStr).split('T')[0];
    const isThisPeriod = isAll || !o.orderDate || orderDateStr.startsWith(targetPrefix);

    const category = resolveDesignCategory(o);
    const rule = DESIGN_BONUS_RATES[category];
    const isApproved = isDesignMockupApproved(o);

    totalQueueCount += 1;

    let statusText = 'Antrean Desain';
    if (isApproved) {
      statusText = 'ACC Konsumen (Bonus Cair)';
      if (isThisPeriod) {
        totalBonus += rule.bonusAmount;
        totalAccCount += 1;
        if (category === 'KONVEKSI') {
          konveksiAccCount += 1;
          konveksiBonus += rule.bonusAmount;
        } else if (category === 'SUBLIME') {
          sublimeAccCount += 1;
          sublimeBonus += rule.bonusAmount;
        } else if (category === 'PERCETAKAN') {
          percetakanAccCount += 1;
          percetakanBonus += rule.bonusAmount;
        }
      }
    } else if (o.designStatus === 'REVISION' || o.spkApprovalStatus === 'REVISION_REQUESTED') {
      statusText = 'Revisi Konsumen';
      potentialPendingBonus += rule.bonusAmount;
    } else if (o.productionStatus === 'WAITING_APPROVAL' || o.designStatus === 'WAITING_APPROVAL' || Boolean(o.mockupDesign)) {
      statusText = 'Menunggu ACC Konsumen';
      potentialPendingBonus += rule.bonusAmount;
    } else {
      statusText = 'Perlu Buat Mockup';
      potentialPendingBonus += rule.bonusAmount;
    }

    details.push({
      orderId: o.id,
      spkNumber: o.spkNumber || o.id,
      customerName: o.customerName || 'Konsumen',
      productType: o.productType || 'Pakaian Custom',
      category,
      categoryLabel: rule.label,
      bonusAmount: rule.bonusAmount,
      isApproved,
      statusText,
      orderDate: orderDateStr,
      designerName,
    });
  });

  return {
    designerName,
    totalBonus,
    totalAccCount,
    totalQueueCount,
    konveksiAccCount,
    sublimeAccCount,
    percetakanAccCount,
    konveksiBonus,
    sublimeBonus,
    percetakanBonus,
    potentialPendingBonus,
    details,
  };
}
