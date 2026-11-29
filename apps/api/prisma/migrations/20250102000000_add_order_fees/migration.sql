-- Add fee columns to orders table for payment provider fee pass-through
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "feePercent" DECIMAL(5,4) NOT NULL DEFAULT 0;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "feeCents" INTEGER NOT NULL DEFAULT 0;
