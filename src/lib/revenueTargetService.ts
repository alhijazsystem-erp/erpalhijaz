export interface RevenueTargetConfig {
  monthlyCompanyTarget: number;
  individualTargets: Record<string, number>; // key: employeeId or fullName -> target rupiah
  updatedAt: string;
}

const STORAGE_KEY = 'armey_monthly_target_settings';

export const DEFAULT_REVENUE_CONFIG: RevenueTargetConfig = {
  monthlyCompanyTarget: 180000000, // Rp 180.000.000 (Tersinkronisasi 180 Juta)
  individualTargets: {
    'ARM-EMP-001': 100000000, // Owner (Ardiansyah Saputra, S.E)
    'ARM-EMP-947829': 35000000, // Rapi Adriansyah, S.Sos (Marketing)
    'ARM-EMP-084272': 35000000, // Sandi Pamungkas S.I.Kom (Digital Marketing)
  },
  updatedAt: new Date().toISOString(),
};

/**
 * Membaca konfigurasi target omzet dari localStorage
 */
export function getRevenueTargetConfig(): RevenueTargetConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_REVENUE_CONFIG;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.monthlyCompanyTarget === 'number') {
        const cleanedTargets: Record<string, number> = {};
        const incoming = parsed.individualTargets || {};
        // Filter out dummy bawaan seperti Siti / Dewi / ARM-EMP-003 / ARM-EMP-007
        Object.keys(incoming).forEach((k) => {
          const lk = k.toLowerCase();
          if (lk.includes('siti') || lk.includes('dewi') || k === 'ARM-EMP-003' || k === 'ARM-EMP-007') {
            return;
          }
          cleanedTargets[k] = incoming[k];
        });
        // Pastikan akun resmi selalu ada targetnya
        if (!cleanedTargets['ARM-EMP-947829'] && !cleanedTargets['Rapi Adriansyah, S.Sos']) {
          cleanedTargets['ARM-EMP-947829'] = 35000000;
        }
        if (!cleanedTargets['ARM-EMP-084272'] && !cleanedTargets['Sandi Pamungkas S.I.Kom']) {
          cleanedTargets['ARM-EMP-084272'] = 35000000;
        }
        if (!cleanedTargets['ARM-EMP-001'] && !cleanedTargets['Ardiansyah Saputra, S.E (Direktur Utama)']) {
          cleanedTargets['ARM-EMP-001'] = 100000000;
        }

        return {
          monthlyCompanyTarget: parsed.monthlyCompanyTarget || 180000000,
          individualTargets: cleanedTargets,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch (e) {
    console.warn('[RevenueTargetService] Gagal membaca target omset:', e);
  }
  return DEFAULT_REVENUE_CONFIG;
}

/**
 * Menyimpan konfigurasi target omzet ke localStorage dan memicu broadcast event
 */
export function saveRevenueTargetConfig(updates: Partial<RevenueTargetConfig>): RevenueTargetConfig {
  const current = getRevenueTargetConfig();
  const next: RevenueTargetConfig = {
    monthlyCompanyTarget: updates.monthlyCompanyTarget !== undefined ? updates.monthlyCompanyTarget : current.monthlyCompanyTarget,
    individualTargets: {
      ...current.individualTargets,
      ...(updates.individualTargets || {}),
    },
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('armey_target_updated', { detail: next }));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.warn('[RevenueTargetService] Gagal menyimpan target omset:', e);
    }
  }
  return next;
}

/**
 * Update target omzet perorangan
 */
export function setEmployeeTarget(employeeIdOrName: string, targetAmount: number): RevenueTargetConfig {
  const current = getRevenueTargetConfig();
  return saveRevenueTargetConfig({
    individualTargets: {
      ...current.individualTargets,
      [employeeIdOrName]: Math.max(0, targetAmount),
    },
  });
}

/**
 * Update target omzet perusahaan total per bulan
 */
export function setCompanyMonthlyTarget(targetAmount: number): RevenueTargetConfig {
  return saveRevenueTargetConfig({
    monthlyCompanyTarget: Math.max(0, targetAmount),
  });
}
