// Service worker de Atajos Cashew: cache-first del app shell.
// El workflow de GitHub Actions reemplaza "dev" por el hash del commit,
// así cada push crea una caché nueva y la app muestra el aviso de versión.
const VERSION = "dev";
const CACHE = "atajos-cashew-" + VERSION;
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./parser.js",
  "./comercios.js",
  "./rules.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./fonts/schibsted-grotesk-latin-400-normal.woff2",
  "./fonts/schibsted-grotesk-latin-600-normal.woff2",
  "./fonts/schibsted-grotesk-latin-800-normal.woff2",
];

self.addEventListener("install", (e) => {
  // Sin skipWaiting: la versión nueva espera hasta que el usuario toque el aviso.
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("atajos-cashew-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // nada de terceros

  // Navegaciones (incluye ?title=&text= del share target): siempre el index en caché.
  if (req.mode === "navigate") {
    e.respondWith(
      caches.match("./index.html", { cacheName: CACHE }).then((r) => r || fetch(req))
    );
    return;
  }
  e.respondWith(
    caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((r) => r || fetch(req))
  );
});
