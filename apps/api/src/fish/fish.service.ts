import { normalise, Prisma, slugify, type Locale, type PrismaClient } from '@aquafy/database';
import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError, notFound } from '../common/errors.js';
import { InjectPrisma } from '../common/prisma.js';
import { paginate } from '../common/schemas.js';
import { cleanQuery, searchWords, toOrderBy, toWhere } from './fish.filters.js';
import { CARD, DETAIL, toCard, toDetail } from './fish.mapper.js';
import { fishFilters, type FishFilters, type FishInput, type FishQuery } from './fish.schemas.js';

const FOOD_WEB_LIMIT = 24;

const SLUGS_PER_PAGE = 10_000;

@Injectable()
export class FishService {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  async list({ page, perPage, sort, ...filters }: FishQuery, locale: Locale) {
    const where = toWhere(filters);
    const slice = { skip: (page - 1) * perPage, take: perPage };
    if (sort === 'price' || sort === '-price') return this.listByPrice(where, sort, page, perPage);
    const [total, rows] = await Promise.all([
      this.prisma.fishSpecies.count({ where }),
      this.prisma.fishSpecies.findMany({ where, select: CARD, orderBy: toOrderBy(sort, locale), ...slice }),
    ]);
    return { data: rows.map(toCard), meta: paginate(page, perPage, total) };
  }

  /** Only species with an observed price have a place in this order. */
  private async listByPrice(where: Prisma.FishSpeciesWhereInput, sort: 'price' | '-price', page: number, perPage: number) {
    const cheapest = await this.prisma.priceEstimate.groupBy({
      by: ['speciesId'],
      where: { kind: 'FISH', currency: 'BRL', species: where },
      _min: { min: true },
    });
    const direction = sort === 'price' ? 1 : -1;
    const ids = cheapest
      .sort((a, b) => direction * (Number(a._min.min) - Number(b._min.min)) || a.speciesId - b.speciesId)
      .map((row) => row.speciesId);
    const data = await this.cards(ids.slice((page - 1) * perPage, page * perPage));
    return { data, meta: paginate(page, perPage, ids.length) };
  }

  /** Cards in the order of the given ids. */
  async cards(ids: number[]) {
    const rows = await this.prisma.fishSpecies.findMany({ where: { id: { in: ids } }, select: CARD });
    const byId = new Map(rows.map((row) => [row.id, toCard(row)]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  /** Ranks exact names first, then names that start with the query, then close spellings. */
  async search(query: string, limit: number) {
    const terms = searchWords(query);
    if (!terms.length) return [];
    const q = cleanQuery(query);
    const start = terms.join(' ');
    const find = (where: Prisma.Sql, order: Prisma.Sql) => this.prisma.$queryRaw<{ id: number }[]>`
      SELECT id FROM "FishSpecies" WHERE ${where} ORDER BY ${order}, id LIMIT ${limit}`;
    const names = Prisma.sql`('| ' || replace("searchText", '-', ' ') || ' |')`;
    // The trigram index serves either search, but neither of them once they are joined with OR.
    let rows = await find(
      Prisma.join(terms.map((word) => Prisma.sql`"searchText" LIKE ${`%${word}%`}`), ' AND '),
      Prisma.sql`${names} LIKE ${`%| ${q} |%`} DESC, ${names} LIKE ${`%| ${start}%`} DESC, ${names} LIKE ${`% ${q} %`} DESC, popularity DESC`,
    );
    // Every name is close to one or two letters.
    if (!rows.length && q.length > 2) {
      rows = await find(Prisma.sql`${q} <% "searchText"`, Prisma.sql`word_similarity(${q}, "searchText") + popularity / 400.0 DESC`);
    }
    return this.cards(rows.map((row) => row.id));
  }

  async slugs(page: number) {
    const rows = await this.prisma.fishSpecies.findMany({
      select: { slug: true, updatedAt: true },
      orderBy: { id: 'asc' },
      skip: (page - 1) * SLUGS_PER_PAGE,
      take: SLUGS_PER_PAGE,
    });
    return rows.map((row) => ({ slug: row.slug, updatedAt: row.updatedAt.toISOString() }));
  }

  async random(filters: FishFilters) {
    const where = toWhere(filters);
    const total = await this.prisma.fishSpecies.count({ where });
    if (!total) throw notFound('SPECIES_NOT_FOUND');
    const row = await this.prisma.fishSpecies.findFirst({
      where,
      select: CARD,
      orderBy: { id: 'asc' },
      skip: Math.floor(Math.random() * total),
    });
    return toCard(row!);
  }

  /** Changes at midnight UTC and walks through every featured species before it repeats. */
  async today(date = new Date()) {
    const where = toWhere(fishFilters.parse({ featured: 'true' }));
    const total = await this.prisma.fishSpecies.count({ where });
    if (!total) throw notFound('SPECIES_NOT_FOUND');
    const days = Math.floor(date.getTime() / 86_400_000);
    // A prime step spreads neighbours in the catalogue across the calendar.
    const row = await this.prisma.fishSpecies.findFirst({
      where,
      select: CARD,
      orderBy: { id: 'asc' },
      skip: (days * 7919) % total,
    });
    return toCard(row!);
  }

  async detail(where: Prisma.FishSpeciesWhereUniqueInput, locale: Locale) {
    const row = await this.prisma.fishSpecies.findUnique({ where, include: DETAIL });
    if (!row) throw notFound('SPECIES_NOT_FOUND');
    return toDetail(row, locale);
  }

  async compare(ids: number[], locale: Locale) {
    const rows = await this.prisma.fishSpecies.findMany({ where: { id: { in: ids } }, include: DETAIL });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.map((id) => {
      const row = byId.get(id);
      if (!row) throw notFound('SPECIES_NOT_FOUND');
      return toDetail(row, locale);
    });
  }

  async foodWeb(id: number) {
    await this.assertExists(id);
    const order = { id: 'asc' as const };
    const [predators, predatorsTotal, prey, preyTotal] = await Promise.all([
      this.prisma.feedingInteraction.findMany({
        where: { preyId: id },
        include: { predator: { select: CARD } },
        orderBy: [{ predator: { popularity: 'desc' } }, order],
        take: FOOD_WEB_LIMIT,
      }),
      this.prisma.feedingInteraction.count({ where: { preyId: id } }),
      this.prisma.feedingInteraction.findMany({
        where: { predatorId: id },
        include: { prey: { select: CARD } },
        orderBy: [{ prey: { popularity: 'desc' } }, order],
        take: FOOD_WEB_LIMIT,
      }),
      this.prisma.feedingInteraction.count({ where: { predatorId: id } }),
    ]);
    return {
      predators: predators.map((row) => ({
        scientificName: row.predatorName,
        group: row.predatorGroup,
        fish: row.predator && toCard(row.predator),
      })),
      predatorsTotal,
      prey: prey.map((row) => ({ scientificName: row.preyName, group: null, fish: row.prey && toCard(row.prey) })),
      preyTotal,
    };
  }

  /** Closest relatives: same genus first, then the best known of the family. */
  async related(id: number, limit = 8) {
    const fish = await this.prisma.fishSpecies.findUnique({ where: { id }, select: { genus: true, familyId: true } });
    if (!fish) throw notFound('SPECIES_NOT_FOUND');
    const orderBy = [{ popularity: 'desc' as const }, { id: 'asc' as const }];
    const genus = await this.prisma.fishSpecies.findMany({
      where: { genus: fish.genus, id: { not: id } },
      select: CARD,
      orderBy,
      take: limit,
    });
    const family = await this.prisma.fishSpecies.findMany({
      where: { familyId: fish.familyId, genus: { not: fish.genus } },
      select: CARD,
      orderBy,
      take: limit - genus.length,
    });
    return [...genus, ...family].map(toCard);
  }

  // ------------------------------------------------------------------ writes

  async create(input: FishInput, locale: Locale) {
    const [genus, epithet] = input.scientificName!.split(' ') as [string, string];
    const row = await this.write(async () =>
      this.prisma.fishSpecies.create({
        data: {
          ...(await this.columns(input)),
          slug: slugify(input.scientificName!),
          scientificName: input.scientificName!,
          genus,
          epithet,
          freshwater: input.waters!.includes('FRESH'),
          brackish: input.waters!.includes('BRACKISH'),
          saltwater: input.waters!.includes('SALT'),
          familyId: await this.familyId(input.family!),
          conservation: { create: { category: input.iucn ?? 'NE' } },
          habitats: { create: await this.habitatIds(input.habitats) },
        },
      }),
    );
    await this.refreshSearchText(row.id);
    return this.detail({ id: row.id }, locale);
  }

  async update(id: number, input: FishInput, locale: Locale) {
    await this.assertExists(id);
    const [genus, epithet] = input.scientificName?.split(' ') ?? [];
    await this.write(async () =>
      this.prisma.fishSpecies.update({
        where: { id },
        data: {
          ...(await this.columns(input)),
          ...(input.scientificName && {
            slug: slugify(input.scientificName),
            scientificName: input.scientificName,
            genus,
            epithet,
          }),
          ...(input.waters && {
            freshwater: input.waters.includes('FRESH'),
            brackish: input.waters.includes('BRACKISH'),
            saltwater: input.waters.includes('SALT'),
          }),
          ...(input.family && { familyId: await this.familyId(input.family) }),
          ...(input.iucn && {
            conservation: { upsert: { create: { category: input.iucn }, update: { category: input.iucn } } },
          }),
          ...(input.habitats && { habitats: { deleteMany: {}, create: await this.habitatIds(input.habitats) } }),
        },
      }),
    );
    await this.refreshSearchText(id);
    return this.detail({ id }, locale);
  }

  async remove(id: number) {
    await this.assertExists(id);
    await this.prisma.fishSpecies.delete({ where: { id } });
  }

  private async columns(input: FishInput) {
    const { scientificName: _, family: __, waters: ___, iucn: ____, habitats: _____, ...columns } = input;
    return columns;
  }

  private async familyId(name: string) {
    const family = await this.prisma.family.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
    if (!family) throw notFound('FAMILY_NOT_FOUND');
    return family.id;
  }

  private async habitatIds(slugs: string[] = []) {
    const habitats = await this.prisma.habitat.findMany({ where: { slug: { in: slugs } } });
    if (habitats.length !== new Set(slugs).size) throw notFound('HABITAT_NOT_FOUND');
    return habitats.map((habitat) => ({ habitatId: habitat.id }));
  }

  private async refreshSearchText(id: number) {
    const fish = await this.prisma.fishSpecies.findUniqueOrThrow({
      where: { id },
      include: { family: true, commonNames: true, synonyms: true },
    });
    const parts = [
      fish.scientificName,
      fish.nameEn,
      fish.namePt,
      ...fish.commonNames.map((row) => row.name),
      ...fish.synonyms.map((row) => row.name),
      fish.family.name,
      fish.family.nameEn,
    ];
    const searchText = [...new Set(parts.map((part) => normalise(part ?? '')))].filter(Boolean).join(' | ');
    await this.prisma.fishSpecies.update({ where: { id }, data: { searchText } });
  }

  private async write<T>(action: () => Promise<T>) {
    try {
      return await action();
    } catch (error) {
      const duplicate = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
      throw duplicate ? new ApiError('SPECIES_EXISTS', HttpStatus.CONFLICT) : error;
    }
  }

  private async assertExists(id: number) {
    if (!(await this.prisma.fishSpecies.findUnique({ where: { id }, select: { id: true } }))) {
      throw notFound('SPECIES_NOT_FOUND');
    }
  }
}
