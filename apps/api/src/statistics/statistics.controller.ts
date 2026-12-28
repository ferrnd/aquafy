import type { PrismaClient } from '@aquafy/database';
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { cached } from '../common/cached.js';
import { Docs } from '../common/docs.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf, names } from '../common/schemas.js';

const count = z.object({ key: z.string(), count: z.int() });
const statistics = z
  .object({
    totals: z.object({
      species: z.int(),
      families: z.int(),
      orders: z.int(),
      countries: z.int(),
      photos: z.int(),
      speciesWithPhotos: z.int(),
      prehistoric: z.int(),
      cutouts: z.int(),
      threatened: z.int(),
      references: z.int(),
      brazilian: z.int(),
      brazilianEndemic: z.int(),
    }),
    groups: z.array(count).describe('Species by kind of animal'),
    water: z.array(count).describe('A species may live in more than one type of water'),
    iucn: z.array(count),
    climate: z.array(count),
    length: z.array(count).describe('Species by maximum length. The key is the lower bound, in centimetres'),
    depth: z.array(count).describe('Marine species by greatest recorded depth. The key is the lower bound, in metres'),
    describedByDecade: z.array(count).describe('Valid species by the decade of their scientific description'),
    families: z.array(z.object({ name: z.string(), names, count: z.int() })).describe('Largest families'),
    threatenedByCountry: z
      .array(z.object({ iso2: z.string(), names: z.object({ en: z.string(), pt: z.string() }), count: z.int() }))
      .describe('Countries with most threatened native species'),
  })
  .meta({ id: 'Statistics' });
type Statistics = z.output<typeof statistics>;
type Count = z.output<typeof count>;

@ApiTags('Learning')
@Controller('statistics')
export class StatisticsController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  private readonly statistics = cached(() => this.compute());

  @Get()
  @Docs('Totals and distributions computed from the catalogue', dataOf(statistics))
  async read() {
    return { data: await this.statistics() };
  }

  private async compute(): Promise<Statistics> {
    const sql = this.prisma;
    const [totals] = await sql.$queryRaw<Statistics['totals'][]>`
      SELECT
        (SELECT count(*)::int FROM "FishSpecies") AS species,
        (SELECT count(DISTINCT "familyId")::int FROM "FishSpecies") AS families,
        (SELECT count(DISTINCT f."orderId")::int FROM "Family" f WHERE EXISTS (SELECT 1 FROM "FishSpecies" s WHERE s."familyId" = f.id)) AS orders,
        (SELECT count(DISTINCT "countryId")::int FROM "SpeciesCountry") AS countries,
        (SELECT count(*)::int FROM "SpeciesImage" WHERE kind = 'PHOTO') AS photos,
        (SELECT count(DISTINCT "speciesId")::int FROM "SpeciesImage" WHERE kind = 'PHOTO') AS "speciesWithPhotos",
        (SELECT count(*)::int FROM "FishSpecies" WHERE "livedToMa" IS NOT NULL) AS prehistoric,
        (SELECT count(*)::int FROM "SpeciesImage" WHERE kind = 'CUTOUT') AS cutouts,
        (SELECT count(*)::int FROM "Conservation" WHERE category IN ('CR', 'EN', 'VU')) AS threatened,
        (SELECT count(*)::int FROM "Reference") AS "references",
        (SELECT count(*)::int FROM "SpeciesCountry" sc JOIN "Country" c ON c.id = sc."countryId" WHERE c.iso2 = 'BR' AND sc.status IN ('NATIVE', 'ENDEMIC')) AS brazilian,
        (SELECT count(*)::int FROM "SpeciesCountry" sc JOIN "Country" c ON c.id = sc."countryId" WHERE c.iso2 = 'BR' AND sc.status = 'ENDEMIC') AS "brazilianEndemic"`;
    const [water] = await sql.$queryRaw<Record<'FRESH' | 'BRACKISH' | 'SALT', number>[]>`
      SELECT count(*) FILTER (WHERE freshwater)::int AS "FRESH",
             count(*) FILTER (WHERE brackish)::int AS "BRACKISH",
             count(*) FILTER (WHERE saltwater)::int AS "SALT"
      FROM "FishSpecies"`;
    const [groups, iucn, climate, length, depth, describedByDecade, families, threatenedByCountry] = await Promise.all([
      sql.$queryRaw<Count[]>`
        SELECT "group"::text AS key, count(*)::int AS count FROM "FishSpecies" GROUP BY "group" ORDER BY count DESC`,
      sql.$queryRaw<Count[]>`
        SELECT category::text AS key, count(*)::int AS count FROM "Conservation" GROUP BY category ORDER BY category`,
      sql.$queryRaw<Count[]>`
        SELECT climate::text AS key, count(*)::int AS count FROM "FishSpecies"
        WHERE climate IS NOT NULL GROUP BY climate ORDER BY count DESC`,
      sql.$queryRaw<Count[]>`
        SELECT b.low::text AS key, count(s.id)::int AS count
        FROM (VALUES (0, 5), (5, 10), (10, 20), (20, 50), (50, 100), (100, 200), (200, 100000)) AS b(low, high)
        LEFT JOIN "FishSpecies" s ON s."maxLengthCm" >= b.low AND s."maxLengthCm" < b.high
        GROUP BY b.low ORDER BY b.low`,
      sql.$queryRaw<Count[]>`
        SELECT b.low::text AS key, count(s.id)::int AS count
        FROM (VALUES (0, 50), (50, 200), (200, 1000), (1000, 4000), (4000, 100000)) AS b(low, high)
        LEFT JOIN "FishSpecies" s ON s.saltwater AND s."depthMaxM" >= b.low AND s."depthMaxM" < b.high
        GROUP BY b.low ORDER BY b.low`,
      sql.$queryRaw<Count[]>`
        SELECT (year / 10 * 10)::text AS key, count(*)::int AS count
        FROM (SELECT substring(authorship FROM '(1[789][0-9]{2}|20[0-9]{2})')::int AS year FROM "FishSpecies") AS described
        WHERE year IS NOT NULL GROUP BY 1 ORDER BY 1`,
      sql.$queryRaw<{ name: string; nameEn: string | null; namePt: string | null; count: number }[]>`
        SELECT f.name, f."nameEn", f."namePt", count(*)::int AS count
        FROM "FishSpecies" s JOIN "Family" f ON f.id = s."familyId"
        GROUP BY f.id ORDER BY count DESC LIMIT 12`,
      sql.$queryRaw<{ iso2: string; nameEn: string; namePt: string; count: number }[]>`
        SELECT c.iso2, c."nameEn", c."namePt", count(*)::int AS count
        FROM "SpeciesCountry" sc
        JOIN "Country" c ON c.id = sc."countryId"
        JOIN "Conservation" con ON con."speciesId" = sc."speciesId" AND con.category IN ('CR', 'EN', 'VU')
        WHERE sc.status IN ('NATIVE', 'ENDEMIC')
        GROUP BY c.id ORDER BY count DESC LIMIT 12`,
    ]);
    return {
      totals: totals!,
      groups,
      water: Object.entries(water!).map(([key, count]) => ({ key, count })),
      iucn,
      climate,
      length,
      depth,
      describedByDecade,
      families: families.map((row) => ({ name: row.name, names: { en: row.nameEn, pt: row.namePt }, count: row.count })),
      threatenedByCountry: threatenedByCountry.map((row) => ({
        iso2: row.iso2,
        names: { en: row.nameEn, pt: row.namePt },
        count: row.count,
      })),
    };
  }
}
