import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';
import { slugifyTaxonomy } from '../lib/content-utils';
import { kg } from '../data/kg';

/**
 * Comprehensive sitemap for the engineering portal.
 *
 * Generated at build time from the content collections plus the Knowledge
 * Graph export and the static routes, so it always reflects the deployed site.
 * RFC / ADR / runbook / incident pages are generated from the Knowledge Graph
 * (single source of truth); the portfolio never holds that content.
 */
const SITE = 'https://korab.space';

interface UrlEntry {
  loc: string;
  priority: string;
  changefreq: string;
}

function entry(route: string, priority = '0.5', changefreq = 'monthly'): UrlEntry {
  return { loc: `${SITE}${route}`, priority, changefreq };
}

export async function GET(_context: APIContext) {
  const [blog, docs, research, releases] = await Promise.all([
    getCollection('blog', (c) => !c.data.draft),
    getCollection('docs', (c) => !c.data.draft),
    getCollection('research', (c) => !c.data.draft),
    getCollection('releases', (c) => !c.data.draft),
  ]);

  const urls: UrlEntry[] = [];

  // -- Portfolio ---------------------------------------------------------
  urls.push(
    entry('/', '1.0', 'weekly'),
    entry('/about/', '0.8'),
    entry('/experience/', '0.8'),
    entry('/skills/', '0.7'),
    entry('/resume/', '0.8'),
    entry('/projects/', '0.9', 'weekly'),
    entry('/contact/', '0.7'),
  );

  // -- Engineering section -----------------------------------------------
  const engSections = [
    '/engineering/',
    '/engineering/blog/',
    '/engineering/docs/',
    '/engineering/architecture/',
    '/engineering/architecture/explorer/',
    '/engineering/kg/',
    '/engineering/kg/services/',
    '/engineering/kg/platform/',
    '/engineering/kg/runbooks/',
    '/engineering/kg/incidents/',
    '/engineering/kg/adrs/',
    '/engineering/kg/rfcs/',
    '/engineering/kg/dependencies/',
    '/engineering/kg/technology/',
    '/engineering/kg/ownership/',
    '/engineering/kg/roadmap/',
    '/engineering/kg/architecture/',
    '/engineering/research/',
    '/engineering/releases/',
    '/engineering/dashboard/',
    '/engineering/status/',
    '/engineering/talks/',
    '/engineering/downloads/',
    '/engineering/open-source/',
    '/engineering/categories/',
    '/engineering/tags/',
  ];
  for (const route of engSections) urls.push(entry(route, '0.8', 'weekly'));

  // -- Knowledge Graph entities (RFC/ADR/runbook/incident/service/...) ---------
  for (const n of kg.nodes) {
    urls.push(entry(`/engineering/kg/entity/${encodeURIComponent(n.id)}/`, '0.6'));
  }

  // -- AETHEL Cloud section ----------------------------------------------
  const aethelSections = [
    '/aethel/',
    '/aethel/company/',
    '/aethel/architecture/',
    '/aethel/history/',
    '/aethel/services/',
    '/aethel/platform/',
    '/aethel/topology/',
    '/aethel/roadmap/',
    '/aethel/status/',
    '/aethel/metrics/',
    '/aethel/workloads/',
    '/aethel/simulation/',
    '/aethel/security/',
    '/aethel/finops/',
    '/aethel/compliance/',
    '/aethel/developer-platform/',
    '/aethel/sre/',
    '/aethel/kubernetes/',
    '/aethel/gitops/',
    '/aethel/ci-cd/',
    '/aethel/observability/',
    '/aethel/infrastructure/',
  ];
  for (const route of aethelSections) urls.push(entry(route, '0.8', 'weekly'));

  // -- Blog content --------------------------------------------------------
  for (const post of blog) {
    urls.push(entry(`/engineering/blog/${post.id}/`, '0.8'));
  }
  const categories = [...new Set(blog.flatMap((p) => p.data.categories))];
  for (const c of categories) urls.push(entry(`/engineering/categories/${slugifyTaxonomy(c)}/`, '0.6'));
  const tags = [...new Set(blog.flatMap((p) => p.data.tags))];
  for (const t of tags) urls.push(entry(`/engineering/tags/${slugifyTaxonomy(t)}/`, '0.6'));
  const series = [...new Set(blog.flatMap((p) => (p.data.series ? [p.data.series] : [])))];
  for (const s of series) urls.push(entry(`/engineering/blog/series/${slugifyTaxonomy(s)}/`, '0.6'));
  const authors = [...new Set(blog.map((p) => p.data.author))];
  for (const a of authors) urls.push(entry(`/engineering/blog/authors/${a.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/`, '0.5'));

  // -- Other collections ----------------------------------------------------
  for (const d of docs) urls.push(entry(`/engineering/docs/${d.data.slug}/`, '0.7'));
  for (const r of research) urls.push(entry(`/engineering/research/${r.id}/`, '0.7'));
  for (const r of releases) urls.push(entry(`/engineering/releases/${r.id}/`, '0.6'));

  // -- Projects ---------------------------------------------------------------
  // Each project has two live URL forms (legacy flat shell + Astro pretty URL),
  // but both canonicalize to the legacy flat URL (/projects/{slug}.html). Emit
  // only the canonical URL in the sitemap to avoid duplicate-content signals.
  const projects = (JSON.parse(await readFile(new URL('../../projects.json', import.meta.url), 'utf8'))).projects;
  for (const project of projects) {
    // Pretty URLs are canonical; the legacy flat shells redirect here.
    if (project.caseStudy) urls.push(entry(`/projects/${project.slug}/`, '0.8'));
  }

  // -- Documentation (non-HTML) ---------------------------------------------
  const docsFiles = ['visualization-index', 'visualization-guidelines'];
  for (const d of docsFiles) urls.push(entry(`/docs/${d}.md`, '0.3'));

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml' },
  });
}
