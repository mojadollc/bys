CREATE TABLE "page_views" (
    "id"        TEXT NOT NULL,
    "path"      TEXT NOT NULL,
    "country"   TEXT NOT NULL DEFAULT '',
    "city"      TEXT NOT NULL DEFAULT '',
    "device"    TEXT NOT NULL DEFAULT '',
    "referrer"  TEXT NOT NULL DEFAULT '',
    "ip"        TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "page_views_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "page_views_createdAt_idx" ON "page_views"("createdAt");
CREATE INDEX "page_views_path_idx"      ON "page_views"("path");
CREATE INDEX "page_views_country_idx"   ON "page_views"("country");
