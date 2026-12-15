import { NextResponse } from 'next/server';
import { getGeminiApiKeyDb, saveGeminiApiKeyDb } from '@/lib/dbClient';
import { checkRateLimit } from '@/lib/security';
import path from 'path';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Helper: Ekstraksi nominal transfer bank (BCA, Mandiri, BRI, BNI, BSI, CIMB, Permata, Danamon, Seabank, Jago, QRIS, e-Wallet, dsb) dari teks OCR
function extractBankTransferSlip(text: string, expectedAmount: number = 0) {
  const isSuccess = /berhasil|sukses|success|selesai|diproses|terkirim|berhasil diproses|transaksi berhasil/i.test(text);

  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  // Kata kunci pengecualian (bukan nominal transfer):
  const ignorePatterns = [
    /tujuan\s*transfer/i,
    /ke\s*rekening/i,
    /dari\s*rekening/i,
    /rekening\s*tujuan/i,
    /rekening\s*asal/i,
    /rekening\s*sumber/i,
    /sumber\s*dana/i,
    /no(?:mor)?\.?\s*rekening/i,
    /no(?:mor)?\.?\s*rek\b/i,
    /nomor\s*kartu/i,
    /virtual\s*account/i,
    /no(?:mor)?\s*va\b/i,
    /no(?:mor)?\s*referensi/i,
    /ref(?:erence)?\s*no/i,
    /id\s*transaksi/i,
    /nomor\s*urut/i,
    /jam\s*:/i,
    /tanggal\s*:/i,
    /waktu\s*:/i,
    /terminal\s*id/i,
    /nomor\s*pelanggan/i,
    /kode\s*bayar/i,
  ];

  // Rekening resmi CV AL HIJAZ GARMENT INDONESIA yang tidak boleh dibaca sebagai nominal transfer
  const knownAccounts = ['2833303856', '2833-303-856', '2833 303 856'];

  // Deteksi Nama Bank dari teks struk
  let bankName = 'Bank Transfer';
  if (/bca|klikbca|mybca/i.test(text)) bankName = 'BCA';
  else if (/mandiri|livin/i.test(text)) bankName = 'Mandiri';
  else if (/bri|brimo/i.test(text)) bankName = 'BRI';
  else if (/bni|wondr/i.test(text)) bankName = 'BNI';
  else if (/bsi/i.test(text)) bankName = 'BSI';
  else if (/cimb|octo/i.test(text)) bankName = 'CIMB Niaga';
  else if (/permata/i.test(text)) bankName = 'Permata';
  else if (/danamon/i.test(text)) bankName = 'Danamon';
  else if (/seabank/i.test(text)) bankName = 'SeaBank';
  else if (/jago/i.test(text)) bankName = 'Bank Jago';
  else if (/neo\s*commerce|bank\s*neo/i.test(text)) bankName = 'Bank Neo';
  else if (/qris/i.test(text)) bankName = 'QRIS';
  else if (/gopay/i.test(text)) bankName = 'GoPay';
  else if (/ovo/i.test(text)) bankName = 'OVO';
  else if (/dana/i.test(text)) bankName = 'DANA';
  else if (/shopee/i.test(text)) bankName = 'ShopeePay';
  else if (/flip/i.test(text)) bankName = 'Flip';

  // Deteksi Nama Penerima jika ada
  let recipientName = '';
  const recipientMatch = text.match(/(?:nama\s*penerima|penerima|ke\s*nama|nama)\s*[:.]?\s*([a-z0-9\s.,-]+)(?:\n|$)/i);
  if (recipientMatch && !/rekening|bank|bca|mandiri|bri|bni/i.test(recipientMatch[1])) {
    recipientName = recipientMatch[1].trim();
  } else if (/AL HIJAZ/i.test(text)) {
    recipientName = 'AL HIJAZ GARMENT';
  }

  // Helper untuk parsing nominal mata uang Rupiah
  function parseAmountString(raw: string): number {
    if (!raw) return 0;
    let s = raw.trim();
    // Hilangkan prefix mata uang
    s = s.replace(/^(?:rp\.?|idr)\s*/i, '').trim();
    // Cek sen desimal di akhir: ,00 atau .00
    if (/[,.]00$/.test(s)) {
      s = s.slice(0, -3);
    }
    // Hapus pemisah ribuan titik / koma / spasi
    s = s.replace(/[.,\s]/g, '');
    const val = parseInt(s, 10);
    return isNaN(val) ? 0 : val;
  }

  const amountLabelRegex = /(?:^|[^\w])(jumlah|nominal|total\s*(?:transfer|transaksi|bayar|pembayaran)?|sebesar|diterima)(?:[^\w\d]|$)/i;

  const candidates: Array<{ amount: number; raw: string; line: string; score: number }> = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prevLine = i > 0 ? lines[i - 1] : '';
    const isExcluded = ignorePatterns.some(p => p.test(line));

    let hasAmountLabel = amountLabelRegex.test(line) && !/tujuan|rekening|sumber|asal|ke\s+rek|dari\s+rek/i.test(line);

    // Cek jika baris sebelumnya adalah label nominal (tampilan stacked dua baris)
    const prevIsLabel = amountLabelRegex.test(prevLine) && !/tujuan|rekening|sumber|asal|ke\s+rek|dari\s+rek/i.test(prevLine);
    if (prevIsLabel) {
      hasAmountLabel = true;
    }

    // Pola angka nominal
    const moneyRegex = /(?:rp\.?|idr)?\s*([0-9]{1,3}(?:[.,\s][0-9]{3})+(?:[,.][0-9]{2})?|[0-9]{4,10})/gi;
    let m: RegExpExecArray | null;
    while ((m = moneyRegex.exec(line)) !== null) {
      const parsedVal = parseAmountString(m[0]);
      if (parsedVal <= 0) continue;

      // Filter: Tolak rekening resmi perusahaan
      if (knownAccounts.includes(String(parsedVal))) continue;

      let score = 0;
      if (isExcluded) {
        score -= 100;
      }
      if (hasAmountLabel) {
        score += 60;
      }
      if (/rp\.?|idr/i.test(m[0]) || /rp\.?|idr/i.test(line)) {
        score += 30;
      }
      if (/[.,][0-9]{3}/.test(m[1])) {
        score += 20;
      }
      // Jika nominal sama dengan sisa tagihan pesanan, beri bobot tertinggi
      if (expectedAmount > 0 && parsedVal === expectedAmount) {
        score += 100;
      }
      // Penalti biaya transfer kecil (Rp 0, 2.500, 4.000, 6.500)
      if (parsedVal === 0 || parsedVal === 2500 || parsedVal === 4000 || parsedVal === 6500) {
        score -= 25;
      }

      candidates.push({
        amount: parsedVal,
        raw: m[0],
        line,
        score,
      });
    }
  }

  // Urutkan kandidat berdasarkan skor tertinggi
  candidates.sort((a, b) => b.score - a.score);

  const best = candidates.find(c => c.score > 0);

  if (best) {
    return {
      isSuccess,
      amount: best.amount,
      rawAmount: best.raw,
      confidence: best.score,
      bankName,
      recipientName,
    };
  }

  return {
    isSuccess,
    amount: 0,
    rawAmount: '',
    confidence: 0,
    bankName,
    recipientName,
  };
}

// Helper: OCR Lokal Tesseract.js (Offline & Fallback tanpa ketergantungan API eksternal)
async function runLocalTesseract(cleanBase64: string): Promise<string> {
  try {
    const { createWorker } = await import('tesseract.js');
    const path = await import('path');
    const buf = Buffer.from(cleanBase64, 'base64');
    const workerPath = path.resolve(process.cwd(), 'node_modules/tesseract.js/src/worker-script/node/index.js');
    const langPath = path.resolve(process.cwd());
    const worker = await createWorker('eng', 1, {
      workerPath,
      langPath,
      cacheMethod: 'readOnly',
      gzip: false,
    });
    const ret = await worker.recognize(buf);
    await worker.terminate();
    return ret.data.text || '';
  } catch (err: any) {
    console.warn('[Local Tesseract OCR] Gagal memproses gambar:', err?.message || err);
    return '';
  }
}

export async function GET() {
  try {
    const key = getGeminiApiKeyDb();
    return NextResponse.json({
      success: true,
      hasKey: !!key,
      maskedKey: key ? `${key.substring(0, 6)}...${key.substring(key.length - 4)}` : '',
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 'local';
    const rateCheck = checkRateLimit(`ocr_${ip}`, 60, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json({ success: false, message: 'Terlalu banyak permintaan scan. Mohon tunggu sejenak.' }, { status: 429 });
    }

    const body = await request.json();

    // 1. Aksi Simpan Kunci API Gemini
    if (body.action === 'save_key') {
      const newKey = (body.apiKey || '').trim();
      if (!newKey) {
        return NextResponse.json({ success: false, message: 'Kunci API tidak boleh kosong.' }, { status: 400 });
      }
      saveGeminiApiKeyDb(newKey);
      return NextResponse.json({
        success: true,
        message: 'Kunci Google Gemini API berhasil disimpan permanen!',
        hasKey: true,
        maskedKey: `${newKey.substring(0, 6)}...${newKey.substring(newKey.length - 4)}`,
      });
    }

    // 2. Aksi Scan Bukti Pembayaran / Nota Transaksi
    const imageBase64 = body.image;
    if (!imageBase64) {
      return NextResponse.json({ success: false, message: 'Data gambar nota/bukti transfer tidak ditemukan.' }, { status: 400 });
    }

    const clientKey = (body.apiKey || '').trim();
    const effectiveKey = clientKey || getGeminiApiKeyDb() || process.env.GEMINI_API_KEY || '';

    // Bersihkan base64 string
    let mimeType = 'image/jpeg';
    let cleanBase64 = imageBase64;
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      cleanBase64 = parts[1];
      const matchMime = parts[0].match(/data:(image\/[a-zA-Z0-9+.-]+)/);
      if (matchMime) {
        mimeType = matchMime[1];
      }
    }

    const candidateModels = [
      'gemini-2.0-flash',
      'gemini-1.5-flash',
      'gemini-1.5-pro',
    ];

    const isPaymentProof = body.mode === 'payment_proof' || body.type === 'payment_proof' || !!body.isPaymentProof;
    const expectedAmount = Number(body.expectedAmount || body.remainingAmount || 0);

    // ========================================================
    // MODE 1: VERIFIKASI BUKTI TRANSFER BANK / STRUK PELUNASAN
    // ========================================================
    if (isPaymentProof) {
      // Prioritas 1: Gunakan Gemini Vision jika kunci API terpasang
      if (effectiveKey) {
        try {
          const bankPrompt = `Anda adalah AI Verifikasi Bukti Transfer Perbankan Indonesia untuk AL HIJAZ GARMENT.
Analisis gambar screenshot m-Banking atau struk transfer bank / ATM / QRIS ini secara sangat teliti.
Mendukung semua format transfer perbankan & e-wallet Indonesia (BCA, Mandiri, BRI, BNI, BSI, CIMB Niaga, Permata, Danamon, Seabank, Jago, Neo, Dana, OVO, Gopay, ShopeePay, Flip, QRIS).

${expectedAmount > 0 ? `INFORMASI PENTING: Sisa tagihan pesanan yang diharapkan adalah Rp ${expectedAmount.toLocaleString('id-ID')}. Periksa apakah bukti transfer ini membayar nominal ini.` : ''}

TUGAS UTAMA:
- Cari STATUS TRANSAKSI: Apakah BERHASIL / SUKSES / PENDING / GAGAL.
- Baca TOTAL NOMINAL YANG DITRANSFER (angka bulat murni dalam Rupiah, contoh Rp 4.140.000,00 menjadi 4140000, Rp 2.500 menjadi 2500).
- PERINGATAN KRUSIAL: JANGAN PERNAH mengambil nomor rekening penerima (misal 2833303856), nomor rekening pengirim, atau nomor referensi sebagai nominal! Nominal transfer adalah nilai uang rupiah yang dipindahkan (misal Rp 4.140.000).
- Baca NAMA PENERIMA dan NOMOR REKENING TUJUAN jika ada.
- Baca NAMA BANK (BCA, Mandiri, BRI, BNI, QRIS, GoPay, dsb).

WAJIB MERESPON HANYA DALAM FORMAT JSON MURNI TANPA MARKDOWN BACKTICKS:
{
  "isSuccess": true,
  "transferAmount": 4140000,
  "recipientName": "AL HIJAZ GARMENT",
  "recipientAccount": "2833303856",
  "bankName": "BCA",
  "notes": "Transfer BCA Berhasil"
}`;

          for (const model of candidateModels) {
            try {
              const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${effectiveKey}`;
              const resp = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [
                    {
                      parts: [
                        { text: bankPrompt },
                        { inlineData: { mimeType, data: cleanBase64 } },
                      ],
                    },
                  ],
                  generationConfig: {
                    temperature: 0.1,
                    responseMimeType: 'application/json',
                  },
                }),
              });

              if (resp.ok) {
                const j = await resp.json();
                const rawText = j.candidates?.[0]?.content?.parts?.[0]?.text;
                if (rawText) {
                  const cleanedText = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
                  const parsed = JSON.parse(cleanedText);
                  const amount = Number(parsed.transferAmount || parsed.totalAmount || 0);
                  if (amount > 0) {
                    return NextResponse.json({
                      success: true,
                      engine: 'gemini',
                      data: {
                        amount,
                        totalAmount: amount,
                        isSuccess: parsed.isSuccess !== false,
                        recipientName: parsed.recipientName || '',
                        recipientAccount: parsed.recipientAccount || '',
                        bankName: parsed.bankName || '',
                        notes: parsed.notes || '',
                      },
                    });
                  }
                }
              }
            } catch (geminiModelErr) {
              console.warn(`[Bank Proof] Model ${model} gagal:`, geminiModelErr);
            }
          }
        } catch (e) {
          console.warn('[Bank Proof] Gemini Vision error, beralih ke OCR Lokal Tesseract:', e);
        }
      }

      // Prioritas 2 / Fallback: OCR Lokal Tesseract.js (Offline, Multi-Bank Enhanced)
      const ocrText = await runLocalTesseract(cleanBase64);
      if (ocrText) {
        const parsed = extractBankTransferSlip(ocrText, expectedAmount);
        if (parsed.amount > 0) {
          return NextResponse.json({
            success: true,
            engine: 'tesseract',
            data: {
              amount: parsed.amount,
              totalAmount: parsed.amount,
              rawAmount: parsed.rawAmount,
              isSuccess: parsed.isSuccess,
              bankName: parsed.bankName,
              recipientName: parsed.recipientName,
              rawText: ocrText,
            },
          });
        }
      }

      return NextResponse.json({
        success: false,
        message: 'Nominal transfer tidak terdeteksi otomatis pada struk pembayaran. Anda tetap dapat melanjutkan pembayaran dengan memeriksa nominal secara manual.',
        rawText: ocrText || '',
      }, { status: 422 });
    }

    // ========================================================
    // MODE 2: SCAN NOTA PENGELUARAN KEUANGAN WORKSHOP
    // ========================================================
    if (!effectiveKey) {
      // Jika tidak ada kunci Gemini, gunakan Tesseract OCR lokal
      const ocrText = await runLocalTesseract(cleanBase64);
      if (ocrText) {
        const parsed = extractBankTransferSlip(ocrText, expectedAmount);
        return NextResponse.json({
          success: true,
          engine: 'tesseract',
          data: {
            merchantName: 'Nota Pembelian / Toko Workshop',
            date: new Date().toISOString().split('T')[0],
            totalAmount: parsed.amount || 0,
            category: 'Operasional Workshop',
            items: [],
            description: 'Pengeluaran Workshop (OCR Lokal)',
            confidenceScore: 0.85,
          },
        });
      }

      return NextResponse.json({
        success: false,
        noKey: true,
        message: 'Kunci Google Gemini API belum terpasang dan OCR lokal tidak membaca teks pada nota.',
      });
    }

    // Prompt khusus Bahasa Indonesia untuk nota konveksi & bon cetak / tulisan tangan
    const prompt = `Anda adalah AI Akuntansi & OCR Visual Ahli untuk AL HIJAZ GARMENT (Pabrik Konveksi & Garment di Bandung, Indonesia).
Analisis foto nota/bon pembelian ini secara sangat teliti.
Foto ini bisa berupa:
1. STRUK CETAK MESIN / KASIR / SPBU / MINIMARKET (misal: Pertamina, Indomaret, Alfamart, Toko Kain)
2. NOTA KONTAN / BON TULIS TANGAN (Handwritten NCR paper, tulisan pulpen/spidol manual dari pasar/toko/bengkel).

TUGAS UTAMA:
- Baca Nama Toko / Vendor / SPBU / Penjual dengan benar. Jangan mengambil kode nomor pompa atau no transaksi sebagai nama toko!
- Baca Tanggal Nota (format baku YYYY-MM-DD). Jika tertulis 06/10/2026 atau 6 Okt 2026, konversi menjadi "2026-10-06".
- Baca Total Biaya Akhir / Grand Total yang dibayar (angka bulat murni dalam Rupiah, misal 20000). Jangan salah membaca volume liter bensin atau harga satuan sebagai total!
- Tentukan Kategori Akuntansi Pengeluaran yang paling tepat dari daftar ini:
  * "Bahan Baku Kain & Rib Utama" (untuk kain combed, drill, fleece, lacoste, puring, dacron, rib)
  * "Aksesoris, Kancing, Resleting & Benang" (untuk benang, kancing, resleting/zipper, label, hangtag)
  * "Upah Cutting" (untuk upah/ongkos potong kain, bikin pola meja potong)
  * "Upah Jahit" (untuk upah/ongkos jahit, penjahit CMT workshop)
  * "Upah Finishing" (untuk upah buang benang, pasang kancing, gosok steam, QC packing workshop)
  * "Upah Print Pres Sublim" (untuk upah/ongkos pengerjaan print press sublimasi internal)
  * "Makloon Jahit & CMT (Subkontrak)" (untuk makloon jahit subkontrak luar)
  * "Maklon Cetak Sablon DTF & Plastisol" (untuk tinta plastisol, sablon dtf, transfer film)
  * "Makloon Print Pres Sublim" (untuk makloon/subkontrak print press sublimasi luar)
  * "Maklon Bordir Komputer" (untuk bordir komputer/manual)
  * "Makloon Finishing" (untuk makloon finishing, gosok uap steam, packing subkontrak luar)
  * "Biaya Cetak Percetakan" (untuk biaya cetak percetakan nota, brosur, banner, stiker, buku, formulir)
  * "Bensin, Transport & Ekspedisi Kargo" (untuk bensin/bbm pertamina/shell, solar, tol, parkir, kurir/ekspedisi, jne, jnt, cargo, gojek, grab)
  * "Biaya Konsumsi & Lembur Workshop" (untuk makan siang karyawan, kopi, galon, konsumsi lembur, snack)
  * "Pemeliharaan & Servis Mesin Pabrik" (untuk oli mesin jahit, jarum, servis, sparepart mesin pabrik)
  * "Perlengkapan Packing, Lakban & ATK" (untuk lakban, plastik packing opp/polybag, kardus, spidol, atk workshop)
  * "Listrik Workshop 3 Phase & Internet" (untuk token listrik PLN, wifi internet)
  * "Gaji Staf Kantor & Manajemen" (untuk gaji staf, manajemen, kasbon)
  * "Beban Sewa Kantor & Workshop" (untuk sewa kantor, sewa gedung, kontrakan workshop, sewa ruko/tempat)
  * "Pengeluaran Lainnya" (untuk pengeluaran umum lainnya)
- Catat rincian item barang yang dibeli (nama barang dan nominalnya).
- Buat kalimat ringkasan keterangan pengeluaran yang jelas (misal: "Pembelian PERTAMAX di SPBU Cipadung Kulon" atau "Pembelian Kain Combed 30s 2 Roll di Toko Mulia").
- Deteksi apakah nota tersebut adalah TULIS TANGAN (isHandwritten: true/false).

WAJIB MERESPON HANYA DALAM FORMAT JSON MURNI TANPA MARKDOWN BACKTICKS:
{
  "merchantName": "Nama Toko / Vendor",
  "date": "YYYY-MM-DD",
  "totalAmount": 20000,
  "category": "Operasional Workshop",
  "items": [
    { "description": "Nama Barang", "amount": 20000 }
  ],
  "description": "Keterangan pengeluaran ringkas",
  "isHandwritten": false,
  "confidenceScore": 0.98,
  "notes": "Catatan singkat AI"
}`;

    let geminiRes: any = null;
    let lastError: string = '';

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${effectiveKey}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: mimeType,
                      data: cleanBase64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        });

        if (resp.ok) {
          const json = await resp.json();
          const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const cleanedText = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
            geminiRes = JSON.parse(cleanedText);
            break;
          }
        } else {
          const errData = await resp.json().catch(() => ({}));
          lastError = errData.error?.message || `HTTP ${resp.status}`;
        }
      } catch (err: any) {
        lastError = err.message || 'Fetch error';
      }
    }

    if (!geminiRes) {
      // Fallback ke Tesseract OCR jika Gemini gagal
      const ocrText = await runLocalTesseract(cleanBase64);
      if (ocrText) {
        const parsed = extractBankTransferSlip(ocrText, expectedAmount);
        return NextResponse.json({
          success: true,
          engine: 'tesseract',
          data: {
            merchantName: 'Nota Pembelian Workshop',
            date: new Date().toISOString().split('T')[0],
            totalAmount: parsed.amount || 0,
            category: 'Operasional Workshop',
            items: [],
            description: 'Pengeluaran Workshop (OCR Lokal)',
            confidenceScore: 0.85,
          },
        });
      }
      throw new Error(`Gagal memanggil Gemini Vision AI: ${lastError}`);
    }

    return NextResponse.json({
      success: true,
      engine: 'gemini',
      isHandwritten: !!geminiRes.isHandwritten,
      data: {
        merchantName: geminiRes.merchantName || 'Toko / Vendor Workshop',
        date: geminiRes.date || new Date().toISOString().split('T')[0],
        totalAmount: Number(geminiRes.totalAmount) || 0,
        category: geminiRes.category || 'Operasional Workshop',
        items: Array.isArray(geminiRes.items) ? geminiRes.items : [],
        description: geminiRes.description || `Pengeluaran di ${geminiRes.merchantName || 'Toko'}`,
        confidenceScore: geminiRes.confidenceScore || 0.95,
      },
    });
  } catch (error: any) {
    console.error('Scan Receipt API Error:', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Gagal memproses nota dengan Gemini AI',
    }, { status: 500 });
  }
}
