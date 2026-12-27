import { normalise, type PrismaClient } from '@aquafy/database';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { currentLocale } from '../common/locale.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf, localeQuery } from '../common/schemas.js';

const term = z
  .object({ slug: z.string(), topic: z.string(), name: z.string(), definition: z.string() })
  .meta({ id: 'GlossaryTerm' });
const glossaryQuery = localeQuery.extend({
  q: z.string().trim().max(60).optional(),
  topic: z.string().trim().max(40).optional(),
});

@ApiTags('Learning')
@Controller('glossary')
export class GlossaryController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  @Get()
  @Docs('Scientific and aquarium terms, in alphabetical order', dataOf(z.array(term)))
  async list(@Query({ schema: glossaryQuery }) { q, topic }: z.output<typeof glossaryQuery>) {
    const locale = currentLocale();
    const rows = await this.prisma.glossaryTranslation.findMany({
      where: { locale, term: { topic } },
      include: { term: true },
    });
    const words = normalise(q ?? '');
    return {
      data: rows
        .map((row) => ({ slug: row.term.slug, topic: row.term.topic, name: row.name, definition: row.definition }))
        .filter((row) => normalise(`${row.name} ${row.definition}`).includes(words))
        .sort((a, b) => a.name.localeCompare(b.name, locale)),
    };
  }
}
