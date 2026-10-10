ALTER TABLE "Player" ADD COLUMN "dismissedAnnouncements" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
