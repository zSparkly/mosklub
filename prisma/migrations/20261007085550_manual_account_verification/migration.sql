/*
  Warnings:

  - A unique constraint covering the columns `[discordId]` on the table `Player` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "discordId" TEXT,
ADD COLUMN     "rankSeason" TEXT,
ADD COLUMN     "verificationRejectionReason" TEXT,
ADD COLUMN     "verificationRequestedAt" TIMESTAMP(3),
ADD COLUMN     "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedById" TEXT,
ALTER COLUMN "rank" SET DEFAULT 'UNVERIFIED',
ALTER COLUMN "rankScore" SET DEFAULT 1000,
ALTER COLUMN "rankSource" SET DEFAULT 'unverified';

-- CreateIndex
CREATE UNIQUE INDEX "Player_discordId_key" ON "Player"("discordId");

-- CreateIndex
CREATE INDEX "Player_verificationStatus_idx" ON "Player"("verificationStatus");

-- CreateIndex
CREATE INDEX "Player_verifiedById_idx" ON "Player"("verifiedById");

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;
