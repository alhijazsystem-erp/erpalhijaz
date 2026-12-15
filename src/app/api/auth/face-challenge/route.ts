import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb } from '@/lib/dbClient';
import { checkRateLimit } from '@/lib/security';
import { getClientIp } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`face_chal_${ip}`, 15, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, message: 'Terlalu banyak permintaan. Coba lagi beberapa menit.' },
        { status: 429, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawUsername = String(body.username || '').trim().toLowerCase();
    if (!rawUsername) {
      return NextResponse.json(
        { success: false, message: 'Username wajib diisi.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const employees = getOfficialEmployeesDb();
    const emp = employees.find((e) => e.username && e.username.toLowerCase() === rawUsername);
    if (!emp || emp.status === 'NONAKTIF') {
      return NextResponse.json(
        { success: false, message: 'Profil biometrik wajah karyawan tidak ditemukan.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const referenceFaceUrl = emp.enrolledFaceUrl || emp.avatar || '';
    if (!referenceFaceUrl) {
      return NextResponse.json(
        { success: false, message: 'Karyawan ini belum memiliki foto wajah terdaftar.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        fullName: emp.fullName,
        referenceFaceUrl,
        hasCredentialId: Boolean(emp.webauthnCredentialId),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: 'Gagal memeriksa profil biometrik.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
