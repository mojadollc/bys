-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');
CREATE TYPE "EventCategory" AS ENUM ('SHOWCASE', 'DRAW', 'VIP', 'COMMUNITY', 'OTHER');

-- AlterEnum (safe for both fresh and pre-existing DBs)
DO $$ BEGIN ALTER TYPE "AuditAction" ADD VALUE 'EVENT_CREATED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "AuditAction" ADD VALUE 'EVENT_UPDATED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "AuditAction" ADD VALUE 'EVENT_DELETED'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateTable
CREATE TABLE "site_events" (
    "id"              TEXT NOT NULL,
    "title"           TEXT NOT NULL,
    "description"     TEXT NOT NULL,
    "category"        "EventCategory" NOT NULL DEFAULT 'OTHER',
    "status"          "EventStatus"   NOT NULL DEFAULT 'DRAFT',
    "isFeatured"      BOOLEAN NOT NULL DEFAULT false,
    "imageUrl"        TEXT NOT NULL DEFAULT '',
    "location"        TEXT NOT NULL,
    "address"         TEXT NOT NULL DEFAULT '',
    "date"            TIMESTAMP(3) NOT NULL,
    "time"            TEXT NOT NULL DEFAULT '',
    "registrationUrl" TEXT NOT NULL DEFAULT '',
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "site_events_status_idx" ON "site_events"("status");
CREATE INDEX "site_events_date_idx"   ON "site_events"("date");
