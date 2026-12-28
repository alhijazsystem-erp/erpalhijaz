import { NextResponse } from 'next/server';
import { getOrders, saveOrder, deleteOrder, clearAllOrders, getDb } from '@/lib/dbClient';
import { MockOrder } from '@/lib/mockData';
import { sanitizePayload, checkRateLimit } from '@/lib/security';
import { getClientIp, getVerifiedSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Sesi login diperlukan.' },
        { status: 401 }
      );
    }

    const db = getDb();
    const currentVersion = db.version || Date.now();
    const { searchParams } = new URL(request.url);
    const sinceParam = searchParams.get('since');
    const noStoreHeaders = {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'Expires': '0',
    };

    // Jika klien sudah memegang versi terbaru, kirim respons ringan tanpa payload penuh (~280 KB -> ~55 byte)
    if (sinceParam && db.version && Number(sinceParam) === db.version) {
      return NextResponse.json(
        {
          success: true,
          unchanged: true,
          version: db.version,
        },
        { headers: noStoreHeaders }
      );
    }

    const orders = db.orders || [];
    return NextResponse.json(
      { 
        success: true, 
        data: orders, 
        version: currentVersion,
        deletedOrderIds: db.deletedOrderIds || [] 
      },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil data pesanan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(`orders_${ip}`, 300, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json({ success: false, message: 'Terlalu banyak permintaan (Rate limit exceeded)' }, { status: 429 });
    }

    const session = await getVerifiedSession(request);
    const rawBody: MockOrder = await request.json();
    const body: MockOrder = sanitizePayload(rawBody);

    if (!body.customerName || !body.productType) {
      return NextResponse.json({ success: false, message: 'Nama pelanggan dan produk wajib diisi' }, { status: 400 });
    }

    // Jika submission berasal dari form pelanggan publik (tanpa sesi staf), paksa status aman awal
    if (!session) {
      body.productionStatus = 'WAITING_DP';
      body.paidAmount = 0;
      body.paymentStatus = 'UNPAID';
    }

    const saved = saveOrder(body);

    // Background Web Push Notification (Muncul di HP meski aplikasi ditutup)
    try {
      const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
      sendPushNotificationToAll({
        title: `Order Baru: ${saved.spkNumber}! 🎉`,
        body: `${saved.customerName} - ${saved.productType} (${saved.totalQty} Pcs)`,
        type: 'order',
        orderId: saved.id,
        url: `/?tab=orders`,
      }).catch(() => {});
    } catch {}

    const db = getDb();
    return NextResponse.json(
      { 
        success: true, 
        message: 'Pesanan berhasil disimpan secara permanen', 
        data: saved,
        version: db.version || Date.now(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0',
        }
      }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal menyimpan pesanan' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session || (session.div !== 'owner' && session.div !== 'admin')) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Hanya Owner/Admin yang dapat menghapus pesanan.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');

    if (all === 'true') {
      if (session.div !== 'owner') {
        return NextResponse.json({ success: false, message: 'Hanya Owner yang diizinkan menghapus seluruh pesanan.' }, { status: 403 });
      }
      clearAllOrders();
      return NextResponse.json({ success: true, message: 'Semua data pesanan bawaan berhasil dibersihkan' });
    }

    if (!id) {
      return NextResponse.json({ success: false, message: 'ID pesanan wajib disertakan' }, { status: 400 });
    }

    const deleted = deleteOrder(id);
    return NextResponse.json({ 
      success: deleted, 
      message: deleted ? 'Pesanan berhasil dihapus secara permanen' : 'Pesanan tidak ditemukan' 
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal menghapus pesanan' }, { status: 500 });
  }
}

