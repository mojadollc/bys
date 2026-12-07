ALTER TABLE "live_draw_picks" ADD COLUMN "idempotencyKey" TEXT;
ALTER TABLE "live_draw_picks" ADD COLUMN "shuffledTicketIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "live_draw_picks" ADD COLUMN "shuffleHash" TEXT;
ALTER TABLE "live_draw_picks" ADD COLUMN "eligibleCount" INTEGER;

CREATE UNIQUE INDEX "live_draw_picks_idempotencyKey_key" ON "live_draw_picks"("idempotencyKey");
