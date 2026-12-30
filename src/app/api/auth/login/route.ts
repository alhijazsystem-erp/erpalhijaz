import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb, saveOfficialEmployeesDb } from '@/lib/dbClient';
import { INITIAL_OFFICIAL_EMPLOYEES } from '@/lib/officialEmployeesData';
import { checkRateLimit } from '@/lib/security';
import { hashPassword, verifyPassword } from '@/lib/passwordHash';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  getClientIp,
  getVerifiedSession,
  sanitizeEmployeeForClient,
  signErpSessionToken,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

function ensureEmployeesSeeded() {
  let list = getOfficialEmployeesDb();
  if (!Array.isArray(list) || list.length === 0) {
    list = [...INITIAL_OFFICIAL_EMPLOYEES];
    saveOfficialEmployeesDb(list);
  }
  return list;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`auth_login_${ip}`, 20, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: 'Terlalu banyak percobaan login. Silakan tunggu 15 menit demi keamanan sistem.',
        },
        { status: 429, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json().catch(() => ({}));
    const method = String(body.method || 'password').toLowerCase();
    const rawUsername = String(body.username || '').trim().toLowerCase();

    if (!rawUsername) {
      return NextResponse.json(
        { success: false, message: 'Username akun wajib diisi.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const userRate = checkRateLimit(`auth_user_${rawUsername}_${ip}`, 10, 15 * 60 * 1000);
    if (!userRate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: 'Akun dikunci sementara selama 15 menit karena terlalu banyak percobaan gagal.',
        },
        { status: 429, headers: NO_STORE_HEADERS }
      );
    }

    const employees = ensureEmployeesSeeded();
    const matchedEmp = employees.find(
      (emp) => emp.username && emp.username.toLowerCase() === rawUsername
    );

    if (!matchedEmp || matchedEmp.status === 'NONAKTIF') {
      return NextResponse.json(
        { success: false, message: 'Username atau kredensial tidak valid / akun nonaktif.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (method === 'password') {
      const password = String(body.password || '').trim();
      const { valid, needsRehash } = verifyPassword(password, matchedEmp.password);
      if (!password || !valid) {
        return NextResponse.json(
          { success: false, message: 'Username atau password tidak sesuai. Pastikan akun divisi Anda benar.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
      if (needsRehash) {
        matchedEmp.password = hashPassword(password);
        saveOfficialEmployeesDb(employees);
      }
    } else if (method === 'fingerprint') {
      const credId = String(body.credentialId || '').trim();
      const storedCredId = String(matchedEmp.webauthnCredentialId || '').trim();
      if (!credId || !storedCredId || credId !== storedCredId) {
        return NextResponse.json(
          {
            success: false,
            message: 'Sidik jari perangkat belum terdaftar/cocok untuk akun ini. Silakan login memakai Password dulu.',
          },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
    } else if (method === 'face') {
      const confidence = Number(body.confidence || 0);
      const hasEnrolled = Boolean(
        (matchedEmp.enrolledFaceUrl && matchedEmp.enrolledFaceUrl.trim()) ||
          (matchedEmp.avatar && matchedEmp.avatar.trim())
      );
      if (!hasEnrolled || !Number.isFinite(confidence) || confidence < 55) {
        return NextResponse.json(
          { success: false, message: 'Verifikasi wajah tidak memenuhi ambang kecocokan minimum (55%).' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
    } else if (method === 'role_switch') {
      // Hanya Owner yang sedang aktif login yang boleh beralih cepat via Navbar jika dibutuhkan
      const existingSession = await getVerifiedSession(request);
      if (!existingSession || existingSession.div !== 'owner') {
        return NextResponse.json(
          { success: false, message: 'Akses beralih akun memerlukan otorisasi Owner aktif.' },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }
    } else {
      return NextResponse.json(
        { success: false, message: 'Metode otentikasi tidak dikenal.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const token = await signErpSessionToken({
      uid: matchedEmp.id,
      uname: matchedEmp.username,
      div: matchedEmp.division,
    });

    const isHttps =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.url.startsWith('https://');

    const response = NextResponse.json(
      {
        success: true,
        employee: sanitizeEmployeeForClient(matchedEmp, matchedEmp.division, matchedEmp.id),
      },
      { headers: NO_STORE_HEADERS }
    );

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    return response;
  } catch (error) {
    console.error('[POST /api/auth/login] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada proses otentikasi server.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
