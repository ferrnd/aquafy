/**
 * Writes a small copy of every cutout before the site starts or is built. Hosts bill
 * or cap images converted on request, and there are over a thousand cutouts.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const from = resolve(import.meta.dirname, '../public/fish');
const to = resolve(from, 'small');
mkdirSync(to, { recursive: true });
const missing = readdirSync(from).filter((name) => name.endsWith('.webp') && !existsSync(resolve(to, name)));
// shortcut: a cutout that changed keeps its old copy on a developer's machine, delete public/fish/small to renew them.
for (let index = 0; index < missing.length; index += 8) {
  await Promise.all(
    missing.slice(index, index + 8).map((name) => sharp(resolve(from, name)).resize({ width: 400, withoutEnlargement: true }).webp({ quality: 82 }).toFile(resolve(to, name))),
  );
}
console.log(`${missing.length} small cutouts written`);
