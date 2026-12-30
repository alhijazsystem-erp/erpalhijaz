'use server';

import { getDb, saveDb, offloadBase64ToDisk } from '@/lib/dbClient';
import { InventoryMaterialItem, ProductionPhotoProof } from '@/lib/types';
import { broadcastRealtimeUpdate } from '@/lib/realtimeHub';
import { ROLE_GROUPS } from '@/lib/serverAuth';
import { requireServerActionSession } from '@/lib/serverActionAuth';

export async function fetchInventory(): Promise<InventoryMaterialItem[]> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return [];
    const db = getDb();
    if (!Array.isArray(db.inventory)) db.inventory = [];

    // Auto-reconcile jika ada order yang memiliki data cutting/purchasing estafet
    if (Array.isArray(db.orders) && db.orders.some((o: any) => o.cuttingUsageSummary || o.purchasedMaterialsSummary)) {
      try {
        await reconcileEstafetInventoryWithOrders();
      } catch (recErr) {
        // ignore
      }
    }

    // Filter bahan yatim dari SPK yang telah dihapus permanen
    const deletedOrderSet = new Set<string>();
    if (Array.isArray(db.deletedOrderIds)) {
      db.deletedOrderIds.forEach((s: any) => {
        const clean = String(s).trim().toLowerCase();
        if (clean) {
          deletedOrderSet.add(clean);
          deletedOrderSet.add(clean.replace(/[^a-z0-9]/g, ''));
        }
      });
    }

    return db.inventory
      .filter((item: any) => {
        const spk = (item.spkNumber || '').trim().toLowerCase();
        const spkNorm = spk.replace(/[^a-z0-9]/g, '');
        const ordId = (item.orderId || '').trim().toLowerCase();
        const ordIdNorm = ordId.replace(/[^a-z0-9]/g, '');
        if (spk && (deletedOrderSet.has(spk) || deletedOrderSet.has(spkNorm))) return false;
        if (ordId && (deletedOrderSet.has(ordId) || deletedOrderSet.has(ordIdNorm))) return false;
        return true;
      })
      .map((item: any) => ({
      ...item,
      totalPurchasedQty: Number(item.totalPurchasedQty || item.stockQty || 0),
      usedQty: Number(item.usedQty || 0),
      remainingQty: Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0),
      stockQty: Number(item.stockQty !== undefined ? item.stockQty : item.remainingQty || 0),
      purchaseType: item.purchaseType || (item.category === 'Kain' ? 'ROLAN' : 'ECERAN'),
      unitCost: Number(item.unitCost || 0),
      isReal: true,
    }));
  } catch (error) {
    console.error('[Action fetchInventory] Gagal:', error);
    return [];
  }
}

/**
 * 1. Simpan Belanja Bahan & Aksesoris dari Purchasing ke Gudang
 * Otomatis terhubung ke SPK & opsional tercatat ke Kas Pengeluaran
 */
export async function savePurchasedMaterialsBatch(params: {
  orderId?: string;
  spkNumber?: string;
  supplierName?: string;
  createExpenseTransaction?: boolean;
  bankAccount?: 'BCA' | 'MANDIRI' | 'PETTY_CASH';
  receiptPhotoUrl?: string;
  materials: {
    name: string;
    category: string;
    unit: string;
    colorName?: string;
    colorCode?: string;
    purchaseType: 'ROLAN' | 'ECERAN' | string;
    qty: number;
    unitCost: number;
    notes?: string;
  }[];
}): Promise<{ success: boolean; error?: string; createdItems?: InventoryMaterialItem[] }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.INVENTORY_WRITE);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    if (!Array.isArray(db.inventory)) db.inventory = [];
    if (!Array.isArray(db.transactions)) db.transactions = [];

    const now = new Date().toISOString();
    const createdItems: InventoryMaterialItem[] = [];
    let totalExpenseAmount = 0;

    // Offload foto nota fisik ke disk server jika berupa data URL base64
    let finalReceiptPhotoUrl = params.receiptPhotoUrl;
    if (finalReceiptPhotoUrl && finalReceiptPhotoUrl.startsWith('data:')) {
      finalReceiptPhotoUrl = offloadBase64ToDisk(
        finalReceiptPhotoUrl,
        'receipts',
        `receipt_${params.spkNumber || 'purchasing'}_${Date.now()}`
      );
    }

    params.materials.forEach((mat, idx) => {
      const purchasedQty = Number(mat.qty) || 1;
      const unitCost = Number(mat.unitCost) || 0;
      const totalCost = purchasedQty * unitCost;
      totalExpenseAmount += totalCost;

      const prefix = mat.category === 'Kain' ? 'KB' : mat.category === 'Benang' ? 'BNG' : mat.category === 'Kancing' ? 'AKS-KC' : mat.category === 'Resleting' ? 'AKS-ZIP' : 'AKS';
      const cleanName = mat.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
      const sku = `${prefix}-${cleanName}-${Date.now().toString().slice(-4)}${idx}`;
      const barcode = `899${Date.now().toString().slice(-8)}${idx}`;

      const newItem: InventoryMaterialItem = {
        id: `mat-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        sku,
        barcode,
        name: mat.name.trim(),
        category: mat.category || 'Kain',
        unit: mat.unit || 'Kg',
        colorName: mat.colorName?.trim() || undefined,
        colorCode: mat.colorCode?.trim() || '-',
        purchaseType: mat.purchaseType || 'ROLAN',
        totalPurchasedQty: purchasedQty,
        usedQty: 0,
        remainingQty: purchasedQty,
        stockQty: purchasedQty,
        minStock: Math.max(1, Math.round(purchasedQty * 0.1)),
        unitCost,
        totalCost,
        supplierName: params.supplierName?.trim() || 'Toko Bahan',
        spkNumber: params.spkNumber || undefined,
        orderId: params.orderId || undefined,
        receiptPhotoUrl: finalReceiptPhotoUrl || undefined,
        notes: mat.notes || `Belanja purchasing untuk SPK ${params.spkNumber || '-'}`,
        isReal: true,
        createdAt: now,
        updatedAt: now,
      };

      db.inventory.unshift(newItem);
      createdItems.push(newItem);
    });

    // Catat ke Buku Kas Umum jika diaktifkan
    if (params.createExpenseTransaction && totalExpenseAmount > 0) {
      const tx = {
        id: `tx-mat-${Date.now()}`,
        type: 'EXPENSE',
        category: 'Bahan Baku Kain & Rib Utama',
        amount: totalExpenseAmount,
        description: `Belanja Bahan SPK ${params.spkNumber || '-'} (${params.materials.map((m) => m.name).join(', ')}) di ${params.supplierName || 'Toko Suplier'}`,
        date: now.split('T')[0],
        bankAccount: params.bankAccount || 'BCA',
        orderId: params.orderId || undefined,
        spkNumber: params.spkNumber || undefined,
        operatorRole: 'purchasing',
        operatorName: 'Faisal Akbar (Purchasing)',
        receiptPhotoUrl: finalReceiptPhotoUrl || undefined,
        receiptUrl: finalReceiptPhotoUrl || undefined,
        proofUrl: finalReceiptPhotoUrl || undefined,
        createdAt: now,
      };
      db.transactions.unshift(tx);
    }

    // Update status pemberitahuan SPK jika ada orderId
    if (params.orderId && Array.isArray(db.orders)) {
      const order = db.orders.find((o: any) => o.id === params.orderId || o.spkNumber === params.spkNumber);
      if (order) {
        order.currentDepartmentNotice = `Bahan kain & aksesoris telah lengkap di gudang oleh Tim Purchasing. Siap dipotong di Meja Potong!`;
        order.purchasedMaterialsSummary = createdItems.map((c) => `${c.name} (${c.totalPurchasedQty} ${c.unit})`).join(', ');
      }
    }

    saveDb(db);
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
    broadcastRealtimeUpdate({ type: 'orders_updated', orderId: params.orderId });
    broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });

    return { success: true, createdItems };
  } catch (error: any) {
    console.error('[Action savePurchasedMaterialsBatch] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 2. Catat Pemakaian Bahan di Meja Potong (Cutting) & Otomatis Hitung Sisa Bahan
 */
export async function recordCuttingMaterialUsage(params: {
  orderId: string;
  spkNumber: string;
  usedMaterials: {
    inventoryId?: string;
    name: string;
    usedQty: number;
    remainingQty: number;
    unit: string;
    notes?: string;
  }[];
  proofPhotoUrl?: string;
  cuttingNotes?: string;
  cuttingOperator?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.INVENTORY_WRITE);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    if (!Array.isArray(db.inventory)) db.inventory = [];
    const now = new Date().toISOString();

    params.usedMaterials.forEach((usage) => {
      let invItem: any = null;

      if (usage.inventoryId) {
        invItem = db.inventory.find((i: any) => i.id === usage.inventoryId);
      }
      if (!invItem && (params.spkNumber || params.orderId)) {
        invItem = db.inventory.find(
          (i: any) =>
            ((params.spkNumber && i.spkNumber === params.spkNumber) || (params.orderId && i.orderId === params.orderId)) &&
            i.name.toLowerCase().includes(usage.name.toLowerCase())
        );
      }
      // PENTING: Hanya boleh fallback ke stok umum gudang yang TIDAK dialokasikan ke SPK orang lain
      if (!invItem) {
        invItem = db.inventory.find(
          (i: any) =>
            (!i.spkNumber || i.spkNumber.trim() === '' || i.spkNumber === '-') &&
            i.name.toLowerCase().includes(usage.name.toLowerCase())
        );
      }

      if (invItem) {
        const used = Number(usage.usedQty) || 0;
        const total = Number(invItem.totalPurchasedQty || invItem.stockQty || 0);
        invItem.usedQty = (Number(invItem.usedQty) || 0) + used;
        const remaining = usage.remainingQty !== undefined && !isNaN(Number(usage.remainingQty))
          ? Number(usage.remainingQty)
          : Math.max(0, total - invItem.usedQty);
        invItem.remainingQty = remaining;
        invItem.stockQty = remaining;
        invItem.notes = usage.notes 
          ? `${invItem.notes ? invItem.notes + ' | ' : ''}Cutting SPK ${params.spkNumber}: ${usage.notes}` 
          : invItem.notes;
        invItem.updatedAt = now;
      } else {
        // Otomatis catat bahan ke Stok Gudang jika belum sempat didaftarkan sebelumnya
        const used = Number(usage.usedQty) || 0;
        const remaining = usage.remainingQty !== undefined && !isNaN(Number(usage.remainingQty))
          ? Number(usage.remainingQty)
          : 0;
        const total = Math.max(used + remaining, 1);

        const order = Array.isArray(db.orders)
          ? db.orders.find((o: any) => o.id === params.orderId || o.spkNumber === params.spkNumber)
          : null;

        const prefix = (usage.unit || '').toLowerCase().includes('yard') || (usage.unit || '').toLowerCase().includes('meter') || (usage.unit || '').toLowerCase().includes('kg') ? 'KB' : 'AKS';
        const cleanName = (usage.name || 'Bahan').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
        const sku = `${prefix}-${cleanName}-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 10)}`;
        const barcode = `899${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 10)}`;

        const newItem: InventoryMaterialItem = {
          id: `mat-cut-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          sku,
          barcode,
          name: usage.name.trim(),
          category: (usage.unit || '').toLowerCase().includes('gross') || (usage.unit || '').toLowerCase().includes('pcs') ? 'Aksesoris' : 'Kain',
          unit: usage.unit || 'Meter',
          colorName: order?.fabricColor || undefined,
          colorCode: order?.primaryColorCode || order?.fabricColor || '-',
          purchaseType: (usage.unit || '').toLowerCase().includes('rol') ? 'ROLAN' : 'ECERAN',
          totalPurchasedQty: total,
          usedQty: used,
          remainingQty: remaining,
          stockQty: remaining,
          minStock: Math.max(1, Math.round(total * 0.1)),
          unitCost: 30000,
          totalCost: total * 30000,
          supplierName: 'Suplier SPK ' + (params.spkNumber || '-'),
          spkNumber: params.spkNumber || undefined,
          orderId: params.orderId || undefined,
          notes: usage.notes || `Dicatat dari Meja Potong SPK ${params.spkNumber}`,
          isReal: true,
          createdAt: now,
          updatedAt: now,
        };
        db.inventory.unshift(newItem);
      }
    });

    // Update status order jika ada
    if (Array.isArray(db.orders)) {
      const order = db.orders.find((o: any) => o.id === params.orderId || o.spkNumber === params.spkNumber);
      if (order) {
        order.cuttingUsageSummary = params.usedMaterials
          .map((m) => `${m.name}: Terpakai ${m.usedQty} ${m.unit}, Sisa ${m.remainingQty} ${m.unit}`)
          .join('; ');
        
        if (params.proofPhotoUrl) {
          const photoEntry: ProductionPhotoProof = {
            id: `photo-cut-${Date.now()}`,
            stage: 'CUTTING',
            stageLabel: 'Meja Potong (Cutting)',
            photoUrl: params.proofPhotoUrl,
            timestamp: now,
            caption: `Bukti potong kain SPK ${params.spkNumber} (${order.cuttingUsageSummary})`,
            operatorName: params.cuttingOperator || 'Operator Meja Potong',
          };
          const otherPhotos = (order.progressPhotos || []).filter((p) => p.stage !== 'CUTTING');
          order.progressPhotos = [photoEntry, ...otherPhotos];
          order.productionPhotos = order.progressPhotos;
        }
      }
    }

    saveDb(db);
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
    broadcastRealtimeUpdate({ type: 'orders_updated', orderId: params.orderId });
    broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });

    return { success: true };
  } catch (error: any) {
    console.error('[Action recordCuttingMaterialUsage] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 3. Tambah Item Gudang Baru secara Manual
 */
export async function addInventoryItem(item: Partial<InventoryMaterialItem>): Promise<{ success: boolean; data?: InventoryMaterialItem; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.INVENTORY_WRITE);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    if (!Array.isArray(db.inventory)) db.inventory = [];

    const now = new Date().toISOString();
    const purchasedQty = Number(item.totalPurchasedQty || item.stockQty || 1);
    const unitCost = Number(item.unitCost || 0);

    const prefix = item.category === 'Kain' ? 'KB' : item.category === 'Benang' ? 'BNG' : item.category === 'Kancing' ? 'AKS-KC' : item.category === 'Resleting' ? 'AKS-ZIP' : 'AKS';
    const cleanName = (item.name || 'Item').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
    const sku = item.sku || `${prefix}-${cleanName}-${Date.now().toString().slice(-4)}`;
    const barcode = item.barcode || `899${Date.now().toString().slice(-8)}`;

    const newItem: InventoryMaterialItem = {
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
      receiptPhotoUrl: item.receiptPhotoUrl || undefined,
      notes: item.notes || '',
      isReal: true,
      createdAt: now,
      updatedAt: now,
    };

    // Sinkronisasi otomatis ke Kas Pengeluaran (Buku Kas & Cash Flow) jika dicentang
    if ((item as any).createExpenseTransaction && (purchasedQty * unitCost) > 0) {
      if (!Array.isArray(db.transactions)) db.transactions = [];
      const bankAccount = (item as any).bankAccount || 'BCA';
      const totalExpense = purchasedQty * unitCost;
      const txCategory = item.category === 'Kain' ? 'Bahan Baku Kain & Rib Utama' : 'Aksesoris & Perlengkapan Jahit';
      const spkDesc = item.spkNumber ? ` untuk ${item.spkNumber}` : '';
      const tx = {
        id: `tx-mat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: new Date().toISOString().split('T')[0],
        type: 'EXPENSE' as const,
        category: txCategory,
        amount: totalExpense,
        description: `Belanja ${item.category || 'Bahan'}: ${newItem.name}${spkDesc} (${purchasedQty} ${item.unit || 'Satuan'} @ Rp ${unitCost.toLocaleString('id-ID')}) via ${item.supplierName || 'Supplier'}`,
        bankAccount,
        orderId: item.orderId || undefined,
        spkNumber: item.spkNumber || undefined,
        receiptUrl: item.receiptPhotoUrl || undefined,
        operatorRole: 'purchasing',
        createdAt: now,
      };
      db.transactions.unshift(tx);
      newItem.expenseTransactionId = tx.id;
      broadcastRealtimeUpdate({ type: 'finance_updated' });
    }

    db.inventory.unshift(newItem);
    saveDb(db);
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });

    return { success: true, data: newItem };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 4. Update Item Gudang
 */
export async function updateInventoryItem(id: string, updates: Partial<InventoryMaterialItem>): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.INVENTORY_WRITE);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    if (!Array.isArray(db.inventory)) return { success: false, error: 'Database kosong' };

    const idx = db.inventory.findIndex((i: any) => i.id === id);
    if (idx === -1) return { success: false, error: 'Item tidak ditemukan' };

    const current = db.inventory[idx];
    const totalPurchased = updates.totalPurchasedQty !== undefined ? Number(updates.totalPurchasedQty) : Number(current.totalPurchasedQty || current.stockQty || 0);
    const used = updates.usedQty !== undefined ? Number(updates.usedQty) : Number(current.usedQty || 0);
    const remaining = updates.remainingQty !== undefined ? Number(updates.remainingQty) : Math.max(0, totalPurchased - used);

    db.inventory[idx] = {
      ...current,
      ...updates,
      totalPurchasedQty: totalPurchased,
      usedQty: used,
      remainingQty: remaining,
      stockQty: updates.stockQty !== undefined ? Number(updates.stockQty) : remaining,
      updatedAt: new Date().toISOString(),
    };

    saveDb(db);
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 5. Hapus Item Gudang
 */
export async function deleteInventoryItem(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.INVENTORY_WRITE);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    if (!Array.isArray(db.inventory)) return { success: true };

    db.inventory = db.inventory.filter((i: any) => i.id !== id);
    saveDb(db);
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 6. Catat Mutasi Cepat Masuk/Keluar via Barcode
 */
export async function recordStockMutation(mutation: {
  itemId: string;
  type: 'IN' | 'OUT' | 'CUTTING_RESTOCK';
  qty: number;
  notes?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.INVENTORY_WRITE);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    if (!Array.isArray(db.inventory)) return { success: false, error: 'Inventory kosong' };

    const itemIndex = db.inventory.findIndex((i: any) => i.id === mutation.itemId || i.barcode === mutation.itemId || i.sku === mutation.itemId);
    if (itemIndex >= 0) {
      const delta = mutation.type === 'IN' || mutation.type === 'CUTTING_RESTOCK' ? mutation.qty : -mutation.qty;
      const current = db.inventory[itemIndex];
      const newStock = Math.max(0, (Number(current.stockQty) || 0) + delta);
      current.stockQty = newStock;
      current.remainingQty = newStock;
      if (mutation.type === 'OUT') {
        current.usedQty = (Number(current.usedQty) || 0) + mutation.qty;
      }
      current.updatedAt = new Date().toISOString();
      saveDb(db);
      broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
    }
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 7. Bersihkan Seluruh Stok Gudang Bahan Baku (Reset dari 0)
 */
export async function clearAllInventory(): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.OWNER_ONLY);
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    db.inventory = [];
    saveDb(db);
    broadcastRealtimeUpdate({ type: 'inventory_updated', count: 0 });
    broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 8. Sinkronisasi Otomatis Rantai Estafet Purchasing & Cutting ke Stok Gudang
 * Menjamin semua bahan yang pernah dicatat di tahap Purchasing dan Meja Potong
 * 100% tersinkronisasi dan tampil di Data Gudang (InventoryWarehouseView).
 */
export async function reconcileEstafetInventoryWithOrders(): Promise<{
  success: boolean;
  reconciledCount: number;
  inventory: InventoryMaterialItem[];
}> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, reconciledCount: 0, inventory: [] };
    const db = getDb();
    if (!Array.isArray(db.inventory)) db.inventory = [];
    if (!Array.isArray(db.orders)) db.orders = [];

    const now = new Date().toISOString();
    let reconciledCount = 0;

    // 0. Bersihkan stok bahan gudang yatim dari SPK yang telah dihapus permanen
    const deletedOrderSet = new Set<string>();
    if (Array.isArray(db.deletedOrderIds)) {
      db.deletedOrderIds.forEach((s: any) => {
        const clean = String(s).trim().toLowerCase();
        if (clean) {
          deletedOrderSet.add(clean);
          deletedOrderSet.add(clean.replace(/[^a-z0-9]/g, ''));
        }
      });
    }

    const activeOrderSpkSet = new Set<string>();
    db.orders.forEach((o: any) => {
      if (o.id) {
        activeOrderSpkSet.add(o.id.trim().toLowerCase());
        activeOrderSpkSet.add(o.id.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
      if (o.spkNumber) {
        activeOrderSpkSet.add(o.spkNumber.trim().toLowerCase());
        activeOrderSpkSet.add(o.spkNumber.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
    });

    const initialInvLen = db.inventory.length;
    db.inventory = db.inventory.filter((item: any) => {
      const spk = (item.spkNumber || '').trim().toLowerCase();
      const spkNorm = spk.replace(/[^a-z0-9]/g, '');
      const ordId = (item.orderId || '').trim().toLowerCase();
      const ordIdNorm = ordId.replace(/[^a-z0-9]/g, '');

      if (spk && (deletedOrderSet.has(spk) || deletedOrderSet.has(spkNorm))) return false;
      if (ordId && (deletedOrderSet.has(ordId) || deletedOrderSet.has(ordIdNorm))) return false;

      const hasSpecificSpk = Boolean(
        (spk && spk !== '-' && spk !== 'umum' && spk !== 'stok umum') ||
        (ordId && ordId !== '-' && ordId !== 'umum')
      );
      if (hasSpecificSpk) {
        const isSpkActive = Boolean(spk && (activeOrderSpkSet.has(spk) || activeOrderSpkSet.has(spkNorm)));
        const isOrderActive = Boolean(ordId && (activeOrderSpkSet.has(ordId) || activeOrderSpkSet.has(ordIdNorm)));
        if (!isSpkActive && !isOrderActive) {
          return false;
        }
      }
      return true;
    });

    if (db.inventory.length !== initialInvLen) {
      reconciledCount += (initialInvLen - db.inventory.length);
    }

    db.orders.forEach((order: any, oIdx: number) => {
      if (!order.spkNumber && !order.id) return;

      // 1. Sinkronisasi dari catatan Meja Potong (cuttingUsageSummary)
      if (order.cuttingUsageSummary && typeof order.cuttingUsageSummary === 'string') {
        const parts = order.cuttingUsageSummary.split(';');
        parts.forEach((part: string) => {
          const match = part.match(/(.*?):\s*Terpakai\s+([\d.,]+)\s*([a-zA-Z]+)?,\s*Sisa\s+([\d.,]+)\s*([a-zA-Z]+)?/i);
          if (match) {
            const rawName = match[1].trim();
            const used = parseFloat(match[2].replace(',', '.')) || 0;
            const unit = match[3] || match[5] || 'Meter';
            const remain = parseFloat(match[4].replace(',', '.')) || 0;
            const total = Math.max(used + remain, 1);

            let existing = db.inventory.find(
              (i: any) =>
                ((order.spkNumber && i.spkNumber === order.spkNumber) || (order.id && i.orderId === order.id)) &&
                (i.name.toLowerCase().includes(rawName.toLowerCase()) || rawName.toLowerCase().includes(i.name.toLowerCase()))
            );

            if (!existing) {
              const prefix = 'KB';
              const cleanName = rawName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
              const sku = `${prefix}-${cleanName}-${Date.now().toString().slice(-4)}${reconciledCount % 10}`;
              const barcode = `899${Date.now().toString().slice(-8)}${reconciledCount % 10}`;

              const newItem: InventoryMaterialItem = {
                id: `mat-rec-${Date.now()}-${reconciledCount}-${Math.random().toString(36).slice(2, 6)}`,
                sku,
                barcode,
                name: rawName,
                category: 'Kain',
                unit: unit,
                colorName: order.fabricColor || undefined,
                colorCode: order.primaryColorCode || order.fabricColor || '-',
                purchaseType: unit.toLowerCase().includes('rol') ? 'ROLAN' : 'ECERAN',
                totalPurchasedQty: total,
                usedQty: used,
                remainingQty: remain,
                stockQty: remain,
                minStock: Math.max(1, Math.round(total * 0.1)),
                unitCost: 30000,
                totalCost: total * 30000,
                supplierName: 'Suplier SPK ' + (order.spkNumber || '-'),
                spkNumber: order.spkNumber || undefined,
                orderId: order.id || undefined,
                notes: `Sinkronisasi estafet Meja Potong SPK ${order.spkNumber || order.id}`,
                isReal: true,
                createdAt: now,
                updatedAt: now,
              };
              db.inventory.push(newItem);
              reconciledCount++;
            } else {
              // Jika data ada tapi usedQty masih 0 padahal di cutting sudah terpakai
              if ((Number(existing.usedQty) === 0 && used > 0) || (existing.remainingQty !== remain && remain >= 0)) {
                existing.usedQty = used;
                existing.remainingQty = remain;
                existing.stockQty = remain;
                existing.updatedAt = now;
                reconciledCount++;
              }
            }
          }
        });
      }

      // 2. Sinkronisasi dari catatan Belanja Purchasing (purchasedMaterialsSummary)
      if (order.purchasedMaterialsSummary && typeof order.purchasedMaterialsSummary === 'string') {
        const parts = order.purchasedMaterialsSummary.split(',');
        parts.forEach((part: string) => {
          const match = part.match(/(.*?)\s*\(([\d.,]+)\s*([a-zA-Z]+)\)/i);
          if (match) {
            const rawName = match[1].trim();
            const qty = parseFloat(match[2].replace(',', '.')) || 1;
            const unit = match[3] || 'Meter';

            let existing = db.inventory.find(
              (i: any) =>
                ((order.spkNumber && i.spkNumber === order.spkNumber) || (order.id && i.orderId === order.id)) &&
                (i.name.toLowerCase().includes(rawName.toLowerCase()) || rawName.toLowerCase().includes(i.name.toLowerCase()))
            );

            if (!existing) {
              const prefix = 'KB';
              const cleanName = rawName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
              const sku = `${prefix}-${cleanName}-${Date.now().toString().slice(-4)}${reconciledCount % 10}`;
              const barcode = `899${Date.now().toString().slice(-8)}${reconciledCount % 10}`;

              const newItem: InventoryMaterialItem = {
                id: `mat-rec-pur-${Date.now()}-${reconciledCount}-${Math.random().toString(36).slice(2, 6)}`,
                sku,
                barcode,
                name: rawName,
                category: 'Kain',
                unit: unit,
                colorName: order.fabricColor || undefined,
                colorCode: order.primaryColorCode || order.fabricColor || '-',
                purchaseType: unit.toLowerCase().includes('rol') ? 'ROLAN' : 'ECERAN',
                totalPurchasedQty: qty,
                usedQty: 0,
                remainingQty: qty,
                stockQty: qty,
                minStock: Math.max(1, Math.round(qty * 0.1)),
                unitCost: 30000,
                totalCost: qty * 30000,
                supplierName: 'Suplier SPK ' + (order.spkNumber || '-'),
                spkNumber: order.spkNumber || undefined,
                orderId: order.id || undefined,
                notes: `Sinkronisasi estafet Purchasing SPK ${order.spkNumber || order.id}`,
                isReal: true,
                createdAt: now,
                updatedAt: now,
              };
              db.inventory.push(newItem);
              reconciledCount++;
            }
          }
        });
      }
    });

    if (reconciledCount > 0) {
      saveDb(db);
      broadcastRealtimeUpdate({ type: 'inventory_updated', count: db.inventory.length });
      broadcastRealtimeUpdate({ type: 'DB_MUTATED', version: Date.now() });
    }

    const inventory = db.inventory.map((item: any) => ({
      ...item,
      totalPurchasedQty: Number(item.totalPurchasedQty || item.stockQty || 0),
      usedQty: Number(item.usedQty || 0),
      remainingQty: Number(item.remainingQty !== undefined ? item.remainingQty : item.stockQty || 0),
      stockQty: Number(item.stockQty !== undefined ? item.stockQty : item.remainingQty || 0),
      purchaseType: item.purchaseType || (item.category === 'Kain' ? 'ROLAN' : 'ECERAN'),
      unitCost: Number(item.unitCost || 0),
      isReal: true,
    }));

    return { success: true, reconciledCount, inventory };
  } catch (error: any) {
    console.error('[Action reconcileEstafetInventoryWithOrders] Error:', error);
    return { success: false, reconciledCount: 0, inventory: [] };
  }
}
