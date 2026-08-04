#!/usr/bin/env node
/**
 * validate-sw-precache.mjs — verify the service-worker precache lists
 * (REQUIRED_ASSETS + OPTIONAL_ASSETS) reference routes that actually exist in
 * the built output.
 *
 * The precache list is maintained by hand, so it can silently drift from the
 * real route set (e.g. a renamed Knowledge-Graph explorer leaving a dead entry
 * behind). This gate runs after `npm run build` and fails if any listed path is
 * not present in hybrid-cloud/.firebase-public.
 *
 * Usage: node scripts/validate-sw-precache.mjs   (wired into `npm run check`)
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const swPath = join(root, 'sw.js');
const outDir = join(root, 'hybrid-cloud', '.firebase-public');

if (!existsSync(outDir)) {
  console.error('[validate-sw-precache] deploy output not found — run `npm run build` first');
  process.exit(1);
}

const sw = readFileSync(swPath, 'utf8');

function parseList(name) {
  const m = sw.match(new RegExp(`const ${name} = \\[(.*?)\\];`, 's'));
  if (!m) throw new Error(`could not parse ${name} from sw.js`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

function exists(route) {
  if (route === '/') return existsSync(join(outDir, 'index.html'));
  const file = join(outDir, ...route.split('/').filter(Boolean));
  if (existsSync(file)) return true; // file (e.g. /projects/x.html)
  if (existsSync(join(file, 'index.html'))) return true; // directory route
  return false;
}

const required = parseList('REQUIRED_ASSETS');
const optional = parseList('OPTIONAL_ASSETS');
const dead = [];

for (const route of [...required, ...optional]) {
  if (!exists(route)) dead.push(route);
}

console.log(
  `[validate-sw-precache] ${required.length} required + ${optional.length} optional assets checked`,
);
if (dead.length) {
  console.error(`[validate-sw-precache] FAILED — ${dead.length} precache path(s) not in the build output:`);
  for (const d of dead) console.error(`  - ${d}`);
  process.exit(1);
}
console.log('[validate-sw-precache] OK — every precache path exists in the build output');
