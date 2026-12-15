import { NextResponse } from 'next/server';
import { 
  getPasswordRequests, 
  addPasswordRequest, 
  resolvePasswordRequest 
} from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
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
