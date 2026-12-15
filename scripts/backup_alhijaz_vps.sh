#!/usr/bin/env bash
# Script Backup Harian Otomatis - AL HIJAZ GARMENT ERP
# Jalankan lewat cron VPS setiap hari jam 02:00 WIB:
# 0 2 * * * /bin/bash /opt/alhijaz-erp/scripts/backup_alhijaz_vps.sh >> /var/log/alhijaz-backup.log 2>&1

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/alhijaz-erp}"
BACKUP_DIR="${BACKUP_DIR:-/opt/alhijaz-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

mkdir -p "$BACKUP_DIR"

# Load .env jika ada
if [ -f "$APP_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$APP_DIR/.env"
  set +a
fi

PG_USER="${POSTGRES_USER:-alhijaz_db_user}"
PG_DB="${POSTGRES_DB:-alhijaz_erp_db}"

echo "[$TIMESTAMP] Memulai backup AL HIJAZ GARMENT ERP..."

# 1. Backup PostgreSQL (jika container alhijaz-postgres berjalan)
if docker ps --format '{{.Names}}' | grep -q '^alhijaz-postgres$'; then
  docker exec alhijaz-postgres pg_dump -U "$PG_USER" -d "$PG_DB" | gzip > "$BACKUP_DIR/pg_${PG_DB}_${TIMESTAMP}.sql.gz"
  echo "[$TIMESTAMP] Backup PostgreSQL selesai: pg_${PG_DB}_${TIMESTAMP}.sql.gz"
else
  echo "[$TIMESTAMP] Container alhijaz-postgres tidak aktif, melewati pg_dump."
fi

# 2. Backup folder data lokal & uploads
if [ -d "$APP_DIR/data" ] && [ -d "$APP_DIR/uploads" ]; then
  tar -czf "$BACKUP_DIR/data_${TIMESTAMP}.tar.gz" -C "$APP_DIR" data uploads
  echo "[$TIMESTAMP] Backup folder data + uploads selesai: data_${TIMESTAMP}.tar.gz"
elif [ -d "$APP_DIR/data" ]; then
  tar -czf "$BACKUP_DIR/data_${TIMESTAMP}.tar.gz" -C "$APP_DIR" data
  echo "[$TIMESTAMP] Backup folder data selesai: data_${TIMESTAMP}.tar.gz"
elif [ -d "$APP_DIR/.data" ]; then
  tar -czf "$BACKUP_DIR/data_${TIMESTAMP}.tar.gz" -C "$APP_DIR" .data
  echo "[$TIMESTAMP] Backup folder .data selesai: data_${TIMESTAMP}.tar.gz"
fi

# 3. Hapus backup lama melebihi RETENTION_DAYS hari
find "$BACKUP_DIR" -type f \( -name "pg_*.sql.gz" -o -name "data_*.tar.gz" \) -mtime +"$RETENTION_DAYS" -delete
echo "[$TIMESTAMP] Retensi backup (> ${RETENTION_DAYS} hari) dibersihkan."
