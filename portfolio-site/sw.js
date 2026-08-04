"use strict";

const CACHE_PREFIX = "portfolio-";
const CACHE = "portfolio-v23-portal-precache";
const REQUIRED_ASSETS = [
  "/",
  "/projects/",
  "/projects.json",
  "/offline.html",
  "/styles.css",
  "/case-study.css",
  "/app.js",
  "/theme.js"
];
// Precache list is generated from projects.json + the content tree and kept in
// sync manually (see scripts). Covers every project (both URL forms), the
// engineering/AETHEL section indexes, and all legacy articles, so offline
// navigation stays useful across the whole portal.
const OPTIONAL_ASSETS = [
  "/case-study.js",
  "/assets/platform-operations-hero.webp",
  "/manifest.json",
  "/icon.svg",
  "/robots.txt",
  "/projects/opsdesk-idp.html",
  "/projects/opsdesk-rag.html",
  "/projects/opsdesk-chaos.html",
  "/projects/secure-always-on-git-platform.html",
  "/projects/oci-k3s-dr.html",
  "/projects/hybrid-cloud-backup-static-platform.html",
  "/projects/dual-gpu-ai-orchestrator.html",
  "/projects/wortlive-language-learning-overlay.html",
  "/projects/notesapp-offline-android-notes.html",
  "/projects/k8s-infrastructure-analyzer.html",
  "/projects/k8s-maintenance-orchestrator.html",
  "/projects/k8s-service-path-analyzer.html",
  "/projects/k8s-dr-validator.html",
  "/projects/k8s-rbac-attack-path-analyzer.html",
  "/projects/k8s-capacity-placement-optimizer.html",
  "/projects/ldap-active-directory-migration.html",
  "/projects/legacy-proxy-containerization.html",
  "/projects/multi-node-gitops-kubernetes-platform.html",
  "/projects/self-hosted-gitea-delivery-platform.html",
  "/projects/full-stack-observability.html",
  "/projects/backup-storage-recovery-operations.html",
  "/projects/ansible-cluster-administration.html",
  "/projects/gpu-inference-k3s.html",
  "/projects/high-throughput-data-stream-processor.html",
  "/projects/opsdesk-idp/",
  "/projects/opsdesk-rag/",
  "/projects/opsdesk-chaos/",
  "/projects/secure-always-on-git-platform/",
  "/projects/oci-k3s-dr/",
  "/projects/hybrid-cloud-backup-static-platform/",
  "/projects/dual-gpu-ai-orchestrator/",
  "/projects/wortlive-language-learning-overlay/",
  "/projects/notesapp-offline-android-notes/",
  "/projects/k8s-infrastructure-analyzer/",
  "/projects/k8s-maintenance-orchestrator/",
  "/projects/k8s-service-path-analyzer/",
  "/projects/k8s-dr-validator/",
  "/projects/k8s-rbac-attack-path-analyzer/",
  "/projects/k8s-capacity-placement-optimizer/",
  "/projects/ldap-active-directory-migration/",
  "/projects/legacy-proxy-containerization/",
  "/projects/multi-node-gitops-kubernetes-platform/",
  "/projects/self-hosted-gitea-delivery-platform/",
  "/projects/full-stack-observability/",
  "/projects/backup-storage-recovery-operations/",
  "/projects/ansible-cluster-administration/",
  "/projects/gpu-inference-k3s/",
  "/projects/high-throughput-data-stream-processor/",
  "/engineering/",
  "/engineering/blog/",
  "/engineering/docs/",
  "/engineering/architecture/",
  "/engineering/architecture/explorer/",
  "/engineering/kg/",
  "/engineering/kg/services/",
  "/engineering/kg/platform/",
  "/engineering/kg/runbooks/",
  "/engineering/kg/incidents/",
  "/engineering/kg/adrs/",
  "/engineering/kg/rfcs/",
  "/engineering/kg/dependencies/",
  "/engineering/kg/technology/",
  "/engineering/kg/ownership/",
  "/engineering/kg/roadmap/",
  "/engineering/kg/architecture/",
  "/engineering/research/",
  "/engineering/releases/",
  "/engineering/dashboard/",
  "/engineering/status/",
  "/engineering/talks/",
  "/engineering/downloads/",
  "/engineering/open-source/",
  "/engineering/categories/",
  "/engineering/tags/",
  "/aethel/",
  "/aethel/company/",
  "/aethel/architecture/",
  "/aethel/history/",
  "/aethel/services/",
  "/aethel/platform/",
  "/aethel/topology/",
  "/aethel/roadmap/",
  "/aethel/status/",
  "/aethel/metrics/",
  "/aethel/workloads/",
  "/aethel/simulation/",
  "/aethel/security/",
  "/aethel/finops/",
  "/aethel/compliance/",
  "/aethel/developer-platform/",
  "/aethel/sre/",
  "/aethel/kubernetes/",
  "/aethel/gitops/",
  "/aethel/ci-cd/",
  "/aethel/observability/",
  "/aethel/infrastructure/",
  "/engineering/blog/",
  "/engineering/blog/backup-does-not-prove-recoverability/",
  "/engineering/blog/engineering-evidence/",
  "/engineering/blog/split-dns-firebase-outage/",
  "/engineering/blog/tracing-dns-to-pod/",
  "/engineering/blog/why-kubectl-drain-is-not-enough/",
  "/about/",
  "/experience/",
  "/skills/",
  "/resume/",
  "/contact/"
];
const STATIC_EXTENSIONS = /\.(?:css|js|png|webp|svg|ico|woff2?|pdf|json)$/i;

function isCacheable(request, response) {
  if (request.method !== "GET" || !response.ok || response.type !== "basic" || response.redirected) return false;
  if (request.headers.get("authorization")) return false;
  const cacheControl = response.headers.get("cache-control") || "";
  const vary = response.headers.get("vary") || "";
  return !/(?:^|,)\s*(?:private|no-store)(?:\s|,|$)/i.test(cacheControl) && !/(?:authorization|cookie)/i.test(vary);
}

async function cacheResponse(request, response) {
  if (isCacheable(request, response)) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function matchCurrent(request) {
  const cache = await caches.open(CACHE);
  return cache.match(request);
}

async function networkFirst(request, offlineFallback, cacheNetworkResponse = true) {
  try {
    const response = await fetch(request);
    return cacheNetworkResponse ? await cacheResponse(request, response) : response;
  } catch {
    return (await matchCurrent(request)) || (offlineFallback ? await matchCurrent(offlineFallback) : undefined) || Response.error();
  }
}

async function staleWhileRevalidate(event) {
  const cached = await matchCurrent(event.request);
  const refresh = fetch(event.request).then((response) => cacheResponse(event.request, response));
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  try {
    return await refresh;
  } catch {
    return Response.error();
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Precache each required/optional asset individually instead of addAll: a
    // single missing asset (e.g. on a dev server) must never fail the whole
    // install, which would disable offline support entirely.
    const assets = [...REQUIRED_ASSETS, ...OPTIONAL_ASSETS];
    await Promise.allSettled(assets.map(async (path) => {
      const request = new Request(new URL(path, self.location.origin), { credentials: "same-origin" });
      const response = await fetch(request);
      await cacheResponse(request, response);
    }));
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.headers.get("authorization")) return;

  if (url.pathname === "/projects.json") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (request.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith(".html")) {
    event.respondWith(networkFirst(request, "/offline.html", false));
    return;
  }

  if (STATIC_EXTENSIONS.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
