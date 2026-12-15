import { NextResponse } from 'next/server';
import { getCustomersDb, saveCustomerDb, deleteCustomerDb, ManualCustomerRecord } from '@/lib/dbClient';

export async function GET() {
  try {
    const customers = getCustomersDb();
    return NextResponse.json({
      success: true,
      data: customers,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil database konsumen', error: error?.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body: ManualCustomerRecord = await request.json();
    if (!body || !body.name || !body.phone) {
      return NextResponse.json({ success: false, message: 'Nama dan nomor telepon wajib diisi' }, { status: 400 });
    }

    const saved = saveCustomerDb(body);
    return NextResponse.json({
      success: true,
      data: saved,
      message: 'Data konsumen berhasil disimpan ke server',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal menyimpan data konsumen', error: error?.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id') || searchParams.get('key');
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID/Key konsumen wajib disertakan' }, { status: 400 });
    }

    const ok = deleteCustomerDb(id);
    return NextResponse.json({
      success: ok,
      message: ok ? 'Konsumen berhasil dihapus dari server' : 'Konsumen tidak ditemukan',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal menghapus data konsumen', error: error?.message }, { status: 500 });
  }
}
