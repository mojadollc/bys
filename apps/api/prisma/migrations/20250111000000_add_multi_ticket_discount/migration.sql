CREATE TYPE "DiscountType" AS ENUM ('FIXED', 'PERCENT');

CREATE TABLE "multi_ticket_discounts" (
  "id"            TEXT NOT NULL,
  "raffleId"      TEXT,
  "minTickets"    INTEGER NOT NULL,
  "discountType"  "DiscountType" NOT NULL,
  "discountValue" DECIMAL(10,2) NOT NULL,
  "label"         TEXT NOT NULL DEFAULT '',
  "isActive"      BOOLEAN NOT NULL DEFAULT true,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL,

  CONSTRAINT "multi_ticket_discounts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "multi_ticket_discounts_isActive_idx" ON "multi_ticket_discounts"("isActive");
CREATE INDEX "multi_ticket_discounts_raffleId_idx" ON "multi_ticket_discounts"("raffleId");

ALTER TABLE "multi_ticket_discounts"
  ADD CONSTRAINT "multi_ticket_discounts_raffleId_fkey"
  FOREIGN KEY ("raffleId") REFERENCES "raffles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
