-- Add SUB_ADMIN role
ALTER TYPE "UserRole" ADD VALUE 'SUB_ADMIN';

-- Sub-admin permission table
CREATE TABLE "sub_admin_permissions" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "grantedById" TEXT NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,

  CONSTRAINT "sub_admin_permissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sub_admin_permissions_userId_key" ON "sub_admin_permissions"("userId");

ALTER TABLE "sub_admin_permissions"
  ADD CONSTRAINT "sub_admin_permissions_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "sub_admin_permissions"
  ADD CONSTRAINT "sub_admin_permissions_grantedById_fkey"
  FOREIGN KEY ("grantedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
