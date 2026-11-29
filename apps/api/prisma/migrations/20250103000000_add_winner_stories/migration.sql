CREATE TABLE "winner_stories" (
    "id"          TEXT NOT NULL,
    "winnerName"  TEXT NOT NULL,
    "carName"     TEXT NOT NULL,
    "imageUrl"    TEXT NOT NULL,
    "quote"       TEXT NOT NULL,
    "raffleTitle" TEXT NOT NULL,
    "drawnAt"     TIMESTAMP(3) NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder"   INTEGER NOT NULL DEFAULT 0,
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   TIMESTAMP(3) NOT NULL,

    CONSTRAINT "winner_stories_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "winner_stories_isPublished_idx" ON "winner_stories"("isPublished");
