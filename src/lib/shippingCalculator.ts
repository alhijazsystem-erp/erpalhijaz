import { CourierOption, ShippingPaymentMethod, MemberSizeItem } from './types';
import { sortMemberRoster } from './utils';

export const COURIER_OPTIONS: CourierOption[] = [
  'J&T Express',
  'JNE',
  'J&T Cargo',
  'SiCepat',
  'Lalamove',
  'GoSend',
  'Travel',
  'Ambil ke Kantor'
];

/**
 * Formula Estimasi Berat Barang:
 * - Kategori Ringan: Kaos (Oblong, Oversize, Boxy), Jersey (Atasan, Stelan, Basket), Rompi
 *   Aturan: 4 pcs = 1 kg (0.25 kg / pcs)
 * - Kategori Berat: Jaket (Varsity, Bomber, dll.), Kemeja PDH/PDL, Jas Almamater, JASKET, Stelan Olahraga (SD/SMP/SMA), Hoodie, Sweater
 *   Aturan: 3 pcs = 1 kg (0.333 kg / pcs)
 */
export function calculateEstimatedWeight(productType: string, totalQty: number): {
  weightKg: number;
  weightPerPcs: number;
  isHeavy: boolean;
  categoryLabel: string;
} {
  if (totalQty <= 0) {
    return { weightKg: 0, weightPerPcs: 0.25, isHeavy: false, categoryLabel: 'Ringan (4 pcs = 1 kg)' };
  }

  const pLower = (productType || '').toLowerCase();
  const isLight = /kaos|jersey|rompi/.test(pLower);
  const isHeavy = !isLight; // Default ke heavy jika jaket, kemeja, jas, stelan, hoodie, sweater, opsi sendiri

  if (isLight) {
    // 4 pcs = 1 kg
    const rawKg = totalQty * 0.25;
    const weightKg = Math.max(1, Math.round(rawKg * 10) / 10);
    return {
      weightKg,
      weightPerPcs: 0.25,
      isHeavy: false,
      categoryLabel: 'Ringan (4 pcs = 1 kg)',
    };
  } else {
    // 3 pcs = 1 kg
    const rawKg = totalQty / 3;
    const weightKg = Math.max(1, Math.round(rawKg * 10) / 10);
    return {
      weightKg,
      weightPerPcs: 0.333,
      isHeavy: true,
      categoryLabel: 'Berat (3 pcs = 1 kg)',
    };
  }
}

export interface RegionShippingRate {
  id: string;
  name: string;
  rates: {
    [key in CourierOption]?: {
      ratePerKg: number;
      minKg?: number;
      flatRate?: number;
      etd: string;
      notes?: string;
    };
  };
}

export const INDONESIA_SHIPPING_REGIONS: RegionShippingRate[] = [
  {
    id: 'BANDUNG_RAYA',
    name: 'Bandung Raya & Sekitarnya (Lokal Workshop)',
    rates: {
      'J&T Express': { ratePerKg: 9000, etd: '1 Hari' },
      'JNE': { ratePerKg: 9000, etd: '1 Hari' },
      'SiCepat': { ratePerKg: 9000, etd: '1 Hari' },
      'J&T Cargo': { ratePerKg: 2500, minKg: 10, etd: '1-2 Hari', notes: 'Hemat partai besar (min 10 kg)' },
      'Lalamove': { ratePerKg: 0, flatRate: 35000, etd: 'Same Day (Instan Motor/Mobil)' },
      'GoSend': { ratePerKg: 0, flatRate: 25000, etd: 'Instan 2 Jam' },
      'Travel': { ratePerKg: 0, flatRate: 30000, etd: 'Pool to Pool' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri ke Workshop Cigending' },
    }
  },
  {
    id: 'JABODETABEK',
    name: 'Jabodetabek & Banten (Jakarta, Bogor, Depok, Tangerang, Bekasi)',
    rates: {
      'J&T Express': { ratePerKg: 11000, etd: '1-2 Hari' },
      'JNE': { ratePerKg: 11000, etd: '1-2 Hari' },
      'SiCepat': { ratePerKg: 10000, etd: '1-2 Hari' },
      'J&T Cargo': { ratePerKg: 3000, minKg: 10, etd: '2-3 Hari', notes: 'Kargo partai besar' },
      'Lalamove': { ratePerKg: 0, flatRate: 150000, etd: 'Same Day Antar Kota' },
      'Travel': { ratePerKg: 0, flatRate: 50000, etd: '1 Hari (Pool Travel)' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'JAWA_BARAT_LUAR',
    name: 'Jawa Barat (Cirebon, Tasik, Garut, Sukabumi, Karawang, Subang)',
    rates: {
      'J&T Express': { ratePerKg: 11000, etd: '1-2 Hari' },
      'JNE': { ratePerKg: 12000, etd: '1-2 Hari' },
      'SiCepat': { ratePerKg: 11000, etd: '1-2 Hari' },
      'J&T Cargo': { ratePerKg: 3000, minKg: 10, etd: '2-3 Hari' },
      'Travel': { ratePerKg: 0, flatRate: 45000, etd: '1 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'JAWA_TENGAH_DIY',
    name: 'Jawa Tengah & D.I. Yogyakarta (Semarang, Solo, Jogja, Purwokerto)',
    rates: {
      'J&T Express': { ratePerKg: 16000, etd: '2-3 Hari' },
      'JNE': { ratePerKg: 17000, etd: '2-3 Hari' },
      'SiCepat': { ratePerKg: 16000, etd: '2-3 Hari' },
      'J&T Cargo': { ratePerKg: 4000, minKg: 10, etd: '3-4 Hari' },
      'Travel': { ratePerKg: 0, flatRate: 85000, etd: 'Pool to Pool 1 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'JAWA_TIMUR',
    name: 'Jawa Timur & Madura (Surabaya, Malang, Kediri, Jember, Banyuwangi)',
    rates: {
      'J&T Express': { ratePerKg: 19000, etd: '2-3 Hari' },
      'JNE': { ratePerKg: 20000, etd: '2-3 Hari' },
      'SiCepat': { ratePerKg: 19000, etd: '2-3 Hari' },
      'J&T Cargo': { ratePerKg: 4500, minKg: 10, etd: '3-5 Hari' },
      'Travel': { ratePerKg: 0, flatRate: 110000, etd: 'Pool Travel' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'BALI_NUSA_TENGGARA',
    name: 'Bali & Nusa Tenggara (Denpasar, Mataram, Kupang, Labuan Bajo)',
    rates: {
      'J&T Express': { ratePerKg: 26000, etd: '3-4 Hari' },
      'JNE': { ratePerKg: 27000, etd: '3-4 Hari' },
      'SiCepat': { ratePerKg: 26000, etd: '3-4 Hari' },
      'J&T Cargo': { ratePerKg: 6000, minKg: 10, etd: '4-6 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'SUMATERA_SELATAN',
    name: 'Sumatera Bagian Selatan (Lampung, Palembang, Bengkulu, Jambi, Bangka)',
    rates: {
      'J&T Express': { ratePerKg: 24000, etd: '3-4 Hari' },
      'JNE': { ratePerKg: 25000, etd: '3-4 Hari' },
      'SiCepat': { ratePerKg: 24000, etd: '3-4 Hari' },
      'J&T Cargo': { ratePerKg: 5500, minKg: 10, etd: '4-6 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'SUMATERA_UTARA',
    name: 'Sumatera Bagian Utara (Medan, Padang, Pekanbaru, Batam, Aceh)',
    rates: {
      'J&T Express': { ratePerKg: 34000, etd: '3-5 Hari' },
      'JNE': { ratePerKg: 36000, etd: '3-5 Hari' },
      'SiCepat': { ratePerKg: 35000, etd: '3-5 Hari' },
      'J&T Cargo': { ratePerKg: 7500, minKg: 10, etd: '5-7 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'KALIMANTAN',
    name: 'Kalimantan (Pontianak, Banjarmasin, Balikpapan, Samarinda, Tarakan)',
    rates: {
      'J&T Express': { ratePerKg: 38000, etd: '3-5 Hari' },
      'JNE': { ratePerKg: 40000, etd: '3-5 Hari' },
      'SiCepat': { ratePerKg: 38000, etd: '3-5 Hari' },
      'J&T Cargo': { ratePerKg: 8500, minKg: 10, etd: '5-8 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'SULAWESI',
    name: 'Sulawesi (Makassar, Manado, Palu, Kendari, Gorontalo, Mamuju)',
    rates: {
      'J&T Express': { ratePerKg: 42000, etd: '3-5 Hari' },
      'JNE': { ratePerKg: 44000, etd: '3-5 Hari' },
      'SiCepat': { ratePerKg: 42000, etd: '3-5 Hari' },
      'J&T Cargo': { ratePerKg: 9500, minKg: 10, etd: '6-9 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
  {
    id: 'MALUKU_PAPUA',
    name: 'Maluku & Papua (Ambon, Ternate, Jayapura, Sorong, Merauke, Timika)',
    rates: {
      'J&T Express': { ratePerKg: 68000, etd: '5-7 Hari' },
      'JNE': { ratePerKg: 72000, etd: '5-7 Hari' },
      'SiCepat': { ratePerKg: 70000, etd: '5-7 Hari' },
      'J&T Cargo': { ratePerKg: 16000, minKg: 10, etd: '8-14 Hari' },
      'Ambil ke Kantor': { ratePerKg: 0, flatRate: 0, etd: 'Ambil Sendiri' },
    }
  },
];

export function calculateShippingCost(
  courier: CourierOption,
  regionId: string,
  weightKg: number
): {
  totalCost: number;
  ratePerKg: number;
  chargeableKg: number;
  etd: string;
  notes?: string;
} {
  if (courier === 'Ambil ke Kantor') {
    return {
      totalCost: 0,
      ratePerKg: 0,
      chargeableKg: 0,
      etd: 'Langsung Ambil ke Workshop Cigending',
      notes: 'Bebas ongkos kirim (Rp 0)'
    };
  }

  const region = INDONESIA_SHIPPING_REGIONS.find((r) => r.id === regionId) || INDONESIA_SHIPPING_REGIONS[0];
  const courierRate = region.rates[courier];

  if (!courierRate) {
    // Default fallback jika ekspedisi belum ada tarif spesifik di region tersebut
    const fallbackRate = 18000;
    const chargeable = Math.max(1, Math.ceil(weightKg));
    return {
      totalCost: chargeable * fallbackRate,
      ratePerKg: fallbackRate,
      chargeableKg: chargeable,
      etd: '2-4 Hari',
      notes: 'Tarif estimasi standar ekspedisi'
    };
  }

  if (courierRate.flatRate !== undefined) {
    return {
      totalCost: courierRate.flatRate,
      ratePerKg: 0,
      chargeableKg: weightKg,
      etd: courierRate.etd,
      notes: courierRate.notes || 'Tarif flat per pengiriman'
    };
  }

  const minKg = courierRate.minKg || 1;
  const chargeable = Math.max(minKg, Math.ceil(weightKg));
  const totalCost = chargeable * courierRate.ratePerKg;

  return {
    totalCost,
    ratePerKg: courierRate.ratePerKg,
    chargeableKg: chargeable,
    etd: courierRate.etd,
    notes: courierRate.notes
  };
}

/**
 * -------------------------------------------------------------
 * TEMPLATE & PARSER EXCEL DATA NAMA & UKURAN (9 KOLOM TERPISAH)
 * Format Kolom:
 * A: NO | B: NAMA | C: UKURAN | D: JABATAN | E: NIM | F: CATATAN | G: L/P | H: TANGAN PENDEK/PANJANG | I: KETERANGAN
 * -------------------------------------------------------------
 */

export function generateBlankRosterExcelHtml(): string {
  const rows = [];
  const sampleData = [
    { no: 1, nama: 'Ahmad Fauzi', ukuran: 'L', jabatan: 'Ketua Panitia', nim: '12022001', catatan: 'Bordir Nama di Dada Kanan', lengan: 'Panjang', ket: 'Ukuran Pas' },
    { no: 2, nama: 'Siti Nurhaliza', ukuran: 'M', jabatan: 'Sekretaris', nim: '12022002', catatan: 'Lengan Panjang Pakai Manset', lengan: 'Panjang', ket: 'Tanpa Furing' },
    { no: 3, nama: 'Budi Santoso', ukuran: 'XL', jabatan: 'Bendahara', nim: '12022003', catatan: 'Badan Agak Lebar', lengan: 'Pendek', ket: '-' },
    { no: 4, nama: 'Rina Wulandari', ukuran: 'S', jabatan: 'Sie Acara', nim: '12022004', catatan: 'Kancing Tertutup', lengan: 'Panjang', ket: '-' },
    { no: 5, nama: 'Doni Kurniawan', ukuran: 'XXL', jabatan: 'Sie Perlengkapan', nim: '12022005', catatan: 'Tambah Panjang Badan +3cm', lengan: 'Pendek', ket: 'Big Size' },
  ];

  for (let i = 1; i <= 24; i++) {
    const s = sampleData.find(d => d.no === i);
    if (s) {
      rows.push(`<tr>
        <td style="border: 1pt solid #000000; text-align: center; font-weight: bold; background-color: #f8fafc;">${s.no}</td>
        <td style="border: 1pt solid #000000;">${s.nama}</td>
        <td style="border: 1pt solid #000000; text-align: center; font-weight: bold; color: #4338ca;">${s.ukuran}</td>
        <td style="border: 1pt solid #000000;">${s.jabatan}</td>
        <td style="border: 1pt solid #000000; text-align: center;">${s.nim}</td>
        <td style="border: 1pt solid #000000;">${s.catatan}</td>
        <td style="border: 1pt solid #000000;">${s.lengan}</td>
        <td style="border: 1pt solid #000000;">${s.ket}</td>
      </tr>`);
    } else {
      rows.push(`<tr>
        <td style="border: 1pt solid #000000; text-align: center; font-weight: bold; background-color: #f8fafc;">${i}</td>
        <td style="border: 1pt solid #000000;"></td>
        <td style="border: 1pt solid #000000; text-align: center;"></td>
        <td style="border: 1pt solid #000000;"></td>
        <td style="border: 1pt solid #000000; text-align: center;"></td>
        <td style="border: 1pt solid #000000;"></td>
        <td style="border: 1pt solid #000000;"></td>
        <td style="border: 1pt solid #000000;"></td>
      </tr>`);
    }
  }

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>FORMAT_UKURAN_SERAGAM</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    table {
      border-collapse: collapse;
      width: 100%;
      font-family: Calibri, 'Segoe UI', Arial, sans-serif;
      font-size: 10pt;
    }
    th, td {
      border: 1pt solid #000000;
      padding: 5pt 7pt;
      vertical-align: middle;
    }
    .title-row {
      background-color: #0f172a;
      color: #ffffff;
      font-size: 11pt;
      font-weight: bold;
      text-align: center;
      height: 32pt;
      border: 1pt solid #000000;
    }
    .sub-row {
      background-color: #334155;
      color: #f8fafc;
      font-size: 8.5pt;
      font-weight: bold;
      text-align: center;
      height: 18pt;
      border: 1pt solid #000000;
    }
    .header-col {
      background-color: #e2e8f0;
      color: #0f172a;
      font-size: 9pt;
      font-weight: bold;
      text-align: center;
      border: 1pt solid #000000;
      height: 25pt;
    }
  </style>
</head>
<body>
  <table border="1" style="border-collapse: collapse; border: 1pt solid #000000;">
    <thead>
      <tr>
        <th colspan="8" class="title-row" style="border: 1pt solid #000000; background-color: #0f172a; color: #ffffff; text-align: center; font-size: 11pt; font-weight: bold; height: 32pt;">
          FORMAT DATA NAMA DAN UKURAN PEMESANAN SERAGAM DI AL HIJAZ GARMENT DARI PERUSAHAAN/INTANSI
        </th>
      </tr>
      <tr>
        <th colspan="8" class="sub-row" style="border: 1pt solid #000000; background-color: #334155; color: #f8fafc; text-align: center; font-size: 8.5pt; font-weight: bold; height: 18pt;">
          AL HIJAZ GARMENT &bull; Konveksi & Manufaktur Pakaian Custom Standar Distro &bull; Kontak CS: 0831-7310-3143 / 0821-2563-3154
        </th>
      </tr>
      <tr>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 35pt;">NO</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 150pt;">NAMA LENGKAP</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 120pt;">UKURAN (S/M/L/XL/XXL/3XL/4XL)</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 110pt;">JABATAN / DIVISI</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 95pt;">NIM / NIP / ID ANGGOTA</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 160pt;">CATATAN KHUSUS (BORDIR NAMA / REQUEST)</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 95pt;">LENGAN (PENDEK/PANJANG)</th>
        <th class="header-col" style="border: 1pt solid #000000; background-color: #e2e8f0; width: 110pt;">KETERANGAN TAMBAHAN</th>
      </tr>
    </thead>
    <tbody>
      ${rows.join('\n      ')}
    </tbody>
  </table>
</body>
</html>`;
}

/**
 * Unduh File Template Data Nama & Ukuran (.XLS / Excel)
 * Menggunakan border solid di seluruh sel (All Borders) dan Judul resmi di bagian atas.
 * Natively dibuka dengan sempurna di Microsoft Excel, WPS Office (PC & Tablet), serta Google Sheets.
 */
export function generateBlankRosterCsv(): string {
  const title = 'FORMAT DATA NAMA DAN UKURAN PEMESANAN SERAGAM DI AL HIJAZ GARMENT DARI PERUSAHAAN/INTANSI';
  const subtitle = 'AL HIJAZ GARMENT - Kontak CS: 0831-7310-3143 / 0821-2563-3154';
  const headers = ['NO', 'NAMA LENGKAP', 'UKURAN (S/M/L/XL/XXL/3XL/4XL)', 'JABATAN / DIVISI', 'NIM / NIP / ID ANGGOTA', 'CATATAN KHUSUS (BORDIR NAMA / REQUEST)', 'LENGAN (PENDEK/PANJANG)', 'KETERANGAN TAMBAHAN'];
  
  const sampleRows: string[][] = [
    ['1', 'Ahmad Fauzi', 'L', 'Ketua Panitia', '12022001', 'Bordir Nama di Dada Kanan', 'Panjang', 'Ukuran Pas'],
    ['2', 'Siti Nurhaliza', 'M', 'Sekretaris', '12022002', 'Lengan Panjang Pakai Manset', 'Panjang', 'Tanpa Furing'],
    ['3', 'Budi Santoso', 'XL', 'Bendahara', '12022003', 'Badan Agak Lebar', 'Pendek', '-'],
    ['4', 'Rina Wulandari', 'S', 'Sie Acara', '12022004', 'Kancing Tertutup', 'Panjang', '-'],
    ['5', 'Doni Kurniawan', 'XXL', 'Sie Perlengkapan', '12022005', 'Tambah Panjang Badan +3cm', 'Pendek', 'Big Size'],
  ];

  for (let i = 6; i <= 24; i++) {
    sampleRows.push([i.toString(), '', '', '', '', '', '', '']);
  }

  return [
    `"${title}"`,
    `"${subtitle}"`,
    headers.join(','),
    ...sampleRows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
  ].join('\r\n');
}

export function downloadRosterTemplateExcel() {
  if (typeof window === 'undefined') return;

  try {
    // Unduh instan (0ms) menggunakan Blob HTML-Excel resmi dengan all borders & kop CV AL HIJAZ GARMENT INDONESIA
    const htmlContent = generateBlankRosterExcelHtml();
    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'FORMAT_DATA_NAMA_UKURAN_SERAGAM_ARMEY_CUSTOM.xls';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (err) {
    // Fallback ke API server jika ada kendala pembuatan blob lokal
    try {
      const link = document.createElement('a');
      link.href = '/api/download/format-roster-excel';
      link.download = 'FORMAT_DATA_NAMA_UKURAN_SERAGAM_ARMEY_CUSTOM.xls';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      window.open('/api/download/format-roster-excel', '_blank');
    }
  }
}

export function downloadRosterTemplateCsv() {
  if (typeof window === 'undefined') return;

  const content = generateBlankRosterCsv();
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'FORMAT_DATA_NAMA_UKURAN_SERAGAM_ARMEY_CUSTOM.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
/**
 * Parser Cerdas Baris Matriks (Array 2D):
 * Otomatis mendeteksi kolom Nama, Ukuran, No, Jabatan, NIM, Gender, Lengan, Catatan Bordir
 * Bekerja fleksibel untuk file XLSX, XLS, CSV, TSV maupun tabel paste.
 */
export function parseRosterFromMatrix(rows: any[][]): MemberSizeItem[] {
  if (!rows || rows.length === 0) return [];

  const VALID_SIZE_TOKENS = ['S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', 'XXXL', '4XL', 'XXXXL', '5XL', 'XXXXXL', '6XL', 'XXXXXXL', '7XL', 'XXXXXXXL', 'ALL SIZE', 'XS', 'JUMBO'];

  const normalizeHeader = (val: any) => String(val || '').trim().toLowerCase();

  let colNo = -1;
  let colName = -1;
  let colSize = -1;
  let colRole = -1;
  let colNim = -1;
  let colNotes = -1;
  let colGender = -1;
  let colSleeve = -1;
  let colRemarks = -1;

  let headerRowIndex = -1;

  // 1. Scan hingga 10 baris pertama untuk mendeteksi baris header
  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    let hasNameKeyword = false;
    let hasSizeKeyword = false;

    for (let c = 0; c < row.length; c++) {
      const h = normalizeHeader(row[c]);
      if (h.includes('nama') && !h.includes('bordir nama') && !h.includes('format')) {
        hasNameKeyword = true;
      }
      if (h.includes('ukuran') || h === 'size' || h === 'sz') {
        hasSizeKeyword = true;
      }
    }

    if (hasNameKeyword || hasSizeKeyword) {
      headerRowIndex = r;
      // Map kolom berdasarkan nama header
      for (let c = 0; c < row.length; c++) {
        const h = normalizeHeader(row[c]);
        if (!h) continue;

        if (colName === -1 && (h.includes('nama') || h === 'name' || h.includes('anggota')) && !h.includes('bordir nama')) {
          colName = c;
        } else if (colSize === -1 && (h.includes('ukuran') || h === 'size' || h === 'sz')) {
          colSize = c;
        } else if (colNo === -1 && (h === 'no' || h === 'no.' || h === 'nomor' || h === 'urut')) {
          colNo = c;
        } else if (colRole === -1 && (h.includes('jabatan') || h.includes('divisi') || h === 'role' || h === 'posisi' || h === 'bagian')) {
          colRole = c;
        } else if (colNim === -1 && (h.includes('nim') || h.includes('nip') || h.includes('nik') || h === 'id' || h.includes('id anggota'))) {
          colNim = c;
        } else if (colGender === -1 && (h.includes('l/p') || h.includes('gender') || h.includes('jenis kelamin') || h === 'jk')) {
          colGender = c;
        } else if (colSleeve === -1 && (h.includes('lengan') || h.includes('sleeve'))) {
          colSleeve = c;
        } else if (colNotes === -1 && (h.includes('bordir') || h.includes('catatan') || h.includes('request'))) {
          colNotes = c;
        } else if (colRemarks === -1 && (h.includes('keterangan') || h.includes('tambahan'))) {
          colRemarks = c;
        }
      }
      break;
    }
  }

  // 2. Jika tidak ada baris header yang cocok, gunakan heuristik cerdas
  if (colName === -1) {
    // Cek apakah kolom 0 berupa angka (1, 2, 3...)
    const firstDataRow = rows[0] || [];
    const col0IsNum = /^\d+$/.test(String(firstDataRow[0] || '').trim());
    if (col0IsNum && firstDataRow.length >= 2) {
      colNo = 0;
      colName = 1;
      colSize = firstDataRow.length >= 3 ? 2 : -1;
    } else {
      colName = 0;
      colSize = firstDataRow.length >= 2 ? 1 : -1;
    }
    headerRowIndex = -1;
  }

  if (colSize === -1 && colName !== -1) {
    // Coba cari kolom mana yang berisi kode ukuran valid
    for (let c = 0; c < 10; c++) {
      if (c === colName || c === colNo) continue;
      const sampleVal = String(rows[headerRowIndex + 1]?.[c] || '').trim().toUpperCase();
      if (VALID_SIZE_TOKENS.includes(sampleVal)) {
        colSize = c;
        break;
      }
    }
  }

  const items: MemberSizeItem[] = [];
  const startRow = headerRowIndex + 1;

  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const rawName = String(row[colName] || '').trim();
    if (!rawName || rawName === '-' || rawName.toUpperCase() === 'NAMA LENGKAP' || rawName.toUpperCase() === 'NAMA') {
      continue;
    }
    if (rawName.includes('FORMAT DATA') || rawName.includes('CV AL HIJAZ GARMENT INDONESIA') || rawName.includes('Kontak CS:')) {
      continue;
    }

    // Normalisasi Ukuran
    let rawSize = colSize !== -1 ? String(row[colSize] || '').trim().toUpperCase() : 'L';
    let cleanSize = 'L';
    if (rawSize.includes('3XL') || rawSize.includes('XXXL')) cleanSize = '3XL';
    else if (rawSize.includes('4XL') || rawSize.includes('XXXXL')) cleanSize = '4XL';
    else if (rawSize.includes('XXL') || rawSize.includes('2XL')) cleanSize = 'XXL';
    else if (rawSize.includes('XL')) cleanSize = 'XL';
    else if (rawSize.includes('XS')) cleanSize = 'XS';
    else if (rawSize.includes('S')) cleanSize = 'S';
    else if (rawSize.includes('M')) cleanSize = 'M';
    else if (rawSize.includes('L')) cleanSize = 'L';
    else cleanSize = rawSize || 'L';

    // Nomor urut
    let numVal = colNo !== -1 ? parseInt(String(row[colNo] || '').replace(/\D/g, ''), 10) : 0;
    if (!numVal || isNaN(numVal)) {
      numVal = items.length + 1;
    }

    // Gender
    let rawGender = colGender !== -1 ? String(row[colGender] || '').trim().toUpperCase() : '';
    let cleanGender = rawGender.includes('P') || rawGender.includes('WANITA') ? 'P' : 'L';

    // Lengan
    let rawSleeve = colSleeve !== -1 ? String(row[colSleeve] || '').trim() : '';
    let cleanSleeve = rawSleeve.toLowerCase().includes('panjang') ? 'Panjang' : 'Pendek';

    // Catatan / Request Bordir Nama
    const note1 = colNotes !== -1 ? String(row[colNotes] || '').trim() : '';
    const note2 = colRemarks !== -1 ? String(row[colRemarks] || '').trim() : '';
    const combinedNotes = [note1, note2].filter(Boolean).join(' • ');

    items.push({
      no: numVal,
      nama: rawName,
      ukuran: cleanSize,
      jabatan: colRole !== -1 ? String(row[colRole] || '').trim() : '',
      nim: colNim !== -1 ? String(row[colNim] || '').trim() : '',
      catatan: combinedNotes || '',
      gender: cleanGender,
      sleeveLength: cleanSleeve,
      keterangan: note2 || '',
    });
  }

  return sortMemberRoster(items);
}

/**
 * Parser Fleksibel: Mendukung Excel .XLS HTML, TSV (Tab), CSV Titik Koma (;), dan CSV Koma (,)
 */
export function parseRosterCsv(text: string): MemberSizeItem[] {
  if (!text || !text.trim()) return [];

  // 1. Jika teks berformat HTML tabel (misal copy table langsung dari Excel / Google Sheets)
  if (text.includes('<tr') && text.includes('<td')) {
    try {
      const rows: string[][] = [];
      const rowMatches = text.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
      for (const rowHtml of rowMatches) {
        const cellMatches = rowHtml.match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi) || [];
        if (cellMatches.length > 0) {
          const cells = cellMatches.map((c) => c.replace(/<[^>]*>/g, '').trim());
          rows.push(cells);
        }
      }
      if (rows.length > 0) {
        return parseRosterFromMatrix(rows);
      }
    } catch {
      // fallback ke plain text splitter
    }
  }

  // 2. Plain Text / CSV / TSV
  const lines = text.split(/\r\n|\n|\r/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const rows: string[][] = [];
  for (const line of lines) {
    if (line.toLowerCase().startsWith('sep=')) continue;
    let cells: string[] = [];
    if (line.includes('\t')) {
      cells = line.split('\t').map((c) => c.trim().replace(/^"|"$/g, ''));
    } else if (line.includes(';')) {
      cells = line.split(';').map((c) => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
    } else {
      const matches = line.match(/(?:[^\s",]+|"[^"]*")+/g) || line.split(',');
      cells = matches.map((c) => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }

  return parseRosterFromMatrix(rows);
}
