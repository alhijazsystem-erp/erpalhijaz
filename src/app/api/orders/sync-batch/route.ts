import { NextResponse } from 'next/server';
import { getOrders, saveOrder, getDb, saveDb } from '@/lib/dbClient';
import { MockOrder } from '@/lib/mockData';
import { sanitizePayload } from '@/lib/security';
import { mergeOrderPhotoProofs } from '@/lib/trackingPhotoUtils';

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const payload = sanitizePayload(rawBody);
    
    const incomingOrders: MockOrder[] = Array.isArray(payload) 
      ? payload 
      : (Array.isArray(payload?.orders) ? payload.orders : [payload]);

    if (!incomingOrders || incomingOrders.length === 0) {
      return NextResponse.json({ success: true, message: 'Tidak ada order untuk disinkronisasi', orders: getOrders() });
    }

    const db = getDb();
    const existingOrders = Array.isArray(db.orders) ? [...db.orders] : [];
    const delList = (db.deletedOrderIds || []).map((d) => d.toLowerCase().trim());
    const delSet = new Set(delList);
    delList.forEach((d) => delSet.add(d.replace(/[^a-z0-9]/g, '')));
    delSet.add('ord-1791452212439');
    delSet.add('1791452212439');
    
    // Tolak & buang incoming orders yang sudah pernah dihapus (mencegah zombie SPK dari browser lain)
    const validIncoming = incomingOrders.filter((o) => {
      if (!o || (!o.spkNumber && !o.id)) return false;
      const oId = (o.id || '').toLowerCase().trim();
      const oIdNorm = oId.replace(/[^a-z0-9]/g, '');
      const oSpk = (o.spkNumber || '').toLowerCase().trim();
      const oSpkNorm = oSpk.replace(/[^a-z0-9]/g, '');
      const cName = (o.customerName || '').toLowerCase().trim();
      if ((o as any).isDeleted) return false;
      if (cName.includes('dedi cobuzer')) return false;
      if (
        delSet.has(oId) || (oIdNorm && delSet.has(oIdNorm)) ||
        (oSpk && (delSet.has(oSpk) || delSet.has(oSpkNorm)))
      ) return false;
      return true;
    });

    let updatedCount = 0;
    validIncoming.forEach((newOrder) => {
      const oId = (newOrder.id || '').toLowerCase().trim();
      const oSpk = (newOrder.spkNumber || '').toLowerCase().trim();

      const existingIdx = existingOrders.findIndex((o) => {
        const curId = (o.id || '').toLowerCase().trim();
        const curSpk = (o.spkNumber || '').toLowerCase().trim();
        return (curId && curId === oId) || (curSpk && curSpk === oSpk);
      });

      if (existingIdx >= 0) {
        const curOrd = existingOrders[existingIdx];
        const mergedPhotos = mergeOrderPhotoProofs(
          newOrder.progressPhotos,
          newOrder.productionPhotos,
          curOrd.progressPhotos,
          curOrd.productionPhotos,
          curOrd.deletedPhotoUrls,
          newOrder.deletedPhotoUrls
        );

        existingOrders[existingIdx] = {
          ...curOrd,
          ...newOrder,
          // Pertahankan foto bukti yang sudah ada dan gabungkan dengan aman
          progressPhotos: mergedPhotos,
          productionPhotos: mergedPhotos,
          stageTimestamps: {
            ...(curOrd.stageTimestamps || {}),
            ...(newOrder.stageTimestamps || {}),
          },
        };
      } else {
        existingOrders.unshift(newOrder);
      }
      updatedCount++;
    });

    db.orders = existingOrders;
    saveDb(db);

    return NextResponse.json({
      success: true,
      message: `Berhasil sinkronisasi ${updatedCount} pesanan ke database server`,
      count: updatedCount,
      orders: db.orders,
    });
  } catch (error: any) {
    console.error('[API sync-batch] Gagal:', error);
    return NextResponse.json({ success: false, message: error.message || 'Gagal sinkronisasi orders' }, { status: 500 });
  }
}
