# Changelog

All notable changes to the production-readiness pass are documented here.

## [Unreleased] — Google Cloud only (2026-08-03)

Per directive, AWS is no longer used; Google Cloud (Firebase Hosting) is the
sole deployment target.

### AWS deployment infrastructure removed
- Deleted `scripts/deploy-aws-s3.sh`, `scripts/preflight-cloud-cost-check.sh`,
  `docs/AWS-SETUP.md`, and the entire `deploy/terraform/` directory (AWS
  modules + provider cache).
- `deploy/Dockerfile` now uses `caddy:2-alpine` from Docker Hub instead of the
  AWS ECR base image; `deploy/k8s/deployment.yaml` and
  `deploy/k8s/kustomization.yaml` comments now reference Google Cloud /
  Firebase Hosting as the production delivery path.

### AWS portfolio project removed
- Removed the historical `aws-static-portfolio-delivery` project record
  (25 → 24 projects): `projects.json`, the static case-study shell, `sw.js`
  precache entries, and the homepage hero metric updated.
- Kept `src/content/open-source/terraform-aws-eks-module.md` (a real OSS
  contribution) and AETHEL Cloud's fictional multi-cloud narrative, which are
  content, not deployment infrastructure.

## [Unreleased] — Single deployment architecture (2026-08-03)

H1 from the full-site audit pass (`docs/audit-report-2026-08-03.md`).

### One site on every deployment path
- **`deploy/Dockerfile`** (Caddy / K8s) now serves the Astro build output
  (`hybrid-cloud/.firebase-public`) instead of the legacy root files, so the
  homelab deployment shows the same homepage/projects/engineering hub as
  Firebase. Fails loudly if the output is missing (run `npm run build` first).
- **`scripts/deploy-aws-s3.sh`** (S3/CloudFront) stages the Astro build output
  instead of copying the legacy root files; it runs `npm run build` first if
  the output is missing.
- **`npm run stage:hosting`** is now `npm run build && npm run validate:hosting`;
  `hybrid-cloud/scripts/build-static-site.sh` and
  `scripts/prerender-hosting.mjs` were removed (they rebuilt the deploy output
  from the legacy root files, overwriting the Astro site).
- `deploy/.dockerignore` anchors `*.md` to the root so the docs shipped inside
  the Astro output are not excluded from the image context.

### Legacy homepage removed
- Deleted the legacy root `index.html` and `projects/index.html` (they were the
  source for the Docker and AWS paths and drifted from the Astro homepage). The
  homepage and `/projects/` are now generated only by Astro.
- Updated `check-html-links.mjs`, `validate-projects.mjs`, `validate:html`, and
  the frontend/case-study tests (tests now build minimal page shells
  in-memory). README + operations docs updated.

### Fixed: featured grid no longer renders client-side (Phase-2 regression)
- The H4 SSR-guard edit accidentally dropped the `renderFeaturedCaseStudies()`
  call from `initProjects()`. It was masked on the Astro homepage (SSR cards)
  and the old legacy homepage (static cards), but any client-rendered featured
  grid stayed empty. Restored the call after the SSR guard.

## [Unreleased] — Manual light/dark theme toggle + CSS token consolidation (2026-08-03)

### Theme toggle
- The site now has a **manual light/dark toggle** (☾/☀) in the site navigation,
  in addition to the system-preference default. The choice is persisted in
  `localStorage`; system changes are followed until the visitor picks a theme.
- `theme.js` runs synchronously in `<head>` (external file — CSP `script-src
  'self'` compliant) and sets `<html data-theme>` before the stylesheet
  applies, so there is **no flash of the wrong theme**.
- All theme CSS now keys off `[data-theme="light"]` attribute selectors
  (styles.css + case-study.css), sharing one code path between the manual
  toggle and the system preference. No-JS visitors get the dark default.
- Wired into `SEOHead` (all Astro pages), the legacy pages, the service-worker
  precache, the asset sync, and the Docker image.

### CSS refactor (safe subset)
- Consolidated the three duplicated `:root` token blocks (main, engineering,
  design-polish) into a single canonical block at the top of `styles.css`;
  `--max` is now 1200px in one place. No visual change — the previous cascade
  already resolved to the same values.

## [Unreleased] — Legacy articles migrated into the engineering blog (2026-08-03)

Phase 3 of the full-site audit pass (`docs/audit-report-2026-08-03.md`). H2.

### One article system
- The 5 legacy `/articles/*.html` pages are now Astro blog posts in
  `src/content/blog/` (converted HTML → MDX with full frontmatter: dates,
  categories, tags, reading time). They gain the engineering portal's chrome,
  categories/tags/series navigation, related-content graph integration, and the
  unified `/rss.xml` + `/engineering/rss.xml` feeds.
- The legacy `/articles/` system was removed: index, pages, Astro page, and the
  `public/` mirrors. Legacy URLs redirect to the blog:
  - `/articles/` → `/engineering/blog/`
  - `/articles/{slug}.html` → `/engineering/blog/{slug}/` (Astro static
    redirects; the Caddy path gets them from the Astro output once consolidated)
- Homepage evidence links point at the blog; sitemap emits the blog routes;
  the service-worker precache covers the blog posts.

### Feeds
- `scripts/generate-rss.mjs` now sources `/rss.xml` + `/atom.xml` from the blog
  content collection instead of the deleted legacy article files (8 posts).

### Other cleanup
- Removed legacy article references from `deploy/Dockerfile`,
  `hybrid-cloud/scripts/build-static-site.sh`, `scripts/sync-public.mjs`,
  `README.md`, and the validation/tests. The internal link checker treats
  `/articles/*` as Astro-generated redirects.

## [Unreleased] — Site-wide chrome consistency + case-study URL canonicalization (2026-08-03)

Phase 2 of the full-site audit pass (`docs/audit-report-2026-08-03.md`).

### Consistent navigation & SEO on every Astro page
- `/projects/`, `/projects/{slug}/`, and `/articles/` now use `EngineeringNav` +
  `SEOHead` (previously the minimal `case-site-header` with hand-written meta).
  The projects/ articles index pages now ship full OG/Twitter metadata and the
  site-wide dropdown/search navigation.

### Case-study URLs: pretty URLs are now canonical
- `/projects/{slug}/` is the canonical case-study URL; the legacy flat shells
  (`/projects/{slug}.html`) are now **redirect stubs** (meta-refresh + canonical
  to the pretty URL, `noindex,follow`) for backward compatibility.
- All internal "Read case study" links (homepage, catalogue, client renderers)
  now point at the pretty URLs.
- Sitemap emits pretty URLs; `scripts/prerender-case-studies.mjs` pre-renders
  only the pretty pages; `scripts/validate-hosting-output.mjs` validates the
  pretty pages as canonical and the shells as redirect stubs.
- `deploy/Caddyfile` adds a permanent redirect for `/projects/{slug}.html` on
  the Caddy/AWS path.
- Tests updated accordingly (renderer tests build the case-study shell
  in-memory; metadata tests expect pretty-URL canonicals and stub shells).

### Fixed: public/ index files shadowed the Astro catalogue pages
- `public/projects/index.html` and `public/articles/index.html` (mirrored from
  the legacy root files) were copied verbatim by Astro and **overwrote** the
  generated `/projects/` and `/articles/` pages in the deploy output. Excluded
  `index.html` from the nested-dir sync so the Astro pages win.

### Removed duplicate client-side rendering (H4)
- `app.js` no longer re-renders the server-rendered featured-project grid or the
  SSR project catalogue on first load (avoids a redundant `/projects.json`
  fetch + post-paint DOM swap). Client rendering is still used for filtering,
  fragment navigation, and non-SSR pages.

### Restored the OpsDesk Sentinel Console (M1)
- The interactive RBAC / SLO / chaos sandbox is back on the homepage
  (`src/pages/index.astro`), wired by the existing `app.js` console code
  (persona switching, chaos injection, backup verification, live log stream).

## [Unreleased] — Light-mode readability fix + asset cleanup (2026-08-03)

From the full-site audit pass (`docs/audit-report-2026-08-03.md`).

### Fixed: light theme was unreadable
- `h1/h2/h3` no longer hardcode `#ffffff` — they use `var(--text)` so headings resolve
  correctly in both color schemes (previously white-on-white in light mode).
- `.hero-subtitle` (`#cbd5e1`), `.contact-card strong`, `.case-proof`, and the gradient
  display titles (`h1`, `.eng-page-title`, `.eng-page-title span`) all get explicit
  dark-on-light variants in the `prefers-color-scheme: light` block.
- Header/nav adapt to the light palette: `.site-header`/`.eng-site-header` become
  light, so nav links (which use `var(--muted)`) no longer sit dark-on-dark. The legacy
  mobile drawer background is light too.
- `.button.secondary`, `.specialty-btn`, `.skip-link`, and the CTA banner get light-mode
  variants (the CTA is now a light panel so its text tokens adapt).
- Colored badge/metric text (status badges, suite/context badges, platform metrics,
  AETHEL SLO, status-page banners) uses darker shades in light mode to pass contrast.
- `case-study.css`: architecture-flow labels, hybrid section/callout, the sticky
  `.case-navigation` bar, related cards, and the last evidence-bar chip now adapt to
  light. Terminal/code blocks (`.evidence-output`) intentionally stay dark.

### Removed
- `assets/platform-operations-hero.png` (1.4 MB) — verified unreferenced everywhere;
  the optimized `.webp` hero is the only shipped asset. Updated `scripts/sync-public.mjs`.

### Verified (no change needed)
- **Fonts are NOT broken.** The identical bytes across `public/fonts/*.woff2` are the
  expected pattern for Google Fonts **variable fonts** (one variable file per family
  with a `wght` axis). In-browser ink-coverage measurement confirmed weight 700 renders
  ~+50% ink vs 400 on Plus Jakarta Sans. No font change was made.

## [Unreleased] — Visual design & UI polish pass (2026-08-02)

A site-wide visual-consistency pass (`styles.css` + a few page markups). No
content, wording, navigation structure, SEO, or functionality changed.

### Fixed: project catalogue was completely unstyled
- `.project-card`, `.project-grid`, badges, `.tag-list`, `.project-links`,
  `.project-details`, `.project-meta`, toolbar and empty state had **no CSS**
  anywhere — the catalogue rendered as a flat, borderless list. Added a full
  card style matching the site's design language (panel bg, 14px radius,
  subtle shadow, hover lift).

### Visual consistency
- **One card language**: homepage cards (`.case-preview`, capability, evidence,
  experience, contact) now match engineering cards — 14px radius, 1.5rem
  padding, unified subtle shadow, consistent `-2px` hover lift (was 16px/
  20px radius, heavy shadows, -2/-3/-4px hovers).
- **Buttons**: unified 8px radius, 44px min-height, one transition; removed
  inline `font-size` overrides on the hub RSS and talks buttons that rendered
  them smaller.
- **Chips/pills**: homepage tag chips (6px squares) now match engineering
  pills (999px, mono, consistent padding).
- **Width**: homepage `--max` raised 1080px → 1200px to match the engineering
  portal (`--eng-max`), so content columns align across the whole site.
- **Motion**: standardized `cubic-bezier(0.16,1,0.3,1)` transitions and reduced
  distracting hover transforms.
- Added design tokens `--radius-sm`, `--radius-lg`, `--radius-pill`, `--ease`,
  `--card-shadow`, `--card-shadow-hover`.

### Skills page
- Replaced inline skill-bar styles with the existing design-system classes
  (`.eng-skill-category-title`, `.eng-skill-name`, `.eng-skill-level`,
  `.eng-skill-bar`, `.eng-skill-bar-fill`) — consistent with the rest of the
  engineering pages.

### Follow-up polish (same pass)
- **Resume page**: experience-entry headers now use the design-system classes
  (`.eng-resume-entry-header/title/subtitle/date`); key-skills pills use
  `.eng-evidence-link` instead of inline-styled `mini-label`s.
- **Experience page**: timeline dates use `.eng-timeline-date`; technology
  tags use `.eng-timeline-tags` pills (matching the AETHEL timelines).
- **Brand gradient on page titles**: `.eng-page-title` now uses the same
  subtle white→sky gradient as the homepage hero; accent `<span>` words get a
  sky→violet gradient — consistent identity across the portal.
- **Light mode fixed**: the base dark `body` rule previously overrode the
  light-mode media query (wrong ordering) and homepage cards hardcoded dark
  rgba backgrounds. Homepage cards now use `var(--panel)` and the light
  body/`.eng-body` backgrounds are re-asserted, so both color schemes render
  correctly (verified in browser).

### Responsive / accessibility
- Fixed horizontal overflow at mobile: footer links now wrap; wide tables
  (blog/docs/research/KG) scroll via `display:block + overflow-x:auto`;
  download cards wrap with full-width buttons on small screens.
- Unified `:focus-visible` ring (2px accent, 2px offset) across all
  interactive elements and card links.
- Verified no horizontal overflow on all 19 key pages at 390px width.

Verified with `npm run check` (exit 0, 32 tests, headless e2e).

## [Unreleased] — Repo root holds only portfolio website content (2026-08-02)

The repo root now contains **only the portfolio website**. Deployment and
infrastructure for hosting the site moved into a top-level `deploy/` directory:

- `deploy/k8s/` (base + overlays), `deploy/terraform/` (aws + aws-static-portfolio)
- `deploy/Dockerfile` (Caddy image — `COPY deploy/Caddyfile`), `deploy/Dockerfile.runner`,
  `deploy/docker-compose.yml` (build context `..`, dockerfile `Dockerfile`),
  `deploy/Caddyfile`, `deploy/trigger-gitea-pipeline.sh`, `deploy/.dockerignore`
- Updated references: `.gitea/workflows/ci-cd.yml` (buildkit `--local dockerfile
  ${WORKDIR}/deploy`), `.gitea/workflows/pr-validation.yml` (kaniko Dockerfile +
  kustomize overlay paths), `scripts/preflight-cloud-cost-check.sh`
  (`deploy/terraform/aws`), `.gitea/README.md` + `docs/AWS-SETUP.md` +
  `README.md` (path docs).
- `hybrid-cloud/` is untouched (still the Astro build-output container and AETHEL
  Cloud bundle; retargeting the build output to a gitignored dir was intentionally
  deferred).

Verified with `npm run check` (exit 0, 32 tests, headless e2e).

## [Unreleased] — Homepage redesign + repo-root cleanup (2026-08-02)

The homepage (`/`) is now the single recruiter landing page, fully wired into
the engineering platform, and the dead legacy files at the repo root are gone.

### Homepage (`src/pages/index.astro`)
- Replaced the hand-rolled legacy header with the shared `EngineeringNav` —
  the homepage now has the same navigation as the rest of the site (Projects,
  About, Engineering dropdown, AETHEL Cloud, Open Source, Contact, Pagefind
  search) instead of a small "Engineering Portal" pill.
- Removed the "OpsDesk Live Sentinel Console" interactive sandbox section
  (simulated widget that interrupted the evidence flow).
- Hero now links to the Engineering Hub alongside Resume/Projects/LinkedIn.
- Recruiter CTA section now points to the Engineering Hub instead of a third
  "Download Resume" button; footer expanded with Engineering Hub / Projects /
  Blog / Skills links.

### Repo-root cleanup
- Deleted `sitemap.xml` (root) — never deployed; Astro `src/pages/sitemap.xml.ts`
  generates the real sitemap. `tests/metadata.test.mjs` now validates the built
  sitemap (skips when the site hasn't been built).
- Deleted `resume.html` (root + public) — an orphan duplicate of `/resume/`;
  nothing linked to it. Removed from `scripts/sync-public.mjs` ROOT_FILES,
  `scripts/check-html-links.mjs`, and the `validate:html` script.
- `index.html` (root) was kept: it is still load-bearing for the legacy AWS
  deploy path (`scripts/deploy-aws-s3.sh` deploys it directly) and for
  `scripts/validate-projects.mjs` (reads `data-suite-project` markers).

Verified with `npm run check` (exit 0, 32 tests, e2e headless).

## [Unreleased] — Interconnected engineering platform / content graph (2026-08-02)

The site was transformed from a set of independent sections into one connected
engineering platform. Every page now participates in a knowledge graph with
forward + backward links, so no visitor reaches a dead end and a recruiter can
verify any claim in ≤3 clicks.

### New cross-linking infrastructure
- `src/lib/content-graph.ts` — central cross-linking engine unifying
  `projects.json`, the Astro collections, and the AETHEL Knowledge Graph.
  Provides topic matching (with alias expansion), related projects/articles/
  docs/research/releases/open-source, KG ADR/runbook/incident lookups, and a
  one-stop `relatedGroupsForTerms()` builder.
- `src/data/talks.ts` — talks moved to a typed data module so the graph can
  link talks ↔ projects/articles/research.
- `src/components/RelatedContent.astro` — reusable grouped "related content"
  block (projects, articles, docs, research, ADRs, runbooks, talks, releases).
- `src/components/Breadcrumbs.astro` — reusable breadcrumb with `BreadcrumbList`
  JSON-LD.

### Pages wired into the graph
- Case studies (`case-study.ts` + `/projects/{slug}/`): every project page now
  links to similar projects, skills demonstrated, architecture, ADRs, runbooks,
  incidents, resume evidence, and career experience — on both the legacy flat
  shells and the pretty URLs.
- Skills (`/skills/`): every skill shows an evidence trail (projects, articles,
  docs, KG entities, open-source, talks); skills without direct evidence are
  honestly flagged. 24 of 25 skills now have direct public evidence.
- Resume & Experience: every role links to supporting projects, articles,
  documentation, and engineering records; skills link to their evidence anchors.
- Engineering Hub: "Verify a claim in three clicks" journey cards (Kubernetes,
  Terraform, Python, Observability) + a Portfolio-evidence cross-link grid.
- Blog/research/docs detail pages: "Related content" blocks linking to the
  projects, docs, research, talks and KG records that implement the same ideas.
- Knowledge Graph entity pages: "Portfolio connections" section linking each
  KG entity back to the public projects and articles that demonstrate it.
- Talks: each talk links to its related projects/articles/research.
- Homepage: expanded evidence library (research/talks/KG/career), capability →
  skills links, experience → timeline/resume links, featured-project `ItemList`.

### Fixes
- Fixed broken JSON-LD everywhere: Astro does not evaluate `{}` inside raw
  `<script type="application/ld+json">` tags, so all Article/SoftwareSourceCode
  structured data rendered as literal text. Now uses `set:html`.
- Removed dead `scripts/generate-sitemap.mjs` reference from `package.json`
  (file was deleted; Astro `sitemap.xml.ts` now generates the sitemap).
- Removed empty legacy directories under `src/pages/engineering/`
  (`adr/`, `incidents/`, `platform/`, `rfc/`, `runbooks/`, `services/`).
- `playwright.config.ts`: HTML reporter no longer auto-opens a Chromium GUI
  (`open: 'never'`).
- Homepage "Reference library" CTA now points directly to `/engineering/kg/rfcs/`
  instead of the redirect route.

### SEO / structured data / accessibility
- Added `ItemList` (projects, skills, experience), `BreadcrumbList`,
  `isPartOf`, and enriched `Person`/`Occupation` JSON-LD.
- Breadcrumbs on skills/resume/experience/projects catalogue/project pages.
- Accessible labels on all new evidence trails and related-content sections.
- Whole-word KG matching so short terms ("rust", "go") no longer match
  unrelated entity descriptions.

Verified with `npm run check` validators (data, html, links, sitemap, typecheck,
astro check, sw precache), `npm test` (32 pass), and `npm run test:e2e`
(5 pass, headless).

## [Unreleased] — Confidential-work labelling (2026-08-02)

Two case studies (`ldap-active-directory-migration`,
`legacy-proxy-containerization`) are **confidential in-house migrations** (legacy
RHEL 6 services containerized and moved to RHEL 9) performed at CGI Inc. — they
have no public repo by design. The site now presents them accurately:

- `projects.json` — added `confidential: true` and updated `context`/`summary`/
  `solution`/`outcome` to describe the RHEL 6 → RHEL 9 containerization work;
  schema (`projects.schema.json`) extended with the `confidential` field.
- `app.ts` / `case-study.ts` — render a "Internal migration · source not public"
  badge in place of a repository link when `confidential` is set (card grid and
  case-study pages), including carrying the flag through their normalizers.
- `styles.css` / `public/case-study.css` — `.confidential-note` pill styling.
- Verified in the browser: both projects show the badge and **no** repo button
  on their case-study pages and on the catalogue under "All projects" (25 cards).
- `npm run check` exit 0 (sitemap regenerated after the data change).

## [Unreleased] — GitHub source-code sync (2026-08-02)

Every GitHub repo referenced by the site now contains the **actual source code**
mapped from `/home/dev/Documents`. Verified with `npm run check` (exit 0) and
`npm run links:external` (41/41 resolve).

### Repo-linked projects (12) — stub repos now contain real source

- `opsdesk-idp`, `opsdesk-rag`, `opsdesk-chaos` — source from `apps/opsdesk-*`
- `secure-always-on-git-platform` — source from `migration-vps/`
- `oci-k3s-dr` — completed from `projects/oci-k3s-dr/` (dev branch)
- `hybrid-cloud-backup-static-platform` — from `portfolio/hybrid-cloud/`
- `wortlive-language-learning-overlay` — from `projects/learnerhelper/`
- `k8s-homelab-audit` — completed from `projects/k8s-homelab-audit/`
- `multi-node-gitops-kubernetes-platform` — from `infra-repo/clusters/homelab/`
- `self-hosted-gitea-delivery-platform` — from `apps/gitea-runner/`
- `high-throughput-data-stream-processor` — from `enterprise-platform-lab/apps/data-stream-processor/`
- `dual-gpu-ai-orchestrator` — verified complete (api-gateway/llm/vision services)

### New repos created + linked for previously-linkless projects (11)

`notesapp-offline-android-notes`, `k8s-maintenance-orchestrator`,
`k8s-service-path-analyzer`, `k8s-dr-validator`, `k8s-rbac-attack-path-analyzer`,
`k8s-capacity-placement-optimizer`, `ansible-cluster-administration`,
`aws-static-portfolio-delivery`, `full-stack-observability`,
`backup-storage-recovery-operations`, `gpu-inference-k3s` — all public, with real
source pushed, and `projects.json` updated with "View public repository" links.
**23 of 25** projects now link to a repo. (`ldap-active-directory-migration` and
`legacy-proxy-containerization` have no discoverable source in `/home/dev/Documents`.)

### Open-source repos (5) — all now contain real source

`argocd-applicationset-generators`, `backstage-platform-templates`,
`cilium-network-policies`, `gitops-operator` (new kopf operator + Environment CRD),
`kafka-prometheus-exporter` (new Python exporter). All 5 previously README-only.

### Security

- Redacted a live Tailscale auth key found in
  `infra-repo/clusters/homelab/prod/networking/vpn/tailscale-secret.yaml` before
  any public push; all pushes exclude `.env`, keys, certs, kubeconfigs, `*.tfstate`.
- Verified no high-entropy secrets in any pushed source.

## [Unreleased] — Local preview fix (2026-08-01)

### aethel/engineering pages invisible when running locally (FIXED)

**Root cause:** The README's `Local development` flow ran `python3 -m http.server
8080` from the repo root, which serves only the legacy static site. The Astro
engineering portal (aethel/, engineering/) is generated into
`hybrid-cloud/.firebase-public`, so those pages were unreachable locally — they
only ever appeared on a correctly-served build output.

**Fix:**
- Added `npm run dev` (`sync-public.mjs && astro dev`) and `npm run preview`
  (`astro preview`, serves the build output) scripts in `package.json`.
- Updated `README.md` `Local development` to document serving the build output
  (`npm run preview`, or `python3 -m http.server --directory
  hybrid-cloud/.firebase-public`) so the full site — including the AETHEL Cloud
  and Engineering Hub sections — is visible, with a warning that serving the repo
  root hides them.

Verified: `npm run dev` and `npm run preview` both serve `/`, `/aethel/`, and
`/engineering/` (all HTTP 200).

## [Unreleased] — Whole-site usage recheck (2026-08-01)

A full-site usage audit: every internal link across all 2,807 built pages was
verified over HTTP against the deployed output, and every dangling Knowledge
Graph reference was repaired. Verified with `npm run check` (exit 0), the HTTP
crawl (0 broken internal links), and `npm run links:external` (30/30).

### Broken internal links fixed (found via HTTP crawl)

- `src/pages/aethel/metrics/index.astro`: 4 hardcoded incidents used legacy IDs
  (`inc-042/041/040/039-*`) that don't exist in the Knowledge Graph. Remapped to
  real KG entities (`inc.0017`–`inc.0020`) so the table rows link to live
  incident pages instead of 404s.
- `src/content/releases/v2-13-1-kafka-hotfix.md`: two references to a legacy
  runbook/incident (`rnb-001-kafka-broker-recovery`, `inc-042-kafka-replication-lag`)
  that don't exist in the KG. Repointed to the real Kafka entities `rb.0103`
  (Kafka Consumer Group Lag runbook) and `inc.0001` (Strimzi Kafka partition &
  lag surge).

### Dangling Knowledge Graph references (defensive filtering)

- `src/data/kg.ts`: `out()` / `inc()` now drop edges whose target/source entity
  is missing from the KG, so the KG explorer and incoming-reference lists can
  never render links to nonexistent entities.
- `src/pages/engineering/kg/entity/[slug].astro`: outgoing-relationship links
  filter out targets with no entity before rendering.
- `scripts/check-external-links.mjs`: HTTP 999 (LinkedIn's anti-scrape block for
  non-browser clients on valid profiles) is now treated as valid instead of
  "broken", fixing a false positive on the LinkedIn profile link.

## [Unreleased] — Engineering-portal cleanup (2026-08-01)

A maintainability and quality pass over the Astro engineering portal and the
static portfolio. No design or route changes; every change was verified with
`npm run check` (data, HTML, links, sitemap, both typechecks, `astro check`,
full build, 32 unit tests, e2e).

### Dead code removed

- Unused components: `BlogCard` (was dead; now wired in and used by every blog
  listing), `Chart`, `CrossReferenceList`, `IncidentTimeline`, `GitHubActivity`.
- Orphaned `src/data/github-activity.json` and the build-time
  `scripts/fetch-github-activity.mjs` (network call on every build, nothing
  read the output). Removed from the `build` script and deleted.
- Dead libraries: `lib/remark-reading-time.mjs` and `lib/rehype-plantuml.mjs`
  (external PlantUML dependency, no content used it); unwired from
  `astro.config.mjs`.
- Unused `rfc` content-collection definition in `content.config.ts` and the
  unused `readingTimeFromWords` export.
- Unreachable `latency` chaos branch in `app.ts` (no button triggers it).
- Dead `.eng-github-activity` CSS block.
- Obsolete scripts: `deploy.sh`, `sync-with-terraform-k8s.sh`,
  `scripts/right-size-phase2.sh` (deprecated and self-blocked),
  `fix_projects.py` (hardcoded host paths), and the tracked-but-deleted
  `scripts/k3s/*` inventory scripts.

### DRY / consistency

- Blog card markup was duplicated across five listing pages; consolidated into
  `BlogCard.astro` (index, paginated, per-author, per-series pages).
- Homepage and project case-study pages now use the shared `SEOHead` component
  instead of hand-written meta blocks.
- Standardized `og:site_name` to "Korab Cenaj Engineering" across all static
  HTML (28 files) and the shell generator.
- `case-study.ts`: replaced the one `as any` View-Transition cast with a typed
  narrowing.

### Data hygiene

- Sanitized the machine-specific absolute path in
  `src/data/kg/knowledge-graph.json` (and the `kg:sync` generator) to a
  repo-relative path.
- Fixed corrupted emoji (mojibake) in the engineering hub section cards.

### Operational robustness

- Service worker: individual asset precaching instead of atomic `addAll`, so a
  single missing asset can no longer fail the whole install; replaced stale
  `/engineering/rfc|adr|runbooks|incidents` precache routes with the current
  `/engineering/kg/*` explorers. Test harness now derives `REQUIRED_ASSETS`
  from `sw.js`.
- Pinned mutable container tags: `gitea/act_runner:nightly` → `0.6.1`,
  `bitnami/kubectl:latest` → pinned digest in the sync CronJob.
- Removed the full `env | sort` dump from `validate-runner.yaml` (secret log
  hygiene).
- PWA: added `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png` and
  completed the `manifest.json` icon set.

### Content credibility

- **Rewrote the `/experience/` timeline.** It previously presented the fictional
  AETHEL Cloud as the owner's career (Senior Platform Engineer / Infrastructure
  Engineer / DevOps Engineer / Systems Engineer, 2018–present, with fabricated
  metrics such as "reducing deployment failures by 80%", "10M+ requests/day",
  "200+ Linux servers"). It now shows the real, evidence-backed history from the
  resume: IT Application Specialist @ CGI (May 2023 – Jul 2026) and Business
  Application Support @ IBM (Sep 2020 – Apr 2023).
- **Reconciled experience claims across the site.** About, Experience, and Resume
  pages claimed "10+ years"/"over a decade"; the homepage and downloadable resume
  say "nearly 6 years". All personal pages now use the evidence-backed
  "nearly six years of enterprise production operations".
- **Reframed the Talks page honestly.** It listed fictional presentations at real
  conferences (KubeCon, SREcon, HashiConf, CloudNativeCon, GitOpsCon, PlatformEng)
  with fabricated slide decks. Talks are now labelled "Illustrative demo talk"
  with a lead that states they are AETHEL Cloud demonstration materials, not
  public conference appearances.
- **Extended the mandatory AETHEL Cloud fictional notice** to every page that
  presents AETHEL content: all Knowledge-Graph explorers (via
  `KgExplorerLayout`), the engineering hub, architecture gallery, platform
  dashboard, status page, docs index + detail, research index + detail, release
  notes index + detail, open-source, talks, and downloads.
- **Removed unverified education/certification claims from the `/resume/` page.**
  It claimed an MSc/BSc (University of London / University of Prishtina) and five
  certifications (CKA, CKS, HashiCorp Terraform Associate, AWS Solutions Architect
  Professional, GCP Professional Cloud Architect) that appear nowhere else in the
  repository — including the authoritative downloadable `resume.html`. The web
  resume now mirrors the PDF: real CGI + IBM experience and no unsupported claims.

### Build reproducibility

- **Added `scripts/sync-public.mjs` and wired it into `npm run build`.** Root
  static assets (`styles.css`, `manifest.json`, `sw.js`, feeds, icons, resumes,
  `projects/*.html`, `articles/*.html`, `assets/`) are now mirrored into `public/`
  automatically before the Astro build, replacing the manual
  `cp styles.css public/styles.css` step. This prevents stale `public/` copies
  (an outdated `manifest.json`/`sw.js` previously reached the deploy output).
- Added `apple-touch-icon` links to `404.html` and `offline.html`.

### Performance & housekeeping

- **Removed the 1.4 MB PNG hero fallback from the deploy output.** The site ships
  the optimized `.webp` (40 KB); the legacy homepage's `<picture>` PNG fallback
  was switched to webp, `sync-public.mjs` excludes the PNG from the assets mirror,
  and `build-static-site.sh` no longer copies it. Largest deployed file is now
  under 200 KB.
- **Removed the `scratch/` directory** (14 temporary resume screenshots, ~4.1 MB,
  tracked in git and unreferenced) and updated the publication-roadmap policy
  that referenced it.
- **Reconciled the contact email.** The Astro portal used `korab@korab.space`
  while the authoritative resume and legacy homepage use
  `korabcenaj@gmail.com`; the portal now matches the resume everywhere.
- **Removed ~6.5 KB of dead CSS** (the PHASE 4 "Incident Timeline,
  Cross-References, Enhanced Runbooks" block and the Charts block) — styles for
  components removed in the earlier cleanup pass, confirmed unused across
  `src/` and `public/`.

### Formatting

- **Fixed malformed CSS formatting in `styles.css` and `case-study.css`.** The
  restored case-study styles and the shared case-study header/badge rules had
  unindented property declarations, duplicate rules, and runs of blank lines.
  Merged the duplicated `.context-badge` rule, indented every declaration inside
  its block, and collapsed blank-line runs. `case-study.css` went from 1207 to
  935 lines with zero semantic change (verified by whitespace-stripped diff and
  brace-balance check), and the deployed output is unaffected functionally.

### External link audit

- **Removed 9 broken "View public repository" links from `projects.json`.** The
  linked GitHub repos do not exist publicly (verified against the GitHub API and
  per-repo HEAD requests); the repos are private or uncreated, so the links
  returned 404 for every visitor. Removed the misleading `links` entries from
  `opsdesk-idp`, `opsdesk-rag`, `opsdesk-chaos`,
  `secure-always-on-git-platform`, `hybrid-cloud-backup-static-platform`,
  `wortlive-language-learning-overlay`, `multi-node-gitops-kubernetes-platform`,
  `self-hosted-gitea-delivery-platform`, and
  `high-throughput-data-stream-processor`.
- **Removed 5 open-source entries whose repos do not exist publicly**
  (`argocd-applicationset-generators`, `backstage-platform-templates`,
  `cilium-network-policies`, `gitops-operator`, `kafka-prometheus-exporter`) —
  they linked to `github.com/korabcenaj/*` pages that 404. The open-source page
  now lists only real, verifiable contributions (the upstream
  `terraform-aws-modules/terraform-aws-eks` module) plus the profile link.
- **Verified every remaining external link on the deployed site resolves** (4
  repo links + 7 case-study evidence blob links all return HTTP 200).

### Repositories created (via `gh`)

- **Created the 14 missing GitHub repositories** that the portfolio references
  and pushed an initial, evidence-bounded commit (README derived from the case
  study, MIT licence, `.gitignore`) to each:
  - 9 project repos: `opsdesk-idp`, `opsdesk-rag`, `opsdesk-chaos`,
    `secure-always-on-git-platform`, `hybrid-cloud-backup-static-platform`,
    `wortlive-language-learning-overlay`, `multi-node-gitops-kubernetes-platform`,
    `self-hosted-gitea-delivery-platform`, `high-throughput-data-stream-processor`
  - 5 open-source repos: `argocd-applicationset-generators`,
    `backstage-platform-templates`, `cilium-network-policies`, `gitops-operator`,
    `kafka-prometheus-exporter`
- **Re-added the "View public repository" links** to the 9 projects in
  `projects.json` (now valid — every link returns HTTP 200).
- **Restored the 5 open-source content entries** with valid repo URLs, and
  reworded the open-source page lead to describe them as illustrative
  implementations for the AETHEL Cloud demonstration platform (matching the
  honest framing of the repo READMEs and the fictional notice).

### Credibility & testing

- **Added fictional-platform notices to all 3 AETHEL-related blog posts.** The
  posts ("Building AETHEL Cloud", "Cilium eBPF + WireGuard", "Gateway API in
  Production") previously described AETHEL Cloud's scale (50 services, 1,200+
  pods, deployment frequency) as real production experience without the notice
  the README promises for every AETHEL page. Each post now opens with a note
  that AETHEL Cloud is a fictional demonstration platform and the figures are
  illustrative. Fictional-notice coverage is now complete across the site.
- **Expanded the Playwright e2e suite from 1 to 5 specs** (`e2e/content.spec.ts`):
  case-study repo link renders, blog posts carry the fictional notice, the
  open-source page links only to repositories, and the engineering hub shows the
  AETHEL notice.
- **Bumped the service-worker cache to `v23`** as a release marker so returning
  visitors re-precache after the extensive content changes.

### CI tooling

- **Added `npm run links:external`** (`scripts/check-external-links.mjs`): scans
  the deploy output and HEAD-requests every unique external URL, failing on
  broken references. Deliberately separate from `npm run check` (CI may be
  offline/rate-limited) and documented as a pre-deploy gate. Run against the
  current output: **30 unique external URLs, all resolve**.

### Housekeeping

- **Removed a stale service-worker precache entry.** The manual `OPTIONAL_ASSETS`
  list still referenced `/engineering/kg/workloads/`, which does not exist as a
  route (the Knowledge-Graph explorer set is `adrs, architecture, dependencies,
  entity, incidents, ownership, platform, rfcs, roadmap, runbooks, services,
  technology` — there is no `workloads` page). Verified the full 114-entry
  precache list now matches the deployed output with zero missing routes.
- **Added `scripts/validate-sw-precache.mjs` and wired it into `npm run check`.**
  After the build, it verifies every `REQUIRED_ASSETS`/`OPTIONAL_ASSETS` path
  exists in the deploy output and fails on dead entries — so the manual precache
  list can no longer drift silently (it was proven to drift in this pass).

## [Unreleased] — Production-readiness hardening (2026-07-31)

A full production-hardening pass over the static portfolio + Astro engineering
portal. No redesign: the design language, content, and routes were preserved.
Every change was verified with `npm run check`, a full route crawl, browser
console tests, and Lighthouse.

### Critical fixes

- **Restored the entire case-study detail stylesheet.** The working-tree
  `styles.css` had silently lost the `.case-hero` / `.case-facts` /
  `.case-section` / `.evidence-output` / `.scope-note` / `.case-navigation` /
  `.case-site-header` / `.suite-card` etc. rules (present in the committed
  history). Case-study pages were rendering unstyled. Restored all missing
  rules; shared classes (`case-site-header`, `context-badge`) stay global, the
  rest moved to a dedicated `public/case-study.css`.
- **Fixed project case-study placeholders.** Removed 13 "Technical case study
  coming soon" markdown files (`src/content/projects/*.md`) and dropped the
  unused `projects` content collection. Project case studies now use
  `projects.json` (the single source of truth) everywhere.
- **Pre-rendered the pretty project URLs.** `/projects/{slug}/` previously
  showed a client-only "Loading validated case-study data…" stub (empty with
  JS disabled). `scripts/prerender-case-studies.mjs` now renders both the
  legacy `/projects/{slug}.html` shells **and** the pretty URLs at build time
  using the same `case-study.js` rendering path. Every case study is now fully
  server-rendered with JSON-LD.
- **Fonts now actually load in production.** The deployed CSP blocked Google
  Fonts (`style-src`/`font-src`), so every page fell back to system fonts and
  logged CSP violations. Fonts (Plus Jakarta Sans + JetBrains Mono, latin
  woff2, `font-display: swap`) are now self-hosted in `public/fonts/` and
  declared with `@font-face` in `styles.css`.
- **Fixed the CSP so the site actually works.** The strict CSP blocked inline
  `style=` attributes (hundreds across the portal) and Astro's inlined module
  scripts. Now:
  - `style-src 'self' https://cdn.jsdelivr.net 'unsafe-inline'` — inline
    `style=` attributes are author-controlled and required by the design.
  - `script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'` —
    `'unsafe-inline'` **removed** (all scripts external via
    `vite.build.assetsInlineLimit: 0`; no inline handlers anywhere) and
    `'unsafe-eval'` is NOT used — only `'wasm-unsafe-eval'`, which Pagefind's
    WASM search index requires.
  - Pagefind is now loaded with a plain runtime `import('/pagefind/pagefind.js')`
    (marked `external` in the bundler) instead of `new Function(...)`, which
    the strict CSP would have blocked.
  - Fixed two invalid KaTeX SRI hashes that blocked the KaTeX CSS and
    auto-render script from loading.

### High fixes

- **Resolved duplicate routes.**
  - Sitemap now lists each project exactly once (the canonical
    `/projects/{slug}.html` URL); the duplicate pretty-URL entry is gone.
  - `public/resume.html` (a stale artifact with a self-referential canonical
    conflicting with `/resume/`) is now `noindex, follow` + canonical → `/resume/`.
  - Blog pagination starts at page 2 — `/engineering/blog/page/1/` no longer
    duplicates `/engineering/blog/`.
- **Removed the hardcoded incident timelines.** Each incident page showed the
  same Kafka-specific sample timeline regardless of the incident. The accurate
  per-incident `## Timeline` tables already in the content now render alone.
- **Service worker now covers the whole portal.** SW registration added to the
  shared engineering nav (previously only the homepage/projects index
  registered it). Precache expanded from 23 to 106 entries covering every
  project (both URL forms), all engineering/AETHEL indexes, and all legacy
  articles. Cache version bumped to v22.

### Medium fixes (a11y, semantics, rendering)

- **Nav dropdowns** — full WAI-ARIA menu-button keyboard support (ArrowUp/Down
  to open + move, Home/End, Escape closes and returns focus), `aria-haspopup`,
  click leaves focus on the trigger.
- **Search modal** — focus trap, focus returned to the trigger on close,
  `aria-live` results region, results closed via event delegation (no inline
  `onclick`).
- **Pagination** — disabled Previous/Next render as non-focusable `<span>`s
  instead of focusable links with no `href`.
- **Color contrast** — dark-theme `--subtle` raised from `#64748b` (4.18:1,
  below WCAG AA) to `#7c8ca6` (5.83:1); case-study diagram captions now use
  theme-aware backgrounds.
- **Heading order** — homepage sentinel `h4`s → `h3`s (Lighthouse heading-order
  violation fixed).
- **Architecture Explorer** — filter/mode/topic chips expose `aria-pressed`.
- **`offline.html`** — added a skip link.
- **Copy buttons** — extracted the duplicated copy-to-clipboard script into one
  shared `CopyCode` component (BlogLayout, docs, releases, research); the
  enhanced runbook variant is preserved.
- **Mermaid** — auto-render now matches both Shiki-rendered
  (`pre[data-language="mermaid"]`) and hand-written blocks (this was broken:
  docs/blog Mermaid diagrams rendered as raw code); added a loading state, a
  visible CDN-failure fallback, and light/dark theme selection.
- **Page transitions** — Astro `<ClientRouter />` mounted on the engineering
  nav (same-origin view transitions across the portal) with
  `@view-transition { navigation: auto }` and `prefers-reduced-motion` support;
  removed the dead `<meta name="view-transition">` tags.
- **Images / metadata** — hero now uses WebP directly with a preload
  (`fetchpriority="high"`); the 1.4 MB PNG fallback was removed from the deploy
  artifact; `SEOHead` emits `Article` JSON-LD for article pages; `og:site_name`
  unified to "Korab Cenaj Engineering"; contact email unified to
  `korab@korab.space` across homepage, contact, and the printable resume.

### Performance & Core Web Vitals

- Global `styles.css` reduced from ~114 KB to ~97 KB by splitting the
  case-study detail styles into `case-study.css` (loaded only by
  `/projects/{slug}` pages) — less render-blocking CSS on every other page.
- Hero WebP preloaded (LCP).
- Self-hosted fonts with `font-display: swap` (no FOUT-blocking).
- Project-page layout shift eliminated: CLS 0.253 → 0 (was caused by the
  client-only "Loading…" stub being replaced after paint; pages are now fully
  server-rendered).

### Removed unfinished features / placeholders

- 13 "coming soon" project markdown stubs (content lives in `projects.json`).
- The unused `projects` content collection.
- Hardcoded sample incident timelines.
- Dead `view-transition` meta tags.
- 1.4 MB unused PNG hero fallback from the deploy artifact.

### Verification

- `npm run check` — **exit 0**: data, HTML (html-validate), links, sitemap,
  TypeScript (vanilla + Astro), `astro check` (0 errors / 0 warnings), full
  build, 32 unit tests, 1 e2e test.
- All 154 built routes return HTTP 200 (route crawl, 0 failures).
- Browser-tested under the exact deployed CSP header: zero CSP violations, zero
  console errors on home / project / blog / docs / runbook / engineering pages;
  search, Mermaid, copy buttons, nav keyboard, mobile menu, and view
  transitions all verified working.
- Lighthouse on all three representative routes — see
  `docs/production-readiness-metrics.md`.
