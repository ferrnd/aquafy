/**
 * Loads the data snapshot into PostgreSQL in one transaction.
 *
 * Safe to run again: records with their own id are updated in place, and the
 * details of each imported species are replaced as a whole. Species created
 * through the API are not touched.
 */
import { createReadStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import pg from 'pg';
import { from as copyFrom } from 'pg-copy-streams';

const snapshotDir = resolve(import.meta.dirname, '../snapshot');

/** Parents come before children. `key` is the conflict target of the upsert. */
const SHARED_TABLES: [table: string, key: string[]][] = [
  ['DataSource', ['id']],
  ['TaxonClass', ['id']],
  ['TaxonOrder', ['id']],
  ['Family', ['id']],
  ['Country', ['id']],
  ['Region', ['id']],
  ['WaterBody', ['id']],
  ['Habitat', ['id']],
  ['HabitatTranslation', ['habitatId', 'locale']],
  ['GlossaryTerm', ['id']],
  ['GlossaryTranslation', ['termId', 'locale']],
  ['Reference', ['id']],
  ['FishSpecies', ['id']],
  ['Legend', ['id']],
];

const SPECIES_TABLES = [
  'CommonName',
  'Synonym',
  'SpeciesText',
  'SpeciesHabitat',
  'SpeciesCountry',
  'SpeciesRegion',
  'SpeciesWaterBody',
  'Diet',
  'FoodItem',
  'Reproduction',
  'Conservation',
  'Threat',
  'AquariumProfile',
  'PriceEstimate',
  'SpeciesImage',
  'SpeciesReference',
];

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

async function columnsOf(table: string) {
  let header = '';
  for await (const chunk of createReadStream(resolve(snapshotDir, `${table}.csv.gz`)).pipe(createGunzip())) {
    header += String(chunk);
    if (header.includes('\n')) break;
  }
  return header.slice(0, header.indexOf('\n')).split(',').map((name) => name.replaceAll('"', ''));
}

async function copy(client: pg.Client, table: string, target: string) {
  const columns = (await columnsOf(table)).map(quote).join(', ');
  await pipeline(
    createReadStream(resolve(snapshotDir, `${table}.csv.gz`)),
    createGunzip(),
    client.query(copyFrom(`COPY ${quote(target)} (${columns}) FROM STDIN WITH (FORMAT csv, HEADER true)`)),
  );
}

async function upsert(client: pg.Client, table: string, key: string[]) {
  const staging = `staging_${table}`;
  const columns = await columnsOf(table);
  await client.query(`CREATE TEMP TABLE ${quote(staging)} (LIKE ${quote(table)} INCLUDING DEFAULTS) ON COMMIT DROP`);
  await copy(client, table, staging);
  const list = columns.map(quote).join(', ');
  const updates = columns.filter((name) => !key.includes(name)).map((name) => `${quote(name)} = EXCLUDED.${quote(name)}`);
  await client.query(
    `INSERT INTO ${quote(table)} (${list}) SELECT ${list} FROM ${quote(staging)}
     ON CONFLICT (${key.map(quote).join(', ')}) DO UPDATE SET ${updates.join(', ')}`,
  );
}

export async function seed(connectionString: string) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    for (const [table, key] of SHARED_TABLES) await upsert(client, table, key);
    for (const table of SPECIES_TABLES) {
      await client.query(
        `DELETE FROM ${quote(table)} WHERE "speciesId" IN (SELECT "id" FROM "staging_FishSpecies")`,
      );
      await copy(client, table, table);
    }
    await client.query(
      `DELETE FROM "FeedingInteraction" WHERE "predatorId" IN (SELECT "id" FROM "staging_FishSpecies")
       OR "preyId" IN (SELECT "id" FROM "staging_FishSpecies")`,
    );
    await copy(client, 'FeedingInteraction', 'FeedingInteraction');
    await client.query('DELETE FROM "LegendSpecies"');
    await copy(client, 'LegendSpecies', 'LegendSpecies');
    await client.query('COMMIT');
    await client.query('ANALYZE');
    const { rows } = await client.query<{ species: string; images: string }>(
      `SELECT (SELECT count(*) FROM "FishSpecies") AS species, (SELECT count(*) FROM "SpeciesImage") AS images`,
    );
    console.log(`Database ready: ${rows[0]!.species} species, ${rows[0]!.images} images.`);
  } finally {
    // Closing the connection rolls back a transaction that did not commit.
    await client.end();
  }
}

const envFile = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Copy .env.example to .env.');
await seed(process.env.DATABASE_URL);
