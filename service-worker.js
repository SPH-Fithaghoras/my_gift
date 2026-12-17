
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
    if (url.hostname.includes("supabase.co")) {
        // Audio caching is handled separately below
        if (!url.pathname.includes("/storage/v1/object/public/audio/")) {
            return;
        }
    }



  
  // SMART AUDIO CACHE
  const isAudio =
    url.hostname.includes("supabase.co") &&
    url.pathname.includes("/storage/v1/object/public/audio/");

  if (isAudio) {
    // Don't interfere with partial audio requests or seeking
    if (request.headers.has("Range")) {
      return;
    }

    event.respondWith(
      (async () => {
        const cache = await caches.open("orbital-audio-v1");
        const cached = await cache.match(request);

        if (cached) {
          return cached;
        }

        const response = await fetch(request);

        if (
          response.ok &&
          response.status === 200 &&
          Number(response.headers.get("content-length") || 0) > 0 &&
          Number(response.headers.get("content-length") || 0) <= 25 * 1024 * 1024
        ) {
          // Clone immediately before returning the original response
          const copy = response.clone();

          await cache.put(request, copy);
        }

        return response;
      })()
    );

    return;
  }

        // Cache only successful, reasonably small audio files
        const size = Number(response.headers.get("content-length") || 0);

        if (
          response.ok &&
          response.status === 200 &&
          size > 0 &&
          size <= 25 * 1024 * 1024
        ) {
          await cache.put(request, response.clone());
        }

        return response;
      })
    );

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
