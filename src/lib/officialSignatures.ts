/**
 * Data Resmi Penandatangan Laporan & Dokumen AL HIJAZ GARMENT
 * Terhubung dan tersinkronisasi sesuai divisi yang bertanggung jawab.
 */

export interface ReportSignatureParty {
  title: string;          // e.g. "Dibuat & Diverifikasi Oleh:"
  name: string;           // e.g. "Dinda Andani, SE"
  position: string;       // e.g. "Head of Finance & Accounting"
  divisionName?: string;  // e.g. "Divisi Keuangan & Administrasi"
  company?: string;       // e.g. "AL HIJAZ GARMENT"
}

export const OFFICIAL_COMPANY_NAME = 'AL HIJAZ GARMENT';

export const OFFICIAL_SIGNERS = {
  // 1. Direksi / Owner / CEO
  CEO: {
    name: 'Ardiansyah Saputra, S.E',
    position: 'Direktur Utama (CEO)',
    division: 'Direksi Eksekutif',
    company: OFFICIAL_COMPANY_NAME,
  },
  // 2. Finance, Accounting & HRD
  FINANCE: {
    name: 'Dinda Andani, SE',
    position: 'Head of Finance & Accounting',
    division: 'Divisi Keuangan & Administrasi',
    company: OFFICIAL_COMPANY_NAME,
  },
  HRD: {
    name: 'Dinda Andani, SE',
    position: 'Head of HRD & Personalia',
    division: 'Divisi HRD & Personalia',
    company: OFFICIAL_COMPANY_NAME,
  },
  // 3. Kepala Produksi & Workshop
  PRODUKSI: {
    name: 'Muhammad Lutfhi Fauzan',
    position: 'Kepala Produksi (Head of Production)',
    division: 'Divisi Produksi & Pabrik Konveksi',
    company: OFFICIAL_COMPANY_NAME,
  },
  // 4. Desain Grafis & Kreatif
  DESAIN: {
    name: 'Fariz Arsy',
    position: 'Lead Graphic Designer',
    division: 'Divisi Desain Grafis',
    company: OFFICIAL_COMPANY_NAME,
  },
  // 5. Purchasing, Pengadaan Bahan & Ekspedisi Logistik
  PURCHASING_SHIPPING: {
    name: 'Faisal Akbar',
    position: 'Head of Purchasing & Shipping Logistik',
    division: 'Divisi Pengadaan & Logistik Pengiriman',
    company: OFFICIAL_COMPANY_NAME,
  },
  // 6. Marketing & Hubungan Pelanggan
  MARKETING: {
    name: 'Rapi Adriansyah, S.Sos',
    position: 'Head of Marketing & Penjualan',
    division: 'Divisi Marketing & Sales',
    company: OFFICIAL_COMPANY_NAME,
  },
  DIGITAL_MARKETING: {
    name: 'Sandi Pamungkas, S.I.Kom',
    position: 'Lead Digital Marketing & Ads',
    division: 'Divisi Digital Marketing',
    company: OFFICIAL_COMPANY_NAME,
  },
};
