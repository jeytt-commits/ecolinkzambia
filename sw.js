/**
 * EcoLink Zambia service worker: makes the site work offline.
 * Strategy: network first (fresh files while online), cached copy when offline.
 * Files listed in PRECACHE are saved on the first visit so every page works offline.
 * Bump VERSION when adding or renaming files.
 */
var VERSION = 'ecolink-v14';

var PRECACHE = [
  './',
  'index.html',
  '404.html',
  'manifest.webmanifest',
  'pages/about.html',
  'pages/goals.html',
  'pages/report.html',
  'pages/impact.html',
  'pages/carbon.html',
  'pages/contact.html',
  'pages/admin.html',
  'vendor/fontawesome/css/all.min.css',
  'vendor/leaflet/leaflet.css',
  'vendor/leaflet/leaflet.js',
  'css/admin.css',
  'js/zambia-geo.js',
  'js/zambia-map.js',
  'js/eco-leaflet.js',
  'js/admin.js',
  'vendor/fontawesome/webfonts/fa-solid-900.woff2',
  'vendor/fontawesome/webfonts/fa-regular-400.woff2',
  'css/style.css',
  'css/responsive.css',
  'css/home.css',
  'css/dashboard.css',
  'css/tools.css',
  'js/data.js',
  'js/main.js',
  'js/home.js',
  'js/report.js',
  'js/dashboard.js',
  'js/province-chart.js',
  'js/carbon.js',
  'js/contact.js',
  'images/logo.svg',
  'images/hero.avif',
  'images/jetty-kalala.jpg',
  'images/icons/icon-192.png',
  'images/sdg/sdg-06.jpg',
  'images/sdg/sdg-11.jpg',
  'images/sdg/sdg-12.jpg',
  'images/sdg/sdg-13.jpg',
  'images/sdg/sdg-15.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      // add files one by one so a single missing file doesn't break installation
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(url).catch(function () { /* skip */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  var isPage = req.mode === 'navigate';

  // Network first for everything, so edits always show while online;
  // the cached copy is used only when the network fails (offline).
  // Pages, CSS, JS and images are re-checked with the server every time ('no-cache'),
  // so the browser never shows an old saved copy after a change.
  event.respondWith(
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || (isPage ? caches.match('index.html') : Response.error());
      });
    })
  );
});
