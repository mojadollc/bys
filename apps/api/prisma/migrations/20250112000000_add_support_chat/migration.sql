DO $$ BEGIN
  CREATE TYPE "SupportStatus" AS ENUM ('BOT', 'WAITING', 'ACTIVE', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "support_conversations" (
  "id"          TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "status"      "SupportStatus" NOT NULL DEFAULT 'BOT',
  "agentId"     TEXT,
  "subject"     TEXT NOT NULL DEFAULT '',
  "unreadAgent" INTEGER NOT NULL DEFAULT 0,
  "unreadUser"  INTEGER NOT NULL DEFAULT 0,
  "closedAt"    TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "support_conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "support_messages" (
  "id"             TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "senderId"       TEXT,
  "senderRole"     TEXT NOT NULL DEFAULT 'USER',
  "body"           TEXT NOT NULL,
  "isBot"          BOOLEAN NOT NULL DEFAULT false,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "support_conversations_userId_idx"  ON "support_conversations"("userId");
CREATE INDEX IF NOT EXISTS "support_conversations_status_idx"  ON "support_conversations"("status");
CREATE INDEX IF NOT EXISTS "support_messages_conversationId_idx" ON "support_messages"("conversationId");

ALTER TABLE "support_conversations"
  ADD CONSTRAINT "support_conversations_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;

ALTER TABLE "support_messages"
  ADD CONSTRAINT "support_messages_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "support_conversations"("id") ON DELETE CASCADE;
