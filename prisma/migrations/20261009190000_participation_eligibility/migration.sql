ALTER TABLE "Player"
  ADD COLUMN "participationAgeBand" TEXT,
  ADD COLUMN "participationPolicyVersion" TEXT,
  ADD COLUMN "participationAcceptedAt" TIMESTAMP(3),
  ADD COLUMN "guardianReviewedAt" TIMESTAMP(3),
  ADD COLUMN "guardianReviewedById" TEXT;
ALTER TABLE "Player" ADD CONSTRAINT "Player_participationAgeBand_check"
  CHECK ("participationAgeBand" IS NULL OR "participationAgeBand" IN ('16_17', '18_PLUS'));
