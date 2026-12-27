import type { PrismaClient } from '@aquafy/database';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { notFound } from '../common/errors.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf, list, localeQuery } from '../common/schemas.js';
import { CARD, toCard } from '../fish/fish.mapper.js';
import { fishCard } from '../fish/fish.schemas.js';
import { checkCompatibility, LEVELS, RULES, VERDICTS } from './compatibility.js';

const range = z.object({ min: z.number().nullable(), max: z.number().nullable() }).nullable();
const compatibility = z
  .object({
    verdict: z.enum(VERDICTS),
    findings: z.array(
      z.object({
        rule: z.enum(RULES),
        level: z.enum(LEVELS),
        species: z.array(z.int()),
        values: z.record(z.string(), z.number()),
      }),
    ),
    shared: z.object({ temperatureC: range, ph: range, hardnessDh: range }),
    minVolumeL: z.number().nullable().describe('Largest of the minimum volumes. The whole group needs more than that'),
    species: z.array(fishCard),
  })
  .meta({ id: 'Compatibility' });

const compatibilityQuery = localeQuery.extend({
  ids: list(z.coerce.number().int().positive()).pipe(
    z
      .array(z.number())
      .min(2)
      .max(8)
      .transform((ids) => [...new Set(ids)]),
  ),
  volume: z.coerce.number().positive().max(100_000).optional().describe('Tank volume, in litres'),
});

@ApiTags('Aquarium')
@Controller('compatibility')
export class CompatibilityController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  @Get()
  @Docs('Checks whether two to eight species could share a tank. Educational only', dataOf(compatibility), {
    notFound: true,
  })
  async check(@Query({ schema: compatibilityQuery }) { ids, volume }: z.output<typeof compatibilityQuery>) {
    const rows = await this.prisma.fishSpecies.findMany({
      where: { id: { in: ids } },
      select: {
        ...CARD,
        tempMinC: true,
        tempMaxC: true,
        phMin: true,
        phMax: true,
        hardnessMinDh: true,
        hardnessMaxDh: true,
        diet: true,
        aquarium: true,
        eats: { where: { preyId: { in: ids } }, select: { preyId: true } },
      },
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    const selected = ids.map((id) => {
      const row = byId.get(id);
      if (!row) throw notFound('SPECIES_NOT_FOUND');
      return row;
    });
    const result = checkCompatibility(
      selected.map((row) => {
        const tank = row.aquarium;
        // Conditions recorded in the wild stand in for missing aquarium advice.
        return {
          id: row.id,
          waters: toCard(row).waters,
          maxLengthCm: row.maxLengthCm,
          temperature: { min: tank?.tempMinC ?? row.tempMinC, max: tank?.tempMaxC ?? row.tempMaxC },
          ph: { min: tank?.phMin ?? row.phMin, max: tank?.phMax ?? row.phMax },
          hardness: { min: tank?.hardnessMinDh ?? row.hardnessMinDh, max: tank?.hardnessMaxDh ?? row.hardnessMaxDh },
          temperament: tank?.temperament ?? null,
          territorial: tank?.territorial ?? null,
          finNipper: tank?.finNipper ?? null,
          minVolumeL: tank?.minVolumeL ?? null,
          minGroup: tank?.minGroup ?? null,
          suitability: tank?.suitability ?? null,
          diet: row.diet?.category ?? null,
          eats: row.eats.map((link) => link.preyId!),
        };
      }),
      volume,
    );
    return { data: { ...result, species: selected.map(toCard) } };
  }
}
