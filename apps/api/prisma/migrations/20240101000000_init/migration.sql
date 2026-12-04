-- Full baseline schema. Previously empty because the DB was pre-existing.
-- Now populated so CI (fresh DB) can apply all migrations in order.

-- ─── Enums ────────────────────────────────────────────────────────────────────

CREATE TYPE "UserRole" AS ENUM ('USER', 'SUB_ADMIN', 'ADMIN');
CREATE TYPE "RaffleStatus" AS ENUM ('DRAFT', 'ACTIVE', 'DRAWING', 'COMPLETED', 'CANCELLED');
CREATE TYPE "TicketStatus" AS ENUM ('RESERVED', 'PAID', 'CANCELLED');
CREATE TYPE "NotificationType" AS ENUM ('TICKET_PURCHASED', 'DRAW_RESULT', 'RAFFLE_REMINDER', 'REFERRAL_JOINED', 'REWARD_EARNED', 'ACCOUNT_VERIFIED', 'PASSWORD_CHANGED', 'SYSTEM');
CREATE TYPE "RewardType" AS ENUM ('REFERRAL_BONUS', 'PURCHASE_BONUS', 'WELCOME_BONUS', 'PROMO', 'ADMIN_CREDIT', 'ADMIN_DEBIT');
CREATE TYPE "AuditAction" AS ENUM (
  'USER_ROLE_CHANGED', 'USER_BANNED', 'USER_UNBANNED',
  'RAFFLE_CREATED', 'RAFFLE_UPDATED', 'RAFFLE_DELETED',
  'VEHICLE_CREATED', 'VEHICLE_UPDATED', 'VEHICLE_DELETED',
  'CAMPAIGN_CREATED', 'CAMPAIGN_UPDATED', 'CAMPAIGN_DELETED',
  'ORDER_REFUNDED', 'REWARD_CREDITED', 'REWARD_DEBITED',
  'FRAUD_FLAG_CREATED', 'FRAUD_FLAG_RESOLVED',
  'DRAW_EVENT_CREATED', 'DRAW_EVENT_UPDATED', 'DRAW_AUTHORIZED',
  'DRAW_SNAPSHOT_TAKEN', 'DRAW_EXECUTED', 'DRAW_RESULT_PUBLISHED',
  'DRAW_WINNER_VERIFIED', 'DRAW_CLAIM_SUBMITTED'
);
CREATE TYPE "DrawEventStatus" AS ENUM ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED');
CREATE TYPE "WitnessStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');
CREATE TYPE "DrawVerificationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED', 'DISPUTED');
CREATE TYPE "ClaimStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');
CREATE TYPE "SlotState" AS ENUM ('AVAILABLE', 'RESERVED', 'CONFIRMED', 'EXPIRED');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');
CREATE TYPE "VehicleCondition" AS ENUM ('NEW', 'USED', 'CERTIFIED');
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ENDED');
CREATE TYPE "FraudFlagStatus" AS ENUM ('OPEN', 'REVIEWED', 'DISMISSED');

-- ─── Users ────────────────────────────────────────────────────────────────────

CREATE TABLE "users" (
  "id"                  TEXT NOT NULL,
  "email"               TEXT NOT NULL,
  "name"                TEXT NOT NULL,
  "passwordHash"        TEXT NOT NULL,
  "role"                "UserRole" NOT NULL DEFAULT 'USER',
  "phone"               TEXT,
  "avatarUrl"           TEXT,
  "isEmailVerified"     BOOLEAN NOT NULL DEFAULT false,
  "isTwoFactorEnabled"  BOOLEAN NOT NULL DEFAULT false,
  "twoFactorSecret"     TEXT,
  "referralCode"        TEXT NOT NULL,
  "rewardPoints"        INTEGER NOT NULL DEFAULT 0,
  "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"           TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key"        ON "users"("email");
CREATE UNIQUE INDEX "users_referralCode_key" ON "users"("referralCode");

-- ─── Auth ─────────────────────────────────────────────────────────────────────

CREATE TABLE "refresh_tokens" (
  "id"        TEXT NOT NULL,
  "token"     TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "refresh_tokens"("token");
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;

CREATE TABLE "email_verifications" (
  "id"        TEXT NOT NULL,
  "email"     TEXT NOT NULL,
  "token"     TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_verifications_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "email_verifications_token_key" ON "email_verifications"("token");

CREATE TABLE "password_resets" (
  "id"        TEXT NOT NULL,
  "email"     TEXT NOT NULL,
  "token"     TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "used"      BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "password_resets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "password_resets_token_key" ON "password_resets"("token");

-- ─── Raffles ──────────────────────────────────────────────────────────────────

CREATE TABLE "raffles" (
  "id"               TEXT NOT NULL,
  "title"            TEXT NOT NULL,
  "description"      TEXT NOT NULL,
  "prizeDescription" TEXT NOT NULL,
  "ticketPrice"      DECIMAL(10,2) NOT NULL,
  "maxTickets"       INTEGER NOT NULL,
  "soldTickets"      INTEGER NOT NULL DEFAULT 0,
  "status"           "RaffleStatus" NOT NULL DEFAULT 'DRAFT',
  "drawDate"         TIMESTAMP(3) NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL,
  CONSTRAINT "raffles_pkey" PRIMARY KEY ("id")
);

-- ─── Tickets ──────────────────────────────────────────────────────────────────

CREATE TABLE "tickets" (
  "id"           TEXT NOT NULL,
  "ticketNumber" INTEGER NOT NULL,
  "raffleId"     TEXT NOT NULL,
  "userId"       TEXT NOT NULL,
  "status"       "TicketStatus" NOT NULL DEFAULT 'RESERVED',
  "purchasedAt"  TIMESTAMP(3),
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tickets_raffleId_ticketNumber_key" ON "tickets"("raffleId", "ticketNumber");
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_raffleId_fkey" FOREIGN KEY ("raffleId") REFERENCES "raffles"("id");
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_userId_fkey"   FOREIGN KEY ("userId")   REFERENCES "users"("id");

-- ─── Slot Reservations ────────────────────────────────────────────────────────

CREATE TABLE "slot_reservations" (
  "id"           TEXT NOT NULL,
  "raffleId"     TEXT NOT NULL,
  "slotNumber"   INTEGER NOT NULL,
  "userId"       TEXT NOT NULL,
  "state"        "SlotState" NOT NULL DEFAULT 'RESERVED',
  "buyerInitial" TEXT NOT NULL,
  "expiresAt"    TIMESTAMP(3) NOT NULL,
  "confirmedAt"  TIMESTAMP(3),
  "releasedAt"   TIMESTAMP(3),
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "slot_reservations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "slot_reservations_raffleId_slotNumber_key" ON "slot_reservations"("raffleId", "slotNumber");
CREATE INDEX "slot_reservations_raffleId_idx"  ON "slot_reservations"("raffleId");
CREATE INDEX "slot_reservations_expiresAt_idx" ON "slot_reservations"("expiresAt");
ALTER TABLE "slot_reservations" ADD CONSTRAINT "slot_reservations_raffleId_fkey" FOREIGN KEY ("raffleId") REFERENCES "raffles"("id");
ALTER TABLE "slot_reservations" ADD CONSTRAINT "slot_reservations_userId_fkey"   FOREIGN KEY ("userId")   REFERENCES "users"("id") ON DELETE CASCADE;

-- ─── Orders ───────────────────────────────────────────────────────────────────

CREATE TABLE "orders" (
  "id"              TEXT NOT NULL,
  "userId"          TEXT NOT NULL,
  "raffleId"        TEXT NOT NULL,
  "slotNumber"      INTEGER NOT NULL,
  "amountCents"     INTEGER NOT NULL,
  "currency"        TEXT NOT NULL DEFAULT 'PHP',
  "status"          "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "idempotencyKey"  TEXT NOT NULL,
  "providerOrderId" TEXT,
  "paidAt"          TIMESTAMP(3),
  "cancelledAt"     TIMESTAMP(3),
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL,
  CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "orders_idempotencyKey_key" ON "orders"("idempotencyKey");
CREATE INDEX "orders_userId_idx"   ON "orders"("userId");
CREATE INDEX "orders_raffleId_idx" ON "orders"("raffleId");
CREATE INDEX "orders_status_idx"   ON "orders"("status");
ALTER TABLE "orders" ADD CONSTRAINT "orders_userId_fkey"   FOREIGN KEY ("userId")   REFERENCES "users"("id");
ALTER TABLE "orders" ADD CONSTRAINT "orders_raffleId_fkey" FOREIGN KEY ("raffleId") REFERENCES "raffles"("id");

CREATE TABLE "payment_attempts" (
  "id"            TEXT NOT NULL,
  "orderId"       TEXT NOT NULL,
  "providerRef"   TEXT,
  "status"        "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "amountCents"   INTEGER NOT NULL,
  "rawWebhook"    JSONB,
  "failureReason" TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_attempts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "payment_attempts_orderId_idx" ON "payment_attempts"("orderId");
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id");

CREATE TABLE "refunds" (
  "id"          TEXT NOT NULL,
  "orderId"     TEXT NOT NULL,
  "amountCents" INTEGER NOT NULL,
  "reason"      TEXT NOT NULL,
  "status"      "RefundStatus" NOT NULL DEFAULT 'PENDING',
  "providerRef" TEXT,
  "processedAt" TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "refunds_orderId_idx" ON "refunds"("orderId");
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id");

-- ─── Notifications ────────────────────────────────────────────────────────────

CREATE TABLE "notifications" (
  "id"        TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "type"      "NotificationType" NOT NULL,
  "title"     TEXT NOT NULL,
  "body"      TEXT NOT NULL,
  "isRead"    BOOLEAN NOT NULL DEFAULT false,
  "metadata"  JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;

-- ─── Referrals ────────────────────────────────────────────────────────────────

CREATE TABLE "referrals" (
  "id"          TEXT NOT NULL,
  "referrerId"  TEXT NOT NULL,
  "referredId"  TEXT NOT NULL,
  "rewardGiven" BOOLEAN NOT NULL DEFAULT false,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "referrals_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "referrals_referredId_key" ON "referrals"("referredId");
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "users"("id");
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referredId_fkey" FOREIGN KEY ("referredId") REFERENCES "users"("id");

-- ─── Rewards ─────────────────────────────────────────────────────────────────

CREATE TABLE "rewards" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "type"        "RewardType" NOT NULL,
  "points"      INTEGER NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "rewards_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "rewards" ADD CONSTRAINT "rewards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;

-- ─── Referral Links ───────────────────────────────────────────────────────────

CREATE TABLE "referral_links" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "slug"        TEXT NOT NULL,
  "clicks"      INTEGER NOT NULL DEFAULT 0,
  "conversions" INTEGER NOT NULL DEFAULT 0,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "referral_links_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "referral_links_slug_key" ON "referral_links"("slug");
CREATE INDEX "referral_links_userId_idx" ON "referral_links"("userId");
ALTER TABLE "referral_links" ADD CONSTRAINT "referral_links_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;

-- ─── Fraud Flags ──────────────────────────────────────────────────────────────

CREATE TABLE "fraud_flags" (
  "id"         TEXT NOT NULL,
  "userId"     TEXT NOT NULL,
  "orderId"    TEXT,
  "reason"     TEXT NOT NULL,
  "status"     "FraudFlagStatus" NOT NULL DEFAULT 'OPEN',
  "reviewedBy" TEXT,
  "reviewNote" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fraud_flags_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "fraud_flags_status_idx" ON "fraud_flags"("status");
CREATE INDEX "fraud_flags_userId_idx" ON "fraud_flags"("userId");
ALTER TABLE "fraud_flags" ADD CONSTRAINT "fraud_flags_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id");

-- ─── Audit Logs ───────────────────────────────────────────────────────────────

CREATE TABLE "audit_logs" (
  "id"         TEXT NOT NULL,
  "adminId"    TEXT NOT NULL,
  "action"     "AuditAction" NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId"   TEXT NOT NULL,
  "before"     JSONB,
  "after"      JSONB,
  "ipAddress"  TEXT,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_adminId_idx"            ON "audit_logs"("adminId");
CREATE INDEX "audit_logs_targetType_targetId_idx" ON "audit_logs"("targetType", "targetId");
CREATE INDEX "audit_logs_createdAt_idx"           ON "audit_logs"("createdAt");
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users"("id");

-- ─── Push Subscriptions ───────────────────────────────────────────────────────

CREATE TABLE "push_subscriptions" (
  "id"        TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "endpoint"  TEXT NOT NULL,
  "p256dh"    TEXT NOT NULL,
  "auth"      TEXT NOT NULL,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");
CREATE INDEX "push_subscriptions_userId_idx" ON "push_subscriptions"("userId");
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;

-- ─── Sub-Admin Permissions ────────────────────────────────────────────────────

CREATE TABLE "sub_admin_permissions" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "grantedById" TEXT NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "sub_admin_permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "sub_admin_permissions_userId_key" ON "sub_admin_permissions"("userId");
ALTER TABLE "sub_admin_permissions" ADD CONSTRAINT "sub_admin_permissions_userId_fkey"      FOREIGN KEY ("userId")      REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "sub_admin_permissions" ADD CONSTRAINT "sub_admin_permissions_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "users"("id");

-- ─── Draw Arena ───────────────────────────────────────────────────────────────

CREATE TABLE "draw_events" (
  "id"            TEXT NOT NULL,
  "raffleId"      TEXT NOT NULL,
  "title"         TEXT NOT NULL,
  "description"   TEXT NOT NULL DEFAULT '',
  "youtubeVideoId" TEXT,
  "scheduledAt"   TIMESTAMP(3) NOT NULL,
  "status"        "DrawEventStatus" NOT NULL DEFAULT 'SCHEDULED',
  "liveStartedAt" TIMESTAMP(3),
  "completedAt"   TIMESTAMP(3),
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL,
  CONSTRAINT "draw_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "draw_events_raffleId_key" ON "draw_events"("raffleId");
CREATE INDEX "draw_events_status_idx"      ON "draw_events"("status");
CREATE INDEX "draw_events_scheduledAt_idx" ON "draw_events"("scheduledAt");
ALTER TABLE "draw_events" ADD CONSTRAINT "draw_events_raffleId_fkey" FOREIGN KEY ("raffleId") REFERENCES "raffles"("id");

CREATE TABLE "draw_snapshots" (
  "id"               TEXT NOT NULL,
  "drawEventId"      TEXT NOT NULL,
  "raffleId"         TEXT NOT NULL,
  "ticketCount"      INTEGER NOT NULL,
  "participantCount" INTEGER NOT NULL,
  "ticketPoolHash"   TEXT NOT NULL,
  "takenById"        TEXT NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "draw_snapshots_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "draw_snapshots_drawEventId_idx" ON "draw_snapshots"("drawEventId");
ALTER TABLE "draw_snapshots" ADD CONSTRAINT "draw_snapshots_drawEventId_fkey" FOREIGN KEY ("drawEventId") REFERENCES "draw_events"("id");

CREATE TABLE "witness_approvals" (
  "id"            TEXT NOT NULL,
  "drawEventId"   TEXT NOT NULL,
  "witnessName"   TEXT NOT NULL,
  "witnessRole"   TEXT NOT NULL,
  "signatureHash" TEXT NOT NULL,
  "status"        "WitnessStatus" NOT NULL DEFAULT 'PENDING',
  "approvedAt"    TIMESTAMP(3),
  "notes"         TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "witness_approvals_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "witness_approvals_drawEventId_idx" ON "witness_approvals"("drawEventId");
ALTER TABLE "witness_approvals" ADD CONSTRAINT "witness_approvals_drawEventId_fkey" FOREIGN KEY ("drawEventId") REFERENCES "draw_events"("id");

CREATE TABLE "draw_mechanics" (
  "id"           TEXT NOT NULL,
  "drawEventId"  TEXT NOT NULL,
  "legalAuthRef" TEXT NOT NULL,
  "mechanicDesc" TEXT NOT NULL,
  "approvedById" TEXT NOT NULL,
  "approvedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "draw_mechanics_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "draw_mechanics_drawEventId_key" ON "draw_mechanics"("drawEventId");
ALTER TABLE "draw_mechanics" ADD CONSTRAINT "draw_mechanics_drawEventId_fkey" FOREIGN KEY ("drawEventId") REFERENCES "draw_events"("id");

CREATE TABLE "draws" (
  "id"                 TEXT NOT NULL,
  "raffleId"           TEXT NOT NULL,
  "winningTicketId"    TEXT NOT NULL,
  "winnerId"           TEXT NOT NULL,
  "drawnAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "drawEventId"        TEXT,
  "snapshotId"         TEXT,
  "mechanicRef"        TEXT,
  "resultPublishedAt"  TIMESTAMP(3),
  "verificationStatus" "DrawVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  CONSTRAINT "draws_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "draws_raffleId_key"        ON "draws"("raffleId");
CREATE UNIQUE INDEX "draws_winningTicketId_key"  ON "draws"("winningTicketId");
CREATE UNIQUE INDEX "draws_drawEventId_key"      ON "draws"("drawEventId");
ALTER TABLE "draws" ADD CONSTRAINT "draws_raffleId_fkey"        FOREIGN KEY ("raffleId")        REFERENCES "raffles"("id");
ALTER TABLE "draws" ADD CONSTRAINT "draws_winningTicketId_fkey" FOREIGN KEY ("winningTicketId") REFERENCES "tickets"("id");

CREATE TABLE "winner_claims" (
  "id"           TEXT NOT NULL,
  "drawId"       TEXT NOT NULL,
  "userId"       TEXT NOT NULL,
  "fullName"     TEXT NOT NULL,
  "contactEmail" TEXT NOT NULL,
  "contactPhone" TEXT NOT NULL,
  "idDocRef"     TEXT NOT NULL,
  "notes"        TEXT,
  "status"       "ClaimStatus" NOT NULL DEFAULT 'PENDING',
  "reviewedBy"   TEXT,
  "reviewedAt"   TIMESTAMP(3),
  "reviewNote"   TEXT,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL,
  CONSTRAINT "winner_claims_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "winner_claims_drawId_key" ON "winner_claims"("drawId");
CREATE INDEX "winner_claims_status_idx" ON "winner_claims"("status");
ALTER TABLE "winner_claims" ADD CONSTRAINT "winner_claims_drawId_fkey" FOREIGN KEY ("drawId") REFERENCES "draws"("id");

-- ─── Vehicles ─────────────────────────────────────────────────────────────────

CREATE TABLE "vehicles" (
  "id"          TEXT NOT NULL,
  "make"        TEXT NOT NULL,
  "model"       TEXT NOT NULL,
  "year"        INTEGER NOT NULL,
  "trim"        TEXT NOT NULL,
  "condition"   "VehicleCondition" NOT NULL DEFAULT 'NEW',
  "priceCents"  INTEGER NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrls"   TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "features"    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "isActive"    BOOLEAN NOT NULL DEFAULT true,
  "raffleId"    TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "vehicles_isActive_idx" ON "vehicles"("isActive");
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_raffleId_fkey" FOREIGN KEY ("raffleId") REFERENCES "raffles"("id");

-- ─── Campaigns ────────────────────────────────────────────────────────────────

CREATE TABLE "campaigns" (
  "id"          TEXT NOT NULL,
  "title"       TEXT NOT NULL,
  "subtitle"    TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrl"    TEXT NOT NULL,
  "ctaLabel"    TEXT NOT NULL,
  "ctaHref"     TEXT NOT NULL,
  "status"      "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
  "endsAt"      TIMESTAMP(3),
  "badge"       TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "campaigns_status_idx" ON "campaigns"("status");
