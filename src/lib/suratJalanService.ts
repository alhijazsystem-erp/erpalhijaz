export interface SuratJalanItem {
  id: string;
  no: number;
  namaBarang: string;
  qty: number;
  satuan: string; // Pcs, Yard, Meter, Lusin, Gros, Kodi, Rol, Roll, Pack, Kg, Ons, Set, Dus, Paket
  keterangan?: string;
}

export interface SuratJalanRecord {
  id: string;
  nomorSuratJalan: string;
  spkNumber?: string;
  orderId?: string;
  tanggalKirim: string;
  mode: 'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER' | 'CUSTOM_GENERAL';
  pengirim: {
    nama: string;
    perusahaan: string;
    alamat: string;
    telepon: string;
  };
  penerima: {
    nama: string;
    perusahaan?: string;
    alamat: string;
    telepon: string;
  };
  ekspedisi: {
    namaKurir: string;
    noPlatKendaraan: string;
    layananPengiriman?: string;
    noResi?: string;
  };
  items: SuratJalanItem[];
  catatan?: string;
  createdAt: string;
  updatedAt?: string;
}

const STORAGE_KEY = 'armey_surat_jalan_records';

const DEFAULT_SENDER = {
  nama: 'Bagian Logistik & Ekspedisi AL HIJAZ',
  perusahaan: 'AL HIJAZ GARMENT',
  alamat: 'Jl. Cigending No. 45, Ujungberung, Kota Bandung, Jawa Barat 40611',
  telepon: '0831-7310-3143 / 0821-2563-3154',
};

export function getDefaultSender() {
  return { ...DEFAULT_SENDER };
}

export function generateSuratJalanNumber(mode: 'MATERIAL_TO_WORKSHOP' | 'PRODUCT_TO_CUSTOMER' | 'CUSTOM_GENERAL' = 'PRODUCT_TO_CUSTOMER'): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();

  const prefix = mode === 'MATERIAL_TO_WORKSHOP' ? 'SJ-MAT' : mode === 'CUSTOM_GENERAL' ? 'SJ-GEN' : 'SJ-KRM';
  return `${prefix}-${year}${month}${day}-${randomSuffix}`;
}

export function getStoredSuratJalans(): SuratJalanRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Gagal membaca data surat jalan dari storage:', err);
    return [];
  }
}

export function saveSuratJalanRecord(record: SuratJalanRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const list = getStoredSuratJalans();
    const existingIndex = list.findIndex((s) => s.id === record.id || s.nomorSuratJalan === record.nomorSuratJalan);

    const now = new Date().toISOString();
    const updatedRecord: SuratJalanRecord = {
      ...record,
      updatedAt: now,
    };

    if (existingIndex >= 0) {
      list[existingIndex] = updatedRecord;
    } else {
      list.unshift(updatedRecord);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event('armey_surat_jalan_updated'));
  } catch (err) {
    console.error('Gagal menyimpan surat jalan ke storage:', err);
  }
}

export function deleteSuratJalanRecord(idOrCode: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const list = getStoredSuratJalans();
    const clean = idOrCode.toLowerCase().trim();
    const filtered = list.filter((s) => s.id.toLowerCase() !== clean && s.nomorSuratJalan.toLowerCase() !== clean);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new Event('armey_surat_jalan_updated'));
    return true;
  } catch (err) {
    console.error('Gagal menghapus surat jalan:', err);
    return false;
  }
}
