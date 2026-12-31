import { NextResponse } from 'next/server';
import { getHppConfigsDb, saveHppConfigsDb } from '@/lib/dbClient';
import { ProductHppConfig } from '@/lib/hppService';
import { ROLE_GROUPS, requireApiSession } from '@/lib/serverAuth';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(request);
    if (auth.errorResponse) return auth.errorResponse;
    const data = getHppConfigsDb();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API /api/hpp GET error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat master data HPP' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiSession(
      request,
      ROLE_GROUPS.ADMIN_OWNER,
      'Akses ditolak: Hanya Owner & Admin yang berhak mengubah Master Data HPP.'
    );
    if (auth.errorResponse) return auth.errorResponse;
    const body = await request.json();
    const { configs, config, action, id } = body;

    let currentConfigs = getHppConfigsDb();

    // 1. Simpan semua konfigurasi
    if (action === 'save_all' && Array.isArray(configs)) {
      currentConfigs = saveHppConfigsDb(configs);
      return NextResponse.json({
        success: true,
        message: 'Seluruh data Master HPP berhasil disimpan dan disinkronkan ke database server',
        data: currentConfigs,
      });
    }

    // 2. Tambah produk baru (CREATE)
    if (action === 'create') {
      const item: ProductHppConfig = config;
      if (!item || !item.productType?.trim()) {
        return NextResponse.json(
          { success: false, message: 'Nama/model produk pakaian wajib diisi' },
          { status: 400 }
        );
      }

      const newId = item.id || `hpp-${Date.now()}`;
      const newRecord: ProductHppConfig = {
        ...item,
        id: newId,
        productType: item.productType.trim(),
      };

      // Cek apakah produk dengan nama serupa sudah ada
      const existingIdx = currentConfigs.findIndex(
        (c) => c.productType.toLowerCase() === item.productType.trim().toLowerCase()
      );

      if (existingIdx >= 0) {
        currentConfigs[existingIdx] = newRecord;
      } else {
        currentConfigs = [newRecord, ...currentConfigs];
      }

      saveHppConfigsDb(currentConfigs);
      return NextResponse.json({
        success: true,
        message: `Produk "${newRecord.productType}" berhasil ditambahkan ke Master HPP`,
        data: currentConfigs,
      });
    }

    // 3. Edit produk yang sudah ada (UPDATE)
    if (action === 'update') {
      const item: ProductHppConfig = config;
      if (!item || !item.id) {
        return NextResponse.json(
          { success: false, message: 'Data produk atau ID produk tidak valid' },
          { status: 400 }
        );
      }

      const existingIdx = currentConfigs.findIndex((c) => c.id === item.id);
      if (existingIdx >= 0) {
        currentConfigs[existingIdx] = {
          ...currentConfigs[existingIdx],
          ...item,
          productType: item.productType.trim(),
        };
      } else {
        currentConfigs.push(item);
      }

      saveHppConfigsDb(currentConfigs);
      return NextResponse.json({
        success: true,
        message: `Perubahan produk "${item.productType}" berhasil disimpan`,
        data: currentConfigs,
      });
    }

    // 4. Hapus produk dari Master HPP (DELETE)
    if (action === 'delete') {
      const targetId = id || config?.id;
      if (!targetId) {
        return NextResponse.json(
          { success: false, message: 'ID produk yang akan dihapus tidak ditentukan' },
          { status: 400 }
        );
      }

      const beforeLen = currentConfigs.length;
      currentConfigs = currentConfigs.filter((c) => c.id !== targetId);

      if (currentConfigs.length === beforeLen) {
        return NextResponse.json(
          { success: false, message: 'Produk tidak ditemukan di database' },
          { status: 404 }
        );
      }

      saveHppConfigsDb(currentConfigs);
      return NextResponse.json({
        success: true,
        message: 'Produk berhasil dihapus dari Master HPP',
        data: currentConfigs,
      });
    }

    // Fallback: Jika dikirim array configs langsung
    if (Array.isArray(configs)) {
      currentConfigs = saveHppConfigsDb(configs);
      return NextResponse.json({
        success: true,
        message: 'Data Master HPP berhasil disimpan',
        data: currentConfigs,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Aksi tidak dikenali atau payload tidak sesuai' },
      { status: 400 }
    );
  } catch (error) {
    console.error('API /api/hpp POST error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memproses data Master HPP di server' },
      { status: 500 }
    );
  }
}
