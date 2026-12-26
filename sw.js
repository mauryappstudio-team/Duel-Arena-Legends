// Service worker mínimo — solo existe para que el juego cumpla los
// requisitos de instalación como PWA (manifest + service worker) y pueda
// abrirse una vez sin conexión. No sabe nada de la lógica del juego.
const CACHE_NAME = 'dal-shell-v7';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './av/capa-audiovisual.css',
  './av/arte.js',
  './av/musica.js',
  './av/sfx.js',
  './av/capa-audiovisual.js',
  './av/pantallas.css',
  './av/pantallas.js',
  './av/pantallas-img/mapa-campana.webp',
  './av/pantallas-img/sobre-comun.webp',
  './av/pantallas-img/sobre-elite.webp',
  './av/pantallas-img/sobre-premium.webp',
  './av/img/cartas/dragon.webp',
  './av/img/cartas/fenix.webp',
  './av/img/cartas/lich.webp',
  './av/img/cartas/golem.webp',
  './av/img/cartas/bestia.webp',
  './av/img/cartas/kraken.webp',
  './av/img/cartas/c9.webp',
  './av/img/cartas/c12.webp',
  './av/img/cartas/c15.webp',
  './av/img/cartas/c67.webp',
  './av/img/cartas/c69.webp',
  './av/img/cartas/c78.webp',
  './av/img/cartas/c80.webp',
  './av/img/cartas/c96.webp',
  './av/img/cartas/c157.webp',
  './av/img/cartas/c166.webp',
  './av/img/cartas/c5.webp',
  './av/img/cartas/c7.webp',
  './av/img/cartas/c61.webp',
  './av/img/cartas/c64.webp',
  './av/img/cartas/c65.webp',
  './av/img/cartas/c71.webp',
  './av/img/cartas/c72.webp',
  './av/img/cartas/c74.webp',
  './av/img/cartas/c79.webp',
  './av/img/cartas/c82.webp',
  './av/img/cartas/c167.webp',
  './av/img/cartas/c169.webp',
  './av/img/cartas/min/dragon.webp',
  './av/img/cartas/min/fenix.webp',
  './av/img/cartas/min/lich.webp',
  './av/img/cartas/min/golem.webp',
  './av/img/cartas/min/bestia.webp',
  './av/img/cartas/min/kraken.webp',
  './av/img/cartas/min/c9.webp',
  './av/img/cartas/min/c12.webp',
  './av/img/cartas/min/c15.webp',
  './av/img/cartas/min/c67.webp',
  './av/img/cartas/min/c69.webp',
  './av/img/cartas/min/c78.webp',
  './av/img/cartas/min/c80.webp',
  './av/img/cartas/min/c96.webp',
  './av/img/cartas/min/c157.webp',
  './av/img/cartas/min/c166.webp',
  './av/img/cartas/min/c5.webp',
  './av/img/cartas/min/c7.webp',
  './av/img/cartas/min/c61.webp',
  './av/img/cartas/min/c64.webp',
  './av/img/cartas/min/c65.webp',
  './av/img/cartas/min/c71.webp',
  './av/img/cartas/min/c72.webp',
  './av/img/cartas/min/c74.webp',
  './av/img/cartas/min/c79.webp',
  './av/img/cartas/min/c82.webp',
  './av/img/cartas/min/c167.webp',
  './av/img/cartas/min/c169.webp',
  // rutina-diaria: inicio (lo escribe scripts/ilustraciones/rutina.py)
  './av/img/cartas/c10.webp',
  './av/img/cartas/min/c10.webp',
  './av/img/cartas/c13.webp',
  './av/img/cartas/min/c13.webp',
  './av/img/cartas/c18.webp',
  './av/img/cartas/min/c18.webp',
  './av/img/cartas/c19.webp',
  './av/img/cartas/min/c19.webp',
  './av/img/cartas/c26.webp',
  './av/img/cartas/min/c26.webp',
  './av/img/cartas/c27.webp',
  './av/img/cartas/min/c27.webp',
  './av/img/cartas/c29.webp',
  './av/img/cartas/min/c29.webp',
  './av/img/cartas/c30.webp',
  './av/img/cartas/min/c30.webp',
  './av/img/cartas/c46.webp',
  './av/img/cartas/min/c46.webp',
  './av/img/cartas/c47.webp',
  './av/img/cartas/min/c47.webp',
  './av/img/cartas/c62.webp',
  './av/img/cartas/min/c62.webp',
  './av/img/cartas/c66.webp',
  './av/img/cartas/min/c66.webp',
  './av/img/cartas/c68.webp',
  './av/img/cartas/min/c68.webp',
  './av/img/cartas/c80v2.webp',
  './av/img/cartas/min/c80v2.webp',
  './av/img/cartas/c83.webp',
  './av/img/cartas/min/c83.webp',
  './av/img/cartas/c88.webp',
  './av/img/cartas/min/c88.webp',
  './av/img/cartas/c90.webp',
  './av/img/cartas/min/c90.webp',
  './av/img/cartas/c94.webp',
  './av/img/cartas/min/c94.webp',
  './av/img/cartas/c100.webp',
  './av/img/cartas/min/c100.webp',
  './av/img/cartas/c112.webp',
  './av/img/cartas/min/c112.webp',
  './av/img/cartas/c115.webp',
  './av/img/cartas/min/c115.webp',
  './av/img/cartas/c117.webp',
  './av/img/cartas/min/c117.webp',
  './av/img/cartas/c119.webp',
  './av/img/cartas/min/c119.webp',
  './av/img/cartas/c120.webp',
  './av/img/cartas/min/c120.webp',
  './av/img/cartas/c121.webp',
  './av/img/cartas/min/c121.webp',
  './av/img/cartas/c122.webp',
  './av/img/cartas/min/c122.webp',
  './av/img/cartas/c123.webp',
  './av/img/cartas/min/c123.webp',
  './av/img/cartas/c124.webp',
  './av/img/cartas/min/c124.webp',
  './av/img/cartas/c141.webp',
  './av/img/cartas/min/c141.webp',
  './av/img/cartas/c142.webp',
  './av/img/cartas/min/c142.webp',
  './av/img/cartas/c156.webp',
  './av/img/cartas/min/c156.webp',
  './av/img/cartas/c158.webp',
  './av/img/cartas/min/c158.webp',
  './av/img/cartas/c169v2.webp',
  './av/img/cartas/min/c169v2.webp',
  './av/img/cartas/c172.webp',
  './av/img/cartas/min/c172.webp',
  './av/img/cartas/c177.webp',
  './av/img/cartas/min/c177.webp',
  './av/img/cartas/c178.webp',
  './av/img/cartas/min/c178.webp',
  './av/img/cartas/c180.webp',
  './av/img/cartas/min/c180.webp',
  './av/img/cartas/c182.webp',
  './av/img/cartas/min/c182.webp',
  // rutina-diaria: fin
  './av/img/terrenos/prairie.webp',
  './av/img/terrenos/forest.webp',
  './av/img/terrenos/mountain.webp',
  './av/img/terrenos/ocean.webp',
  './av/img/terrenos/dark.webp',
  './av/img/terrenos/volcano.webp',
  './av/img/terrenos/earth.webp',
  './av/img/terrenos/ice.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Solo interceptamos peticiones del propio origen (el juego). Todo lo
// demás (fuentes de Google Fonts, etc.) pasa directo a la red.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
  );
});
