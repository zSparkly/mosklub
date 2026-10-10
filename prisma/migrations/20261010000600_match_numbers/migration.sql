BEGIN;
LOCK TABLE "Match" IN ACCESS EXCLUSIVE MODE;
ALTER TABLE "Match" ADD COLUMN "number" INTEGER;
WITH numbered AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id")::INTEGER AS n FROM "Match"
)
UPDATE "Match" m SET "number" = numbered.n FROM numbered WHERE m."id" = numbered."id";
CREATE SEQUENCE "Match_number_seq" OWNED BY "Match"."number";
SELECT setval('"Match_number_seq"', COALESCE(MAX("number"), 0) + 1, false) FROM "Match";
ALTER TABLE "Match" ALTER COLUMN "number" SET DEFAULT nextval('"Match_number_seq"');
ALTER TABLE "Match" ALTER COLUMN "number" SET NOT NULL;
CREATE UNIQUE INDEX "Match_number_key" ON "Match"("number");
UPDATE "Match" SET "state" = jsonb_set("state", '{number}', to_jsonb("number"));
COMMIT;
