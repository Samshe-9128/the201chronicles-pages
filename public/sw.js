// Cellblock 201 High-Speed PWA Service Worker
// - Full versioned shell precache + Cache-First for CSS/JS/games/images/Google Fonts -> instant load with zero quality loss
// - Network-First for HTML navigation so returning visitors always get the fresh build BEFORE the page renders (offline cache fallback)
// - Auto-purges only older cb201-* SW caches on activation when BUILD_ID updates (never touches unrelated caches or /api/*)
const SW_VER = "2026.12.25.27";
const SW_CACHE = "cb201-shell-v" + SW_VER;
const SW_FONT_CACHE = "cb201-fonts-v1";
const PRECACHE_URLS = [
  "./",
  "./css/app.css?v=" + SW_VER,
  "./games/arcade.css?v=" + SW_VER,
  "./css/christmas.css?v=" + SW_VER,
  "./css/mobile-native.css?v=" + SW_VER,
  "./css/desktop-3d.css?v=" + SW_VER,
  "./css/christmas-desktop.css?v=" + SW_VER,
  "./js/core/config.js?v=" + SW_VER,
  "./js/features/launch-lock.js?v=" + SW_VER,
  "./js/core/utils.js?v=" + SW_VER,
  "./js/core/i18n.js?v=" + SW_VER,
  "./js/core/ui.js?v=" + SW_VER,
  "./js/core/api.js?v=" + SW_VER,
  "./js/core/seed-data.js?v=" + SW_VER,
  "./js/core/store.js?v=" + SW_VER,
  "./js/core/router.js?v=" + SW_VER,
  "./js/core/content-tokens.js?v=" + SW_VER,
  "./js/features/recovery.js?v=" + SW_VER,
  "./js/pages/hub.js?v=" + SW_VER,
  "./js/pages/polls.js?v=" + SW_VER,
  "./js/pages/board.js?v=" + SW_VER,
  "./js/pages/gallery.js?v=" + SW_VER,
  "./js/pages/alliances.js?v=" + SW_VER,
  "./js/pages/utility.js?v=" + SW_VER,
  "./js/pages/omar.js?v=" + SW_VER,
  "./js/pages/vip-auth.js?v=" + SW_VER,
  "./js/pages/roster.js?v=" + SW_VER,
  "./games/shell.js?v=" + SW_VER,
  "./games/duck-hunt.js?v=" + SW_VER,
  "./games/memory.js?v=" + SW_VER,
  "./games/trivia.js?v=" + SW_VER,
  "./games/court.js?v=" + SW_VER,
  "./games/whoami.js?v=" + SW_VER,
  "./js/fx/mascots.js?v=" + SW_VER,
  "./js/features/admin-core.js?v=" + SW_VER,
  "./js/admin/admin-modals.js?v=" + SW_VER,
  "./js/admin/admin-hub.js?v=" + SW_VER,
  "./js/features/news.js?v=" + SW_VER,
  "./js/features/christmas.js?v=" + SW_VER,
  "./js/fx/quiz.js?v=" + SW_VER,
  "./js/fx/mobile-ux.js?v=" + SW_VER,
  "./js/fx/desktop-3d.js?v=" + SW_VER,
  "./js/features/christmas-desktop-fx.js?v=" + SW_VER,
  "./js/app.js?v=" + SW_VER,
  "./assets/hero-bg.jpg",
  "./assets/favicon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SW_CACHE).then((c) => c.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("cb201-") && k !== SW_CACHE && k !== SW_FONT_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Cache-First for Google Fonts (instant zero-FOUT 2nd visit)
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(SW_FONT_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && (res.ok || res.type === "opaque")) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          }).catch(() => new Response("", { status: 503 }));
        })
      )
    );
    return;
  }

  // Never cache cross-origin, live API calls, or the large anthem mp3 (preloader-bgm.mp3 is cached)
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.endsWith("server201-anthem.mp3")) return;
  // Never intercept version-probe requests
  if (url.searchParams.has("_vchk")) return;

  const isStaticAsset =
    url.pathname.startsWith("/assets/") ||
    ((url.pathname.startsWith("/js/") || url.pathname.startsWith("/css/") || url.pathname.startsWith("/games/") || url.pathname.startsWith("/locales/")) && url.searchParams.has("v"));

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((res) => {
            if (res && res.ok && res.type === "basic") {
              const clone = res.clone();
              caches.open(SW_CACHE).then((c) => c.put(req, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => new Response("Offline", { status: 503 }));
      })
    );
    return;
  }

  // Network-First for HTML navigation: always fetch fresh HTML before rendering so returning visitors never see stale builds (cache fallback only when offline)
  const cacheKey = url.origin + url.pathname;
  event.respondWith(
    caches.open(SW_CACHE).then((cache) =>
      fetch(req, { cache: "no-store" })
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            cache.put(cacheKey, res.clone()).catch(() => {});
            return res;
          }
          return cache.match(cacheKey).then((cached) => cached || res);
        })
        .catch(() =>
          cache.match(cacheKey).then((cached) => cached || new Response("Offline", { status: 503 }))
        )
    )
  );
});
