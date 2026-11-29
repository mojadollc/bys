-- AlterTable
ALTER TABLE "raffles" ADD COLUMN "prizes" JSONB NOT NULL DEFAULT '[]';
