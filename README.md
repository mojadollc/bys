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
| API container port | `3001` (internal) |
| Web container port | **`3011`** — set via `PORT=3011` in `.env` on the server. Do NOT change to 3000. Port 3000 is already in use on the host. |
| Nginx proxy target | `http://172.20.0.21:3011` (web container IP + port) |
| `.env` location | `/opt/bys/.env` — mounted into API container as volume |
| `PORT` in `.env` | `3011` — this is the web port. The API port is hardcoded to `3001` in `docker-compose.prod.yml` and is NOT affected by `PORT` in `.env`. |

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
cat /etc/nginx/sites-enabled/bys
```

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
│   │       └── seed.ts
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

| Variable              | Description                    | Default                          |
|-----------------------|--------------------------------|----------------------------------|
| DATABASE_URL          | PostgreSQL connection string   | postgresql://bys:...@localhost   |
| REDIS_HOST            | Redis hostname                 | localhost                        |
| REDIS_PORT            | Redis port                     | 6379                             |
| PORT                  | **Web** server port in prod    | **3011** (3000 is taken on host) |
| NEXT_PUBLIC_API_URL   | API base URL for frontend      | http://localhost:3001/api        |

---

## Known Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| 502 Bad Gateway | Nginx proxying to wrong port | Nginx config `/etc/nginx/sites-enabled/bys.beegoo.app` must have `proxy_pass http://172.20.0.21:3011` — fix with: `sed -i 's/172.20.0.21:3000/172.20.0.21:3011/g' /etc/nginx/sites-enabled/bys.beegoo.app && nginx -t && systemctl reload nginx` |
| `saveEnv` 500 error | API container can't write to host `.env` | `.env` is volume-mounted into API at `/opt/bys/.env` in `docker-compose.prod.yml` |
| Firebase re-init error | Wrong `App.delete()` method | Use `deleteApp()` from `firebase-admin/app` |
| Web build fails with duplicate declarations | Code accidentally doubled in file | Check for duplicate `const`/`interface` at top of file |
| `raffle is possibly null` TS error | Accessing `raffle.x` before null check | Move property access to after the `if (!raffle)` guard |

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
HITPAY_REDIRECT_URL=https://bys.beegoo.app/dashboard/tickets?payment=success
HITPAY_WEBHOOK_URL=https://bys.beegoo.app/api/orders/webhook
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
