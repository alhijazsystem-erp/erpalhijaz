import fs from 'fs';
import path from 'path';
import { broadcastRealtimeUpdate } from './realtimeHub';

export interface WebVisitorRecord {
  id: string;
  visitorId: string;
  timestamp: number;
  isoString: string;
  path: string;
  pageTitle?: string;
  referrer?: string;
  referrerSource: 'instagram' | 'tiktok' | 'google' | 'whatsapp' | 'facebook' | 'direct' | 'other';
  device: 'mobile' | 'desktop' | 'tablet';
  browser?: string;
  os?: string;
  userAgent?: string;
  ipHash?: string;
  city?: string;
  country?: string;
  year: number;
  month: number; // 1 - 12
  dateStr: string; // 'YYYY-MM-DD'
  dayOfWeek: number; // 0 (Minggu) - 6 (Sabtu)
  dayName: 'Minggu' | 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  hour: number; // 0 - 23
  minute: number; // 0 - 59
}

export interface AnalyticsFilterParams {
  year?: number;
  month?: number;
  dayName?: string;
  dateStr?: string;
  startDate?: string;
  endDate?: string;
  hour?: number;
  referrerSource?: string;
  device?: string;
}

export interface AnalyticsSummary {
  totalPageviews: number;
  uniqueVisitors: number;
  activeNow: number;
  todayPageviews: number;
  todayUnique: number;
  hourlyBreakdown: { hour: number; label: string; pageviews: number; uniqueVisitors: number }[];
  dayOfWeekBreakdown: { dayIndex: number; dayName: string; pageviews: number; uniqueVisitors: number }[];
  dateBreakdown: { dateStr: string; label: string; pageviews: number; uniqueVisitors: number }[];
  monthlyBreakdown: { month: number; label: string; pageviews: number; uniqueVisitors: number }[];
  sourceBreakdown: { source: string; label: string; count: number; percentage: number }[];
  deviceBreakdown: { device: string; label: string; count: number; percentage: number }[];
  topPages: { path: string; count: number; percentage: number }[];
  recentVisits: WebVisitorRecord[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const ANALYTICS_FILE = path.join(DATA_DIR, 'armey_web_analytics.json');

const DAY_NAMES: ('Minggu' | 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu')[] = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Tanggal acuan: Hari Minggu pekan ini (11 Oktober 2026 00:00:00 WIB)
// Hanya kunjungan riil dari Minggu ini dan seterusnya yang dihitung
const MIN_REAL_VISIT_TIMESTAMP = new Date('2026-10-11T00:00:00+07:00').getTime();

// Kosongkan seluruh data analitik bawaan/dummy
export function clearAllVisits(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ANALYTICS_FILE, '[]', 'utf-8');
  } catch (err) {
    console.error('[AnalyticsService] Error clearing analytics file:', err);
  }
}

// Baca database dari file (100% data riil tanpa data bawaan)
export function loadAllVisits(): WebVisitorRecord[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (!fs.existsSync(ANALYTICS_FILE)) {
      fs.writeFileSync(ANALYTICS_FILE, '[]', 'utf-8');
      return [];
    }

    const raw = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      fs.writeFileSync(ANALYTICS_FILE, '[]', 'utf-8');
      return [];
    }

    // Filter murni 100% riil:
    // 1. Buang semua data bawaan/seed dummy (visitorId diawali 'usr-')
    // 2. Hanya ambil kunjungan dari hari Minggu pekan ini (11 Oktober 2026) dan seterusnya
    const realVisits = parsed.filter((v: WebVisitorRecord) => {
      if (!v || typeof v !== 'object') return false;
      // Buang data dummy bawaan 'usr-1', 'usr-2', dst.
      if (typeof v.visitorId === 'string' && /^usr-\d+$/.test(v.visitorId)) {
        return false;
      }
      // Pastikan dari hari Minggu pekan ini dan seterusnya
      if (typeof v.timestamp === 'number' && v.timestamp < MIN_REAL_VISIT_TIMESTAMP) {
        return false;
      }
      return true;
    });

    // Jika ada data dummy bawaan yang terdeteksi, perbarui file agar bersih permanen
    if (realVisits.length !== parsed.length) {
      fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(realVisits, null, 2), 'utf-8');
    }

    return realVisits.sort((a, b) => b.timestamp - a.timestamp);
  } catch (err) {
    console.error('[AnalyticsService] Error reading analytics file:', err);
    return [];
  }
}

// Simpan kunjungan baru ke file & siarkan via SSE
export function recordNewVisit(data: {
  visitorId: string;
  path: string;
  pageTitle?: string;
  referrer?: string;
  device?: string;
  browser?: string;
  os?: string;
  userAgent?: string;
  ip?: string;
  city?: string;
  country?: string;
}): WebVisitorRecord {
  const visits = loadAllVisits();
  const now = new Date();

  // Parsing sumber referrer (Multi-layer detection: Referrer Header, In-App Browser UA, dan Query/UTM)
  let refSource: WebVisitorRecord['referrerSource'] = 'direct';
  const ref = (data.referrer || '').toLowerCase();
  const pathLower = (data.path || '').toLowerCase();
  const ua = (data.userAgent || '').toLowerCase();

  // 1. Deteksi Instagram (Referrer, In-App Browser UA, IGSHID, atau UTM)
  if (
    ref.includes('instagram.com') ||
    ref.includes('l.instagram') ||
    ua.includes('instagram') ||
    pathLower.includes('igshid') ||
    pathLower.includes('utm_source=instagram') ||
    pathLower.includes('ref=instagram') ||
    pathLower.includes('ref=ig')
  ) {
    refSource = 'instagram';
  }
  // 2. Deteksi TikTok (Referrer, In-App Browser UA, Bytedance WebView, TTCLID, atau UTM)
  else if (
    ref.includes('tiktok.com') ||
    ua.includes('tiktok') ||
    ua.includes('bytedance') ||
    ua.includes('musical_ly') ||
    pathLower.includes('ttclid') ||
    pathLower.includes('utm_source=tiktok') ||
    pathLower.includes('ref=tiktok')
  ) {
    refSource = 'tiktok';
  }
  // 3. Deteksi WhatsApp
  else if (
    ref.includes('whatsapp') ||
    ref.includes('wa.me') ||
    ref.includes('api.whatsapp') ||
    pathLower.includes('utm_source=whatsapp') ||
    pathLower.includes('ref=wa')
  ) {
    refSource = 'whatsapp';
  }
  // 4. Deteksi Google
  else if (
    ref.includes('google.com') ||
    ref.includes('google.co.id') ||
    pathLower.includes('gclid') ||
    pathLower.includes('utm_source=google')
  ) {
    refSource = 'google';
  }
  // 5. Deteksi Facebook
  else if (
    ref.includes('facebook.com') ||
    ref.includes('fb.me') ||
    ua.includes('fban') ||
    ua.includes('fbav') ||
    pathLower.includes('fbclid') ||
    pathLower.includes('utm_source=facebook')
  ) {
    refSource = 'facebook';
  }
  // 6. Sumber Luar Lainnya
  else if (ref.length > 0 && !ref.includes('www.alhijaz-management-system.com') && !ref.includes('localhost')) {
    refSource = 'other';
  }

  // Parsing device
  let dev: WebVisitorRecord['device'] = 'desktop';
  if (data.device === 'mobile' || /android|iphone|ipad|ipod|mobile/i.test(ua)) {
    dev = 'mobile';
  } else if (data.device === 'tablet' || /tablet|ipad/i.test(ua)) {
    dev = 'tablet';
  }

  const dayOfWeek = now.getDay();
  const dateStr = now.toISOString().split('T')[0];

  const newRecord: WebVisitorRecord = {
    id: `vis-${now.getTime()}-${Math.random().toString(36).substr(2, 6)}`,
    visitorId: data.visitorId || `anon-${Math.random().toString(36).substr(2, 8)}`,
    timestamp: now.getTime(),
    isoString: now.toISOString(),
    path: data.path || '/',
    pageTitle: data.pageTitle || 'AL HIJAZ GARMENT - Official Website',
    referrer: data.referrer,
    referrerSource: refSource,
    device: dev,
    browser: data.browser || (ua.includes('chrome') ? 'Chrome' : ua.includes('safari') ? 'Safari' : 'Browser'),
    os: data.os || (ua.includes('windows') ? 'Windows' : ua.includes('android') ? 'Android' : ua.includes('iphone') ? 'iOS' : 'OS'),
    userAgent: data.userAgent,
    city: data.city || 'Indonesia',
    country: data.country || 'ID',
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    dateStr,
    dayOfWeek,
    dayName: DAY_NAMES[dayOfWeek],
    hour: now.getHours(),
    minute: now.getMinutes(),
  };

  // Simpan di posisi paling atas
  visits.unshift(newRecord);

  // Batasi penyimpanan riwayat maksimum 10.000 log untuk efisiensi disk
  const trimmed = visits.slice(0, 10000);

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
  } catch (saveErr) {
    console.error('[AnalyticsService] Error saving new visit:', saveErr);
  }

  // SIARKAN SECARA REAL-TIME KE SELURUH DASHBOARD (OWNER, ADMIN, MARKETING)
  try {
    broadcastRealtimeUpdate({
      type: 'WEBSITE_VISITOR_EVENT',
      visit: newRecord,
      timestamp: Date.now(),
    });
  } catch (bErr) {
    console.warn('[AnalyticsService] Broadcast error:', bErr);
  }

  return newRecord;
}

// Hitung statistik & visualisasi berdasarkan filter yang dipilih pengguna
export function getFilteredAnalyticsSummary(filters: AnalyticsFilterParams = {}): AnalyticsSummary {
  const allVisits = loadAllVisits();
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  // 1. Terapkan filter
  let filtered = allVisits;

  if (filters.year) {
    filtered = filtered.filter((v) => v.year === Number(filters.year));
  }

  if (filters.month) {
    filtered = filtered.filter((v) => v.month === Number(filters.month));
  }

  if (filters.dayName && filters.dayName !== 'ALL') {
    filtered = filtered.filter((v) => v.dayName.toLowerCase() === filters.dayName?.toLowerCase());
  }

  if (filters.dateStr) {
    filtered = filtered.filter((v) => v.dateStr === filters.dateStr);
  } else if (filters.startDate || filters.endDate) {
    if (filters.startDate) {
      filtered = filtered.filter((v) => v.dateStr >= filters.startDate!);
    }
    if (filters.endDate) {
      filtered = filtered.filter((v) => v.dateStr <= filters.endDate!);
    }
  }

  if (filters.hour !== undefined && filters.hour !== -1) {
    filtered = filtered.filter((v) => v.hour === Number(filters.hour));
  }

  if (filters.referrerSource && filters.referrerSource !== 'ALL') {
    filtered = filtered.filter((v) => v.referrerSource.toLowerCase() === filters.referrerSource?.toLowerCase());
  }

  if (filters.device && filters.device !== 'ALL') {
    filtered = filtered.filter((v) => v.device.toLowerCase() === filters.device?.toLowerCase());
  }

  // 2. Metrik Utama
  const totalPageviews = filtered.length;
  const uniqueVisitorSet = new Set(filtered.map((v) => v.visitorId));
  const uniqueVisitors = uniqueVisitorSet.size;

  // Pengunjung Aktif Saat Ini (Kunjungan dalam 5 menit terakhir)
  const fiveMinutesAgo = now.getTime() - 5 * 60 * 1000;
  const activeNowSet = new Set(
    allVisits.filter((v) => v.timestamp >= fiveMinutesAgo).map((v) => v.visitorId)
  );
  const activeNow = activeNowSet.size;

  // Kunjungan Hari Ini
  const todayVisits = allVisits.filter((v) => v.dateStr === todayStr);
  const todayPageviews = todayVisits.length;
  const todayUnique = new Set(todayVisits.map((v) => v.visitorId)).size;

  // 3. Hourly Breakdown (00:00 s/d 23:00)
  const hourlyBreakdown = Array.from({ length: 24 }, (_, h) => {
    const visitsAtHour = filtered.filter((v) => v.hour === h);
    const uAtHour = new Set(visitsAtHour.map((v) => v.visitorId)).size;
    return {
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      pageviews: visitsAtHour.length,
      uniqueVisitors: uAtHour,
    };
  });

  // 4. Day of Week Breakdown (Senin s/d Minggu)
  // Urutkan mulai dari Senin (1) s/d Minggu (0)
  const dayOrder = [1, 2, 3, 4, 5, 6, 0];
  const dayOfWeekBreakdown = dayOrder.map((dayIdx) => {
    const visitsAtDay = filtered.filter((v) => v.dayOfWeek === dayIdx);
    const uAtDay = new Set(visitsAtDay.map((v) => v.visitorId)).size;
    return {
      dayIndex: dayIdx,
      dayName: DAY_NAMES[dayIdx],
      pageviews: visitsAtDay.length,
      uniqueVisitors: uAtDay,
    };
  });

  // 5. Date Breakdown (Per Tanggal Berurutan)
  const dateMap = new Map<string, { pageviews: number; uSet: Set<string> }>();
  filtered.forEach((v) => {
    const cur = dateMap.get(v.dateStr) || { pageviews: 0, uSet: new Set<string>() };
    cur.pageviews++;
    cur.uSet.add(v.visitorId);
    dateMap.set(v.dateStr, cur);
  });

  const sortedDates = Array.from(dateMap.keys()).sort();
  const dateBreakdown = sortedDates.map((dStr) => {
    const val = dateMap.get(dStr)!;
    const parts = dStr.split('-');
    const label = `${parts[2]}/${parts[1]}`;
    return {
      dateStr: dStr,
      label,
      pageviews: val.pageviews,
      uniqueVisitors: val.uSet.size,
    };
  });

  // 6. Monthly Breakdown (Januari s/d Desember)
  const monthlyBreakdown = Array.from({ length: 12 }, (_, mIdx) => {
    const m = mIdx + 1;
    const vAtMonth = filtered.filter((v) => v.month === m);
    return {
      month: m,
      label: MONTH_NAMES[mIdx],
      pageviews: vAtMonth.length,
      uniqueVisitors: new Set(vAtMonth.map((v) => v.visitorId)).size,
    };
  });

  // 7. Source Breakdown (Instagram, TikTok, Google, dll.)
  const sourceMap = new Map<string, number>();
  filtered.forEach((v) => {
    sourceMap.set(v.referrerSource, (sourceMap.get(v.referrerSource) || 0) + 1);
  });

  const SOURCE_LABELS: Record<string, string> = {
    instagram: 'Instagram @armey_custom',
    tiktok: 'TikTok @alhijazgarment',
    google: 'Google Search / SEO',
    whatsapp: 'WhatsApp Direct / Chat',
    facebook: 'Facebook Ads / Post',
    direct: 'Direct (Langsung Ketik URL)',
    other: 'Rujukan Lainnya',
  };

  const sourceBreakdown = Array.from(sourceMap.entries())
    .map(([source, count]) => ({
      source,
      label: SOURCE_LABELS[source] || source,
      count,
      percentage: totalPageviews > 0 ? Math.round((count / totalPageviews) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // 8. Device Breakdown
  const deviceMap = new Map<string, number>();
  filtered.forEach((v) => {
    deviceMap.set(v.device, (deviceMap.get(v.device) || 0) + 1);
  });

  const DEVICE_LABELS: Record<string, string> = {
    mobile: 'Smartphone (HP Android & iOS)',
    desktop: 'Komputer / Laptop (PC)',
    tablet: 'Tablet / iPad',
  };

  const deviceBreakdown = Array.from(deviceMap.entries())
    .map(([device, count]) => ({
      device,
      label: DEVICE_LABELS[device] || device,
      count,
      percentage: totalPageviews > 0 ? Math.round((count / totalPageviews) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // 9. Top Pages
  const pageMap = new Map<string, number>();
  filtered.forEach((v) => {
    pageMap.set(v.path, (pageMap.get(v.path) || 0) + 1);
  });

  const topPages = Array.from(pageMap.entries())
    .map(([pathUrl, count]) => ({
      path: pathUrl,
      count,
      percentage: totalPageviews > 0 ? Math.round((count / totalPageviews) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // 10. Recent Live Visits (25 Terakhir)
  const recentVisits = filtered.slice(0, 25);

  return {
    totalPageviews,
    uniqueVisitors,
    activeNow,
    todayPageviews,
    todayUnique,
    hourlyBreakdown,
    dayOfWeekBreakdown,
    dateBreakdown,
    monthlyBreakdown,
    sourceBreakdown,
    deviceBreakdown,
    topPages,
    recentVisits,
  };
}
