import { NextResponse } from 'next/server';
import { 
  getPasswordRequests, 
  addPasswordRequest, 
  resolvePasswordRequest 
} from '@/lib/dbClient';
import { ROLE_GROUPS, requireApiSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(
      request,
      ROLE_GROUPS.ADMIN_OWNER,
      'Akses ditolak: Hanya Admin & Owner yang berhak melihat daftar permintaan reset password.'
    );
    if (auth.errorResponse) return auth.errorResponse;
    const list = getPasswordRequests();
    return NextResponse.json({
      success: true,
      data: list,
      pendingCount: list.filter((r) => r.status === 'PENDING').length,
      timestamp: Date.now(),
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      }
    });
  } catch (error: any) {
    console.error('[API Password Requests GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat permintaan password', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === 'resolve' && body.id) {
      const auth = await requireApiSession(
        request,
        ROLE_GROUPS.ADMIN_OWNER,
        'Akses ditolak: Hanya Admin & Owner yang berhak menyelesaikan permintaan reset password.'
      );
      if (auth.errorResponse) return auth.errorResponse;

      const resolved = resolvePasswordRequest(body.id);
      return NextResponse.json({
        success: true,
        message: 'Permintaan bantuan password telah ditandai selesai',
        resolved,
      });
    }

    if (!body.employeeId || !body.division || !body.username) {
      return NextResponse.json(
        { success: false, message: 'Data divisi, employeeId, dan username wajib diisi' },
        { status: 400 }
      );
    }

    const created = addPasswordRequest({
      employeeId: body.employeeId,
      employeeName: body.employeeName || body.username,
      division: body.division,
      username: body.username,
      passwordHint: body.passwordHint || '',
      message: body.message || 'Lupa password login workstation',
    });

    return NextResponse.json({
      success: true,
      message: 'Permintaan bantuan password berhasil dikirim ke Admin & Keuangan',
      data: created,
    });
  } catch (error: any) {
    console.error('[API Password Requests POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memproses permintaan password', error: error?.message },
      { status: 500 }
    );
  }
}
