/**
 * Utility untuk kompresi foto mockup, bukti pengerjaan, dan nota pada browser sebelum disimpan
 * Mengubah foto berukuran besar kamera HP (5MB - 25MB) menjadi sangat ringan (~40KB - 90KB)
 * dengan resolusi visual yang tetap tajam untuk cetak SPK, timeline live tracking & preview.
 * 
 * Dioptimalkan dengan:
 * 1. createImageBitmap (hardware acceleration multi-threaded di GPU tanpa memblokir UI thread)
 * 2. URL.createObjectURL (instan 0ms tanpa konversi string FileReader base64 20MB)
 * 3. Mendukung transparansi PNG secara penuh.
 */
export async function compressImageClient(
  fileOrDataUrl: File | Blob | string,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve) => {
    let isResolved = false;
    const safeResolve = (val: string) => {
      if (!isResolved) {
        isResolved = true;
        clearTimeout(timer);
        resolve(val);
      }
    };

    // Safety timeout: jika dalam 2000ms kompresi belum selesai, segera resolve dengan fallback
    const timer = setTimeout(() => {
      if (typeof fileOrDataUrl === 'string') {
        safeResolve(fileOrDataUrl);
      } else {
        try {
          const r = new FileReader();
          r.onload = () => safeResolve((r.result as string) || '');
          r.onerror = () => safeResolve('');
          r.readAsDataURL(fileOrDataUrl);
        } catch {
          safeResolve('');
        }
      }
    }, 2000);

    try {
      // Deteksi format asli gambar (PNG vs JPG/WEBP)
      const isPng = typeof fileOrDataUrl === 'string'
        ? (fileOrDataUrl.startsWith('data:image/png') || fileOrDataUrl.toLowerCase().includes('.png'))
        : (fileOrDataUrl.type === 'image/png' || (fileOrDataUrl as File).name?.toLowerCase().endsWith('.png'));

      // JALUR 1: Akselerasi Hardware Modern (createImageBitmap) - Tercepat & Ringan Memori di HP
      if (
        typeof window !== 'undefined' &&
        typeof window.createImageBitmap === 'function' &&
        typeof fileOrDataUrl !== 'string'
      ) {
        // Coba akselerasi resize langsung pada GPU jika browser mendukung options
        const bitmapPromise = (createImageBitmap as any)(fileOrDataUrl, {
          resizeWidth: maxWidth,
          resizeQuality: 'medium',
        }).catch(() => createImageBitmap(fileOrDataUrl));

        bitmapPromise
          .then((bitmap: ImageBitmap) => {
            try {
              let width = bitmap.width;
              let height = bitmap.height;

              if (width > maxWidth || height > maxHeight) {
                if (width > height) {
                  height = Math.round((height * maxWidth) / width);
                  width = maxWidth;
                } else {
                  width = Math.round((width * maxHeight) / height);
                  height = maxHeight;
                }
              }

              const canvas = document.createElement('canvas');
              canvas.width = Math.max(1, width);
              canvas.height = Math.max(1, height);

              const ctx = canvas.getContext('2d');
              if (ctx) {
                if (isPng) {
                  ctx.clearRect(0, 0, width, height);
                } else {
                  ctx.fillStyle = '#ffffff';
                  ctx.fillRect(0, 0, width, height);
                }
                ctx.drawImage(bitmap, 0, 0, width, height);
                bitmap.close();

                const outputFormat = isPng ? 'image/png' : 'image/jpeg';
                const compressed = canvas.toDataURL(outputFormat, quality);
                safeResolve(compressed);
                return;
              }
              bitmap.close();
            } catch (err) {
              try { bitmap.close(); } catch {}
            }
            fallbackWithImageElement();
          })
          .catch(() => {
            fallbackWithImageElement();
          });
        return;
      }

      fallbackWithImageElement();

      // JALUR 2: Fallback Image() Element dengan URL.createObjectURL (0ms pointer tanpa FileReader string)
      function fallbackWithImageElement() {
        let objectUrl: string | null = null;
        const cleanup = () => {
          if (objectUrl) {
            try { URL.revokeObjectURL(objectUrl); } catch {}
            objectUrl = null;
          }
        };

        const img = new Image();
        img.onload = () => {
          cleanup();
          let width = img.width;
          let height = img.height;

          // Hitung scaling proporsional
          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            if (typeof fileOrDataUrl === 'string') safeResolve(fileOrDataUrl);
            else {
              const r = new FileReader();
              r.onload = () => safeResolve(r.result as string);
              r.readAsDataURL(fileOrDataUrl);
            }
            return;
          }

          if (isPng) {
            ctx.clearRect(0, 0, width, height);
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
          }

          ctx.drawImage(img, 0, 0, width, height);

          try {
            const outputFormat = isPng ? 'image/png' : 'image/jpeg';
            const compressed = canvas.toDataURL(outputFormat, quality);
            safeResolve(compressed);
          } catch {
            safeResolve(canvas.toDataURL());
          }
        };

        img.onerror = () => {
          cleanup();
          if (typeof fileOrDataUrl === 'string') safeResolve(fileOrDataUrl);
          else {
            try {
              const r = new FileReader();
              r.onload = () => safeResolve((r.result as string) || '');
              r.onerror = () => safeResolve('');
              r.readAsDataURL(fileOrDataUrl);
            } catch {
              safeResolve('');
            }
          }
        };

        if (typeof fileOrDataUrl === 'string') {
          img.src = fileOrDataUrl;
        } else {
          try {
            objectUrl = URL.createObjectURL(fileOrDataUrl);
            img.src = objectUrl;
          } catch {
            // Jika ObjectURL dibatasi lingkungan sandbox
            const reader = new FileReader();
            reader.onload = (e) => {
              const res = e.target?.result as string;
              if (res) img.src = res;
              else safeResolve('');
            };
            reader.onerror = () => safeResolve('');
            reader.readAsDataURL(fileOrDataUrl);
          }
        }
      }
    } catch (e) {
      console.warn('[ImageCompressor] Error:', e);
      if (typeof fileOrDataUrl === 'string') safeResolve(fileOrDataUrl);
      else {
        try {
          const r = new FileReader();
          r.onload = () => safeResolve((r.result as string) || '');
          r.onerror = () => safeResolve('');
          r.readAsDataURL(fileOrDataUrl as File);
        } catch {
          safeResolve('');
        }
      }
    }
  });
}
