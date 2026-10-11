CREATE TABLE "QueueSanction" (
  "playerId" TEXT NOT NULL REFERENCES "Player"("id") ON DELETE CASCADE,
  "matchId" TEXT NOT NULL REFERENCES "Match"("id") ON DELETE CASCADE,
  "until" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("playerId", "matchId")
);
CREATE TABLE "DodgeRequeue" (
  "playerId" TEXT PRIMARY KEY REFERENCES "Player"("id") ON DELETE CASCADE,
  "matchId" TEXT NOT NULL REFERENCES "Match"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "confirmed" BOOLEAN NOT NULL DEFAULT FALSE
);
