import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

const root = new URL("../", import.meta.url);
const sourceDir = new URL("docs/architecture/sources/", root);
const generatedDir = new URL("docs/architecture/generated/", root);
const publicDir = new URL("assets/diagrams/", root);

test("diagram sources and outputs stay paired and accessible", async () => {
  const sources = (await readdir(sourceDir)).filter((name) => name.endsWith(".mmd"));
  assert.equal(sources.length, 16);
  for (const source of sources) {
    const name = source.replace(/\.mmd$/, ".svg");
    const generated = await readFile(new URL(name, generatedDir), "utf8");
    assert.match(generated, /<svg\b/);
    assert.match(generated, /<title id="diagram-title">/);
    assert.match(generated, /<desc id="diagram-desc">/);
    assert.match(generated, /role="img"/);
  }
});

test("public diagram copies are sanitized and non-empty", async () => {
  const publicFiles = await readdir(publicDir);
  assert.equal(publicFiles.length, 10);
  for (const file of publicFiles) {
    const content = await readFile(new URL(file, publicDir), "utf8");
    assert.ok(content.length > 1000, `${file} should not be empty`);
    assert.doesNotMatch(content, /(?:192\.168\.|10\.[0-9]+\.[0-9]+\.[0-9]+|172\.(?:1[6-9]|2[0-9]|3[01])\.|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|client_secret|api[_-]?key|password=)/i);
    await stat(join(new URL("../", publicDir).pathname, "diagrams", file));
  }
});
