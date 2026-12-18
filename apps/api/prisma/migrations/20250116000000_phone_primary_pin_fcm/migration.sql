-- phone_primary_pin_fcm
-- Make email optional, phone unique primary identifier, add PIN + isPhoneVerified + fcm_tokens

-- 1. Make email nullable (existing rows keep their email)
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;

-- 2. Make passwordHash nullable (phone-only users have no password)
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL;

-- 3. Make phone unique (was nullable non-unique before)
--    First drop any duplicate phone values by nulling them (safety)
UPDATE "users" u1 SET phone = NULL
WHERE phone IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM "users" u2
    WHERE u2.phone = u1.phone AND u2.id < u1.id
  );
CREATE UNIQUE INDEX IF NOT EXISTS "users_phone_key" ON "users"("phone");

-- 4. Add new columns
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "pin"             TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "fcmToken"        TEXT;

-- 5. Create fcm_tokens table for multi-device support
CREATE TABLE IF NOT EXISTS "fcm_tokens" (
  "id"        TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "token"     TEXT NOT NULL,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fcm_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "fcm_tokens_token_key" ON "fcm_tokens"("token");
CREATE INDEX IF NOT EXISTS "fcm_tokens_userId_idx" ON "fcm_tokens"("userId");

ALTER TABLE "fcm_tokens"
  ADD CONSTRAINT "fcm_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
