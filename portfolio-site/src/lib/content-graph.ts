/**
 * content-graph.ts — Central cross-linking engine for the portfolio.
 *
 * Unifies the three content worlds of the site into one navigable graph:
 *   1. projects.json           — 25 validated case studies (SSOT)
 *   2. Astro collections       — blog / docs / research / releases / openSource
 *   3. AETHEL Knowledge Graph  — ADRs, RFCs, runbooks, incidents, services…
 *
 * Every page can ask the graph "what is related to this set of topics?" and
 * receive typed, deduplicated, forward-and-backward links — so no visitor
 * ever reaches a dead end and every claim links to evidence.
 *
 * The module is intentionally pure-data: callers pass their Astro collections
 * in via the ContentIndex so it stays unit-testable and does not depend on
 * astro:content.
 */
import projectsData from '../../projects.json';
import kgJson from '../data/kg/knowledge-graph.json';
import { talks } from '../data/talks';

/* ------------------------------ Types ------------------------------ */

export interface ProjectSummary {
  title: string;
  slug: string;
  featured?: boolean;
  type?: string;
  domain?: string;
  language?: string;
  status?: string;
  summary?: string;
  outcome?: string;
  demonstrates?: string;
  categories: string[];
  tags: string[];
  kubernetesConcepts?: string[];
  caseStudy?: string;
  links?: Array<{ label: string; href: string }>;
}

export interface ArticleLike {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  categories?: string[];
  date?: Date;
}
export interface DocLike {
  slug: string;
  title: string;
  description?: string;
  tags?: string[];
  category?: string;
}
export interface ResearchLike {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
}
export interface ReleaseLike {
  id: string;
  title: string;
  version?: string;
  tags?: string[];
}
export interface OpenSourceLike {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  url?: string;
}

export interface ContentIndex {
  blog?: ArticleLike[];
  docs?: DocLike[];
  research?: ResearchLike[];
  releases?: ReleaseLike[];
  openSource?: OpenSourceLike[];
}

export interface GraphLink {
  title: string;
  href: string;
  note?: string;
}
export interface GraphGroup {
  label: string;
  icon?: string;
  items: GraphLink[];
}

/* ---------------------------- Raw sources ---------------------------- */

const PUBLISHED = new Set(['Validated', 'Implemented', 'Professional', 'Historical']);

const rawProjects = (projectsData as { projects: ProjectSummary[] }).projects;
export const allProjects: ProjectSummary[] = rawProjects;
export const publishedProjects: ProjectSummary[] = rawProjects.filter((p) =>
  PUBLISHED.has(p.status ?? '')
);

export function projectBySlug(slug: string): ProjectSummary | undefined {
  return rawProjects.find((p) => p.slug === slug);
}

/* --------------------------- Normalisation --------------------------- */

/** Lowercase, keep only letters/digits/separators, collapse whitespace. */
export function normalizeTerm(term: string): string {
  return term
    .toLowerCase()
    .replace(/[^a-z0-9+.#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Expand a term with curated aliases so different vocabularies connect. */
const ALIASES: Record<string, string[]> = {
  k3s: ['kubernetes', 'k8s'],
  k8s: ['kubernetes'],
  argocd: ['gitops', 'continuous-delivery', 'cd'],
  flux: ['gitops', 'continuous-delivery', 'cd'],
  fluxcd: ['gitops', 'continuous-delivery', 'cd'],
  helm: ['kubernetes'],
  cilium: ['networking', 'ebpf', 'security'],
  ebpf: ['cilium', 'networking'],
  wireguard: ['networking', 'security', 'encryption'],
  terraform: ['iac', 'infrastructure-as-code'],
  ansible: ['automation', 'iac', 'configuration-management'],
  prometheus: ['observability', 'monitoring'],
  grafana: ['observability', 'monitoring'],
  opentelemetry: ['observability', 'tracing'],
  loki: ['observability', 'logging'],
  tempo: ['observability', 'tracing'],
  docker: ['containers', 'containerization'],
  podman: ['containers', 'containerization'],
  containerd: ['containers'],
  ldap: ['identity', 'security'],
  'active-directory': ['identity', 'security'],
  fastapi: ['python'],
  typescript: ['javascript', 'web'],
  gcp: ['google-cloud', 'cloud'],
  'google-cloud': ['gcp', 'cloud'],
  aws: ['cloud'],
  oci: ['oracle-cloud', 'cloud'],
  'oracle-cloud': ['oci', 'cloud'],
  kafka: ['streaming', 'messaging'],
  velero: ['backup', 'recovery', 'disaster-recovery'],
  longhorn: ['storage', 'backup'],
  go: ['golang'],
  golang: ['go'],
  python: ['automation', 'scripting'],
  bash: ['automation', 'scripting', 'shell'],
  'gateway-api': ['networking', 'kubernetes'],
  dns: ['networking'],
  gitops: ['continuous-delivery', 'cd', 'automation'],
  dr: ['recovery', 'disaster-recovery'],
  'disaster-recovery': ['dr', 'recovery'],
  rpo: ['recovery', 'disaster-recovery'],
  rto: ['recovery', 'disaster-recovery'],
  rbac: ['security', 'kubernetes'],
  'zero-trust': ['security', 'networking'],
  chaos: ['reliability', 'sre'],
  'chaos-engineering': ['chaos', 'reliability', 'sre'],
  sre: ['reliability'],
  slo: ['reliability'],
  karpenter: ['kubernetes', 'autoscaling'],
  'github-actions': ['ci', 'ci-cd'],
  jenkins: ['ci', 'ci-cd'],
  gitea: ['git', 'ci-cd', 'gitops'],
  'gitea-actions': ['ci', 'ci-cd'],
  tailscale: ['networking', 'vpn', 'zero-trust'],
  vault: ['secrets', 'security'],
  keycloak: ['identity', 'security', 'oauth'],
  falco: ['security', 'observability'],
  kyverno: ['policy', 'security', 'kubernetes'],
  keda: ['autoscaling', 'kubernetes'],
  strimzi: ['kafka', 'kubernetes'],
  pgvector: ['postgresql', 'machine-learning', 'rag'],
  celery: ['python', 'task-queue'],
  redis: ['caching', 'datastore'],
  postgresql: ['database', 'datastore'],
  sqlite: ['database', 'datastore'],
  openvino: ['machine-learning', 'ai'],
  'machine-learning': ['ai', 'ml'],
  'jetpack-compose': ['android', 'kotlin'],
  android: ['kotlin', 'mobile'],
  vulkan: ['gpu', 'graphics'],
  'amd-gpu': ['gpu', 'kubernetes'],
  whisper: ['machine-learning', 'ai', 'audio'],
};

export function expandTerm(term: string): string[] {
  const base = normalizeTerm(term);
  if (!base) return [];
  const out = new Set([base]);
  for (const alias of ALIASES[base] ?? []) out.add(normalizeTerm(alias));
  return [...out];
}

/** Does a single tag/category match a search term (with aliases)? */
export function matchesTerm(tag: string, term: string): boolean {
  const t = normalizeTerm(tag);
  if (!t) return false;
  const squash = (s: string): string => s.replace(/[\s-]+/g, '');
  return expandTerm(term).some(
    (e) =>
      e === t ||
      (e.length >= 4 && t.includes(e)) ||
      (t.length >= 4 && e.includes(t)) ||
      (e.length >= 4 && squash(e) === squash(t))
  );
}

export function matchesAnyTerm(tag: string, terms: string[]): boolean {
  return terms.some((term) => matchesTerm(tag, term));
}

/* --------------------------- Scoring helpers --------------------------- */

function scoreByTags(tags: string[], categories: string[], terms: string[]): number {
  let score = 0;
  for (const tag of tags) {
    if (matchesAnyTerm(tag, terms)) score += 2;
  }
  for (const cat of categories) {
    if (matchesAnyTerm(cat, terms)) score += 1;
  }
  return score;
}

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/* ------------------------------ Projects ------------------------------ */

export function projectTerms(p: ProjectSummary): string[] {
  return [...new Set([...p.tags, ...(p.categories ?? []), ...(p.kubernetesConcepts ?? [])])];
}

/** Projects related to a set of terms, scored by shared tags/categories. */
export function relatedProjects(
  terms: string[],
  excludeSlug?: string,
  limit = 3
): ProjectSummary[] {
  return publishedProjects
    .filter((p) => p.slug !== excludeSlug)
    .map((p) => ({ p, score: scoreByTags(projectTerms(p), p.categories, terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.p);
}

/** Projects similar to another project, by tag/category overlap. */
export function similarProjects(slug: string, limit = 4): ProjectSummary[] {
  const base = projectBySlug(slug);
  if (!base) return [];
  return relatedProjects(projectTerms(base), slug, limit);
}

/* ------------------------- Skills → evidence ------------------------- */

/** Canonical skill names used on the /skills/ page (anchor ids). */
const SKILL_ANCHORS: Record<string, string> = {
  Kubernetes: 'kubernetes',
  Terraform: 'terraform',
  Helm: 'helm',
  ArgoCD: 'argocd',
  Backstage: 'backstage',
  AWS: 'aws',
  GCP: 'gcp',
  'Google Cloud': 'gcp',
  'Oracle Cloud': 'oracle-cloud',
  Cloudflare: 'cloudflare',
  Python: 'python',
  Go: 'go',
  Bash: 'bash',
  Rust: 'rust',
  TypeScript: 'typescript',
  'GitHub Actions': 'github-actions',
  Jenkins: 'jenkins',
  'Argo Workflows': 'argo-workflows',
  Prometheus: 'prometheus',
  Grafana: 'grafana',
  OpenTelemetry: 'opentelemetry',
  Loki: 'loki',
  Vault: 'vault',
  Keycloak: 'keycloak',
  Falco: 'falco',
  Kyverno: 'kyverno',
};

/** Map project tags/language tokens onto canonical skill names. */
const TAG_TO_SKILL: Record<string, string> = {
  kubernetes: 'Kubernetes', k3s: 'Kubernetes', k8s: 'Kubernetes',
  terraform: 'Terraform', helm: 'Helm', argocd: 'ArgoCD', backstage: 'Backstage',
  aws: 'AWS', gcp: 'GCP', 'google-cloud': 'GCP', oci: 'Oracle Cloud', 'oracle-cloud': 'Oracle Cloud',
  cloudflare: 'Cloudflare', python: 'Python', go: 'Go', golang: 'Go', bash: 'Bash',
  rust: 'Rust', typescript: 'TypeScript', 'github-actions': 'GitHub Actions', jenkins: 'Jenkins',
  'argo-workflows': 'Argo Workflows', prometheus: 'Prometheus', grafana: 'Grafana',
  opentelemetry: 'OpenTelemetry', loki: 'Loki', vault: 'Vault', keycloak: 'Keycloak',
  falco: 'Falco', kyverno: 'Kyverno',
};

/** Skill display name → anchor id used on the /skills/ page. */
export function skillAnchor(skill: string): string {
  return SKILL_ANCHORS[skill] ?? normalizeTerm(skill).replace(/\s+/g, '-');
}

/** Skills a project demonstrates (canonical names that exist on /skills/). */
export function projectSkills(p: ProjectSummary): string[] {
  const out = new Set<string>();
  for (const tag of [...p.tags, ...(p.language ?? '').split('/')]) {
    const skill = TAG_TO_SKILL[normalizeTerm(tag)];
    if (skill && SKILL_ANCHORS[skill]) out.add(skill);
  }
  return [...out];
}

export interface SkillEvidence {
  skill: string;
  anchor: string;
  projects: ProjectSummary[];
  articles: ArticleLike[];
  docs: DocLike[];
  kg: GraphLink[];
  talks: TalkLink[];
  openSource: OpenSourceLike[];
}

export interface TalkLink {
  title: string;
  href: string;
  event: string;
}

/** Evidence trail for one skill: projects → articles → docs → KG → talks. */
export function skillEvidence(skill: string, index?: ContentIndex): SkillEvidence {
  const terms = expandTerm(skill);
  return {
    skill,
    anchor: skillAnchor(skill),
    projects: relatedProjects(terms, undefined, 4),
    articles: relatedArticles(terms, index, undefined, 3),
    docs: relatedDocs(terms, index, undefined, 3),
    kg: kgEntitiesForTerms(terms, { limit: 4 }),
    talks: relatedTalks(terms, 2),
    openSource: relatedOpenSource(terms, index, 2),
  };
}

/* ----------------------------- Collections ----------------------------- */

export function blogIndex(posts: ArticleLike[]): ArticleLike[] {
  return posts.map((p) => ({ ...p, tags: p.tags ?? [], categories: p.categories ?? [] }));
}

export function relatedArticles(
  terms: string[],
  index?: ContentIndex,
  excludeId?: string,
  limit = 3
): ArticleLike[] {
  if (!index?.blog) return [];
  return index.blog
    .filter((a) => a.id !== excludeId)
    .map((a) => ({ a, score: scoreByTags(a.tags ?? [], a.categories ?? [], terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.a);
}

export function relatedDocs(
  terms: string[],
  index?: ContentIndex,
  excludeSlug?: string,
  limit = 3
): DocLike[] {
  if (!index?.docs) return [];
  return index.docs
    .filter((d) => d.slug !== excludeSlug)
    .map((d) => ({ d, score: scoreByTags(d.tags ?? [], d.category ? [d.category] : [], terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.d);
}

export function relatedResearch(
  terms: string[],
  index?: ContentIndex,
  excludeId?: string,
  limit = 2
): ResearchLike[] {
  if (!index?.research) return [];
  return index.research
    .filter((r) => r.id !== excludeId)
    .map((r) => ({ r, score: scoreByTags(r.tags ?? [], [], terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.r);
}

export function relatedReleases(
  terms: string[],
  index?: ContentIndex,
  limit = 2
): ReleaseLike[] {
  if (!index?.releases) return [];
  return index.releases
    .map((r) => ({ r, score: scoreByTags(r.tags ?? [], [], terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.r);
}

export function relatedOpenSource(
  terms: string[],
  index?: ContentIndex,
  limit = 2
): OpenSourceLike[] {
  if (!index?.openSource) return [];
  return index.openSource
    .map((o) => ({ o, score: scoreByTags(o.tags ?? [], [], terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.o);
}

/* ------------------------------- Talks ------------------------------- */

export function relatedTalks(terms: string[], limit = 2): TalkLink[] {
  return talks
    .map((t) => ({ t, score: scoreByTags(t.tags, [], terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => ({
      title: entry.t.title,
      href: '/engineering/talks/',
      event: entry.t.event,
    }));
}

/* ------------------------- Knowledge Graph ------------------------- */

interface KgEntityLike {
  id: string;
  kind: string;
  name: string;
  description?: string;
  technology?: string;
  stack?: string;
  status?: string;
  domain?: string;
  severity?: string;
  category?: string;
  [k: string]: unknown;
}

function scoreEntityText(hay: string, terms: string[]): number {
  // Whole-word matching: split the haystack into tokens so short terms like
  // "rust" do not match "zero-trust", "go" does not match "argo", etc.
  const tokens = new Set(
    hay
      .toLowerCase()
      .split(/[^a-z0-9+.#]+/)
      .filter(Boolean)
  );
  let score = 0;
  for (const term of terms) {
    const t = normalizeTerm(term);
    if (!t || t.length < 2) continue;
    if (tokens.has(t)) {
      score += 3;
    } else if (t.length >= 4) {
      // Allow compound-name matches, e.g. searching "terraform" matches a
      // "terraform-module" entity, but never substrings inside other words.
      for (const tok of tokens) {
        if (tok.startsWith(t) || (tok.length >= 4 && t.startsWith(tok))) {
          score += 1;
          break;
        }
      }
    }
  }
  return score;
}

function toGraphLinks(
  entities: KgEntityLike[],
  kind: string,
  limit: number
): GraphLink[] {
  return entities.slice(0, limit).map((e) => ({
    title: e.name,
    href: `/engineering/kg/entity/${encodeURIComponent(e.id)}/`,
    note: kind,
  }));
}

/** KG ADRs whose technology/name mentions any of the terms. */
export function adrsForTerms(terms: string[], limit = 3): GraphLink[] {
  const scored: Array<{ e: KgEntityLike; score: number }> = [];
  for (const adr of kgJson.adrs) {
    const hay = `${adr.name} ${adr.technology} ${adr.id}`.toLowerCase();
    const score = scoreEntityText(hay, terms);
    if (score > 0) scored.push({ e: adr as unknown as KgEntityLike, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return toGraphLinks(scored.map((s) => s.e), 'ADR', limit);
}

/** KG runbooks whose name/alert/owner mentions any of the terms. */
export function runbooksForTerms(terms: string[], limit = 2): GraphLink[] {
  const scored: Array<{ e: KgEntityLike; score: number }> = [];
  for (const rb of kgJson.runbooks) {
    const hay = `${rb.name} ${rb.alert} ${rb.owner}`.toLowerCase();
    const score = scoreEntityText(hay, terms);
    if (score > 0) scored.push({ e: rb as unknown as KgEntityLike, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return toGraphLinks(scored.map((s) => s.e), 'Runbook', limit);
}

/** KG incidents whose name/category mentions any of the terms. */
export function incidentsForTerms(terms: string[], limit = 2): GraphLink[] {
  const scored: Array<{ e: KgEntityLike; score: number }> = [];
  for (const inc of kgJson.incidents) {
    const hay = `${inc.name} ${inc.category} ${inc.id}`.toLowerCase();
    const score = scoreEntityText(hay, terms);
    if (score > 0) scored.push({ e: inc as unknown as KgEntityLike, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return toGraphLinks(scored.map((s) => s.e), 'Incident', limit);
}

/** Generic KG entity lookup by name/technology against the full node set. */
export function kgEntitiesForTerms(
  terms: string[],
  opts?: { kinds?: string[]; limit?: number }
): GraphLink[] {
  const limit = opts?.limit ?? 4;
  const kinds = opts?.kinds ? new Set(opts.kinds) : null;
  const scored: Array<{ e: KgEntityLike; score: number }> = [];
  for (const node of kgJson.nodes) {
    if (kinds && !kinds.has(node.kind)) continue;
    // Match on name/id/kind + technology/stack — not free-form prose — so
    // short terms ("rust", "go") never match unrelated descriptions.
    const meta = (node.metadata ?? {}) as Record<string, unknown>;
    const hay = `${node.name} ${node.id} ${node.kind} ${String(meta.technology ?? '')} ${String(meta.stack ?? '')} ${String(meta.domain ?? '')}`.toLowerCase();
    const score = scoreEntityText(hay, terms);
    if (score > 0) scored.push({ e: node as unknown as KgEntityLike, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return toGraphLinks(scored.map((s) => s.e), '', limit).map((l, i) => ({
    ...l,
    note: scored[i]?.e.kind ?? '',
  }));
}

/** KG links by kind: services/platform/technologies relevant to the terms. */
export function kgGroupsForTerms(terms: string[]): GraphGroup[] {
  const groups: GraphGroup[] = [];
  const adrs = adrsForTerms(terms, 3);
  if (adrs.length) groups.push({ label: 'Architecture decisions', icon: '📐', items: adrs });
  const runbooks = runbooksForTerms(terms, 2);
  if (runbooks.length) groups.push({ label: 'Runbooks', icon: '📖', items: runbooks });
  const incidents = incidentsForTerms(terms, 2);
  if (incidents.length) groups.push({ label: 'Incidents', icon: '🚨', items: incidents });
  const tech = kgEntitiesForTerms(terms, {
    kinds: ['service', 'platform-service', 'technology', 'topic', 'helm-chart', 'terraform-module'],
    limit: 4,
  });
  if (tech.length) groups.push({ label: 'Platform entities', icon: '🕸️', items: tech });
  return groups;
}

/* --------------------- One-stop related-content builder --------------------- */

export interface RelatedGroupsOptions {
  excludeProject?: string;
  excludeArticle?: string;
  excludeDoc?: string;
  excludeResearch?: string;
  projectLimit?: number;
  articleLimit?: number;
  docLimit?: number;
  researchLimit?: number;
  showProjects?: boolean;
  showArticles?: boolean;
  showDocs?: boolean;
  showResearch?: boolean;
  showTalks?: boolean;
  showKg?: boolean;
  showReleases?: boolean;
  showOpenSource?: boolean;
}

/** Build a full set of "related content" groups for a set of terms. */
export function relatedGroupsForTerms(
  terms: string[],
  index?: ContentIndex,
  opts: RelatedGroupsOptions = {}
): GraphGroup[] {
  const groups: GraphGroup[] = [];

  if (opts.showProjects !== false) {
    const projects = relatedProjects(terms, opts.excludeProject, opts.projectLimit ?? 3);
    if (projects.length) {
      groups.push({
        label: 'Related projects',
        icon: '🛠️',
        items: projects.map((p) => ({
          title: p.title,
          href: `/projects/${p.slug}/`,
          note: p.summary ? truncate(p.summary, 100) : p.status ?? p.type ?? '',
        })),
      });
    }
  }

  if (opts.showArticles !== false) {
    const articles = relatedArticles(terms, index, opts.excludeArticle, opts.articleLimit ?? 3);
    if (articles.length) {
      groups.push({
        label: 'Related articles',
        icon: '✍️',
        items: articles.map((a) => ({
          title: a.title,
          href: `/engineering/blog/${a.id}/`,
          note: a.description ? truncate(a.description, 100) : undefined,
        })),
      });
    }
  }

  if (opts.showDocs !== false) {
    const docs = relatedDocs(terms, index, opts.excludeDoc, opts.docLimit ?? 2);
    if (docs.length) {
      groups.push({
        label: 'Platform documentation',
        icon: '📘',
        items: docs.map((d) => ({
          title: d.title,
          href: `/engineering/docs/${d.slug}/`,
          note: d.category ?? undefined,
        })),
      });
    }
  }

  if (opts.showResearch !== false) {
    const research = relatedResearch(terms, index, opts.excludeResearch, opts.researchLimit ?? 2);
    if (research.length) {
      groups.push({
        label: 'Research',
        icon: '🔬',
        items: research.map((r) => ({
          title: r.title,
          href: `/engineering/research/${r.id}/`,
          note: r.description ? truncate(r.description, 100) : undefined,
        })),
      });
    }
  }

  if (opts.showTalks !== false) {
    const talkLinks = relatedTalks(terms, 2);
    if (talkLinks.length) {
      groups.push({
        label: 'Talks',
        icon: '🎤',
        items: talkLinks.map((t) => ({ title: t.title, href: t.href, note: t.event })),
      });
    }
  }

  if (opts.showReleases !== false) {
    const releases = relatedReleases(terms, index, 2);
    if (releases.length) {
      groups.push({
        label: 'Release notes',
        icon: '📦',
        items: releases.map((r) => ({
          title: r.title,
          href: `/engineering/releases/${r.id}/`,
          note: r.version ? `v${r.version}` : undefined,
        })),
      });
    }
  }

  if (opts.showOpenSource !== false) {
    const oss = relatedOpenSource(terms, index, 2);
    if (oss.length) {
      groups.push({
        label: 'Open source',
        icon: '🔓',
        items: oss.map((o) => ({ title: o.title, href: o.url ?? '/engineering/open-source/' })),
      });
    }
  }

  if (opts.showKg !== false) {
    for (const group of kgGroupsForTerms(terms)) groups.push(group);
  }

  return groups;
}
