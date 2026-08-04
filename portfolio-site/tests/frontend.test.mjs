import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const root = new URL("../", import.meta.url);
// The legacy root homepage/catalogue HTML files were removed in the H1 deploy
// consolidation (the homepage and /projects/ are Astro-generated), so the
// app.js tests build minimal page shells in-memory with the exact mount points
// app.js renders into.
const homeShell = `<!DOCTYPE html>
<html lang="en">
<head><title>Portfolio</title></head>
<body>
  <nav>
    <button class="nav-toggle" id="nav-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false" aria-controls="site-menu">
      <span class="sr-only">Open navigation menu</span>
    </button>
    <div class="nav-links" id="site-menu">
      <a href="#case-studies">Projects</a>
      <a href="#capabilities">Capabilities</a>
      <a href="#sentinel-console">Sandbox</a>
    </div>
  </nav>
  <main id="main">
    <section class="section" id="case-studies">
      <div class="specialty-filter-bar" id="specialty-filter-bar">
        <span class="specialty-filter-label">Filter:</span>
        <div class="specialty-filter-buttons">
          <button type="button" class="specialty-btn is-active" data-specialty="all" aria-pressed="true">All Domains</button>
          <button type="button" class="specialty-btn" data-specialty="operations" aria-pressed="false">Production Support</button>
          <button type="button" class="specialty-btn" data-specialty="kubernetes" aria-pressed="false">Kubernetes &amp; K3s</button>
          <button type="button" class="specialty-btn" data-specialty="cloud-dr" aria-pressed="false">Cloud &amp; DR</button>
          <button type="button" class="specialty-btn" data-specialty="security" aria-pressed="false">System Hardening</button>
        </div>
      </div>
      <div class="case-preview-grid" id="featured-case-studies"></div>
      <div class="hybrid-actions">
        <a class="button secondary" href="/projects/">
          <span>Explore</span>
          <span data-project-count></span>
          <span>project records</span>
        </a>
      </div>
    </section>

    <section class="section capabilities-section" id="capabilities">
      <div class="capability-grid">
        <article><span class="role-index">01</span><h3>Production systems</h3><p>Capability one.</p></article>
        <article><span class="role-index">02</span><h3>Kubernetes</h3><p>Capability two.</p></article>
        <article><span class="role-index">03</span><h3>Cloud</h3><p>Capability three.</p></article>
        <article><span class="role-index">04</span><h3>Security</h3><p>Capability four.</p></article>
      </div>
    </section>

    <section class="section alt-section sentinel-console" id="sentinel-console">
      <div class="sentinel-console-header">
        <h2 id="sentinel-title">OpsDesk Live Sentinel Console</h2>
        <div class="sentinel-badge" id="sentinel-access-badge">FULL RBAC ACCESS</div>
      </div>
      <div class="sentinel-metrics-bar">
        <div class="sentinel-metric"><strong class="metric-value" id="sentinel-uptime">99.99%</strong></div>
        <div class="sentinel-metric"><strong class="metric-value" id="sentinel-latency">24ms</strong></div>
        <div class="sentinel-metric"><strong class="metric-value" id="sentinel-rps">112 rps</strong></div>
        <div class="sentinel-metric"><strong class="metric-value" id="sentinel-backup">2 mins ago</strong></div>
      </div>
      <div class="sentinel-persona-buttons">
        <button type="button" class="sentinel-persona-btn is-active" data-persona="admin" aria-pressed="true">Admin</button>
        <button type="button" class="sentinel-persona-btn" data-persona="ops" aria-pressed="false">Ops</button>
        <button type="button" class="sentinel-persona-btn" data-persona="auditor" aria-pressed="false">Auditor</button>
        <button type="button" class="sentinel-persona-btn" data-persona="user" aria-pressed="false">User</button>
      </div>
      <div class="sentinel-active-user-info">Active session: <strong id="sentinel-persona-email">Enterprise Admin (admin@opsdesk.live)</strong></div>
      <div class="sentinel-action-buttons">
        <button type="button" class="button danger sentinel-chaos-btn" data-chaos="failover">DB Failover</button>
        <button type="button" class="button danger sentinel-chaos-btn" data-chaos="crash-worker">Crash Worker</button>
        <button type="button" class="button secondary" id="sentinel-verify-backup-btn">Verify Backup</button>
      </div>
      <div class="sentinel-log-stream" id="sentinel-log-stream" role="log" aria-live="polite"></div>
    </section>

    <div class="contact-grid">
      <a class="contact-card" href="mailto:test@example.com"><span>Email</span><strong>test@example.com</strong></a>
      <a class="contact-card" href="/Resume.pdf" download><span>Resume</span><strong>Download PDF</strong></a>
      <a class="contact-card" href="https://github.com/example" target="_blank" rel="noopener noreferrer"><span>GitHub</span><strong>github.com/example</strong></a>
      <a class="contact-card" href="/Resume.pdf" download data-cv-link><span>Resume</span><strong>Download PDF</strong></a>
    </div>
  </main>
  <noscript><p>Enable JavaScript for the full interactive experience.</p></noscript>
</body>
</html>`;
const catalogueShell = `<!DOCTYPE html>
<html lang="en">
<head><title>Catalogue</title></head>
<body>
  <main id="main" class="catalogue-main">
    <select id="project-filter" name="project-filter" data-default-filter="featured">
      <option value="featured" selected>Featured</option>
      <option value="all">All projects</option>
      <option value="kubernetes">Kubernetes</option>
      <option value="automation">Automation</option>
      <option value="infrastructure tools">Infrastructure Tools</option>
      <option value="machine learning">Machine Learning</option>
      <option value="reliability">Reliability</option>
      <option value="go">Go</option>
      <option value="python">Python</option>
      <option value="security">Security</option>
      <option value="networking">Networking</option>
      <option value="recovery">Recovery</option>
      <option value="platform">Platform</option>
      <option value="professional">Professional</option>
    </select>
    <p id="project-result-count" class="project-result-count" aria-live="polite"></p>
    <section class="project-grid" id="project-grid">
      <article class="project-card"><span class="mini-label">Loading</span><h2>Loading project data</h2></article>
    </section>
  </main>
</body>
</html>`;
const [appCode, projectPayload] = await Promise.all([
  readFile(new URL("app.js", root), "utf8"),
  readFile(new URL("projects.json", root), "utf8").then(JSON.parse)
]);
const publishedStatuses = new Set(["Validated", "Implemented", "Professional", "Historical"]);

function settle() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

async function loadPortfolio({ payload = projectPayload, url = "https://korab.space/projects/", wait = true, fetchError = false, page = "catalogue" } = {}) {
  const documentHtml = (page === "home" ? homeShell : catalogueShell)
    .replace(/<link rel="stylesheet"[^>]*>/, "")
    .replace(/<script defer src="\/app\.js"><\/script>/, "");
  const dom = new JSDOM(documentHtml, {
    runScripts: "outside-only",
    url,
    pretendToBeVisual: true
  });
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {
    this.dataset.scrolledIntoView = "true";
  };
  dom.window.fetch = async () => {
    if (fetchError) throw new Error("offline");
    return { ok: true, status: 200, json: async () => payload };
  };
  dom.window.eval(appCode);
  if (wait) {
    await settle();
    await settle();
  }
  return dom;
}

test("renders a focused homepage and a complete standalone project catalogue", async () => {
  const home = await loadPortfolio({ page: "home", url: "https://korab.space/" });
  const catalogue = await loadPortfolio();
  const homeDocument = home.window.document;
  const catalogueDocument = catalogue.window.document;
  const completedProjects = projectPayload.projects.filter((project) => publishedStatuses.has(project.status));
  const featuredProjects = completedProjects.filter((project) => project.featured);
  assert.equal(homeDocument.querySelector("#project-grid"), null);
  assert.ok([...homeDocument.querySelectorAll("[data-project-count]")].every((node) => node.textContent === String(completedProjects.length)));
  assert.equal(homeDocument.querySelectorAll("#featured-case-studies .case-preview").length, 4);
  assert.deepEqual(
    [...homeDocument.querySelectorAll("#featured-case-studies .case-preview h3")].map((heading) => heading.textContent),
    [
      "Secure Always-On Git Platform",
      "Kubernetes Operations Audit",
      "Hybrid-Cloud Kubernetes Disaster Recovery on OCI",
      "Heterogeneous GPU Inference Orchestrator"
    ]
  );
  assert.ok([...homeDocument.querySelectorAll("#featured-case-studies .case-proof")]
    .every((result) => result.textContent?.trim().startsWith("Verified result")));
  assert.equal(homeDocument.querySelectorAll("#featured-case-studies .case-tags li").length, 12);
  assert.equal(
    homeDocument.querySelector(".hybrid-actions a")?.textContent?.replace(/\s+/g, " ").trim(),
    `Explore ${completedProjects.length} project records`
  );
  assert.doesNotMatch(homeDocument.querySelector("#featured-case-studies .case-preview")?.textContent ?? "", /production repositories and databases remain/i);
  assert.equal(catalogueDocument.querySelectorAll("#project-grid .project-card").length, featuredProjects.length);
  const filter = catalogueDocument.getElementById("project-filter");
  assert.ok(filter instanceof catalogue.window.HTMLSelectElement);
  filter.value = "all";
  filter.dispatchEvent(new catalogue.window.Event("change", { bubbles: true }));
  assert.equal(catalogueDocument.querySelectorAll("#project-grid .project-card").length, completedProjects.length);
  assert.match(catalogueDocument.getElementById("project-result-count")?.textContent ?? "", new RegExp(`^${completedProjects.length} of ${completedProjects.length}`));
  home.window.close();
  catalogue.window.close();
});

test("project cards prioritize outcomes and keep implementation detail expandable", async () => {
  const dom = await loadPortfolio();
  const document = dom.window.document;
  const project = projectPayload.projects.find((candidate) => candidate.slug === "oci-k3s-dr");
  const card = document.getElementById("project-oci-k3s-dr");
  assert.equal(card?.querySelector(".project-preview dt")?.textContent, "Outcome");
  assert.equal(card?.querySelector(".project-preview dd")?.textContent, project.outcome);
  const detailLabels = [...card?.querySelectorAll(".project-details .project-meta dt") ?? []].map((node) => node.textContent);
  assert.deepEqual(detailLabels, ["Problem", "Solution", "Architecture", "Scope"]);
  assert.ok((card?.querySelectorAll(".tag-list li").length ?? 0) <= 6);
  dom.window.close();
});

test("filters projects using normalized canonical categories", async () => {
  const dom = await loadPortfolio();
  const filter = dom.window.document.getElementById("project-filter");
  assert.ok(filter instanceof dom.window.HTMLSelectElement);
  filter.value = "security";
  filter.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  const titles = [...dom.window.document.querySelectorAll("#project-grid h3")].map((node) => node.textContent);
  const completedProjects = projectPayload.projects.filter((project) => publishedStatuses.has(project.status));
  const securityProjects = projectPayload.projects.filter((project) => publishedStatuses.has(project.status) && project.categories.includes("Security"));
  assert.deepEqual(titles, securityProjects.map((project) => project.title));
  assert.match(dom.window.document.getElementById("project-result-count")?.textContent ?? "", new RegExp(`^${securityProjects.length} of ${completedProjects.length}`));
  dom.window.close();
});

test("normalizes malformed optional arrays, skips invalid records, and rejects unsafe links", async () => {
  const payload = structuredClone(projectPayload);
  payload.projects[0].capabilities = { invalid: true };
  payload.projects[0].validation = "invalid";
  payload.projects[0].architectureSteps = null;
  payload.projects[0].links = [
    { label: "Public source", href: "https://example.com/source" },
    { label: "Unsafe", href: "javascript:alert(1)" }
  ];
  payload.projects.push({ ...structuredClone(payload.projects[1]), slug: payload.projects[0].slug });
  payload.projects.push({ title: "Invalid", slug: "invalid", featured: "yes", categories: ["Unknown"] });

  const dom = await loadPortfolio({ payload });
  const document = dom.window.document;
  const filter = document.getElementById("project-filter");
  assert.ok(filter instanceof dom.window.HTMLSelectElement);
  filter.value = "all";
  filter.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(document.querySelectorAll("#project-grid .project-card").length, projectPayload.projects.length);
  const first = document.getElementById(`project-${payload.projects[0].slug}`);
  assert.equal(first?.querySelectorAll(".capability-block li").length, 0);
  assert.equal(first?.querySelectorAll(".validation-block li").length, 0);
  assert.equal(document.querySelectorAll('a[href^="javascript:"]').length, 0);
  const safeLink = first?.querySelector('.project-links a[target="_blank"]');
  assert.equal(safeLink?.getAttribute("rel"), "noopener noreferrer");
  dom.window.close();
});

test("shows an accessible fallback when no valid projects remain", async () => {
  const dom = await loadPortfolio({ payload: { projects: [{ title: "invalid" }] } });
  const card = dom.window.document.querySelector("#project-grid .project-card");
  assert.equal(card?.getAttribute("role"), "status");
  assert.equal(card?.querySelector("h3")?.textContent, "Project catalogue could not be loaded");
  dom.window.close();
});

test("network failure resolves project loading and handles a pending fragment gracefully", async () => {
  const dom = await loadPortfolio({
    url: "https://korab.space/projects/#project-k8s-service-path-analyzer",
    fetchError: true
  });
  assert.equal(dom.window.document.querySelector("#project-grid [role=status] h3")?.textContent, "Project catalogue could not be loaded");
  assert.equal(dom.window.document.getElementById("project-result-count")?.textContent, "The requested project is unavailable.");
  dom.window.close();
});

test("project fragment navigation waits for loading before revealing and focusing a target", async () => {
  const pending = deferred();
  const dom = await loadPortfolio({ payload: pending.promise, wait: false });
  const link = dom.window.document.createElement("a");
  link.href = "#project-k8s-capacity-placement-optimizer";
  link.textContent = "Early project link";
  dom.window.document.body.append(link);
  link.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(dom.window.document.getElementById("project-k8s-capacity-placement-optimizer"), null);

  pending.resolve(projectPayload);
  await settle();
  await settle();
  const target = dom.window.document.getElementById("project-k8s-capacity-placement-optimizer");
  assert.equal(dom.window.location.hash, "#project-k8s-capacity-placement-optimizer");
  assert.equal(dom.window.document.activeElement, target);
  assert.equal(target?.dataset.scrolledIntoView, "true");
  dom.window.close();
});

test("direct fragments and project links reveal records hidden by a filter without duplicate history", async () => {
  const dom = await loadPortfolio({ url: "https://korab.space/projects/#project-k8s-dr-validator" });
  const document = dom.window.document;
  const directTarget = document.getElementById("project-k8s-dr-validator");
  assert.equal(document.activeElement, directTarget);

  const filter = document.getElementById("project-filter");
  assert.ok(filter instanceof dom.window.HTMLSelectElement);
  filter.value = "security";
  filter.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(document.getElementById("project-k8s-capacity-placement-optimizer"), null);

  const projectLink = document.createElement("a");
  projectLink.href = "#project-k8s-capacity-placement-optimizer";
  document.body.append(projectLink);
  projectLink.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await settle();
  assert.equal(filter.value, "all");
  assert.equal(document.activeElement?.id, "project-k8s-capacity-placement-optimizer");
  const historyLength = dom.window.history.length;
  projectLink.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await settle();
  assert.equal(dom.window.history.length, historyLength);
  dom.window.close();
});

test("hash changes after rerendering reveal the requested project and missing slugs fail gracefully", async () => {
  const dom = await loadPortfolio();
  const document = dom.window.document;
  const filter = document.getElementById("project-filter");
  assert.ok(filter instanceof dom.window.HTMLSelectElement);
  filter.value = "professional";
  filter.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  dom.window.history.pushState(null, "", "#project-k8s-service-path-analyzer");
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  await settle();
  assert.equal(filter.value, "all");
  assert.equal(document.activeElement?.id, "project-k8s-service-path-analyzer");

  dom.window.history.pushState(null, "", "#project-does-not-exist");
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  await settle();
  assert.equal(document.getElementById("project-result-count")?.textContent, "The requested project is unavailable.");
  dom.window.close();
});

test("supports menu state, native details, and safe external-link attributes", async () => {
  const home = await loadPortfolio({ page: "home", url: "https://korab.space/" });
  const catalogue = await loadPortfolio();
  const toggle = home.window.document.getElementById("nav-toggle");
  toggle?.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true }));
  assert.equal(toggle?.getAttribute("aria-expanded"), "true");
  home.window.document.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(toggle?.getAttribute("aria-expanded"), "false");

  const details = catalogue.window.document.querySelector(".project-details");
  assert.ok(details instanceof catalogue.window.HTMLDetailsElement);
  details.open = true;
  assert.equal(details.open, true);
  const externalLink = home.window.document.querySelector('.contact-card[target="_blank"]');
  assert.equal(externalLink?.getAttribute("rel"), "noopener noreferrer");
  home.window.close();
  catalogue.window.close();
});

test("keeps static internal targets, resume links, and concise no-JavaScript fallbacks valid", async () => {
  const dom = await loadPortfolio({ page: "home", url: "https://korab.space/" });
  const document = dom.window.document;
  for (const link of document.querySelectorAll('a[href^="#"]:not([href^="#project-"])')) {
    const target = link.getAttribute("href")?.slice(1);
    assert.ok(target && document.getElementById(target), `Missing internal target for #${target}`);
  }
  const resumeLinks = [...document.querySelectorAll('a[href="/Resume.pdf"]')];
  assert.ok(resumeLinks.length >= 2);
  assert.ok(resumeLinks.every((link) => link.hasAttribute("download")));
  assert.doesNotMatch(document.querySelector("noscript")?.textContent ?? "", /six completed/i);
  dom.window.close();
});

test("supports interactive specialty quick-filters on homepage", async () => {
  const home = await loadPortfolio({ page: "home", url: "https://korab.space/" });
  const document = home.window.document;
  const bar = document.getElementById("specialty-filter-bar");
  assert.ok(bar);

  const securityBtn = bar.querySelector('button[data-specialty="security"]');
  assert.ok(securityBtn);
  securityBtn.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true }));
  await settle();

  assert.equal(securityBtn.getAttribute("aria-pressed"), "true");
  assert.ok(securityBtn.classList.contains("is-active"));

  const card04 = document.querySelectorAll("#capabilities .capability-grid article")[3];
  assert.ok(card04.classList.contains("is-specialty-highlighted"));

  const card01 = document.querySelectorAll("#capabilities .capability-grid article")[0];
  assert.ok(card01.classList.contains("is-specialty-dimmed"));

  home.window.close();
});

test("supports interactive OpsDesk Live Sentinel durability console", async () => {
  const home = await loadPortfolio({ page: "home", url: "https://korab.space/" });
  const document = home.window.document;
  const consoleEl = document.getElementById("sentinel-console");
  assert.ok(consoleEl);

  const opsBtn = consoleEl.querySelector('button[data-persona="ops"]');
  assert.ok(opsBtn);
  opsBtn.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true }));
  await settle();

  assert.equal(opsBtn.getAttribute("aria-pressed"), "true");
  assert.equal(document.getElementById("sentinel-persona-email")?.textContent, "Ops Lead (ops@opsdesk.live)");

  const failoverBtn = consoleEl.querySelector('button[data-chaos="failover"]');
  assert.ok(failoverBtn);
  failoverBtn.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true }));
  await settle();

  const logStream = document.getElementById("sentinel-log-stream");
  assert.match(logStream?.textContent ?? "", /Primary PostgreSQL/i);

  home.window.close();
});
