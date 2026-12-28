import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { resolve } from 'node:path';
import { seaLife } from '../editorial.js';
import { cacheDir, get, isCached, writeCache } from '../http.js';

export const FISHBASE_VERSION = 'v25.04';
const BASE_URL = 'https://huggingface.co/datasets/cboettig/fishbase/resolve/main/data';
/** SeaLifeBase covers every other aquatic animal, with the tables of FishBase. */
const DATABASES = { fishbase: 'fb', sealifebase: 'slb' } as const;
type Database = keyof typeof DATABASES;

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

/** The same rows in both databases, or a table that only FishBase has. */
const FISHBASE_ONLY = new Set<FishBaseTable>(['countref', 'countrysubref', 'ecosystemref', 'alieninvasive']);

/** SeaLifeBase counts from 1 as well, so its ids move out of the way. */
export const SEA_LIFE_ID = 5_000_000;
const SHIFTS: [column: RegExp, by: number][] = [
  [/^(preyspec|spec|predat)code$/i, SEA_LIFE_ID],
  [/^famcode$/i, 10_000],
  [/^ordnum$/i, 20_000],
  [/^classnum$/i, 1_000],
  [/ref(no)?$/i, 1_000_000],
];

const path = (database: Database, table: FishBaseTable) => `${database}/${table}.parquet`;

export async function fetchFishBase() {
  const files = (Object.keys(DATABASES) as Database[]).flatMap((database) =>
    TABLES.filter((table) => database === 'fishbase' || !FISHBASE_ONLY.has(table)).map((table) => ({ database, table })),
  );
  await Promise.all(
    files
      .filter(({ database, table }) => !isCached(path(database, table)))
      .map(async ({ database, table }) => {
        const response = await get(`${BASE_URL}/${DATABASES[database]}/${FISHBASE_VERSION}/parquet/${table}.parquet`);
        await writeCache(path(database, table), new Uint8Array(await response.arrayBuffer()));
        console.log(`${database}: downloaded ${table}`);
      }),
  );
}

async function read(database: Database, table: FishBaseTable, columns?: string[]): Promise<Row[]> {
  const file = await asyncBufferFromFile(resolve(cacheDir, path(database, table)));
  return parquetReadObjects({ file, compressors, columns });
}

/** Codes of the animals listed in editorial/sea-life.json, and of their families, orders and classes. */
let chosen: Promise<Record<'species' | 'families' | 'orders' | 'classes', Set<unknown>>> | undefined;
async function choose() {
  const wanted = new Set(Object.values(seaLife()).flat());
  const species = (await read('sealifebase', 'species', ['SpecCode', 'Genus', 'Species', 'FamCode'])).filter((row) =>
    wanted.delete(`${row.Genus} ${row.Species}`),
  );
  if (wanted.size) throw new Error(`Not in SeaLifeBase: ${[...wanted].join(', ')}`);
  const familyIds = new Set(species.map((row) => row.FamCode));
  const orderIds = new Set((await read('sealifebase', 'families', ['FamCode', 'Ordnum'])).filter((row) => familyIds.has(row.FamCode)).map((row) => row.Ordnum));
  const classIds = new Set((await read('sealifebase', 'orders', ['Ordnum', 'ClassNum'])).filter((row) => orderIds.has(row.Ordnum)).map((row) => row.ClassNum));
  return { species: new Set(species.map((row) => row.SpecCode)), families: familyIds, orders: orderIds, classes: classIds };
}

export function shiftIds(row: Row): Row {
  return Object.fromEntries(
    Object.entries(row).map(([column, value]) => {
      // Prey and predators may be fishes, which keep their FishBase code.
      const isFish = /^(prey|predat)/i.test(column) && (row.PreySpecCodeDB ?? row.PredatCodeDB) === 'FB';
      const by = SHIFTS.find(([pattern]) => pattern.test(column))?.[1];
      return [column, by && !isFish && typeof value === 'number' && value > 0 ? value + by : value];
    }),
  );
}

const NO_NAME = 'Not assigned';
const REPTILES = { id: 2033, unnamed: 2187 };

/** SeaLifeBase leaves the class of turtles and snakes, and the order of some families, without a name. */
function nameGroups(row: Row) {
  if (row.ClassNum === REPTILES.unnamed) row.ClassNum = REPTILES.id;
  if (row.Order === NO_NAME) row.Order = `Incertae sedis ${row.Ordnum}`;
}

/** Rows of FishBase, followed by those of the chosen animals of SeaLifeBase. */
export async function readTable(table: FishBaseTable, columns?: string[]): Promise<Row[]> {
  const fishes = await read('fishbase', table, columns);
  if (FISHBASE_ONLY.has(table)) return fishes;
  if (table === 'fooditems') {
    for (const row of fishes) if (!row.PreySpecCode && row.PreySpecCodeSLB) row.PreySpecCode = Number(row.PreySpecCodeSLB) + SEA_LIFE_ID;
  }
  const { species, families, orders, classes } = await (chosen ??= choose());
  const isChosen = (row: Row) => {
    if (table === 'refrens') return true;
    if (table === 'families') return families.has(row.FamCode);
    if (table === 'orders') return orders.has(row.Ordnum);
    if (table === 'classes') return classes.has(row.ClassNum);
    return species.has(row.SpecCode ?? row.Speccode);
  };
  const others = (await read('sealifebase', table, columns)).filter(isChosen).map(shiftIds);
  if (table === 'classes') return [...fishes, ...others.filter((row) => row.Class !== NO_NAME)];
  if (table === 'orders' || table === 'families') others.forEach(nameGroups);
  return [...fishes, ...others];
}
