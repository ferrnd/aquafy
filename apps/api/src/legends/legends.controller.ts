import { Continent, normalise, type Legend, type Locale, type PrismaClient } from '@aquafy/database';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { notFound } from '../common/errors.js';
import { currentLocale } from '../common/locale.js';
import { InjectPrisma } from '../common/prisma.js';
import { dataOf, localeQuery, names } from '../common/schemas.js';
import { CARD, toCard } from '../fish/fish.mapper.js';
import { fishCard } from '../fish/fish.schemas.js';

const picture = z.object({
  url: z.string(),
  width: z.int(),
  height: z.int(),
  title: z.string(),
  author: z.string(),
  license: z.string(),
  licenseUrl: z.string().nullable(),
  sourceUrl: z.string(),
});

const legend = z
  .object({
    slug: z.string(),
    names,
    place: z.string(),
    continent: z.enum(Continent).nullable().describe('Null for legends of the open sea'),
    lead: z.string(),
    image: picture.nullable().describe('Artwork about the legend, or a photo of the animal or object that its title names'),
  })
  .meta({ id: 'Legend' });

const legendDetail = z
  .object({
    ...legend.shape,
    story: z.string(),
    origin: z.string().describe('What may have started the legend'),
    sources: z.array(z.string()),
    animals: z.array(fishCard).describe('Real animals behind the legend'),
  })
  .meta({ id: 'LegendDetail' });

const legendQuery = localeQuery.extend({ q: z.string().trim().max(60).optional().describe('Part of any of its names') });
const legendParam = z.object({ slug: z.string().max(60) });

function toLegend(row: Legend, locale: Locale): z.output<typeof legend> {
  const local = <T>(en: T, pt: T) => (locale === 'pt' ? pt : en);
  return {
    slug: row.slug,
    names: { en: row.nameEn, pt: row.namePt },
    place: local(row.placeEn, row.placePt),
    continent: row.continent,
    lead: local(row.leadEn, row.leadPt),
    image: row.imageUrl
      ? {
          url: row.imageUrl,
          width: row.imageWidth!,
          height: row.imageHeight!,
          title: local(row.imageTitleEn, row.imageTitlePt)!,
          author: row.imageAuthor!,
          license: row.imageLicense!,
          licenseUrl: row.imageLicenseUrl,
          sourceUrl: row.imageSourceUrl!,
        }
      : null,
  };
}

@ApiTags('Legends')
@Controller('legends')
export class LegendsController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  @Get()
  @Docs('Creatures of folklore, which are never listed among the species', dataOf(z.array(legend)))
  async list(@Query({ schema: legendQuery }) { q }: z.output<typeof legendQuery>) {
    const locale = currentLocale();
    const words = normalise(q ?? '').replaceAll('-', ' ');
    const rows = await this.prisma.legend.findMany({ orderBy: { id: 'asc' } });
    return {
      data: rows
        .filter((row) => [row.nameEn, row.namePt, ...row.aliases].some((name) => ` ${normalise(name).replaceAll('-', ' ')}`.includes(` ${words}`)))
        .map((row) => toLegend(row, locale)),
    };
  }

  @Get(':slug')
  @Docs('One legend, its possible origin and the animals behind it', dataOf(legendDetail), { notFound: true })
  async read(@Param({ schema: legendParam }) { slug }: z.output<typeof legendParam>) {
    const row = await this.prisma.legend.findUnique({
      where: { slug },
      include: { species: { include: { species: { select: CARD } }, orderBy: { species: { popularity: 'desc' } } } },
    });
    if (!row) throw notFound('LEGEND_NOT_FOUND');
    const locale = currentLocale();
    return {
      data: {
        ...toLegend(row, locale),
        story: locale === 'pt' ? row.storyPt : row.storyEn,
        origin: locale === 'pt' ? row.originPt : row.originEn,
        sources: row.sources,
        animals: row.species.map(({ species }) => toCard(species)),
      },
    };
  }
}
