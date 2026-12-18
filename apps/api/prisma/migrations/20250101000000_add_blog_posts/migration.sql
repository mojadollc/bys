-- CreateEnum
CREATE TYPE "BlogStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE 'BLOG_POST_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'BLOG_POST_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'BLOG_POST_DELETED';

-- CreateTable
CREATE TABLE "blog_posts" (
    "id"          TEXT NOT NULL,
    "title"       TEXT NOT NULL,
    "slug"        TEXT NOT NULL,
    "excerpt"     TEXT NOT NULL DEFAULT '',
    "content"     TEXT NOT NULL,
    "coverUrl"    TEXT NOT NULL DEFAULT '',
    "status"      "BlogStatus" NOT NULL DEFAULT 'DRAFT',
    "authorId"    TEXT NOT NULL,
    "metaTitle"   TEXT NOT NULL DEFAULT '',
    "metaDesc"    TEXT NOT NULL DEFAULT '',
    "tags"        TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publishedAt" TIMESTAMP(3),
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "blog_posts_slug_key" ON "blog_posts"("slug");
CREATE INDEX "blog_posts_status_idx" ON "blog_posts"("status");
CREATE INDEX "blog_posts_slug_idx" ON "blog_posts"("slug");

-- AddForeignKey
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
