# Portfolio Website Audit — 2026-08-03

**Auditor role:** Staff Frontend Engineer · UX Designer · Performance Engineer · Accessibility Specialist · SEO Expert
**Scope:** Entire workspace (`/home/dev/Documents/apps/portfolio`) — no files modified.
**Baseline health:** `npm run check` components pass (32 unit tests, typecheck ×2, `astro check` 0 errors, HTML validation, link validation, service-worker precache validation). The engineering foundation is strong; the visual/a11y layer has critical defects.

---

## 1. Critical Issues

### ~~C1 — All font weights are the same Regular file~~ **RETRACTED (false positive — verified 2026-08-03)**
- **File(s):** `public/fonts/*.woff2`
- **Original claim:** identical MD5 across weight files meant broken typography.
- **Verification:** the fonts are **variable fonts** served by Google Fonts — one variable file per family with a `wght` axis (Plus Jakarta Sans 200–800, JetBrains Mono 400–800). Identical bytes across weight filenames is the *expected* pattern; each `@font-face` declares a specific `font-weight` and the browser instantiates the axis at that weight.
- **In-browser proof (Playwright, local build):** ink-coverage measurement via canvas — Plus Jakarta Sans weight 700 renders **+50% ink** vs 400, weight 800 **+65%**; JetBrains Mono 700 **+29%**. `fontTools` also confirms the committed files carry an `fvar` table with the `wght` axis.
- **Conclusion:** no font change was made. The typography hierarchy renders correctly. Lesson: for variable fonts, identical file bytes are not a defect — verify via axis presence + browser ink measurement, not OS/2 weight or MD5.

### C2 — Light mode is broken site-wide (white-on-white text)
- **File(s):** `styles.css` — plus any page using it.
- **Locations (verified in a rendered browser at 390px+):**
  - `styles.css:177–180` `h1, h2, h3 { color: #ffffff }` — no light-mode override.
  - Hero `h1` gradient (`styles.css:461`) — white→`#7dd3fc` gradient on light background = invisible.
  - `.hero-subtitle` hardcoded `#cbd5e1` (`styles.css` ~line 470) — ~1.6:1 on light.
  - `.nav-links a { color: var(--muted) }` — in light mode `--muted:#475569` (dark) sits on the **hardcoded dark** header `rgba(5,9,20,.85)` → dark-on-dark nav, ~1.4:1.
  - `.contact-card strong`, `.case-preview h3`, `.capability-grid h3`, `.experience-heading h3`, `.evidence-library h3` — all `#ffffff` on now-light panels.
  - `.case-proof` `#e2e8f0` on light green tint → ~1.3:1.
  - `.eng-page-title` gradient text (applies to all engineering/AETHEL page titles).
- **Why it matters:** Any recruiter whose OS/browser is in light scheme sees an unreadable site on first load. This is a WCAG 1.4.3 failure and destroys the first impression for a large share of users.
- **Fix:** Replace hardcoded `#ffffff`/`#cbd5e1`/`rgba(255,255,255,…)` with tokens (`var(--text)`, `var(--muted)`); add explicit light-mode rules for the header/nav (either keep dark chrome with light-mode-correct text, or make the header light); add `prefers-color-scheme: light` contrast pass; verify each scheme with a contrast checker.
- **Impact:** Fixes readability for all light-scheme users; a large, visible, demonstrable fix.

---

## 2. High Priority Improvements

### H1 — Two homepages exist and diverge (legacy homepage is NOT dead — it is load-bearing for alternate deploy paths)
- **File(s):** `index.html` (root, 477 lines) vs `src/pages/index.astro`; `scripts/sync-public.mjs:26` (excluded from the Firebase/Astro path); **`hybrid-cloud/scripts/build-static-site.sh:7`** (copies it over the Astro output in the `stage:hosting` path); **`deploy/Dockerfile:3`** (copies it into the Caddy image for the AWS path); `tests/*.mjs` (case-study/frontend/metadata tests read it).
- **Problem:** The two homepages **differ substantially**: the legacy one contains the OpsDesk Sentinel console, only 4 evidence cards, no Engineering Portal band, older hero CTAs, and older footer. Which homepage a visitor sees depends on the deploy path: `npm run build` + Firebase serves the Astro homepage, but `npm run stage:hosting` and the Docker/Caddy/AWS path serve the **legacy** homepage.
- **Why it matters:** This is a deployment-architecture hazard — the same repo can ship two different homepages depending on the pipeline. The Sentinel sandbox exists only on the legacy path.
- **Fix (NOT a quick win — a consolidation task):** migrate `build-static-site.sh` and the Dockerfile to consume the Astro build output (`hybrid-cloud/.firebase-public`), verify the Caddy/AWS path, then delete root `index.html` and update `tests/*` + `validate:html` + `check-html-links.mjs` + `validate-projects.mjs`. Optionally restore the Sentinel console into `src/pages/index.astro`.
- **Impact:** one homepage everywhere; removes the divergence hazard.

### H2 — Two article/blog systems run in parallel
- **File(s):** `articles/*.html` + `articles/index.html` (legacy, deployed) vs `src/content/blog/**` + `/engineering/blog/*` (Astro).
- **Problem:** Legacy articles use `case-site-header` (different nav), a different index, and no EngineeringNav; the Astro blog has its own index. Both are in the sitemap and both are linked from the homepage evidence section.
- **Why it matters:** Inconsistent navigation on article pages, duplicated indexes/design, split topical authority for SEO, and double maintenance.
- **Fix:** Migrate the 5 legacy articles into the Astro blog collection, add redirects `/articles/*` → `/engineering/blog/*`, and retire the legacy shells (keep only the files that remain live).
- **Impact:** One blog system, consistent chrome everywhere, cleaner SEO.

### H3 — Inconsistent page chrome (two navigation systems)
- **File(s):** `src/pages/projects/index.astro:59` (`case-site-header`), `src/pages/projects/[slug].astro:50`, `src/pages/articles/index.astro:23`, all legacy `projects/*.html`/`articles/*.html`, `404.html`, `offline.html`.
- **Problem:** The homepage, engineering hub, AETHEL, about/experience/skills/resume/contact use `EngineeringNav` (with rich dropdowns + search); projects and articles pages fall back to the minimal `case-site-header`. Projects pages also hand-write meta instead of using `SEOHead` (missing OG/Twitter image tags).
- **Why it matters:** Recruiters landing on a project page lose access to the Engineering/AETHEL/Search navigation and see a visually different header. Two chrome systems also means two mobile-menu implementations.
- **Fix:** Standardize every page on `EngineeringNav` + `SEOHead`; remove `case-site-header` styles once unused.
- **Impact:** Cohesive navigation across 100% of the site; consistent mobile menu and search availability.

### H4 — Featured projects are rendered twice (SSR + client re-render)
- **File(s):** `src/pages/index.astro` (SSR `<FeaturedCaseStudy>` grid) + `app.js` `initProjects()/renderFeaturedCaseStudies()` (`app.js:415–497`) and `renderProjects()`.
- **Problem:** On load, `app.js` fetches `/projects.json` (178 KB) and `replaceChildren()` the already-SSR-rendered featured grid and (on `/projects/`) the SSR'd featured cards. This causes a redundant fetch, a visible DOM swap (layout shift), and the client-rendered markup drops the `aria-label` on case-study links.
- **Why it matters:** Wasted bandwidth, CLS risk, slightly worse a11y markup — all avoidable.
- **Fix:** Server-render only; keep client JS strictly for filtering/interaction (or hydrate with the same markup).
- **Impact:** Less jank, fewer requests, consistent accessible markup.

---

## 3. Medium Priority Improvements

### M1 — Dead Sentinel console code ships to every visitor
- **File(s):** `app.js:600–760` (`initSentinelConsole`, `SENTINEL_PERSONAS`, ~150 lines) — runs on every homepage load, but `#sentinel-console` markup was dropped from `src/pages/index.astro`.
- **Problem:** The interactive RBAC/chaos sandbox (the most memorable demo on the site) no longer exists on the live homepage; the code that powers it still ships to all users.
- **Fix:** Either restore the console markup into `src/pages/index.astro` (recommended — it's recruiter gold) or delete the dead code.
- **Impact:** Removes dead payload / restores a differentiating interactive element.

### M2 — Case-study pages re-fetch and re-render pre-rendered content
- **File(s):** `src/pages/projects/[slug].astro` (pre-rendered body) + `case-study.js` `init()` — `fetch('/projects.json', { cache: 'no-store' })` and `renderCaseStudy()` replaces the pre-rendered DOM on every visit.
- **Why it matters:** `no-store` defeats caching of a 178 KB JSON file; the client re-render duplicates build-time work and risks layout shift.
- **Fix:** Keep pre-rendered HTML authoritative; only fetch to fill gaps or drop the fetch entirely (the page is pre-rendered). If fetch is kept, use a versioned URL or `stale-while-revalidate`.
- **Impact:** Faster case-study pages, fewer requests, no post-load DOM swap.

### M3 — Duplicated normalization logic across client bundles
- **File(s):** `app.ts` and `case-study.ts` re-implement `requiredString/optionalString/normalizeStringArray/safeUrl/isSafeLink/normalize*` near-identically.
- **Fix:** Extract a shared `src/lib/project-validation.ts` used by both; compile once.
- **Impact:** One source of truth for project-data validation; smaller diff surface for schema changes.

### M4 — Build artifacts committed at the repo root
- **File(s):** `app.js`, `case-study.js` (root) — emitted by `tsc` then `cp`'d around by `package.json` build; also `dist/` and `public/` copies.
- **Fix:** Emit TS directly to `public/` (`tsc --outDir public`), gitignore root `.js` build products, and drop the `cp` chain.
- **Impact:** Cleaner repo, no stale compiled files.

### M5 — `projects.json` not minified / no compression check
- **File(s):** `projects.json` (178 KB), fetched at runtime.
- **Fix:** Minify keys at build time (or gzip — Firebase Hosting gzips automatically); consider splitting into a per-page slice for case studies.
- **Impact:** Smaller first-load JSON; faster homepage/projects interactive time.

---

## 4. Low Priority Improvements

- **L1 — `assets/platform-operations-hero.png` (1.4 MB)** committed at root (`assets/`), excluded from deploy by `sync-public.mjs` but dead weight in git history. Delete it.
- **L2 — Font preloads mismatch usage:** `SEOHead.astro` preloads only the 400 faces, but pages request 5 weights of Plus Jakarta Sans + 4 of JetBrains Mono. Align preloads with actual (fixed) fonts; ideally switch to a variable font and preload one file.
- **L3 — `case-study.css` (20 KB) has no root counterpart** while `case-study.js/ts` do — asset provenance is inconsistent (everything else is mirrored from root). Document or relocate it.
- **L4 — `pagefind` index is 3.8 MB** in the deploy output. It's dynamically imported (good), but verify it is only fetched when search opens; if not, gate it behind the overlay mount.
- **L5 — Duplicated `:root` token blocks in `styles.css`** (lines ~40, ~1200, ~4270) with order-dependent overrides (e.g., `--max` redefined 1080→1200 at the end). Consolidate into one block.
- **L6 — `scripts/generate-rss.mjs` + `src/pages/rss.xml.ts` + `atom.xml`** — multiple feed generators; confirm one source of truth or document the split.

---

## 5. Design Problems

1. **Typography hierarchy collapsed** — C1. Weight contrast is the main thing missing from an otherwise well-chosen font pairing (Plus Jakarta Sans + JetBrains Mono).
2. **Light theme is broken** — C2. The design system only truly exists in dark mode.
3. **Two chrome systems** — H3. Legacy `case-site-header` (pill "Contact/Featured work" link) vs EngineeringNav; creates a "two websites" feel.
4. **Skills page uses percentage bars** (`src/pages/skills/index.astro` — e.g., Kubernetes 95%, Rust 60%, Backstage 80%). Self-assessed percentages invite skepticism and are unverifiable. Recommend evidence-linked proficiency labels ("expert/working/used") instead.
5. **Gradient `-webkit-text-fill-color: transparent` titles** (`h1`, `.eng-page-title`) have no `@supports` fallback and no light-mode variant — if the gradient fails or in light mode, text can disappear entirely.
6. **Contact page mixes design tokens inline** (`src/pages/contact/index.astro`) — heavy `style=` attributes duplicating the design system; breaks the component model.

## 6. UX Problems

1. **Homepage is very long** (hero → featured → capabilities → experience → evidence → engineering portal → CTA → contact). The recruiter-critical "experience" section sits 4th; consider a sticky secondary nav or reordering experience above capabilities.
2. **Hero has 4 competing CTAs** (Resume, View Projects, Engineering Hub, LinkedIn). Primary path is diluted.
3. **CTA banner + Contact section duplicate each other** ("Need an engineer…" then "Get In Touch/Contact") — redundant contact blocks 600px apart.
4. **Location messaging is inconsistent**: hero says "Wroclaw, Poland · Open to Infrastructure…", Contact page says "Remote / Europe · CET/GMT", homepage CTA repeats Wroclaw. Pick one primary availability statement.
5. **Specialty filter can feel broken**: `applySpecialtyHighlight()` (`app.js:570+`) text-matches card content to decide dim/highlight; when no card matches a filter, the grid silently dims everything (no empty state, no explanation).
6. **Sentinel console (interactive demo) missing from live homepage** — M1.
7. **`/projects/` loading state** shows a "Loading project data" card, then swaps — even though the page is fully pre-rendered (H4).

## 7. Accessibility Problems

1. **C2** — light-mode contrast failures (WCAG 1.4.3) across headings, hero subtitle, nav, contact cards, case-proof, eng-page titles.
2. **Dimmed specialty cards become focusable-but-hidden**: `applySpecialtyHighlight()` sets `aria-hidden="true"` on dimmed cards (`app.js:585,607`) while their links remain in the tab order → keyboard users tab into invisible content (WCAG 2.4.3 / 4.1.2). Fix: add `inert` or `tabindex="-1"` + `visibility:hidden`-safe technique, and announce results via a live region.
3. **Two mobile-menu implementations** with different behavior: legacy `app.js` has a focus trap + Escape; `EngineeringNav.astro` has Escape but **no focus trap** on the mobile drawer — Tab can escape the open menu.
4. **Heading-level inconsistency** on `/projects/`: loading placeholder uses `<h2>` inside the grid while rendered cards use `<h3>` (`src/pages/projects/index.astro` placeholder vs `ProjectCard.astro`).
5. **`aria-live="polite"` on the Sentinel log stream** — fine as designed, but if restored, cap log rate (it re-renders 4+ lines per event; screen readers can be flooded).
6. **Redundant label text on nav toggle** (both `aria-label` and an `.sr-only` span) — harmless but noisy; pick one.
7. **Good signals (keep):** skip links on all pages, `:focus-visible` rings, `aria-pressed` on filters, `role="log"` on the terminal, `aria-live` on result counts, `aria-label` on card links, semantic `dl`/`dt`/`dd` usage, JSON-LD a11y-neutral.

## 8. Performance Problems

1. **Fonts (C1):** ~9 downloads of identical data (~260 KB wasted) + FOUT for every weight; no variable font.
2. **`projects.json` (178 KB)** fetched on homepage and re-fetched on every case-study page with `cache: 'no-store'` (M2) — no caching benefit.
3. **Duplicate client render of SSR content (H4)** — DOM churn after first paint on homepage and `/projects/`.
4. **`app.js` / `case-study.js` are unminified** (tsc output, no minification step) — ~55 KB combined of whitespace-heavy code.
5. **No `srcset`/`sizes` on the hero image** — single 1672×941 WebP served at ~1200px wide (acceptable but suboptimal on phones; a 2x is fine, a 1x phone size would save ~25 KB).
6. **Pagefind 3.8 MB** in deploy output — verify lazy-gating (see L4).
7. **Good signals:** hero `fetchpriority="high"` + preload, `font-display: swap`, tiny `_astro` bundles (ClientRouter 16 KB, nav 2.2 KB, search overlay 2.7 KB), aggressive-but-safe cache headers, no render-blocking third-party scripts.

## 9. SEO Problems

1. **Canonical strategy uses the legacy `.html` URLs**: `src/pages/projects/[slug].astro` canonicalizes to `/projects/{slug}.html`. Modern best practice is the clean URL; the `.html` form should be the redirect target, not the canonical.
2. **Split article ecosystem (H2)** — `/articles/` and `/engineering/blog/` both index article-like content; no cross-linking, diluted topical authority.
3. **Sitemap includes raw `.md` URLs** — `src/pages/sitemap.xml.ts` emits `/docs/visualization-index.md` and `/docs/visualization-guidelines.md` (served as plain Markdown). Remove or convert to HTML pages.
4. **No `og:image:width/height`**, no `twitter:creator` (only `twitter:site`), and every page reuses the same OG image — no per-project OG visuals.
5. **Legacy homepage not deployed but still present** in repo and validated — no live impact, but it can confuse crawler-side analysis tooling and future contributors.
6. **Good signals:** comprehensive sitemap, `robots.txt` + sitemap reference, rich JSON-LD (`Person`, `ProfilePage`, `WebSite`, `SoftwareSourceCode`, `BreadcrumbList`, `ItemList`, `Article`), RSS/Atom, unique titles/descriptions, canonical tags everywhere, `noindex` on 404/offline.

## 10. Code Quality Problems

1. **CSS is a single 4680-line file** with "do not edit above this line" markers, three `:root` blocks, and many duplicated selectors (`.button`, `.eng-related`, `.arch-diagram-card`, `:focus-visible`, `.section-heading h2` all defined twice or more). Order-dependent overrides (`--max` 1080→1200) are fragile.
2. **Duplicated normalization logic** between `app.ts` and `case-study.ts` (M3).
3. **Duplicated page markup** between legacy shells and Astro pages (homepage, projects, articles) (H1/H2).
4. **Inline styles in Astro components** (`contact/index.astro`, `experience/index.astro`) — bypasses the design system.
5. **Build pipeline has swallowed errors**: `package.json` build uses `2>/dev/null || true` (pagefind step) — failures can pass silently.
6. **Build artifacts committed** (M4).
7. **Good signals:** strict TypeScript (both projects), `astro check` clean, 32 unit tests passing, schema-validated project data with runtime normalization (defense-in-depth), `isSafeLink` filtering of external links, Playwright e2e suite, `html-validate` + internal link checker in CI.

## 11. Security Issues

1. **CSP `style-src` includes `'unsafe-inline'`** (`firebase.json`) — required today because pages carry inline `style=` attributes (contact/experience) and `offline.html` inline CSS. Removing inline styles would allow removing it.
2. **CSP allows `https://cdn.jsdelivr.net`** for `connect-src`, `font-src`, `script-src`, `style-src` — verify which page actually needs it (likely legacy/unused). If nothing uses it, drop it to shrink the allowlist.
3. **Email addresses in plaintext** (`mailto:` on homepage + contact) — standard for portfolios, but expect spam; consider a lightly-obfuscated or image-rendered address if it becomes a problem.
4. **Good signals:** strict CSP base (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (camera/mic/geolocation denied), COOP/CORP, `noopener noreferrer` on all external links, no third-party scripts on critical pages, XSS-safe DOM building (`textContent`, sanitized links).

## 12. Responsive Issues

1. **Nav/chrome inconsistency at mobile** — legacy vs EngineeringNav mobile drawers behave differently (H3).
2. **Hero CTAs stack to 4 full-width buttons** on small screens — acceptable but visually heavy.
3. **Good signals (verified at 390px in browser):** no horizontal overflow; footer links wrap; wide tables scroll (`display:block; overflow-x:auto`); download cards go full-width; alt-section padding uses `max()`; hero `clamp()` typography scales; metrics/capability/evidence grids collapse cleanly; TOC sidebar hides below 1024px.

## 13. Missing Features

1. **OpsDesk Sentinel console** — existed in the legacy homepage, missing from the live (Astro) homepage (M1). Restore: it is the most interactive, memorable proof of RBAC/chaos/SLO skill.
2. **No contact form** — `mailto:` only. For a static site this is defensible; a lightweight Formspree/Web3Forms endpoint would raise conversion for recruiter outreach.
3. **No testimonial / recommendation section** — recruiters trust third-party validation; add 1–2 anonymized endorsements or link LinkedIn recommendations.
4. **No dark/light toggle** — relies on OS preference, and light mode is currently broken (C2). A manual toggle with a persisted choice is table-stakes for a 2026 portfolio.
5. **No per-project OG images** — every share renders the same abstract hero image.
6. **No `rel="me"` / verified social links** — minor, but helps authority signals.

## 14. Quick Wins

| # | Fix | Effort | Impact |
|---|-----|--------|--------|
| 1 | Replace font files with real weight-specific/variable WOFF2s (+ CI check) | 30 min | Huge — restores typography, cuts ~260 KB |
| 2 | Swap hardcoded `#ffffff`/`#cbd5e1` for `var(--text)`/`var(--muted)`; fix light-mode nav | 1–2 h | Huge — fixes light theme |
| 3 | Delete `assets/platform-operations-hero.png` (verified unreferenced) — **done 2026-08-03**. Root `index.html` is NOT dead (see H1) — keep until deploy paths are consolidated | 5 min | 1.4 MB out of repo/image; avoids breaking `stage:hosting`/Docker |
| 4 | Minify `app.js`/`case-study.js` in build | 15 min | ~55 KB smaller |
| 5 | Stop client-side re-render of SSR'd featured grid (H4) | 1 h | Less jank, fewer requests |
| 6 | Add `og:image:width/height`, remove `.md` URLs from sitemap | 15 min | Better social/SEO hygiene |
| 7 | Fix dimmed-card focusable-hidden a11y bug (inert/tabindex) | 30 min | Keyboard a11y |
| 8 | Standardize `SEOHead` on projects/articles pages | 1 h | Consistent meta |
| 9 | Restore Sentinel console markup on Astro homepage | 1–2 h | Restores best interactive feature |

## 15. Overall Rating

**6.2 / 10**

| Dimension | Score | Note |
|-----------|-------|------|
| Engineering/architecture | 9/10 | Clean Astro+static hybrid, data-driven, validated, well-tested |
| Content & evidence | 9/10 | Genuinely impressive projects, evidence trails, knowledge graph |
| Visual design (dark) | 8/10 | Cohesive tokens + working variable-font type hierarchy (C1 retracted) |
| Visual design (light) | 1/10 | Unreadable (C2) — fix underway |
| Accessibility | 5/10 | Good structure; light-mode + focus-hidden + heading-level issues |
| Performance | 7/10 | Lean bundles; fonts + duplicate renders hurt |
| SEO | 8/10 | Strong foundation; canonical/sitemap/OG nits |
| UX | 6/10 | Long homepage, duplicated contact, inconsistent chrome |
| Code quality | 7/10 | Great TS/tests; CSS accretion + duplication drag it down |

**Verdict:** The engineering substance (content, projects, evidence, knowledge graph, tests, CSP) is genuinely recruiter-grade. The typography (C1) was verified **not broken**. What holds it back from "polished, production-ready" is a handful of high-visibility presentation defects — the broken light theme being the most damaging. After C2 + the chrome/consolidation work (H2/H3/H4, H1 deploy-path consolidation), this site is an 8.5–9/10.

---

## Prioritized Implementation Plan

**Phase 1 — Visual integrity (done 2026-08-03)**
1. ~~C1~~ Retracted — fonts verified as working variable fonts; no change.
2. C2: Light-mode readability fixed in `styles.css` + `case-study.css`; verified in-browser (light + dark, homepage + case-study).
3. Deleted the unreferenced `assets/platform-operations-hero.png`. Root `index.html` kept until deploy paths are consolidated (see H1).

**Phase 2 — Consistency & chrome (done 2026-08-03)**
- **H3**: `/projects/`, `/projects/{slug}/`, `/articles/` now use `EngineeringNav` + `SEOHead`. Case-study pretty URLs are canonical; legacy `.html` shells are redirect stubs; sitemap/validators/tests/Caddyfile updated.
- **New finding (build bug)**: `public/projects/index.html` + `public/articles/index.html` (legacy mirrors) were **overwriting the Astro-generated pages** in the deploy output. Fixed by excluding `index.html` from the nested-dir sync.
- **H4**: removed the client-side re-render of SSR grids (guards in `app.ts`); verified no post-paint DOM swap on `/` and `/projects/`.
- **M1**: OpsDesk Sentinel Console restored on the Astro homepage; verified persona switch, chaos injection, and log stream in-browser.

**H2 — done (2026-08-03)**: the 5 legacy `/articles/*.html` pages are now Astro blog posts (`src/content/blog/*.mdx`); `/articles/` and `/articles/{slug}.html` redirect to `/engineering/blog/` + `/engineering/blog/{slug}/`; feeds (`rss.xml`/`atom.xml`) are sourced from the blog collection; legacy files/scripts/tests updated; verified in-browser (redirects, rendering, diagrams).

**New features + CSS refactor — done (2026-08-03)**:
- **Manual light/dark theme toggle** (audit missing-feature #4) — ☾/☀ button in the navigation, persisted in `localStorage`, system preference as default, `theme.js` sets `<html data-theme>` synchronously (CSP-safe, no FOUC); all theme CSS converted from `prefers-color-scheme` media queries to `[data-theme="light"]` attribute selectors. Verified in-browser (toggle, persistence, both themes, no console errors).
- **CSS refactor (safe subset)**: the three duplicated `:root` token blocks are now one canonical block at the top of `styles.css` (`--max` 1200px in one place); verified no visual change.

**H1 — done (2026-08-03)**: Docker/Caddy image and the AWS S3 deploy now serve the Astro build output; `stage:hosting` is `npm run build` + validate; `build-static-site.sh` + `prerender-hosting.mjs` removed; legacy root `index.html` + `projects/index.html` deleted. Also fixed a Phase-2 regression where `initProjects()` no longer called `renderFeaturedCaseStudies()` (masked by SSR/static cards until the legacy homepage was removed). **Caveat**: the Docker/K8s and AWS changes alter what those deployments serve — the Firebase path is verified end-to-end; the homelab/AWS paths should be exercised once via their deploy pipelines.

**Remaining**: deeper CSS module split, and the lower-value new features (contact form, testimonial section, per-project OG images).

**Phase 2 — Consistency & chrome (~1 day)**
4. H3: Standardize `EngineeringNav` + `SEOHead` on projects/articles/case-study pages; retire `case-site-header`.
5. H4: Remove client-side re-render of SSR grids.
6. M1: Restore Sentinel console in `src/pages/index.astro` (or delete its code).

**Phase 3 — Consolidation (~1–2 days)**
7. H2: Migrate legacy articles → Astro blog; add redirects.
8. M2: Case-study pages stop re-fetching with `no-store`.
9. M3/M4/L1: shared validation module; build artifacts out of root.
10. CSS refactor: single token block, remove duplicated selectors.

**Phase 4 — SEO/a11y polish (~half a day)**
11. Fix dimmed-card focus bug; unify mobile-menu focus behavior.
12. Canonical to pretty URLs; remove `.md` from sitemap; add OG image dimensions.
13. Add per-project OG images; consider a light/dark toggle.
