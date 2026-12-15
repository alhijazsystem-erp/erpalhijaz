# 🤖 AGENTS.md - Panduan & Status Kerja Agen AI (ARMEY ERP)

Dokumen ini ditujukan untuk Agen AI (Antigravity/Gemini) yang bekerja pada repositori **ARMEY CUSTOM ERP**. File ini mencatat status terakhir proyek, riwayat pengerjaan, daftar modul, dan roadmap tugas berikutnya.

---

## 📍 Status Terakhir Proyek (Update Terkini: 30 September 2026)

### 1. Fitur Baru Selesai Diimplementasikan
- ✅ **Halaman Proyek Terbaru (`/proyek`)**:
  - URL: `http://localhost:3000/proyek`
  - Dashboard statistik proyek: Total Pesanan, Proyek Aktif, Meja Workshop, Siap Kirim, Selesai, dan Alert Overdue.
  - Filter pencarian dan status (Semua, Aktif, Workshop, Desain, Siap Kirim, Overdue).
  - Tampilan Grid Kartu & Tabel List interaktif.
  - Progress bar dinamis (0% - 100%) berdasarkan tahapan konveksi.
  - Aksi 1-klik: Live Tracking Klien, Update WhatsApp otomatis, Cetak SPK, dan Cetak Invoice.
  - Integrasi tombol navigasi cepat di Sidebar kiri & Navbar atas.
- ✅ **Rantai Estafet Divisi & Command Center (`DepartmentActionCommandCenter.tsx`)**:
  - Alur serah terima antar 7 meja kerja: Marketing $\rightarrow$ Desain $\rightarrow$ Purchasing $\rightarrow$ Cutting $\rightarrow$ Sablon $\rightarrow$ Sewing $\rightarrow$ QC/Packing $\rightarrow$ Shipping.
  - Upload dan foto bukti pengerjaan langsung via kamera handphone/tablet workshop.
  - Efek suara Chime (Web Audio API) saat tugas dioper ke divisi berikutnya.
- ✅ **Live Order Tracking Konsumen (`/track/[id]`)**:
  - Halaman tracking publik mandiri tanpa login dengan linimasa pengerjaan dan galeri foto bukti.
- ✅ **Portal Pemesanan Mandiri & Kalkulator Ongkir (`/pesan`)**:
  - Form pesanan mandiri konsumen dengan hitung otomatis bobot pakaian (kg) dan estimasi tarif kurir.
- ✅ **Modul Cetak Label Pengiriman Thermal (`src/components/shipping/ShippingLabelModal.tsx`)**:
  - Ukuran standar ekspedisi 10x15 cm (4x6 inci) untuk printer thermal / kertas label.
  - Memuat Barcode No. Resi, Barcode No. SPK, logo ARMEY CUSTOM, nama penerima, alamat tujuan, opsi koli (Koli X dari Y), bobot paket (kg), simbol fragile & keep dry.
  - Terintegrasi di halaman `/proyek` dan tabel pesanan dashboard utama `/`.
- ✅ **Penyimpanan Database Nyata Persisten (`src/lib/dbClient.ts` & `/api/*`)**:
  - Database persisten disimpan di `.data/armey_erp_database.json` yang sinkron dengan Drizzle ORM schema.
  - REST API endpoint aktif: `/api/orders` (GET, POST), `/api/orders/[id]` (GET, PATCH), `/api/transactions`, `/api/attendances`.
  - Mutasi data estafet, input order, dan transaksi langsung tersimpan ke disk dan tidak hilang saat refresh atau restart server.
- ✅ **Otomatisasi WhatsApp Gateway API (`src/lib/whatsappGateway.ts` & `/api/whatsapp/*`)**:
  - Dukungan provider WhatsApp Gateway: **Fonnte**, **WAHA (WhatsApp HTTP API)**, dan **Simulator Lokal**.
  - Pemicu pengiriman otomatis: saat operator mengoper divisi estafet dan saat ada pesanan baru masuk.
  - Modal pengaturan gateway: konfigurasi token, endpoint URL, tombol kirim pesan tes, dan riwayat delivery logs.
  - Tombol akses cepat "WA Gateway" terpasang di Navbar atas.

---

## 🛠️ Lingkungan Eksekusi & Instruksi Perintah

1. **Sistem Operasi**: Windows (PowerShell)
   - Catatan: Menjalankan `npm` langsung di PowerShell mungkin diblokir oleh `ExecutionPolicy`.
   - **Gunakan selalu sintaks**: `cmd /c "npm run dev"` atau `& "C:\Program Files\nodejs\npm.cmd" ...`.
2. **Server Lokal**:
   - Perintah start: `cmd /c "npm run dev"`
   - Port default: `http://localhost:3000`
3. **Database & ORM**:
   - Skema Drizzle ORM: `src/db/schema.ts`
   - File Database Persisten: `.data/armey_erp_database.json`

---

## 🗺️ Roadmap Tugas Pengembangan Berikutnya (Next Action Items)

1. **[SELESAI] Cetak Label Pengiriman (Shipping Label Thermal 10x15 cm)**
2. **[SELESAI] Integrasi Database Nyata Persisten (.data & /api/orders)**
3. **[SELESAI] Otomatisasi WhatsApp Gateway API (Fonnte/WAHA/Simulator)**
4. **[BERIKUTNYA] Cloudflare R2 Upload untuk Foto Progres**:
   - Menghubungkan penyimpanan foto bukti meja produksi ke bucket Cloudflare R2 Storage.
5. **[BERIKUTNYA] Export Rekap Laporan Bulanan ke Excel/PDF**:
   - Fitur 1-klik unduh seluruh rekap omzet, piutang, dan kasbon dalam file Excel (.xlsx).
