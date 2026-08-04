import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

/**
 * Pre-renders BOTH case-study URL forms in the Astro build output:
 *
 *  1. Legacy flat shells (/projects/{slug}.html) copied from public/ — kept
 *     for backward compatibility and the current canonical URL.
 *  2. Astro pretty URLs (/projects/{slug}/index.html) — previously emitted as
 *     a client-only "Loading validated case-study data…" stub.
 *
 * Both normally hydrate client-side via case-study.js; this script runs the
 * exact same rendering code at build time so every case study is fully
 * pre-rendered (SEO, no-JS, and the hosting validator). Single source of truth
 * stays in projects.json + case-study.js — no duplicated rendering logic.
 *
 * The homepage and other Astro pages are already server-rendered and must not
 * be re-rendered here.
 */
const root = resolve(new URL("..", import.meta.url).pathname);
const publicDir = resolve(process.argv[2] ?? `${root}/hybrid-cloud/.firebase-public`);

const [payload, caseStudyCode] = await Promise.all([
  readFile(resolve(publicDir, "projects.json"), "utf8").then(JSON.parse),
  readFile(resolve(publicDir, "case-study.js"), "utf8"),
]);

function settle() {
  return new Promise((done) => setTimeout(done, 0));
}

async function render(relativePath, url) {
  const path = resolve(publicDir, relativePath);
  const html = await readFile(path, "utf8");
  const dom = new JSDOM(html, {
    runScripts: "outside-only",
    url,
    pretendToBeVisual: true,
  });
  dom.window.HTMLElement.prototype.scrollIntoView = () => undefined;
  dom.window.requestAnimationFrame = (callback) => {
    callback(0);
    return 1;
  };
  dom.window.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => structuredClone(payload),
  });
  dom.window.eval(caseStudyCode);
  await settle();
  await settle();
  const output = `<!DOCTYPE html>\n${dom.window.document.documentElement.outerHTML}\n`;
  await writeFile(path, output);
  dom.window.close();
}

let rendered = 0;

// The legacy flat shells (/projects/{slug}.html) are redirect stubs now; only
// the Astro pretty URLs (/projects/{slug}/) carry the case-study content and
// must be pre-rendered so the no-JS page shows complete content instead of the
// "Loading…" placeholder.
const prettyPaths = payload.projects
  .filter((project) => project.slug)
  .map((project) => `projects/${project.slug}/index.html`);
for (const path of prettyPaths) {
  if (!existsSync(resolve(publicDir, path))) continue;
  const slug = path.split("/")[1];
  await render(path, `https://korab.space/projects/${slug}/`);
  rendered += 1;
}

console.log(`pre-rendered ${rendered} case-study pages (pretty URLs)`);
