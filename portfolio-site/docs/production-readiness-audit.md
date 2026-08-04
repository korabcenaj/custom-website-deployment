# Production-Readiness Audit — Findings & Disposition

Comprehensive review of the portfolio (homepage + legacy static site + Astro
engineering portal) with focus on placeholders, unfinished features, duplicate
routes, CSP, fonts, accessibility, semantic HTML, keyboard navigation, ARIA,
responsive layout, code blocks, Mermaid, transitions, images, metadata,
structured data, internal linking, and performance.

Legend: ✅ fixed · 🔶 deferred (documented reason) · ➖ not applicable.

## 1. Placeholder pages & unfinished features

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 1.1 | High | 13 project case-study markdown files were "Technical case study coming soon" stubs (`src/content/projects/*.md`) | ✅ Removed; content lives in `projects.json` (single source of truth) |
| 1.2 | Medium | 12 md-less projects rendered `/projects/{slug}/` as a client-only "Loading…" stub (empty with JS off) | ✅ Pre-rendered at build time via `prerender-case-studies.mjs` (both URL forms) |
| 1.3 | Medium | Incident timeline was hardcoded Kafka sample data, identical for every incident | ✅ Removed; accurate per-incident markdown tables render now |
| 1.4 | Low | Dead `<meta name="view-transition">` tags claimed a feature that wasn't implemented | ✅ Removed; real View Transitions added via `<ClientRouter />` |

## 2. Duplicate routes

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 2.1 | High | 25 project routes exist twice (`/projects/{slug}.html` + `/projects/{slug}/`), both listed in the sitemap | ✅ Sitemap now lists only the canonical `.html` URL; both remain functional (no broken links) |
| 2.2 | Medium | `/resume.html` vs `/resume/` with conflicting self-canonicals | ✅ `resume.html` is now `noindex, follow` + canonical → `/resume/` (kept as a printable artifact) |
| 2.3 | Low | `/engineering/blog/page/1/` duplicated `/engineering/blog/` | ✅ Pagination starts at page 2; page-1 links point to the index |

## 3. CSP & fonts

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 3.1 | **Critical** | Google Fonts blocked by the deployed CSP — fonts never loaded in production (fallback fonts + CSP violations) | ✅ Fonts self-hosted in `public/fonts/`; `font-src 'self'` only |
| 3.2 | **Critical** | CSP `style-src` had no `'unsafe-inline'`, blocking the site's hundreds of inline `style=` attributes | ✅ `style-src ... 'unsafe-inline'` (author-controlled attributes) |
| 3.3 | **Critical** | CSP `script-src 'unsafe-inline'` required by Astro-inlined scripts + inline handlers; strict CSP would break nav/search/copy | ✅ `assetsInlineLimit: 0` → all scripts external; removed all inline handlers; `script-src` now `'self' + cdn + 'wasm-unsafe-eval'` (no `unsafe-inline`/`unsafe-eval`) |
| 3.4 | High | Pagefind's `new Function(...)` import requires `unsafe-eval`; direct import broke Vite resolution | ✅ `rollupOptions.external: ['/pagefind/pagefind.js']` → plain runtime import; `'wasm-unsafe-eval'` covers the WASM index |
| 3.5 | Medium | KaTeX CSS + auto-render had invalid SRI hashes (never loaded, math unrendered) | ✅ Valid hashes computed and set |

## 4. Accessibility / semantics / keyboard / ARIA

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 4.1 | Medium | Nav dropdowns used `role="menu"`/`menuitem` with no keyboard support, no `aria-haspopup` | ✅ Full menu-button keyboard pattern (arrows/Home/End/Escape + focus return) |
| 4.2 | Medium | Search modal: no focus trap, no focus return, no live region, inline `onclick` results | ✅ Trap + return + `aria-live` + event delegation |
| 4.3 | Medium | Pagination rendered focusable `<a>` without `href` on disabled steps | ✅ Non-focusable `<span aria-disabled>` |
| 4.4 | Medium | `--subtle` contrast 4.18:1 (below AA) on the dark theme | ✅ Raised to `#7c8ca6` → 5.83:1 |
| 4.5 | Low | Homepage heading order `h2 → h4` | ✅ `h4` → `h3` |
| 4.6 | Low | Explorer chips lacked pressed state | ✅ `aria-pressed` |
| 4.7 | Low | `offline.html` had no skip link | ✅ Added |
| 4.8 | **Critical** | Case-study pages lost ALL their detail styles in the working tree (rendered unstyled) | ✅ Full stylesheet section restored; `case-study.css` for detail pages |

## 5. Code blocks & Mermaid

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 5.1 | Low | Copy-to-clipboard duplicated across 4 files | ✅ Shared `CopyCode.astro` |
| 5.2 | Medium | Mermaid auto-render only matched `code.language-mermaid`; Shiki renders `pre[data-language="mermaid"]` → docs/blog diagrams showed raw code | ✅ Both forms handled |
| 5.3 | Medium | No Mermaid loading state / CDN-failure fallback; hardcoded dark theme | ✅ Loading spinner, visible fallback, light/dark via `matchMedia` |
| 5.4 | Low | `.mermaid-diagram` fixed dark background | ✅ Theme-aware |

## 6. Transitions / images / metadata / structured data

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 6.1 | Medium | No real page transitions (dead meta tags only) | ✅ `<ClientRouter />` + `@view-transition` + reduced-motion |
| 6.2 | Low | 1.4 MB PNG hero fallback deployed | ✅ WebP-only hero + preload; PNG removed from deploy |
| 6.3 | Medium | No JSON-LD on article pages | ✅ `Article` JSON-LD in `SEOHead` |
| 6.4 | Low | `og:site_name` and contact email inconsistent | ✅ Unified ("Korab Cenaj Engineering", `korab@korab.space`) |

## 7. Internal linking & performance

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 7.1 | Medium | SW only registered on the homepage; engineering portal had no offline support | ✅ SW registered in shared nav; precache 23 → 106 entries |
| 7.2 | Low | Render-blocking stylesheet ~114 KB; no hero preload | ✅ CSS split (`case-study.css`) → ~97 KB global; hero + font preloads |
| 7.3 | Medium | Case-study pages had CLS 0.253 (client swap-in) | ✅ Server-rendered → CLS 0 |
| 7.4 | Medium | 13 "coming soon" stubs published as live case-study pages | ✅ Removed |

## 8. Contact

| # | Severity | Finding | Disposition |
|---|---|---|---|
| 8.1 | Info | No contact form (link-based only) — nothing dummy to fix | ➖ Design choice; documented in remaining issues |

## Accepted remaining issues

1. No ESLint/Prettier configuration (project lint gates = `tsc` + `astro check`
   + `html-validate`, all green). Adopting Prettier is a separate formatting
   pass.
2. Global stylesheet still contains per-page CSS for all sections (~97 KB);
   further per-section splitting would shave render-blocking bytes.
3. Font payload (~267 KB / 10 faces) — subset latin, `swap`, preloaded primary
   faces; could trim unused weights.
4. View transitions apply within the engineering portal only (the legacy
   homepage is outside `EngineeringNav`).
5. Case studies now sourced solely from `projects.json` (collection removed) —
   documented in `README.md`.
6. Contact is mailto-based; a web form would need a backend if ever wanted.
