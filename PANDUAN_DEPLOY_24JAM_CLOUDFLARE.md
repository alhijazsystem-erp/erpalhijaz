# PANDUAN DEPLOY AL HIJAZ GARMENT ERP — PAKET HEMAT & MANDIRI
*(1 VPS Ubuntu + PostgreSQL Terpadu + Docker + Domain Sendiri + Cloudflare Tunnel 24 Jam)*

Panduan ini dirancang khusus untuk **AL HIJAZ GARMENT ERP** dengan pola arsitektur **Paket Hemat & Mandiri** (sama seperti Armey ERP):
1. **Aktif 24 Jam Nonstop 365 Hari** di Cloud VPS Ubuntu, tanpa bergantung pada laptop lokal Anda.
2. **Database Terpadu & Sinkron Penuh** (PostgreSQL 16 + Volume Data `./data` untuk JSON DB, Order, Produksi, SOP Garment, Inventory, Booking/Budget, Chat Tim, & 4 TV Andon `/andon`).
3. **Domain Resmi Perusahaan** (contoh: `https://erp.alhijazgarment.com` atau `https://app.alhijazgarment.com`).
4. **Dilindungi Cloudflare Zero Trust Named Tunnel (Gratis)** — SSL HTTPS otomatis, anti-DDoS, dan tidak perlu membuka port VPS ke internet publik.

---

## 1. Spesifikasi Kebutuhan (Estimasi Operasional Klien)

1. **Cloud VPS Ubuntu 22.04 / 24.04 LTS** *(Indonesia / Singapura)*:
   - Rekomendasi provider: **IDCloudHost, Biznet GIO, Hostinger/Niagahoster VPS, atau DigitalOcean SG**.
   - **Spesifikasi Minimum Disarankan**: **2 vCPU, RAM 2 GB (ideal 4 GB), SSD 20–40 GB**.
   - *Alasan*: Menjalankan Next.js standalone + PostgreSQL 16 + belasan akun divisi + 4 layar TV Andon `/andon` yang auto-sync real-time.
2. **Domain Sendiri**:
   - Misal `alhijazgarment.com` (subdomain `erp.alhijazgarment.com`).
   - Nameserver domain diarahkan ke akun Cloudflare gratis klien.

---

## 2. Langkah Persiapan Cloudflare Named Tunnel (Gratis)

1. Login ke [dash.cloudflare.com](https://dash.cloudflare.com/) dan pastikan domain Al Hijaz sudah aktif di Cloudflare.
2. Masuk menu **Zero Trust** -> **Networks** -> **Tunnels** -> **Create a Tunnel**.
3. Pilih **Cloudflared** -> Beri nama tunnel: `alhijaz-production`.
4. Salin **Token Tunnel** (`eyJhIjoi...`).
5. Pada tab **Public Hostname**, tambahkan:
   - **Subdomain**: `erp` *(atau `app`)*
   - **Domain**: `alhijazgarment.com`
   - **Service Type**: `HTTP`
   - **URL**: `alhijaz-erp:3000` *(khusus Docker Compose; gunakan `localhost:3000` jika tanpa Docker)*
6. Klik **Save Tunnel**.

---

## 3. Instalasi di VPS Ubuntu (1x Setup via Docker Compose)

Login SSH ke VPS Anda:
```bash
ssh root@IP_VPS_ANDA
```

### Langkah 1: Install Docker Engine & Docker Compose
```bash
curl -fsSL https://get.docker.com -o get-docker.sh && sh get-docker.sh
```

### Langkah 2: Siapkan Folder Project & Data
Upload / clone source code `alhijaz-erp` ke `/opt/alhijaz-erp`:
```bash
mkdir -p /opt/alhijaz-erp/data
cd /opt/alhijaz-erp
```
Jika Anda sudah punya data testing dari laptop (`C:\Users\INTEL INSIDE\alhijaz-erp\.data\alhijaz_erp_database.json`), upload file tersebut ke `/opt/alhijaz-erp/data/alhijaz_erp_database.json` agar semua order, layout line, dan SOP langsung terbawa ke VPS!

### Langkah 3: Buat File `.env`
```bash
cp .env.example .env
nano .env
```
Isi password database yang aman dan tempel token Cloudflare Tunnel Anda:
```env
POSTGRES_USER=alhijaz_db_user
POSTGRES_PASSWORD=PasswordKuatAlHijaz2026!
POSTGRES_DB=alhijaz_erp_db
DATABASE_URL=postgresql://alhijaz_db_user:PasswordKuatAlHijaz2026!@127.0.0.1:5432/alhijaz_erp_db
CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoi...TEMPEL_TOKEN_TUNNEL_ANDA...
```

### Langkah 4: Jalankan Seluruh Sistem (PostgreSQL + Al Hijaz ERP + Cloudflare Tunnel)
```bash
docker compose --profile tunnel up -d --build
```

Perintah di atas otomatis menyalakan 3 layanan:
- `alhijaz-postgres` (Database PostgreSQL 16, data tersimpan permanen di `./pgdata`)
- `alhijaz-garment-erp` (Aplikasi Next.js port 3000, data lokal di `./data`)
- `alhijaz-cloudflared` (Terowongan Cloudflare permanen ke domain Anda)

Jika Anda membawa data `.data/alhijaz_erp_database.json` dari laptop dan ingin mendorongnya langsung ke tabel PostgreSQL pertama kali:
```bash
docker exec -it alhijaz-garment-erp node scripts/migrate_to_postgres.js
```
*(Catatan: aplikasi juga otomatis mensinkronkan data ke PostgreSQL setiap kali ada perubahan data).*

---

## 4. Aktifkan Auto-Backup Harian (Wajib untuk ERP Garment)

Agar database PostgreSQL dan folder `./data` aman jika terjadi apa-apa, pasang cron job backup otomatis tiap jam **02:00 pagi**:
```bash
chmod +x /opt/alhijaz-erp/scripts/backup_alhijaz_vps.sh
(crontab -l 2>/dev/null; echo "0 2 * * * /bin/bash /opt/alhijaz-erp/scripts/backup_alhijaz_vps.sh >> /var/log/alhijaz-backup.log 2>&1") | crontab -
```
Hasil backup akan tersimpan rapi di `/opt/alhijaz-backups/` dan otomatis menghapus arsip di atas 14 hari agar SSD VPS tidak penuh.

---

## 5. Cara Update Kode di Masa Depan (Saat Ada Fitur Baru)

Setiap ada pembaruan kode dari developer:
```bash
cd /opt/alhijaz-erp
git pull   # atau upload file update
docker compose --profile tunnel up -d --build
```
Database di `./pgdata` dan `./data` **tidak akan terhapus** saat rebuild container.
