import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { pageOf } from '../src/common/schemas.js';
import { fishCard, fishDetail } from '../src/fish/fish.schemas.js';
import { question } from '../src/quiz/quiz.schemas.js';
import { setup } from '../src/setup.js';

/** Runs against PostgreSQL loaded with the snapshot of the repository. */
let app: NestExpressApplication;
const get = (path: string) => request(app.getHttpServer()).get(`/api/v1${path}`);
const ADMIN = { 'x-api-key': 'test-admin-key-0123456789' };
type Card = z.output<typeof fishCard>;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = setup(module.createNestApplication<NestExpressApplication>({ logger: false }));
  await app.init();
});
afterAll(() => app.close());

describe('GET /fish', () => {
  it('returns a page that follows the documented contract', async () => {
    const { body } = await get('/fish?perPage=100').expect(200);
    pageOf(fishCard).parse(body);
    expect(body.data).toHaveLength(100);
    expect(body.meta.total).toBeGreaterThan(30_000);
  });

  it('never repeats a species across pages', async () => {
    const pages = await Promise.all([1, 2, 3].map((page) => get(`/fish?perPage=50&page=${page}&sort=length`)));
    const ids = pages.flatMap(({ body }) => body.data.map((fish: Card) => fish.id));
    expect(new Set(ids).size).toBe(150);
  });

  it('combines filters', async () => {
    const { body } = await get('/fish?water=FRESH&country=BR&family=characidae,cichlidae&maxLength=10&perPage=50').expect(200);
    expect(body.meta.total).toBeGreaterThan(50);
    for (const fish of body.data as Card[]) {
      expect(fish.waters).toContain('FRESH');
      expect(['Characidae', 'Cichlidae']).toContain(fish.family.name);
      expect(fish.maxLengthCm).toBeLessThanOrEqual(10);
    }
  });

  it('finds names in Portuguese without accents', async () => {
    const { body } = await get('/fish').query({ q: 'acara bandeira' }).expect(200);
    expect(body.data.map((fish: Card) => fish.scientificName)).toContain('Pterophyllum scalare');
  });

  it('finds plurals and names with a hyphen', async () => {
    const [sharks, clownfishes] = await Promise.all(['tubarões', 'peixes-palhaço'].map((q) => get('/fish/search').query({ q, locale: 'pt-BR' }).expect(200)));
    expect(sharks!.body.data[0].names.pt).toMatch(/tubarão/i);
    expect(clownfishes!.body.data[0].names.pt).toMatch(/peixe-palhaço/i);
  });

  it('separates the kinds of animal', async () => {
    const { body } = await get('/fish?group=MAMMAL,JELLYFISH&perPage=100').expect(200);
    pageOf(fishCard).parse(body);
    expect(new Set(body.data.map((animal: Card) => animal.group))).toEqual(new Set(['MAMMAL', 'JELLYFISH']));
    const { body: whale } = await get('/fish/search').query({ q: 'baleia azul', locale: 'pt-BR' }).expect(200);
    expect(whale.data[0].scientificName).toBe('Balaenoptera musculus');
  });

  it('lists extinct animals with the time they lived', async () => {
    const { body } = await get('/fish?extinct=true&perPage=100').expect(200);
    const megalodon = body.data.find((animal: Card) => animal.scientificName === 'Otodus megalodon');
    expect(megalodon.lived).toEqual({ fromMa: 23, toMa: 3.6 });
    for (const animal of body.data as Card[]) expect(animal.lived !== null || ['EX', 'EW'].includes(animal.iucn)).toBe(true);
  });

  it('sorts by observed price', async () => {
    const { body } = await get('/fish?sort=price&maxPrice=20&perPage=5').expect(200);
    expect(body.data.length).toBe(5);
    const { body: expensive } = await get('/fish?sort=-price&perPage=1').expect(200);
    expect(expensive.data[0].scientificName).toBe('Zebrasoma flavescens');
  });

  it('treats wildcards and quotes as plain text', async () => {
    for (const q of ['%', "' OR 1=1 --", '_']) {
      const { body } = await get('/fish').query({ q }).expect(200);
      expect(body.meta.total).toBeLessThan(1000);
      await get('/fish/search').query({ q: `${q}${q}` }).expect(200);
    }
  });

  it.each(['perPage=101', 'page=0', 'iucn=XX', 'minLength=abc', 'sort=popularity;drop'])('rejects %s', async (query) => {
    const { body } = await get(`/fish?${query}`).expect(400);
    expect(body.error.code).toBe('VALIDATION_FAILED');
    // Items of a list are reported with their position, such as "iucn.0".
    expect(body.error.details[0].path.split('.')[0]).toBe(query.split('=')[0]);
  });

  it('explains errors in Portuguese', async () => {
    const { body, headers } = await get('/fish?page=0').set('Accept-Language', 'pt-BR,pt;q=0.9').expect(400);
    expect(headers['content-language']).toBe('pt-BR');
    expect(body.error.message).toBe('Alguns parâmetros são inválidos.');
    expect(body.error.details[0].message).toMatch(/^Pequeno demais/);
  });
});

describe('collections', () => {
  it.each([
    ['endangered', (fish: Card) => ['CR', 'EN', 'VU'].includes(fish.iucn)],
    ['freshwater', (fish: Card) => fish.waters.includes('FRESH')],
    ['saltwater', (fish: Card) => fish.waters.includes('SALT')],
    ['aquarium', (fish: Card) => ['SUITABLE', 'EXPERT_ONLY'].includes(fish.suitability ?? '')],
  ])('/fish/%s only lists matching species', async (path, matches) => {
    const { body } = await get(`/fish/${path}?perPage=40`).expect(200);
    expect(body.data.length).toBeGreaterThan(20);
    expect((body.data as Card[]).every(matches)).toBe(true);
  });

  it('draws random species that respect the filters', async () => {
    const { body } = await get('/fish/random?water=SALT&withPhotos=true').expect(200);
    expect(body.data.waters).toContain('SALT');
  });

  it('keeps the fish of the day stable', async () => {
    const [first, second] = await Promise.all([get('/fish/today'), get('/fish/today')]);
    expect(first.body.data.id).toBe(second.body.data.id);
  });
});

describe('GET /fish/search', () => {
  it.each([
    ['betta', 'Betta splendens'],
    ['tubarao branco', 'Carcharodon carcharias'],
    ['Paracheirodon innesii', 'Paracheirodon innesi'],
    ['pirarucu', 'Arapaima gigas'],
  ])('finds %s', async (q, expected) => {
    const { body } = await get('/fish/search').query({ q }).expect(200);
    expect(body.data.slice(0, 3).map((fish: Card) => fish.scientificName)).toContain(expected);
  });
});

describe('species record', () => {
  it('follows the contract, by slug and by id', async () => {
    const { body } = await get('/fish/slug/betta-splendens').expect(200);
    const fish = fishDetail.parse(body.data);
    expect(fish).toMatchObject({ iucn: 'VU', taxonomy: { family: 'Osphronemidae' }, notices: ['THREATENED'] });
    expect(fish.prices.every((price) => price.currency === 'BRL' && price.min <= price.max)).toBe(true);
    const byId = await get(`/fish/${fish.id}`).expect(200);
    expect(byId.body).toEqual(body);
  });

  it('serves texts in the requested language', async () => {
    const summary = async (locale: string) => {
      const { body } = await get(`/fish/slug/betta-splendens?locale=${locale}`).expect(200);
      return body.data.texts.find((text: { section: string }) => text.section === 'SUMMARY');
    };
    expect(await summary('pt-BR')).toMatchObject({ locale: 'pt', provenance: 'EDITORIAL' });
    expect(await summary('en')).toMatchObject({ locale: 'en', provenance: 'EDITORIAL' });
  });

  it('credits every photo', async () => {
    const { body } = await get('/fish/slug/amphiprion-ocellaris').expect(200);
    expect(body.data.images.length).toBeGreaterThan(0);
    for (const image of body.data.images) {
      expect(image.author).toBeTruthy();
      expect(image.license).not.toMatch(/ND/);
      expect(image.sourceUrl).toMatch(/^https:/);
    }
  });

  it('answers 404 for unknown species and addresses', async () => {
    const { body } = await get('/fish/999999999').expect(404);
    expect(body.error.code).toBe('SPECIES_NOT_FOUND');
    await get('/fish/slug/nope').expect(404);
    await get('/nope').expect(404);
    await get('/fish/abc').expect(400);
  });

  it('lists predators, prey and relatives', async () => {
    const { body } = await get('/fish/slug/thunnus-albacares');
    const web = await get(`/fish/predators/${body.data.id}`).expect(200);
    expect(web.body.data.preyTotal).toBeGreaterThan(0);
    const related = await get(`/fish/${body.data.id}/related`).expect(200);
    expect(related.body.data).toHaveLength(8);
    expect(related.body.data[0].scientificName).toMatch(/^Thunnus /);
  });
});

describe('tools', () => {
  const idsOf = async (...slugs: string[]) =>
    Promise.all(slugs.map(async (slug) => (await get(`/fish/slug/${slug}`)).body.data.id as number));

  it('tells native species from introduced ones', async () => {
    const carp = '/fish?country=BR&family=cyprinidae&q=cyprinus carpio';
    expect((await get(carp).expect(200)).body.meta.total).toBeGreaterThan(0);
    expect((await get(`${carp}&native=true`).expect(200)).body.meta.total).toBe(0);
  });

  it('lists every address once for the sitemap', async () => {
    const [first, last] = await Promise.all([get('/fish/slugs?page=1').expect(200), get('/fish/slugs?page=4').expect(200)]);
    expect(first.body.data).toHaveLength(10_000);
    expect(last.body.data.length).toBeGreaterThan(0);
    expect(new Set(first.body.data.map((row: { slug: string }) => row.slug)).size).toBe(10_000);
  });

  it('compares species in the requested order', async () => {
    const ids = await idsOf('rhincodon-typus', 'paracheirodon-innesi');
    const { body } = await get(`/fish/compare?ids=${ids}`).expect(200);
    expect(body.data.map((fish: Card) => fish.id)).toEqual(ids);
    await get(`/fish/compare?ids=${ids[0]}`).expect(400);
  });

  it('judges aquarium compatibility', async () => {
    const good = await idsOf('paracheirodon-innesi', 'corydoras-aeneus');
    const { body } = await get(`/compatibility?ids=${good}&volume=100`).expect(200);
    expect(body.data.verdict).toBe('COMPATIBLE');
    const bad = await idsOf('paracheirodon-innesi', 'amphiprion-ocellaris');
    const { body: conflict } = await get(`/compatibility?ids=${bad}`).expect(200);
    expect(conflict.data.verdict).toBe('INCOMPATIBLE');
  });

  it.each(['easy', 'medium', 'hard'])('builds a %s quiz with one right answer', async (level) => {
    const { body } = await get(`/quiz?level=${level}&count=10`).expect(200);
    expect(body.data).toHaveLength(10);
    for (const item of body.data) {
      const { options, answer } = question.parse(item);
      expect(new Set(options).size).toBe(options.length);
      expect(options[answer]).toBeDefined();
    }
  });
});

describe('reference data', () => {
  it('counts species by habitat, family, order and country', async () => {
    const [habitats, families, orders, countries] = await Promise.all(
      ['/habitats?locale=pt', '/families?perPage=5', '/orders', '/countries'].map((path) => get(path).expect(200)),
    );
    expect(habitats!.body.data).toHaveLength(15);
    expect(families!.body.data[0].speciesCount).toBeGreaterThan(1000);
    expect(orders!.body.data.length).toBeGreaterThan(50);
    expect(countries!.body.data.find((country: { iso2: string }) => country.iso2 === 'BR').speciesCount).toBeGreaterThan(3000);
  });

  it('computes statistics that agree with the catalogue', async () => {
    const { body } = await get('/statistics').expect(200);
    const { totals, iucn } = body.data;
    expect(iucn.reduce((sum: number, row: { count: number }) => sum + row.count, 0)).toBe(totals.species);
    const { body: threatened } = await get('/fish/endangered?perPage=1');
    expect(threatened.meta.total).toBe(totals.threatened);
  });

  it('translates the glossary', async () => {
    const [en, pt] = await Promise.all([get('/glossary?locale=en'), get('/glossary?locale=pt-BR')]);
    expect(en.body.data).toHaveLength(pt.body.data.length);
    expect(en.body.data[0].definition).not.toBe(pt.body.data[0].definition);
  });

  it('reports health and sources', async () => {
    await get('/health').expect(200, /"status":"ok"/);
    const { body } = await get('/sources').expect(200);
    expect(body.data.map((source: { id: string }) => source.id)).toContain('fishbase');
  });
});

describe('species management', () => {
  const fish = { scientificName: 'Testus aquafyensis', family: 'cichlidae', waters: ['FRESH'], namePt: 'Peixe de teste' };
  const send = (method: 'post' | 'patch' | 'delete', path: string) => request(app.getHttpServer())[method](`/api/v1${path}`);

  it('requires the key', async () => {
    await send('post', '/fish').send(fish).expect(401);
    await send('delete', '/fish/1').set('x-api-key', 'wrong-key-wrong-key').expect(401);
  });

  it('creates, updates, finds and deletes a species', async () => {
    const created = await send('post', '/fish').set(ADMIN).send(fish).expect(201);
    const { id } = created.body.data;
    try {
      expect(created.body.data).toMatchObject({ slug: 'testus-aquafyensis', externalIds: { fishbase: null } });
      await send('post', '/fish').set(ADMIN).send(fish).expect(409);
      const updated = await send('patch', `/fish/${id}`).set(ADMIN).send({ iucn: 'EN', habitats: ['lakes'] }).expect(200);
      expect(updated.body.data).toMatchObject({ iucn: 'EN', names: { pt: 'Peixe de teste' }, habitats: [{ slug: 'lakes' }] });
      const found = await get('/fish/search?q=peixe de teste');
      expect(found.body.data[0].id).toBe(id);
    } finally {
      await send('delete', `/fish/${id}`).set(ADMIN).expect(204);
    }
    await get(`/fish/${id}`).expect(404);
  });

  it('validates the body', async () => {
    const body = { ...fish, scientificName: 'not latin', depthMinM: -1, extra: true };
    const { body: answer } = await send('post', '/fish').set(ADMIN).send(body).expect(400);
    expect(answer.error.details.map((detail: { path: string }) => detail.path)).toEqual(
      expect.arrayContaining(['scientificName', 'depthMinM']),
    );
    await send('post', '/fish').set(ADMIN).send({ ...fish, tempMinC: 30, tempMaxC: 20 }).expect(400);
  });
});

describe('GET /legends', () => {
  it('finds a legend by any of its names and never lists it among the species', async () => {
    const { body } = await get('/legends').query({ q: 'cobra gra', locale: 'pt-BR' }).expect(200);
    expect(body.data.map((legend: { slug: string }) => legend.slug)).toEqual(['boiuna']);
    const { body: species } = await get('/fish/search').query({ q: 'kraken' }).expect(200);
    expect(species.data.map((animal: Card) => animal.names.en)).not.toContain('Kraken');
  });

  it('tells the story in the language of the reader, with real animals and sources', async () => {
    const { body } = await get('/legends/kraken?locale=pt-BR').expect(200);
    expect(body.data.story).toMatch(/Noruega/);
    expect(body.data.animals.map((animal: Card) => animal.scientificName)).toContain('Architeuthis dux');
    expect(body.data.sources.length).toBeGreaterThan(0);
    await get('/legends/nessuno').expect(404);
  });
});
