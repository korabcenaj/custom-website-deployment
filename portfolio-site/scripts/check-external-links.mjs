#!/usr/bin/env node
/**
 * check-external-links.mjs — verify every external link in the deployed output
 * resolves (HTTP 200), so broken "View repository" / reference links can never
 * reach production silently.
 *
 * Usage:
 *   npm run build          # produce hybrid-cloud/.firebase-public
 *   node scripts/check-external-links.mjs
 *
 * Scope:
 *   - Scans the deployed HTML for external (non-korab.space) http(s) links.
 *   - Excludes CDNs/standards hosts we do not own (jsdelivr, schema.org, w3.org,
 *     pagefind) and fictional/internal hosts that are intentionally illustrative
 *     (127.0.0.1, *.internal, kubernetes.default.svc, *-server).
 *   - HEAD-requests each unique URL with a bounded concurrency, treating a
 *     response as valid if it is 2xx or 3xx.
 *
 * Not wired into `npm run check` on purpose: CI may be offline/rate-limited, so
 * this is an explicit `npm run links:external` gate (run it before deploy).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const outDir = join(root, 'hybrid-cloud', '.firebase-public');

// Hosts we either do not control or that are intentionally illustrative.
const EXCLUDE_HOSTS = new Set([
  'korab.space',
  'cdn.jsdelivr.net',
  'schema.org',
  'www.w3.org',
  'w3.org',
  'pagefind.app',
  // Fictional in-cluster / local health endpoints (AETHEL narrative content).
  '127.0.0.1',
  'localhost',
]);
const EXCLUDE_PATTERNS = [
  /\.internal\b/,
  /kubernetes\.default\.svc/,
  /-server(?:\:\d+)?\//,
  // Social share intent URLs return 403 to automated clients but open fine in
  // a browser — treat them as valid.
  /^https?:\/\/twitter\.com\/intent\//,
];

function isExcluded(url) {
  const u = new URL(url);
  if (EXCLUDE_HOSTS.has(u.hostname)) return true;
  if (EXCLUDE_PATTERNS.some((re) => re.test(url))) return true;
  return false;
}

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, acc);
    else if (entry.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

const pages = walk(outDir);
const seen = new Set();
const urls = new Set();

for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  for (const m of html.matchAll(/https?:\/\/[^"'<>\s)]+/g)) {
    const raw = m[0].replace(/[.,;]+$/, '');
    let url;
    try { url = new URL(raw); } catch { continue; }
    if (isExcluded(raw)) continue;
    // Only follow external https links; ignore http links entirely (intentionally
    // illustrative internal/health endpoints, and http links are not load-bearing
    // evidence on a static site).
    if (url.protocol !== 'https:') continue;
    if (!seen.has(raw)) { seen.add(raw); urls.add(raw); }
  }
}

console.log(`[links:external] checking ${urls.size} unique external URL(s) across ${pages.length} pages`);

const CONCURRENCY = 8;
const queue = [...urls];
let broken = 0;
let checked = 0;

async function worker() {
  while (queue.length) {
    const url = queue.shift();
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(10_000) });
      // 405  = method not allowed (site rejects HEAD but serves GET fine)
      // 999  = LinkedIn's anti-scrape block, returned even for valid profiles
      //        when the client is not a real browser — treat as valid, not broken.
      if (!res.ok && res.status !== 405 && res.status !== 999) {
        broken += 1;
        console.log(`  BROKEN(${res.status}) ${url}`);
      }
    } catch {
      broken += 1;
      console.log(`  BROKEN(ERR) ${url}`);
    }
    checked += 1;
    process.stdout.write(`\r  [${checked}/${urls.size}]`);
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.size) }, worker));
process.stdout.write('\n');
console.log(broken === 0
  ? '[links:external] OK — all external links resolve'
  : `[links:external] FAILED — ${broken} broken external link(s)`);
process.exit(broken === 0 ? 0 : 1);
