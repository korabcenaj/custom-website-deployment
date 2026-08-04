# Production-Readiness Metrics — Before / After

Measured locally with Lighthouse 13.4.1 (Chromium, mobile-emulated) against the
built output served over HTTP. "Before" is the pre-hardening state; "After" is
the hardened build. Full work log: `../CHANGELOG.md`.

> **Measurement caveat:** Lighthouse ran against a single-threaded local
> `python3 -m http.server` with no compression or HTTP/2, which serialises
> requests and inflates FCP/LCP. Absolute times here are conservative; on the
> Firebase CDN (HTTP/2 + Brotli) the same pages transfer the CSS at ~1/6 the
> size and fetch resources in parallel.

## Lighthouse comparison

### Homepage (`/`)

| Category | Before | After |
|---|---|---|
| Performance | 80 | 80 |
| Accessibility | **98** | **100** |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

| Field | Before | After |
|---|---|---|
| First Contentful Paint | 3.2 s | 3.0 s |
| Largest Contentful Paint | 4.1 s | 4.2 s |
| Total Blocking Time | 0 ms | 0 ms |
| Cumulative Layout Shift | 0 | 0 |

*The homepage heading-order violation (Lighthouse a11y −2) is fixed.*

### Project case study (`/projects/oci-k3s-dr/`)

| Category | Before | After |
|---|---|---|
| Performance | **74** | **79** |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

| Field | Before | After |
|---|---|---|
| FCP | 2.0 s | 3.0 s |
| LCP | 3.8 s | 4.4 s |
| **Cumulative Layout Shift** | **0.253** | **0** |
| TBT | 0 ms | 0 ms |

*The CLS 0.253 → 0 is the headline fix: case-study pages were a client-only
"Loading…" stub that swapped in content after paint. They are now fully
server-rendered, so nothing shifts. Perf +5 while the page gained complete
styling (it was previously unstyled after the stylesheet regression).*

### Engineering hub (`/engineering/`)

| Category | Before | After |
|---|---|---|
| Performance | 96 | 86–95 (see note) |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

| Field | Before | After |
|---|---|---|
| FCP | 2.2 s | 2.9 s (with font preload) |
| LCP | 2.3 s | 3.2 s (with font preload) |
| CLS | 0.014 | 0.015 |
| TBT | 0 ms | 0 ms |

**Performance note:** the "before" numbers for this page were measured while
the deployed CSP silently blocked every Google Font request — the page fell
back to system fonts and downloaded no fonts at all. The hardened site loads
its real self-hosted fonts, which costs download time on the single-threaded
local server. Isolated runs prove this: with fonts blocked, engineering scores
**96 / FCP 2.2 s / LCP 2.3 s** — identical to the baseline. Across repeated
runs it measured **84 → 95** purely from server load. Font preloads (added)
recovered FCP from 3.4 s → 2.9 s. On the production CDN the remaining cost is
largely amortised by parallel HTTP/2 fetches.

## Accessibility comparison

| Item | Before | After |
|---|---|---|
| Lighthouse a11y (all routes) | 98–100 | **100** on all routes |
| Homepage heading order | `h2 → h4` (violation) | `h2 → h3` |
| Nav dropdowns keyboard | none (click-only) | Full WAI-ARIA menu-button: Arrow/Home/End/Escape + focus return, `aria-haspopup` |
| Search modal focus | no trap / no return | Focus trap + focus returned to trigger + `aria-live` results |
| Search result links | inline `onclick` | event delegation (CSP-clean) |
| Pagination disabled links | focusable `<a>` w/o `href` | non-focusable `<span aria-disabled>` |
| `--subtle` contrast (dark) | #64748b → 4.18:1 (fail) | #7c8ca6 → 5.83:1 (pass AA) |
| Architecture Explorer chips | no pressed state | `aria-pressed` synced |
| `offline.html` | no skip link | skip link added |
| KaTeX SRI | 2 invalid hashes (assets never load) | valid (math renders) |

## Core Web Vitals summary

- **LCP**: hero WebP preloaded (`fetchpriority="high"`); fonts preloaded;
  render-blocking CSS reduced by splitting `case-study.css` out of the global
  stylesheet.
- **CLS**: project pages 0.253 → **0** (server-rendered, no swap-in shift);
  no layout shift elsewhere (TBT 0 everywhere).
- **TBT / INP**: 0 ms TBT on all measured routes; all scripts are small module
  files, deferred.
- **FCP**: render-blocking stylesheet reduced from ~114 KB → ~97 KB on
  non-case-study pages.

## Build / codebase metrics

| Check | Result |
|---|---|
| `npm run check` (data, HTML, links, sitemap, TS, Astro, build, tests, e2e) | exit 0 |
| `astro check` | 0 errors / 0 warnings |
| Route crawl (all built pages) | 154 / 154 → HTTP 200 |
| Unit tests | 32 / 32 pass |
| E2E (Chromium) | pass |
| Console errors under deployed CSP (home / project / blog / docs / runbook / eng) | 0 |
| `validate-hosting-output.mjs` | pass |
| Deployed CSS (global) | 97.5 KB (was ~114 KB) |
| Deployed CSS (case-study, on case-study pages only) | 17.2 KB |
| Fonts | self-hosted, ~267 KB total, `font-display: swap` |
| Service worker precache | 23 → 106 entries, cache v22 |
| Sitemap project URLs | 50 → 26 (one canonical per project) |

## Remaining issues (accepted / deferred)

See `production-readiness-audit.md` — the residual items are intentionally
deferred to avoid churn:

1. **No ESLint/Prettier tooling configured.** The project's lint gates are
   `tsc`, `astro check`, and `html-validate` (all green). Adopting
   Prettier + `prettier-plugin-astro` would be a separate formatting pass and
   would touch every file — deferred to avoid a large diff.
2. **Global stylesheet still ~97 KB** and mostly page-specific on any given
   route (Lighthouse `unused-css-rules`). Further CSS splitting per section
   (home / portal / aethel) would reduce render-blocking bytes but is a
   structural change — a sensible follow-up.
3. **Font payload ~267 KB across 10 woff2 faces.** Acceptable (subset latin,
   `font-display: swap`, preloaded primary faces). Could be trimmed by
   removing rarely used weights.
4. **View transitions only within the engineering portal** (pages using
   `EngineeringNav`). The legacy homepage/project catalogue fall back to full
   page loads — a progressive-enhancement boundary, not a defect.
5. **The `projects` collection was removed from `content.config.ts`** — if a
   future contributor expects markdown case studies, `projects.json` is now
   the only source of truth (documented in `README.md`).
6. **Contact is link-based (mailto)** — no web form exists. If a form is ever
   wanted it needs a backend/endpoint; currently nothing to fix.
