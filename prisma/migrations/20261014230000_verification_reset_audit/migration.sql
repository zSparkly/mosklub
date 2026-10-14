CREATE TABLE "VerificationResetAudit" (
  "id" BIGSERIAL PRIMARY KEY,
  "playerId" TEXT NOT NULL REFERENCES "Player"("id"),
  "moderatorId" TEXT NOT NULL REFERENCES "Player"("id"),
  "reason" TEXT NOT NULL,
  "previous" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "VerificationResetAudit_player_created" ON "VerificationResetAudit" ("playerId", "createdAt");
