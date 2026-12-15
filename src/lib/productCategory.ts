import { MockOrder } from './mockData';
import { WorkflowStage, UserRole } from './types';
import { CreditCard, Palette, Printer, Truck } from 'lucide-react';
import React from 'react';

export type ProductionCategory = 'KONVEKSI' | 'PERCETAKAN' | 'SUBLIME';

/**
 * Deteksi akurat kategori produk bengkel: KONVEKSI, PERCETAKAN, atau SUBLIME
 * Memisahkan secara presisi alur manufaktur percetakan (non-pakaian) dari konveksi kain.
 */
export function getProductionCategory(order: MockOrder | any): ProductionCategory {
  if (!order) return 'KONVEKSI';

  // 1. Gabungkan Judul & Model Produk utama (exclude notes)
  const itemsTitles = (order.items || [])
    .map((it: any) => `${it.productType || ''} ${it.modelName || ''}`)
    .join(' ');

  const productTitles = [
    order.modelName,
    order.productType,
    order.projectName,
    itemsTitles,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  // Jika pesanan mengandung pakaian jadi (apparel) yang memerlukan potong pola kain & jahit rakit,
  // maka WAJIB melalui alur Konveksi workshop agar pakaian dipotong dan dijahit.
  const hasApparelGarment = /kaos|polo|kemeja|pdh|pdl|rompi|jaket|hoodie|jas|almamater|celana|wearpack/.test(productTitles);
  if (hasApparelGarment) {
    if (/jersey|full print|fullprint/.test(productTitles)) return 'SUBLIME';
    return 'KONVEKSI';
  }

  // 2. Cek explicit category / division jika diset di database/order
  const rawDiv = String(
    order.businessCategory || order.productDivision || order.division || order.category || order.productCategory || ''
  ).toUpperCase();

  if (rawDiv.includes('PERCETAKAN') || rawDiv.includes('MERCHANDISE')) return 'PERCETAKAN';
  if (rawDiv.includes('SUBLIM')) return 'SUBLIME';
  if (rawDiv.includes('KONVEKSI') || rawDiv.includes('APPAREL') || rawDiv.includes('GARMENT')) return 'KONVEKSI';

  // 3. Keyword PERCETAKAN (produk merchandise, promosi, & cetak non-jahit)
  const percetakanKeywords = [
    'lanyard',
    'id card',
    'idcard',
    'id-card',
    'akrilik',
    'acrylic',
    'tumbler',
    'carbiner',
    'mug',
    'stiker',
    'sticker',
    'banner',
    'spanduk',
    'kemasan',
    'box packaging',
    'packaging',
    'buku',
    'nota',
    'stempel',
    'medali',
    'kalender',
    'gantungan kunci',
    'goci',
    'plakat',
    'percetakan',
    'brosur',
    'flyer',
    'kartu nama',
    'pin',
    'pulpen',
    'undangan',
    'paper bag',
    'paperbag',
  ];

  if (percetakanKeywords.some((kw) => productTitles.includes(kw))) {
    return 'PERCETAKAN';
  }

  // 4. Keyword SUBLIME (Jersey, Voal, dsb)
  const sublimeKeywords = [
    'jersey',
    'full print',
    'fullprint',
    'sublim',
    'sublime',
    'hijab voal',
    'bendera',
    'dryfit',
    'drifit',
    'milan',
    'serena',
  ];

  if (sublimeKeywords.some((kw) => productTitles.includes(kw))) {
    return 'SUBLIME';
  }

  return 'KONVEKSI';
}

export interface PercetakanStationConfig {
  key: WorkflowStage;
  stepNumber: string;
  deptName: string;
  shortName: string;
  responsibleRole: UserRole[];
  title: string;
  sopInstruction: string;
  icon: React.ComponentType<{ className?: string }>;
  actionLabel: string;
  nextKey: WorkflowStage;
  nextDeptName: string;
  nextNotice: string;
}

export const PERCETAKAN_STATIONS: PercetakanStationConfig[] = [
  {
    key: 'WAITING_DP',
    stepNumber: '01',
    deptName: 'Marketing / Keuangan',
    shortName: 'Marketing & DP',
    responsibleRole: ['owner', 'admin', 'marketing'],
    title: 'Verifikasi DP & Terbitkan SPK Percetakan',
    sopInstruction: 'Kirim invoice resmi via WhatsApp, pastikan DP minimal 50% masuk dan terverifikasi di mutasi kas.',
    icon: CreditCard,
    actionLabel: 'DP Masuk → Oper ke Tim Desain',
    nextKey: 'WAITING_DESIGN',
    nextDeptName: 'Desain Grafis & ACC',
    nextNotice: 'Tugas masuk ke Tim Desain: Buat draf visual merchandise cetak & kirim link ACC ke WhatsApp konsumen.',
  },
  {
    key: 'WAITING_DESIGN',
    stepNumber: '02',
    deptName: 'Desain Grafis & ACC Konsumen',
    shortName: 'Desain & ACC',
    responsibleRole: ['owner', 'admin', 'desain'],
    title: 'Visual Mockup Merchandise & ACC Konsumen',
    sopInstruction: 'Buat visual mockup merchandise (tumbler, mug, lanyard, stiker, banner, box), upload file cetak master resolusi tinggi (CDR/PSD/AI/PDF), kirimkan konfirmasi ACC ke WhatsApp konsumen.',
    icon: Palette,
    actionLabel: 'Desain ACC Konsumen → Oper ke Proses Produksi Percetakan',
    nextKey: 'APPLICATION',
    nextDeptName: 'Produksi (Proses Cetak Percetakan)',
    nextNotice: 'Tugas masuk ke Mesin Cetak: Desain telah disetujui konsumen, segera cetak & proses merchandise.',
  },
  {
    key: 'APPLICATION',
    stepNumber: '03',
    deptName: 'Produksi (Proses Cetak Percetakan & Finishing)',
    shortName: 'Proses Produksi',
    responsibleRole: ['owner', 'admin', 'produksi', 'sablon', 'bordir'],
    title: 'Proses Produksi Percetakan (Cetak, Rakit & Finishing)',
    sopInstruction: 'Cetak merchandise (DTF / UV Flatbed / Sublim / Laser / Offset), potong presisi stiker/kertas/akrilik, finishing laminasi panas/dingin, dan rakit kemasan merchandise hingga siap kirim.',
    icon: Printer,
    actionLabel: 'Produksi Selesai → Oper ke Pelunasan',
    nextKey: 'WAITING_FINAL_PAYMENT',
    nextDeptName: 'Keuangan / Marketing',
    nextNotice: 'Produksi percetakan selesai. Foto hasil jadi merchandise & siapkan tagihan pelunasan konsumen.',
  },
  {
    key: 'WAITING_FINAL_PAYMENT',
    stepNumber: '04',
    deptName: 'Keuangan / Marketing (Pelunasan)',
    shortName: 'Pelunasan',
    responsibleRole: ['owner', 'admin', 'marketing'],
    title: 'Verifikasi Pelunasan Sisa Pesanan',
    sopInstruction: 'Kirim foto produk jadi merchandise dan invoice pelunasan ke konsumen via WA, pastikan sisa tagihan telah lunas 100% sebelum diserahkan ke kurir.',
    icon: CreditCard,
    actionLabel: 'Pelunasan Terverifikasi 100% → Oper ke Pengiriman',
    nextKey: 'WAITING_SHIPPING',
    nextDeptName: 'Purchasing & Shipping (Ekspedisi & Kirim)',
    nextNotice: 'Tugas masuk ke Tim Shipping: Packing merchandise dengan bubble wrap & kardus aman, input nomor resi pengiriman.',
  },
  {
    key: 'WAITING_SHIPPING',
    stepNumber: '05',
    deptName: 'Purchasing & Shipping (Ekspedisi & Pengiriman)',
    shortName: 'Ekspedisi & Kirim',
    responsibleRole: ['owner', 'admin', 'purchasing', 'shipping'],
    title: 'Pengemasan Bubble Wrap, Resi & Ekspedisi',
    sopInstruction: 'Kemas merchandise dengan bubble wrap tebal & kardus segel, beri label alamat & stiker fragile, serahkan ke kurir ekspedisi / ambil langsung di workshop.',
    icon: Truck,
    actionLabel: 'Paket Diserahkan ke Kurir → Selesaikan Pesanan',
    nextKey: 'COMPLETED',
    nextDeptName: 'Semua Divisi',
    nextNotice: 'Pesanan percetakan telah berhasil dikirim ke customer dan selesai 100%!',
  },
];

export function getPercetakanStationIndex(stage: WorkflowStage | string): number {
  if (stage === 'WAITING_APPROVAL') return 1;
  if (
    stage === 'WAITING_PURCHASING' || 
    stage === 'CUTTING' || 
    stage === 'APPLICATION' || 
    stage === 'SEWING' || 
    stage === 'QC_PACKING'
  ) return 2;
  if (stage === 'WAITING_FINAL_PAYMENT') return 3;
  if (stage === 'WAITING_SHIPPING') return 4;
  if (stage === 'COMPLETED') return 5;
  return 0;
}
