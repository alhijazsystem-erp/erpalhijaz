import { ReceiptOCRResult } from './types';

/**
 * Helper: Preprocess image with Canvas (Grayscale & Contrast Boost) untuk hasil OCR maksimal
 */
async function preprocessImageForOcr(imageSource: string): Promise<string> {
  if (typeof window === 'undefined') return imageSource;
  
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageSource);
          return;
        }

        // Limit dimensions to max 1600px width/height for fast & sharp processing
        let width = img.width;
        let height = img.height;
        const maxDim = 1600;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;

        ctx.drawImage(img, 0, 0, width, height);
        const imgData = ctx.getImageData(0, 0, width, height);
        const d = imgData.data;

        // Grayscale & Contrast Enhancement
        for (let i = 0; i < d.length; i += 4) {
          // Grayscale luminansi
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          
          // Contrast stretch
          const contrast = 1.25; // Boost contrast
          const factor = (259 * (contrast * 100 + 255)) / (255 * (259 - contrast * 100));
          const adjusted = Math.min(255, Math.max(0, factor * (gray - 128) + 128));

          d[i] = adjusted;
          d[i + 1] = adjusted;
          d[i + 2] = adjusted;
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch (e) {
        console.warn('[OCR Preprocess] Fallback ke gambar asli:', e);
        resolve(imageSource);
      }
    };
    img.onerror = () => resolve(imageSource);
    img.src = imageSource;
  });
}

/**
 * Intelligent Parser: Mengurai teks mentah OCR nota menjadi entitas terstruktur akurat
 */
export function parseReceiptText(rawText: string): ReceiptOCRResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const fullTextLower = rawText.toLowerCase();
  const today = new Date().toISOString().split('T')[0];

  // 1. Deteksi Nama Toko / Merchant Cerdas
  let merchantName = '';

  // A. Deteksi Jaringan Toko & SPBU Ternama di Indonesia
  if (
    fullTextLower.includes('pertamina') ||
    fullTextLower.includes('spbu') ||
    fullTextLower.includes('spu') ||
    fullTextLower.includes('pertamax') ||
    fullTextLower.includes('pertalite') ||
    fullTextLower.includes('solar')
  ) {
    const spbuLine = lines.find((l) => /spbu|spu\b/i.test(l));
    if (spbuLine) {
      let cleanedSpbu = spbuLine
        .replace(/spu\b/i, 'SPBU')
        .replace(/[^\w\s]/g, '')
        .trim();
      // Perbaiki typo umum OCR (Cipadund -> Cipadung)
      cleanedSpbu = cleanedSpbu.replace(/cipadund/i, 'Cipadung');
      merchantName = `${cleanedSpbu} (Pertamina)`;
    } else {
      merchantName = 'SPBU Pertamina';
    }
  } else if (fullTextLower.includes('indomaret')) {
    merchantName = 'Indomaret';
  } else if (fullTextLower.includes('alfamart')) {
    merchantName = 'Alfamart';
  } else if (fullTextLower.includes('superindo')) {
    merchantName = 'Superindo';
  }

  // B. Jika belum terdeteksi, cari baris teratas yang benar-benar memuat nama toko (bukan deretan angka acak)
  if (!merchantName) {
    for (let i = 0; i < Math.min(6, lines.length); i++) {
      const line = lines[i];
      // Abaikan baris yang hanya angka / tanggal / kode transaksi
      if (/^[\d\s\-\/\:\.\,\*\#]+$/.test(line)) continue;
      // Abaikan kata kunci header nota
      if (/^(struk|nota|bon|bill|receipt|faktur|shift|no\.|waktu|kasir|operator)/i.test(line)) continue;

      const lettersOnly = line.replace(/[^a-zA-Z]/g, '');
      if (lettersOnly.length < 4) continue; // Jangan ambil singkatan pendek atau noise

      const cleanLine = line.replace(/[^\w\s\.\,\&\-]/gi, '').trim();
      if (cleanLine.length >= 4) {
        merchantName = cleanLine;
        break;
      }
    }
  }

  if (!merchantName) merchantName = 'Toko / Vendor Workshop';

  // 2. Deteksi Tanggal Transaksi (Format DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, dsb.)
  let date = today;
  const dateRegex = /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})\b/;
  const dateIsoRegex = /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/;

  for (const line of lines) {
    const isoMatch = line.match(dateIsoRegex);
    if (isoMatch) {
      const y = isoMatch[1];
      const m = isoMatch[2].padStart(2, '0');
      const d = isoMatch[3].padStart(2, '0');
      date = `${y}-${m}-${d}`;
      break;
    }

    const match = line.match(dateRegex);
    if (match) {
      let dn = parseInt(match[1], 10);
      let mn = parseInt(match[2], 10);
      let y = match[3];
      if (y.length === 2) y = `20${y}`;

      // Koreksi jika OCR salah membalikkan bulan/hari (e.g. 06/18/2026 -> 18/06/2026)
      if (mn > 12 && dn <= 12) {
        const tmp = dn;
        dn = mn;
        mn = tmp;
      }

      if (mn <= 12 && dn <= 31) {
        date = `${y}-${String(mn).padStart(2, '0')}-${String(dn).padStart(2, '0')}`;
        break;
      }
    }
  }

  // 3. Parser Angka Rupiah Presisi (Mendukung pemisah ribuan titik & koma tanpa konflik Rp.)
  const parseAmount = (valStr: string): number => {
    if (!valStr) return 0;
    // Bersihkan prefix mata uang terlebih dahulu agar titik pada "Rp." tidak merusak angka
    let cleaned = valStr.replace(/(?:Rp\.?|IDR\.?)\s*/gi, '').trim();
    cleaned = cleaned.replace(/[^\d.,]/g, '');
    if (!cleaned) return 0;

    // A. Mengandung titik dan koma: 20.000,00 atau 20,000.00
    if (cleaned.includes('.') && cleaned.includes(',')) {
      const lastDot = cleaned.lastIndexOf('.');
      const lastComma = cleaned.lastIndexOf(',');
      if (lastComma > lastDot) {
        // Titik adalah ribuan, koma adalah desimal sen (Format Indonesia: 20.000,00)
        return parseInt(cleaned.substring(0, lastComma).replace(/\./g, ''), 10) || 0;
      } else {
        // Koma adalah ribuan, titik adalah desimal sen (Format US: 20,000.00)
        return parseInt(cleaned.substring(0, lastDot).replace(/,/g, ''), 10) || 0;
      }
    }

    // B. Hanya mengandung koma: 20,000 atau 15,950
    if (cleaned.includes(',')) {
      const parts = cleaned.split(',');
      const lastPart = parts[parts.length - 1];
      if (lastPart.length === 3) {
        // Pemisah ribuan (20,000 -> 20000)
        return parseInt(cleaned.replace(/,/g, ''), 10) || 0;
      } else if (lastPart.length === 2) {
        // Desimal sen (20,00 -> 20)
        return parseInt(parts[0], 10) || 0;
      }
      return parseInt(cleaned.replace(/,/g, ''), 10) || 0;
    }

    // C. Hanya mengandung titik: 20.000 atau 1.25 (liter)
    if (cleaned.includes('.')) {
      const parts = cleaned.split('.');
      const lastPart = parts[parts.length - 1];
      if (lastPart.length === 3) {
        // Pemisah ribuan (20.000 -> 20000)
        return parseInt(cleaned.replace(/\./g, ''), 10) || 0;
      } else {
        // Desimal satuan kecil (misal volume: 1.25 Liter) -> bukan ribuan rupiah
        return Math.floor(parseFloat(cleaned)) || 0;
      }
    }

    return parseInt(cleaned, 10) || 0;
  };

  // 4. Deteksi Total Biaya (Prioritaskan baris TOTAL / JUMLAH / BAYAR)
  const detectedAmounts: { label: string; amount: number; isTotalKeyword: boolean }[] = [];

  lines.forEach((line) => {
    const upper = line.toUpperCase();
    const isTotal =
      upper.includes('TOTAL') ||
      upper.includes('JUMLAH') ||
      upper.includes('BAYAR') ||
      upper.includes('TAGIHAN') ||
      upper.includes('GRAND') ||
      upper.includes('SUBTOTAL') ||
      upper.includes('NETTO');

    // Abaikan baris kembalian / tunai jika bukan total
    if (upper.includes('KEMBALI') || upper.includes('CHANGE')) return;

    const numMatches = line.match(/(?:Rp\.?|IDR)?\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?|[0-9]{4,})/gi);
    if (numMatches) {
      numMatches.forEach((m) => {
        const val = parseAmount(m);
        // Validasi pengeluaran riil workshop konveksi (Rp 1.000 s/d Rp 100.000.000)
        if (val >= 1000 && val <= 100000000) {
          detectedAmounts.push({
            label: line,
            amount: val,
            isTotalKeyword: isTotal,
          });
        }
      });
    }
  });

  let totalAmount = 0;
  const totalMatches = detectedAmounts.filter((a) => a.isTotalKeyword);
  if (totalMatches.length > 0) {
    totalAmount = Math.max(...totalMatches.map((a) => a.amount));
  } else if (detectedAmounts.length > 0) {
    totalAmount = Math.max(...detectedAmounts.map((a) => a.amount));
  }

  // 5. Deteksi Rincian Barang (Items)
  const items: { description: string; amount: number }[] = [];
  lines.forEach((line) => {
    const upper = line.toUpperCase();
    if (
      upper.includes('TOTAL') ||
      upper.includes('KEMBALI') ||
      upper.includes('TUNAI') ||
      upper.includes('TERIMA KASIH') ||
      upper.includes('NPWP') ||
      upper.includes('OPERATOR') ||
      upper.includes('WAKTU') ||
      upper.includes('SHIFT')
    ) {
      return;
    }

    const numMatches = line.match(/(?:Rp\.?|IDR)?\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?|[0-9]{4,})/i);
    if (numMatches && numMatches[0]) {
      const val = parseAmount(numMatches[0]);
      const desc = line.replace(numMatches[0], '').replace(/[^\w\s\(\)\/\-\.\%]/gi, '').trim();
      if (val >= 1000 && desc.length >= 3) {
        items.push({ description: desc, amount: val });
      }
    }
  });

  // Jika item spesifik tidak terpecah tetapi ada nama produk (misal: "Nama Produk: PERTAMAX")
  const productLine = lines.find((l) => /nama produk|produk|item\b/i.test(l));
  if (items.length === 0 && totalAmount > 0) {
    let desc = `Belanja di ${merchantName}`;
    if (productLine) {
      const cleanProd = productLine.replace(/nama produk\s*[:\-\s]*/i, '').trim();
      if (cleanProd) desc = `Pembelian ${cleanProd} di ${merchantName}`;
    }
    items.push({
      description: desc,
      amount: totalAmount,
    });
  }

  // 6. Klasifikasi Kategori Akuntansi Cerdas
  let category = 'Bahan Baku & Aksesoris';

  if (
    fullTextLower.includes('bensin') ||
    fullTextLower.includes('pertalite') ||
    fullTextLower.includes('pertamax') ||
    fullTextLower.includes('solar') ||
    fullTextLower.includes('spbu') ||
    fullTextLower.includes('spu') ||
    fullTextLower.includes('tol') ||
    fullTextLower.includes('parkir') ||
    fullTextLower.includes('jne') ||
    fullTextLower.includes('jnt') ||
    fullTextLower.includes('kargo') ||
    fullTextLower.includes('ojek') ||
    fullTextLower.includes('grab') ||
    fullTextLower.includes('gojek')
  ) {
    category = 'Bensin, Transport & Ekspedisi Kargo';
  } else if (
    fullTextLower.includes('makan') ||
    fullTextLower.includes('resto') ||
    fullTextLower.includes('warung') ||
    fullTextLower.includes('kopi') ||
    fullTextLower.includes('nasi') ||
    fullTextLower.includes('dapur') ||
    fullTextLower.includes('snack') ||
    fullTextLower.includes('galon') ||
    fullTextLower.includes('catering')
  ) {
    category = 'Biaya Konsumsi & Lembur Workshop';
  } else if (
    fullTextLower.includes('upah print pres') ||
    fullTextLower.includes('upah sublim') ||
    fullTextLower.includes('ongkos pres sublim')
  ) {
    category = 'Upah Print Pres Sublim';
  } else if (
    fullTextLower.includes('sublim') ||
    fullTextLower.includes('print pres') ||
    fullTextLower.includes('print press') ||
    fullTextLower.includes('maklon sublim') ||
    fullTextLower.includes('makloon sublim')
  ) {
    category = 'Makloon Print Pres Sublim';
  } else if (
    fullTextLower.includes('percetakan') ||
    fullTextLower.includes('cetak nota') ||
    fullTextLower.includes('cetak brosur') ||
    fullTextLower.includes('cetak banner') ||
    fullTextLower.includes('cetak stiker')
  ) {
    category = 'Biaya Cetak Percetakan';
  } else if (
    fullTextLower.includes('sablon') ||
    fullTextLower.includes('tinta') ||
    fullTextLower.includes('dtf') ||
    fullTextLower.includes('bordir') ||
    fullTextLower.includes('plastisol') ||
    fullTextLower.includes('film') ||
    fullTextLower.includes('powder')
  ) {
    category = 'Maklon Cetak Sablon DTF & Plastisol';
  } else if (
    fullTextLower.includes('oli') ||
    fullTextLower.includes('servis') ||
    fullTextLower.includes('mesin') ||
    fullTextLower.includes('jarum') ||
    fullTextLower.includes('sparepart') ||
    fullTextLower.includes('dinamo') ||
    fullTextLower.includes('obras')
  ) {
    category = 'Pemeliharaan & Servis Mesin Pabrik';
  } else if (
    fullTextLower.includes('lakban') ||
    fullTextLower.includes('plastik') ||
    fullTextLower.includes('atk') ||
    fullTextLower.includes('kertas') ||
    fullTextLower.includes('nota') ||
    fullTextLower.includes('spidol')
  ) {
    category = 'Perlengkapan Packing, Lakban & ATK';
  } else if (
    fullTextLower.includes('makloon finishing') ||
    fullTextLower.includes('maklon finishing')
  ) {
    category = 'Makloon Finishing';
  } else if (
    fullTextLower.includes('upah cutting') ||
    fullTextLower.includes('ongkos cutting') ||
    fullTextLower.includes('upah potong') ||
    fullTextLower.includes('ongkos potong') ||
    fullTextLower.includes('potong kain')
  ) {
    category = 'Upah Cutting';
  } else if (
    fullTextLower.includes('upah jahit') ||
    fullTextLower.includes('ongkos jahit') ||
    fullTextLower.includes('borongan jahit') ||
    fullTextLower.includes('penjahit')
  ) {
    category = 'Upah Jahit';
  } else if (
    fullTextLower.includes('upah finishing') ||
    fullTextLower.includes('ongkos finishing') ||
    fullTextLower.includes('buang benang') ||
    fullTextLower.includes('gosok uap') ||
    fullTextLower.includes('steam packing')
  ) {
    category = 'Upah Finishing';
  } else if (
    fullTextLower.includes('maklon jahit') ||
    fullTextLower.includes('makloon jahit') ||
    fullTextLower.includes('cmt')
  ) {
    category = 'Makloon Jahit & CMT (Subkontrak)';
  } else if (
    fullTextLower.includes('kain') ||
    fullTextLower.includes('combed') ||
    fullTextLower.includes('drill') ||
    fullTextLower.includes('fleece') ||
    fullTextLower.includes('cotton')
  ) {
    category = 'Bahan Baku Kain & Rib Utama';
  } else if (
    fullTextLower.includes('sewa') ||
    fullTextLower.includes('kontrakan') ||
    fullTextLower.includes('ruko') ||
    fullTextLower.includes('gedung')
  ) {
    category = 'Beban Sewa Kantor & Workshop';
  } else if (
    (fullTextLower.includes('benang') && !fullTextLower.includes('buang benang')) ||
    fullTextLower.includes('kancing') ||
    fullTextLower.includes('resleting') ||
    fullTextLower.includes('zipper') ||
    fullTextLower.includes('label')
  ) {
    category = 'Aksesoris, Kancing, Resleting & Benang';
  } else {
    category = 'Pengeluaran Lainnya';
  }

  return {
    merchantName,
    date,
    totalAmount,
    items,
    category,
    confidenceScore: totalAmount > 0 ? 0.95 : 0.6,
  };
}

/**
 * OCR Engine Utama: Mengekstrak teks dari foto nota (Gemini Vision AI + Smart Local Fallback)
 * Mendukung pembacaan struk cetak & nota KONTAN TULIS TANGAN
 */
export async function parseReceiptImage(
  imageFileOrBase64: string,
  onProgress?: (progressPercent: number, statusText: string) => void,
  customApiKey?: string
): Promise<ReceiptOCRResult> {
  // 1. Prioritas Utama: Coba deteksi menggunakan Gemini Vision AI (Bisa membaca tulisan tangan & nota cetak)
  try {
    if (onProgress) onProgress(30, 'Menghubungkan ke Gemini AI Vision (Membaca teks cetak & tulis tangan)...');
    
    const res = await fetch('/api/ai/scan-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: imageFileOrBase64,
        apiKey: customApiKey,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        if (onProgress) {
          onProgress(
            100,
            json.isHandwritten
              ? '✅ Nota Tulis Tangan Berhasil Dibaca oleh Gemini Vision AI!'
              : '✅ Nota Berhasil Dibaca oleh Gemini Vision AI!'
          );
        }
        return {
          ...json.data,
          engine: 'gemini',
          isHandwritten: json.isHandwritten,
        };
      } else if (json.noKey) {
        if (onProgress) onProgress(100, 'Kunci Gemini AI belum terpasang di sistem.');
        return {
          merchantName: '',
          date: new Date().toISOString().split('T')[0],
          totalAmount: 0,
          items: [],
          category: 'Operasional Workshop',
          confidenceScore: 0,
          noKey: true,
          notes: json.message || 'Kunci Gemini API belum terpasang',
        };
      }
    }
  } catch (apiErr) {
    console.warn('[Gemini AI Vision]: Kendala koneksi ke AI Vision:', apiErr);
  }

  // 2. Fallback Ringan jika AI offline atau belum terpasang kunci
  if (onProgress) onProgress(100, 'Silakan lengkapi atau periksa rincian nota...');
  return {
    merchantName: '',
    date: new Date().toISOString().split('T')[0],
    totalAmount: 0,
    items: [],
    category: 'Operasional Workshop',
    confidenceScore: 0,
    engine: 'manual',
  };
}
