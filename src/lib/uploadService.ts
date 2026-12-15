/**
 * Helper Service untuk Upload File & Foto Bukti ke Server Storage
 * Menghasilkan URL Publik Permanen (misal /uploads/proofs/... atau /uploads/logos/...)
 * yang dapat diakses oleh semua perangkat secara realtime tanpa blob URL lokal.
 */

export interface UploadResult {
  success: boolean;
  url: string;
  fileName?: string;
  mimeType?: string;
  error?: string;
}

export type UploadFolder = 'proofs' | 'designs' | 'logos' | 'general' | 'receipts' | 'resellers';

/**
 * Unggah File (File object dari <input type="file"> atau dropzone)
 */
export async function uploadFileToServer(
  file: File,
  folder: UploadFolder = 'proofs'
): Promise<UploadResult> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Gagal mengunggah file ke server');
    }

    return {
      success: true,
      url: data.url,
      fileName: data.fileName,
      mimeType: data.mimeType,
    };
  } catch (err: any) {
    console.warn('[uploadFileToServer] Gagal unggah:', err);
    return {
      success: false,
      url: '',
      error: err.message,
    };
  }
}

/**
 * Unggah Base64 / Data URL ke Server Storage (untuk hasil kompresi canvas)
 */
export async function uploadDataUrlToServer(
  dataUrl: string,
  fileName: string = 'image.jpg',
  folder: UploadFolder = 'proofs'
): Promise<UploadResult> {
  try {
    // Jika sudah berupa URL relatif server, tidak perlu di-upload ulang
    if (dataUrl.startsWith('/uploads/') || dataUrl.startsWith('http')) {
      return {
        success: true,
        url: dataUrl,
        fileName,
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        fileName,
        folder,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Gagal menyimpan media base64 ke server');
    }

    return {
      success: true,
      url: data.url,
      fileName: data.fileName,
      mimeType: data.mimeType,
    };
  } catch (err: any) {
    console.warn('[uploadDataUrlToServer] Gagal simpan base64 ke server:', err);
    // Fallback: kembalikan dataUrl jika server offline / timeout sementara
    return {
      success: false,
      url: dataUrl,
      error: err.message,
    };
  }
}
