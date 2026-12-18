# BYS Raffle — Ticketing System

A full-stack raffle ticketing platform built as a Turborepo monorepo.

## Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | Next.js 14 (App Router, TypeScript) |
| Backend   | NestJS 10 (TypeScript)              |
| Database  | PostgreSQL 16 + Prisma ORM          |
| Cache     | Redis 7 (ticket sequencing)         |
| Monorepo  | Turborepo + npm workspaces          |
| Container | Docker Compose                      |
| CI        | GitHub Actions                      |

---

## ⚠️ Critical Server Facts (READ BEFORE CHANGING ANYTHING)

> These are production VPS facts that must never be overridden or assumed.

| Fact | Value |
|------|-------|
| VPS deploy path | `/opt/bys` |
| Docker Compose file | `docker-compose.prod.yml` |
| Git remote | `https://github.com/mojadollc/bys.git` |
| Branch | `main` |
| Domain | `myluckywheels.com` (migrated from `bys.beegoo.app`) |
| API container port | `3001` (internal) |
| Web container port | **`3011`** — set via `PORT=3011` in `.env` on the server. Do NOT change to 3000. Port 3000 is already in use on the host. |
| Nginx proxy target (web) | `http://172.20.0.21:3011` |
| Nginx proxy target (api) | `http://172.20.0.20:3001` |
| Nginx config | `/etc/nginx/sites-available/myluckywheels.com` |
| SSL cert | `/etc/letsencrypt/live/myluckywheels.com/` — expires 2027-03-10, auto-renews |
| `.env` location | `/opt/bys/.env` — mounted into API container as volume |
| `PORT` in `.env` | `3011` — this is the web port. The API port is hardcoded to `3001` in `docker-compose.prod.yml` and is NOT affected by `PORT` in `.env`. |
| Admin login | `admin@bys.com` / `admin1234` |
| Email provider | Resend (`smtp.resend.com`) — sender domain must be verified in Resend dashboard |

### Port Rules — NEVER change these without updating nginx
- **Web** listens on `3011` (from `PORT=3011` in `.env`)
- **API** listens on `3001` (hardcoded in `docker-compose.prod.yml` `environment: PORT: 3001`)
- **Port 3000 is taken** on the host — do not assign it to any container

### Docker container IPs (fixed)
| Service  | IP            |
|----------|---------------|
| postgres | 172.20.0.10   |
| redis    | 172.20.0.11   |
| api      | 172.20.0.20   |
| web      | 172.20.0.21   |

---

## Deploy Commands

### Web only (most common)
```bash
cd /opt/bys && git pull origin main && docker compose -f docker-compose.prod.yml build --no-cache web && docker compose -f docker-compose.prod.yml up -d --no-deps web
```

### API only
```bash
cd /opt/bys && git pull origin main && docker compose -f docker-compose.prod.yml build --no-cache api && docker compose -f docker-compose.prod.yml up -d --no-deps api
```

### Both API + Web
```bash
cd /opt/bys && git pull origin main && docker compose -f docker-compose.prod.yml build --no-cache api web && docker compose -f docker-compose.prod.yml up -d
```

### After Prisma schema changes (run after API deploy)
```bash
docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy
```

### Full redeploy with migrations
```bash
cd /opt/bys && git pull origin main && docker compose -f docker-compose.prod.yml build --no-cache api web && docker compose -f docker-compose.prod.yml up -d && docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy
```

### ⭐ Full deploy — pull + build + migrate + restart + status check (use this for most changes)
```bash
cd /opt/bys \
  && git pull origin main \
  && docker compose -f docker-compose.prod.yml build --no-cache api web \
  && docker compose -f docker-compose.prod.yml up -d \
  && docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy \
  && docker compose -f docker-compose.prod.yml ps
```

### One-liner (copy-paste friendly)
```bash
cd /opt/bys && git pull origin main && docker compose -f docker-compose.prod.yml build --no-cache api web && docker compose -f docker-compose.prod.yml up -d && docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy && docker compose -f docker-compose.prod.yml ps
```

---

## Debugging 502 Bad Gateway

```bash
# 1. Check all container states
docker compose -f docker-compose.prod.yml ps

# 2. Check which port web is actually on
docker compose -f docker-compose.prod.yml logs --tail=10 web

# 3. Test web is responding internally
docker compose -f docker-compose.prod.yml exec web wget -qO- http://localhost:3011 | head -5

# 4. Check nginx config points to correct port
cat /etc/nginx/sites-enabled/myluckywheels.com
```

---

## Production Health Checks

Run these to verify the full production stack is healthy:

```bash
# API health (database + redis)
curl -s https://myluckywheels.com/api/health

# Web responding
curl -I https://myluckywheels.com

# www redirects to non-www
curl -I https://www.myluckywheels.com

# HTTP redirects to HTTPS
curl -I http://myluckywheels.com

# SSL cert info
echo | openssl s_client -connect myluckywheels.com:443 2>/dev/null | openssl x509 -noout -subject -dates

# Check env vars loaded inside API container
docker compose -f docker-compose.prod.yml exec api printenv NODE_ENV
docker compose -f docker-compose.prod.yml exec api printenv PAYMENT_PROVIDER
docker compose -f docker-compose.prod.yml exec api printenv ARENA_SANDBOX_SEED_ENABLED
docker compose -f docker-compose.prod.yml exec api printenv JWT_SECRET
docker compose -f docker-compose.prod.yml exec web printenv PORT

# Check all containers running
docker compose -f docker-compose.prod.yml ps
```

**Expected results:**

| Check | Expected |
|-------|----------|
| `/api/health` | `{"status":"ok","info":{"database":{"status":"up"},"redis":{"status":"up"}}}` |
| `curl -I https://myluckywheels.com` | `HTTP/2 200` |
| `curl -I https://www.myluckywheels.com` | `301` → `https://myluckywheels.com` |
| `curl -I http://myluckywheels.com` | `301` → `https://myluckywheels.com` |
| SSL cert subject | `CN=myluckywheels.com` |
| `NODE_ENV` | `production` |
| `PAYMENT_PROVIDER` | `hitpay` |
| `ARENA_SANDBOX_SEED_ENABLED` | `false` |
| `JWT_SECRET` | Long hex string (not the default weak value) |
| `PORT` (web) | `3011` |
| All containers | `Up` / `healthy` |

---

## Seeding the Admin User

```bash
# Run the seed (creates admin@bys.com + a sample raffle)
docker compose -f docker-compose.prod.yml exec api node prisma/seed.js
```

Admin credentials after seed:
- Email: `admin@bys.com`
- Password: `admin1234`

If login still fails with `Invalid credentials` after seeding (existing user with old hash):
```bash
docker compose -f docker-compose.prod.yml exec api node -e "
const {PrismaClient} = require('@prisma/client');
const bcrypt = require('bcryptjs');
const p = new PrismaClient();
bcrypt.hash('admin1234', 10).then(h =>
  p.user.update({where:{email:'admin@bys.com'}, data:{passwordHash:h}})
).then(u => { console.log('Password reset for:', u.email); p.\$disconnect(); });
"
```

---

## JWT Secret Rotation

Generate and apply a new strong JWT secret (invalidates all active sessions):
```bash
# Generate
openssl rand -hex 64

# Apply directly
sed -i "s/JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 64)/" /opt/bys/.env

# Restart API to pick it up
docker compose -f docker-compose.prod.yml up -d --no-deps api

# Verify
docker compose -f docker-compose.prod.yml exec api printenv JWT_SECRET
```

> ⚠️ All logged-in users will be signed out after this. Expected behavior.

---

## Repository Structure

```
bys-raffle/
├── apps/
│   ├── api/          # NestJS REST API (port 3001)
│   │   ├── src/
│   │   │   ├── common/       # PrismaService, RedisService
│   │   │   ├── health/       # GET /api/health
│   │   │   ├── raffle/       # CRUD /api/raffles
│   │   │   ├── ticket/       # /api/tickets
│   │   │   ├── user/         # /api/users
│   │   │   └── draw/         # /api/draws
│   │   └── prisma/
│   │       ├── schema.prisma
│   │       ├── seed.ts       # local dev only
│   │       └── seed.js       # production seed (use this in Docker)
│   └── web/          # Next.js frontend (port 3011 in prod)
│       └── src/
│           ├── app/          # App Router pages
│           └── lib/          # API client
└── packages/
    └── types/        # Shared TypeScript types
```

---

## Quick Start (Local)

### Prerequisites
- Node.js ≥ 20, npm ≥ 10
- Docker & Docker Compose

### Local Development (Docker)

```bash
cp .env.example .env
docker compose up -d
docker compose exec api npx prisma migrate deploy
docker compose exec api npx ts-node prisma/seed.ts
```

Services (local):
- Web: http://localhost:3000
- API: http://localhost:3001/api
- Swagger: http://localhost:3001/api/docs
- Health: http://localhost:3001/api/health

### Local Development (without Docker)

```bash
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

---

## API Endpoints

| Method | Path                        | Description              |
|--------|-----------------------------|--------------------------|
| GET    | /api/health                 | Health check             |
| GET    | /api/raffles                | List all raffles         |
| POST   | /api/raffles                | Create raffle            |
| GET    | /api/raffles/:id            | Get raffle               |
| PATCH  | /api/raffles/:id            | Update raffle            |
| DELETE | /api/raffles/:id            | Delete raffle            |
| POST   | /api/tickets/purchase       | Purchase ticket          |
| GET    | /api/tickets/raffle/:id     | Tickets for raffle       |
| GET    | /api/tickets/user/:id       | Tickets for user         |
| PATCH  | /api/tickets/:id/status     | Update ticket status     |
| GET    | /api/users                  | List users               |
| POST   | /api/users                  | Register user            |
| GET    | /api/users/:id              | Get user                 |
| POST   | /api/draws/:raffleId        | Execute draw             |
| GET    | /api/draws/:raffleId        | Get draw result          |

Full interactive docs at `/api/docs` (Swagger UI).

---

## Environment Variables

See `.env.example` for all required variables.

| Variable | Description | Production value |
|----------|-------------|-----------------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://bys:...@postgres:5432/bys_raffle` |
| `REDIS_HOST` | Redis hostname | `redis` |
| `REDIS_PORT` | Redis port | `6379` |
| `PORT` | **Web** server port | `3011` |
| `NEXT_PUBLIC_API_URL` | API base URL baked into frontend bundle | `https://myluckywheels.com/api` |
| `NODE_ENV` | Environment | `production` |
| `JWT_SECRET` | JWT signing secret | Strong random hex — run `openssl rand -hex 64` |
| `PAYMENT_PROVIDER` | Payment gateway | `hitpay` |
| `ARENA_SANDBOX_SEED_ENABLED` | Allow sandbox seeding | `false` |
| `R2_ENDPOINT` | Cloudflare R2 S3-compatible endpoint | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `R2_BUCKET` | R2 bucket name | `bys-media` |
| `R2_ACCESS_KEY_ID` | R2 API token key ID | — |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret | — |
| `R2_PUBLIC_URL` | Public CDN URL for R2 bucket | `https://pub-xxxx.r2.dev` |
| `SMTP_HOST` | Email provider host | `smtp.resend.com` |
| `SMTP_FROM` | Sender address | `BYS Raffle <no-reply@myluckywheels.com>` |
| `HITPAY_REDIRECT_URL` | Post-payment redirect | `https://myluckywheels.com/dashboard` |
| `HITPAY_WEBHOOK_URL` | HitPay webhook target | `https://myluckywheels.com/api/orders/webhook/hitpay` |
| `VAPID_SUBJECT` | Push notification identity | `mailto:admin@myluckywheels.com` |

---

## Known Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| 502 Bad Gateway | Nginx proxying to wrong container IP/port | Check nginx config — `location /api/` must proxy to `172.20.0.20:3001`, `location /` must proxy to `172.20.0.21:3011` |
| `saveEnv` 500 error | API container can't write to host `.env` | `.env` is volume-mounted into API at `/opt/bys/.env` in `docker-compose.prod.yml` |
| Firebase re-init error | Wrong `App.delete()` method | Use `deleteApp()` from `firebase-admin/app` |
| Web build fails with duplicate declarations | Code accidentally doubled in file | Check for duplicate `const`/`interface` at top of file |
| `raffle is possibly null` TS error | Accessing `raffle.x` before null check | Move property access to after the `if (!raffle)` guard |
| `Invalid credentials` on admin login after fresh deploy | Seed uses `upsert` with `update: {}` — existing user hash not updated | Run: `docker compose -f docker-compose.prod.yml exec api node -e "const {PrismaClient}=require('@prisma/client');const bcrypt=require('bcryptjs');const p=new PrismaClient();bcrypt.hash('admin1234',10).then(h=>p.user.update({where:{email:'admin@bys.com'},data:{passwordHash:h}})).then(u=>{console.log('done',u.email);p.\$disconnect()})"` |
| `Failed to fetch` in browser after domain change | `NEXT_PUBLIC_API_URL` is baked into the Next.js bundle at build time — changing `.env` alone is not enough | Rebuild the web container: `docker compose -f docker-compose.prod.yml build --no-cache web && docker compose -f docker-compose.prod.yml up -d --no-deps web` |
| `Unknown file extension ".ts"` when running seed | API container runs compiled JS, not TypeScript | Use `node prisma/seed.js` instead of `npx ts-node prisma/seed.ts` |
| Certbot fails with `cannot load certificate` | Nginx config already has SSL block referencing cert that doesn't exist yet | Strip nginx config to HTTP-only first, then run certbot, then set final SSL config manually |
| Certbot installs cert but skips `www` block | No `server_name www.<domain>` block in nginx config | Add a separate `server` block for `www` that redirects to non-www, or include both in `server_name` |

---

## Domain Migration — Changing the Production Domain

If you need to move to a new domain, follow these steps in order:

### 1. Update nginx config
```bash
mv /etc/nginx/sites-available/<old-domain> /etc/nginx/sites-available/<new-domain>
mv /etc/nginx/sites-enabled/<old-domain> /etc/nginx/sites-enabled/<new-domain>
ln -sf /etc/nginx/sites-available/<new-domain> /etc/nginx/sites-enabled/<new-domain>
```

Set the nginx config to HTTP-only first (remove any SSL blocks), then:
```bash
nginx -t && systemctl reload nginx
```

### 2. Get SSL cert
```bash
certbot --nginx -d <new-domain> -d www.<new-domain>
```

### 3. Set final nginx config
```nginx
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name <new-domain> www.<new-domain>;

    ssl_certificate /etc/letsencrypt/live/<new-domain>/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/<new-domain>/privkey.pem;

    location /api/ {
        proxy_pass http://172.20.0.20:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://172.20.0.21:3011;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name <new-domain> www.<new-domain>;
    return 301 https://<new-domain>$request_uri;
}
```

```bash
nginx -t && systemctl reload nginx
```

### 4. Update .env on the server
```bash
nano /opt/bys/.env
```

| Variable | Change to |
|----------|-----------|
| `NEXT_PUBLIC_API_URL` | `https://<new-domain>/api` |
| `HITPAY_REDIRECT_URL` | `https://<new-domain>/dashboard` |
| `HITPAY_WEBHOOK_URL` | `https://<new-domain>/api/orders/webhook/hitpay` |
| `SMTP_FROM` | `BYS Raffle <no-reply@<new-domain>>` |
| `VAPID_SUBJECT` | `mailto:admin@<new-domain>` |
| `NODE_ENV` | `production` |
| `PAYMENT_PROVIDER` | `hitpay` |
| `ARENA_SANDBOX_SEED_ENABLED` | `false` |
| `JWT_SECRET` | Run `openssl rand -hex 64` and paste output |

### 5. Rebuild web + restart API (NEXT_PUBLIC_* vars are baked at build time)
```bash
cd /opt/bys && docker compose -f docker-compose.prod.yml build --no-cache web && docker compose -f docker-compose.prod.yml up -d --no-deps web && docker compose -f docker-compose.prod.yml up -d --no-deps api
```

### 6. Point DNS
At your domain registrar, add an A record pointing `<new-domain>` to your VPS IP.

### 7. Verify everything
```bash
curl -s https://<new-domain>/api/health
curl -I https://<new-domain>
curl -I https://www.<new-domain>
curl -I http://<new-domain>
docker compose -f docker-compose.prod.yml exec api printenv NODE_ENV
docker compose -f docker-compose.prod.yml exec api printenv PAYMENT_PROVIDER
```

---

## CI/CD

GitHub Actions runs on every push/PR to `main` and `develop`:
1. Spins up PostgreSQL + Redis services
2. Installs dependencies
3. Generates Prisma client & runs migrations
4. Lints, tests, and builds all packages

---

## Testing

### Run all tests
```bash
npm test
```

### Run API tests only
```bash
cd apps/api && npx jest --verbose
```

### Run web tests only
```bash
cd apps/web && npx jest --verbose
```

### Run the full E2E flow test (buy ticket → draw → winner)
```bash
cd apps/api && npx jest e2e-flow --verbose
```

This runs **48 tests** covering the complete journey:

| Step | Tests | What's covered |
|------|-------|----------------|
| 1 — Auth | 6 | Password strength, email validation, JWT expiry |
| 2 — Reserve Slot | 8 | Grid load, 404, reserve slot, non-ACTIVE blocked, out-of-range, **concurrency race**, RESERVED/MINE visibility |
| 3 — Payment | 5 | Confirm after payment, expired/wrong-user/double-confirm blocked, sweep expired |
| 4 — Draw Gates | 9 | Create event, snapshot SHA-256 hash, tamper detection, witness add/approve, legal auth |
| 5 — Execute Draw | 8 | Each gate blocks individually, all-gates-pass executes + notifies, orphan winner impossible |
| 6 — Publish & Claim | 9 | Publish result, double-publish blocked, public view, winner claim, non-winner blocked, admin approve |
| 7 — Smoke | 3 | State machine order, three-gate logic, hash determinism |

### Run a specific test file
```bash
# API unit tests
cd apps/api && npx jest slot.service --verbose
cd apps/api && npx jest arena.service --verbose
cd apps/api && npx jest order.service --verbose

# Web unit tests
cd apps/web && npx jest slot-grid --verbose
cd apps/web && npx jest arena --verbose
cd apps/web && npx jest order --verbose
cd apps/web && npx jest auth --verbose
cd apps/web && npx jest phase8 --verbose
```

### Run with coverage
```bash
cd apps/api && npx jest --coverage
```

---

## ⚠️ Payment Provider — CRITICAL Production Setting

The API defaults to `PAYMENT_PROVIDER=mock` when the variable is not set.
**Mock mode auto-confirms ALL orders without real payment.**

To enable real HitPay payments on the server, add to `/opt/bys/.env`:

```bash
PAYMENT_PROVIDER=hitpay
HITPAY_API_KEY=your-hitpay-api-key
HITPAY_WEBHOOK_SALT=your-hitpay-webhook-salt
HITPAY_SANDBOX=false
HITPAY_REDIRECT_URL=https://myluckywheels.com/dashboard/tickets?payment=success
HITPAY_WEBHOOK_URL=https://myluckywheels.com/api/orders/webhook
```

Then redeploy the API:
```bash
cd /opt/bys && docker compose -f docker-compose.prod.yml build --no-cache api && docker compose -f docker-compose.prod.yml up -d --no-deps api
```

### How the payment flow works

```
User selects slots → clicks Pay
  → API creates PENDING orders
  → HitPay payment request created → user redirected to HitPay checkout
  → User pays on HitPay
  → HitPay fires webhook to /api/orders/webhook
  → API verifies HMAC signature
  → Orders marked PAID, tickets created, slots confirmed
  → User redirected to /dashboard/tickets?payment=success

If user abandons payment:
  → Orders stay PENDING
  → After 10 minutes, reconciliation cron marks them FAILED
  → Slot reservation expires and is released back to the pool
  → Other buyers can now take those slots
```

---

## Phase Roadmap

- **Phase 1** ✅ — Monorepo, Next.js, NestJS, PostgreSQL, Prisma, Redis, Docker, CI
- **Phase 2** — Authentication (JWT), payment integration, admin dashboard
- **Phase 3** — Real-time updates (WebSockets), notifications, analytics

---

## Draw Arena — How It Works

### Full Flow: Ticket Purchase → Live Draw → Winner

```
User buys ticket
  → SlotReservation created (Redis TTL hold)
  → Order created (PENDING)
  → Payment webhook fires
  → Ticket created (status=PAID, userId=buyer, ticketNumber=slot)

Admin creates DrawEvent linked to raffle
  → Takes snapshot (SHA-256 hash of all PAID ticket IDs)
  → Adds + approves witness
  → Records legal authorization (legalAuthRef)
  → Clicks "Go Live" → DrawEvent.status = LIVE

Live Draw (per prize, in order):
  → Admin starts scramble (scrambleStartedAt + scrambleDurationSec saved to DB)
  → Public screen scrambles random numbers from the full ticket pool range
  → Admin clicks "Pick a Ticket" → system picks a random PAID ticket from DB
  → Public screen shows ✋ Ticket Picked with hidden #?????
  → Admin clicks "Reveal" → winner name + ticket number shown publicly
  → Repeat for each prize

Admin clicks "Finalize & Close Raffle"
  → Draw record created (grand prize pick = canonical winner)
  → Raffle status → COMPLETED
  → All revealed winners notified via in-app notification
```

### Three Gates — Draw Cannot Start Without All Three

| Gate | What it requires | Why |
|------|-----------------|-----|
| Snapshot | At least 1 PAID ticket exists | Proves the pool was locked before draw |
| Witness | At least 1 APPROVED witness | Independent oversight |
| Legal Auth | `legalAuthRef` recorded | Compliance reference |

All three must be satisfied before "Go Live" is allowed.

### ❓ Can a Winning Ticket Have No Owner?

**No. This is structurally impossible.** Here is why:

1. **Unsold ticket numbers do not exist in the database.** The `tickets` table only contains rows for tickets that were actually purchased and paid. Ticket numbers 1–15,000 are not pre-created — a row is only inserted when a user completes payment.

2. **`pickPrize()` queries only `status: 'PAID'` tickets.** The draw never touches unsold slots:
   ```ts
   // arena.service.ts — pickPrize()
   const tickets = await this.prisma.ticket.findMany({
     where: { raffleId: ev.raffleId, status: 'PAID', id: { notIn: pickedTicketIds } },
     include: { user: { select: { name: true } } },
   });
   ```

3. **`userId` is non-nullable in the schema.** Every `Ticket` row is required to have an owner:
   ```prisma
   model Ticket {
     userId  String   // NOT nullable — enforced at DB level
     user    User     @relation(...)
   }
   ```

4. **The scramble grid is visual only.** The numbers shown scrambling on the public screen (e.g. `08432`, `01205`) are randomly generated for display purposes only. They are not DB records. The actual pick comes from the real PAID ticket pool.

5. **Empty pool is blocked.** If somehow no PAID tickets exist, `pickPrize()` throws `400 No eligible tickets remaining` and the draw cannot proceed.

**Guarantee chain:**

| Step | Guard |
|------|-------|
| Snapshot | Requires ≥1 PAID ticket to exist |
| Go Live | Requires snapshot to exist |
| Pick Prize | Queries only PAID tickets with non-null `userId` |
| DB schema | `Ticket.userId` is non-nullable — every ticket has an owner |
| Empty pool | Throws `400` before any pick is made |

So the answer is: **every ticket that can possibly be picked already belongs to a real paying user. No orphan winners.**

### Sandbox vs Reality

Sandbox seeding is disabled in production and requires `NODE_ENV=development` or `test`, `PAYMENT_PROVIDER=mock` (or unset), and `ARENA_SANDBOX_SEED_ENABLED=true`. Only enable it against a dedicated development or test database: sandbox raffles and tickets use the normal tables and can appear in public listings. Each seed creates a new raffle atomically and preserves all existing data; it does not clean up earlier sandbox records.

| Aspect | Sandbox (`[SANDBOX] Demo Draw`) | Reality |
|--------|--------------------------------|----------|
| Tickets | 20 fake PAID tickets created under admin user | Real users buy via slot grid + payment |
| Ticket numbers | 1–20 (sequential) | 1–maxTickets (user-chosen slots) |
| Scramble grid | Random numbers from 1–50 range | Random numbers from 1–maxTickets range |
| Winner name | Admin user's name | Real buyer's registered name |
| Notification | Sent to admin user | Sent to real winner's account |
| All 3 gates | Pre-satisfied automatically | Must be completed manually by admin |
| Draw flow | Identical — same `pickPrize()` / `revealPrize()` / `executeDraw()` code path | Same |

The sandbox uses the exact same service methods as a real draw. The only difference is the tickets are seeded rather than purchased.
