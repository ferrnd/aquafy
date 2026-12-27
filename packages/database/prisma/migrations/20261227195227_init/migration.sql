-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('en', 'pt');

-- CreateEnum
CREATE TYPE "Continent" AS ENUM ('AFRICA', 'ANTARCTICA', 'ASIA', 'EUROPE', 'NORTH_AMERICA', 'OCEANIA', 'SOUTH_AMERICA');

-- CreateEnum
CREATE TYPE "BodyShape" AS ENUM ('FUSIFORM', 'ELONGATED', 'EEL_LIKE', 'SHORT_DEEP', 'OTHER');

-- CreateEnum
CREATE TYPE "WaterZone" AS ENUM ('PELAGIC', 'PELAGIC_NERITIC', 'PELAGIC_OCEANIC', 'BENTHOPELAGIC', 'DEMERSAL', 'REEF_ASSOCIATED', 'BATHYPELAGIC', 'BATHYDEMERSAL');

-- CreateEnum
CREATE TYPE "Climate" AS ENUM ('TROPICAL', 'SUBTROPICAL', 'TEMPERATE', 'BOREAL', 'POLAR', 'DEEP_WATER', 'HIGH_ALTITUDE');

-- CreateEnum
CREATE TYPE "Migration" AS ENUM ('NON_MIGRATORY', 'OCEANODROMOUS', 'POTAMODROMOUS', 'AMPHIDROMOUS', 'ANADROMOUS', 'CATADROMOUS');

-- CreateEnum
CREATE TYPE "HumanDanger" AS ENUM ('HARMLESS', 'TRAUMATOGENIC', 'VENOMOUS', 'CIGUATERA', 'POISONOUS_TO_EAT', 'POTENTIAL_PEST', 'OTHER');

-- CreateEnum
CREATE TYPE "Electrogenic" AS ENUM ('NONE', 'SENSING_ONLY', 'WEAK_DISCHARGE', 'STRONG_DISCHARGE');

-- CreateEnum
CREATE TYPE "FisheriesImportance" AS ENUM ('HIGHLY_COMMERCIAL', 'COMMERCIAL', 'MINOR_COMMERCIAL', 'SUBSISTENCE', 'BYCATCH', 'POTENTIAL', 'NONE');

-- CreateEnum
CREATE TYPE "SexualDimorphism" AS ENUM ('NONE', 'ALWAYS', 'BREEDING_SEASON', 'JUVENILES_AND_ADULTS');

-- CreateEnum
CREATE TYPE "Confidence" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "IucnCategory" AS ENUM ('EX', 'EW', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NE');

-- CreateEnum
CREATE TYPE "PopulationTrend" AS ENUM ('INCREASING', 'STABLE', 'DECREASING');

-- CreateEnum
CREATE TYPE "ThreatKind" AS ENUM ('HABITAT_LOSS', 'POLLUTION', 'OVERFISHING', 'BYCATCH', 'CLIMATE_CHANGE', 'DAMS', 'INVASIVE_SPECIES', 'AQUARIUM_TRADE', 'DISEASE', 'RESTRICTED_RANGE');

-- CreateEnum
CREATE TYPE "Resilience" AS ENUM ('HIGH', 'MEDIUM', 'LOW', 'VERY_LOW');

-- CreateEnum
CREATE TYPE "DietCategory" AS ENUM ('HERBIVORE', 'OMNIVORE', 'CARNIVORE', 'DETRITIVORE', 'PLANKTIVORE');

-- CreateEnum
CREATE TYPE "FeedingStrategy" AS ENUM ('HUNTER', 'GRAZER', 'PLANKTON_SELECTOR', 'FILTER_FEEDER', 'SUBSTRATE_BROWSER', 'PARASITE', 'CLEANER', 'SCAVENGER', 'VARIABLE', 'OTHER');

-- CreateEnum
CREATE TYPE "ReproductiveMode" AS ENUM ('SEPARATE_SEXES', 'PROTOGYNY', 'PROTANDRY', 'HERMAPHRODITISM', 'PARTHENOGENESIS');

-- CreateEnum
CREATE TYPE "Fertilization" AS ENUM ('EXTERNAL', 'INTERNAL', 'BROOD_POUCH', 'MOUTH', 'OTHER');

-- CreateEnum
CREATE TYPE "MatingSystem" AS ENUM ('MONOGAMY', 'POLYGYNY', 'POLYANDRY', 'PROMISCUITY');

-- CreateEnum
CREATE TYPE "ReproductiveGuild" AS ENUM ('OPEN_SPAWNER', 'BROOD_HIDER', 'CLUTCH_TENDER', 'NESTER', 'EXTERNAL_BROODER', 'LIVE_BEARER', 'NON_GUARDER', 'GUARDER', 'BEARER');

-- CreateEnum
CREATE TYPE "ParentalCare" AS ENUM ('NONE', 'PATERNAL', 'MATERNAL', 'BIPARENTAL');

-- CreateEnum
CREATE TYPE "OccurrenceStatus" AS ENUM ('NATIVE', 'ENDEMIC', 'INTRODUCED', 'QUESTIONABLE', 'EXTIRPATED', 'STRAY', 'NOT_ESTABLISHED');

-- CreateEnum
CREATE TYPE "WaterBodyKind" AS ENUM ('RIVER', 'LAKE', 'LAGOON', 'SEA', 'OCEAN', 'REEF', 'SEAMOUNT');

-- CreateEnum
CREATE TYPE "ImageKind" AS ENUM ('CUTOUT', 'PHOTO');

-- CreateEnum
CREATE TYPE "LifeStage" AS ENUM ('ADULT', 'JUVENILE');

-- CreateEnum
CREATE TYPE "TextProvenance" AS ENUM ('EDITORIAL', 'WIKIPEDIA', 'FISHBASE', 'MACHINE_TRANSLATION');

-- CreateEnum
CREATE TYPE "TextSection" AS ENUM ('SUMMARY', 'APPEARANCE', 'BIOLOGY', 'DISTRIBUTION', 'DIET', 'ECOLOGY', 'REPRODUCTION', 'SEXUAL_DIMORPHISM', 'CONSERVATION', 'AQUARIUM');

-- CreateEnum
CREATE TYPE "AquariumTrade" AS ENUM ('HIGHLY_COMMERCIAL', 'COMMERCIAL', 'PUBLIC_AQUARIUM', 'POTENTIAL');

-- CreateEnum
CREATE TYPE "AquariumSuitability" AS ENUM ('SUITABLE', 'EXPERT_ONLY', 'PUBLIC_AQUARIUM', 'UNSUITABLE');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MODERATE', 'HARD', 'EXPERT');

-- CreateEnum
CREATE TYPE "Temperament" AS ENUM ('PEACEFUL', 'SEMI_AGGRESSIVE', 'AGGRESSIVE');

-- CreateEnum
CREATE TYPE "Intensity" AS ENUM ('LOW', 'MODERATE', 'HIGH');

-- CreateEnum
CREATE TYPE "Substrate" AS ENUM ('SAND', 'FINE_GRAVEL', 'GRAVEL', 'CORAL_SAND', 'ANY');

-- CreateEnum
CREATE TYPE "PriceKind" AS ENUM ('FISH', 'TANK', 'EQUIPMENT', 'FOOD_MONTHLY', 'MAINTENANCE_MONTHLY');

-- CreateTable
CREATE TABLE "TaxonClass" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,

    CONSTRAINT "TaxonClass_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaxonOrder" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "classId" INTEGER NOT NULL,

    CONSTRAINT "TaxonOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Family" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "namePt" TEXT,
    "orderId" INTEGER NOT NULL,

    CONSTRAINT "Family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FishSpecies" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "scientificName" TEXT NOT NULL,
    "genus" TEXT NOT NULL,
    "epithet" TEXT NOT NULL,
    "authorship" TEXT,
    "subfamily" TEXT,
    "familyId" INTEGER NOT NULL,
    "nameEn" TEXT,
    "namePt" TEXT,
    "bodyShape" "BodyShape",
    "maxLengthCm" DOUBLE PRECISION,
    "lengthType" TEXT,
    "commonLengthCm" DOUBLE PRECISION,
    "maxWeightG" DOUBLE PRECISION,
    "longevityWildY" DOUBLE PRECISION,
    "longevityCaptiveY" DOUBLE PRECISION,
    "shapeDimorphism" "SexualDimorphism",
    "colourDimorphism" "SexualDimorphism",
    "freshwater" BOOLEAN NOT NULL,
    "brackish" BOOLEAN NOT NULL,
    "saltwater" BOOLEAN NOT NULL,
    "zone" "WaterZone",
    "climate" "Climate",
    "migration" "Migration",
    "depthMinM" DOUBLE PRECISION,
    "depthMaxM" DOUBLE PRECISION,
    "depthCommonMinM" DOUBLE PRECISION,
    "depthCommonMaxM" DOUBLE PRECISION,
    "tempMinC" DOUBLE PRECISION,
    "tempMaxC" DOUBLE PRECISION,
    "phMin" DOUBLE PRECISION,
    "phMax" DOUBLE PRECISION,
    "hardnessMinDh" DOUBLE PRECISION,
    "hardnessMaxDh" DOUBLE PRECISION,
    "humanDanger" "HumanDanger",
    "electrogenic" "Electrogenic",
    "fisheries" "FisheriesImportance",
    "gameFish" BOOLEAN NOT NULL DEFAULT false,
    "invasive" BOOLEAN NOT NULL DEFAULT false,
    "gbifId" INTEGER,
    "inaturalistId" INTEGER,
    "wormsId" INTEGER,
    "wikidataId" TEXT,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "completeness" INTEGER NOT NULL DEFAULT 0,
    "confidence" "Confidence" NOT NULL DEFAULT 'LOW',
    "missingFields" TEXT[],
    "searchText" TEXT NOT NULL DEFAULT '',
    "sourceUpdatedAt" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FishSpecies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommonName" (
    "id" SERIAL NOT NULL,
    "speciesId" INTEGER NOT NULL,
    "locale" "Locale" NOT NULL,
    "name" TEXT NOT NULL,
    "countryId" INTEGER,

    CONSTRAINT "CommonName_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Synonym" (
    "id" SERIAL NOT NULL,
    "speciesId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "authorship" TEXT,

    CONSTRAINT "Synonym_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeciesText" (
    "id" SERIAL NOT NULL,
    "speciesId" INTEGER NOT NULL,
    "locale" "Locale" NOT NULL,
    "section" "TextSection" NOT NULL,
    "provenance" "TextProvenance" NOT NULL,
    "body" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "license" TEXT,

    CONSTRAINT "SpeciesText_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Habitat" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "Habitat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HabitatTranslation" (
    "habitatId" INTEGER NOT NULL,
    "locale" "Locale" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "HabitatTranslation_pkey" PRIMARY KEY ("habitatId","locale")
);

-- CreateTable
CREATE TABLE "SpeciesHabitat" (
    "speciesId" INTEGER NOT NULL,
    "habitatId" INTEGER NOT NULL,

    CONSTRAINT "SpeciesHabitat_pkey" PRIMARY KEY ("speciesId","habitatId")
);

-- CreateTable
CREATE TABLE "Country" (
    "id" INTEGER NOT NULL,
    "iso2" CHAR(2) NOT NULL,
    "nameEn" TEXT NOT NULL,
    "namePt" TEXT NOT NULL,
    "continent" "Continent" NOT NULL,

    CONSTRAINT "Country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Region" (
    "id" TEXT NOT NULL,
    "countryId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Region_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeciesCountry" (
    "speciesId" INTEGER NOT NULL,
    "countryId" INTEGER NOT NULL,
    "status" "OccurrenceStatus" NOT NULL,

    CONSTRAINT "SpeciesCountry_pkey" PRIMARY KEY ("speciesId","countryId")
);

-- CreateTable
CREATE TABLE "SpeciesRegion" (
    "speciesId" INTEGER NOT NULL,
    "regionId" TEXT NOT NULL,
    "status" "OccurrenceStatus" NOT NULL,

    CONSTRAINT "SpeciesRegion_pkey" PRIMARY KEY ("speciesId","regionId")
);

-- CreateTable
CREATE TABLE "WaterBody" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "namePt" TEXT,
    "kind" "WaterBodyKind" NOT NULL,

    CONSTRAINT "WaterBody_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeciesWaterBody" (
    "speciesId" INTEGER NOT NULL,
    "waterBodyId" INTEGER NOT NULL,

    CONSTRAINT "SpeciesWaterBody_pkey" PRIMARY KEY ("speciesId","waterBodyId")
);

-- CreateTable
CREATE TABLE "Diet" (
    "speciesId" INTEGER NOT NULL,
    "category" "DietCategory",
    "strategy" "FeedingStrategy",
    "trophicLevel" DOUBLE PRECISION,

    CONSTRAINT "Diet_pkey" PRIMARY KEY ("speciesId")
);

-- CreateTable
CREATE TABLE "FoodItem" (
    "speciesId" INTEGER NOT NULL,
    "group" TEXT NOT NULL,
    "records" INTEGER NOT NULL,

    CONSTRAINT "FoodItem_pkey" PRIMARY KEY ("speciesId","group")
);

-- CreateTable
CREATE TABLE "FeedingInteraction" (
    "id" SERIAL NOT NULL,
    "predatorId" INTEGER,
    "predatorName" TEXT NOT NULL,
    "predatorGroup" TEXT,
    "preyId" INTEGER,
    "preyName" TEXT NOT NULL,
    "referenceId" INTEGER,

    CONSTRAINT "FeedingInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reproduction" (
    "speciesId" INTEGER NOT NULL,
    "mode" "ReproductiveMode",
    "fertilization" "Fertilization",
    "matingSystem" "MatingSystem",
    "guild" "ReproductiveGuild",
    "parentalCare" "ParentalCare",
    "spawningMonths" INTEGER[],
    "fecundityMin" INTEGER,
    "fecundityMax" INTEGER,
    "maturityLengthCm" DOUBLE PRECISION,
    "maturityAgeY" DOUBLE PRECISION,

    CONSTRAINT "Reproduction_pkey" PRIMARY KEY ("speciesId")
);

-- CreateTable
CREATE TABLE "Conservation" (
    "speciesId" INTEGER NOT NULL,
    "category" "IucnCategory" NOT NULL,
    "assessedAt" DATE,
    "iucnTaxonId" INTEGER,
    "iucnAssessmentId" INTEGER,
    "trend" "PopulationTrend",
    "citesAppendix" TEXT,
    "cmsAppendix" TEXT,
    "resilience" "Resilience",
    "fishingVulnerability" DOUBLE PRECISION,

    CONSTRAINT "Conservation_pkey" PRIMARY KEY ("speciesId")
);

-- CreateTable
CREATE TABLE "Threat" (
    "speciesId" INTEGER NOT NULL,
    "kind" "ThreatKind" NOT NULL,
    "sourceUrl" TEXT NOT NULL,

    CONSTRAINT "Threat_pkey" PRIMARY KEY ("speciesId","kind")
);

-- CreateTable
CREATE TABLE "AquariumProfile" (
    "speciesId" INTEGER NOT NULL,
    "provenance" "TextProvenance" NOT NULL,
    "trade" "AquariumTrade",
    "suitability" "AquariumSuitability",
    "difficulty" "Difficulty",
    "minTankLengthCm" INTEGER,
    "minVolumeL" INTEGER,
    "minGroup" INTEGER,
    "temperament" "Temperament",
    "territorial" BOOLEAN,
    "finNipper" BOOLEAN,
    "shrimpSafe" BOOLEAN,
    "tempMinC" DOUBLE PRECISION,
    "tempMaxC" DOUBLE PRECISION,
    "phMin" DOUBLE PRECISION,
    "phMax" DOUBLE PRECISION,
    "hardnessMinDh" DOUBLE PRECISION,
    "hardnessMaxDh" DOUBLE PRECISION,
    "salinityMinSg" DOUBLE PRECISION,
    "salinityMaxSg" DOUBLE PRECISION,
    "filtration" "Intensity",
    "waterFlow" "Intensity",
    "lighting" "Intensity",
    "plantSafe" BOOLEAN,
    "substrate" "Substrate",
    "waterChangeDays" INTEGER,
    "breedingDifficulty" "Difficulty",

    CONSTRAINT "AquariumProfile_pkey" PRIMARY KEY ("speciesId")
);

-- CreateTable
CREATE TABLE "PriceEstimate" (
    "id" SERIAL NOT NULL,
    "speciesId" INTEGER NOT NULL,
    "kind" "PriceKind" NOT NULL,
    "min" DECIMAL(10,2) NOT NULL,
    "max" DECIMAL(10,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "region" TEXT NOT NULL,
    "observedAt" DATE NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,

    CONSTRAINT "PriceEstimate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeciesImage" (
    "id" SERIAL NOT NULL,
    "speciesId" INTEGER NOT NULL,
    "kind" "ImageKind" NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "url" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "author" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "licenseUrl" TEXT,
    "place" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "takenAt" DATE,
    "lifeStage" "LifeStage",

    CONSTRAINT "SpeciesImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSource" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "licenseUrl" TEXT,
    "version" TEXT NOT NULL,
    "retrievedAt" DATE NOT NULL,

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reference" (
    "id" INTEGER NOT NULL,
    "citation" TEXT NOT NULL,
    "title" TEXT,
    "year" INTEGER,
    "doi" TEXT,

    CONSTRAINT "Reference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeciesReference" (
    "speciesId" INTEGER NOT NULL,
    "referenceId" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,

    CONSTRAINT "SpeciesReference_pkey" PRIMARY KEY ("speciesId","topic","referenceId")
);

-- CreateTable
CREATE TABLE "GlossaryTerm" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "topic" TEXT NOT NULL,

    CONSTRAINT "GlossaryTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GlossaryTranslation" (
    "termId" INTEGER NOT NULL,
    "locale" "Locale" NOT NULL,
    "name" TEXT NOT NULL,
    "definition" TEXT NOT NULL,

    CONSTRAINT "GlossaryTranslation_pkey" PRIMARY KEY ("termId","locale")
);

-- CreateIndex
CREATE UNIQUE INDEX "TaxonClass_name_key" ON "TaxonClass"("name");

-- CreateIndex
CREATE UNIQUE INDEX "TaxonOrder_name_key" ON "TaxonOrder"("name");

-- CreateIndex
CREATE INDEX "TaxonOrder_classId_idx" ON "TaxonOrder"("classId");

-- CreateIndex
CREATE UNIQUE INDEX "Family_name_key" ON "Family"("name");

-- CreateIndex
CREATE INDEX "Family_orderId_idx" ON "Family"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "FishSpecies_slug_key" ON "FishSpecies"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "FishSpecies_scientificName_key" ON "FishSpecies"("scientificName");

-- CreateIndex
CREATE INDEX "FishSpecies_familyId_idx" ON "FishSpecies"("familyId");

-- CreateIndex
CREATE INDEX "FishSpecies_popularity_id_idx" ON "FishSpecies"("popularity" DESC, "id");

-- CreateIndex
CREATE INDEX "FishSpecies_maxLengthCm_idx" ON "FishSpecies"("maxLengthCm");

-- CreateIndex
CREATE INDEX "FishSpecies_createdAt_idx" ON "FishSpecies"("createdAt");

-- CreateIndex
CREATE INDEX "FishSpecies_genus_idx" ON "FishSpecies"("genus");

-- CreateIndex
CREATE INDEX "CommonName_speciesId_locale_idx" ON "CommonName"("speciesId", "locale");

-- CreateIndex
CREATE INDEX "Synonym_speciesId_idx" ON "Synonym"("speciesId");

-- CreateIndex
CREATE UNIQUE INDEX "SpeciesText_speciesId_locale_section_provenance_key" ON "SpeciesText"("speciesId", "locale", "section", "provenance");

-- CreateIndex
CREATE UNIQUE INDEX "Habitat_slug_key" ON "Habitat"("slug");

-- CreateIndex
CREATE INDEX "SpeciesHabitat_habitatId_idx" ON "SpeciesHabitat"("habitatId");

-- CreateIndex
CREATE UNIQUE INDEX "Country_iso2_key" ON "Country"("iso2");

-- CreateIndex
CREATE INDEX "Country_continent_idx" ON "Country"("continent");

-- CreateIndex
CREATE INDEX "Region_countryId_idx" ON "Region"("countryId");

-- CreateIndex
CREATE INDEX "SpeciesCountry_countryId_status_idx" ON "SpeciesCountry"("countryId", "status");

-- CreateIndex
CREATE INDEX "SpeciesRegion_regionId_idx" ON "SpeciesRegion"("regionId");

-- CreateIndex
CREATE INDEX "WaterBody_kind_idx" ON "WaterBody"("kind");

-- CreateIndex
CREATE INDEX "SpeciesWaterBody_waterBodyId_idx" ON "SpeciesWaterBody"("waterBodyId");

-- CreateIndex
CREATE INDEX "Diet_category_idx" ON "Diet"("category");

-- CreateIndex
CREATE INDEX "FeedingInteraction_predatorId_idx" ON "FeedingInteraction"("predatorId");

-- CreateIndex
CREATE INDEX "FeedingInteraction_preyId_idx" ON "FeedingInteraction"("preyId");

-- CreateIndex
CREATE INDEX "Conservation_category_idx" ON "Conservation"("category");

-- CreateIndex
CREATE INDEX "AquariumProfile_suitability_idx" ON "AquariumProfile"("suitability");

-- CreateIndex
CREATE INDEX "AquariumProfile_difficulty_idx" ON "AquariumProfile"("difficulty");

-- CreateIndex
CREATE INDEX "PriceEstimate_speciesId_idx" ON "PriceEstimate"("speciesId");

-- CreateIndex
CREATE INDEX "PriceEstimate_kind_currency_min_idx" ON "PriceEstimate"("kind", "currency", "min");

-- CreateIndex
CREATE INDEX "SpeciesImage_speciesId_kind_position_idx" ON "SpeciesImage"("speciesId", "kind", "position");

-- CreateIndex
CREATE UNIQUE INDEX "SpeciesImage_speciesId_url_key" ON "SpeciesImage"("speciesId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "GlossaryTerm_slug_key" ON "GlossaryTerm"("slug");

-- AddForeignKey
ALTER TABLE "TaxonOrder" ADD CONSTRAINT "TaxonOrder_classId_fkey" FOREIGN KEY ("classId") REFERENCES "TaxonClass"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Family" ADD CONSTRAINT "Family_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "TaxonOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FishSpecies" ADD CONSTRAINT "FishSpecies_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommonName" ADD CONSTRAINT "CommonName_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommonName" ADD CONSTRAINT "CommonName_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Synonym" ADD CONSTRAINT "Synonym_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesText" ADD CONSTRAINT "SpeciesText_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HabitatTranslation" ADD CONSTRAINT "HabitatTranslation_habitatId_fkey" FOREIGN KEY ("habitatId") REFERENCES "Habitat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesHabitat" ADD CONSTRAINT "SpeciesHabitat_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesHabitat" ADD CONSTRAINT "SpeciesHabitat_habitatId_fkey" FOREIGN KEY ("habitatId") REFERENCES "Habitat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Region" ADD CONSTRAINT "Region_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesCountry" ADD CONSTRAINT "SpeciesCountry_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesCountry" ADD CONSTRAINT "SpeciesCountry_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesRegion" ADD CONSTRAINT "SpeciesRegion_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesRegion" ADD CONSTRAINT "SpeciesRegion_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesWaterBody" ADD CONSTRAINT "SpeciesWaterBody_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesWaterBody" ADD CONSTRAINT "SpeciesWaterBody_waterBodyId_fkey" FOREIGN KEY ("waterBodyId") REFERENCES "WaterBody"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Diet" ADD CONSTRAINT "Diet_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodItem" ADD CONSTRAINT "FoodItem_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedingInteraction" ADD CONSTRAINT "FeedingInteraction_predatorId_fkey" FOREIGN KEY ("predatorId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedingInteraction" ADD CONSTRAINT "FeedingInteraction_preyId_fkey" FOREIGN KEY ("preyId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedingInteraction" ADD CONSTRAINT "FeedingInteraction_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "Reference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reproduction" ADD CONSTRAINT "Reproduction_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conservation" ADD CONSTRAINT "Conservation_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Threat" ADD CONSTRAINT "Threat_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AquariumProfile" ADD CONSTRAINT "AquariumProfile_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceEstimate" ADD CONSTRAINT "PriceEstimate_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesImage" ADD CONSTRAINT "SpeciesImage_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesReference" ADD CONSTRAINT "SpeciesReference_speciesId_fkey" FOREIGN KEY ("speciesId") REFERENCES "FishSpecies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeciesReference" ADD CONSTRAINT "SpeciesReference_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "Reference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GlossaryTranslation" ADD CONSTRAINT "GlossaryTranslation_termId_fkey" FOREIGN KEY ("termId") REFERENCES "GlossaryTerm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
