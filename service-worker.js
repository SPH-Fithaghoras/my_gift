
const CACHE_NAME = "orbital-static-v2";

const BASE_URL = new URL("./", self.location);

const STATIC_FILES = [
  BASE_URL.href,
  new URL("index.html", BASE_URL).href,
  new URL("style.css", BASE_URL).href,
  new URL("app.js", BASE_URL).href
];

// INSTALL
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

// ACTIVATE
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("orbital-static-") &&
              key !== CACHE_NAME
          )
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// FETCH
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  // Do not cache Supabase or audio
  if (
    url.hostname.includes("supabase.co") ||
    request.destination === "audio"
  ) {
    return;
  }

  // Only cache this website's own files
  if (
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(BASE_URL.pathname)
  ) {
    return;
  }

  // HTML pages: network first
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, response.clone()));
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request) ||
            await caches.match(
              new URL("index.html", BASE_URL).href
            ) ||
            new Response("ORBITAL is offline.", {
              status: 503,
              headers: {
                "Content-Type": "text/plain"
              }
            })
          );
        })
    );

    return;
  }

  // Static files: cache first
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (response.ok) {
          caches.open(CACHE_NAME)
            .then((cache) => cache.put(request, response.clone()));
        }
        return response;
      });
    })
  );
});
