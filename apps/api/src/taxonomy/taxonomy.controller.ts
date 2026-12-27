import { normalise, type PrismaClient } from '@aquafy/database';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { cached } from '../common/cached.js';
import { Docs } from '../common/docs.js';
import { notFound } from '../common/errors.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf, names, pageOf, pageQuery, paginate } from '../common/schemas.js';

const family = z
  .object({ name: z.string(), names, order: z.string(), class: z.string(), speciesCount: z.int() })
  .meta({ id: 'Family' });

const order = z
  .object({
    name: z.string(),
    nameEn: z.string().nullable(),
    class: z.string(),
    familyCount: z.int(),
    speciesCount: z.int(),
  })
  .meta({ id: 'Order' });

const familyQuery = pageQuery.extend({
  q: z.string().trim().max(60).optional(),
  order: z.string().trim().max(60).optional(),
  sort: z.enum(['name', 'species']).default('species'),
});
const familyParam = z.object({ name: z.string().max(60) });

@ApiTags('Taxonomy')
@Controller()
export class TaxonomyController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  private readonly allFamilies = cached(async () => {
    const rows = await this.prisma.family.findMany({
      include: { order: { include: { class: true } }, _count: { select: { species: true } } },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => ({
      name: row.name,
      names: { en: row.nameEn, pt: row.namePt },
      order: row.order.name,
      class: row.order.class.name,
      speciesCount: row._count.species,
    }));
  });

  @Get('families')
  @Docs('Families with their number of species', pageOf(family))
  async families(@Query({ schema: familyQuery }) { q, order, sort, page, perPage }: z.output<typeof familyQuery>) {
    const words = normalise(q ?? '');
    const found = (await this.allFamilies()).filter(
      (row) =>
        (!order || normalise(row.order) === normalise(order)) &&
        normalise(`${row.name} ${row.names.en ?? ''} ${row.names.pt ?? ''}`).includes(words),
    );
    if (sort === 'species') found.sort((a, b) => b.speciesCount - a.speciesCount);
    return {
      data: found.slice((page - 1) * perPage, page * perPage),
      meta: paginate(page, perPage, found.length),
    };
  }

  @Get('families/:name')
  @Docs('One family', dataOf(family), { notFound: true })
  async family(@Param({ schema: familyParam }) { name }: z.output<typeof familyParam>) {
    const found = (await this.allFamilies()).find((row) => row.name.toLowerCase() === name.toLowerCase());
    if (!found) throw notFound('FAMILY_NOT_FOUND');
    return { data: found };
  }

  @Get('orders')
  @Docs('Orders with their number of families and species', dataOf(z.array(order)))
  async orders() {
    const [rows, families] = await Promise.all([
      this.prisma.taxonOrder.findMany({ include: { class: true }, orderBy: { name: 'asc' } }),
      this.allFamilies(),
    ]);
    const byOrder = Map.groupBy(families, (row) => row.order);
    return {
      data: rows.flatMap((row) => {
        const members = byOrder.get(row.name);
        if (!members) return [];
        return {
          name: row.name,
          nameEn: row.nameEn,
          class: row.class.name,
          familyCount: members.length,
          speciesCount: members.reduce((sum, member) => sum + member.speciesCount, 0),
        };
      }),
    };
  }
}
