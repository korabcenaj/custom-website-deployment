#!/usr/bin/env node
/**
 * sync-kg.mjs — regenerate the read-only engineering-portal data set.
 *
 * The portfolio is a read-only consumer of the AETHEL Knowledge Graph (SSOT).
 * All engineering content on the portal originates from `knowledge-graph.json`,
 * which is produced here by the `kg` CLI in the cloud repo. Nothing is
 * hand-edited in the portfolio.
 *
 *   npm run kg:sync   (or: node scripts/sync-kg.mjs)
 *
 * Resolution: the cloud repo is expected at <portfolio>/../../cloud. Override
 * with KG_REPO=/path/to/cloud/knowledge-graph or KG_CLI=/path/to/kg.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PORTFOLIO_ROOT = resolve(HERE, '..');
const OUT = join(PORTFOLIO_ROOT, 'src', 'data', 'kg', 'knowledge-graph.json');

function resolveCli() {
  if (process.env.KG_CLI && existsSync(process.env.KG_CLI)) return process.env.KG_CLI;
  const candidates = [
    process.env.KG_REPO,
    resolve(PORTFOLIO_ROOT, '..', '..', 'cloud', 'knowledge-graph', 'dist', 'src', 'cli.js'),
  ].filter(Boolean);
  for (const c of candidates) {
    const cli = join(c, 'dist', 'src', 'cli.js');
    const direct = existsSync(cli) ? cli : c;
    if (existsSync(direct)) return direct;
  }
  throw new Error(
    'Could not locate the knowledge-graph CLI. Run the cloud repo build first, or set KG_REPO/KG_CLI.',
  );
}

const cli = resolveCli();
const args = ['export', '--out', OUT];
const catalogDir = resolve(cli, '..', '..', '..', '..', 'catalog');
if (existsSync(catalogDir)) args.push('--catalog', catalogDir);

execFileSync(process.execPath, [cli, ...args], { stdio: 'inherit' });

// Sanitize machine-specific absolute paths from the committed artifact so the
// exported JSON stays portable (catalogDir is informational metadata only and
// is never rendered). Replace the host path with the repo-relative location of
// the source catalog.
const raw = readFileSync(OUT, 'utf8');
const sanitized = raw.replace(
  /"catalogDir":\s*"[^"]*\/catalog"/,
  '"catalogDir": "../../cloud/catalog"',
);
if (sanitized !== raw) writeFileSync(OUT, sanitized);

console.log(`[kg:sync] regenerated ${OUT} from ${cli}`);
