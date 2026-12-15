/**
 * directorSignatureService.ts
 * Layanan terpusat untuk menyimpan, memuat, dan menyinkronkan Tanda Tangan Digital (TTD)
 * & Stempel Resmi Direktur Utama AL HIJAZ GARMENT.
 * 
 * Berlaku otomatis ke seluruh surat resmi:
 * - Surat Timeline & Komitmen UNPAM
 * - Surat Penawaran / Quotation / Invoice
 * - Surat Perintah Kerja (SPK)
 * - Laporan Keuangan Direksi
 * - Surat Jalan & Berita Acara
 */

export interface DirectorSignatureConfig {
  type: 'canvas' | 'upload' | 'preset';
  signatureDataUrl: string; // Base64 PNG image or SVG data-URI
  showStamp: boolean;
  showQrCode: boolean;
  stampColor: 'blue' | 'indigo' | 'red';
  signerName: string;
  signerTitle: string;
  companyName: string;
  updatedAt: string;
}

const STORAGE_KEY = 'armey_director_signature_v1';
const EVENT_NAME = 'armey_director_signature_updated';

// Default realistic cursive signature stroke for Ardiansyah Saputra, S.E.
// Dibentuk dengan kurva SVG presisi menyerupai goresan pena pulpen basah eksekutif
export const DEFAULT_DIRECTOR_SIGNATURE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 140" width="100%" height="100%">
  <g fill="none" stroke="#0f2b5c" stroke-linecap="round" stroke-linejoin="round">
    <!-- Initial stroke & loop "A" -->
    <path d="M 35 110 C 45 40, 70 15, 88 18 C 102 21, 95 65, 80 115 C 82 85, 110 50, 130 55 C 145 60, 135 95, 120 108" stroke-width="3.5" />
    <path d="M 50 78 C 75 75, 120 80, 142 74" stroke-width="2.8" />
    <!-- Flourish & "rdian" -->
    <path d="M 142 88 C 150 70, 158 72, 162 86 C 168 70, 178 72, 182 86 C 190 60, 196 60, 198 88 C 205 72, 215 70, 222 86" stroke-width="2.6" />
    <!-- "syah" -->
    <path d="M 226 84 C 235 68, 245 70, 242 86 C 248 55, 258 45, 260 88 C 266 72, 276 72, 282 86" stroke-width="2.6" />
    <!-- Big dynamic horizontal swoosh & underline -->
    <path d="M 60 118 C 140 128, 260 120, 365 98 C 385 92, 395 86, 388 95 C 365 118, 250 135, 130 132" stroke-width="3.2" />
    <!-- S.E title dot & accent stroke -->
    <circle cx="340" cy="115" r="2.5" fill="#0f2b5c" />
    <circle cx="365" cy="112" r="2.5" fill="#0f2b5c" />
    <path d="M 315 78 C 330 65, 345 68, 338 86 C 348 74, 360 76, 355 88" stroke-width="2.4" />
  </g>
</svg>
`)}`;

export const DEFAULT_DIRECTOR_SIGNATURE: DirectorSignatureConfig = {
  type: 'preset',
  signatureDataUrl: DEFAULT_DIRECTOR_SIGNATURE_SVG,
  showStamp: true,
  showQrCode: true,
  stampColor: 'blue',
  signerName: 'ARDIANSYAH SAPUTRA, S.E.',
  signerTitle: 'Direktur Utama',
  companyName: 'AL HIJAZ GARMENT',
  updatedAt: new Date().toISOString(),
};

/**
 * Mengambil konfigurasi TTD Direktur saat ini
 */
export function getDirectorSignature(): DirectorSignatureConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_DIRECTOR_SIGNATURE;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DIRECTOR_SIGNATURE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DIRECTOR_SIGNATURE,
      ...parsed,
      // Jika signatureDataUrl kosong, fallback ke default SVG signature yang presisi
      signatureDataUrl: parsed.signatureDataUrl || DEFAULT_DIRECTOR_SIGNATURE_SVG,
    };
  } catch (e) {
    console.warn('[DirectorSignature] Gagal memuat dari storage:', e);
    return DEFAULT_DIRECTOR_SIGNATURE;
  }
}

/**
 * Menyimpan konfigurasi TTD Direktur dan mem-broadcast update ke seluruh aplikasi
 */
export function saveDirectorSignature(config: Partial<DirectorSignatureConfig>): DirectorSignatureConfig {
  const current = getDirectorSignature();
  const updated: DirectorSignatureConfig = {
    ...current,
    ...config,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: updated }));
    } catch (e) {
      console.error('[DirectorSignature] Gagal menyimpan ke storage:', e);
    }
  }

  return updated;
}

/**
 * Reset TTD ke default signature resmi
 */
export function resetDirectorSignature(): DirectorSignatureConfig {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: DEFAULT_DIRECTOR_SIGNATURE }));
  }
  return DEFAULT_DIRECTOR_SIGNATURE;
}

/**
 * Listener custom event untuk re-render komponen secara real-time saat TTD diupdate
 */
export function subscribeDirectorSignature(callback: (config: DirectorSignatureConfig) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (e: Event) => {
    const customEvent = e as CustomEvent<DirectorSignatureConfig>;
    if (customEvent.detail) {
      callback(customEvent.detail);
    } else {
      callback(getDirectorSignature());
    }
  };

  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      callback(getDirectorSignature());
    }
  };

  window.addEventListener(EVENT_NAME, handleCustomEvent);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener(EVENT_NAME, handleCustomEvent);
    window.removeEventListener('storage', handleStorageEvent);
  };
}
