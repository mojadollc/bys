-- CreateEnum
CREATE TYPE "VisitorEventType" AS ENUM ('PAGE_VIEW', 'RAFFLE_VIEW', 'SLOT_CHECKED', 'SLOT_SELECTED', 'CHECKOUT_STARTED', 'CHECKOUT_ABANDONED', 'PURCHASE_COMPLETED', 'LEAD_CAPTURED');

-- CreateTable
CREATE TABLE "visitor_sessions" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "userId" TEXT,
    "ip" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "referrer" TEXT NOT NULL DEFAULT '',
    "utmSource" TEXT NOT NULL DEFAULT '',
    "utmMedium" TEXT NOT NULL DEFAULT '',
    "utmCampaign" TEXT NOT NULL DEFAULT '',
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visitor_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visitor_events" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "type" "VisitorEventType" NOT NULL,
    "raffleId" TEXT,
    "raffleTitle" TEXT,
    "slotNumbers" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visitor_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_leads" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "raffleId" TEXT,
    "raffleTitle" TEXT,
    "slotNumbers" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'lead_form',
    "convertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_leads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "visitor_sessions_visitorId_idx" ON "visitor_sessions"("visitorId");
CREATE INDEX "visitor_sessions_userId_idx" ON "visitor_sessions"("userId");
CREATE INDEX "visitor_sessions_createdAt_idx" ON "visitor_sessions"("createdAt");
CREATE INDEX "visitor_events_sessionId_idx" ON "visitor_events"("sessionId");
CREATE INDEX "visitor_events_type_idx" ON "visitor_events"("type");
CREATE INDEX "visitor_events_raffleId_idx" ON "visitor_events"("raffleId");
CREATE INDEX "visitor_events_createdAt_idx" ON "visitor_events"("createdAt");
CREATE INDEX "customer_leads_sessionId_idx" ON "customer_leads"("sessionId");
CREATE INDEX "customer_leads_raffleId_idx" ON "customer_leads"("raffleId");
CREATE INDEX "customer_leads_email_idx" ON "customer_leads"("email");
CREATE INDEX "customer_leads_phone_idx" ON "customer_leads"("phone");
CREATE INDEX "customer_leads_createdAt_idx" ON "customer_leads"("createdAt");

-- AddForeignKey
ALTER TABLE "visitor_events" ADD CONSTRAINT "visitor_events_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "visitor_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_leads" ADD CONSTRAINT "customer_leads_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "visitor_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
