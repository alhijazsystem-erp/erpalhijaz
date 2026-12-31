/**
 * AL HIJAZ GARMENT ERP - Cryptographic Server Session & Authorization Engine
 * Menggunakan Web Crypto HMAC-SHA256 agar berjalan konsisten di Edge Middleware dan Node API Routes.
 */

export const SESSION_COOKIE_NAME = 'alhijaz_erp_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam sesi kerja

export interface ErpSessionPayload {
  uid: string;
  uname: string;
  div: string;
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  return (
    process.env.ERP_SESSION_SECRET ||
    process.env.ARMEY_SESSION_SECRET ||
    'AlHijazGarmentERP_2026_DefaultSessionSecret_9xK7mP2qR8vW4nT6'
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(getSessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signErpSessionToken(payload: Omit<ErpSessionPayload, 'iat' | 'exp'>): Promise<string> {
  const now = Date.now();
  const fullPayload: ErpSessionPayload = {
    ...payload,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey();
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyErpSessionToken(token: string | undefined | null): Promise<ErpSessionPayload | null> {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey();
    const expectedBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
    const expectedB64 = toBase64Url(new Uint8Array(expectedBuf));

    if (expectedB64.length !== sigB64.length) return null;
    let diff = 0;
    for (let i = 0; i < expectedB64.length; i++) {
      diff |= expectedB64.charCodeAt(i) ^ sigB64.charCodeAt(i);
    }
    if (diff !== 0) return null;

    const payloadBytes = fromBase64Url(payloadB64);
    if (!payloadBytes) return null;
    const decoded = JSON.parse(new TextDecoder().decode(payloadBytes)) as ErpSessionPayload;

    if (!decoded || !decoded.uid || !decoded.div || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch (err) {
    console.error('[verifyErpSessionToken] Error:', err);
    return null;
  }
}

export function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getVerifiedSession(request: Request): Promise<ErpSessionPayload | null> {
  const token = extractCookieValue(request.headers.get('cookie'), SESSION_COOKIE_NAME);
  return verifyErpSessionToken(token);
}

export const ROLE_GROUPS = {
  OWNER_ONLY: ['owner'],
  ADMIN_OWNER: ['owner', 'admin'],
  FINANCE: ['owner', 'admin'],
  PAYMENT_RECORDER: ['owner', 'admin', 'marketing'],
  INVENTORY_WRITE: ['owner', 'admin', 'purchasing', 'gudang', 'produksi', 'ppic', 'admin_ppic', 'admin_produksi', 'spv_cutting', 'spv_produksi'],
  MITRA_INTERNAL: ['owner', 'admin', 'produksi', 'ppic', 'admin_ppic', 'admin_produksi', 'spv_produksi', 'qc_inline', 'gudang'],
  RESELLER_ADMIN: ['owner', 'admin', 'marketing'],
} as const;

export function hasAllowedRole(session: ErpSessionPayload | null, allowedRoles?: readonly string[]): boolean {
  if (!session) return false;
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(String(session.div || '').toLowerCase());
}

/**
 * Helper otorisasi terpusat untuk API Routes.
 * Mengembalikan { session } jika lolos, atau { errorResponse } (401/403) jika ditolak.
 */
export async function requireApiSession(
  request: Request,
  allowedRoles?: readonly string[],
  customForbiddenMsg?: string
): Promise<{ session: ErpSessionPayload; errorResponse?: never } | { session?: never; errorResponse: Response }> {
  const session = await getVerifiedSession(request);
  if (!session) {
    return {
      errorResponse: new Response(
        JSON.stringify({
          success: false,
          message: 'Unauthorized: Sesi login tidak valid atau telah kedaluwarsa.',
        }),
        {
          status: 401,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasAllowedRole(session, allowedRoles)) {
    return {
      errorResponse: new Response(
        JSON.stringify({
          success: false,
          message:
            customForbiddenMsg ||
            `Akses ditolak (RBAC): Divisi "${session.div}" tidak memiliki otorisasi untuk aksi ini.`,
        }),
        {
          status: 403,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      ),
    };
  }

  return { session };
}

/**
 * Hapus / samarkan data super sensitif karyawan sebelum dikirim ke client.
 * Password TIDAK PERNAH dikirim keluar dari server.
 */
export function sanitizeEmployeeForClient<T extends Record<string, any>>(
  emp: T,
  viewerDivision?: string,
  viewerId?: string
): T & { hasPassword?: boolean } {
  const isPriv = viewerDivision === 'owner' || viewerDivision === 'admin' || emp.id === viewerId;
  const { password, ...rest } = emp;
  const safeBase: any = {
    ...rest,
    password: '',
    hasPassword: Boolean(password && String(password).length > 0),
  };

  if (!isPriv) {
    safeBase.nik = rest.nik ? String(rest.nik).slice(0, 4) + '••••••••••••' : '';
    safeBase.bankAccount = rest.bankAccount ? '••••' + String(rest.bankAccount).slice(-4) : '';
    safeBase.baseSalary = 0;
    safeBase.address = 'Terlindungi (Privat HRD)';
    safeBase.emergencyContact = '';
  }

  return safeBase;
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const xri = request.headers.get('x-real-ip');
  if (xri) return xri.trim();
  return 'unknown';
}
