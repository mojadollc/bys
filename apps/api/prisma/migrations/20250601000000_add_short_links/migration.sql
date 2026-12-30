CREATE TABLE "short_links" (
  "id"          TEXT NOT NULL,
  "slug"        TEXT NOT NULL,
  "destination" TEXT NOT NULL,
  "title"       TEXT NOT NULL DEFAULT '',
  "clicks"      INTEGER NOT NULL DEFAULT 0,
  "isActive"    BOOLEAN NOT NULL DEFAULT true,
  "createdById" TEXT NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,

  CONSTRAINT "short_links_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "short_links_slug_key" ON "short_links"("slug");
CREATE INDEX "short_links_slug_idx" ON "short_links"("slug");
CREATE INDEX "short_links_isActive_idx" ON "short_links"("isActive");

ALTER TABLE "short_links" ADD CONSTRAINT "short_links_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
