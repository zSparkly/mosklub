/*
  Warnings:

  - A unique constraint covering the columns `[mosklubId]` on the table `Player` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "mosklubId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Player_mosklubId_key" ON "Player"("mosklubId");
