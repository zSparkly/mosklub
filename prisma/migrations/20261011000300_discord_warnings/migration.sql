CREATE TABLE "DiscordWarning" (
  "id" TEXT PRIMARY KEY,
  "guildId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "moderatorId" TEXT NOT NULL,
  "privateMessage" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "ban" BOOLEAN NOT NULL DEFAULT false,
  "applied" BOOLEAN NOT NULL DEFAULT false,
  "dmStatus" TEXT,
  "publicMessageId" TEXT,
  "expired" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX "DiscordWarning_expiry" ON "DiscordWarning" ("expired", "expiresAt");
CREATE INDEX "DiscordWarning_user" ON "DiscordWarning" ("guildId", "userId", "expiresAt");
