#!/usr/bin/env bash
# Setup & Security Hardening VPS Ubuntu 22.04 - AL HIJAZ GARMENT ERP (Paket Hemat & Mandiri)
# Domain: www.alhijaz-management-system.com (Cloudflare SSL Mode: Full)

set -euo pipefail

APP_DIR="/opt/alhijaz-erp"
DOMAIN_APEX="alhijaz-management-system.com"
DOMAIN_WWW="www.alhijaz-management-system.com"

echo "=== [1/8] Setup 2 GB Swap agar RAM 2 GB aman saat build Docker ==="
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
fi

echo "=== [2/8] Install Docker, Nginx, OpenSSL, UFW, & Fail2Ban ==="
export DEBIAN_FRONTEND=noninteractive
if [ -f /etc/nginx/sites-available/default ]; then
  sed -i 's/listen \[::\]:/# listen [::]:/g' /etc/nginx/sites-available/default || true
fi
dpkg --configure -a || true
apt-get update -y
apt-get install -y ca-certificates curl gnupg openssl ufw fail2ban
if ! apt-get install -y nginx; then
  if [ -f /etc/nginx/sites-available/default ]; then
    sed -i 's/listen \[::\]:/# listen [::]:/g' /etc/nginx/sites-available/default || true
  fi
  dpkg --configure -a
  apt-get install -y nginx
fi

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com -o /tmp/get-docker.sh
  sh /tmp/get-docker.sh
  rm -f /tmp/get-docker.sh
fi
systemctl enable docker nginx fail2ban
systemctl start docker nginx fail2ban

echo "=== [3/8] Siapkan .env, Session Secret Kriptografis, Seed Data, & Hak Akses ==="
cd "$APP_DIR"
mkdir -p "$APP_DIR/data" "$APP_DIR/uploads" "$APP_DIR/pgdata"
if [ ! -f "$APP_DIR/data/alhijaz_erp_database.json" ] && [ -f "$APP_DIR/seed_data/alhijaz_erp_database.json" ]; then
  cp "$APP_DIR/seed_data/alhijaz_erp_database.json" "$APP_DIR/data/alhijaz_erp_database.json"
fi
if [ ! -f "$APP_DIR/data/push_subscriptions.json" ] && [ -f "$APP_DIR/seed_data/push_subscriptions.json" ]; then
  cp "$APP_DIR/seed_data/push_subscriptions.json" "$APP_DIR/data/push_subscriptions.json"
fi
if [ -d "$APP_DIR/seed_uploads" ]; then
  cp -rn "$APP_DIR/seed_uploads/." "$APP_DIR/uploads/" 2>/dev/null || true
fi
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  RAND_PW="$(openssl rand -hex 12)"
  sed -i "s|GantiDenganPasswordKuatAlHijaz2026!|Alhijaz${RAND_PW}!|g" "$APP_DIR/.env"
fi
if ! grep -q '^ERP_SESSION_SECRET=' "$APP_DIR/.env"; then
  echo "ERP_SESSION_SECRET=$(openssl rand -hex 32)" >> "$APP_DIR/.env"
elif grep -q 'GantiDenganRandom64HexSecretAlHijaz2026' "$APP_DIR/.env"; then
  RAND_SEC="$(openssl rand -hex 32)"
  sed -i "s|GantiDenganRandom64HexSecretAlHijaz2026|${RAND_SEC}|g" "$APP_DIR/.env"
fi
chown -R 1001:1001 "$APP_DIR/data" "$APP_DIR/uploads"

echo "=== [4/8] Konfigurasi Nginx Anti-DDoS, Real-IP Cloudflare, & Reverse Proxy SSL ==="
mkdir -p /etc/ssl/alhijaz
if [ ! -f /etc/ssl/alhijaz/origin.crt ]; then
  openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
    -keyout /etc/ssl/alhijaz/origin.key \
    -out /etc/ssl/alhijaz/origin.crt \
    -subj "/CN=${DOMAIN_WWW}"
fi

cat << 'EOF' > /etc/nginx/conf.d/alhijaz-security.conf
server_tokens off;

# Restorasi IP Asli Pengunjung dari Cloudflare agar Rate Limit tidak memblokir Edge Cloudflare
set_real_ip_from 173.245.48.0/20;
set_real_ip_from 103.21.244.0/22;
set_real_ip_from 103.22.200.0/22;
set_real_ip_from 103.31.4.0/22;
set_real_ip_from 141.101.64.0/18;
set_real_ip_from 108.162.192.0/18;
set_real_ip_from 190.93.240.0/20;
set_real_ip_from 188.114.96.0/20;
set_real_ip_from 197.234.240.0/22;
set_real_ip_from 198.41.128.0/17;
set_real_ip_from 162.158.0.0/15;
set_real_ip_from 104.16.0.0/13;
set_real_ip_from 104.24.0.0/14;
set_real_ip_from 172.64.0.0/13;
set_real_ip_from 131.0.72.0/22;
real_ip_header CF-Connecting-IP;

# Zona Rate Limiting & Limit Koneksi Anti-DDoS L7
limit_req_zone $binary_remote_addr zone=erp_api:10m rate=20r/s;
limit_req_zone $binary_remote_addr zone=erp_auth:10m rate=10r/m;
limit_conn_zone $binary_remote_addr zone=erp_conn:10m;
limit_req_status 429;
limit_conn_status 429;
EOF

cat << EOF > /etc/nginx/sites-available/alhijaz-erp
# Tolak akses langsung via IP VPS (bypass domain)
server {
    listen 80 default_server;
    listen 443 ssl default_server;
    ssl_certificate /etc/ssl/alhijaz/origin.crt;
    ssl_certificate_key /etc/ssl/alhijaz/origin.key;
    server_name _;
    return 444;
}

server {
    listen 80;
    server_name ${DOMAIN_APEX} ${DOMAIN_WWW};
    return 301 https://${DOMAIN_WWW}\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name ${DOMAIN_APEX};

    ssl_certificate /etc/ssl/alhijaz/origin.crt;
    ssl_certificate_key /etc/ssl/alhijaz/origin.key;

    return 301 https://${DOMAIN_WWW}\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name ${DOMAIN_WWW};

    ssl_certificate /etc/ssl/alhijaz/origin.crt;
    ssl_certificate_key /etc/ssl/alhijaz/origin.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Proteksi Anti-Slowloris & batas upload aman
    client_max_body_size 15M;
    client_body_timeout 15s;
    client_header_timeout 15s;
    send_timeout 30s;
    keepalive_timeout 30s;
    limit_conn erp_conn 40;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Endpoint login mendapat rate-limit ketat anti-brute-force
    location /api/auth/ {
        limit_req zone=erp_auth burst=10 nodelay;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # Endpoint API lainnya mendapat rate-limit per IP
    location /api/ {
        limit_req zone=erp_api burst=40 nodelay;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 120s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 120s;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/alhijaz-erp /etc/nginx/sites-enabled/alhijaz-erp
nginx -t
systemctl reload nginx

echo "=== [5/8] Kernel Anti-SYN-Flood & SSH Hardening ==="
cat << 'EOF' > /etc/sysctl.d/99-alhijaz-security.conf
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.icmp_echo_ignore_broadcasts = 1
EOF
sysctl --system >/dev/null 2>&1 || true

# Matikan login SSH berbasis password (hanya SSH Key + Console Web IDCloudHost yang aktif)
if [ -f /home/alhijaz-erp-vps/.ssh/authorized_keys ] && grep -q 'ssh-ed25519' /home/alhijaz-erp-vps/.ssh/authorized_keys; then
  mkdir -p /etc/ssh/sshd_config.d
  cat << 'EOF' > /etc/ssh/sshd_config.d/99-alhijaz-hardening.conf
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
MaxAuthTries 4
EOF
  systemctl reload ssh || systemctl reload sshd || true
fi

echo "=== [6/8] Build & Jalankan PostgreSQL + Al Hijaz ERP Container ==="
docker compose up -d --build

echo "=== [7/8] Tunggu Container Siap & Migrasi Database ke PostgreSQL ==="
sleep 8
if [ -f "$APP_DIR/data/alhijaz_erp_database.json" ]; then
  docker exec alhijaz-garment-erp node scripts/migrate_to_postgres.js || true
fi

echo "=== [8/8] Aktifkan Firewall UFW (SSH/HTTP/HTTPS) & Cron Backup Harian ==="
ufw allow 22/tcp >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

chmod +x "$APP_DIR/scripts/backup_alhijaz_vps.sh"
(crontab -l 2>/dev/null | grep -v 'backup_alhijaz_vps.sh' || true; echo "0 2 * * * /bin/bash /opt/alhijaz-erp/scripts/backup_alhijaz_vps.sh >> /var/log/alhijaz-backup.log 2>&1") | crontab -

echo "============================================================"
echo "SELESAI! AL HIJAZ ERP (HARDENED) SUDAH AKTIF DI:"
echo "https://${DOMAIN_WWW}"
echo "============================================================"
