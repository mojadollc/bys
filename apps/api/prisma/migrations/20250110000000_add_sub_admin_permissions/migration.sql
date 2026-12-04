-- Add SUB_ADMIN role (safe for both fresh and pre-existing DBs)
DO $$ BEGIN
  ALTER TYPE "UserRole" ADD VALUE 'SUB_ADMIN';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Sub-admin permission table
CREATE TABLE IF NOT EXISTS "sub_admin_permissions" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "grantedById" TEXT NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,

  CONSTRAINT "sub_admin_permissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "sub_admin_permissions_userId_key" ON "sub_admin_permissions"("userId");

DO $$ BEGIN
  ALTER TABLE "sub_admin_permissions"
    ADD CONSTRAINT "sub_admin_permissions_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "sub_admin_permissions"
    ADD CONSTRAINT "sub_admin_permissions_grantedById_fkey"
    FOREIGN KEY ("grantedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
