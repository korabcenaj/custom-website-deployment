import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const root = new URL("../", import.meta.url);
// The legacy flat shells (/projects/{slug}.html) are redirect stubs now, so
// the renderer tests build a minimal case-study page in-memory — the same
// structure the Astro pretty URLs (/projects/{slug}/) use.
const shellTemplate = (slug) => `<!DOCTYPE html>
<html lang="en">
<head><title>Case study</title></head>
<body class="case-study-page" data-project-slug="${slug}">
  <main id="case-study" class="case-study"></main>
</body>
</html>`;
const [renderer, payload] = await Promise.all([
  readFile(new URL("case-study.js", root), "utf8"),
  readFile(new URL("projects.json", root), "utf8").then(JSON.parse)
]);

function settle() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test("renders a complete case study from validated shared project data", async () => {
  const html = shellTemplate("k8s-service-path-analyzer");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://korab.space/projects/k8s-service-path-analyzer.html#controls" });
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() { this.dataset.scrolledIntoView = "true"; };
  dom.window.requestAnimationFrame = (callback) => { callback(0); return 1; };
  dom.window.fetch = async () => ({ ok: true, status: 200, json: async () => payload });
  dom.window.eval(renderer);
  await settle();
  await settle();

  const document = dom.window.document;
  assert.equal(document.querySelector("h1")?.textContent, "Kubernetes Service Path Analyzer");
  assert.equal(document.querySelectorAll(".architecture-flow li").length, 7);
  assert.equal(document.querySelectorAll(".case-navigation a").length, 10);
  assert.equal(document.querySelectorAll("#implementation li").length, 4);
  assert.ok(document.querySelector("#decisions .decision-grid"));
  assert.equal(document.querySelectorAll("#controls .decision-grid article").length, 3);
  assert.equal(document.getElementById("controls")?.dataset.scrolledIntoView, "true");
  assert.match(document.querySelector("#evidence code")?.textContent ?? "", /Confidence: 95%/);
  assert.equal(document.querySelectorAll("#documentation article").length, 3);
  assert.equal(document.querySelectorAll("#lessons li").length, 3);
  assert.equal(document.querySelectorAll("#limitations li").length, 3);
  assert.ok(document.querySelector('script[type="application/ld+json"]'));
  dom.window.close();
});

test("renders the OCI evidence boundary and incomplete controls", async () => {
  const html = shellTemplate("oci-k3s-dr");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://korab.space/projects/oci-k3s-dr.html#current-result" });
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() { this.dataset.scrolledIntoView = "true"; };
  dom.window.requestAnimationFrame = (callback) => { callback(0); return 1; };
  dom.window.fetch = async () => ({ ok: true, status: 200, json: async () => payload });
  dom.window.eval(renderer);
  await settle();
  await settle();

  const document = dom.window.document;
  assert.equal(document.querySelector("h1")?.textContent, "Hybrid-Cloud Kubernetes Disaster Recovery on OCI");
  assert.equal(document.querySelectorAll(".case-navigation a").length, 17);
  assert.equal(document.querySelectorAll("#constraints li").length, 6);
  assert.equal(document.querySelectorAll("#foundation article").length, 4);
  assert.equal(document.querySelectorAll("#cost-governance article").length, 4);
  assert.equal(document.querySelectorAll("#workflow li").length, 10);
  assert.equal(document.querySelectorAll("#controls article").length, 4);
  assert.equal(document.querySelectorAll("#challenges article").length, 4);
  assert.match(document.querySelector("#current-result")?.textContent ?? "", /passes provider-backed Terraform validation/);
  assert.equal(document.getElementById("current-result")?.dataset.scrolledIntoView, "true");
  assert.equal(document.querySelectorAll("#documentation article").length, 6);
  assert.equal(document.querySelectorAll("#remaining-work li").length, 7);
  assert.match(document.querySelector("#evidence code")?.textContent ?? "", /local safety suite and terraform validate: passed/);
  assert.ok(document.querySelector('.case-diagram-frame[tabindex="0"] img[alt*="planned quotas"]'));
  assert.equal(document.querySelector('.case-actions a[href="https://github.com/korabcenaj/oci-k3s-dr"]')?.getAttribute("rel"), "noopener noreferrer");
  dom.window.close();
});

test("renders the private Git foundation with an explicit migration boundary", async () => {
  const html = shellTemplate("secure-always-on-git-platform");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://korab.space/projects/secure-always-on-git-platform.html#current-result" });
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() { this.dataset.scrolledIntoView = "true"; };
  dom.window.requestAnimationFrame = (callback) => { callback(0); return 1; };
  dom.window.fetch = async () => ({ ok: true, status: 200, json: async () => payload });
  dom.window.eval(renderer);
  await settle();
  await settle();

  const document = dom.window.document;
  assert.equal(document.querySelector("h1")?.textContent, "Secure Always-On Git Platform");
  assert.equal(document.querySelectorAll(".case-navigation a").length, 14);
  assert.equal(document.querySelectorAll("#constraints li").length, 4);
  assert.equal(document.querySelectorAll("#controls article").length, 4);
  assert.equal(document.querySelectorAll("#challenges article").length, 2);
  assert.equal(document.querySelectorAll("#remaining-work li").length, 6);
  assert.match(document.querySelector("#current-result")?.textContent ?? "", /no production repository or database move is claimed/i);
  assert.match(document.querySelector("#evidence code")?.textContent ?? "", /project tests: 51 passed/);
  assert.equal(document.getElementById("current-result")?.dataset.scrolledIntoView, "true");
  assert.doesNotMatch(document.body.textContent ?? "", /100\.85\.|82\.165\.|vpsadmin|tail42486f/i);
  dom.window.close();
});

test("renders the GPU platform with hosted-CI and hardware evidence kept separate", async () => {
  const html = shellTemplate("dual-gpu-ai-orchestrator");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://korab.space/projects/dual-gpu-ai-orchestrator.html#evidence" });
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() { this.dataset.scrolledIntoView = "true"; };
  dom.window.requestAnimationFrame = (callback) => { callback(0); return 1; };
  dom.window.fetch = async () => ({ ok: true, status: 200, json: async () => payload });
  dom.window.eval(renderer);
  await settle();
  await settle();

  const document = dom.window.document;
  assert.equal(document.querySelector("h1")?.textContent, "Heterogeneous GPU Inference Orchestrator");
  assert.equal(document.querySelectorAll(".architecture-flow li").length, 8);
  assert.equal(document.querySelectorAll("#documentation article").length, 5);
  assert.match(document.querySelector("#evidence code")?.textContent ?? "", /GPU runtime and throughput benchmark: not recorded/);
  assert.match(document.querySelector("#validation")?.textContent ?? "", /live-cluster smoke tests remain opt-in/i);
  assert.ok(document.querySelector('.case-diagram-frame img[alt*="Intel OpenVINO"]'));
  assert.equal(document.getElementById("evidence")?.dataset.scrolledIntoView, "true");
  dom.window.close();
});

test("case-study shells and blog posts resolve to committed static files", async () => {
  // The legacy /articles/* pages were migrated into the Astro blog; verify the
  // migrated posts exist as committed MDX files.
  const blogPosts = await readdir(new URL("src/content/blog/", root));
  const blogSlugs = new Set(
    blogPosts.filter((file) => file.endsWith(".mdx")).map((file) => file.slice(0, -4))
  );
  const legacyBlogSlugs = [
    "backup-does-not-prove-recoverability",
    "engineering-evidence",
    "split-dns-firebase-outage",
    "tracing-dns-to-pod",
    "why-kubectl-drain-is-not-enough",
  ];
  for (const slug of legacyBlogSlugs) {
    assert.ok(blogSlugs.has(slug), `Missing migrated blog post: ${slug}`);
  }

  const hrefs = payload.projects.map((project) => project.caseStudy).filter(Boolean);
  assert.equal(new Set(hrefs).size, hrefs.length);
  await Promise.all(hrefs.map((href) => access(new URL(href.slice(1), root))));
  const localAnalyzer = payload.projects.find((project) => project.slug === "k8s-infrastructure-analyzer");
  assert.equal(localAnalyzer.status, "Validated");
  assert.equal(localAnalyzer.links?.[0]?.href, "https://github.com/korabcenaj/k8s-homelab-audit");
});

test("case-study rendering normalizes optional arrays and rejects unsafe source links", async () => {
  const malformed = structuredClone(payload);
  const project = malformed.projects.find((candidate) => candidate.slug === "k8s-service-path-analyzer");
  project.architectureSteps = "invalid";
  project.validation = { invalid: true };
  project.links = [
    { label: "Public source", href: "https://example.com/source" },
    { label: "Unsafe", href: "javascript:alert(1)" }
  ];
  malformed.projects.unshift({ title: "Invalid sibling" });

  const html = shellTemplate("k8s-service-path-analyzer");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://korab.space/projects/k8s-service-path-analyzer.html" });
  dom.window.fetch = async () => ({ ok: true, status: 200, json: async () => malformed });
  dom.window.eval(renderer);
  await settle();
  await settle();

  assert.equal(dom.window.document.querySelector("h1")?.textContent, "Kubernetes Service Path Analyzer");
  assert.equal(dom.window.document.querySelectorAll(".architecture-flow li").length, 0);
  assert.equal(dom.window.document.querySelectorAll(".validation-bar li").length, 0);
  assert.equal(dom.window.document.querySelectorAll('.case-actions a[target="_blank"]').length, 1);
  assert.equal(dom.window.document.querySelector('.case-actions a[target="_blank"]')?.getAttribute("rel"), "noopener noreferrer");
  assert.equal(dom.window.document.querySelectorAll('a[href^="javascript:"]').length, 0);
  dom.window.close();
});

test("case-study rendering provides a usable failed-data fallback", async () => {
  const html = shellTemplate("oci-k3s-dr");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://korab.space/projects/oci-k3s-dr.html" });
  dom.window.console.warn = () => undefined;
  dom.window.fetch = async () => ({ ok: false, status: 503 });
  dom.window.eval(renderer);
  await settle();
  await settle();

  assert.equal(dom.window.document.querySelector("h1")?.textContent, "Case study unavailable");
  assert.equal(dom.window.document.querySelector("main a")?.getAttribute("href"), "/#case-studies");
  dom.window.close();
});

test("renderers avoid unsafe HTML insertion and reject unsafe schemes", () => {
  assert.doesNotMatch(renderer, /innerHTML|insertAdjacentHTML|document\.write/);
  assert.match(renderer, /url\.protocol === "https:"/);
  assert.doesNotMatch(renderer, /javascript:|data:/);
});
