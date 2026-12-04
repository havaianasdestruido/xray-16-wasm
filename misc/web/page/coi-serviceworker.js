// Enables Cross-Origin Isolation (COOP/COEP) via a Service Worker on static
// hosts such as GitHub Pages that cannot set custom HTTP response headers.
if (typeof window === 'undefined') {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

  self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') {
      return;
    }

    event.respondWith(
      fetch(request).then((response) => {
        if (response.status === 0) {
          return response;
        }

        const headers = new Headers(response.headers);
        headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
        headers.set('Cross-Origin-Opener-Policy', 'same-origin');
        headers.set('Cross-Origin-Resource-Policy', 'same-origin');

        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      })
    );
  });
} else {
  const isLocalhost =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '[::1]' ||
    location.hostname.endsWith('.localhost');

  if (
    location.protocol === 'http:' &&
    !location.port &&
    !isLocalhost &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(location.hostname)
  ) {
    window.__coiPendingReload = true;
    location.replace('https:' + location.href.slice(location.protocol.length));
  } else if (window.crossOriginIsolated) {
    sessionStorage.removeItem('coiReloadedBySelf');
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.register(new URL('./coi-serviceworker.js', location.href), { scope: './' }).catch(() => {});
    }
  } else if (window.isSecureContext && 'serviceWorker' in navigator) {
    const alreadyReloaded = sessionStorage.getItem('coiReloadedBySelf') === '1';
    if (alreadyReloaded) {
      sessionStorage.removeItem('coiReloadedBySelf');
    } else {
      window.__coiPendingReload = true;
      const reloadOnce = () => {
        if (sessionStorage.getItem('coiReloadedBySelf') === '1') return;
        sessionStorage.setItem('coiReloadedBySelf', '1');
        location.reload();
      };

      navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);
      navigator.serviceWorker
        .register(new URL('./coi-serviceworker.js', location.href), { scope: './' })
        .then((registration) => {
          if (registration.active && !navigator.serviceWorker.controller) {
            reloadOnce();
          }
        })
        .catch((err) => {
          window.__coiPendingReload = false;
          console.error('COI service worker registration failed:', err);
        });
    }
  }
}
