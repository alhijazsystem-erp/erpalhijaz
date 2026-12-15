'use client';

export interface ArmeyVoucher {
  code: string;
  name: string;
  type: 'FREE_SHIPPING' | 'PERCENT_DISCOUNT' | 'FIXED_DISCOUNT';
  discountPercent: number;
  discountAmount?: number;
  minOrderPcs?: number;
  validUntil?: string;
  terms?: string;
  description: string;
  badge: string;
  badgeColor: string;
  icon?: string;
  isActive: boolean;
  showOnWebsite?: boolean;
  isFeatured?: boolean;
}

export const DEFAULT_OFFICIAL_VOUCHERS: ArmeyVoucher[] = [
  {
    code: 'ARMEYFREEONGKIR',
    name: 'Gratis Ongkos Kirim 100% Seluruh Indonesia',
    type: 'FREE_SHIPPING',
    discountPercent: 0,
    discountAmount: 0,
    minOrderPcs: 24,
    validUntil: '31 Des 2026',
    terms: 'Minimal pemesanan 24 pcs semua lini produk garmen.',
    description: 'Subsidi ongkir penuh (Rp 0) ke seluruh wilayah Indonesia & semua ekspedisi kargo pilihan.',
    badge: 'GRATIS ONGKIR 100%',
    badgeColor: 'emerald',
    icon: 'truck',
    isActive: true,
    showOnWebsite: true,
    isFeatured: true,
  },
  {
    code: 'ARMEYPROMOSPECIAL',
    name: 'Promo Spesial Diskon 5% Semua Garmen',
    type: 'PERCENT_DISCOUNT',
    discountPercent: 5,
    discountAmount: 0,
    minOrderPcs: 12,
    validUntil: '31 Des 2026',
    terms: 'Berlaku untuk Kaos, Kemeja PDH, Polo, Rompi, Hoodie & Jersey.',
    description: 'Potongan langsung 5% dari total nilai tagihan produksi konveksi & garmen resmi pabrik.',
    badge: 'DISKON 5%',
    badgeColor: 'purple',
    icon: 'percent',
    isActive: true,
    showOnWebsite: true,
    isFeatured: true,
  },
  {
    code: 'ARMEYKAMPUSMERDEKA',
    name: 'Cashback Rp 250.000 Organisasi Kampus & Sekolah',
    type: 'FIXED_DISCOUNT',
    discountPercent: 0,
    discountAmount: 250000,
    minOrderPcs: 30,
    validUntil: '31 Des 2026',
    terms: 'Minimal 30 pcs, sertakan nama kampus/organisasi saat konfirmasi CS.',
    description: 'Apresiasi khusus pesanan Jas Almamater, Kemeja Himpunan (BEM/HMJ), dan Rompi Angkatan.',
    badge: 'CASHBACK RP 250.000',
    badgeColor: 'amber',
    icon: 'graduation-cap',
    isActive: true,
    showOnWebsite: true,
    isFeatured: true,
  },
  {
    code: 'ARMEYREPEATORDER',
    name: 'Diskon Konsumen Loyal Repeat Order 1.5%',
    type: 'PERCENT_DISCOUNT',
    discountPercent: 1.5,
    discountAmount: 0,
    minOrderPcs: 12,
    validUntil: '31 Des 2026',
    terms: 'Cukup sebutkan nomor SPK atau nama instansi pesanan sebelumnya ke admin.',
    description: 'Diskon khusus tambahan bagi pelanggan setia yang melakukan pemesanan ulang (repeat order).',
    badge: 'REPEAT ORDER 1.5%',
    badgeColor: 'blue',
    icon: 'refresh-cw',
    isActive: true,
    showOnWebsite: true,
    isFeatured: false,
  },
  {
    code: 'ARMEYFLASHSALE',
    name: 'Mega Rombongan Cashback Rp 500.000',
    type: 'FIXED_DISCOUNT',
    discountPercent: 0,
    discountAmount: 500000,
    minOrderPcs: 100,
    validUntil: '31 Des 2026',
    terms: 'Minimal order 100 pcs untuk semua lini produk garmen.',
    description: 'Potongan harga fantastis untuk tender perusahaan, event olahraga akbar, atau seragam pabrik.',
    badge: 'CASHBACK RP 500.000',
    badgeColor: 'rose',
    icon: 'flame',
    isActive: true,
    showOnWebsite: true,
    isFeatured: true,
  },
];

const STORAGE_KEY = 'armey_promo_vouchers_config';

/**
 * Mengambil daftar voucher beserta status aktif/nonaktif dari penyimpanan lokal / default
 */
export function getStoredVouchers(): ArmeyVoucher[] {
  if (typeof window === 'undefined') return DEFAULT_OFFICIAL_VOUCHERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_OFFICIAL_VOUCHERS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Sinkronkan dengan data default jika ada voucher baru
      return DEFAULT_OFFICIAL_VOUCHERS.map((def) => {
        const found = parsed.find((p: any) => p.code === def.code);
        return found ? { ...def, ...found, isActive: Boolean(found.isActive) } : def;
      });
    }
  } catch (err) {
    console.warn('Gagal membaca voucher dari localStorage:', err);
  }
  return DEFAULT_OFFICIAL_VOUCHERS;
}

/**
 * Simpan konfigurasi status voucher ke localStorage & picu event agar semua tab/komponen ter-update
 */
export function saveVouchersConfig(vouchers: ArmeyVoucher[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vouchers));
    window.dispatchEvent(new Event('armey-vouchers-updated'));
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.error('Gagal menyimpan konfigurasi voucher:', err);
  }
}

/**
 * Mengubah status aktif / nonaktif suatu voucher (Fitur Owner & Marketing)
 */
export function toggleVoucherActiveState(code: string, newActiveState: boolean): ArmeyVoucher[] {
  const current = getStoredVouchers();
  const updated = current.map((v) => (v.code === code ? { ...v, isActive: newActiveState } : v));
  saveVouchersConfig(updated);
  return updated;
}

/**
 * Mengubah status penayangan di website (Live Web Sync)
 */
export function toggleVoucherWebsiteVisibility(code: string, newShowState: boolean): ArmeyVoucher[] {
  const current = getStoredVouchers();
  const updated = current.map((v) => (v.code === code ? { ...v, showOnWebsite: newShowState } : v));
  saveVouchersConfig(updated);
  return updated;
}
