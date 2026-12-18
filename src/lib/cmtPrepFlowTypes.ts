import { GarmentSopOrder } from './garmentSopTypes';

export type CmtPrepStepId =
  | 'pesanan_masuk'
  | 'uji_sample'
  | 'observasi'
  | 'approve'
  | 'pengecekan_bahan'
  | 'pengecekan_accesories'
  | 'pengecekan_pola'
  | 'meeting_persiapan'
  | 'produksi_masal';

export const CMT_PREP_STEPS_META: Array<{
  id: CmtPrepStepId;
  no: number;
  title: string;
  phase: 'RED' | 'YELLOW' | 'GREEN';
  shortDesc: string;
}> = [
  { id: 'pesanan_masuk', no: 1, title: 'Pesanan Masuk', phase: 'RED', shortDesc: 'QTY, Harga CMT, Dateline, Kelengkapan' },
  { id: 'uji_sample', no: 2, title: 'Uji Sample', phase: 'RED', shortDesc: 'Pola, Pemecahan Proses, Estimasi & HPP' },
  { id: 'observasi', no: 3, title: 'Observasi', phase: 'RED', shortDesc: 'Dealing Harga, Dateline, Jadwal & ACC' },
  { id: 'approve', no: 4, title: 'Approve', phase: 'YELLOW', shortDesc: 'Persetujuan Final Lanjut Persiapan' },
  { id: 'pengecekan_bahan', no: 5, title: 'Cek Bahan Textile', phase: 'YELLOW', shortDesc: 'Yard/Roll, QC Kain, Shading & Luntur' },
  { id: 'pengecekan_accesories', no: 6, title: 'Cek Accesories', phase: 'YELLOW', shortDesc: 'Kebutuhan Pcs/Yard & Kualitas' },
  { id: 'pengecekan_pola', no: 7, title: 'Cek Pola', phase: 'YELLOW', shortDesc: 'Marker, Spec Panel & Mirror Kiri/Kanan' },
  { id: 'meeting_persiapan', no: 8, title: 'Meeting Persiapan', phase: 'YELLOW', shortDesc: 'Kesiapan, Catetan & Strategi Lapangan' },
  { id: 'produksi_masal', no: 9, title: 'Produksi Masal', phase: 'GREEN', shortDesc: 'Eksekusi Line & Kontrol 14 Form' },
];

export interface CmtPrepFlowRecord {
  orderId: string;
  updatedAt: string;
  activeStep: CmtPrepStepId;
  completedSteps: CmtPrepStepId[];

  // 1. PESANAN MASUK
  kelengkapanBuyer: string;
  kelengkapanKita: string;
  ujiSampleAsli: boolean;
  ujiPolaSample: boolean;
  ujiSpesifikasi: boolean;
  ujiKain: boolean;
  ujiAccesories: boolean;

  // 2. UJI SAMPLE
  trimmingsReady: boolean;
  teknikJahitPerProses: string;
  estimasiPemakaianKain: string;
  hppBenang: number;
  hppAccesories: number;

  // 3. OBSERVASI
  dealingHargaOk: boolean;
  konfirmasiDatelineOk: boolean;
  jadwalProduksiMulai: string;
  accSampleOk: boolean;

  // 4. APPROVE
  approvedBy: string;
  approvedAt: string;
  approvalNote: string;

  // 5. PENGECEKAN BAHAN TEXTILE
  kedatanganYard: number;
  kedatanganRoll: number;
  lebarKain: string;
  cacatKainNote: string;
  actualYard: number;
  shadingBelangOk: boolean;
  lunturOk: boolean;
  kesesuaianKebutuhanOk: boolean;

  // 6. PENGECEKAN ACCESORIES
  kebutuhanPcs: number;
  kebutuhanYardMeter: number;
  kualitasProdukOk: boolean;
  catatanAccesories: string;

  // 7. PENGECEKAN POLA
  lebarMarker: string;
  spesifikasiTinggiLebarOk: boolean;
  kelengkapanPanelOk: boolean;
  mirrorKiriKananOk: boolean;
  catatanPola: string;

  // 8. MEETING PERSIAPAN
  accLengkap: boolean;
  bahanLengkap: boolean;
  polaAman: boolean;
  catatanSusutLuntur: string;
  kekuranganAccesories: string;
  kesiapanKekuranganKapan: string;
  catatanTeknikJahit: string;
  catatanKualitas: string;
  prioritasWarna: string;
  prioritasSize: string;
  prioritasJumlah: string;
  ketidaksesuaianSampleNote: string;
  jalanDiLine: string;
  pembagianProsesNote: string;
  prosesFinishingNote: string;
  targetOutputPerLine: number;
  targetOutputPerOperator: number;
  targetDelivery: string;

  // 9. PRODUKSI MASAL
  readyMassProduction: boolean;
  picLapangan: string;
}

export function createInitialCmtPrepFlow(order: GarmentSopOrder): CmtPrepFlowRecord {
  return {
    orderId: order.id,
    updatedAt: new Date().toISOString(),
    activeStep: 'pesanan_masuk',
    completedSteps: [],

    kelengkapanBuyer: 'Kain Utama & Hangtag',
    kelengkapanKita: 'Benang, Pola, Jahit & Packing',
    ujiSampleAsli: false,
    ujiPolaSample: false,
    ujiSpesifikasi: false,
    ujiKain: false,
    ujiAccesories: false,

    trimmingsReady: false,
    teknikJahitPerProses: '',
    estimasiPemakaianKain: '',
    hppBenang: 0,
    hppAccesories: 0,

    dealingHargaOk: false,
    konfirmasiDatelineOk: false,
    jadwalProduksiMulai: order.dueDate || '',
    accSampleOk: false,

    approvedBy: '',
    approvedAt: '',
    approvalNote: '',

    kedatanganYard: 0,
    kedatanganRoll: 0,
    lebarKain: '',
    cacatKainNote: '',
    actualYard: 0,
    shadingBelangOk: false,
    lunturOk: false,
    kesesuaianKebutuhanOk: false,

    kebutuhanPcs: order.estimatedQty || 0,
    kebutuhanYardMeter: 0,
    kualitasProdukOk: false,
    catatanAccesories: '',

    lebarMarker: '',
    spesifikasiTinggiLebarOk: false,
    kelengkapanPanelOk: false,
    mirrorKiriKananOk: false,
    catatanPola: '',

    accLengkap: false,
    bahanLengkap: false,
    polaAman: false,
    catatanSusutLuntur: '',
    kekuranganAccesories: '',
    kesiapanKekuranganKapan: '',
    catatanTeknikJahit: '',
    catatanKualitas: '',
    prioritasWarna: '',
    prioritasSize: '',
    prioritasJumlah: '',
    ketidaksesuaianSampleNote: '',
    jalanDiLine: 'Line 1',
    pembagianProsesNote: '',
    prosesFinishingNote: 'Buang Benang -> Pasang Acc -> Steam -> Packing',
    targetOutputPerLine: 0,
    targetOutputPerOperator: 0,
    targetDelivery: order.dueDate || '',

    readyMassProduction: false,
    picLapangan: 'SPV Produksi & PPIC',
  };
}
