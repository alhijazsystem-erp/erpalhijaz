import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // Maksimal 10MB per file
const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'pdf', 'webm', 'mp3', 'wav', 'ogg']);

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';

    const publicDir = path.join(process.cwd(), 'public');
    const uploadsBaseDir = path.join(publicDir, 'uploads');

    if (!fs.existsSync(uploadsBaseDir)) {
      fs.mkdirSync(uploadsBaseDir, { recursive: true });
    }

    // 1. Handling Multipart FormData
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const folderParam = (formData.get('folder') as string) || 'proofs';
      const cleanFolder = folderParam.replace(/[^a-zA-Z0-9_-]/g, '') || 'proofs';

      if (!file) {
        return NextResponse.json({ success: false, message: 'File tidak ditemukan' }, { status: 400 });
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ success: false, message: 'Ukuran file melebihi batas aman 10MB.' }, { status: 400 });
      }

      const origName = file.name || 'image.png';
      const extMatch = origName.match(/\.([a-zA-Z0-9]+)$/);
      let ext = extMatch ? extMatch[1].toLowerCase() : 'png';
      if (file.type === 'image/png') ext = 'png';
      else if (file.type === 'image/jpeg' || file.type === 'image/jpg') ext = 'jpg';
      else if (file.type === 'image/webp') ext = 'webp';
      else if (file.type === 'application/pdf') ext = 'pdf';

      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json(
          { success: false, message: 'Format file tidak diizinkan demi keamanan (hanya PNG, JPG, WEBP, PDF, Audio).' },
          { status: 400 }
        );
      }

      const targetDir = path.join(uploadsBaseDir, cleanFolder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const cleanBaseName = path.basename(origName, path.extname(origName)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 90);
      const fileName = `${cleanFolder}_${timestamp}_${cleanBaseName}_${randomStr}.${ext}`;
      const filePath = path.join(targetDir, fileName);

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ success: false, message: 'Ukuran file melebihi batas aman 10MB.' }, { status: 400 });
      }
      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/${cleanFolder}/${fileName}`;

      return NextResponse.json({
        success: true,
        message: 'File berhasil diunggah secara permanen ke server storage',
        url: publicUrl,
        fileName: origName,
        mimeType: file.type || `image/${ext}`,
        size: buffer.length,
      });
    }

    // 2. Handling JSON Base64 Payload
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const dataUrl = body.dataUrl || body.image;
      const folderParam = body.folder || 'proofs';
      const cleanFolder = String(folderParam).replace(/[^a-zA-Z0-9_-]/g, '') || 'proofs';
      const originalFileName = body.fileName || 'upload.png';

      if (!dataUrl || typeof dataUrl !== 'string') {
        return NextResponse.json({ success: false, message: 'Data URL tidak valid' }, { status: 400 });
      }

      let ext = 'jpg';
      let mimeType = 'image/jpeg';
      let base64Data = dataUrl;

      const matches = dataUrl.match(/^data:([A-Za-z0-9\-+/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        mimeType = matches[1].toLowerCase();
        base64Data = matches[2];
        if (mimeType === 'image/png') ext = 'png';
        else if (mimeType === 'image/webp') ext = 'webp';
        else if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') ext = 'jpg';
        else if (mimeType === 'application/pdf') ext = 'pdf';
        else if (mimeType.startsWith('audio/')) ext = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('wav') ? 'wav' : 'webm';
        else {
          return NextResponse.json(
            { success: false, message: 'Tipe media tidak diizinkan demi keamanan.' },
            { status: 400 }
          );
        }
      } else {
        return NextResponse.json({ success: false, message: 'Format Data URL tidak valid.' }, { status: 400 });
      }

      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ success: false, message: 'Ukuran file melebihi batas aman 10MB.' }, { status: 400 });
      }

      const targetDir = path.join(uploadsBaseDir, cleanFolder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const cleanBaseName = path.basename(originalFileName, path.extname(originalFileName)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 90);
      const fileName = `${cleanFolder}_${timestamp}_${cleanBaseName}_${randomStr}.${ext}`;
      const filePath = path.join(targetDir, fileName);

      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/${cleanFolder}/${fileName}`;

      return NextResponse.json({
        success: true,
        message: 'File berhasil disimpan secara permanen di media server',
        url: publicUrl,
        fileName: originalFileName,
        mimeType,
        size: buffer.length,
      });
    }

    return NextResponse.json({ success: false, message: 'Content-Type tidak didukung' }, { status: 400 });
  } catch (error: any) {
    console.error('[API /api/upload] Gagal upload file:', error);
    return NextResponse.json({ success: false, message: 'Gagal menyimpan file' }, { status: 500 });
  }
}
