-- Trigram index: makes "contains" searches on names and synonyms fast.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "FishSpecies_searchText_trgm_idx" ON "FishSpecies" USING gin ("searchText" gin_trgm_ops);

-- Ids below 10,000,000 are reserved for FishBase species codes.
ALTER SEQUENCE "FishSpecies_id_seq" RESTART WITH 10000000;

ALTER TABLE "FishSpecies"
  ADD CONSTRAINT "FishSpecies_completeness_check" CHECK ("completeness" BETWEEN 0 AND 100);
ALTER TABLE "PriceEstimate"
  ADD CONSTRAINT "PriceEstimate_range_check" CHECK ("min" >= 0 AND "min" <= "max");
ALTER TABLE "FeedingInteraction"
  ADD CONSTRAINT "FeedingInteraction_linked_check" CHECK ("predatorId" IS NOT NULL OR "preyId" IS NOT NULL);
