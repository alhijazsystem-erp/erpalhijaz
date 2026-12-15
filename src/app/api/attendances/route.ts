import { NextResponse } from 'next/server';
import { getAttendances, addAttendance, updateAttendance } from '@/lib/dbClient';

export async function GET() {
  try {
    const list = getAttendances();
    return NextResponse.json({ success: true, data: list });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil data absensi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const item = addAttendance(body);
    return NextResponse.json({ success: true, message: 'Absensi vermuk berhasil disimpan ke database', data: item });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mencatat absensi' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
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
