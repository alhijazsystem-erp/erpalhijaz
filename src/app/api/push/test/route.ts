import { NextResponse } from 'next/server';
import { sendPushNotificationToAll, getPushSubscriptions } from '@/lib/webPushServer';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const type = body.type || 'relay';

    let title = 'Al Hijaz System ⚡';
    let message = 'Tes Background Push Notification: Notifikasi tetap masuk saat aplikasi ditutup!';

    if (type === 'order') {
      title = 'Order Baru Masuk! 🎉';
      message = 'SPK-2026-TEST • PT Maju Bersama (Jaket Bomber - 100 Pcs)';
    } else if (type === 'chat') {
      title = 'Chat Tim Workshop 💬';
      message = 'Fariz Arsy (Desain): Mockup visual telah selesai & siap diperiksa!';
    } else if (type === 'relay') {
      title = 'Estafet Bergeser: SPK-2026-TEST ⚡';
      message = 'Pesanan bergerak ke Meja Potong (Cutting)!';
    }

    const subscriptions = getPushSubscriptions();
    if (subscriptions.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'Belum ada perangkat HP/PC yang mengizinkan push notification di browser.',
        count: 0,
      });
    }

    const result = await sendPushNotificationToAll({
      title,
      body: message,
      type,
      url: '/?tab=relay',
    });

    return NextResponse.json({
      success: true,
      message: `Push notification berhasil dikirim ke ${result.sent} perangkat HP!`,
      result,
    });
  } catch (error: any) {
    console.error('[API /api/push/test] Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Gagal mengirim push notification' },
      { status: 500 }
    );
  }
}
