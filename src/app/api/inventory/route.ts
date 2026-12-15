import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/dbClient';
import { broadcastRealtimeUpdate } from '@/lib/realtimeHub';
import { reconcileEstafetInventoryWithOrders, savePurchasedMaterialsBatch } from '@/actions/inventory';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    if (searchParams.get('reconcile') === 'true') {
      try {
        await reconcileEstafetInventoryWithOrders();
      } catch (recErr) {
        console.warn('[API Inventory GET] Reconcile error:', recErr);
      }
    }

    const db = getDb();
    const inventory = (db.inventory || []).map((item: any) => ({
      ...item,
      totalPurchasedQty: Number(item.totalPurchasedQty || item.stockQty || 0),
      usedQty: Number(item.usedQty || 0),
      remainingQty: Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0),
      stockQty: Number(item.stockQty !== undefined ? item.stockQty : item.remainingQty || 0),
      purchaseType: item.purchaseType || (item.category === 'Kain' ? 'ROLAN' : 'ECERAN'),
      unitCost: Number(item.unitCost || 0),
      isReal: true,
    }));

    return NextResponse.json(
      {
        success: true,
        data: inventory,
        inventory: inventory, // Kompatibilitas ganda untuk semua pemanggil frontend
        count: inventory.length,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = getDb();
    if (!Array.isArray(db.inventory)) db.inventory = [];

    const action = body.action || 'ADD';

    if (action === 'PURCHASE_BATCH' && body.params) {
      const res = await savePurchasedMaterialsBatch(body.params);
      return NextResponse.json(res);
    }

    if (action === 'RECONCILE') {
      const res = await reconcileEstafetInventoryWithOrders();
      return NextResponse.json(res);
    }

    if (action === 'CLEAR_ALL') {
      db.inventory = [];
      saveDb(db);
      broadcastRealtimeUpdate({ type: 'inventory_updated', count: 0 });
      broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
      return NextResponse.json({ success: true, count: 0 });
    }

    if (action === 'DELETE' && body.id) {
      db.inventory = db.inventory.filter((i: any) => i.id !== body.id);
      saveDb(db);
      broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
      broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
      return NextResponse.json({ success: true });
    }

    if (action === 'UPDATE' && body.id) {
      const idx = db.inventory.findIndex((i: any) => i.id === body.id);
      if (idx >= 0) {
        db.inventory[idx] = {
          ...db.inventory[idx],
          ...body.updates,
          updatedAt: new Date().toISOString(),
        };
        saveDb(db);
        broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
        broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
        return NextResponse.json({ success: true, data: db.inventory[idx], inventory: db.inventory });
      }
      return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 });
    }

    if (action === 'ADD') {
      const item = body.item || body;
      const now = new Date().toISOString();
      const purchasedQty = Number(item.totalPurchasedQty || item.stockQty || 1);
      const unitCost = Number(item.unitCost || 0);

      const prefix = item.category === 'Kain' ? 'KB' : item.category === 'Benang' ? 'BNG' : item.category === 'Kancing' ? 'AKS-KC' : item.category === 'Resleting' ? 'AKS-ZIP' : 'AKS';
      const cleanName = (item.name || 'Item').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
      const sku = item.sku || `${prefix}-${cleanName}-${Date.now().toString().slice(-4)}`;
      const barcode = item.barcode || `899${Date.now().toString().slice(-8)}`;

      const newItem = {
        id: item.id || `mat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sku,
        barcode,
        name: (item.name || 'Bahan Baru').trim(),
        category: item.category || 'Kain',
        unit: item.unit || 'Kg',
        colorName: item.colorName?.trim() || undefined,
        colorCode: item.colorCode?.trim() || '-',
        purchaseType: item.purchaseType || 'ROLAN',
        totalPurchasedQty: purchasedQty,
        usedQty: Number(item.usedQty || 0),
        remainingQty: Number(item.remainingQty !== undefined ? item.remainingQty : purchasedQty),
        stockQty: Number(item.stockQty !== undefined ? item.stockQty : purchasedQty),
        minStock: Number(item.minStock || 5),
        unitCost,
        totalCost: purchasedQty * unitCost,
        supplierName: item.supplierName || 'Toko Supplier',
        spkNumber: item.spkNumber || undefined,
        orderId: item.orderId || undefined,
        notes: item.notes || '',
        isReal: true,
        createdAt: now,
        updatedAt: now,
      };

      db.inventory.unshift(newItem);
      saveDb(db);
      broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
      broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
      return NextResponse.json({ success: true, data: newItem, inventory: db.inventory });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
