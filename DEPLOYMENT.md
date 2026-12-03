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

## 10. CI/CD Pipeline

### Overview

The pipeline has three GitHub Actions workflows:

| File | Trigger | Purpose |
|------|---------|--------|
| `.github/workflows/ci.yml` | Every push / PR | Lint, test, build, Docker push, auto-deploy |
| `.github/workflows/deploy.yml` | Auto (from CI) or manual | SSH deploy to staging or production |
| `.github/workflows/rollback.yml` | Manual only | Roll back to any previous image SHA |

---

### Required GitHub Secrets

Set these in your repo → **Settings → Secrets and variables → Actions**:

| Secret | Value |
|--------|-------|
| `DEPLOY_HOST` | VPS IP address |
| `DEPLOY_USER` | SSH user (e.g. `root` or `deploy`) |
| `DEPLOY_SSH_KEY` | Private SSH key (the VPS must have the matching public key in `~/.ssh/authorized_keys`) |

---

### Required GitHub Environments

Set these in your repo → **Settings → Environments**:

1. Create environment named `staging`
2. Create environment named `production`
   - Add a **Required reviewer** (yourself or tech lead) so every production deploy pauses for human approval before running on the VPS

---

### Day-to-Day Development Workflow

#### Step 1 — Work on a feature branch

```bash
git checkout -b feature/my-change
# make your changes
git add .
git commit -m "feat: describe your change"
git push origin feature/my-change
```

Open a Pull Request against `develop`.
CI runs automatically: lint → test → build.
No deployment happens on a PR — it is test-only.

---

#### Step 2 — Merge to `develop` → deploys to Staging

```bash
git checkout develop
git merge feature/my-change
git push origin develop
```

What happens automatically:

```
push to develop
  └─ CI starts
       ├─ changes job   — detects if api/ or web/ files changed
       ├─ ci job        — lint → test (postgres + redis spun up) → build
       ├─ security-scan — skipped on develop (main only)
       ├─ docker-build  — builds only changed apps, pushes to GHCR
       │                  tags: ghcr.io/<org>/bys/api:<commit-sha>
       │                        ghcr.io/<org>/bys/api:staging
       └─ trigger-deploy — dispatches deploy.yml
                           environment=staging, image_tag=<commit-sha>
```

The deploy workflow then runs on the VPS:

```
1. Pull new API + Web images from GHCR
2. Save current image tags to /opt/bys/.last-deploy   ← rollback anchor
3. pg_dump backup → /opt/bys/backups/                 ← DB safety net
4. Restart API container with new image
5. Run: prisma migrate deploy                         ← safe, never drops data
6. Health check API — 12 retries × 5 seconds
7. Restart Web container with new image
8. Health check Web — 12 retries × 5 seconds
9. Write new SHA to /opt/bys/.current-tag
   ✅ Done
```

If step 6 or 8 fails, the deploy workflow automatically rolls back to the previous image and restarts both containers.

---

#### Step 3 — Test on Staging

- Hit your staging URL and verify the changes work end-to-end
- Check the draw arena, payment flow, auth — whatever your change touches
- If something is broken: fix on the feature branch, push to `develop` again → new deploy

---

#### Step 4 — Merge to `main` → deploys to Production

```bash
git checkout main
git merge develop
git push origin main
```

What happens automatically:

```
push to main
  └─ CI starts (same as develop)
       ├─ security-scan — Trivy CRITICAL/HIGH scan runs (main only)
       ├─ docker-build  — pushes tags: <commit-sha> and :latest
       └─ trigger-deploy — dispatches deploy.yml
                           environment=production, image_tag=<commit-sha>
```

If you added a Required Reviewer to the `production` environment:
- GitHub pauses the deploy job and sends you an email/notification
- You review the changes, then click **Approve** in the Actions UI
- The deploy runs on the VPS with the exact same steps as staging

---

### Manual Deploy (any time)

Go to **Actions → Deploy → Run workflow**:

| Field | Value |
|-------|-------|
| environment | `staging` or `production` |
| image_tag | A specific commit SHA, or `latest` |

Useful when you want to re-deploy a specific SHA without pushing new code.

---

### What gets built vs skipped

The CI uses path-based change detection. If you only change files in `apps/web/`, the API Docker image is not rebuilt — saving ~3–5 minutes per push.

| Files changed | API image rebuilt | Web image rebuilt |
|---------------|-------------------|-------------------|
| `apps/api/**` | ✅ Yes | ❌ No |
| `apps/web/**` | ❌ No | ✅ Yes |
| `packages/**` | ✅ Yes | ✅ Yes |
| `package*.json` | ✅ Yes | ✅ Yes |

---

## 11. Rollback

### Automatic rollback (happens inside deploy.yml)

If the health check fails after a deploy, the workflow automatically:
1. Reads the previous image tag from `/opt/bys/.last-deploy`
2. Pulls the old image from GHCR
3. Restarts both API and Web containers with the old image

No action needed from you — you will see the failure + rollback in the Actions log.

---

### Manual rollback via GitHub Actions UI

Go to **Actions → Rollback → Run workflow**:

| Field | Value |
|-------|-------|
| environment | `staging` or `production` |
| image_tag | The commit SHA you want to roll back to |

To find the last good SHA, SSH into the VPS:

```bash
# See what is currently running
cat /opt/bys/.current-tag

# See what was running before the last deploy
cat /opt/bys/.last-deploy
```

Or find any previous SHA in the GitHub Actions run history — every successful CI run pushed an image tagged with its commit SHA.

---

### Emergency manual rollback (SSH directly)

If GitHub Actions is unavailable:

```bash
ssh <user>@<vps-ip>
cd /opt/bys

# Check what was running before
cat .last-deploy

# Roll back (replace <previous-sha> with the tag from .last-deploy)
docker pull ghcr.io/<org>/bys/api:<previous-sha>
docker pull ghcr.io/<org>/bys/web:<previous-sha>
docker tag ghcr.io/<org>/bys/api:<previous-sha> bys-api:current
docker tag ghcr.io/<org>/bys/web:<previous-sha> bys-web:current
docker compose -f docker-compose.prod.yml up -d --no-deps --no-build api web

# Verify
curl -sf http://172.20.0.20:3001/api/health
curl -sf http://172.20.0.21:3011
```

---

### Restore database from backup

Backups are saved to `/opt/bys/backups/` before every deploy. The last 10 are kept.

```bash
# List available backups
ls -lh /opt/bys/backups/

# Restore a specific backup
gunzip -c /opt/bys/backups/pre-deploy-20240115-143022.sql.gz | \
  docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U bys bys_raffle
```

---

## Acceptance Gate

**Do not proceed to production until `ACCEPTANCE.md` is fully signed off.**
