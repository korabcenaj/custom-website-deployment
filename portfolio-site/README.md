# Korab Cenaj portfolio

Static portfolio for an Infrastructure and Platform Engineer focused on Linux,
Kubernetes, Google Cloud, Terraform, automation, observability, secure
operations, backup, recovery, distributed application platforms, and reliable
application delivery.

Public site: <https://korab.space>

![Engineering Landscape](assets/diagrams/engineering-landscape.svg)

The landscape is a public-safe logical view of public delivery, Google Cloud,
Oracle Cloud recovery, local k3s, source control, automation, and observability.
Browse the
[visualization index](docs/visualization-index.md) for detailed diagrams,
runbooks, source files, and review boundaries.

## Site architecture

```text
Git repository
      |
      v
Gitea validation workflow (dev)
      |
      v
Firebase Hosting
      |
      v
Public HTTPS portfolio

Local k3s cluster --> allowlisted encrypted configuration inventory --> private Cloud Storage
        |                                            |
        |                                            v
        |                         logs, metrics, alert policies, dashboard, budget
        |
        +--> controlled encrypted recovery artifact --> private OCI Object Storage
```

The website is intentionally static. It has no backend, database, Cloud Run
dependency, server-side rendering, or client-side framework. The separate
`hybrid-cloud/` implementation documents Terraform-managed Google Cloud,
Kustomize-managed Kubernetes, federated identity, encrypted backups, and
decrypt-and-list restore inspection.

The repo root holds **only portfolio website content**. Deployment and
infrastructure for hosting the site live in `deploy/` (`k8s/`, `terraform/`,
`Dockerfile`, `docker-compose.yml`, `Caddyfile`, `trigger-gitea-pipeline.sh`).

## Local development

The site is a hybrid: the legacy static portfolio (root `styles.css`,
`projects/*.html`, feeds, resume) is merged at build time with the Astro
engineering portal (`src/pages/`, which includes the **AETHEL Cloud** and
**Engineering Hub** sections) into `hybrid-cloud/.firebase-public`.

To see the **full site** — homepage, projects, the engineering blog, *and* the
aethel and engineering pages — serve the build output (it contains everything):

```bash
npm install
npm run build
npm run preview      # Astro preview server → http://localhost:4321
```

or equivalently:

```bash
npm run build
python3 -m http.server 8080 --directory hybrid-cloud/.firebase-public
```

Open `http://localhost:4321` (or `http://localhost:8080`). The homepage loads
validated project data from `projects.json`; project detail pages use the same
data through `case-study.js`. The **Engineering** and **AETHEL Cloud** sections
are reachable from the home-page cards and the site navigation.

> ⚠️ Serving the *repo root* (e.g. `python3 -m http.server` with no
> `--directory`) only exposes the legacy static site — the Astro
> aethel/engineering pages live in the build output and will 404.

For live-reload editing of the Astro portal:

```bash
npm run dev          # syncs public/ then starts the Astro dev server → :4321
```

## Validation

```bash
npm run check
npm run diagrams:check
npm run docs:links
npm run links:external   # verify every external link in the deploy output resolves
find . -name '*.json' -not -path './node_modules/*' -print0 | xargs -0 -n1 jq empty
git diff --check
```

`npm run check` validates project data, HTML, TypeScript, the static build, the
service-worker precache list, and browser-oriented tests. `npm run links:external` (after `npm run build`) HEAD-requests
every external link in the deploy output and fails on broken references; it is kept
out of `check` because CI may be offline or rate-limited, so run it before deploying.
CI is configured to render the Firebase public
directory, validate Terraform and Kubernetes manifests, scan for high-severity
issues, deploy the static release, and request the generated and custom-domain
URLs.

Generate or refresh the text-sourced diagrams with:

```bash
npm run diagrams
npm run diagrams:check
```

## Engineering portal (Astro)

The portfolio has evolved into an engineering portal alongside the static site. The
portal is built with Astro and covers the **Engineering** section (blog, platform
documentation, architecture, RFCs, ADRs, runbooks, incidents, research, release notes,
dashboard, status, talks, downloads) and the **AETHEL Cloud** section — a fictional
enterprise platform simulation. Every AETHEL Cloud page carries a notice clarifying it is
fictional and educational.

- `src/pages/` — Astro routes for the portal.
- `src/components/` — shared, reusable components (`EngineeringNav`, `BlogLayout`,
  `MermaidDiagram`, `AethelNotice`, `TableOfContents`, etc.).
- `src/content/` — content collections: `blog`, `docs`, `rfc`, `adr`, `runbooks`,
  `incidents`, `research`, `releases`, `projects`, `open-source`. Schemas live in
  `src/content.config.ts`; add content by dropping a Markdown/MDX file into a collection
  directory.
- `src/lib/rss.ts` — shared RSS feed builder. Feeds are declared in `src/pages/rss.xml.ts`
  (all public articles), `src/pages/engineering/rss.xml.ts` (engineering content),
  `src/pages/research/rss.xml.ts` (research), and `src/pages/open-source/rss.xml.ts`
  (links out to repositories). Add a feed by declaring a source list; the builder supports
  external-link fields via `linkField`.
- `src/pages/sitemap.xml.ts` — generates the sitemap from content collections at build time.
- `public/` — static assets mirrored into the Astro build (stylesheets, case-study shells,
  articles, resumes). Root static files are synced into `public/` automatically at build time
  by `scripts/sync-public.mjs` (run first in `npm run build`), so edits to `styles.css`,
  `manifest.json`, `sw.js`, feeds, icons, or `projects/*.html` never go stale in the deploy
  output. `public/` also holds build-only assets with no root counterpart (`fonts/`,
  `case-study.css`, `downloads/`, `talks/`). Case-study detail styles live in their own
  `public/case-study.css` (loaded only by `/projects/{slug}` pages) so the global
  stylesheet stays small and non-render-blocking elsewhere.
- Fonts are self-hosted under `public/fonts/` (Plus Jakarta Sans + JetBrains Mono, latin
  subset, `font-display: swap`) — no Google Fonts request, which keeps the strict CSP
  (`font-src 'self'`) valid and avoids a third-party render dependency.
- Mermaid v11 is rendered client-side from the jsDelivr CDN via `MermaidDiagram.astro`;
  KaTeX renders math in blog posts. The CSP in `firebase.json` allows the CDN host.

The build flow is: `npm run build` → TypeScript, then `astro build` into
`hybrid-cloud/.firebase-public`, then `scripts/post-build.mjs` (syncs `docs/` and
`hybrid-cloud/docs/`, pre-renders the legacy flat case-study shells), then Pagefind.
`scripts/validate-hosting-output.mjs` validates the result. CI deploys the Astro output
directly; the legacy static site remains reachable through its original URLs.

Type checking: `npm run typecheck` covers the vanilla client build (`app.ts`,
`case-study.ts`); `npm run typecheck:astro` (`tsc -p src/tsconfig.json`) and
`npm run astro:check` (`astro check`) cover the Astro `src/` tree. `src/tsconfig.json`
extends `astro/tsconfigs/strict` so the editor resolves Astro content types for
TypeScript files under `src/`. Both are part of `npm run check`.

## Content and project data

- `src/pages/index.astro` is the homepage: recruiter-facing copy, featured work,
  capabilities, experience, evidence, and the interactive OpsDesk Sentinel sandbox.
- `src/pages/projects/index.astro` is the filterable complete project catalogue.
- `styles.css` contains the responsive, dark technical design system.
- `app.ts` renders the validated project catalogue and featured cards.
- `projects.json` is the source of truth for project summaries, evidence,
  technologies, operational controls, validation, lessons, limitations, and
  case-study links.
- `projects/*.html` are lightweight case-study shells rendered from the shared
  project data.
- `src/content/blog/` contains the engineering blog posts (operational writing,
  incident analyses, and the evidence guide); the legacy `/articles/*` URLs
  redirect to them.
- `resume.html` is the maintained resume source; `Resume.pdf` is the generated downloadable asset.
- `docs/architecture/` contains Mermaid sources, generated SVGs, and metadata.
- `docs/runbooks/` contains public-safe operational procedures with diagram links.
- `docs/publication-roadmap.md` is the 12-month editorial calendar (14 series,
  per-article production specs: outline, screenshots, diagrams, code,
  implementation work, benchmarks, dependencies). Every published article must
  meet its spec's evidence requirements before it ships.
- `docs/production-readiness-metrics.md` and `docs/production-readiness-audit.md`
  record the 2026 hardening pass (before/after Lighthouse + accessibility) and
  the audit findings disposition; `CHANGELOG.md` logs the changes.
- `scripts/generate-diagrams.sh` and `scripts/validate-diagrams.sh` maintain the
  visualization build.
- `sitemap.xml` lists the homepage, all case studies, and all technical
  articles; the Firebase staging validator checks it against the project data.

To add a project, update `projects.json` with the schema-compatible fields,
include factual evidence and scope, add a case-study shell when appropriate,
then run `npm run check`. Do not add employer, customer, scale, certification,
or production claims that are not supported by the repository.

The Secure Always-On Git Platform entry documents a completed private VPS
foundation with production migration explicitly pending. Its public record is
sanitized: private endpoints, local identities, credentials, policy contents,
and recovery procedures are excluded. Validation uses the existing shared data
schema and case-study renderer; no project-specific framework or route logic is
introduced.

The Heterogeneous GPU Inference Orchestrator entry is backed by its public
repository and successful hosted checks. The case study deliberately separates
API/queue contracts, frontend and configuration builds, and container
packaging from unverified GPU execution, model quality, throughput, and
production security.

To update the resume, edit `resume.html`, render it to `Resume.pdf`, keep the
existing PDF filename, and verify the download links and static build.

## Accessibility and performance

The site uses semantic headings, a skip link, keyboard-visible focus states,
labelled controls, accessible navigation, meaningful link text, responsive
layouts, reduced-motion support, lazy loading for non-critical imagery, and a
small dependency-free client script. Case studies expose section navigation,
scope, implementation, controls, evidence, validation, documentation, lessons,
and honest limitations from the shared schema-validated data. The service
worker uses a versioned cache,
network-first navigation, stale-while-revalidate static assets, and removes
older caches during activation.

## Security and operations

The public site contains no credentials, private keys, service-account keys,
raw Kubernetes Secret values, private cluster endpoints, or environment-specific
cloud resource IDs. Operational documentation does publish the generic
Kubernetes resource names needed to follow its runbooks. Firebase headers
provide baseline browser protections. The hybrid-cloud runbooks document least
privilege, encrypted backups, restore inspection, rollback, lifecycle policies,
monitoring, and cost controls.

## CI/CD and deployment

`.gitea/workflows/hybrid-cloud.yml` is configured to run on `dev`, install
dependencies reproducibly, run validation, authenticate through short-lived
Workload Identity Federation, deploy Firebase Hosting, and request the
generated and custom-domain URLs. It does not build Docker images or deploy
Cloud Run for the website. This deployment path does not require a permanent
Google service-account key.

Deploy the authorized static release with:

```bash
npm run build   # canonical build — produces hybrid-cloud/.firebase-public
GCP_PROJECT_ID="${GCP_PROJECT_ID:?set the authorized Google Cloud project ID}" \
FIREBASE_SITE_ID="${FIREBASE_SITE_ID:?set the authorized Firebase Hosting site ID}" \
npx --yes firebase-tools@14.16.0 deploy \
  --only hosting:"${FIREBASE_SITE_ID}" \
  --project "${GCP_PROJECT_ID}" \
  --non-interactive
```

See [hybrid-cloud/docs/static-site-migration.md](hybrid-cloud/docs/static-site-migration.md),
[hybrid-cloud/docs/operations.md](hybrid-cloud/docs/operations.md), and
[hybrid-cloud/docs/disaster-recovery.md](hybrid-cloud/docs/disaster-recovery.md)
for operational details. Only `dev` is used for this workflow; do not push or
modify `main` without explicit authorization.
