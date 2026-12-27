import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { resolve } from 'node:path';
import { cacheDir, get, isCached, writeCache } from '../http.js';

export const FISHBASE_VERSION = 'v25.04';
const BASE_URL = `https://huggingface.co/datasets/cboettig/fishbase/resolve/main/data/fb/${FISHBASE_VERSION}/parquet`;

const TABLES = [
  'species',
  'stocks',
  'families',
  'orders',
  'classes',
  'synonyms',
  'comnames',
  'country',
  'countref',
  'countrysub',
  'countrysubref',
  'ecology',
  'ecosystem',
  'ecosystemref',
  'predats',
  'fooditems',
  'spawning',
  'reproduc',
  'maturity',
  'morphdat',
  'refrens',
  'alieninvasive',
] as const;
export type FishBaseTable = (typeof TABLES)[number];
export type Row = Record<string, unknown>;

const path = (table: FishBaseTable) => `fishbase/${table}.parquet`;

export async function fetchFishBase() {
  await Promise.all(
    TABLES.filter((table) => !isCached(path(table))).map(async (table) => {
      const response = await get(`${BASE_URL}/${table}.parquet`);
      await writeCache(path(table), new Uint8Array(await response.arrayBuffer()));
      console.log(`fishbase: downloaded ${table}`);
    }),
  );
}

export async function readTable(table: FishBaseTable, columns?: string[]): Promise<Row[]> {
  const file = await asyncBufferFromFile(resolve(cacheDir, path(table)));
  return parquetReadObjects({ file, compressors, columns });
}
