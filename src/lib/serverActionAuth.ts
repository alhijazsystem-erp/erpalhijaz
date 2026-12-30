import { cookies } from 'next/headers';
import {
  ErpSessionPayload,
  SESSION_COOKIE_NAME,
  hasAllowedRole,
  verifyErpSessionToken,
} from './serverAuth';

/**
 * Mengambil sesi terverifikasi dari HTTP-only cookie pada Next.js Server Actions.
 */
export async function getServerActionSession(): Promise<ErpSessionPayload | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return await verifyErpSessionToken(token);
  } catch {
    return null;
  }
}

/**
 * Memastikan pemanggil Server Action memiliki sesi login valid & role yang diizinkan.
 */
export async function requireServerActionSession(
  allowedRoles?: readonly string[],
  customError?: string
): Promise<{ session: ErpSessionPayload; error?: never } | { session?: never; error: string }> {
  const session = await getServerActionSession();
  if (!session) {
    return { error: 'Unauthorized: Sesi login diperlukan untuk menjalankan aksi ini.' };
  }
  if (allowedRoles && allowedRoles.length > 0 && !hasAllowedRole(session, allowedRoles)) {
    return {
      error:
        customError ||
        `Akses ditolak (RBAC): Divisi "${session.div}" tidak berwenang untuk aksi ini.`,
    };
  }
  return { session };
}
