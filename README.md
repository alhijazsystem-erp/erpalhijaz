# 👕 ARMEY CUSTOM ERP (Cloudflare Edition)

Sistem ERP (Enterprise Resource Planning) berbasis web yang dirancang secara khusus untuk operasional bisnis jasa konveksi dan garment **ARMEY CUSTOM**.

Aplikasi ini dioptimalkan untuk di-deploy pada ekosistem **Cloudflare** (Cloudflare Pages, Cloudflare D1 Database, Cloudflare R2 Storage).

---

## 🌟 12 Modul Utama yang Telah Diimplementasikan

1. **Alur Kerja Konveksi End-to-End**:
   - Database Pelanggan $\rightarrow$ Quotation Otomatis $\rightarrow$ Invoice DP 50% $\rightarrow$ Approval Desain $\rightarrow$ Purchasing Bahan $\rightarrow$ Scan Barcode Bahan Masuk $\rightarrow$ Cutting $\rightarrow$ Scan Barcode Hasil Cutting $\rightarrow$ Sablon / Bordir $\rightarrow$ Sewing (Jahit) $\rightarrow$ Finishing, QC & Packing $\rightarrow$ Siap Kirim / Diambil $\rightarrow$ Invoice Pelunasan $\rightarrow$ Pengiriman & No. Resi $\rightarrow$ Laporan Omset.
2. **Mesin Kalkulasi Harga Khusus Konveksi**:
   - Ukuran dasar (S, M, L, XL) = Harga normal.
   - Ukuran jumbo (XXL ke atas) = Otomatis bertambah **+Rp 5.000** setiap kenaikan 1 tingkat ukuran (XXL +5rb, 3XL +10rb, 4XL +15rb, dst).
   - Lengan Panjang = Otomatis bertambah **+Rp 10.000 / pcs**.
   - Minimum Order (MOQ) 20 pcs: Jika pesanan **$< 20$ pcs**, otomatis dikenakan surcharge produksi **+Rp 15.000 / pcs**.
3. **Role-Based Access Control (7 Hak Akses)**:
   - `owner`, `admin`, `marketing`, `desain`, `purchasing`, `produksi`, dan `shipping`.
4. **Live Order Tracking Customer & Notifikasi WhatsApp**:
   - Halaman live tracking publik via URL `armey.id/track/[ORDER-ID]` tanpa login.
   - Generator template WhatsApp otomatis untuk konfirmasi penawaran, verifikasi DP, approval desain, update meja produksi, invoice pelunasan, hingga nomor resi pengiriman.
5. **Keuangan, Cashflow & Neraca Laba Bersih**:
   - Arus kas masuk (DP & pelunasan), arus kas keluar, piutang pelanggan, dan laba bersih real-time.
6. **Smart AI OCR Nota Pengeluaran**:
   - Input pengeluaran via jepret foto nota/bon belanja dari HP dengan ekstraksi otomatis nama toko, tanggal, rincian barang, dan total biaya. Dilengkapi opsi input manual.
7. **Absensi Biometrik Wajah (Vermuk) & GPS Geolocation**:
   - Kamera selfie untuk verifikasi wajah karyawan saat absen masuk dan pulang.
   - Pelacakan koordinat GPS real-time untuk memvalidasi posisi tim lapangan/produksi dalam radius workshop.
8. **Penggajian (Payroll) Terintegrasi & Cetak Slip Gaji**:
   - Perhitungan gaji pokok, jam kehadiran, lembur otomatis (**Rp 15.000 / jam, max 3 jam/hari**), tunjangan, dan pemotongan kasbon aktif.
   - Dokumen Slip Gaji resmi siap cetak / simpan PDF dan tombol 1-klik kirim ke WhatsApp karyawan.
   - Otomatis mencatat pengeluaran ke buku kas saat gaji ditandai "Dibayarkan".
9. **Dashboard Tim Marketing & Sales Gamification**:
   - Target kuota bulanan vs realisasi penjualan.
   - Papan peringkat (Leaderboard) sales dengan predikat *Top Performer* hingga *Perlu Coaching*.
   - Fitur pendaftaran sales baru.
10. **Dashboard Mitra Reseller & Talent Scouting**:
    - Monitoring reseller aktif vs pasif dan total omset penjualan mitra.
    - Papan peringkat reseller dengan tombol promosi/seleksi untuk direkrut menjadi **Tim Inti Marketing ARMEY**.
11. **Desain Invoice & Quotation Profesional**:
    - Layout standar industri garmen dengan tabel matrix size, DP 50%, sisa pelunasan, nomor rekening bank resmi, QR Code pelacakan, dan lampiran thumbnail mockup desain.
12. **UI/UX Modern & Fresh**:
    - Nuansa warna visual apparel studio, aksen gradien halus, responsive untuk smartphone tim workshop, tablet mandor, dan laptop kantor.

---

## 🛠️ Panduan Menjalankan Proyek Secara Lokal

### 1. Instalasi Node.js
Pastikan Node.js (versi 18 atau 20 LTS) sudah terpasang di komputer Anda.
- Unduh dan pasang dari: [https://nodejs.org](https://nodejs.org)

### 2. Instalasi Dependensi
Buka terminal (PowerShell / Command Prompt) di dalam folder proyek:
```bash
cd "C:\Users\INTEL INSIDE\.gemini\antigravity\scratch\armey-custom-erp"
npm install
```

### 3. Menjalankan Server Pengembangan (Local Dev)
```bash
npm run dev
```
Buka browser dan akses alamat:
`http://localhost:3000`

---

## 🚀 Panduan Deploy ke Cloudflare

### 1. Inisialisasi Cloudflare D1 Database
```bash
npx wrangler d1 create armey-erp-prod
```
Salin `database_id` yang dihasilkan dan tempelkan ke file `wrangler.jsonc`.

### 2. Jalankan Migrasi Skema Database ke D1
```bash
npm run db:generate
npx wrangler d1 execute armey-erp-prod --local --file=./drizzle/migrations/0000_initial.sql
```

### 3. Deploy ke Cloudflare Pages
```bash
npm run pages:build
npx wrangler pages deploy .vercel/output/static --project-name=armey-custom-erp
```

---

## 📁 Struktur Direktori Proyek

```
armey-custom-erp/
├── src/
│   ├── app/
│   │   ├── globals.css              # Styling Tailwind & aturan cetak print
│   │   ├── layout.tsx               # Root Layout HTML & fonts
│   │   ├── page.tsx                 # Dashboard utama ERP (12 modul terpadu)
│   │   └── track/[id]/page.tsx      # Halaman tracking publik customer
│   ├── components/
│   │   ├── attendance/              # Absensi Vermuk & GPS Geolocation
│   │   ├── finance/                 # AI OCR Foto Nota & Transaksi Kas
│   │   ├── inventory/               # Barcode Scanner Kamera HP & Stok
│   │   ├── layout/                  # Navbar & Sidebar navigasi 7 Role
│   │   ├── marketing/               # Dashboard Leaderboard Sales
│   │   ├── orders/                  # Order Modal, Pricing Engine, Invoice Print
│   │   ├── payroll/                 # Slip Gaji Karyawan & Lembur
│   │   ├── production/              # Kanban Board Alur Meja Kerja
│   │   └── reseller/                # Dashboard Reseller & Rekrutmen Tim Inti
│   ├── db/
│   │   └── schema.ts                # Skema Database Drizzle untuk Cloudflare D1
│   └── lib/
│       ├── mockData.ts              # Data awal demonstrasi workshop
│       ├── ocr.ts                   # Ekstraktor AI nota belanja
│       ├── pricing.ts               # Mesin kalkulasi harga spesifik konveksi
│       ├── types.ts                 # Definisi tipe TypeScript
│       ├── utils.ts                 # Format Rupiah, tanggal & kode SPK
│       └── whatsapp.ts              # Template pesan otomatis WhatsApp
├── drizzle.config.ts                # Konfigurasi ORM Drizzle
├── next.config.mjs                  # Konfigurasi Next.js
├── package.json                     # Dependensi paket
├── tailwind.config.ts               # Palet warna custom ARMEY
├── tsconfig.json                    # Konfigurasi TypeScript
└── wrangler.jsonc                   # Binding Cloudflare Pages, D1, dan R2
```

---
*Dikembangkan dengan standar industri manufaktur apparel & konveksi untuk ARMEY CUSTOM.*
