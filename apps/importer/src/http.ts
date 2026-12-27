import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export const cacheDir = resolve(import.meta.dirname, '../../../.cache');

/** Optional URL or email sent to the sources. Never sent unless it is set. */
const contact = process.env.IMPORTER_CONTACT;
// Says nothing about who runs it unless they fill in IMPORTER_CONTACT.
const USER_AGENT = `species-data-importer/0.1${contact ? ` (${contact})` : ''}`;

/**
 * Wikimedia allows 10 requests per minute, over all of its sites, to clients
 * without contact details and 200 to those with them. The coverage follows.
 * https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits
 */
export const wikimedia = contact
  ? { intervalMs: 400, speciesLimit: Infinity }
  : { intervalMs: 6500, speciesLimit: 3060 };

/** GET with retries. Honours Retry-After and backs off on 429 and 5xx. */
export async function get(url: string, headers: Record<string, string> = {}): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    let failure: string;
    let waitSeconds = 2 ** attempt;
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': USER_AGENT, ...headers },
        signal: AbortSignal.timeout(120_000),
      });
      if (response.ok) return response;
      failure = `HTTP ${response.status}`;
      if (response.status < 500 && response.status !== 429) throw new Error(`${failure} for ${url}`);
      waitSeconds = Number(response.headers.get('retry-after')) || waitSeconds;
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('HTTP ')) throw error;
      failure = String(error);
    }
    if (attempt === 5) throw new Error(`${failure} for ${url}`);
    await sleep(waitSeconds * 1000);
  }
}

/** Writes through a temporary file so an interrupted run never leaves half a file. */
export async function writeCache(path: string, data: string | Uint8Array) {
  const target = resolve(cacheDir, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(`${target}.tmp`, data);
  await rename(`${target}.tmp`, target);
}

export function readCache(path: string) {
  return readFile(resolve(cacheDir, path), 'utf8');
}

export function isCached(path: string) {
  return existsSync(resolve(cacheDir, path));
}

/**
 * Fetches `items` in batches, one request at a time and at most one request per
 * `intervalMs`. Every batch is cached, so an interrupted run resumes.
 */
export async function fetchInBatches<T extends { matchedByName: boolean }, R>(options: {
  name: string;
  items: T[];
  size: number;
  intervalMs: number;
  fetchBatch: (batch: T[]) => Promise<R[]>;
}): Promise<R[]> {
  // Species matched by name keep batches of their own, so finding more of them never shifts the others.
  const linked = options.items.filter((item) => !item.matchedByName);
  const byName = options.items.filter((item) => item.matchedByName);
  if (linked.length && byName.length) {
    return [...(await fetchInBatches({ ...options, items: linked })), ...(await fetchInBatches({ ...options, items: byName }))];
  }
  const { items, size, intervalMs, fetchBatch } = options;
  const name = byName.length ? `${options.name}-by-name` : options.name;
  const results: R[] = [];
  const total = Math.ceil(items.length / size);
  for (let index = 0; index < total; index++) {
    const path = `${name}/${String(index).padStart(5, '0')}.json`;
    if (!isCached(path)) {
      const started = Date.now();
      const batch = await fetchBatch(items.slice(index * size, (index + 1) * size));
      await writeCache(path, JSON.stringify(batch));
      if (index % 25 === 0) console.log(`${name}: batch ${index + 1}/${total}`);
      await sleep(Math.max(0, intervalMs - (Date.now() - started)));
    }
    results.push(...(JSON.parse(await readCache(path)) as R[]));
  }
  return results;
}
