import { access, readFile, readdir } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { JSDOM } from "jsdom";

const root = resolve(new URL("..", import.meta.url).pathname);

async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

const [firebaseConfig, projectData] = await Promise.all([
  readJson(resolve(root, "firebase.json")),
  readJson(resolve(root, "projects.json"))
]);

const hostingConfigs = Array.isArray(firebaseConfig.hosting) ? firebaseConfig.hosting : [firebaseConfig.hosting];
if (hostingConfigs.length !== 1 || !hostingConfigs[0]?.public) {
  throw new Error("Expected exactly one Firebase Hosting configuration with a public directory");
}

const publicDir = resolve(root, hostingConfigs[0].public);
if (publicDir !== root && !publicDir.startsWith(`${root}${sep}`)) {
  throw new Error(`Firebase public directory escapes the repository: ${hostingConfigs[0].public}`);
}

const caseStudies = projectData.projects.filter((project) => project.caseStudy);
if (caseStudies.length === 0) throw new Error("projects.json defines no case-study routes");

const slugs = new Set();
for (const project of projectData.projects) {
  if (slugs.has(project.slug)) throw new Error(`Duplicate project slug: ${project.slug}`);
  slugs.add(project.slug);
}

await Promise.all(["case-study.js", "projects.json", "projects/index.html", "styles.css", "sitemap.xml"].map((file) => access(resolve(publicDir, file))));
const caseStudyRuntime = await readFile(resolve(publicDir, "case-study.js"), "utf8");
if (!/fetch\(["']\/projects\.json["']/.test(caseStudyRuntime)) {
  throw new Error("Deployed case-study.js does not load /projects.json from the site root");
}

const canonicalMatch = (html) => html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];

for (const project of caseStudies) {
  if (!project.caseStudy.startsWith("/") || !project.caseStudy.endsWith(".html")) {
    throw new Error(`Project ${project.slug} has a non-legacy case-study path: ${project.caseStudy}`);
  }
  const prettyPath = `/projects/${project.slug}/`;

  // The pretty URL is the canonical case-study page and must be pre-rendered.
  const prettyHtml = await readFile(resolve(publicDir, `.${prettyPath}index.html`), "utf8");
  const prettyDocument = new JSDOM(prettyHtml).window.document;
  if (prettyDocument.querySelector("#case-study h1")?.textContent !== project.title) {
    throw new Error(`Staged case study was not pre-rendered: ${prettyPath}`);
  }
  if (prettyDocument.querySelector("#case-study .loading-note")) {
    throw new Error(`Staged case study still contains a loading-only state: ${prettyPath}`);
  }

  const slugMatches = [...prettyHtml.matchAll(/data-project-slug=["']([^"']+)["']/g)];
  if (slugMatches.length !== 1 || slugMatches[0][1] !== project.slug) {
    throw new Error(`Case-study page does not identify project ${project.slug} exactly once`);
  }

  if (canonicalMatch(prettyHtml) !== `https://korab.space${prettyPath}`) {
    throw new Error(`Canonical URL mismatch for ${project.slug}: ${canonicalMatch(prettyHtml) ?? "missing"}`);
  }

  if (!/<script\b[^>]*\bsrc=["']\/case-study\.js["'][^>]*>/i.test(prettyHtml)) {
    throw new Error(`Case-study page does not load /case-study.js: ${project.slug}`);
  }

  // The legacy flat shell must be a redirect stub pointing at the pretty URL.
  const legacyHtml = await readFile(resolve(publicDir, `.${project.caseStudy}`), "utf8");
  if (canonicalMatch(legacyHtml) !== `https://korab.space${prettyPath}`) {
    throw new Error(`Legacy shell does not canonicalize to the pretty URL for ${project.slug}`);
  }
  if (!/<meta\b[^>]*http-equiv=["']refresh["'][^>]*>/i.test(legacyHtml)) {
    throw new Error(`Legacy shell is missing the redirect meta refresh: ${project.slug}`);
  }

  const localReferences = [...prettyHtml.matchAll(/\b(?:href|src)=["'](\/[^"']*)["']/gi)]
    .map((match) => match[1])
    .filter((href) => href !== prettyPath && href !== project.caseStudy)
    .map((href) => href.split(/[?#]/, 1)[0])
    .filter(Boolean);

  for (const href of new Set(localReferences)) {
    const assetPath = href === "/" ? resolve(publicDir, "index.html") : resolve(publicDir, `.${href}`);
    try {
      await access(assetPath);
    } catch {
      throw new Error(`Unresolved deployed reference in ${project.slug}: ${href}`);
    }
  }
}

const hybridProject = projectData.projects.find((project) => project.slug === "hybrid-cloud-backup-static-platform");
if (!hybridProject?.caseStudy) throw new Error("Hybrid-cloud project has no case-study route");
const ociProject = projectData.projects.find((project) => project.slug === "oci-k3s-dr");
if (!ociProject?.caseStudy) throw new Error("OCI disaster-recovery project has no case-study route");
const stagedIndex = await readFile(resolve(publicDir, "index.html"), "utf8");
const stagedIndexDocument = new JSDOM(stagedIndex).window.document;
const featuredProjects = projectData.projects.filter((project) => project.featured);
if (!stagedIndexDocument.getElementById("featured-case-studies")) {
  throw new Error("Homepage is missing the featured case-study mount point");
}
if (stagedIndexDocument.querySelectorAll("#featured-case-studies .case-preview").length !== featuredProjects.length) {
  throw new Error("Homepage featured work was not pre-rendered");
}
for (const featuredProject of featuredProjects) {
  if (!featuredProject.caseStudy || !caseStudies.includes(featuredProject)) {
    throw new Error(`Featured project has no deployed case-study route: ${featuredProject.slug}`);
  }
}

const sitemap = await readFile(resolve(publicDir, "sitemap.xml"), "utf8");
const sitemapUrls = new Set([...sitemap.matchAll(/<loc>(https:\/\/korab\.space\/[^<]*)<\/loc>/g)].map((match) => new URL(match[1]).pathname));
// Blog posts (migrated from the legacy /articles/ pages) live in the Astro
// content collection and are emitted as /engineering/blog/{id}/ routes.
const blogPosts = (await readdir(resolve(root, "src/content/blog")))
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => `/engineering/blog/${file.slice(0, -4)}/`);
const canonicalProjectRoutes = caseStudies.map((project) => `/projects/${project.slug}/`);
for (const route of ["/", "/projects/", "/engineering/blog/", ...canonicalProjectRoutes, ...blogPosts]) {
  if (!sitemapUrls.has(route)) throw new Error(`Sitemap is missing public route: ${route}`);
}
const robots = await readFile(resolve(publicDir, "robots.txt"), "utf8");
if (!robots.includes("Sitemap: https://korab.space/sitemap.xml")) {
  throw new Error("robots.txt does not advertise the canonical sitemap");
}

console.log(`Firebase Hosting output validated: ${caseStudies.length} case studies and ${blogPosts.length} blog posts in ${relative(root, publicDir)}, including /projects/${ociProject.slug}/`);
