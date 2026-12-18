-- AlterTable: add IP & geolocation fields to users
ALTER TABLE "users"
  ADD COLUMN "lastIp"        TEXT,
  ADD COLUMN "lastCity"      TEXT,
  ADD COLUMN "lastCountry"   TEXT,
  ADD COLUMN "lastLatitude"  DOUBLE PRECISION,
  ADD COLUMN "lastLongitude" DOUBLE PRECISION,
  ADD COLUMN "lastSeenAt"    TIMESTAMP(3);
