export function registerServiceWorker() {
  // Během vývoje nechceme service worker – jinak cachuje starý bundle
  // a změny v .env nebo kódu se v prohlížeči vůbec neprojeví.
  if (!import.meta.env.PROD) return;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/service-worker.js')
        .catch((err) => {
          // eslint-disable-next-line no-console
          console.error('SW registration failed', err);
        });
    });
  }
}

