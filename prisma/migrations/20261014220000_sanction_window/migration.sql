ALTER TABLE "QueueSanction" ADD COLUMN "issuedAt" TIMESTAMP(3);
UPDATE "QueueSanction" q SET "issuedAt" = COALESCE(m."finishedAt", m."createdAt") FROM "Match" m WHERE m."id"=q."matchId";
ALTER TABLE "QueueSanction" ALTER COLUMN "issuedAt" SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "QueueSanction" ALTER COLUMN "issuedAt" SET NOT NULL;
CREATE INDEX "QueueSanction_player_issuedAt" ON "QueueSanction" ("playerId", "issuedAt");
