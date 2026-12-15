const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 1. Baca Logo ARMEY & encode ke Base64
let logoBase64 = '';
const logoPath = path.join(__dirname, '..', 'public', 'armey-logo.png');
if (fs.existsSync(logoPath)) {
  const logoBuffer = fs.readFileSync(logoPath);
  logoBase64 = `data:image/png;base64,${logoBuffer.toString('base64')}`;
}

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>SOP Pemesanan Konsumen - PT ARMEY DIGITAMA NUSANTARA</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 14mm 10mm 14mm;
    }
    
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 8.8pt;
      line-height: 1.45;
    }

    .page {
      min-height: 275mm;
      position: relative;
      padding-bottom: 25px;
    }

    .page-break {
      page-break-before: always;
      break-before: page;
    }

    /* KOP SURAT RESMI */
    .header-table {
      width: 100%;
      border-bottom: 2.5px solid #1e3a8a;
      padding-bottom: 6px;
      margin-bottom: 3px;
    }
    .header-table td {
      vertical-align: middle;
    }
    .company-title {
      font-size: 13.5pt;
      font-weight: 800;
      color: #1e3a8a;
      letter-spacing: 0.5px;
      margin: 0;
      text-transform: uppercase;
    }
    .company-subtitle {
      font-size: 9.5pt;
      font-weight: 700;
      color: #0f766e;
      margin: 1px 0;
    }
    .company-meta {
      font-size: 7.4pt;
      color: #475569;
      line-height: 1.35;
      margin: 0;
    }
    .header-line-secondary {
      border-top: 1px solid #d97706;
      margin-bottom: 8px;
    }

    /* MINI HEADER HALAMAN 2 */
    .mini-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #1e3a8a;
      padding-bottom: 4px;
      margin-bottom: 10px;
    }
    .mini-header-title {
      font-size: 8.5pt;
      font-weight: 800;
      color: #1e3a8a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .mini-header-meta {
      font-size: 7.2pt;
      color: #64748b;
    }

    /* DOKUMEN BANNER */
    .doc-banner {
      background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%);
      color: #ffffff;
      text-align: center;
      padding: 7px 10px;
      border-radius: 5px;
      margin-bottom: 8px;
    }
    .doc-title {
      font-size: 11pt;
      font-weight: 800;
      letter-spacing: 0.8px;
      margin: 0;
      text-transform: uppercase;
    }
    .doc-meta {
      font-size: 7.5pt;
      margin-top: 2px;
      color: #e0e7ff;
      letter-spacing: 0.3px;
    }

    .doc-intro {
      font-size: 8pt;
      color: #334155;
      text-align: justify;
      margin: 0 0 8px 0;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 6px 10px;
      border-radius: 4px;
      line-height: 1.4;
    }

    /* SECTION TITLE */
    .section-title {
      font-size: 9pt;
      font-weight: 700;
      color: #1e3a8a;
      border-left: 3.5px solid #1e3a8a;
      padding-left: 6px;
      margin: 8px 0 6px 0;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    /* 10 POIN SOP CONTAINER */
    .sop-item {
      display: table;
      width: 100%;
      margin-bottom: 7px;
      page-break-inside: avoid;
    }
    .sop-num-col {
      display: table-cell;
      width: 30px;
      vertical-align: top;
      text-align: center;
    }
    .sop-badge {
      display: inline-block;
      width: 23px;
      height: 23px;
      line-height: 23px;
      background: #1e3a8a;
      color: #ffffff;
      font-weight: 700;
      border-radius: 50%;
      font-size: 8.5pt;
    }
    .sop-body-col {
      display: table-cell;
      vertical-align: top;
      padding-left: 6px;
    }
    .sop-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-left: 3.5px solid #3b82f6;
      border-radius: 4px;
      padding: 6px 10px;
    }
    .sop-card.urgent {
      border-left-color: #d97706;
      background: #fffbeb;
    }
    .sop-card.warning {
      border-left-color: #dc2626;
      background: #fef2f2;
    }
    .sop-card.commitment {
      border-left-color: #059669;
      background: #f0fdf4;
    }
    .sop-heading {
      font-weight: 700;
      font-size: 8.8pt;
      color: #0f172a;
      margin-bottom: 3px;
    }
    .sop-text {
      font-size: 8.1pt;
      color: #334155;
      margin: 0;
      line-height: 1.4;
      text-align: justify;
    }
    .highlight {
      font-weight: 700;
      color: #0f172a;
    }
    .danger-text {
      color: #b91c1c;
      font-weight: 700;
    }
    .success-text {
      color: #047857;
      font-weight: 700;
    }

    /* REK CALLOUT */
    .bank-callout {
      background: #fffbeb;
      border: 1.5px dashed #d97706;
      border-radius: 5px;
      padding: 8px 12px;
      margin: 10px 0 8px 0;
      page-break-inside: avoid;
    }
    .bank-title {
      font-weight: 800;
      color: #92400e;
      font-size: 8.6pt;
      margin-bottom: 2px;
      text-transform: uppercase;
    }
    .bank-desc {
      font-size: 8pt;
      color: #78350f;
      line-height: 1.4;
      margin: 0;
    }

    /* PENGESAHAN */
    .sign-table {
      width: 100%;
      margin-top: 12px;
      border-collapse: collapse;
      page-break-inside: avoid;
    }
    .sign-table td {
      width: 50%;
      text-align: center;
      vertical-align: top;
      font-size: 8.2pt;
    }
    .sign-role {
      color: #475569;
      margin-bottom: 40px;
    }
    .sign-name {
      font-weight: 700;
      color: #0f172a;
      text-decoration: underline;
      font-size: 8.8pt;
    }
    .sign-meta {
      color: #64748b;
      font-size: 7.5pt;
    }

    /* FOOTER */
    .doc-footer {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      border-top: 1px solid #cbd5e1;
      padding-top: 4px;
      display: flex;
      justify-content: space-between;
      font-size: 7.2pt;
      color: #64748b;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1 ==================== -->
  <div class="page">
    <!-- KOP SURAT RESMI -->
    <table class="header-table">
      <tr>
        <td style="width: 65px;">
          ${logoBase64 ? `<img src="${logoBase64}" style="width: 55px; height: auto;" alt="Logo ARMEY" />` : ''}
        </td>
        <td style="padding-left: 8px;">
          <h1 class="company-title">PT. ARMEY DIGITAMA NUSANTARA</h1>
          <div class="company-subtitle">ARMEY CUSTOM APPAREL & GARMENT MANUFACTURE</div>
          <p class="company-meta">
            Badan Hukum Resmi Kemenkumham RI &bull; Workshop: Jl. Kp. Baru No. 38, RT 003/005, Cigending, Ujungberung, Kota Bandung 40611<br>
            Hotline Marketing: 0831-7310-3143 / 0821-2563-3154 / 0813-9977-166 &bull; Web: app.armeycustom.my.id
          </p>
        </td>
      </tr>
    </table>
    <div class="header-line-secondary"></div>

    <!-- BANNER JUDUL -->
    <div class="doc-banner">
      <div class="doc-title">STANDARD OPERATING PROCEDURE (SOP) ORDER KONSUMEN</div>
      <div class="doc-meta">No. Dokumen: SOP/ADN-AC/MKT/2026/001 &bull; Edisi Resmi 2026 &bull; Pedoman Pelayanan Pelanggan</div>
    </div>

    <div class="doc-intro">
      Standard Operating Procedure (SOP) ini merupakan pedoman baku dari <b>PT. ARMEY DIGITAMA NUSANTARA</b> dalam mengatur mekanisme pemesanan, perancangan desain, standar lead time pengerjaan, jaminan mutu hasil produksi, serta kepastian hak dan kewajiban antara pihak workshop dengan seluruh konsumen secara transparan, profesional, dan akuntabel.
    </div>

    <div class="section-title">Bagian I: Alur Registrasi, Desain & Ketentuan Pra-Produksi</div>

    <!-- Poin 1 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">1</span></div>
      <div class="sop-body-col">
        <div class="sop-card">
          <div class="sop-heading">1. Pembayaran Down Payment (DP) Minimal 50%</div>
          <div class="sop-text">
            Konsumen wajib melakukan pembayaran Down Payment (DP) minimal sebesar <span class="highlight">50% dari total nilai pesanan</span>. Pembayaran DP ini merupakan syarat mutlak dan sah agar pesanan dapat didaftarkan ke dalam Surat Perintah Kerja (SPK) resmi serta masuk ke dalam jadwal antrean mesin workshop ARMEY CUSTOM.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 2 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">2</span></div>
      <div class="sop-body-col">
        <div class="sop-card">
          <div class="sop-heading">2. Ketentuan Mulai Produksi (Validasi Desain & Penawaran Harga)</div>
          <div class="sop-text">
            Proses produksi fisik di workshop baru resmi dijadwalkan dan dimulai setelah:
            (a) Lembar visual desain pakaian telah dinyatakan <span class="highlight">FIX / Disetujui (ACC Resmi)</span> secara tertulis oleh konsumen, dan 
            (b) Konsumen telah menyetujui lembar Quotation / Penawaran Harga resmi yang diterbitkan oleh tim marketing kami.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 3 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">3</span></div>
      <div class="sop-body-col">
        <div class="sop-card urgent">
          <div class="sop-heading">3. Estimasi Waktu Produksi Standar & Ketentuan Paket Sangkuriang (Urgent)</div>
          <div class="sop-text">
            &bull; <b>Jumlah Pesanan &lt; 100 pcs:</b> Minimal <span class="highlight">14 hari kerja</span>.<br>
            &bull; <b>Jumlah Pesanan &ge; 100 pcs:</b> Estimasi <span class="highlight">2 – 3 minggu kerja</span>.<br>
            <i>Estimasi waktu di atas dapat berubah menyesuaikan tingkat kerumitan pola/desain dan kepadatan antrean workshop.</i><br>
            &bull; <b>Ketentuan Order Urgent (&lt; 7 s/d 10 hari kerja):</b> Masuk dalam kategori <span class="danger-text">"Pengerjaan Sangkuriang"</span> (prioritas lembur mesin dan tenaga kerja khusus), dan dikenakan biaya percepatan waktu pengerjaan sebesar <span class="danger-text">+Rp 15.000 s/d Rp 30.000 / pcs</span> dari harga normal.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 4 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">4</span></div>
      <div class="sop-body-col">
        <div class="sop-card">
          <div class="sop-heading">4. Layanan Desain & Ketentuan Deposit Desain Rp 100.000</div>
          <div class="sop-text">
            Proses perancangan visual mockup desain dikerjakan secara komprehensif setelah konsumen melakukan pembayaran DP 50%. Apabila pembayaran DP belum diselesaikan namun konsumen menghendaki pembuatan visual desain terlebih dahulu, maka diwajibkan menyetorkan <span class="highlight">Deposit Desain sebesar Rp 100.000</span>. Deposit tersebut bersifat mengikat dan akan:
            (a) <span class="highlight">Dikembalikan 100%</span> setelah pembayaran DP 50% dilunasi, atau (b) <span class="highlight">Langsung diperhitungkan sebagai pengurang</span> dari total kewajiban DP pesanan.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 5 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">5</span></div>
      <div class="sop-body-col">
        <div class="sop-card">
          <div class="sop-heading">5. Ketentuan Revisi di Tengah Berjalannya Proses Produksi</div>
          <div class="sop-text">
            Apabila terdapat permintaan perubahan pola potong, warna kain, ukuran, bordir, sablon, atau spesifikasi lainnya setelah proses produksi fisik berjalan, maka <span class="highlight">waktu pengerjaan (lead time), alokasi budget biaya tambahan, dan target deadline penyelesaian akan dihitung serta disesuaikan kembali</span> secara resmi oleh manajemen workshop.
          </div>
        </div>
      </div>
    </div>

    <!-- FOOTER HALAMAN 1 -->
    <div class="doc-footer">
      <div>PT. ARMEY DIGITAMA NUSANTARA &bull; Standar Mutu Garment & Distro</div>
      <div>Halaman 1 dari 2</div>
      <div>app.armeycustom.my.id</div>
    </div>
  </div>

  <!-- ==================== HALAMAN 2 ==================== -->
  <div class="page page-break">
    <!-- MINI HEADER HALAMAN 2 -->
    <div class="mini-header">
      <div class="mini-header-title">PT. ARMEY DIGITAMA NUSANTARA &bull; SOP ORDER KONSUMEN</div>
      <div class="mini-header-meta">No. Dokumen: SOP/ADN-AC/MKT/2026/001 &bull; Halaman 2 dari 2</div>
    </div>

    <div class="section-title">Bagian II: Jaminan Kualitas, Pelunasan & Komitmen Waktu Dua Arah</div>

    <!-- Poin 6 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">6</span></div>
      <div class="sop-body-col">
        <div class="sop-card commitment">
          <div class="sop-heading">6. Ketentuan Rejek & Kesalahan Produksi (Garansi Pabrik 100%)</div>
          <div class="sop-text">
            Segala bentuk cacat teknis atau produk rejek yang terbukti murni diakibatkan oleh kelalaian pihak produksi workshop (ketidaksesuaian hasil jadi terhadap lembar SPK & Mockup Desain yang telah di-ACC), <span class="success-text">AKAN DIGANTI ATAU DIPERBAIKI 100% OLEH KAMI TANPA DIKENAKAN BIAYA TAMBAHAN</span>. Adapun kesalahan yang timbul akibat miskomunikasi data ukuran dari konsumen atau revisi sepihak pasca ACC, maka biaya perbaikan menjadi tanggung jawab konsumen sepenuhnya.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 7 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">7</span></div>
      <div class="sop-body-col">
        <div class="sop-card">
          <div class="sop-heading">7. Pengiriman & Pengambilan Barang (Syarat Pelunasan 100%)</div>
          <div class="sop-text">
            Barang pesanan yang telah selesai melewati proses Quality Control (QC), steam uap, dan pengemasan rapi <span class="highlight">hanya dapat dikirimkan melalui jasa ekspedisi/kargo atau diambil langsung di workshop setelah pelunasan pembayaran sebesar 100%</span> diselesaikan dan diverifikasi oleh bagian keuangan kami.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 8 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">8</span></div>
      <div class="sop-body-col">
        <div class="sop-card warning">
          <div class="sop-heading">8. Batas Waktu Komplain Pasca Barang Diterima (Maksimal 3 x 24 Jam)</div>
          <div class="sop-text">
            Apabila setelah barang diterima ditemukan rejek atau ketidaksesuaian produksi yang disebabkan oleh pihak kami, konsumen <span class="danger-text">WAJIB melakukan konfirmasi dan klaim komplain maksimal 3 x 24 jam</span> sejak barang diterima (berdasarkan waktu resi pengiriman / tanggal berita acara serah terima) dengan melampirkan video unboxing utuh. Komplain yang disampaikan melampaui batas waktu 3 x 24 jam tersebut tidak dapat kami proses lebih lanjut.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 9 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">9</span></div>
      <div class="sop-body-col">
        <div class="sop-card warning">
          <div class="sop-heading">9. Kebijakan Pembatalan Pesanan (Cancellation Policy)</div>
          <div class="sop-text">
            Apabila terjadi pembatalan pesanan secara sepihak oleh konsumen di tengah proses produksi yang sedang atau telah berjalan, maka:
            (a) <span class="danger-text">Seluruh dana yang telah dibayarkan (DP maupun termin lain) tidak dapat dikembalikan</span> dengan alasan apa pun karena telah dialokasikan untuk pemotongan bahan baku dan operasional, serta
            (b) <span class="danger-text">Konsumen tetap berkewajiban melunasi pembayaran secara penuh</span> sesuai dengan total nilai invoice awal yang telah disepakati bersama.
          </div>
        </div>
      </div>
    </div>

    <!-- Poin 10 -->
    <div class="sop-item">
      <div class="sop-num-col"><span class="sop-badge">10</span></div>
      <div class="sop-body-col">
        <div class="sop-card commitment">
          <div class="sop-heading">10. Batas Pengambilan Barang & Komitmen Kompensasi Dua Arah (Keadilan Bersama)</div>
          <div class="sop-text">
            &bull; <b>Kewajiban Pengambilan Konsumen:</b> Batas maksimal pengambilan atau pelunasan pengiriman barang yang telah selesai diproduksi adalah <span class="highlight">3 (tiga) hari kalender</span> dari tanggal deadline / notifikasi siap ambil. Apabila melebihi batas tersebut tanpa pemberitahuan resmi, konsumen dikenakan biaya denda penyimpanan gudang sebesar <span class="danger-text">Rp 50.000 per hari</span>.<br>
            &bull; <b>Garansi Ketepatan Waktu Pabrik:</b> Sebaliknya, sebagai bentuk komitmen profesionalisme kami, apabila dalam waktu <span class="highlight">3 (tiga) hari kerja dari tanggal deadline yang telah ditentukan</span> orderan masih belum selesai karena kendala internal workshop, maka <span class="success-text">konsumen berhak mendapatkan biaya kompensasi keterlambatan sebesar Rp 50.000 per hari</span> yang dipotongkan langsung dari sisa tagihan akhir.
          </div>
        </div>
      </div>
    </div>

    <!-- REKENING RESMI PERUSAHAAN (CALLOUT PENTING) -->
    <div class="bank-callout">
      <div class="bank-title">⚠️ PERINGATAN RESMI KEAMANAN TRANSAKSI SATU PINTU:</div>
      <p class="bank-desc">
        Seluruh transaksi pembayaran DP, Pelunasan, maupun Deposit Desain <b>HANYA SAH</b> apabila ditransfer langsung ke rekening resmi badan usaha berbadan hukum:<br>
        <b>&bull; BANK CENTRAL ASIA (BCA): 2833-303-856</b> &mdash; <b>a/n PT ARMEY DIGITAMA NUSANTARA</b><br>
        <i>Manajemen ARMEY CUSTOM tidak bertanggung jawab atas pembayaran ke rekening perseorangan di luar rekening resmi perusahaan yang sah di atas.</i>
      </p>
    </div>

    <!-- LEMBAR PENGESAHAN DOKUMEN -->
    <table class="sign-table">
      <tr>
        <td>
          Ditetapkan & Disahkan di Bandung,<br>
          <b>PT. ARMEY DIGITAMA NUSANTARA</b><br>
          <div class="sign-role">Direktur Utama (CEO)</div>
          <div class="sign-name">Ardiansyah Saputra, S.E</div>
        </td>
        <td>
          Diterbitkan untuk Pelayanan Konsumen,<br>
          <b>DIVISI MARKETING & PENJUALAN</b><br>
          <div class="sign-role">Manajer Marketing & Hubungan Pelanggan</div>
          <div class="sign-name">Rapi Adriansyah, S.Sos</div>
          <div class="sign-meta">Hotline: 0831-7310-3143 / 0821-2563-3154</div>
        </td>
      </tr>
    </table>

    <div style="text-align: center; margin-top: 10px; font-size: 8.5pt; font-weight: 700; color: #1e3a8a;">
      Terima kasih atas kepercayaan, dedikasi, dan kerja sama Anda bersama ARMEY CUSTOM!
    </div>

    <!-- FOOTER HALAMAN 2 -->
    <div class="doc-footer">
      <div>PT. ARMEY DIGITAMA NUSANTARA &bull; Standar Mutu Garment & Distro</div>
      <div>Halaman 2 dari 2</div>
      <div>app.armeycustom.my.id</div>
    </div>
  </div>

</body>
</html>`;

// Simpan file HTML sementara
const htmlPath = path.join(__dirname, 'temp_sop.html');
fs.writeFileSync(htmlPath, htmlContent, 'utf-8');

// Tentukan path output PDF
const publicDocsDir = path.join(__dirname, '..', 'public', 'docs');
if (!fs.existsSync(publicDocsDir)) {
  fs.mkdirSync(publicDocsDir, { recursive: true });
}

const targetPdfPublic = path.join(publicDocsDir, 'SOP_ORDER_KONSUMEN_ARMEY_CUSTOM.pdf');
const userDownloadsDir = 'C:\\Users\\INTEL INSIDE\\Downloads';
const targetPdfDownloads = path.join(userDownloadsDir, 'SOP_ORDER_KONSUMEN_ARMEY_CUSTOM.pdf');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

console.log('[SOP PDF] Mengonversi HTML SOP 10 Poin ke PDF Resmi via Microsoft Edge Headless...');
try {
  // Generate ke file public
  execSync(`"${edgePath}" --headless=new --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${targetPdfPublic}" "file:///${htmlPath.replace(/\\/g, '/')}"`);
  
  if (fs.existsSync(targetPdfPublic)) {
    const sizePublic = fs.statSync(targetPdfPublic).size;
    console.log(`[SOP PDF] Berhasil dibuat di public/docs: ${targetPdfPublic} (${(sizePublic / 1024).toFixed(1)} KB)`);

    // Copy juga ke folder Downloads user agar siap langsung dibuka
    fs.copyFileSync(targetPdfPublic, targetPdfDownloads);
    console.log(`[SOP PDF] Berhasil disalin ke folder Downloads user: ${targetPdfDownloads}`);
  } else {
    console.error('[SOP PDF] File PDF gagal terbentuk!');
  }
} catch (error) {
  console.error('[SOP PDF] Error saat render PDF:', error);
} finally {
  if (fs.existsSync(htmlPath)) {
    fs.unlinkSync(htmlPath);
  }
}
