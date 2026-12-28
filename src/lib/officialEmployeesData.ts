import { UserRole } from '@/lib/types';
import { syncEngine } from '@/lib/syncEngine';

export interface ArmeyOfficialEmployee {
  id: string;               // e.g. "ARM-EMP-001"
  fullName: string;         // e.g. "Andi Pratama, S.T."
  address: string;          // Alamat Lengkap Domisili / KTP
  nik: string;              // NIK 16 Digit
  joinDate: string;         // Tanggal Masuk (YYYY-MM-DD)
  contractDuration: string; // Masa Kontrak (e.g. "PKWTT (Karyawan Tetap)", "1 Tahun (s/d 31 Des 2026)")
  bankName: string;         // Nama Bank (BCA, Mandiri, BRI, BSI)
  bankAccount: string;      // Nomor Rekening
  bankHolder: string;       // Nama Pemilik Rekening
  position: string;         // Nama Jabatan Resmi
  division: UserRole;       // Divisi / Role ERP
  username: string;         // Username Login ERP
  password: string;         // Password Login ERP
  status: 'AKTIF' | 'CUTI' | 'NONAKTIF';
  phone: string;
  email: string;
  avatar: string;
  emergencyContact?: string;
  baseSalary: number;       // Gaji Pokok
  salaryType?: 'BULANAN' | 'HARIAN' | 'BORONGAN'; // Tipe Gaji: Bulanan / Harian / Borongan
  employmentStatus?: 'TETAP' | 'PKWT' | 'BURUH_LEPAS' | string; // Karyawan Tetap / PKWT / Buruh Lepas
  isDaily?: boolean;        // Apakah hitungan gaji harian (e.g. Konten)
  dailyRate?: number;       // Tarif harian
  mealAllowancePerDay: number; // Uang makan per hari (default: Rp 8.500)
  enrolledFaceUrl?: string; // Biometrik Wajah Terdaftar untuk Absensi Vermuk
  webauthnCredentialId?: string; // ID Kredensial Sidik Jari / Touch ID WebAuthn
  webauthnPublicKey?: string; // Public Key WebAuthn
}

// Master Admin Owner (Satu-satunya akun default agar pemilik selalu dapat login ke ERP & mendaftarkan staf baru)
// Master Admin Owner & Staf 9 Divisi Resmi AL HIJAZ GARMENT ERP
export const INITIAL_OFFICIAL_EMPLOYEES: ArmeyOfficialEmployee[] = [
  {
    id: 'AHG-EMP-001',
    fullName: 'Owner Al Hijaz (Pimpinan)',
    address: 'Workshop Al Hijaz, Bandung',
    nik: '3200000000000001',
    joinDate: '2026-01-01',
    contractDuration: 'Founder / Direksi Tetap',
    bankName: 'BCA',
    bankAccount: '8390123456',
    bankHolder: 'Owner Al Hijaz',
    position: 'Owner & Direktur Utama AL HIJAZ GARMENT',
    division: 'owner',
    username: 'owner_alhijaz',
    password: 'alhijaz2026',
    status: 'AKTIF',
    phone: '0812-2345-6789',
    email: 'owner@alhijazgarment.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
    emergencyContact: '0812-9988-7700',
    baseSalary: 10000000,
    mealAllowancePerDay: 25000,
    enrolledFaceUrl: '',
  },
  {
    id: 'AHG-EMP-002',
    fullName: 'Admin & Keuangan Al Hijaz',
    address: 'Bandung',
    nik: '3200000000000002',
    joinDate: '2026-01-01',
    contractDuration: 'Karyawan Tetap',
    bankName: 'BCA',
    bankAccount: '8390123457',
    bankHolder: 'Admin Al Hijaz',
    position: 'Staff Admin & Finance',
    division: 'admin',
    username: 'admin_alhijaz',
    password: 'alhijaz2026',
    status: 'AKTIF',
    phone: '0812-2345-6790',
    email: 'admin@alhijazgarment.com',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&q=80',
    emergencyContact: '0812-9988-7700',
    baseSalary: 3500000,
    mealAllowancePerDay: 15000,
    enrolledFaceUrl: '',
  },
  {
    id: 'AHG-EMP-003',
    fullName: 'Desainer Pola & Busana',
    address: 'Bandung',
    nik: '3200000000000003',
    joinDate: '2026-01-01',
    contractDuration: 'Karyawan Tetap',
    bankName: 'BCA',
    bankAccount: '8390123458',
    bankHolder: 'Desainer Al Hijaz',
    position: 'Fashion Designer & Pattern Maker',
    division: 'desain',
    username: 'desain_alhijaz',
    password: 'alhijaz2026',
    status: 'AKTIF',
    phone: '0812-2345-6791',
    email: 'desain@alhijazgarment.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80',
    emergencyContact: '0812-9988-7700',
    baseSalary: 3800000,
    mealAllowancePerDay: 15000,
    enrolledFaceUrl: '',
  },
  {
    id: 'AHG-EMP-004',
    fullName: 'Kepala Produksi & Cutting',
    address: 'Bandung',
    nik: '3200000000000004',
    joinDate: '2026-01-01',
    contractDuration: 'Karyawan Tetap',
    bankName: 'BCA',
    bankAccount: '8390123459',
    bankHolder: 'Produksi Al Hijaz',
    position: 'Supervisor Produksi Garment',
    division: 'produksi',
    username: 'produksi_alhijaz',
    password: 'alhijaz2026',
    status: 'AKTIF',
    phone: '0812-2345-6792',
    email: 'produksi@alhijazgarment.com',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80',
    emergencyContact: '0812-9988-7700',
    baseSalary: 4200000,
    mealAllowancePerDay: 15000,
    enrolledFaceUrl: '',
  },
  {
    id: 'AHG-EMP-005',
    fullName: 'Staff Purchasing Bahan Baku',
    address: 'Bandung',
    nik: '3200000000000005',
    joinDate: '2026-01-01',
    contractDuration: 'Karyawan Tetap',
    bankName: 'BCA',
    bankAccount: '8390123460',
    bankHolder: 'Purchasing Al Hijaz',
    position: 'Staff Purchasing & Logistik',
    division: 'purchasing',
    username: 'purchasing_alhijaz',
    password: 'alhijaz2026',
    status: 'AKTIF',
    phone: '0812-2345-6793',
    email: 'purchasing@alhijazgarment.com',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&q=80',
    emergencyContact: '0812-9988-7700',
    baseSalary: 3500000,
    mealAllowancePerDay: 15000,
    enrolledFaceUrl: '',
  },
  ...(
    [
      ['AHG-EMP-006', 'Staff PPIC Al Hijaz', 'Staff PPIC & Penjadwalan Produksi', 'ppic', 'ppic_alhijaz', 4000000],
      ['AHG-EMP-007', 'Admin PPIC Al Hijaz', 'Admin PPIC & Dokumen CMT', 'admin_ppic', 'adminppic_alhijaz', 3500000],
      ['AHG-EMP-008', 'Bagian Sample Al Hijaz', 'Sample Maker & Pola Awal', 'sample_maker', 'sample_alhijaz', 3600000],
      ['AHG-EMP-009', 'Admin Produksi Al Hijaz', 'Admin Produksi & Target Line', 'admin_produksi', 'adminprod_alhijaz', 3500000],
      ['AHG-EMP-010', 'SPV Cutting Al Hijaz', 'Supervisor Cutting & Pra-Cutting', 'spv_cutting', 'spvcutting_alhijaz', 4200000],
      ['AHG-EMP-011', 'Tim Loading Al Hijaz', 'Staff Loading & Persiapan Panel', 'loading', 'loading_alhijaz', 3300000],
      ['AHG-EMP-012', 'SPV Produksi Al Hijaz', 'Supervisor Produksi Pabrik', 'spv_produksi', 'spvproduksi_alhijaz', 4800000],
      ['AHG-EMP-013', 'SPV Line Jahit Al Hijaz', 'Supervisor Line Sewing', 'spv_line', 'spvline_alhijaz', 4300000],
      ['AHG-EMP-014', 'Karu Line Al Hijaz', 'Kepala Regu (Karu) Pembina Operator', 'karu', 'karu_alhijaz', 3800000],
      ['AHG-EMP-015', 'Helper Line Al Hijaz', 'Helper Distribusi & Bahan Pembantu', 'helper', 'helper_alhijaz', 3100000],
      ['AHG-EMP-016', 'QC In-Line Al Hijaz', 'Quality Control In-Line (3x Strike)', 'qc_inline', 'qcinline_alhijaz', 3700000],
      ['AHG-EMP-017', 'Kepala Gudang Al Hijaz', 'Kepala Gudang, Finishing & Packing', 'gudang', 'gudang_alhijaz', 3900000],
    ] as Array<[string, string, string, UserRole, string, number]>
  ).map(([id, fullName, position, division, username, baseSalary], idx): ArmeyOfficialEmployee => ({
    id,
    fullName,
    address: 'Bandung',
    nik: `32000000000000${String(idx + 6).padStart(2, '0')}`,
    joinDate: '2026-01-01',
    contractDuration: 'Karyawan Tetap',
    bankName: 'BCA',
    bankAccount: `83901234${String(61 + idx)}`,
    bankHolder: fullName,
    position,
    division,
    username,
    password: 'alhijaz2026',
    status: 'AKTIF',
    phone: `0812-2345-68${String(10 + idx)}`,
    email: `${division}@alhijazgarment.com`,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
    emergencyContact: '0812-9988-7700',
    baseSalary,
    mealAllowancePerDay: 15000,
    enrolledFaceUrl: '',
  })),
];

const STORAGE_KEY = 'alhijaz_official_employees_v1';
const LOGGED_IN_KEY = 'alhijaz_current_logged_in_user_v1';
const EMPLOYEE_SERVER_SYNCED_KEY = 'armey_employees_server_synced_v1';
let lastLocalSaveTime = 0;
let hasSyncedEmployeesInMemory = false;

export function markEmployeeServerSynced(): void {
  hasSyncedEmployeesInMemory = true;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(EMPLOYEE_SERVER_SYNCED_KEY, '1');
    } catch {}
  }
}

export function hasCompletedEmployeeServerSync(): boolean {
  if (hasSyncedEmployeesInMemory) return true;
  if (typeof window !== 'undefined') {
    try {
      return sessionStorage.getItem(EMPLOYEE_SERVER_SYNCED_KEY) === '1';
    } catch {}
  }
  return false;
}

/**
 * Penyimpanan Quota-Safe ke LocalStorage:
 * Mencegah QuotaExceededError (5MB limit) jika terdapat string base64 gambar besar
 */
export function safeSaveToLocalStorage(key: string, data: any) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn('LocalStorage QuotaExceeded, membersihkan foto base64 berukuran raksasa (>1.5MB)...', e);
    try {
      const stripped = Array.isArray(data)
        ? data.map((item: any) => ({
            ...item,
            // Hanya ganti jika foto lebih dari 1.5MB (> 1,500,000 karakter)
            avatar: (typeof item.avatar === 'string' && item.avatar.length > 1500000)
              ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'
              : item.avatar,
            enrolledFaceUrl: (typeof item.enrolledFaceUrl === 'string' && item.enrolledFaceUrl.length > 1500000)
              ? ''
              : item.enrolledFaceUrl,
          }))
        : data;
      localStorage.setItem(key, JSON.stringify(stripped));
    } catch (e2) {
      console.error('Safe save fallback gagal:', e2);
    }
  }
}

export const isRealEnrolledFace = (url?: string): boolean => {
  return Boolean(url && typeof url === 'string' && url.trim() !== '' && !url.includes('unsplash.com'));
};

export function getOfficialEmployees(): ArmeyOfficialEmployee[] {
  if (typeof window === 'undefined') return INITIAL_OFFICIAL_EMPLOYEES;
  try {
    // Bersihkan cache lama versi dummy (v1 s/d v8) agar tidak mengotori penyimpanan lokal di HP/PC
    ['armey_official_employees_v1', 'armey_official_employees_v2', 'armey_official_employees_v3', 
     'armey_official_employees_v4', 'armey_official_employees_v5', 'armey_official_employees_v6', 
     'armey_official_employees_v7', 'armey_official_employees_v8', 'armey_official_employees_v9'].forEach((oldKey) => {
      try { localStorage.removeItem(oldKey); } catch {}
    });

    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((item): item is ArmeyOfficialEmployee => 
            Boolean(item && typeof item === 'object' && item.id && item.division && (item.fullName || (item as any).name))
          );
          // Pastikan akun master owner selalu ada
          if (!valid.some((e) => e.division === 'owner')) {
            valid.unshift(INITIAL_OFFICIAL_EMPLOYEES[0]);
          }
          // Pastikan semua 9 akun resmi dari INITIAL_OFFICIAL_EMPLOYEES selalu tersedia
          let hasMissing = false;
          INITIAL_OFFICIAL_EMPLOYEES.forEach((initEmp) => {
            if (!valid.some((v) => v.id === initEmp.id || (v.division === initEmp.division && v.username === initEmp.username))) {
              valid.push(initEmp);
              hasMissing = true;
            }
          });

          // PERMANEN BIOMETRIK: Bersihkan dummy unsplash & pulihkan data wajah master dari backup
          valid.forEach((emp) => {
            if (emp.enrolledFaceUrl && emp.enrolledFaceUrl.includes('unsplash.com')) {
              emp.enrolledFaceUrl = '';
            }
            const backupFace = localStorage.getItem('armey_enrolled_face_' + emp.id);
            if (!isRealEnrolledFace(emp.enrolledFaceUrl) && isRealEnrolledFace(backupFace || '')) {
              emp.enrolledFaceUrl = backupFace!;
            } else if (isRealEnrolledFace(emp.enrolledFaceUrl) && emp.enrolledFaceUrl) {
              try { localStorage.setItem('armey_enrolled_face_' + emp.id, emp.enrolledFaceUrl); } catch {}
            }
          });

          if (hasMissing) {
            safeSaveToLocalStorage(STORAGE_KEY, valid);
          }
          return valid;
        }
      } catch {}
    }

    // Jika belum ada data v9, inisialisasi default seluruh 9 staf resmi
    const list: ArmeyOfficialEmployee[] = [...INITIAL_OFFICIAL_EMPLOYEES];
    // Pulihkan dari backup biometrik jika ada
    list.forEach((emp) => {
      const backupFace = localStorage.getItem('armey_enrolled_face_' + emp.id);
      if (isRealEnrolledFace(backupFace || '')) {
        emp.enrolledFaceUrl = backupFace!;
      }
    });
    safeSaveToLocalStorage(STORAGE_KEY, list);
    return list;
  } catch {
    return INITIAL_OFFICIAL_EMPLOYEES;
  }
}

export function resetOfficialEmployeesToFresh(): ArmeyOfficialEmployee[] {
  lastLocalSaveTime = Date.now();
  const freshList: ArmeyOfficialEmployee[] = [...INITIAL_OFFICIAL_EMPLOYEES];
  if (typeof window !== 'undefined') {
    try {
      safeSaveToLocalStorage(STORAGE_KEY, freshList);
      window.dispatchEvent(new Event('armey-employees-updated'));
      window.dispatchEvent(new Event('storage'));
      // Reset juga di server cloud pusat
      fetch('/api/employees', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employees: freshList, overrideAll: true })
      }).catch(() => {});
    } catch {}
  }
  return freshList;
}

export async function saveOfficialEmployees(employees: ArmeyOfficialEmployee[]): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  lastLocalSaveTime = Date.now();

  // Pastikan akun master owner tidak pernah hilang
  let toSave = [...employees];
  if (!toSave.some((e) => e.division === 'owner')) {
    toSave = [INITIAL_OFFICIAL_EMPLOYEES[0], ...toSave];
  }

  try {
    safeSaveToLocalStorage(STORAGE_KEY, toSave);
    window.dispatchEvent(new Event('armey-employees-updated'));
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.error('Failed to save official employees:', err);
  }

  // Kirim secara instan ke server cloud pusat agar semua perangkat (HP & PC) langsung terupdate
  try {
    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ employees: toSave, overrideAll: true }),
    });
    if (res.ok) {
      console.log('[Sync] Data karyawan berhasil disinkronkan ke server cloud!');
      return true;
    }
  } catch (err) {
    console.warn('[Sync] Gagal kirim karyawan ke server (offline?):', err);
  }
  return false;
}

export async function deleteOfficialEmployee(empId: string): Promise<ArmeyOfficialEmployee[]> {
  lastLocalSaveTime = Date.now();
  const current = getOfficialEmployees();
  // Cegah menghapus owner
  const toSave = current.filter((e) => e.id !== empId || e.division === 'owner');

  if (typeof window !== 'undefined') {
    try {
      safeSaveToLocalStorage(STORAGE_KEY, toSave);
      window.dispatchEvent(new Event('armey-employees-updated'));
      window.dispatchEvent(new Event('storage'));
    } catch {}

    try {
      await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employees: toSave, overrideAll: true }),
      });
    } catch (err) {
      console.warn('[Sync] Gagal hapus karyawan di server:', err);
    }
  }

  return toSave;
}

let isSyncing = false;

/**
 * Sinkronisasi Data Karyawan dari Server Cloud ke Perangkat Lokal (HP / PC)
 * Menggunakan Smart Merge dua arah agar data yang baru diinput di HP atau PC tidak pernah hilang
 */
export async function syncOfficialEmployeesFromServer(): Promise<ArmeyOfficialEmployee[]> {
  if (typeof window === 'undefined') return INITIAL_OFFICIAL_EMPLOYEES;
  if (isSyncing) return getOfficialEmployees();

  // Proteksi race condition: jika baru saja menyimpan data secara lokal dalam 15 detik terakhir,
  // jangan timpa dari GET background polling
  if (Date.now() - lastLocalSaveTime < 15000) {
    return getOfficialEmployees();
  }

  try {
    isSyncing = true;
    const syncStartedAt = Date.now();
    const res = await fetch(`/api/employees?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      },
    });

    // Abaikan hasil GET jika user baru saja melakukan simpan lokal selama request berjalan
    if (lastLocalSaveTime > syncStartedAt) {
      return getOfficialEmployees();
    }

    if (res.ok) {
      const result = await res.json();
      if (result.success && Array.isArray(result.data) && result.data.length > 0) {
        const serverList: ArmeyOfficialEmployee[] = result.data;
        const localList = getOfficialEmployees();

        // Server adalah Single Source of Truth agar karyawan yang dihapus di perangkat lain
        // tidak hidup kembali dari cache localStorage browser lama.
        let mergedList = [...serverList];

        // 2. AVATAR & BIOMETRICS PERSISTENCE:
        // Jika staf telah mengganti foto profil atau mendaftarkan wajah biometrik (enrolledFaceUrl),
        // pastikan data tersebut selalu dipertahankan dan tidak pernah hilang/tertimpa
        mergedList = mergedList.map((srvEmp) => {
          const locEmp = localList.find((l) => l.id === srvEmp.id);
          if (!locEmp) return srvEmp;
          
          let updatedSrvEmp = { ...srvEmp };

          const locHasCustomAvatar = locEmp.avatar && !locEmp.avatar.includes('unsplash.com');
          const srvHasCustomAvatar = srvEmp.avatar && !srvEmp.avatar.includes('unsplash.com');

          if (locHasCustomAvatar && !srvHasCustomAvatar) {
            updatedSrvEmp.avatar = locEmp.avatar;
            fetch('/api/employees', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ employee: { id: locEmp.id, avatar: locEmp.avatar } }),
            }).catch(() => {});
          }

          // Proteksi Biometrik Wajah:
          // Pastikan wajah asli biometrik (!unsplash.com) selalu permanen dan tidak tertimpa
          const locBackupFace = typeof window !== 'undefined' ? localStorage.getItem('armey_enrolled_face_' + srvEmp.id) : null;
          const locEffectiveFace = isRealEnrolledFace(locEmp.enrolledFaceUrl)
            ? locEmp.enrolledFaceUrl
            : (isRealEnrolledFace(locBackupFace || '') ? locBackupFace! : '');
          const srvEffectiveFace = isRealEnrolledFace(srvEmp.enrolledFaceUrl)
            ? srvEmp.enrolledFaceUrl
            : '';

          if (locEffectiveFace && !srvEffectiveFace) {
            updatedSrvEmp.enrolledFaceUrl = locEffectiveFace;
            try { localStorage.setItem('armey_enrolled_face_' + srvEmp.id, locEffectiveFace); } catch {}
            fetch('/api/employees', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ employee: { id: locEmp.id, enrolledFaceUrl: locEffectiveFace } }),
            }).catch(() => {});
          } else if (srvEffectiveFace) {
            updatedSrvEmp.enrolledFaceUrl = srvEffectiveFace;
            try { localStorage.setItem('armey_enrolled_face_' + srvEmp.id, srvEffectiveFace); } catch {}
          } else {
            updatedSrvEmp.enrolledFaceUrl = '';
          }

          return updatedSrvEmp;
        });

        // Pastikan Master Owner selalu ada di urutan teratas/tercatat
        if (!mergedList.some((e) => e.division === 'owner')) {
          mergedList.unshift(INITIAL_OFFICIAL_EMPLOYEES[0]);
        }

        // Pastikan semua 9 akun resmi dari INITIAL_OFFICIAL_EMPLOYEES selalu ada
        INITIAL_OFFICIAL_EMPLOYEES.forEach((initEmp) => {
          if (!mergedList.some((v) => v.id === initEmp.id || (v.division === initEmp.division && v.username === initEmp.username))) {
            mergedList.push(initEmp);
          }
        });

        const mergedStr = JSON.stringify(mergedList);
        const currentLocalStr = localStorage.getItem(STORAGE_KEY) || '';

        // Terapkan jika ada data baru / perbedaan
        if (mergedStr !== currentLocalStr) {
          safeSaveToLocalStorage(STORAGE_KEY, mergedList);
          window.dispatchEvent(new Event('armey-employees-updated'));
          window.dispatchEvent(new Event('storage'));
          console.log('[Sync] Sinkronisasi karyawan & foto profil sukses!');
        }
        markEmployeeServerSynced();
        return mergedList;
      }
    }
  } catch (err) {
    // Offline / kendala jaringan - tetap gunakan data lokal
  } finally {
    isSyncing = false;
  }

  return getOfficialEmployees();
}

let employeeSyncRefCount = 0;
let unregisterEmployeeSyncTask: (() => void) | null = null;
let employeeOnlineHandler: (() => void) | null = null;

/**
 * Memulai Real-Time Sync Karyawan melalui Unified Sync Engine (1 timer terpusat).
 * Menggunakan reference counter agar beberapa komponen yang memanggil fungsi ini
 * tetap berbagi 1 task tunggal tanpa duplikasi polling.
 */
export function startRealtimeEmployeeSync(_intervalMs = 15000): () => void {
  if (typeof window === 'undefined') return () => {};

  employeeSyncRefCount++;

  if (employeeSyncRefCount === 1) {
    // 1. Daftarkan 1 task tunggal ke Unified Sync Engine (tiap 3 tick = ~15s idle, instan saat server version berubah/fokus)
    unregisterEmployeeSyncTask = syncEngine.registerTask(
      'official_employees_sync',
      async () => {
        await syncOfficialEmployeesFromServer();
      },
      3
    );

    // 2. Listener instan saat koneksi kembali online
    employeeOnlineHandler = () => {
      void syncOfficialEmployeesFromServer();
    };
    window.addEventListener('online', employeeOnlineHandler);
  } else {
    // Komponen tambahan yang mount cukup memicu 1 refresh non-blocking
    void syncOfficialEmployeesFromServer();
  }

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    employeeSyncRefCount = Math.max(0, employeeSyncRefCount - 1);

    if (employeeSyncRefCount === 0) {
      if (unregisterEmployeeSyncTask) {
        unregisterEmployeeSyncTask();
        unregisterEmployeeSyncTask = null;
      }
      if (employeeOnlineHandler) {
        window.removeEventListener('online', employeeOnlineHandler);
        employeeOnlineHandler = null;
      }
    }
  };
}

export function updateEmployeeBiometrics(empId: string, faceDataUrl: string) {
  if (typeof window !== 'undefined' && faceDataUrl && !faceDataUrl.includes('unsplash.com')) {
    try {
      localStorage.setItem('armey_enrolled_face_' + empId, faceDataUrl);
    } catch (e) {
      console.warn('Gagal backup enrolled face:', e);
    }
  }
  const employees = getOfficialEmployees();
  const updated = employees.map((e) => {
    if (e.id === empId) {
      return { ...e, enrolledFaceUrl: faceDataUrl };
    }
    return e;
  });
  saveOfficialEmployees(updated);
  return updated;
}

export function updateEmployeeFingerprint(empId: string, credentialId: string, publicKey?: string) {
  const employees = getOfficialEmployees();
  const updated = employees.map((e) => {
    if (e.id === empId) {
      return { ...e, webauthnCredentialId: credentialId, webauthnPublicKey: publicKey };
    }
    return e;
  });
  saveOfficialEmployees(updated);
  return updated;
}

export function updateEmployeeSalary(empId: string, newBaseSalary: number, newMealAllowance: number = 8500, dailyRate?: number) {
  const employees = getOfficialEmployees();
  const updated = employees.map((e) => {
    if (e.id === empId) {
      return { 
        ...e, 
        baseSalary: newBaseSalary, 
        mealAllowancePerDay: newMealAllowance,
        ...(dailyRate !== undefined ? { dailyRate, isDaily: true } : {})
      };
    }
    return e;
  });
  saveOfficialEmployees(updated);
  return updated;
}

export async function updateEmployeeAvatar(empId: string, newAvatarUrl: string): Promise<ArmeyOfficialEmployee[]> {
  lastLocalSaveTime = Date.now();
  const employees = getOfficialEmployees();
  const updated = employees.map((e) => {
    if (e.id === empId) {
      return { ...e, avatar: newAvatarUrl };
    }
    return e;
  });

  // 1. Simpan segera secara lokal (Quota-Safe)
  safeSaveToLocalStorage(STORAGE_KEY, updated);
  window.dispatchEvent(new Event('armey-employees-updated'));
  window.dispatchEvent(new Event('storage'));

  // 2. Jika yang diupdate adalah user yang sedang aktif login, perbarui juga sesi login
  try {
    const current = getCurrentLoggedInEmployee();
    if (current && current.id === empId) {
      setCurrentLoggedInEmployee({ ...current, avatar: newAvatarUrl });
    }
  } catch {}

  // 3. Simpan langsung ke server cloud pusat secara instan
  try {
    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employee: { id: empId, avatar: newAvatarUrl } }),
    });
    if (res.ok) {
      console.log(`[Avatar] Foto profil ${empId} berhasil disimpan permanen di cloud server!`);
    }
  } catch (err) {
    console.warn('[Avatar] Gagal kirim foto profil ke server:', err);
  }

  // 4. Pastikan sinkronisasi menyeluruh ke server
  saveOfficialEmployees(updated).catch(() => {});

  return updated;
}

export function getCurrentLoggedInEmployee(roleFallback?: UserRole): ArmeyOfficialEmployee {
  if (typeof window === 'undefined') return INITIAL_OFFICIAL_EMPLOYEES[0];
  const all = getOfficialEmployees();

  try {
    // Bersihkan sesi lama versi dummy
    ['armey_current_logged_in_user_v1', 'armey_current_logged_in_user_v2', 'armey_current_logged_in_user_v3',
     'armey_current_logged_in_user_v4', 'armey_current_logged_in_user_v5', 'armey_current_logged_in_user_v6',
     'armey_current_logged_in_user_v7', 'armey_current_logged_in_user_v8'].forEach((k) => {
      try { localStorage.removeItem(k); } catch {}
    });

    const raw = localStorage.getItem(LOGGED_IN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.id) {
        const matched = all.find((e) => e.id === parsed.id || e.username === parsed.username);
        if (matched) {
          return matched;
        }
      }
    }
  } catch {}

  if (roleFallback) {
    const match = all.find((e) => e && e.division === roleFallback);
    if (match) return match;
  }
  return all[0] || INITIAL_OFFICIAL_EMPLOYEES[0];
}

export function setCurrentLoggedInEmployee(employee: ArmeyOfficialEmployee) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOGGED_IN_KEY, JSON.stringify(employee));
  } catch (err) {
    console.error('Failed to set current logged in user:', err);
  }
}

export function clearCurrentLoggedInEmployee() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(LOGGED_IN_KEY);
    localStorage.removeItem('armey_is_user_authenticated');
  } catch (err) {
    console.error('Failed to logout user:', err);
  }
}
