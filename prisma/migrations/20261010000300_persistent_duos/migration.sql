CREATE TABLE "DuoMembership" (
  "playerId" TEXT NOT NULL,
  "partyId" TEXT NOT NULL,
  "state" JSONB NOT NULL,
  CONSTRAINT "DuoMembership_pkey" PRIMARY KEY ("playerId"),
  CONSTRAINT "DuoMembership_player_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE
);
CREATE INDEX "DuoMembership_partyId_idx" ON "DuoMembership"("partyId");
