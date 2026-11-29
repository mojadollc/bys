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
│   └── web/          # Next.js frontend (port 3000)
│       └── src/
│           ├── app/          # App Router pages
│           └── lib/          # API client
└── packages/
    └── types/        # Shared TypeScript types
```

## Quick Start

### Prerequisites
- Node.js ≥ 20, npm ≥ 10
- Docker & Docker Compose

### Local Development (Docker)

```bash
# Copy env
cp .env.example .env

# Start all services
docker compose up -d

# Run migrations + seed
docker compose exec api npx prisma migrate deploy
docker compose exec api npx ts-node prisma/seed.ts
```

Services:
- Web: http://localhost:3000
- API: http://localhost:3001/api
- Swagger: http://localhost:3001/api/docs
- Health: http://localhost:3001/api/health

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run migrations (requires running postgres)
npm run db:migrate

# Start dev servers
npm run dev
```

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

## Testing

```bash
# Run all tests
npm run test

# With coverage
cd apps/api && npm run test:cov
```

## Environment Variables

See `.env.example` for all required variables.

| Variable              | Description                    | Default                          |
|-----------------------|--------------------------------|----------------------------------|
| DATABASE_URL          | PostgreSQL connection string   | postgresql://bys:...@localhost   |
| REDIS_HOST            | Redis hostname                 | localhost                        |
| REDIS_PORT            | Redis port                     | 6379                             |
| PORT                  | API server port                | 3001                             |
| NEXT_PUBLIC_API_URL   | API base URL for frontend      | http://localhost:3001/api        |

## CI/CD

GitHub Actions runs on every push/PR to `main` and `develop`:
1. Spins up PostgreSQL + Redis services
2. Installs dependencies
3. Generates Prisma client & runs migrations
4. Lints, tests, and builds all packages

## Phase Roadmap

- **Phase 1** ✅ — Monorepo, Next.js, NestJS, PostgreSQL, Prisma, Redis, Docker, CI
- **Phase 2** — Authentication (JWT), payment integration, admin dashboard
- **Phase 3** — Real-time updates (WebSockets), notifications, analytics
