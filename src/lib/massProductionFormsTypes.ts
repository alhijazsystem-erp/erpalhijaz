import { GarmentSopOrder } from './garmentSopTypes';

export type MassProductionFormId =
  | 'f01_ceklist_persiapan'
  | 'f02_perjanjian_cmt'
  | 'f03_color_sample'
  | 'f04_pengujian_kain'
  | 'f05_layout_progres'
  | 'f06_activity_list'
  | 'f07_checklist_panel'
  | 'f08_spesifikasi_grading'
  | 'f09_progresif_cutting'
  | 'f10_recap_cutting'
  | 'f11_target_per_jam'
  | 'f12_kebutuhan_accessories'
  | 'f13_loading_accessories'
  | 'f14_qc_perbaikan';

export const MASS_PRODUCTION_FORM_META: Array<{
  id: MassProductionFormId;
  code: string;
  title: string;
  group: 'PRA_PRODUKSI' | 'CUTTING_SPEC' | 'SEWING_QC';
}> = [
  { id: 'f01_ceklist_persiapan', code: '01', title: 'Ceklist Persiapan', group: 'PRA_PRODUKSI' },
  { id: 'f02_perjanjian_cmt', code: '02', title: 'Perjanjian CMT', group: 'PRA_PRODUKSI' },
  { id: 'f03_color_sample', code: '03', title: 'Color Sample', group: 'PRA_PRODUKSI' },
  { id: 'f04_pengujian_kain', code: '04', title: 'Pengujian Kain', group: 'PRA_PRODUKSI' },
  { id: 'f05_layout_progres', code: '05', title: 'Layout Progres', group: 'CUTTING_SPEC' },
  { id: 'f06_activity_list', code: '06', title: 'Activity List', group: 'CUTTING_SPEC' },
  { id: 'f07_checklist_panel', code: '07', title: 'Checklist Panel', group: 'CUTTING_SPEC' },
  { id: 'f08_spesifikasi_grading', code: '08', title: 'Spesifikasi Ukur', group: 'CUTTING_SPEC' },
  { id: 'f09_progresif_cutting', code: '09', title: 'Progresif Cutting', group: 'CUTTING_SPEC' },
  { id: 'f10_recap_cutting', code: '10', title: 'Recap Cutting', group: 'CUTTING_SPEC' },
  { id: 'f11_target_per_jam', code: '11', title: 'Target Per Jam', group: 'SEWING_QC' },
  { id: 'f12_kebutuhan_accessories', code: '12', title: 'Kebutuhan Aksesoris', group: 'SEWING_QC' },
  { id: 'f13_loading_accessories', code: '13', title: 'Loading & Control Acc', group: 'SEWING_QC' },
  { id: 'f14_qc_perbaikan', code: '14', title: 'QC Perbaikan / Jam', group: 'SEWING_QC' },
];

export const MP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'] as const;
export type MpSizeKey = (typeof MP_SIZES)[number];

export interface MpChecklistItem {
  id: string;
  no: number;
  category: string;
  item: string;
  description: string;
  checked: boolean;
  notes: string;
  approved: boolean;
}

export interface MpCmtJobRow {
  id: string;
  namaPekerjaan: string;
  brandLabel: string;
  categori: string;
  qty: number;
  harga: number;
  estTurunJob: string;
  dateLine: string;
}

export interface MpCmtDetailCheckRow {
  id: string;
  section: 'Persiapan' | 'Bahan Baku' | 'Proses' | 'Delivery';
  label: string;
  providedBy: 'Buyer' | 'Garment' | '';
}

export interface MpColorSampleCombo {
  comboNo: number;
  slots: Array<{ namaWarna: string; codeBahan: string }>; // 7 Bahan
}

export interface MpFabricTestRow {
  no: number;
  jenisUji: string;
  metode: 'A' | 'B' | 'C' | 'D';
  bahan1: string;
  bahan2: string;
  bahan3: string;
  bahan4: string;
  ket: string;
}

export interface MpLayoutStation {
  stationNo: number;
  leftActual: string;
  leftJam: string;
  leftDay: string;
  rightActual: string;
  rightJam: string;
  rightDay: string;
  alurNote: string;
}

export interface MpActivityRow {
  id: string;
  actCode: string;
  activity: string;
  satuanPengukur: string;
  observasiMenit: number;
  penggunaanMesin: string;
  catetan: string;
}

export interface MpPanelRow {
  id: string;
  panel: string;
  position: string;
  bundels: number;
  jumlah: number;
  checks: Record<MpSizeKey, boolean>;
}

export interface MpSpecSizeCell {
  spek: string;
  pola: string;
  actual: string;
}

export interface MpSpecRow {
  id: string;
  deskripsi: string;
  sizes: Record<MpSizeKey, MpSpecSizeCell>;
}

export interface MpProgressiveCuttingRow {
  id: string;
  namaWarna: string;
  kodeBahan: string;
  yard: number;
  rasio: string;
  jumlahLayer: number;
  hasil: Record<MpSizeKey, number>;
  sisaKain: number;
}

export interface MpRecapCuttingRow {
  id: string;
  namaWarna: string;
  target: Record<MpSizeKey, number>;
  actual: Record<MpSizeKey, number>;
}

export interface MpHourlyTargetRow {
  id: string;
  proses: string;
  namaOperator: string;
  targetPerHari: number;
  targetPerJam: number;
  hours: number[]; // 10 jam: 8,9,10,11,12,14,15,16,17,18
}

export interface MpAccessoryNeedRow {
  id: string;
  namaKelengkapan: string;
  kebutuhan: number;
  actual: number;
  stokGudang: number;
  keterangan: string;
}

export interface MpLoadingControlRow {
  id: string;
  colorSeri: string; // B.1..B.7 or custom
  noUrut: number;
  bundelSize: string;
  qty: number;
  accChecks: boolean[]; // 8 accessory columns
}

export interface MpQcReworkRow {
  id: string;
  operator: string;
  keterangan: string;
  hours: number[]; // 9 jam: 08..12, 14..17
}

export interface MassProductionDossier {
  orderId: string;
  updatedAt: string;
  verifiedForms?: MassProductionFormId[];
  // Shared header defaults
  namaArtikel: string;
  tanggal: string;
  estQty: number;
  dateline: string;
  buyer: string;
  brand: string;
  categori: string;
  pic: string;

  // F01: Ceklist Persiapan
  f01Rows: MpChecklistItem[];

  // F02: Form Perjanjian Pekerjaan CMT
  f02: {
    factoryBuyer: string;
    phone: string;
    alamat: string;
    kotaTanggal: string;
    jobs: MpCmtJobRow[];
    rejectJadiHarga: number;
    rejectJadiInstruksi: string;
    rejectTidakJadiHarga: number;
    rejectTidakJadiInstruksi: string;
    sistemPembayaran: string;
    instruksiKhususUmum: string;
    details: MpCmtDetailCheckRow[];
    sectionNotes: Record<'Persiapan' | 'Bahan Baku' | 'Proses' | 'Delivery', string>;
  };

  // F03: Color Sample
  f03Combos: MpColorSampleCombo[];

  // F04: Laporan Pengujian Kain
  f04: {
    tanggal: string;
    namaPemeriksa: string;
    supplier: string;
    bahanNames: [string, string, string, string];
    tests: MpFabricTestRow[];
    kesimpulan: string;
  };

  // F05: Layout Perencanaan Progres Baru
  f05: {
    target: string;
    line: string;
    namaProduk: string;
    menpower: {
      sewing: number;
      helper: number;
      spvKaru: number;
      qc: number;
      buangBenang: number;
      pasangAccesories: number;
      steam: number;
      packing: number;
    };
    machines: string[];
    qcLeftNote: string;
    qcRightNote: string;
    stations: MpLayoutStation[];
  };

  // F06: Activity List
  f06Rows: MpActivityRow[];

  // F07: Checklist Panel
  f07: {
    tanggal: string;
    pic: string;
    patternMaker: string;
    rasio: string;
    bahanNames: [string, string, string, string];
    rows: MpPanelRow[];
  };

  // F08: Spesifikasi Size Pack
  f08: {
    rows: MpSpecRow[];
    catetan: string;
  };

  // F09: Progresif Cutting
  f09: {
    tanggal: string;
    type: string;
    bahan: string;
    rows: MpProgressiveCuttingRow[];
  };

  // F10: Recap Proses Cutting
  f10: {
    rows: MpRecapCuttingRow[];
    catetan: string;
  };

  // F11: Target Per Jam
  f11Rows: MpHourlyTargetRow[];

  // F12: Kebutuhan Kelengkapan & Accessories
  f12: {
    qtyProduksi: number;
    tanggalDiterima: string;
    rows: MpAccessoryNeedRow[];
  };

  // F13: Data Loading & Control Accessories
  f13: {
    accHeaders: string[];
    rows: MpLoadingControlRow[];
  };

  // F14: QC Perbaikan / Jam
  f14: {
    hariTanggal: string;
    namaQc: string;
    rows: MpQcReworkRow[];
  };
}

export function createEmptySizeNumberMap(): Record<MpSizeKey, number> {
  return { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0, '3XL': 0 };
}

export function createEmptySizeBoolMap(): Record<MpSizeKey, boolean> {
  return { XS: false, S: false, M: false, L: false, XL: false, XXL: false, '3XL': false };
}

export function createEmptySpecSizeMap(): Record<MpSizeKey, MpSpecSizeCell> {
  return {
    XS: { spek: '', pola: '', actual: '' },
    S: { spek: '', pola: '', actual: '' },
    M: { spek: '', pola: '', actual: '' },
    L: { spek: '', pola: '', actual: '' },
    XL: { spek: '', pola: '', actual: '' },
    XXL: { spek: '', pola: '', actual: '' },
    '3XL': { spek: '', pola: '', actual: '' },
  };
}

export function createInitialChecklistRows(): MpChecklistItem[] {
  const defs: Array<[number, string, string, string]> = [
    [1, '1. Perhitungan HPP', 'Form Perjanjian Pekerjaan', 'Approval Project'],
    [1, '1. Perhitungan HPP', 'Form Layout Perencanaan / Penggunaan Menpower', 'Pemetaan & Penggunaan Operator serta Mengidentifikasi bottleneck'],
    [1, '1. Perhitungan HPP', 'Menghitung Kalkulator HPP', 'Harga Penawaran'],
    [2, '2. Sample', 'Pola Sample', 'Pola Dasar'],
    [2, '2. Sample', 'Size Pack', 'Spesifikasi Product'],
    [2, '2. Sample', 'Form Activity List / Balancing Proses', 'Observasi Tahapan Proses Sample'],
    [2, '2. Sample', 'Revisi Pola', 'Pola Final'],
    [3, '3. Penjadwalan', 'Antrian Produksi', 'Pencatatan Jadwal di sistem'],
    [4, '4. Cutting', 'Bahan Dasar', 'Kelengkapan dan kesiapan Bahan Baku'],
    [4, '4. Cutting', 'Puring', 'Kelengkapan dan kesiapan Bahan Baku'],
    [4, '4. Cutting', 'Bahan Pendukung', 'Kain Keras, Piping dll'],
    [4, '4. Cutting', 'Form Inspek Kain', 'Actual Yard dan Reject'],
    [4, '4. Cutting', 'Form Pengujian Kain', 'Susut, Luntur & Boing'],
    [4, '4. Cutting', 'Form Color Seri', 'Combo seri warna'],
    [4, '4. Cutting', 'Pola Grading', 'Full Size'],
    [4, '4. Cutting', 'Form Panel Grading', 'Kelengkapan Panel produk'],
    [4, '4. Cutting', 'Form Spesifikasi Grading', 'Panjang, Lebar dan Lingkar Produk'],
    [4, '4. Cutting', 'Target Produksi', 'Acuan Produksi'],
    [4, '4. Cutting', 'Biaya Cutting', 'Per Pcs'],
    [5, '5. Optimalisasi Proses', 'Meeting Pematangan', 'SPV Line, SPV QC, Manager Produksi, Sales, PIC Persiapan, Owner & PPIC'],
    [6, '6. Sewing', 'Form Accessories', 'Kelengkapan dan kesiapan accessories Brand'],
    [6, '6. Sewing', 'Bahan Penunjang', 'Benang Jahit & Obras, Resleting, Kain Keras dll'],
    [6, '6. Sewing', 'Cutting', 'Kelengkapan Hasil cutting B.1, B.2, B.3 dll'],
    [6, '6. Sewing', 'Form Bordir / Sablon', 'Kesiapan produksi'],
    [6, '6. Sewing', 'Finalisasi Sample & Catatan Detail', 'Note Kritikal Detail Proses'],
  ];

  return defs.map(([no, category, item, description], idx) => ({
    id: `f01-${idx + 1}`,
    no,
    category,
    item,
    description,
    checked: false,
    notes: '',
    approved: false,
  }));
}

export function createInitialMassProductionDossier(order?: GarmentSopOrder | null): MassProductionDossier {
  const today = new Date().toISOString().slice(0, 10);
  const namaArtikel = order?.productName || 'Artikel Produksi Massal';
  const buyer = order?.buyerName || '';
  const estQty = order?.estimatedQty || 500;
  const dateline = order?.dueDate || today;

  return {
    orderId: order?.id || 'default',
    updatedAt: new Date().toISOString(),
    namaArtikel,
    tanggal: today,
    estQty,
    dateline,
    buyer,
    brand: buyer,
    categori: order?.businessModel || 'CMT',
    pic: 'PPIC & SPV Produksi',

    f01Rows: createInitialChecklistRows(),

    f02: {
      factoryBuyer: buyer,
      phone: '',
      alamat: '',
      kotaTanggal: `Cianjur, ${today}`,
      jobs: [
        {
          id: 'job-1',
          namaPekerjaan: namaArtikel,
          brandLabel: buyer,
          categori: order?.businessModel || 'CMT',
          qty: estQty,
          harga: order?.negotiatedPricePerPcs || 0,
          estTurunJob: today,
          dateLine: dateline,
        },
      ],
      rejectJadiHarga: 0,
      rejectJadiInstruksi: 'Potong / perbaikan sesuai kesepakatan',
      rejectTidakJadiHarga: 0,
      rejectTidakJadiInstruksi: 'Pengembalian atau penggantian bahan',
      sistemPembayaran: 'DP 50% saat turun job, Pelunasan 50% sebelum kirim',
      instruksiKhususUmum: '',
      details: [
        { id: 'd-1', section: 'Persiapan', label: 'Sample disediakan oleh', providedBy: 'Garment' },
        { id: 'd-2', section: 'Persiapan', label: 'Patrun disediakan oleh', providedBy: 'Garment' },
        { id: 'd-3', section: 'Persiapan', label: 'Spesifikasi ukuran disediakan oleh', providedBy: 'Buyer' },
        { id: 'd-4', section: 'Bahan Baku', label: 'Kain disediakan oleh', providedBy: order?.businessModel === 'CMT' ? 'Buyer' : 'Garment' },
        { id: 'd-5', section: 'Bahan Baku', label: 'Benang jahit disediakan oleh', providedBy: 'Garment' },
        { id: 'd-6', section: 'Bahan Baku', label: 'Resleting disediakan oleh', providedBy: order?.businessModel === 'CMT' ? 'Buyer' : 'Garment' },
        { id: 'd-7', section: 'Bahan Baku', label: 'Kain keras / kapas / vislin disediakan oleh', providedBy: 'Garment' },
        { id: 'd-8', section: 'Bahan Baku', label: 'Kancing disediakan oleh', providedBy: order?.businessModel === 'CMT' ? 'Buyer' : 'Garment' },
        { id: 'd-9', section: 'Bahan Baku', label: 'Label disediakan oleh', providedBy: 'Buyer' },
        { id: 'd-10', section: 'Bahan Baku', label: 'Size label disediakan oleh', providedBy: 'Buyer' },
        { id: 'd-11', section: 'Bahan Baku', label: 'Hangtag disediakan oleh', providedBy: 'Buyer' },
        { id: 'd-12', section: 'Bahan Baku', label: 'Tali hangtag disediakan oleh', providedBy: 'Buyer' },
        { id: 'd-13', section: 'Bahan Baku', label: 'Polybag / plastik disediakan oleh', providedBy: 'Garment' },
        { id: 'd-14', section: 'Proses', label: 'Cutting bahan dilakukan oleh', providedBy: 'Garment' },
        { id: 'd-15', section: 'Proses', label: 'Buang benang dilakukan oleh', providedBy: 'Garment' },
        { id: 'd-16', section: 'Proses', label: 'Finishing (Licin, Packing, pasang tag) dilakukan oleh', providedBy: 'Garment' },
        { id: 'd-17', section: 'Delivery', label: 'Pengiriman bahan baku dilakukan oleh', providedBy: 'Buyer' },
        { id: 'd-18', section: 'Delivery', label: 'Pengiriman produk jadi dilakukan oleh', providedBy: 'Garment' },
      ],
      sectionNotes: {
        Persiapan: '',
        'Bahan Baku': '',
        Proses: '',
        Delivery: '',
      },
    },

    f03Combos: Array.from({ length: 7 }, (_, i) => ({
      comboNo: i + 1,
      slots: Array.from({ length: 7 }, () => ({ namaWarna: '', codeBahan: '' })),
    })),

    f04: {
      tanggal: today,
      namaPemeriksa: 'Tim QC & Cutting',
      supplier: '',
      bahanNames: ['', '', '', ''],
      tests: [
        { no: 1, jenisUji: 'Lebar Kain (Area Bersih Marker)', metode: 'A', bahan1: '', bahan2: '', bahan3: '', bahan4: '', ket: '' },
        { no: 2, jenisUji: 'Susut Kain (Cuci 30 mnt + Setrika)', metode: 'B', bahan1: '', bahan2: '', bahan3: '', bahan4: '', ket: '' },
        { no: 3, jenisUji: 'Boing / Serat Miring (20x148 cm)', metode: 'C', bahan1: '', bahan2: '', bahan3: '', bahan4: '', ket: '' },
        { no: 4, jenisUji: 'Keseragaman / Shading / Beda Lot', metode: 'D', bahan1: '', bahan2: '', bahan3: '', bahan4: '', ket: '' },
      ],
      kesimpulan: '',
    },

    f05: {
      target: String(order?.estTargetPerDay || 150),
      line: 'Line A',
      namaProduk: namaArtikel,
      menpower: {
        sewing: order?.estManPower || 8,
        helper: 2,
        spvKaru: 1,
        qc: 2,
        buangBenang: 1,
        pasangAccesories: 1,
        steam: 1,
        packing: 1,
      },
      machines: ['Jarum 1 (Single Needle)', 'Obras Benang 4', 'Obras Benang 5', 'Kam / Overdeck', 'Bartack / Kansai', 'Lubang & Pasang Kancing', 'Setrika Steam Boiler', 'Mesin Potong Tegak'],
      qcLeftNote: 'QC Inline',
      qcRightNote: 'QC Endline',
      stations: Array.from({ length: 18 }, (_, i) => ({
        stationNo: 18 - i,
        leftActual: '',
        leftJam: '',
        leftDay: '',
        rightActual: '',
        rightJam: '',
        rightDay: '',
        alurNote: `Meja ${18 - i}`,
      })),
    },

    f06Rows: [
      { id: 'mpact-1', actCode: 'ACT-01', activity: 'Jahit Bahu & Pasang Lengan', satuanPengukur: 'Menit/Pcs', observasiMenit: 1.2, penggunaanMesin: 'Jarum 1 + Obras 4', catetan: '' },
      { id: 'mpact-2', actCode: 'ACT-02', activity: 'Jahit Samping Badan & Obras', satuanPengukur: 'Menit/Pcs', observasiMenit: 1.5, penggunaanMesin: 'Obras Benang 4', catetan: '' },
      { id: 'mpact-3', actCode: 'ACT-03', activity: 'Pasang Kerah / Manset & Stik', satuanPengukur: 'Menit/Pcs', observasiMenit: 2.0, penggunaanMesin: 'Jarum 1 (Single Needle)', catetan: '' },
    ],

    f07: {
      tanggal: today,
      pic: 'Pattern Maker & Cutting',
      patternMaker: '',
      rasio: 'S:M:L:XL = 1:2:2:1',
      bahanNames: ['', '', '', ''],
      rows: [
        { id: 'pnl-1', panel: 'Badan Depan', position: 'Depan', bundels: 0, jumlah: 0, checks: createEmptySizeBoolMap() },
        { id: 'pnl-2', panel: 'Badan Belakang', position: 'Belakang', bundels: 0, jumlah: 0, checks: createEmptySizeBoolMap() },
        { id: 'pnl-3', panel: 'Lengan Kiri & Kanan', position: 'Tangan', bundels: 0, jumlah: 0, checks: createEmptySizeBoolMap() },
        { id: 'pnl-4', panel: 'Kerah / Bis Leher', position: 'Atas', bundels: 0, jumlah: 0, checks: createEmptySizeBoolMap() },
      ],
    },

    f08: {
      rows: [
        { id: 'spc-1', deskripsi: 'Lebar Dada (1/2 Chest)', sizes: createEmptySpecSizeMap() },
        { id: 'spc-2', deskripsi: 'Panjang Badan (Body Length)', sizes: createEmptySpecSizeMap() },
        { id: 'spc-3', deskripsi: 'Lebar Bahu (Shoulder)', sizes: createEmptySpecSizeMap() },
        { id: 'spc-4', deskripsi: 'Panjang Lengan (Sleeve)', sizes: createEmptySpecSizeMap() },
        { id: 'spc-5', deskripsi: 'Lingkar Leher / Kerah', sizes: createEmptySpecSizeMap() },
      ],
      catetan: '',
    },

    f09: {
      tanggal: today,
      type: namaArtikel,
      bahan: '',
      rows: [
        { id: 'cut-1', namaWarna: 'Warna Utama', kodeBahan: '', yard: 0, rasio: '1:2:2:1', jumlahLayer: 0, hasil: createEmptySizeNumberMap(), sisaKain: 0 },
      ],
    },

    f10: {
      rows: [
        { id: 'rec-1', namaWarna: 'Warna Utama', target: createEmptySizeNumberMap(), actual: createEmptySizeNumberMap() },
      ],
      catetan: '',
    },

    f11Rows: [
      { id: 'tpj-1', proses: 'Pasang Bahu & Kerah', namaOperator: '', targetPerHari: 240, targetPerJam: 24, hours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      { id: 'tpj-2', proses: 'Obras Samping & Lengan', namaOperator: '', targetPerHari: 240, targetPerJam: 24, hours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    ],

    f12: {
      qtyProduksi: estQty,
      tanggalDiterima: today,
      rows: [
        { id: 'acc-1', namaKelengkapan: 'Label Brand Utama', kebutuhan: estQty, actual: 0, stokGudang: 0, keterangan: '' },
        { id: 'acc-2', namaKelengkapan: 'Size Label (XS-3XL)', kebutuhan: estQty, actual: 0, stokGudang: 0, keterangan: '' },
        { id: 'acc-3', namaKelengkapan: 'Polybag / Plastik Packing', kebutuhan: estQty, actual: 0, stokGudang: 0, keterangan: '' },
        { id: 'acc-4', namaKelengkapan: 'Kancing / Resleting', kebutuhan: estQty, actual: 0, stokGudang: 0, keterangan: '' },
      ],
    },

    f13: {
      accHeaders: ['Label', 'Size', 'Care', 'Kancing', 'Zipper', 'Hangtag', 'Plastik', 'Benang'],
      rows: ['B.1', 'B.2', 'B.3', 'B.4'].map((code, idx) => ({
        id: `ld-${idx + 1}`,
        colorSeri: code,
        noUrut: idx + 1,
        bundelSize: 'M',
        qty: 0,
        accChecks: [false, false, false, false, false, false, false, false],
      })),
    },

    f14: {
      hariTanggal: today,
      namaQc: 'SPV QC Line',
      rows: [
        { id: 'qcr-1', operator: '', keterangan: 'Loncat Jahitan / Benang Kendor', hours: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      ],
    },
  };
}
