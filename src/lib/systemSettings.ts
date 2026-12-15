export interface BankAccountConfig {
  id: string;
  bankName: string; // BCA, Mandiri, BRI, BNI, BSI, dll.
  accountNumber: string;
  accountHolder: string;
  branch?: string;
  isActive: boolean;
  isDefaultInvoice?: boolean;
}

export interface SystemSettingsConfig {
  company: {
    legalName: string;
    brandName: string;
    tagline: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
    phone: string;
    whatsapp: string;
    email: string;
    website: string;
    logoUrl?: string;
    stampUrl?: string;
  };
  banks: BankAccountConfig[];
  finance: {
    defaultDpPercent: number;
    defaultCreditTermsDays: number;
    targetProfitMarginPercent: number;
    marketingCommissionPercent: number;
    spkNumberPrefix: string;
    invoiceFooterNote: string;
    autoSyncPnl: boolean;
  };
  hrd: {
    workStartTime: string;
    workEndTime: string;
    overtimeRatePerHour: number;
    latePenaltyAmount: number;
    attendanceGpsRadiusMeters: number;
    officeLatitude: number;
    officeLongitude: number;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export interface SaveSettingsResult {
  success: boolean;
  message?: string;
  data?: SystemSettingsConfig;
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsConfig = {
  company: {
    legalName: 'CV AL HIJAZ GARMENT INDONESIA',
    brandName: 'AL HIJAZ GARMENT',
    tagline: 'Pabrik & Konveksi Apparel Garment Indonesia Berkualitas Standar SAK EMKM',
    address: 'Kawasan Cibiru - Cilengkrang, Bandung Timur',
    city: 'Kota Bandung',
    province: 'Jawa Barat',
    postalCode: '40615',
    phone: '0821-2563-3154',
    whatsapp: '6282125633154',
    email: 'admin@alhijazgarment.com',
    website: 'https://alhijazgarment.com',
    logoUrl: '/images/alhijaz-logo.png',
    stampUrl: '',
  },
  banks: [
    {
      id: 'bank-bca-01',
      bankName: 'BCA',
      accountNumber: '8161177699',
      accountHolder: 'CV AL HIJAZ GARMENT',
      branch: 'KCU Bandung',
      isActive: true,
      isDefaultInvoice: true,
    },
    {
      id: 'bank-mandiri-01',
      bankName: 'MANDIRI',
      accountNumber: '1310019988111',
      accountHolder: 'CV AL HIJAZ GARMENT',
      branch: 'KC Bandung Asia Afrika',
      isActive: true,
      isDefaultInvoice: false,
    },
    {
      id: 'bank-bsi-01',
      bankName: 'BSI',
      accountNumber: '7192837482',
      accountHolder: 'CV AL HIJAZ GARMENT',
      branch: 'KCP Bandung Cibiru',
      isActive: true,
      isDefaultInvoice: false,
    },
  ],
  finance: {
    defaultDpPercent: 50,
    defaultCreditTermsDays: 14,
    targetProfitMarginPercent: 25,
    marketingCommissionPercent: 3,
    spkNumberPrefix: 'SPK-AHG-',
    invoiceFooterNote: 'Pembayaran dianggap sah setelah dana efektif masuk ke rekening resmi CV AL HIJAZ GARMENT. Konfirmasi transfer ke WhatsApp Finance resmi kami.',
    autoSyncPnl: true,
  },
  hrd: {
    workStartTime: '08:00',
    workEndTime: '17:00',
    overtimeRatePerHour: 15000,
    latePenaltyAmount: 25000,
    attendanceGpsRadiusMeters: 75,
    officeLatitude: -6.9175,
    officeLongitude: 107.7123,
  },
  updatedAt: new Date().toISOString(),
  updatedBy: 'Sistem Inisial Al Hijaz',
};

// Client-side Helper: Ambil Pengaturan dari LocalStorage / Default
export function getSystemSettingsClient(): SystemSettingsConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_SYSTEM_SETTINGS;
  }
  try {
    const raw = localStorage.getItem('alhijaz_system_settings') || localStorage.getItem('armey_system_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SYSTEM_SETTINGS,
        ...parsed,
        company: { ...DEFAULT_SYSTEM_SETTINGS.company, ...(parsed.company || {}) },
        banks: Array.isArray(parsed.banks) && parsed.banks.length > 0 ? parsed.banks : DEFAULT_SYSTEM_SETTINGS.banks,
        finance: { ...DEFAULT_SYSTEM_SETTINGS.finance, ...(parsed.finance || {}) },
        hrd: { ...DEFAULT_SYSTEM_SETTINGS.hrd, ...(parsed.hrd || {}) },
      };
    }
  } catch (e) {
    console.warn('Gagal membaca alhijaz_system_settings lokal:', e);
  }
  return DEFAULT_SYSTEM_SETTINGS;
}

// Client-side Helper: Simpan Pengaturan ke LocalStorage & Server dengan Retry & Timeout
export async function saveSystemSettingsClient(
  settings: SystemSettingsConfig, 
  updatedBy: string = 'Admin'
): Promise<SaveSettingsResult> {
  const payload: SystemSettingsConfig = {
    ...settings,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  // 1. Simpan ke LocalStorage agar langsung responsif di browser
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('alhijaz_system_settings', JSON.stringify(payload));
      localStorage.setItem('armey_system_settings', JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent('alhijaz_settings_updated', { detail: payload }));
      window.dispatchEvent(new CustomEvent('armey_settings_updated', { detail: payload }));
    } catch (e) {
      console.warn('Gagal menyimpan ke localStorage:', e);
    }
  }

  // 2. Simpan ke API Server dengan mekanisme auto-retry
  let lastErrorMessage = 'Gagal terhubung ke server database';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000); // 12 detik per request

      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        return {
          success: true,
          message: json.message || 'Pengaturan sistem berhasil disimpan secara terpusat',
          data: json.data || payload,
        };
      } else {
        const errorJson = await res.json().catch(() => ({}));
        lastErrorMessage = errorJson.message || `Server merespon error HTTP ${res.status}`;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        lastErrorMessage = 'Waktu koneksi ke server habis (Timeout)';
      } else {
        lastErrorMessage = err?.message || 'Gangguan jaringan transmisi';
      }
      console.warn(`[Settings] Percobaan simpan (${attempt}/3) gagal:`, err);
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }

  return {
    success: false,
    message: `${lastErrorMessage}. Data telah diamankan di cache browser Anda.`,
    data: payload,
  };
}
