# BYS Raffle — Deployment Guide

## Prerequisites

- Docker Engine ≥ 26, Docker Compose ≥ 2.27
- Domain with DNS pointing to server (A record for `bys.com` and `www.bys.com`)
- SSL certificate (Let's Encrypt recommended)
- AWS CLI configured (for S3 backups)
- Server: Ubuntu 22.04 LTS, ≥ 4 vCPU, ≥ 8 GB RAM, ≥ 50 GB SSD

---

## 1. Server Setup

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Clone repository
git clone https://github.com/your-org/bys-raffle.git /opt/bys
cd /opt/bys
```

---

## 2. SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot
sudo certbot certonly --standalone -d bys.com -d www.bys.com

# Copy certs to infra/certs/
mkdir -p /opt/bys/infra/certs
sudo cp /etc/letsencrypt/live/bys.com/fullchain.pem /opt/bys/infra/certs/
sudo cp /etc/letsencrypt/live/bys.com/privkey.pem   /opt/bys/infra/certs/
sudo chown -R $USER:$USER /opt/bys/infra/certs

# Auto-renew (add to crontab)
# 0 3 * * * certbot renew --quiet && docker compose -f /opt/bys/docker-compose.prod.yml restart nginx
```

---

## 3. Environment Configuration

```bash
cp .env.example .env
# Edit .env with production values:
nano .env
```

Required production values:
```env
POSTGRES_USER=bys
POSTGRES_PASSWORD=<strong-random-password>
POSTGRES_DB=bys_raffle
DATABASE_URL=postgresql://bys:<password>@postgres:5432/bys_raffle
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=<strong-random-password>
PORT=3001
NEXT_PUBLIC_API_URL=https://bys.com/api
JWT_SECRET=<64-random-bytes-hex>
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
MOCK_WEBHOOK_SECRET=<random-secret>
VAPID_PUBLIC_KEY=<from-npx-web-push-generate-vapid-keys>
VAPID_PRIVATE_KEY=<from-npx-web-push-generate-vapid-keys>
VAPID_SUBJECT=mailto:admin@bys.com
S3_BACKUP_BUCKET=s3://your-bys-backups
GRAFANA_PASSWORD=<strong-password>
```

---

## 4. Generate PWA Icons

```bash
npm install sharp
node scripts/generate-icons.js
# Verify: ls apps/web/public/icons/
```

---

## 5. First Deployment

```bash
cd /opt/bys

# Build and start all services
docker compose -f docker-compose.prod.yml up -d --build

# Check all services are healthy
docker compose -f docker-compose.prod.yml ps

# Run database migrations
docker compose -f docker-compose.prod.yml exec api \
  npx prisma migrate deploy --schema=./prisma/schema.prisma

# Seed initial data (first time only)
docker compose -f docker-compose.prod.yml exec api \
  npx ts-node prisma/seed.ts

# Verify health
curl https://bys.com/api/health
```

---

## 6. Monitoring Stack

```bash
docker compose \
  -f docker-compose.prod.yml \
  -f docker-compose.monitoring.yml \
  up -d

# Grafana: http://localhost:3003 (tunnel via SSH for access)
# Prometheus: http://localhost:9090
```

---

## 7. Backup Configuration

```bash
# Make scripts executable
chmod +x scripts/backup.sh scripts/restore.sh

# Test backup
./scripts/backup.sh

# Schedule daily backup at 2am
(crontab -l 2>/dev/null; echo "0 2 * * * /opt/bys/scripts/backup.sh >> /var/log/bys-backup.log 2>&1") | crontab -
```

---

## 8. Android TWA Build

```bash
# Install Bubblewrap
npm install -g @bubblewrap/cli

# Update twa-manifest.json with real fingerprint from your keystore
# Generate keystore (first time):
keytool -genkey -v -keystore android.keystore -alias bys-raffle \
  -keyalg RSA -keysize 2048 -validity 10000

# Get SHA-256 fingerprint
keytool -list -v -keystore android.keystore -alias bys-raffle \
  | grep "SHA256:"

# Update apps/web/public/.well-known/assetlinks.json with fingerprint
# Deploy updated assetlinks.json to production

# Build AAB
bubblewrap build

# Output: app-release-bundle.aab
# Upload to Google Play Console → Internal Testing
```

---

## 9. Cloudflare Configuration

1. Add site to Cloudflare, update nameservers
2. DNS: A record `bys.com` → server IP (Proxied ✅)
3. SSL/TLS: Set to **Full (strict)**
4. Page Rules:
   - `bys.com/api/*` → Cache Level: Bypass
   - `bys.com/_next/static/*` → Cache Level: Cache Everything, Edge TTL: 1 year
   - `bys.com/sw.js` → Cache Level: Bypass
5. WAF Rules:
   - Block requests with `User-Agent` matching known scanners
   - Rate limit `/api/auth/*` to 10 req/min per IP
6. Speed → Minification: Enable JS, CSS, HTML
7. Network → HTTP/3: Enable

---

## 10. Rolling Updates

```bash
# Pull new images
docker pull ghcr.io/your-org/bys-raffle/api:latest
docker pull ghcr.io/your-org/bys-raffle/web:latest

# Rolling restart (zero-downtime via Nginx upstream)
docker compose -f docker-compose.prod.yml up -d --no-deps api
sleep 15  # wait for health check
docker compose -f docker-compose.prod.yml up -d --no-deps web

# Run any new migrations
docker compose -f docker-compose.prod.yml exec api \
  npx prisma migrate deploy --schema=./prisma/schema.prisma
```

---

## 11. Rollback

```bash
# Roll back to previous image tag
docker compose -f docker-compose.prod.yml stop api web
docker tag ghcr.io/your-org/bys-raffle/api:<previous-sha> bys-api:current
docker tag ghcr.io/your-org/bys-raffle/web:<previous-sha> bys-web:current
docker compose -f docker-compose.prod.yml start api web
```

---

## Acceptance Gate

**Do not proceed to production until `ACCEPTANCE.md` is fully signed off.**
