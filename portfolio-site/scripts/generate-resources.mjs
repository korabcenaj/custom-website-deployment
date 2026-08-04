#!/usr/bin/env node
/**
 * Generates downloadable PDFs from the HTML sources in resources/.
 *
 * Renders each resource HTML file with headless Chromium into:
 *   - public/downloads/*.pdf  (from resources/downloads/*.html)
 *   - public/talks/*.pdf      (from resources/talks/*.html)
 *
 * The PDFs are committed static assets; run `npm run resources` to regenerate
 * after editing the HTML sources. Requires a chromium binary.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const chromium =
  process.env.CHROMIUM_BIN ||
  process.env.CHROME_BIN ||
  ["chromium-browser", "chromium", "google-chrome", "google-chrome-stable"].find((bin) => {
    try { execFileSync("which", [bin], { stdio: "ignore" }); return true; } catch { return false; }
  });

if (!chromium) {
  console.error("No chromium binary found. Set CHROMIUM_BIN or install chromium.");
  process.exit(1);
}

function render(htmlFile, pdfFile) {
  const htmlUrl = new URL(`file://${htmlFile}`).href;
  mkdirSync(resolve(root, dirnameRelative(pdfFile)), { recursive: true });
  execFileSync(chromium, [
    "--headless", "--disable-gpu", "--no-sandbox",
    "--no-pdf-header-footer",
    `--print-to-pdf=${pdfFile}`,
    htmlUrl,
  ], { stdio: "inherit" });
  console.log(`generated ${pdfFile.replace(root, "")}`);
}

function dirnameRelative(p) {
  const parts = p.split("/");
  parts.pop();
  return parts.join("/");
}

for (const file of readdirSync(resolve(root, "resources/downloads")).filter((f) => f.endsWith(".html"))) {
  const base = file.replace(/\.html$/, "");
  render(
    resolve(root, "resources/downloads", file),
    resolve(root, "public/downloads", `${base}.pdf`),
  );
}

for (const file of readdirSync(resolve(root, "resources/talks")).filter((f) => f.endsWith(".html"))) {
  const base = file.replace(/\.html$/, "");
  render(
    resolve(root, "resources/talks", file),
    resolve(root, "public/talks", `${base}.pdf`),
  );
}

console.log("resource PDFs generated");
