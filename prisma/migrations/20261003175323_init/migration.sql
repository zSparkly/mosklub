-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PLAYER', 'MOD', 'ADMIN');

-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('READY_CHECK', 'MAP_VETO', 'LOBBY_CREATING', 'IN_PROGRESS', 'CANCELLED', 'COMPLETED', 'UNDER_REVIEW', 'INVALIDATED');

-- CreateEnum
CREATE TYPE "TxKind" AS ENUM ('MATCH', 'QUIT_PENALTY', 'REVERSAL');

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "clerkId" TEXT,
    "isBot" BOOLEAN NOT NULL DEFAULT false,
    "mrId" TEXT,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "rank" TEXT NOT NULL,
    "rankScore" INTEGER NOT NULL,
    "rankSource" TEXT NOT NULL DEFAULT 'api',
    "playRole" TEXT NOT NULL DEFAULT 'FLEX',
    "favoriteHeroes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "role" "Role" NOT NULL DEFAULT 'PLAYER',
    "matchesPlayed" INTEGER NOT NULL DEFAULT 0,
    "cooldownUntil" TIMESTAMP(3),
    "bannedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Season" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "Season_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeasonResult" (
    "seasonId" INTEGER NOT NULL,
    "playerId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "wins" INTEGER NOT NULL,
    "losses" INTEGER NOT NULL,
    "rewardEligible" BOOLEAN NOT NULL,

    CONSTRAINT "SeasonResult_pkey" PRIMARY KEY ("seasonId","playerId")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL,
    "seasonId" INTEGER NOT NULL,
    "status" "MatchStatus" NOT NULL,
    "state" JSONB NOT NULL,
    "winner" TEXT,
    "map" TEXT,
    "modById" TEXT,
    "modReason" TEXT,
    "modAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchPlayer" (
    "matchId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "team" TEXT NOT NULL,

    CONSTRAINT "MatchPlayer_pkey" PRIMARY KEY ("matchId","playerId")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" SERIAL NOT NULL,
    "matchId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PointTx" (
    "id" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "seasonId" INTEGER NOT NULL,
    "matchId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "kind" "TxKind" NOT NULL,
    "reversedTxId" TEXT,
    "byPlayerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PointTx_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_clerkId_key" ON "Player"("clerkId");

-- CreateIndex
CREATE UNIQUE INDEX "Player_mrId_key" ON "Player"("mrId");

-- CreateIndex
CREATE INDEX "Match_status_idx" ON "Match"("status");

-- CreateIndex
CREATE INDEX "Match_seasonId_status_idx" ON "Match"("seasonId", "status");

-- CreateIndex
CREATE INDEX "MatchPlayer_playerId_idx" ON "MatchPlayer"("playerId");

-- CreateIndex
CREATE INDEX "ChatMessage_matchId_id_idx" ON "ChatMessage"("matchId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PointTx_dedupeKey_key" ON "PointTx"("dedupeKey");

-- CreateIndex
CREATE INDEX "PointTx_seasonId_playerId_idx" ON "PointTx"("seasonId", "playerId");

-- AddForeignKey
ALTER TABLE "SeasonResult" ADD CONSTRAINT "SeasonResult_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeasonResult" ADD CONSTRAINT "SeasonResult_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayer" ADD CONSTRAINT "MatchPlayer_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayer" ADD CONSTRAINT "MatchPlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PointTx" ADD CONSTRAINT "PointTx_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PointTx" ADD CONSTRAINT "PointTx_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Season" ("name") VALUES ('Season 1');
