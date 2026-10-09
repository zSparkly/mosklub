ALTER TABLE "Player" ADD COLUMN "playRoles" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
UPDATE "Player" SET "playRoles" = ARRAY["playRole"];
