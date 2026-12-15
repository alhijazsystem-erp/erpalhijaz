import { NextResponse } from 'next/server';
import { savePushSubscription } from '@/lib/webPushServer';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { subscription, role, userName, userAgent } = body;

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return NextResponse.json(
        { success: false, message: 'Subscription data tidak lengkap' },
        { status: 400 }
      );
    }

    savePushSubscription(subscription, {
      role: role || 'user',
      userName: userName || 'Staf AL HIJAZ',
      userAgent: userAgent || request.headers.get('user-agent') || '',
    });

    return NextResponse.json({
      success: true,
      message: 'Perangkat berhasil didaftarkan untuk Background Push Notification 🚀',
    });
  } catch (error: any) {
    console.error('[API /api/push/subscribe] Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Gagal mendaftarkan push subscription' },
      { status: 500 }
    );
  }
}
