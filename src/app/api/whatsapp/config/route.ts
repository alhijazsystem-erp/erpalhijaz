import { NextResponse } from 'next/server';
import { getWhatsappGatewayConfig, updateWhatsappGatewayConfig } from '@/lib/dbClient';

export async function GET() {
  try {
    const config = getWhatsappGatewayConfig();
    return NextResponse.json({ success: true, config });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil konfigurasi gateway' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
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
