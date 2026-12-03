/**
 * NETFLEX Service Worker（手写，M5 Day 43~44）。
 *
 * 为什么不用 serwist：项目构建链是 Turbopack（next dev/build --turbopack），
 * @serwist/next 目前主要面向 webpack 编译流程，强行接入需要放弃 Turbopack；
 * 手写 SW 是计划中的备选方案，学习价值最高，且本项目缓存策略足够简单。
 *
 * 缓存策略分层（与三层缓存体系互补，这是"浏览器层"的第四层）：
 * 1. 静态资源（/_next/static、/icons）：cache-first —— 文件名带 hash 内容不可变
 * 2. TMDB 代理（/api/tmdb）：network-first + 兜底缓存 —— 时效优先，断网回退旧数据
 * 3. 页面导航：network-first + /offline 兜底页 —— 断网不至于白屏
 *
 * 版本号升级时旧缓存整体淘汰（activate 阶段）。
 */

const VERSION = "netflex-v1";
const STATIC_CACHE = `${VERSION}-static`;
const API_CACHE = `${VERSION}-api`;
const PAGE_CACHE = `${VERSION}-pages`;

const PRECACHE_URLS = ["/offline", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // 只接管同源请求；TMDB 图片走浏览器自身 HTTP 缓存即可
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  if (url.pathname.startsWith("/api/tmdb/")) {
    event.respondWith(networkFirst(request, API_CACHE));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGE_CACHE, "/offline"));
  }
});

/** cache-first：命中即回，未命中回源并写入缓存 */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
  }
  return response;
}

/** network-first：在线直回并顺带更新缓存，离线回退缓存，导航再兜底离线页 */
async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: request.mode === "navigate" });
    if (cached) return cached;
    if (fallbackUrl) {
      const offline = await cache.match(fallbackUrl);
      if (offline) return offline;
    }
    return Response.error();
  }
}
