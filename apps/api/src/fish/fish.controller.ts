import { Body, Controller, Delete, Get, Header, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { AdminGuard } from '../common/keys.js';
import { currentLocale } from '../common/locale.js';
import { dataOf, errorBody, idParam, localeQuery, pageOf } from '../common/schemas.js';
import { habitatList } from '../habitats/habitats.schemas.js';
import { HabitatsService } from '../habitats/habitats.service.js';
import {
  compareQuery,
  createFish,
  fishCard,
  fishDetail,
  fishFilters,
  fishQuery,
  foodWeb,
  searchQuery,
  THREATENED,
  updateFish,
  type FishFilters,
  type FishInput,
  type FishQuery,
} from './fish.schemas.js';
import { FishService } from './fish.service.js';

const page = pageOf(fishCard);
const cards = dataOf(z.array(fishCard));
const card = dataOf(fishCard);
const detail = dataOf(fishDetail);
const slugParam = z.object({ slug: z.string().trim().toLowerCase().max(120) });

const slugEntry = z.object({ slug: z.string(), updatedAt: z.iso.datetime() });
const slugsQuery = localeQuery.extend({ page: z.coerce.number().int().min(1).max(100).default(1) });

@ApiTags('Fish')
@Controller('fish')
export class FishController {
  constructor(
    private readonly fish: FishService,
    private readonly habitats: HabitatsService,
  ) {}

  @Get()
  @Docs('List species with combined filters, sorting and pagination', page)
  list(@Query({ schema: fishQuery }) query: FishQuery) {
    return this.fish.list(query, currentLocale());
  }

  @Get('search')
  @Docs('Ranked search that tolerates typos and missing accents', cards)
  async search(@Query({ schema: searchQuery }) { q, limit }: z.output<typeof searchQuery>) {
    return { data: await this.fish.search(q, limit) };
  }

  @Get('slugs')
  @Docs('Addresses of the species pages, ten thousand at a time, for sitemaps', dataOf(z.array(slugEntry)))
  async slugs(@Query({ schema: slugsQuery }) { page }: z.output<typeof slugsQuery>) {
    return { data: await this.fish.slugs(page) };
  }

  @Get('random')
  @Header('Cache-Control', 'no-store')
  @Docs('One species at random, among those that match the filters', card, { notFound: true })
  async random(@Query({ schema: fishFilters }) filters: FishFilters) {
    return { data: await this.fish.random(filters) };
  }

  @Get('today')
  @Docs('Fish of the day', card)
  async today(@Query({ schema: localeQuery }) _: unknown) {
    return { data: await this.fish.today() };
  }

  @Get('featured')
  @Docs('Species with a hand-written profile', page)
  featured(@Query({ schema: fishQuery }) query: FishQuery) {
    return this.fish.list({ ...query, featured: true }, currentLocale());
  }

  @Get('endangered')
  @Docs('Species assessed by the IUCN as Critically Endangered, Endangered or Vulnerable', page)
  endangered(@Query({ schema: fishQuery }) query: FishQuery) {
    const iucn = query.iucn?.filter((category) => (THREATENED as readonly string[]).includes(category));
    return this.fish.list({ ...query, iucn: iucn?.length ? iucn : [...THREATENED] }, currentLocale());
  }

  @Get('freshwater')
  @Docs('Species that live in fresh water', page)
  freshwater(@Query({ schema: fishQuery }) query: FishQuery) {
    return this.fish.list({ ...query, water: ['FRESH'] }, currentLocale());
  }

  @Get('saltwater')
  @Docs('Species that live in the sea', page)
  saltwater(@Query({ schema: fishQuery }) query: FishQuery) {
    return this.fish.list({ ...query, water: ['SALT'] }, currentLocale());
  }

  @Get('aquarium')
  @Docs('Species that can live in a home aquarium', page)
  aquarium(@Query({ schema: fishQuery }) query: FishQuery) {
    return this.fish.list({ suitability: ['SUITABLE', 'EXPERT_ONLY'], ...withoutUndefined(query) }, currentLocale());
  }

  @Get('habitats')
  @Docs('Habitats with the number of species in each one', habitatList)
  async habitatList(@Query({ schema: localeQuery }) _: unknown) {
    return { data: await this.habitats.list(currentLocale()) };
  }

  @Get('compare')
  @Docs('Full records of two to four species, in the order requested', dataOf(z.array(fishDetail)), { notFound: true })
  async compare(@Query({ schema: compareQuery }) { ids }: z.output<typeof compareQuery>) {
    return { data: await this.fish.compare(ids, currentLocale()) };
  }

  @Get('predators/:id')
  @Docs('Recorded predators and prey of a species', dataOf(foodWeb), { notFound: true })
  async predators(@Param({ schema: idParam }) { id }: z.output<typeof idParam>) {
    return { data: await this.fish.foodWeb(id) };
  }

  @Get('slug/:slug')
  @Docs('Full record of a species by slug', detail, { notFound: true })
  async bySlug(
    @Param({ schema: slugParam }) { slug }: z.output<typeof slugParam>,
    @Query({ schema: localeQuery }) _: unknown,
  ) {
    return { data: await this.fish.detail({ slug }, currentLocale()) };
  }

  @Get(':id')
  @Docs('Full record of a species', detail, { notFound: true })
  async byId(@Param({ schema: idParam }) { id }: z.output<typeof idParam>, @Query({ schema: localeQuery }) _: unknown) {
    return { data: await this.fish.detail({ id }, currentLocale()) };
  }

  @Get(':id/related')
  @Docs('Closest relatives in the catalogue', cards, { notFound: true })
  async related(@Param({ schema: idParam }) { id }: z.output<typeof idParam>) {
    return { data: await this.fish.related(id) };
  }

  @Post()
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  @ApiOperation({ summary: 'Create a species' })
  @ApiCreatedResponse({ description: 'Created', standardSchema: detail })
  @ApiUnauthorizedResponse({ description: 'Missing or wrong key', standardSchema: errorBody })
  @ApiConflictResponse({ description: 'The scientific name is taken', standardSchema: errorBody })
  async create(@Body({ schema: createFish }) input: FishInput) {
    return { data: await this.fish.create(input, currentLocale()) };
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  @Docs('Change the given fields of a species', detail, { notFound: true })
  @ApiUnauthorizedResponse({ description: 'Missing or wrong key', standardSchema: errorBody })
  async update(
    @Param({ schema: idParam }) { id }: z.output<typeof idParam>,
    @Body({ schema: updateFish }) input: FishInput,
  ) {
    return { data: await this.fish.update(id, input, currentLocale()) };
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  @ApiOperation({ summary: 'Delete a species and everything attached to it' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiUnauthorizedResponse({ description: 'Missing or wrong key', standardSchema: errorBody })
  async remove(@Param({ schema: idParam }) { id }: z.output<typeof idParam>) {
    await this.fish.remove(id);
  }
}

const withoutUndefined = <T extends object>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as T;
