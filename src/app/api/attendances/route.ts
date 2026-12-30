import { NextResponse } from 'next/server';
import { getAttendances, addAttendance, updateAttendance } from '@/lib/dbClient';
import { ROLE_GROUPS, hasAllowedRole, requireApiSession } from '@/lib/serverAuth';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(request);
    if (auth.errorResponse) return auth.errorResponse;

    const list = getAttendances();
    const isAdminOrOwner = hasAllowedRole(auth.session, ROLE_GROUPS.ADMIN_OWNER);
    const filtered = isAdminOrOwner
      ? list
      : list.filter((a: any) => a?.employeeId === auth.session.uid || a?.userId === auth.session.uid);

    return NextResponse.json({ success: true, data: filtered });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil data absensi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiSession(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const isAdminOrOwner = hasAllowedRole(auth.session, ROLE_GROUPS.ADMIN_OWNER);
    const safeBody = isAdminOrOwner
      ? body
      : {
          ...body,
          employeeId: auth.session.uid,
          userId: auth.session.uid,
        };

    const item = addAttendance(safeBody);
    return NextResponse.json({ success: true, message: 'Absensi vermuk berhasil disimpan ke database', data: item });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mencatat absensi' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireApiSession(
      request,
      ROLE_GROUPS.ADMIN_OWNER,
      'Akses ditolak: Hanya Admin & Owner yang berhak mengoreksi data/denda absensi.'
    );
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { id, ...updates } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID absensi wajib disertakan' }, { status: 400 });
    }
    const updated = updateAttendance(id, updates);
    return NextResponse.json({ 
      success: true, 
      message: 'Koreksi denda & catatan presensi berhasil disimpan', 
      data: updated 
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal memperbarui data absensi' }, { status: 500 });
  }
}
