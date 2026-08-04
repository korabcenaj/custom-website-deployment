import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const roots = ["README.md", "docs", "hybrid-cloud", ".gitea"];
const generatedHostingRoot = resolve(root, "hybrid-cloud/.firebase-public");
const files = [];

async function collect(path) {
  if (path === generatedHostingRoot || path.startsWith(`${generatedHostingRoot}/`)) return;
  const info = await stat(path);
  if (info.isDirectory()) {
    for (const entry of await readdir(path)) await collect(resolve(path, entry));
  } else if (extname(path).toLowerCase() === ".md") {
    files.push(path);
  }
}

for (const entry of roots) await collect(resolve(root, entry));

const failures = [];
const linkPattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
for (const file of files) {
  const content = await readFile(file, "utf8");
  for (const match of content.matchAll(linkPattern)) {
    const href = match[1].replace(/^<|>$/g, "");
    if (/^(?:https?:|mailto:|#|data:|javascript:)/i.test(href)) continue;
    const target = href.split("#", 1)[0].split("?", 1)[0];
    if (!target) continue;
    const candidate = resolve(dirname(file), target);
    try {
      await stat(candidate);
    } catch {
      failures.push(`${file.replace(`${root}/`, "")}: ${href}`);
    }
  }
}

if (failures.length) {
  console.error("Broken documentation links:");
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`documentation links validated (${files.length} Markdown files)`);
