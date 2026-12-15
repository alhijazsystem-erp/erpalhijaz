import { MockOrder } from './mockData';

export type CustomerSegmentKey = 'ALL' | 'SEKOLAH' | 'KAMPUS' | 'CORPORATE' | 'KOMUNITAS' | 'UMUM';

export interface CustomerSegmentMeta {
  key: CustomerSegmentKey;
  label: string;
  icon: string;
  color: string;
  badgeBg: string;
  badgeBorder: string;
}

export const CUSTOMER_SEGMENTS: Record<CustomerSegmentKey, CustomerSegmentMeta> = {
  ALL: {
    key: 'ALL',
    label: 'Semua Konsumen',
    icon: '👥',
    color: 'text-slate-800',
    badgeBg: 'bg-slate-100 text-slate-800',
    badgeBorder: 'border-slate-200',
  },
  SEKOLAH: {
    key: 'SEKOLAH',
    label: 'Sekolah (OSIS / Guru / Kelas)',
    icon: '🏫',
    color: 'text-blue-700',
    badgeBg: 'bg-blue-50 text-blue-800',
    badgeBorder: 'border-blue-200',
  },
  KAMPUS: {
    key: 'KAMPUS',
    label: 'Kampus (BEM / HIMA / UKM)',
    icon: '🎓',
    color: 'text-purple-700',
    badgeBg: 'bg-purple-50 text-purple-800',
    badgeBorder: 'border-purple-200',
  },
  CORPORATE: {
    key: 'CORPORATE',
    label: 'Perusahaan / Corporate / Instansi',
    icon: '🏢',
    color: 'text-indigo-700',
    badgeBg: 'bg-indigo-50 text-indigo-800',
    badgeBorder: 'border-indigo-200',
  },
  KOMUNITAS: {
    key: 'KOMUNITAS',
    label: 'Komunitas / Klub / Event',
    icon: '🏆',
    color: 'text-amber-700',
    badgeBg: 'bg-amber-50 text-amber-800',
    badgeBorder: 'border-amber-200',
  },
  UMUM: {
    key: 'UMUM',
    label: 'Umum / Personal / Retail',
    icon: '🛍️',
    color: 'text-emerald-700',
    badgeBg: 'bg-emerald-50 text-emerald-800',
    badgeBorder: 'border-emerald-200',
  },
};

/**
 * Otomatis mendeteksi klasifikasi konsumen berdasarkan Nama Organisasi / Instansi dan Nama Pelanggan
 */
export function detectCustomerSegment(organization?: string, name?: string): CustomerSegmentKey {
  const combined = `${organization || ''} ${name || ''}`.toLowerCase();

  // 1. Sekolah (OSIS, Guru, Siswa, SMP, SMA, SMK, SD, Madrasah)
  if (/(osis|guru|smp|sma|smk|sd\b|sekolah|madrasah|mts|al-azhar|pesantren|santri|wali murid|pramuka|angkatan \d{4}|kelas \d|paskibra)/i.test(combined)) {
    return 'SEKOLAH';
  }

  // 2. Kampus (BEM, HIMA, UKM, Universitas, Univ, Fakultas, Jurusan, Prodi, Mahasiswa)
  if (/(bem|hima|ukm|universitas|kampus|univ|fakultas|jurusan|prodi|dpm|senat|mahasiswa|ugm|ui\b|itb|unpad|undip|uns\b|upi\b|unair|brawijaya|politeknik|poltek|pascasarjana|co-ass|residen)/i.test(combined)) {
    return 'KAMPUS';
  }

  // 3. Perusahaan / Corporate / Instansi
  if (/(pt\b|cv\b|pt\.|cv\.|ltd|corp|corporate|perusahaan|kantor|bumn|dinas|kementerian|bank|hotel|resto|kafe|cafe|clinic|klinik|rs\b|rumah sakit|instansi|polda|polres|kodim|tni|polri|koperasi|pemerintah|kelurahan|kecamatan)/i.test(combined)) {
    return 'CORPORATE';
  }

  // 4. Komunitas / Event / Klub
  if (/(komunitas|club|klub|fans|bikers|motor|mobil|futsal|badminton|voli|basket|esport|gaming|running|marathon|reuni|alumni|paguyuban|relawan|yayasan|karang taruna|ormas|touring|adventure)/i.test(combined)) {
    return 'KOMUNITAS';
  }

  return 'UMUM';
}

export interface ClassifiedCustomerItem {
  id: string;
  name: string;
  phone: string;
  organization: string;
  segment: CustomerSegmentKey;
  totalOrders: number;
  totalQtyPcs: number;
  totalSpend: number;
  lastOrderDate: string;
  lastSpkNumber: string;
  lastProduct: string;
  latestStatus: string;
  needsFollowUp: boolean;
  followUpReason?: string;
  orders: MockOrder[];
}

/**
 * Agregasi seluruh orders menjadi data pelanggan terklasifikasi dengan kalkulasi Leaderboard
 */
export function buildClassifiedCustomers(orders: MockOrder[]): ClassifiedCustomerItem[] {
  const map = new Map<string, {
    name: string;
    phone: string;
    organization: string;
    orders: MockOrder[];
  }>();

  (orders || []).forEach((o) => {
    const phoneClean = (o.customerPhone || '').replace(/[^0-9]/g, '');
    const key = phoneClean.length >= 7 ? phoneClean : (o.customerName || 'Konsumen').trim().toLowerCase();
    if (!key) return;

    const existing = map.get(key);
    if (existing) {
      existing.orders.push(o);
      if (o.organization && (!existing.organization || existing.organization === '-')) {
        existing.organization = o.organization;
      }
    } else {
      map.set(key, {
        name: o.customerName || 'Pelanggan AL HIJAZ',
        phone: o.customerPhone || '0821-xxxx-xxxx',
        organization: o.organization || '-',
        orders: [o],
      });
    }
  });

  const result: ClassifiedCustomerItem[] = [];

  map.forEach((item, id) => {
    // Urutkan pesanan dari yang paling baru
    const sortedOrders = [...item.orders].sort((a, b) => {
      const dateA = a.orderDate || a.createdAt || '';
      const dateB = b.orderDate || b.createdAt || '';
      return String(dateB).localeCompare(String(dateA));
    });

    const latest = sortedOrders[0] || {};
    const totalOrders = sortedOrders.length;
    const totalQtyPcs = sortedOrders.reduce((acc, o) => acc + (o.totalQty || 0), 0);
    const totalSpend = sortedOrders.reduce((acc, o) => acc + (o.totalPrice || 0), 0);

    const segment = detectCustomerSegment(item.organization, item.name);

    // Kriteria follow-up
    let needsFollowUp = false;
    let followUpReason: string | undefined;

    const hasWaitingDp = sortedOrders.some((o) => o.productionStatus === 'WAITING_DP');
    const hasWaitingPelunasan = sortedOrders.some((o) => o.productionStatus === 'WAITING_FINAL_PAYMENT');
    const hasWaitingApproval = sortedOrders.some((o) => o.productionStatus === 'WAITING_APPROVAL');

    if (hasWaitingDp) {
      needsFollowUp = true;
      followUpReason = 'Menunggu DP 50% untuk kunci antrean';
    } else if (hasWaitingPelunasan) {
      needsFollowUp = true;
      followUpReason = 'Pesanan Beres QC, Siap Tagih Pelunasan';
    } else if (hasWaitingApproval) {
      needsFollowUp = true;
      followUpReason = 'Menunggu Persetujuan (ACC) Mockup Desain';
    }

    result.push({
      id,
      name: item.name,
      phone: item.phone,
      organization: item.organization,
      segment,
      totalOrders,
      totalQtyPcs,
      totalSpend,
      lastOrderDate: latest.orderDate ? String(latest.orderDate).split('T')[0] : new Date().toISOString().split('T')[0],
      lastSpkNumber: latest.spkNumber || latest.id || '-',
      lastProduct: latest.productType || 'Pakaian Custom',
      latestStatus: latest.productionStatus || 'WAITING_DP',
      needsFollowUp,
      followUpReason,
      orders: sortedOrders,
    });
  });

  // Urutkan dari total PCS dan Spend tertinggi (Leaderboard)
  return result.sort((a, b) => b.totalQtyPcs - a.totalQtyPcs || b.totalSpend - a.totalSpend);
}
