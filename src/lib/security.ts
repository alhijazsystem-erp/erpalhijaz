/**
 * AL HIJAZ ERP - Enterprise Security & Cyber Defense Module
 * Perlindungan Anti-XSS, Anti-Injection, Payload Validation, dan Rate Limiting
 */

// 1. Pembersih Karakter Berbahaya (Anti-XSS & Script Injection Filter)
export function sanitizeString(input: unknown, maxLength: number = 2000): string {
  if (typeof input !== 'string') return '';
  
  // Potong jika melebihi batas panjang yang wajar
  let sanitized = input.slice(0, maxLength);

  // Bersihkan tag script, iframe, object, embed, dan event listener JavaScript berbahaya
  sanitized = sanitized
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/data:text\/html/gi, '');

  return sanitized.trim();
}

// 2. Sanitasi Rekursif untuk Seluruh Object Payload Masuk
export function sanitizePayload<T>(data: T): T {
  if (data === null || data === undefined) return data;

  if (typeof data === 'string') {
    return sanitizeString(data) as unknown as T;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizePayload(item)) as unknown as T;
  }

  if (typeof data === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      // Izinkan data URL base64 audio/gambar terverifikasi
      if (typeof value === 'string' && (value.startsWith('data:audio/') || value.startsWith('data:image/'))) {
        cleaned[key] = value.slice(0, 1500000); // Maksimal 1.5MB per media
      } else {
        cleaned[key] = sanitizePayload(value);
      }
    }
    return cleaned as T;
  }

  return data;
}

// 3. In-Memory Request Rate Limiter (Proteksi Anti-DDoS, Spamming, dan Brute Force)
interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

export function checkRateLimit(
  identifier: string, 
  maxRequests: number = 150, 
  windowMs: number = 60000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  // Bersihkan cache lama jika store terlalu besar (> 5000 entries)
  if (rateLimitStore.size > 5000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetTime < now) rateLimitStore.delete(k);
    }
  }

  if (!entry || entry.resetTime < now) {
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: maxRequests - entry.count };
}

// 4. Validasi Daftar Role Resmi AL HIJAZ
export const VALID_ROLES = new Set([
  'owner',
  'admin',
  'marketing',
  'desain',
  'purchasing',
  'produksi',
  'content',
  'digital_marketing',
  'shipping',
]);

export function isValidRole(role: string): boolean {
  return VALID_ROLES.has((role || '').toLowerCase().trim());
}
