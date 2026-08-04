import { execSync } from "node:child_process";
import { mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";

/**
 * Post-build step for the Astro deploy output (hybrid-cloud/.firebase-public).
 *
 * Astro emits pages + static assets from public/. Two things are NOT covered
 * by Astro and must be merged in after the build:
 *
 *  1. Documentation directories (docs/ and hybrid-cloud/docs/) — these are
 *     referenced by the legacy static pages and case studies.
 *  2. Pre-rendering of the legacy flat case-study shells (public/projects/*.html),
 *     which are copied by Astro as-is and normally hydrate client-side.
 *
 * This keeps a single source of truth (the repo's docs/ and hybrid-cloud/docs/)
 * instead of maintaining a duplicate snapshot.
 */
const root = resolve(new URL("..", import.meta.url).pathname);
const dest = resolve(root, "hybrid-cloud/.firebase-public");

// -- 1. Sync documentation ----------------------------------------------------
// Mirror the public-safe documentation files so the deployed output contains the
// same docs the case studies and engineering hub link to.
const docsDir = resolve(root, "docs");
const docsDest = resolve(dest, "docs");

const docsFiles = [
  "visualization-index.md",
  "visualization-guidelines.md",
];
const archDirs = [
  { src: resolve(docsDir, "architecture"), dest: resolve(docsDest, "architecture"), exts: [".md"] },
  { src: resolve(docsDir, "architecture/generated"), dest: resolve(docsDest, "architecture/generated"), exts: [".svg"] },
  { src: resolve(docsDir, "architecture/sources"), dest: resolve(docsDest, "architecture/sources"), exts: [".mmd"] },
  { src: resolve(docsDir, "runbooks"), dest: resolve(docsDest, "runbooks"), exts: [".md"] },
];

mkdirSync(docsDest, { recursive: true });
for (const file of docsFiles) {
  copyFileSync(join(docsDir, file), join(docsDest, file));
}
for (const dir of archDirs) {
  mkdirSync(dir.dest, { recursive: true });
  for (const entry of readdirSync(dir.src)) {
    if (dir.exts.some((ext) => entry.endsWith(ext))) {
      copyFileSync(join(dir.src, entry), join(dir.dest, entry));
    }
  }
}

const hybridDocFiles = [
  "architecture.md",
  "cost-controls.md",
  "disaster-recovery.md",
  "operations.md",
  "portfolio-case-study.md",
  "security.md",
];
const hybridDocsDest = resolve(dest, "hybrid-cloud/docs");
mkdirSync(hybridDocsDest, { recursive: true });
for (const file of hybridDocFiles) {
  copyFileSync(resolve(root, "hybrid-cloud/docs", file), join(hybridDocsDest, file));
}

// -- 2. Pre-render legacy case-study shells ------------------------------------
execSync(`node ${resolve(root, "scripts/prerender-case-studies.mjs")}`, { stdio: "inherit" });

console.log("post-build: docs synced and case-study shells pre-rendered");
