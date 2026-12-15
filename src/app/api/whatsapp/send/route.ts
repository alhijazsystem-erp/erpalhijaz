import { NextResponse } from 'next/server';
import { sendWhatsAppMessage, getDeliveryLogs, WhatsAppSendPayload } from '@/lib/whatsappGateway';

export async function GET() {
  try {
    const logs = getDeliveryLogs();
    return NextResponse.json({ success: true, logs });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil riwayat pesan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload: WhatsAppSendPayload = await request.json();
    if (!payload.target || !payload.message) {
      return NextResponse.json(
        { success: false, message: 'Target nomor telepon dan isi pesan wajib diisi' },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppMessage(payload);
    return NextResponse.json({
      success: result.success,
      message: result.detail,
      data: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Gagal memproses pesan gateway' },
      { status: 500 }
    );
  }
}
