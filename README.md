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

## Phase Roadmap

- **Phase 1** ✅ — Monorepo, Next.js, NestJS, PostgreSQL, Prisma, Redis, Docker, CI
- **Phase 2** — Authentication (JWT), payment integration, admin dashboard
- **Phase 3** — Real-time updates (WebSockets), notifications, analytics
