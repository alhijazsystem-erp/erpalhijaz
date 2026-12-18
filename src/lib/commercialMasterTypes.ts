export type BuyerPaymentSystem = 'COD' | 'SETIAP_SABTU' | 'TEMPO_14_HARI' | 'CUSTOM';

export type BuyerOrderCategory = 'Gamis' | 'Jaket' | 'Kemeja' | 'One set' | 'Celana';

export interface BuyerOrderHistoryItem {
  id: string;
  codePo: string;
  articleName: string;
  photoUrl: string;
  pricePerPcs: number;
  qty: number;
  totalInvoice: number;
  date: string;
}

export interface CommercialBuyerProfile {
  id: string;
  uniqueCode: string;
  ownerName: string;
  ownerPhone: string;
  picProduksiName: string;
  picProduksiPhone: string;
  brands: string[];
  paymentSystem: BuyerPaymentSystem;
  paymentNote: string;
  address: string;
  mapLat: string;
  mapLng: string;
  mapLink: string;
  orderCategories: BuyerOrderCategory[];
  orderHistory: BuyerOrderHistoryItem[];
  updatedAt: string;
}

export interface SupplierProductItem {
  id: string;
  productName: string;
  photoUrl: string;
  pricePerPcs: number;
  unit: string;
}

export interface CommercialSupplierProfile {
  id: string;
  uniqueCode: string;
  storeName: string;
  ownerName: string;
  phone: string;
  address: string;
  suppliedProducts: SupplierProductItem[];
  updatedAt: string;
}

export const BUYER_ORDER_CATEGORY_OPTIONS: BuyerOrderCategory[] = [
  'Gamis',
  'Jaket',
  'Kemeja',
  'One set',
  'Celana',
];

export const BUYER_PAYMENT_SYSTEM_LABELS: Record<BuyerPaymentSystem, string> = {
  COD: 'COD (Cash on Delivery)',
  SETIAP_SABTU: 'Setiap Hari Sabtu',
  TEMPO_14_HARI: 'Tempo 14 Hari dari Nota Pengiriman',
  CUSTOM: 'Kesepakatan Khusus',
};

export function createInitialBuyerProfiles(): CommercialBuyerProfile[] {
  return [
    {
      id: 'byr-001',
      uniqueCode: 'BYR-AHG-001',
      ownerName: 'H. Ahmad Fauzi (PT Busana Syariah Nusantara)',
      ownerPhone: '0812-8899-1122',
      picProduksiName: 'Ibu Rina (Merchandising)',
      picProduksiPhone: '0813-7766-5544',
      brands: ['Busana Syariah', 'Nusantara Modest'],
      paymentSystem: 'TEMPO_14_HARI',
      paymentNote: 'Jatuh tempo 14 hari setelah surat jalan diterima',
      address: 'Jl. Soekarno Hatta No. 120, Bandung, Jawa Barat',
      mapLat: '-6.9412',
      mapLng: '107.6191',
      mapLink: 'https://maps.google.com/?q=-6.9412,107.6191',
      orderCategories: ['Gamis', 'One set'],
      orderHistory: [
        {
          id: 'hist-1',
          codePo: 'CMT-AHG-2026-001',
          articleName: 'Gamis Twill Premium Series A',
          photoUrl: '',
          pricePerPcs: 22000,
          qty: 1200,
          totalInvoice: 26400000,
          date: '2026-12-10',
        },
      ],
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function createInitialSupplierProfiles(): CommercialSupplierProfile[] {
  return [
    {
      id: 'sup-ahg-001',
      uniqueCode: 'SUP-AHG-001',
      storeName: 'Toko Tekstil & Aksesoris Barokah',
      ownerName: 'Pak Hendra',
      phone: '0811-2233-4455',
      address: 'Pasar Baru Trade Center Lt. 2, Bandung',
      suppliedProducts: [
        {
          id: 'sprod-1',
          productName: 'Benang Jahit Astra 40/2',
          photoUrl: '',
          pricePerPcs: 3500,
          unit: 'Cones',
        },
        {
          id: 'sprod-2',
          productName: 'Resleting Jepang YKK 50cm',
          photoUrl: '',
          pricePerPcs: 4200,
          unit: 'Pcs',
        },
      ],
      updatedAt: new Date().toISOString(),
    },
  ];
}
