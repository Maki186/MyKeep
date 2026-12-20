const CACHE_NAME = 'mykeep-shell-v2';
const SHELL_ASSETS = ['/', '/index.html', '/src/main.ts'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(SHELL_ASSETS);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Cache jen pro http/https z naší domény, ignoruj např. chrome-extension://
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // Vite dev HMR, modulové requesty atd. nechceme cacheovat,
  // aby nepadalo WebSocket spojení a aby byl vždy čerstvý kód.
  if (url.pathname.startsWith('/@vite') || url.pathname.includes('vite') || url.pathname.endsWith('.map')) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => cached);
    })
  );
});

