import { NextResponse } from 'next/server';
import { getWhatsappGatewayConfig, updateWhatsappGatewayConfig } from '@/lib/dbClient';
import { ROLE_GROUPS, requireApiSession } from '@/lib/serverAuth';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(
      request,
      ROLE_GROUPS.ADMIN_OWNER,
      'Akses ditolak: Hanya Admin & Owner yang berhak melihat konfigurasi WhatsApp Gateway.'
    );
    if (auth.errorResponse) return auth.errorResponse;

    const config = getWhatsappGatewayConfig();
    return NextResponse.json({ success: true, config });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil konfigurasi gateway' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiSession(
      request,
      ROLE_GROUPS.ADMIN_OWNER,
      'Akses ditolak: Hanya Admin & Owner yang berhak mengubah konfigurasi WhatsApp Gateway.'
    );
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const updated = updateWhatsappGatewayConfig(body);
    return NextResponse.json({
      success: true,
      message: 'Konfigurasi WhatsApp Gateway berhasil disimpan ke database',
      config: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: 'Gagal memperbarui konfigurasi gateway' }, { status: 500 });
  }
}
