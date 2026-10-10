CREATE TABLE "DiscordVoiceRoom" (
  "matchId" TEXT NOT NULL,
  "team" TEXT NOT NULL,
  "guildId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "channelId" TEXT,
  "memberIds" JSONB NOT NULL DEFAULT '[]',
  PRIMARY KEY ("matchId", "team"),
  FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE
);
