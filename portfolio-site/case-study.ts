type Link = { label: string; href: string };
type Decision = { title: string; detail: string };
type Evidence = { label: string; source: string; content: string };
type CaseStudyProject = {
  title: string;
  slug: string;
  featured: boolean;
  type: string;
  domain?: string;
  context?: string;
  language?: string;
  status: string;
  summary: string;
  problem: string;
  solution: string;
  outcome: string;
  architecture?: string;
  architectureSteps?: string[];
  demonstrates: string;
  capabilities?: string[];
  validation?: string[];
  constraints?: string[];
  foundation?: Decision[];
  costGovernance?: Decision[];
  backupWorkflow?: string[];
  decisions?: Decision[];
  operationalControls?: Decision[];
  challenges?: Decision[];
  kubernetesConcepts?: string[];
  evidence?: Evidence;
  currentResult?: string;
  limitations?: string[];
  remainingWork?: string[];
  lessonsLearned?: string[];
  nextImprovement?: string;
  caseStudy?: string;
  scope?: string;
  categories: string[];
  tags: string[];
  links?: Link[];
  confidential?: boolean;
};

const validStatuses = new Set(["Validated", "Implemented", "Professional", "Historical", "In progress", "Planned"]);
const publishedStatuses = new Set(["Validated", "Implemented", "Professional", "Historical"]);
const validCategories = new Set([
  "Automation", "Go", "Infrastructure Tools", "Kubernetes", "Machine Learning", "Networking",
  "Platform", "Python", "Recovery", "Reliability", "Security"
]);

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function safeUrl(href: string): URL | null {
  try {
    const url = new URL(href, window.location.origin);
    return url.protocol === "https:" || (url.origin === window.location.origin && url.protocol === window.location.protocol) ? url : null;
  } catch {
    return null;
  }
}

function normalizedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length ? normalized : null;
}

function normalizedList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(normalizedString).filter((item): item is string => Boolean(item)))];
}

function normalizedDecisions(value: unknown): Decision[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const decision = entry as Record<string, unknown>;
    const title = normalizedString(decision.title);
    const detail = normalizedString(decision.detail);
    return title && detail ? [{ title, detail }] : [];
  });
}

function normalizeCaseStudyProject(value: unknown): CaseStudyProject | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  const required = ["title", "slug", "type", "status", "summary", "problem", "solution", "outcome", "demonstrates"] as const;
  const strings = Object.fromEntries(required.map((field) => [field, normalizedString(candidate[field])]));
  const categories = normalizedList(candidate.categories);
  const tags = normalizedList(candidate.tags);
  if (
    required.some((field) => !strings[field]) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(strings.slug ?? "") ||
    typeof candidate.featured !== "boolean" ||
    !validStatuses.has(strings.status ?? "") ||
    !Array.isArray(candidate.categories) ||
    categories.length !== candidate.categories.length ||
    categories.length === 0 ||
    categories.some((category) => !validCategories.has(category)) ||
    !Array.isArray(candidate.tags) ||
    tags.length === 0
  ) return null;

  const optional = (field: string) => normalizedString(candidate[field]) ?? undefined;
  const decisions = normalizedDecisions(candidate.decisions);
  const operationalControls = normalizedDecisions(candidate.operationalControls);
  const foundation = normalizedDecisions(candidate.foundation);
  const costGovernance = normalizedDecisions(candidate.costGovernance);
  const challenges = normalizedDecisions(candidate.challenges);
  const evidenceValue = candidate.evidence && typeof candidate.evidence === "object"
    ? candidate.evidence as Record<string, unknown>
    : null;
  const evidenceLabel = normalizedString(evidenceValue?.label);
  const evidenceSource = normalizedString(evidenceValue?.source);
  const evidenceContent = normalizedString(evidenceValue?.content);
  const links = Array.isArray(candidate.links) ? candidate.links.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const link = value as Record<string, unknown>;
    const label = normalizedString(link.label);
    const href = normalizedString(link.href);
    const url = href ? safeUrl(href) : null;
    return label && url?.protocol === "https:" ? [{ label, href: url.href }] : [];
  }) : [];

  return {
    title: strings.title ?? "",
    slug: strings.slug ?? "",
    featured: candidate.featured,
    type: strings.type ?? "",
    status: strings.status ?? "",
    summary: strings.summary ?? "",
    problem: strings.problem ?? "",
    solution: strings.solution ?? "",
    outcome: strings.outcome ?? "",
    demonstrates: strings.demonstrates ?? "",
    categories,
    tags,
    domain: optional("domain"),
    context: optional("context"),
    language: optional("language"),
    architecture: optional("architecture"),
    architectureSteps: normalizedList(candidate.architectureSteps),
    capabilities: normalizedList(candidate.capabilities),
    validation: normalizedList(candidate.validation),
    constraints: normalizedList(candidate.constraints),
    foundation,
    costGovernance,
    backupWorkflow: normalizedList(candidate.backupWorkflow),
    decisions,
    operationalControls,
    challenges,
    kubernetesConcepts: normalizedList(candidate.kubernetesConcepts),
    evidence: evidenceLabel && evidenceSource && evidenceContent
      ? { label: evidenceLabel, source: evidenceSource, content: evidenceContent }
      : undefined,
    currentResult: optional("currentResult"),
    limitations: normalizedList(candidate.limitations),
    remainingWork: normalizedList(candidate.remainingWork),
    lessonsLearned: normalizedList(candidate.lessonsLearned),
    nextImprovement: optional("nextImprovement"),
    caseStudy: optional("caseStudy"),
    scope: optional("scope"),
    confidential: candidate.confidential === true,
    links
  };
}

function textList(items: string[], className: string): HTMLUListElement {
  const list = element("ul", undefined, className);
  items.forEach((item) => list.append(element("li", item)));
  return list;
}

function section(title: string, id: string): HTMLElement {
  const node = element("section", undefined, "case-section");
  node.id = id;
  node.append(element("h2", title));
  return node;
}

function renderArchitecture(project: CaseStudyProject): HTMLElement {
  const block = section("Architecture", "architecture");
  if (project.architecture) block.append(element("p", project.architecture, "case-lead"));
  const flow = element("ol", undefined, "architecture-flow");
  flow.setAttribute("aria-label", `${project.title} architecture flow`);
  project.architectureSteps?.forEach((step) => flow.append(element("li", step)));
  block.append(flow);
  return block;
}

const diagramBySlug: Record<string, { src: string; alt: string; description: string; docs: string }> = {
  "oci-k3s-dr": {
    src: "/assets/diagrams/oci-k3s-dr.svg",
    alt: "Sanitized OCI disaster-recovery architecture showing validated backup and restore paths, implemented controls, planned quotas, and blocked operational dependencies",
    description: "Validated and implemented paths are separated from planned and externally blocked controls in this public-safe OCI recovery architecture.",
    docs: "/docs/architecture/oci-k3s-dr.md"
  },
  "hybrid-cloud-backup-static-platform": {
    src: "/assets/diagrams/hybrid-cloud.svg",
    alt: "Hybrid-cloud deployment, encrypted backup, management, monitoring, and security planes",
    description: "A sanitized visual of the hybrid-cloud deployment and backup architecture.",
    docs: "/docs/architecture/hybrid-cloud.md"
  },
  "dual-gpu-ai-orchestrator": {
    src: "/assets/diagrams/dual-gpu-ai-orchestrator.svg",
    alt: "Heterogeneous inference architecture with React and FastAPI, PostgreSQL job state, Redis and Celery queues, Intel OpenVINO and AMD Vulkan workers, runtime model volumes, and Prometheus and Grafana",
    description: "The control plane, device-specific worker paths, observability, and hosted-CI evidence boundary for the public inference-platform project.",
    docs: "/docs/architecture/dual-gpu-ai-orchestrator.md"
  },
  "k8s-service-path-analyzer": {
    src: "/assets/diagrams/request-path.svg",
    alt: "Kubernetes request path from DNS and ingress through Service, EndpointSlice, Pod, and dependencies",
    description: "The request path used to structure DNS, TLS, ingress, service, readiness, policy, and probe checks.",
    docs: "/docs/architecture/networking.md"
  },
  "k8s-dr-validator": {
    src: "/docs/architecture/generated/dr-dependencies.svg",
    alt: "Disaster-recovery dependency graph across cluster, GitOps, storage, DNS, certificates, and restore tests",
    description: "Generic recovery dependencies and analyzer risk patterns; not a statement of current defects.",
    docs: "/docs/architecture/disaster-recovery.md"
  },
  "wortlive-language-learning-overlay": {
    src: "/assets/diagrams/wortlive.svg",
    alt: "WortLive architecture from Android playback capture through authenticated streaming and local speech transcription to an on-device caption overlay",
    description: "The implemented local-first audio and caption path, including the consent, backpressure, and operator-controlled worker boundaries.",
    docs: "/docs/architecture/wortlive.md"
  }
};

type EvidenceLink = { label: string; href: string; description: string };

const evidenceLinksBySlug: Record<string, EvidenceLink[]> = {
  "oci-k3s-dr": [
    { label: "Project repository", href: "https://github.com/korabcenaj/oci-k3s-dr", description: "Terraform, Kubernetes, automation, tests, runbooks, and sanitized reports." },
    { label: "Architecture notes", href: "/docs/architecture/oci-k3s-dr.md", description: "Public-safe component, status, trust-boundary, and evidence notes for the portfolio diagram." },
    { label: "Threat model", href: "https://github.com/korabcenaj/oci-k3s-dr/blob/dev/docs/threat-model.md", description: "Assets, actors, abuse cases, controls, and explicitly excluded recovery claims." },
    { label: "Cost controls", href: "https://github.com/korabcenaj/oci-k3s-dr/blob/dev/docs/cost-controls.md", description: "Always Free target, lifecycle, plan gates, budgets, and the unapplied quota boundary." },
    { label: "Backup result", href: "https://github.com/korabcenaj/oci-k3s-dr/blob/dev/reports/first-encrypted-backup-result.md", description: "Sanitized encrypted-upload, denial-test, and plaintext-cleanup evidence." },
    { label: "Restore result", href: "https://github.com/korabcenaj/oci-k3s-dr/blob/dev/reports/first-isolated-restore-result.md", description: "Sanitized isolated-restore, negative-path, data-verification, and cleanup evidence." }
  ],
  "hybrid-cloud-backup-static-platform": [
    { label: "Architecture notes", href: "/hybrid-cloud/docs/architecture.md", description: "Deployment, identity, storage, and ownership boundaries." },
    { label: "Security design", href: "/hybrid-cloud/docs/security.md", description: "Federated identity, RBAC, encryption, and retained-data risks." },
    { label: "Recovery procedure", href: "/hybrid-cloud/docs/disaster-recovery.md", description: "Archive inspection, restore authority, and remaining gaps." },
    { label: "Operations guide", href: "/hybrid-cloud/docs/operations.md", description: "Validation, monitoring, cost checks, and operator handoff." }
  ],
  "dual-gpu-ai-orchestrator": [
    { label: "Project repository", href: "https://github.com/korabcenaj/dual-gpu-ai-orchestrator", description: "API, workers, frontend, Compose, Kubernetes, monitoring, tests, and release workflows." },
    { label: "Architecture notes", href: "/docs/architecture/dual-gpu-ai-orchestrator.md", description: "Control-plane, worker, model-storage, observability, and evidence boundaries." },
    { label: "Validation workflow", href: "https://github.com/korabcenaj/dual-gpu-ai-orchestrator/blob/main/.github/workflows/ci.yml", description: "Hosted API tests, lint, frontend build, Compose validation, and Kustomize rendering." },
    { label: "Kubernetes deployment notes", href: "https://github.com/korabcenaj/dual-gpu-ai-orchestrator/blob/main/k8s/README.md", description: "Secret, image, node-label, storage, and lab-deployment prerequisites." },
    { label: "Security boundary", href: "https://github.com/korabcenaj/dual-gpu-ai-orchestrator/blob/main/SECURITY.md", description: "Deployment scope, reporting path, and current dependency exception." }
  ],
  "wortlive-language-learning-overlay": [
    { label: "Architecture notes", href: "/docs/architecture/wortlive.md", description: "Playback capture, streaming, transcription, overlay, and trust-boundary notes." }
  ],
  "k8s-infrastructure-analyzer": [
    { label: "k3s platform model", href: "/docs/architecture/k3s-platform.md", description: "The public-safe platform relationships assessed by the tool." },
    { label: "Architecture catalogue", href: "/docs/architecture/README.md", description: "Diagram sources, evidence boundaries, and verification notes." }
  ],
  "k8s-maintenance-orchestrator": [
    { label: "Cluster lifecycle", href: "/docs/architecture/cluster-lifecycle.md", description: "Shutdown, startup, health, and escalation relationships." },
    { label: "Shutdown runbook", href: "/docs/runbooks/cluster-shutdown.md", description: "Preconditions, abort gates, and controlled shutdown order." },
    { label: "Startup runbook", href: "/docs/runbooks/cluster-startup.md", description: "Return-to-service sequence and validation gates." }
  ],
  "k8s-service-path-analyzer": [
    { label: "Service-path architecture", href: "/docs/architecture/service-path-analyzer.md", description: "Discovery, analysis, probing, and report stages." },
    { label: "Networking model", href: "/docs/architecture/networking.md", description: "DNS-to-pod contracts and observation boundaries." },
    { label: "Ingress runbook", href: "/docs/runbooks/ingress-troubleshooting.md", description: "A bounded sequence for locating the first failed handoff." }
  ],
  "k8s-dr-validator": [
    { label: "Disaster-recovery model", href: "/docs/architecture/disaster-recovery.md", description: "Protection tiers, bootstrap dependencies, and recovery ordering." },
    { label: "Backup and restore", href: "/docs/architecture/backup-restore.md", description: "Evidence levels from artifact presence through restore testing." },
    { label: "Restore-validation runbook", href: "/docs/runbooks/restore-validation.md", description: "Operator-owned checks that remain outside assessment." }
  ],
  "k8s-rbac-attack-path-analyzer": [
    { label: "Security architecture", href: "/docs/architecture/security.md", description: "Identity, RBAC, workload, cloud, and publication boundaries." },
    { label: "Security-controls diagram", href: "/docs/architecture/generated/security-controls.svg", description: "A visual map of the relevant trust boundaries." }
  ],
  "k8s-capacity-placement-optimizer": [
    { label: "k3s platform model", href: "/docs/architecture/k3s-platform.md", description: "Node roles, runtime, storage, and platform dependencies." },
    { label: "Storage architecture", href: "/docs/architecture/storage.md", description: "Placement, replication, backup, and recovery boundaries." },
    { label: "Observability architecture", href: "/docs/architecture/observability.md", description: "Metrics and confidence inputs used for operational decisions." }
  ]
};

function renderRelatedDiagram(project: CaseStudyProject): HTMLElement | null {
  const diagram = diagramBySlug[project.slug];
  if (!diagram) return null;
  const block = section("Architecture visual", "architecture-visual");
  const figure = element("figure", undefined, "case-diagram");
  const image = element("img");
  image.src = diagram.src;
  image.alt = diagram.alt;
  image.loading = "lazy";
  image.width = 1600;
  image.height = 800;
  const frame = element("div", undefined, "case-diagram-frame");
  frame.tabIndex = 0;
  frame.setAttribute("role", "group");
  frame.setAttribute("aria-label", "Scrollable architecture diagram");
  frame.append(image);
  const caption = element("figcaption");
  caption.append(element("p", diagram.description));
  caption.append(Object.assign(element("a", "Read the diagram notes", "button ghost"), { href: diagram.docs }));
  figure.append(frame, caption);
  block.append(figure);
  return block;
}

function renderCaseNavigation(project: CaseStudyProject): HTMLElement {
  const navigation = element("nav", undefined, "case-navigation");
  navigation.setAttribute("aria-label", "Case study sections");
  const list = element("ul");
  const targets: string[][] = [
    ["Summary", "overview"],
    ["Context", "context"],
    ...(project.constraints?.length ? [["Constraints", "constraints"]] : []),
    ["Architecture", "architecture"],
    ...(project.foundation?.length ? [["Foundation", "foundation"]] : []),
    ...(project.costGovernance?.length ? [["Cost controls", "cost-governance"]] : []),
    ["Build", "implementation"],
    ["Decisions", "decisions"],
    [project.slug === "oci-k3s-dr" ? "Security" : "Controls", "controls"],
    ...(project.backupWorkflow?.length ? [["Workflow", "workflow"]] : []),
    ["Evidence", "evidence"],
    ["Validation", "validation"],
    ...(project.challenges?.length ? [["Challenges", "challenges"]] : []),
    ...(project.currentResult ? [["Result", "current-result"]] : []),
    ["Docs", "documentation"],
    ["Lessons", "lessons"],
    ...(project.remainingWork?.length ? [["Remaining", "remaining-work"]] : [])
  ];
  targets.forEach(([label, id]) => {
    const item = element("li");
    item.append(Object.assign(element("a", label), { href: `#${id}` }));
    list.append(item);
  });
  navigation.append(list);
  return navigation;
}

function renderDecisionCards(title: string, id: string, items: Decision[]): HTMLElement {
  const block = section(title, id);
  const grid = element("div", undefined, "decision-grid");
  items.forEach((item) => {
    const card = element("article");
    card.append(element("h3", item.title), element("p", item.detail));
    grid.append(card);
  });
  block.append(grid);
  return block;
}

function renderListSection(title: string, id: string, items: string[], className = "implementation-list"): HTMLElement {
  const block = section(title, id);
  block.append(textList(items, className));
  return block;
}

function renderDocumentation(project: CaseStudyProject): HTMLElement {
  const block = section("Evidence and links", "documentation");
  block.append(element("p", "Links are limited to public-safe source material and sanitized evidence. Credentials, state, plans, identifiers, private topology, and backup contents are intentionally excluded.", "case-lead"));
  const grid = element("div", undefined, "documentation-grid");
  (evidenceLinksBySlug[project.slug] ?? []).forEach((item) => {
    const card = element("article");
    const heading = element("h3");
    const link = element("a", item.label);
    const url = safeUrl(item.href);
    if (!url) return;
    link.href = url.href;
    if (url.origin !== window.location.origin) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    heading.append(link);
    card.append(heading, element("p", item.description));
    grid.append(card);
  });
  block.append(grid);
  return block;
}

/* ---- Related engineering work (content graph) ---- */

const SKILL_BY_TAG: Record<string, string> = {
  kubernetes: "Kubernetes", k3s: "Kubernetes", k8s: "Kubernetes",
  terraform: "Terraform", helm: "Helm", argocd: "ArgoCD", backstage: "Backstage",
  aws: "AWS", gcp: "GCP", "google-cloud": "GCP", oci: "Oracle Cloud", "oracle-cloud": "Oracle Cloud",
  cloudflare: "Cloudflare", python: "Python", go: "Go", golang: "Go", bash: "Bash",
  rust: "Rust", typescript: "TypeScript", "github-actions": "GitHub Actions", jenkins: "Jenkins",
  "argo-workflows": "Argo Workflows", prometheus: "Prometheus", grafana: "Grafana",
  opentelemetry: "OpenTelemetry", loki: "Loki", vault: "Vault", keycloak: "Keycloak",
  falco: "Falco", kyverno: "Kyverno",
};

function skillAnchor(skill: string): string {
  return skill.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Canonical skill names a project demonstrates (existing /skills/ anchors). */
function projectSkills(project: CaseStudyProject): string[] {
  const out = new Set<string>();
  const source = [...project.tags, ...(project.language ?? "").split("/")];
  for (const tag of source) {
    const skill = SKILL_BY_TAG[normalizedTag(tag)];
    if (skill) out.add(skill);
  }
  return [...out];
}

function normalizedTag(value: string): string {
  return value.trim().toLowerCase();
}

function relatedProjectScore(a: CaseStudyProject, b: CaseStudyProject): number {
  const aTokens = new Set(
    [...a.tags, ...(a.language ?? "").split("/"), ...(a.categories ?? [])].map(normalizedTag)
  );
  let score = 0;
  for (const tag of [...b.tags, ...(b.language ?? "").split("/"), ...(b.categories ?? [])]) {
    if (aTokens.has(normalizedTag(tag))) score += 1;
  }
  return score;
}

function similarProjects(
  project: CaseStudyProject,
  projects: CaseStudyProject[],
  limit = 4
): CaseStudyProject[] {
  return projects
    .filter((p) => p.slug !== project.slug && publishedStatuses.has(p.status))
    .map((p) => ({ p, score: relatedProjectScore(project, p) }))
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map((entry) => entry.p);
}

function relatedCard(title: string, links: Array<[string, string]>): HTMLElement {
  const card = element("article", undefined, "related-card");
  card.append(element("h3", title));
  const list = element("ul", undefined, "related-card-list");
  links.forEach(([label, href]) => {
    const li = element("li");
    const a = element("a", label);
    a.href = href;
    li.append(a);
    list.append(li);
  });
  card.append(list);
  return card;
}

function renderRelatedContent(
  project: CaseStudyProject,
  projects: CaseStudyProject[]
): HTMLElement {
  const block = section("Related engineering work", "related");
  block.append(
    element("p", "Continue the evidence trail: similar projects, the skills this work demonstrates, and the platform records it connects to.", "case-lead")
  );
  const grid = element("div", undefined, "related-grid");

  const similar = similarProjects(project, projects);
  if (similar.length) {
    grid.append(
      relatedCard("Similar projects", similar.map((p) => [p.title, `/projects/${p.slug}/`]))
    );
  }

  const skills = projectSkills(project);
  if (skills.length) {
    grid.append(
      relatedCard("Skills demonstrated", skills.map((s) => [s, `/skills/#${skillAnchor(s)}`]))
    );
  }

  grid.append(
    relatedCard("See the evidence trail", [
      ["Architecture and topology", "/engineering/architecture/"],
      ["Architecture decision records", "/engineering/kg/adrs/"],
      ["Runbooks", "/engineering/kg/runbooks/"],
      ["Incident history", "/engineering/kg/incidents/"],
      ["Resume evidence", "/resume/"],
      ["Career experience", "/experience/"],
    ])
  );

  block.append(grid);
  return block;
}

function renderCaseStudy(project: CaseStudyProject, projects: CaseStudyProject[]): void {
  const root = document.getElementById("case-study");
  if (!root) return;
  document.title = `${project.title} case study | Korab Cenaj`;
  document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute("content", project.summary);
  document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.setAttribute("content", project.title);
  document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.setAttribute("content", project.summary);

  const hero = element("header", undefined, "case-hero");
  hero.append(element("p", project.context ?? "Open Engineering Project", "eyebrow"));
  hero.append(element("h1", project.title));
  hero.append(element("p", project.summary, "case-hero-summary"));
  const facts = element("dl", undefined, "case-facts");
  [["Project type", project.type], ["Domain", project.domain], ["Language", project.language], ["Status", project.status]].forEach(([label, value]) => {
    if (!value) return;
    const item = element("div");
    item.append(element("dt", label), element("dd", value));
    facts.append(item);
  });
  hero.append(facts);
  const actions = element("div", undefined, "case-actions");
  project.links?.forEach((link) => {
    const url = safeUrl(link.href);
    if (!url) return;
    const anchor = element("a", link.label, "button secondary");
    anchor.href = url.href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    actions.append(anchor);
  });
  if (project.confidential) {
    const note = element("span", "Internal migration · source not public", "confidential-note");
    note.setAttribute("aria-label", `${project.title} is confidential internal work without a public repository`);
    actions.append(note);
  }
  actions.append(Object.assign(element("a", "All projects", "button ghost"), { href: "/projects/" }));
  hero.append(actions);

  const overview = section("Executive summary", "overview");
  const overviewGrid = element("div", undefined, "case-overview-grid");
  [["Operational problem", project.problem], ["Implemented solution", project.solution], ["Outcome", project.outcome]].forEach(([title, body]) => {
    const card = element("article");
    card.append(element("h3", title), element("p", body));
    overviewGrid.append(card);
  });
  overview.append(overviewGrid);

  const context = section("Technical and operational context", "context");
  context.append(element("p", project.demonstrates, "case-lead"));
  if (project.scope) {
    const scope = element("aside", undefined, "scope-note");
    scope.append(element("strong", "Published scope"), element("p", project.scope));
    context.append(scope);
  }

  const implementation = section("Implementation", "implementation");
  implementation.append(element("p", project.solution, "case-lead"), textList(project.capabilities ?? [], "implementation-list"));

  const decisions = renderDecisionCards("Key decisions and trade-offs", "decisions", project.decisions ?? []);
  const controls = renderDecisionCards(project.slug === "oci-k3s-dr" ? "Security design" : "Security, reliability, and observability", "controls", project.operationalControls ?? []);

  const concepts = section("Infrastructure concepts demonstrated", "concepts");
  concepts.append(textList(project.kubernetesConcepts ?? [], "evidence-bar concept-bar"));

  const evidence = section("Published evidence", "evidence");
  if (project.evidence) {
    const evidenceHeader = element("div", undefined, "evidence-heading");
    evidenceHeader.append(element("h3", project.evidence.label), element("span", project.evidence.source, "context-badge"));
    const pre = element("pre", undefined, "evidence-output");
    const code = element("code", project.evidence.content);
    pre.append(code);
    evidence.append(evidenceHeader, pre);
  }

  const validation = section("Validation", "validation");
  validation.append(element("p", "Checks shown here are project-specific; no portfolio-wide claim is applied automatically."), textList(project.validation ?? [], "evidence-bar validation-bar"));

  const lessons = section("Lessons learned", "lessons");
  lessons.append(textList(project.lessonsLearned ?? [], "lesson-list"));

  const closing = element("div", undefined, "case-closing-grid");
  const limits = section("Limitations", "limitations");
  limits.append(textList(project.limitations ?? [], "limitation-list"));
  const next = section("Next improvement", "next-improvement");
  next.append(element("p", project.nextImprovement ?? "Continue validating against new platform scenarios."));
  closing.append(limits, next);

  const relatedDiagram = renderRelatedDiagram(project);
  const constraints = project.constraints?.length
    ? renderListSection("Constraints", "constraints", project.constraints, "limitation-list")
    : null;
  const foundation = project.foundation?.length
    ? renderDecisionCards("Cloud foundation", "foundation", project.foundation)
    : null;
  const costGovernance = project.costGovernance?.length
    ? renderDecisionCards("Cost and resource governance", "cost-governance", project.costGovernance)
    : null;
  const workflow = project.backupWorkflow?.length
    ? renderListSection("Backup and restore workflow", "workflow", project.backupWorkflow, "workflow-list")
    : null;
  const challenges = project.challenges?.length
    ? renderDecisionCards("Challenges and troubleshooting", "challenges", project.challenges)
    : null;
  const currentResult = project.currentResult
    ? section("Current result", "current-result")
    : null;
  if (currentResult && project.currentResult) currentResult.append(element("p", project.currentResult, "case-lead"));
  const remainingWork = project.remainingWork?.length
    ? renderListSection("Remaining work", "remaining-work", project.remainingWork, "limitation-list")
    : null;
  root.replaceChildren(
    hero,
    renderCaseNavigation(project),
    overview,
    context,
    ...(constraints ? [constraints] : []),
    renderArchitecture(project),
    ...(relatedDiagram ? [relatedDiagram] : []),
    ...(foundation ? [foundation] : []),
    ...(costGovernance ? [costGovernance] : []),
    implementation,
    decisions,
    controls,
    ...(workflow ? [workflow] : []),
    concepts,
    evidence,
    validation,
    ...(challenges ? [challenges] : []),
    ...(currentResult ? [currentResult] : []),
    renderDocumentation(project),
    lessons,
    ...(remainingWork ? [remainingWork] : []),
    closing,
    renderRelatedContent(project, projects)
  );

  const requestedSection = /^#[a-z0-9-]+$/.test(window.location.hash)
    ? document.getElementById(window.location.hash.slice(1))
    : null;
  if (requestedSection) window.requestAnimationFrame(() => {
    const previousBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    requestedSection.scrollIntoView({ block: "start" });
    document.documentElement.style.scrollBehavior = previousBehavior;
  });

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.title,
    description: project.summary,
    programmingLanguage: project.language,
    codeRepository: project.links?.find((link) => safeUrl(link.href))?.href,
    author: { "@type": "Person", name: "Korab Cenaj", url: "https://korab.space/" }
  };
  const script = element("script");
  script.type = "application/ld+json";
  script.dataset.projectStructuredData = project.slug;
  script.textContent = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  document.head.querySelector("script[data-project-structured-data]")?.replaceWith(script);
  if (!script.isConnected) document.head.append(script);

  // Breadcrumb JSON-LD so the case study participates in structured navigation.
  const breadcrumbScript = document.createElement("script");
  breadcrumbScript.type = "application/ld+json";
  breadcrumbScript.dataset.projectBreadcrumb = project.slug;
  breadcrumbScript.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://korab.space/" },
      { "@type": "ListItem", position: 2, name: "Projects", item: "https://korab.space/projects/" },
      { "@type": "ListItem", position: 3, name: project.title }
    ]
  }).replace(/</g, "\\u003c");
  document.head.querySelector("script[data-project-breadcrumb]")?.replaceWith(breadcrumbScript);
  if (!breadcrumbScript.isConnected) document.head.append(breadcrumbScript);
}

async function init(): Promise<void> {
  const slug = document.body.dataset.projectSlug;
  const root = document.getElementById("case-study");
  if (!slug || !root) return;
  try {
    const response = await fetch("/projects.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Project request failed: ${response.status}`);
    const payload: unknown = await response.json();
    const candidates = payload && typeof payload === "object" && Array.isArray((payload as { projects?: unknown }).projects)
      ? (payload as { projects: unknown[] }).projects
      : [];
    const seen = new Set<string>();
    const projects = candidates.flatMap((candidate) => {
      const project = normalizeCaseStudyProject(candidate);
      if (!project || seen.has(project.slug)) return [];
      seen.add(project.slug);
      return [project];
    });
    const project = projects.find(
      (candidate) =>
        candidate.slug === slug &&
        publishedStatuses.has(candidate.status) &&
        typeof candidate.caseStudy === "string"
    );
    if (!project) throw new Error("Case study not found");
    renderCaseStudy(project, projects);
  } catch (error) {
    console.warn("Unable to load case study.", error);
    root.replaceChildren(
      element("h1", "Case study unavailable"),
      element("p", "The local project data could not be loaded. Return to the portfolio and try again."),
      Object.assign(element("a", "Return to portfolio", "button primary"), { href: "/#case-studies" })
    );
  }
}

void init();
