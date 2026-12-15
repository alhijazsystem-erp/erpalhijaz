# 👕 ARMEY CUSTOM ERP - Project Context & Documentation

Panduan arsitektur, standar kode, alur kerja, dan dokumentasi sistem untuk AI Agent (Antigravity/Gemini) dan developer.

---

## 📌 Ringkasan Proyek
- **Nama Proyek**: ARMEY CUSTOM ERP (Enterprise Resource Planning)
- **Tujuan**: Sistem ERP terpadu khusus operasional bisnis jasa konveksi & garment **ARMEY CUSTOM**.
- **Target Deployment**: Cloudflare Pages / Cloudflare Workers, Cloudflare D1 Database, Cloudflare R2 Storage.
- **Teknologi Utama**:
  - **Framework**: Next.js 14 (App Router) + TypeScript + React 18
  - **Styling**: Tailwind CSS + Lucide React Icons
  - **Database / ORM**: Cloudflare D1 Database + Drizzle ORM (`src/db/schema.ts`)
  - **State / Data Mock**: `src/lib/mockData.ts` (lengkap untuk simulasi offline / development)

---

## 🚀 Cara Menjalankan & Mengembangkan Proyek

### 1. Development Server (Lokal)
Jalankan dev server dengan perintah:
```bash
cmd /c "npm run dev"
# atau
npm run dev
```
Aplikasi berjalan di: `http://localhost:3000`

### 2. Rute / Halaman Utama
- `/` : Dashboard Utama ERP terintegrasi (Executive Dashboard, Kanban Produksi, Finance, HR & Absensi, Reseller, Marketing Leaderboard)
- `/proyek` : Halaman Portofolio & Proyek Terbaru (Executive Project Cards, Filter Status, Progress Bar, SPK/Invoice & Live Tracking)
- `/order/new` : Form pembuatan pesanan custom konveksi baru (dilengkapi kalkulator harga otomatis)
- `/pesan` : Halaman pemesanan / form pesanan pelanggan
- `/track/[id]` : Live public tracking order pelanggan tanpa autentikasi (`armey.id/track/[ORDER-ID]`)

---

## 🧩 12 Modul & Fitur Terintegrasi

1. **End-to-End Konveksi Relay Pipeline**:
   - Order Baru $\rightarrow$ Desain Approval $\rightarrow$ Purchasing Bahan & Barcode $\rightarrow$ Cutting $\rightarrow$ Sablon/Bordir $\rightarrow$ Sewing (Jahit) $\rightarrow$ QC & Finishing $\rightarrow$ Packing $\rightarrow$ Ready to Ship / Ambil.
2. **Kalkulator Harga Otomatis Konveksi (`src/lib/pricing.ts`)**:
   - Ukuran dasar (S, M, L, XL): Normal.
   - Ukuran jumbo (XXL ke atas): Bertambah +Rp 5.000 / tingkat ukuran.
   - Lengan Panjang: Tambahan +Rp 10.000 / pcs.
   - Surcharge pesanan di bawah MOQ 20 pcs: +Rp 15.000 / pcs.
3. **Role-Based Access Control (RBAC)**:
   - 7 Role: `owner`, `admin`, `marketing`, `desain`, `purchasing`, `produksi`, `shipping`.
4. **Live Order Tracking & Notifikasi WhatsApp (`src/lib/whatsapp.ts`)**:
   - Live order tracker publik via URL.
   - Generator template chat WA 1-klik untuk setiap tahap produksi.
5. **Keuangan & Cashflow Realtime**:
   - Pencatatan DP 50%, pelunasan, arus kas keluar, piutang, dan laba bersih.
6. **AI Smart OCR Nota / Bon Pengeluaran (`src/lib/ocr.ts`)**:
   - Ekstraksi foto nota belanja kain/benang/aksesoris untuk input kas keluar otomatis.
7. **Absensi Biometrik Wajah & Validasi GPS Geolocation (`src/components/attendance`)**:
   - Absen masuk/pulang dengan kamera selfie dan validasi radius workshop konveksi.
8. **Penggajian Terintegrasi & Cetak Slip Gaji (`src/components/payroll`)**:
   - Perhitungan gaji pokok, jam lembur otomatis (+Rp 15.000/jam max 3 jam/hari), tunjangan, potongan kasbon, dan slip gaji siap print / kirim WA.
9. **Dashboard Marketing & Sales Gamification (`src/components/marketing`)**:
   - Target kuota vs realisasi penjualan, peringkat sales tim ARMEY.
10. **Mitra Reseller & Talent Scouting (`src/components/reseller`)**:
    - Monitoring mitra reseller, rekap omset, dan seleksi promosi reseller berprestasi ke tim inti.
11. **Dokumen SPK, Faktur & Label Pengiriman Ekspedisi (`src/components/orders` & `shipping`)**:
    - Cetak Surat Perintah Kerja (SPK) produksi, invoice quotation resmi, dan **Label Pengiriman Thermal (10x15 cm / 4x6")** dengan barcode resi, pilihan ekspedisi cargo, koli, dan data penerima/pengirim.
12. **Integrasi Database Nyata Persisten (`src/lib/dbClient.ts` & `/api/*`)**:
    - Penyimpanan database persisten (`.data/armey_erp_database.json`) yang siap dipetakan ke Cloudflare D1 Database via Drizzle ORM (`src/db/schema.ts`).
    - API REST Endpoints lengkap: `/api/orders`, `/api/orders/[id]`, `/api/transactions`, `/api/attendances`.
13. **Otomatisasi WhatsApp Gateway API (`src/lib/whatsappGateway.ts` & `/api/whatsapp/*`)**:
    - Integrasi pengiriman otomatis pesan WhatsApp via Gateway (Fonnte / WAHA / Simulator).
    - Otomatis mengirim notifikasi ke HP konsumen saat estafet meja kerja berpindah atau pesanan baru dibuat.
    - Dilengkapi modal konfigurasi token dan log riwayat pengiriman.
14. **UI Visual Apparel Studio**:
    - Nuansa warna modern, responsive tablet workshop & smartphone admin lapangan.

---

## 🛠️ Aturan Coding & Pedoman Kontributor
- **Windows Command Compatibility**: Jika menjalankan script Node/NPM di Windows PowerShell yang dibatasi execution policy, gunakan `cmd /c "npm ..."` atau jalankan langsung binary `.cmd`.
- **Drizzle ORM & Cloudflare D1**: Definisi tabel selalu di `src/db/schema.ts`.
- **Komponen Modular**: Semua modal dan widget fungsional dipisah di dalam folder `src/components/` berdasarkan domain fungsi.
