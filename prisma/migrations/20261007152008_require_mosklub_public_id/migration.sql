/*
  Warnings:

  - Made the column `mosklubId` on table `Player` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Player" ALTER COLUMN "mosklubId" SET NOT NULL;
