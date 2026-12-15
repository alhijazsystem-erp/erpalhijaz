import { NextResponse } from 'next/server';
import { getMasterDataArchitectureDb, saveMasterDataArchitectureDb } from '@/lib/dbClient';
import { INITIAL_MASTER_DATA_STATE, OFFICIAL_MASTER_MATERIAL_NAMES } from '@/lib/masterDataInitial';
import { getVerifiedSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

/**
 * Validasi Otorisasi Kriptografis Sesi Karyawan / Owner
 */
async function verifySessionAuth(request: Request, requireOwnerOrAdmin: boolean): Promise<{ authorized: boolean; reason?: string }> {
  const session = await getVerifiedSession(request);
  if (!session) {
    return { authorized: false, reason: 'Sesi otentikasi tidak valid. Silakan login terlebih dahulu.' };
  }
  if (requireOwnerOrAdmin && session.div !== 'owner' && session.div !== 'admin') {
    return { authorized: false, reason: 'Hak akses terbatas: Perubahan Master Data hanya diizinkan untuk Owner/Admin.' };
  }
  return { authorized: true };
}

export async function GET(request: Request) {
  try {
    const auth = await verifySessionAuth(request, false);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.reason || 'Unauthorized' },
        { status: 401 }
      );
    }

    const stored = getMasterDataArchitectureDb();

    let finalProducts = INITIAL_MASTER_DATA_STATE.products;
    if (stored && Array.isArray(stored.products) && stored.products.length > 0) {
      const merged = [...stored.products];
      INITIAL_MASTER_DATA_STATE.products.forEach((initProd) => {
        const exists = merged.some(
          (p: any) => p.sku === initProd.sku || p.name.toLowerCase().trim() === initProd.name.toLowerCase().trim()
        );
        if (!exists) merged.push(initProd);
      });
      finalProducts = merged;
    }

    let finalMaterials = INITIAL_MASTER_DATA_STATE.materials;
    if (stored && Array.isArray(stored.materials) && stored.materials.length > 0) {
      const validStored = stored.materials.filter(
        (m: any) => m && m.name && OFFICIAL_MASTER_MATERIAL_NAMES.has(m.name.toLowerCase().trim())
      );
      const mergedM = [...validStored];
      INITIAL_MASTER_DATA_STATE.materials.forEach((initM) => {
        const exists = mergedM.some(
          (m: any) => m.name.toLowerCase().trim() === initM.name.toLowerCase().trim()
        );
        if (!exists) mergedM.push(initM);
      });
      finalMaterials = mergedM;
    }

    const data = {
      ...INITIAL_MASTER_DATA_STATE,
      ...(stored || {}),
      categories: (stored?.categories && stored.categories.length > 0) ? stored.categories : INITIAL_MASTER_DATA_STATE.categories,
      products: finalProducts,
      materials: finalMaterials,
      suppliers: (stored?.suppliers && stored.suppliers.length > 0) ? stored.suppliers : INITIAL_MASTER_DATA_STATE.suppliers,
      serviceRates: (stored?.serviceRates && stored.serviceRates.length > 0) ? stored.serviceRates : INITIAL_MASTER_DATA_STATE.serviceRates,
      customers: (stored?.customers && stored.customers.length > 0) ? stored.customers : INITIAL_MASTER_DATA_STATE.customers,
      laborEmployees: (stored?.laborEmployees && stored.laborEmployees.length > 0) ? stored.laborEmployees : INITIAL_MASTER_DATA_STATE.laborEmployees,
      laborRates: (stored?.laborRates && stored.laborRates.length > 0) ? stored.laborRates : INITIAL_MASTER_DATA_STATE.laborRates,
      rawMaterials: finalMaterials.filter((m: any) => m.materialType === 'FABRIC'),
      accessories: finalMaterials.filter((m: any) => m.materialType === 'ACCESSORY'),
    };

    if (stored && finalProducts.length > (stored.products?.length || 0)) {
      saveMasterDataArchitectureDb(data);
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (err: any) {
    console.error('API /api/master-data GET error:', err);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat master data' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await verifySessionAuth(request, true);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.reason || 'Akses ditolak: Hanya Owner/Admin yang diizinkan mengubah Master Data.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, state, item, section, itemId } = body;

    let currentState = getMasterDataArchitectureDb() || INITIAL_MASTER_DATA_STATE;

    // 1. Save All (Atomic Save)
    if (action === 'save_all' && state) {
      const saved = saveMasterDataArchitectureDb(state);
      return NextResponse.json({
        success: true,
        message: 'Seluruh arsitektur Master Data berhasil diperbarui di database pusat.',
        data: saved,
      });
    }

    // 2. Reset to Default
    if (action === 'reset_default') {
      const saved = saveMasterDataArchitectureDb(INITIAL_MASTER_DATA_STATE);
      return NextResponse.json({
        success: true,
        message: 'Master Data berhasil di-reset ke nilai default standar konveksi.',
        data: saved,
      });
    }

    // 3. Upsert Generic Section (products, materials, suppliers, serviceRates, customers, laborEmployees, laborRates)
    const validSections = [
      'products',
      'materials',
      'suppliers',
      'serviceRates',
      'customers',
      'laborEmployees',
      'laborRates',
      'rawMaterials',
      'accessories',
    ];

    if (action === 'upsert_item' && section && item) {
      const targetList = (currentState as any)[section];
      if (Array.isArray(targetList)) {
        const idx = targetList.findIndex((it: any) => it.id === item.id);
        if (idx >= 0) {
          targetList[idx] = { ...targetList[idx], ...item, updatedAt: new Date().toISOString() };
        } else {
          targetList.unshift({
            ...item,
            id: item.id || `${section.slice(0, 3)}-${Date.now()}`,
            createdAt: item.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
        saveMasterDataArchitectureDb(currentState);
        return NextResponse.json({
          success: true,
          message: `Data pada modul ${section} berhasil disimpan.`,
          data: currentState,
        });
      }
    }

    // 4. Delete Item from Section
    if (action === 'delete_item' && section && itemId) {
      const targetList = (currentState as any)[section];
      if (Array.isArray(targetList)) {
        (currentState as any)[section] = targetList.filter((it: any) => it.id !== itemId);
        saveMasterDataArchitectureDb(currentState);
        return NextResponse.json({
          success: true,
          message: `Item pada modul ${section} berhasil dihapus.`,
          data: currentState,
        });
      }
    }

    // 5. Backward Compatibility Upserts
    if (action === 'upsert_product' && item) {
      const existingIdx = currentState.products.findIndex((p: any) => p.id === item.id);
      if (existingIdx >= 0) {
        currentState.products[existingIdx] = { ...currentState.products[existingIdx], ...item, updatedAt: new Date().toISOString() };
      } else {
        currentState.products.unshift({ ...item, id: item.id || `prod-${Date.now()}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      }
      saveMasterDataArchitectureDb(currentState);
      return NextResponse.json({ success: true, message: 'Produk berhasil disimpan.', data: currentState });
    }

    return NextResponse.json({ success: false, message: 'Aksi tidak dikenali' }, { status: 400 });
  } catch (err: any) {
    console.error('API /api/master-data POST error:', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Gagal menyimpan master data' },
      { status: 500 }
    );
  }
}
