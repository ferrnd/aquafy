import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

export const snapshotDir = resolve(import.meta.dirname, '../../../packages/database/snapshot');

/** PostgreSQL CSV: an unquoted empty field is NULL, a quoted one is ''. */
export function csvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) {
    const items = value.map((item) => (typeof item === 'string' ? `"${item.replace(/["\\]/g, '\\$&')}"` : String(item)));
    return `"${`{${items.join(',')}}`.replaceAll('"', '""')}"`;
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return `"${value.replaceAll('"', '""')}"`;
  return String(value);
}

export async function writeTable(table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) throw new Error(`${table}: refusing to write an empty table`);
  const columns = Object.keys(rows[0]!);
  const lines = [columns.map((name) => `"${name}"`).join(',')];
  for (const row of rows) lines.push(columns.map((name) => csvField(row[name])).join(','));
  await mkdir(snapshotDir, { recursive: true });
  const data = gzipSync(`${lines.join('\n')}\n`, { level: 9 });
  await writeFile(resolve(snapshotDir, `${table}.csv.gz`), data);
  console.log(`${table}: ${rows.length} rows, ${Math.round(data.length / 1024)} KB`);
}
