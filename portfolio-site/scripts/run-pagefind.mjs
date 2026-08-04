#!/usr/bin/env node
/**
 * Post-build script: runs Pagefind to index all static HTML output.
 */
import { execSync } from 'node:child_process';

const source = 'hybrid-cloud/.firebase-public';

try {
  console.log('[pagefind] Indexing static output...');
  execSync(`npx pagefind --source "${source}"`, { stdio: 'inherit' });
  console.log('[pagefind] Index complete.');
} catch (err) {
  console.warn('[pagefind] Indexing failed (non-fatal):', err.message);
}
