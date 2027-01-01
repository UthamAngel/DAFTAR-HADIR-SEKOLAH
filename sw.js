// Service Worker PWA - Sistem Daftar Hadir Sekolah (Offline Support)
const CACHE_NAME = "daftar-hadir-pwa-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./logo.jpg",
  "./admin.js",
  "./firebase-config.js",
  "./data-store.js",
  "./ui-core.js",
  "./data-umum.js",
  "./cover.js",
  "./identitas.js",
  "./absensi.js",
  "./rekap.js",
  "./mutasi.js",
  "./naik-lulus.js",
  "./export-excel.js",
  "./app.js"
];

// Abaikan API dinamis Firebase / Google Auth agar data cloud tidak basi di cache
function isBypassedUrl(url) {
  const host = url.hostname;
  return (
    host.includes("firestore.googleapis.com") ||
    host.includes("identitytoolkit.googleapis.com") ||
    host.includes("securetoken.googleapis.com") ||
    host.includes("firebaseinstallations.googleapis.com") ||
    host.includes("firebaseapp.com") && url.pathname.startsWith("/__/auth")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache satu per satu agar jika file opsional (mis. logo.jpg) tidak ada, install tetap sukses
      await Promise.allSettled(
        APP_SHELL.map(async (asset) => {
          try {
            const req = new Request(asset, { cache: "reload" });
            const res = await fetch(req);
            if (res && res.ok) {
              await cache.put(asset, res);
            }
          } catch (err) {
            // Lewati aset yang gagal diambil saat install
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (isBypassedUrl(url)) return;

  // Navigasi HTML: Network-first, fallback ke cache index.html saat offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => hit || caches.match("./index.html") || caches.match("./"))
        )
    );
    return;
  }

  // Aset lokal & library CDN: Cache-first, fallback ke jaringan & simpan ke cache
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        // Segarkan aset lokal di latar belakang saat online (stale-while-revalidate)
        if (url.origin === self.location.origin) {
          fetch(req)
            .then((fresh) => {
              if (fresh && fresh.ok) {
                caches.open(CACHE_NAME).then((cache) => cache.put(req, fresh));
              }
            })
            .catch(() => {});
        }
        return cached;
      }

      return fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => {
          if (req.destination === "image") {
            return caches.match("./icon-192.png");
          }
          return new Response("", { status: 503, statusText: "Offline" });
        });
    })
  );
});
