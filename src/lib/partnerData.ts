export interface ProductionPartner {
  id: string;
  name: string;
  category: 'CMT_JAHIT' | 'SABLON_DTF' | 'BORDIR_KOMPUTER' | 'SUBLIMASI' | 'FINISHING_PACKING';
  picName: string;
  phone: string;
  address: string;
  capacityPerWeek: number;
  currentWorkloadQty: number;
  rating: number; // 1.0 - 5.0
  status: 'PRIORITAS' | 'AKTIF' | 'PENUH' | 'NONAKTIF';
  activeSpks: {
    spkNumber: string;
    product: string;
    qty: number;
    deadline: string;
  }[];
  priceStandardNote: string;
}

export interface SupplierPartner {
  id: string;
  name: string;
  category: 'KAIN' | 'BENANG_ZIPPER' | 'TINTA_SABLON' | 'LABEL_PACKAGING' | 'AKSESORIS';
  picName: string;
  phone: string;
  address: string;
  mainProducts: string[];
  paymentTerm: 'CASH_COD' | 'TEMPO_14_HARI' | 'TEMPO_30_HARI' | 'TEMPO_45_HARI';
  leadTimeDays: number;
  rating: number;
  status: 'REKOMENDASI_UTAMA' | 'AKTIF' | 'CADANGAN';
  minimumOrder: string;
  catalogUrl?: string;
}

export type MakloonCategory = 'CMT_JAHIT' | 'SABLON_DTF' | 'BORDIR_KOMPUTER' | 'SUBLIMASI' | 'FINISHING_PACKING';

export interface MakloonTaskItem {
  id: string;
  orderId: string;
  spkNumber: string;
  partnerId?: string;
  partnerName: string;
  partnerPhone: string;
  category: MakloonCategory;
  assignedAt: string;
  deadline?: string;
  ratePerUnit: number;
  totalQty: number;
  totalCost: number;
  notes?: string;
  status: 'PENDING_DELIVERY' | 'RECEIVED_BY_PARTNER' | 'IN_PROGRESS' | 'PROOFING_SENT' | 'COMPLETED_DELIVERED' | 'QC_ACCEPTED' | 'REJECTED';
  proofPhotoUrl?: string;
  proofNotes?: string;
  receivedAt?: string;
  completedAt?: string;
  qcAcceptedAt?: string;
  paymentStatus?: 'UNPAID' | 'PAID';
  paymentTxId?: string;
  magicToken: string;
}

export const INITIAL_PRODUCTION_PARTNERS: ProductionPartner[] = [
  {
    id: 'prt-sablon-01',
    name: 'Mitra Sablon DTF & Screen Printing Berkah',
    category: 'SABLON_DTF',
    picName: 'Kang Yayan',
    phone: '08122334455',
    address: 'Jl. Terusan Cibaduyut No. 45, Bandung',
    capacityPerWeek: 3500,
    currentWorkloadQty: 850,
    rating: 4.9,
    status: 'PRIORITAS',
    activeSpks: [],
    priceStandardNote: 'DTF A3 Rp 25.000, A4 Rp 15.000, Titik Logo Rp 5.000',
  },
  {
    id: 'prt-bordir-01',
    name: 'Bordir Komputer Multi-Head Tajima Pro',
    category: 'BORDIR_KOMPUTER',
    picName: 'Pak Hendra',
    phone: '08133445566',
    address: 'Komp. Industri Tekstil Cigondewah Kav. 12, Bandung',
    capacityPerWeek: 5000,
    currentWorkloadQty: 1200,
    rating: 4.8,
    status: 'PRIORITAS',
    activeSpks: [],
    priceStandardNote: 'Bordir Dada Kiri Rp 4.500 - Rp 6.000, Punggung Besar Rp 12.000',
  },
  {
    id: 'prt-cmt-01',
    name: 'CMT Konveksi Barokah (Pak Asep)',
    category: 'CMT_JAHIT',
    picName: 'Pak Asep Sunandar',
    phone: '08144556677',
    address: 'Kp. Rancamanyar RT 03/RW 07, Baleendah, Kab. Bandung',
    capacityPerWeek: 2000,
    currentWorkloadQty: 600,
    rating: 4.9,
    status: 'PRIORITAS',
    activeSpks: [],
    priceStandardNote: 'Ongkos Jahit Kemeja PDH Rp 20.000, Kaos Cotton Rp 7.000, Jaket Rp 30.000',
  },
];

export const INITIAL_SUPPLIER_PARTNERS: SupplierPartner[] = [];

