import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
};

export async function GET(
  request: Request,
  { params }: { params: { path: string[] } }
) {
  try {
    const segments = Array.isArray(params.path) ? params.path : [params.path];
    const cleanSegments = segments.map((s) => s.replace(/[^a-zA-Z0-9._-]/g, ''));
    
    // 1. Cek di public/uploads
    const filePathPublic = path.join(process.cwd(), 'public', 'uploads', ...cleanSegments);
    // 2. Cek di .data/uploads sebagai cadangan
    const filePathData = path.join(process.cwd(), '.data', 'uploads', ...cleanSegments);

    let targetPath = '';
    if (fs.existsSync(filePathPublic) && fs.statSync(filePathPublic).isFile()) {
      targetPath = filePathPublic;
    } else if (fs.existsSync(filePathData) && fs.statSync(filePathData).isFile()) {
      targetPath = filePathData;
    }

    if (!targetPath) {
      return new NextResponse('File not found', { status: 404 });
    }

    const buffer = fs.readFileSync(targetPath);
    const ext = path.extname(targetPath).replace('.', '').toLowerCase();
    const contentType = MIME_MAP[ext] || 'application/octet-stream';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      },
    });
  } catch (error: any) {
    console.error('[Uploads Route] Gagal melayani file:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
