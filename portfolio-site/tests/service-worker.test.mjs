import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const serviceWorkerCode = await readFile(new URL("../sw.js", import.meta.url), "utf8");
const activeCache = serviceWorkerCode.match(/const CACHE = "([^"]+)"/)?.[1];
assert.ok(activeCache, "sw.js must declare an active cache");

// Derive the required precache list from sw.js so the harness mock stays in
// sync with the worker: the install precaches every REQUIRED_ASSETS entry (as
// `required:<path>`) and every OPTIONAL_ASSETS entry (as `optional:<path>`),
// mirroring the previous addAll contract without hardcoding the list.
const requiredAssets = serviceWorkerCode.match(/const REQUIRED_ASSETS = (\[[\s\S]*?\n\]);/)?.[1];
assert.ok(requiredAssets, "sw.js must declare REQUIRED_ASSETS");
const requiredPaths = new Set(JSON.parse(requiredAssets));

function headers(values = {}) {
  const normalized = Object.fromEntries(Object.entries(values).map(([key, value]) => [key.toLowerCase(), value]));
  return { get(name) { return normalized[name.toLowerCase()] ?? null; } };
}

function response(body, options = {}) {
  const status = options.status ?? 200;
  return {
    ok: status >= 200 && status < 300,
    status,
    type: options.type ?? "basic",
    redirected: options.redirected ?? false,
    headers: headers(options.headers),
    body,
    clone() { return response(this.body, { ...options, status: this.status, type: this.type, redirected: this.redirected }); }
  };
}

function request(path, mode = "cors", requestHeaders = {}) {
  return {
    method: "GET",
    mode,
    url: new URL(path, "https://korab.space/").href,
    headers: headers(requestHeaders)
  };
}

function createHarness() {
  const listeners = new Map();
  const stores = new Map();

  function store(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    return stores.get(name);
  }

  const caches = {
    async open(name) {
      const entries = store(name);
      return {
        async addAll(paths) {
          paths.forEach((path) => entries.set(new URL(path, "https://korab.space/").href, response(`required:${path}`)));
        },
        async put(key, value) {
          const url = typeof key === "string" ? new URL(key, "https://korab.space/").href : key.url;
          entries.set(url, value.clone());
        },
        async match(key) {
          const url = typeof key === "string" ? new URL(key, "https://korab.space/").href : key.url;
          return entries.get(url)?.clone();
        }
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };

  const self = {
    location: { origin: "https://korab.space" },
    clients: { claim: async () => undefined },
    skipWaiting: () => undefined,
    addEventListener(type, listener) { listeners.set(type, listener); }
  };

  const context = {
    URL,
    Request,
    Promise,
    Response,
    caches,
    self,
    // Default install-time fetch: required assets precache as `required:<path>`,
    // optional assets as `optional:<path>` — the same contract the old addAll
    // mock provided, but derived from the worker's own REQUIRED_ASSETS list.
    fetch: async (candidate) => {
      const url = candidate?.url ?? candidate;
      const path = new URL(url).pathname;
      return response(requiredPaths.has(path) ? `required:${path}` : `optional:${path}`);
    }
  };
  vm.runInNewContext(serviceWorkerCode, context);
  return { context, listeners, stores, caches };
}

async function install(harness) {
  let promise;
  harness.listeners.get("install")({ waitUntil(value) { promise = value; } });
  await promise;
}

async function dispatchFetch(harness, path, mode = "cors", requestHeaders = {}) {
  let responsePromise;
  const background = [];
  harness.listeners.get("fetch")({
    request: request(path, mode, requestHeaders),
    respondWith(value) { responsePromise = value; },
    waitUntil(value) { background.push(value); }
  });
  const result = responsePromise ? await responsePromise : undefined;
  await Promise.all(background);
  return result;
}

test("projects.json is network-first and replaces stale cached data", async () => {
  const harness = createHarness();
  await install(harness);

  harness.context.fetch = async () => response("fresh-projects");
  assert.equal((await dispatchFetch(harness, "/projects.json")).body, "fresh-projects");

  harness.context.fetch = async () => { throw new Error("offline"); };
  assert.equal((await dispatchFetch(harness, "/projects.json")).body, "fresh-projects");
});

test("online navigation preserves a real 404 and offline navigation uses the dedicated page", async () => {
  const harness = createHarness();
  await install(harness);

  harness.context.fetch = async () => response("current-page");
  assert.equal((await dispatchFetch(harness, "/projects/example.html", "navigate")).body, "current-page");
  const cache = await harness.caches.open(activeCache);
  assert.equal(await cache.match("/projects/example.html"), undefined);

  harness.context.fetch = async () => response("missing", { status: 404 });
  const online = await dispatchFetch(harness, "/missing-page", "navigate");
  assert.equal(online.status, 404);
  assert.equal(online.body, "missing");

  harness.context.fetch = async () => { throw new Error("offline"); };
  const offline = await dispatchFetch(harness, "/missing-page", "navigate");
  assert.equal(offline.body, "required:/offline.html");
});

test("activation removes only old portfolio caches", async () => {
  const harness = createHarness();
  await harness.caches.open("portfolio-v10-case-studies");
  await harness.caches.open("another-app-cache");
  await install(harness);

  let activation;
  harness.listeners.get("activate")({ waitUntil(value) { activation = value; } });
  await activation;
  assert.deepEqual((await harness.caches.keys()).sort(), ["another-app-cache", activeCache]);
});

test("a missing optional asset does not fail installation or enter the cache", async () => {
  const harness = createHarness();
  harness.context.fetch = async (candidate) => candidate.url.endsWith("platform-operations-hero.webp")
    ? response("missing", { status: 404 })
    : response(`optional:${candidate.url}`);
  await install(harness);
  const cache = await harness.caches.open(activeCache);
  assert.equal(await cache.match("/assets/platform-operations-hero.webp"), undefined);
  assert.ok(await cache.match("/offline.html"));
});

test("static assets return cached content while refreshing it", async () => {
  const harness = createHarness();
  await install(harness);
  const cache = await harness.caches.open(activeCache);
  await cache.put("/styles.css", response("old-style"));
  harness.context.fetch = async () => response("new-style");

  assert.equal((await dispatchFetch(harness, "/styles.css")).body, "old-style");
  assert.equal((await cache.match("/styles.css")).body, "new-style");
});

test("non-OK and private responses are never cached", async () => {
  const harness = createHarness();
  await install(harness);
  const cache = await harness.caches.open(activeCache);

  harness.context.fetch = async () => response("server-error", { status: 503 });
  assert.equal((await dispatchFetch(harness, "/projects.json")).status, 503);
  assert.equal((await cache.match("/projects.json")).body, "required:/projects.json");

  harness.context.fetch = async () => response("private", { headers: { "cache-control": "private, max-age=60" } });
  await dispatchFetch(harness, "/projects.json");
  assert.equal((await cache.match("/projects.json")).body, "required:/projects.json");
});

test("authenticated and cross-origin requests are not intercepted", async () => {
  const harness = createHarness();
  assert.equal(await dispatchFetch(harness, "/app.js", "cors", { authorization: "Bearer redacted" }), undefined);

  let handled = false;
  harness.listeners.get("fetch")({
    request: request("https://example.com/app.js"),
    respondWith() { handled = true; },
    waitUntil() {}
  });
  assert.equal(handled, false);
});
