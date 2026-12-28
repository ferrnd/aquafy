CREATE TYPE "AnimalGroup" AS ENUM ('FISH', 'MAMMAL', 'REPTILE', 'AMPHIBIAN', 'BIRD', 'JELLYFISH', 'CORAL', 'MOLLUSC', 'CRUSTACEAN', 'ECHINODERM', 'OTHER');

ALTER TABLE "FishSpecies"
  ADD COLUMN "group" "AnimalGroup" NOT NULL DEFAULT 'FISH',
  ADD COLUMN "livedFromMa" DOUBLE PRECISION,
  ADD COLUMN "livedToMa" DOUBLE PRECISION;
CREATE INDEX "FishSpecies_group_idx" ON "FishSpecies"("group");

ALTER TYPE "TextProvenance" ADD VALUE 'SEALIFEBASE' BEFORE 'MACHINE_TRANSLATION';

CREATE TABLE "Legend" (
    "id" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "namePt" TEXT NOT NULL,
    "aliases" TEXT[],
    "placeEn" TEXT NOT NULL,
    "placePt" TEXT NOT NULL,
    "continent" "Continent",
    "leadEn" TEXT NOT NULL,
    "leadPt" TEXT NOT NULL,
    "storyEn" TEXT NOT NULL,
    "storyPt" TEXT NOT NULL,
    "originEn" TEXT NOT NULL,
    "originPt" TEXT NOT NULL,
    "sources" TEXT[],
    "imageUrl" TEXT,
    "imageWidth" INTEGER,
    "imageHeight" INTEGER,
    "imageTitleEn" TEXT,
    "imageTitlePt" TEXT,
    "imageAuthor" TEXT,
    "imageLicense" TEXT,
    "imageLicenseUrl" TEXT,
    "imageSourceUrl" TEXT,

    CONSTRAINT "Legend_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Legend_slug_key" ON "Legend"("slug");

CREATE TABLE "LegendSpecies" (
    "legendId" INTEGER NOT NULL,
    "speciesId" INTEGER NOT NULL,

    CONSTRAINT "LegendSpecies_pkey" PRIMARY KEY ("legendId","speciesId")
);
CREATE INDEX "LegendSpecies_speciesId_idx" ON "LegendSpecies"("speciesId");
ALTER TABLE "LegendSpecies" ADD CONSTRAINT "LegendSpecies_legendId_fkey" FOREIGN KEY ("legendId") REFERENCES "Legend"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LegendSpecies" ADD CONSTRAINT "LegendSpecies_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "SpeciesImage" ADD COLUMN     "isDrawing" BOOLEAN NOT NULL DEFAULT false;
