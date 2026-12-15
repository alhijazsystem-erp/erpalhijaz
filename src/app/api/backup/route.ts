import { NextResponse } from 'next/server';
import { getDatabaseBackupJson, restoreDatabaseFromJson, createBackupFile } from '@/lib/dbClient';
import { getVerifiedSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session || session.div !== 'owner') {
      return NextResponse.json(
        {
          success: false,
          error: 'Akses Ditolak (401 Unauthorized): Hanya Owner resmi yang terverifikasi yang dapat mengunduh backup database.',
        },
        { status: 401 }
      );
    }

    createBackupFile();

    const json = getDatabaseBackupJson();
    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `alhijaz_erp_backup_${dateStr}.json`;

    return new NextResponse(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session || session.div !== 'owner') {
      return NextResponse.json(
        {
          success: false,
          error: 'Akses Ditolak (401 Unauthorized): Membutuhkan otorisasi Owner resmi untuk memulihkan database.',
        },
        { status: 401 }
      );
    }

    const body = await request.text();
    if (!body || !body.trim()) {
      return NextResponse.json({ success: false, error: 'Data backup kosong' }, { status: 400 });
    }

    const success = restoreDatabaseFromJson(body);
    if (!success) {
      return NextResponse.json({ success: false, error: 'Format data backup tidak valid' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Database berhasil dipulihkan dari data backup!',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
