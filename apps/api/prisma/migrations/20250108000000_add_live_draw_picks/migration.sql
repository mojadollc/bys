CREATE TABLE "live_draw_picks" (
    "id" TEXT NOT NULL,
    "drawEventId" TEXT NOT NULL,
    "prizeIndex" INTEGER NOT NULL,
    "prizeLabel" TEXT NOT NULL,
    "winningTicketId" TEXT,
    "winnerId" TEXT,
    "ticketNumber" INTEGER,
    "winnerName" TEXT,
    "isRevealed" BOOLEAN NOT NULL DEFAULT false,
    "pickedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revealedAt" TIMESTAMP(3),

    CONSTRAINT "live_draw_picks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "live_draw_picks_drawEventId_prizeIndex_key" ON "live_draw_picks"("drawEventId", "prizeIndex");

ALTER TABLE "live_draw_picks" ADD CONSTRAINT "live_draw_picks_drawEventId_fkey" FOREIGN KEY ("drawEventId") REFERENCES "draw_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
