CREATE TABLE "ProfileMedia" (
  "playerId" TEXT NOT NULL,
  "avatar" BYTEA,
  "banner" BYTEA,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProfileMedia_pkey" PRIMARY KEY ("playerId"),
  CONSTRAINT "ProfileMedia_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
