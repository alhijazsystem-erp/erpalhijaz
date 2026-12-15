import { NextResponse } from 'next/server';
import { getSystemSettingsDb, saveSystemSettingsDb } from '@/lib/dbClient';
import { DEFAULT_SYSTEM_SETTINGS, SystemSettingsConfig } from '@/lib/systemSettings';
import { getVerifiedSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    const raw = getSystemSettingsDb();
    const merged: SystemSettingsConfig = {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...(raw || {}),
      company: { ...DEFAULT_SYSTEM_SETTINGS.company, ...(raw?.company || {}) },
      banks: Array.isArray(raw?.banks) && raw.banks.length > 0 ? raw.banks : DEFAULT_SYSTEM_SETTINGS.banks,
      finance: { ...DEFAULT_SYSTEM_SETTINGS.finance, ...(raw?.finance || {}) },
      hrd: { ...DEFAULT_SYSTEM_SETTINGS.hrd, ...(raw?.hrd || {}) },
    };

    // Jika belum login, hanya kembalikan identitas brand publik (tanpa rekening bank / aturan finance/HRD internal)
    if (!session) {
      return NextResponse.json(
        {
          success: true,
          data: {
            company: merged.company,
          },
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: merged,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil pengaturan sistem' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session || (session.div !== 'owner' && session.div !== 'admin')) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Hanya Owner/Admin yang diizinkan mengubah pengaturan sistem.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Data pengaturan tidak valid atau format salah' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const current = getSystemSettingsDb() || DEFAULT_SYSTEM_SETTINGS;
    const toSave: SystemSettingsConfig = {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...current,
      ...body,
      company: {
        ...DEFAULT_SYSTEM_SETTINGS.company,
        ...(current.company || {}),
        ...(body.company || {}),
      },
      banks:
        Array.isArray(body.banks) && body.banks.length > 0
          ? body.banks
          : Array.isArray(current.banks) && current.banks.length > 0
            ? current.banks
            : DEFAULT_SYSTEM_SETTINGS.banks,
      finance: {
        ...DEFAULT_SYSTEM_SETTINGS.finance,
        ...(current.finance || {}),
        ...(body.finance || {}),
      },
      hrd: {
        ...DEFAULT_SYSTEM_SETTINGS.hrd,
        ...(current.hrd || {}),
        ...(body.hrd || {}),
      },
      updatedAt: new Date().toISOString(),
      updatedBy: body.updatedBy || 'Owner & Admin',
    };

    const saved = saveSystemSettingsDb(toSave);
    return NextResponse.json(
      {
        success: true,
        message: 'Pengaturan sistem berhasil disimpan secara terpusat ke database Al Hijaz',
        data: saved,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API Settings POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan pengaturan sistem' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
