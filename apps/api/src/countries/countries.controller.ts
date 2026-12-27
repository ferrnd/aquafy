import { Continent, type PrismaClient } from '@aquafy/database';
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { cached } from '../common/cached.js';
import { Docs } from '../common/docs.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf } from '../common/schemas.js';

const country = z
  .object({
    id: z.int().describe('ISO 3166-1 numeric code, used by world maps'),
    iso2: z.string(),
    names: z.object({ en: z.string(), pt: z.string() }),
    continent: z.enum(Continent),
    speciesCount: z.int(),
    endemicCount: z.int(),
  })
  .meta({ id: 'Country' });

@ApiTags('Habitats and places')
@Controller('countries')
export class CountriesController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  private readonly rows = cached(async () => {
    const [countries, counts] = await Promise.all([
      this.prisma.country.findMany({ orderBy: { nameEn: 'asc' } }),
      this.prisma.speciesCountry.groupBy({
        by: ['countryId', 'status'],
        where: { status: { in: ['NATIVE', 'ENDEMIC', 'INTRODUCED'] } },
        _count: true,
      }),
    ]);
    const byCountry = Map.groupBy(counts, (row) => row.countryId);
    return countries.flatMap(({ id, iso2, nameEn, namePt, continent }) => {
      const rows = byCountry.get(id);
      if (!rows) return [];
      return {
        id,
        iso2,
        names: { en: nameEn, pt: namePt },
        continent,
        speciesCount: rows.reduce((sum, row) => sum + row._count, 0),
        endemicCount: rows.find((row) => row.status === 'ENDEMIC')?._count ?? 0,
      };
    });
  });

  @Get()
  @Docs('Countries with recorded species', dataOf(z.array(country)))
  async list() {
    return { data: await this.rows() };
  }
}
