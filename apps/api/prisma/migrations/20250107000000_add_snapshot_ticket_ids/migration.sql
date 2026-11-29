-- Add ticketIds array to draw_snapshots so customers can download
-- the exact ticket list used to generate the SHA-256 hash and verify independently.
ALTER TABLE "draw_snapshots" ADD COLUMN IF NOT EXISTS "ticketIds" TEXT[] NOT NULL DEFAULT '{}';
