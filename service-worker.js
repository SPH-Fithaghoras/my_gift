
const CACHE_NAME = "orbital-static-v1";

const STATIC_FILES = [
  "/",
  "/index.html",
  "/style.css",
  "/app.js"
];

// Install: cache the basic website files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

// Activate: remove outdated ORBITAL caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("orbital-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: faster repeat visits
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Only cache normal GET requests
  if (request.method !== "GET") return;

  // Never cache Supabase requests or music audio
  if (
    url.hostname.includes("supabase.co") ||
    request.destination === "audio"
  ) {
    return;
  }

  // Navigation: try network first, then cached page
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) =>
              cache.put("/index.html", copy)
            );
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match("/index.html") ||
            new Response("ORBITAL is offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain" }
            })
          );
        })
    );
    return;
  }

  // Static assets: cache first, then network
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) =>
            cache.put(request, copy)
          );
        }
        return response;
      });
    })
  );
});
