// Service Worker — Inspecciones ARQ 3D
const CACHE_NAME = "arq3d-v1.3.4";
const SHELL_URLS = [
  "./",
  "./index.html",
  "./config.js",
  "./manifest.json",
  "./css/styles.css",
  "./js/db.js",
  "./js/auth.js",
  "./js/catalogos.js",
  "./js/utils.js",
  "./js/formulario.js",
  "./js/mapa.js",
  "./js/camara.js",
  "./js/csv.js",
  "./js/sync.js",
  "./js/panel/dashboard.js",
  "./js/panel/listado.js",
  "./js/panel/visor.js",
  "./js/panel/mapa_general.js",
  "./js/panel/usuarios.js",
  "./js/panel/configuracion.js",
  "./app.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(SHELL_URLS).catch((err) => {
        console.warn("Algunos archivos del shell no se pudieron precachear:", err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME && !k.startsWith("arq3d-tiles-")) {
            return caches.delete(k);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);

  // Teselas satelitales (Esri u OSM): cache-first con fallback a red
  if (url.hostname.includes("arcgisonline.com") || url.hostname.includes("tile.openstreetmap.org")) {
    e.respondWith(
      caches.match(e.request).then((cached) => {
        if (cached) return cached;
        return fetch(e.request).then((resp) => {
          if (resp && resp.status === 200) {
            const respClone = resp.clone();
            caches.open("arq3d-tiles-cache").then((cache) => cache.put(e.request, respClone));
          }
          return resp;
        }).catch(() => {
          return new Response(
            `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#444"/><text x="128" y="128" fill="#aaa" font-size="12" text-anchor="middle" dominant-baseline="middle">Offline (Sin tesela)</text></svg>`,
            { headers: { "Content-Type": "image/svg+xml" } }
          );
        });
      })
    );
    return;
  }

  // Peticiones de API a Google Apps Script: ir siempre directo a la red sin cachear
  if (url.hostname.includes("script.google.com") || url.hostname.includes("script.googleusercontent.com")) {
    e.respondWith(fetch(e.request));
    return;
  }

  // Solo cachear peticiones GET del mismo origen con estrategia Network-First (saltando caché HTTP) + fallback offline
  if (e.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  e.respondWith(
    fetch(e.request, { cache: "no-store" })
      .then((resp) => {
        if (resp && resp.status === 200) {
          const respClone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, respClone));
        }
        return resp;
      })
      .catch(() => {
        return caches.match(e.request).then((cached) => {
          if (cached) return cached;
          if (e.request.destination === "document") {
            return caches.match("./index.html");
          }
        });
      })
  );
});
