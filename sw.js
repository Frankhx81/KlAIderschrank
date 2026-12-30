/**
 * KlAIderschrank – Service Worker
 *
 * App-Dateien und Bilder: zuerst aus dem Cache. kleidung.json: zuerst aus dem Netz.
 * VERSION bei jeder Veröffentlichung erhöhen, auch wenn sich nur Bilder ändern,
 * sonst sehen bestehende Nutzer weiter die alten Dateien.
 */

const VERSION = '1.2.0';
const CACHE = `klaiderschrank-${VERSION}`;

const APP_FILES = [
  './',
  'manifest.json',
  'css/base.css',
  'css/components.css',
  'css/pages.css',
  'js/data.js',
  'js/weather.js',
  'js/outfits.js',
  'js/app.js',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const ROOT = new URL('./', self.location).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Am Browser-Cache vorbei laden, damit nicht alte und neue Dateien gemischt werden
    await cache.addAll(APP_FILES.map(file => new Request(file, { cache: 'reload' })));
    // Ohne Katalog startet die App trotzdem, deshalb darf dieser Abruf scheitern
    await cache.add(new Request('kleidung.json', { cache: 'reload' })).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('klaiderschrank-') && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (FONT_HOSTS.includes(url.hostname)) return event.respondWith(cacheFirst(request));

  // Alles andere außerhalb der App (z.B. Wetter) und die Testseite gehen direkt ins Netz
  if (!url.href.startsWith(ROOT)) return;
  const path = url.href.slice(ROOT.length).split(/[?#]/)[0];
  if (path.startsWith('tests/')) return;

  if (request.mode === 'navigate') {
    if (path === '' || path === 'index.html') event.respondWith(cacheFirst(request, './'));
    return;
  }
  event.respondWith(path === 'kleidung.json' ? networkFirst(request) : cacheFirst(request));
});

async function cacheFirst(request, key = request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(key);
  if (cached) return cached;
  const response = await fetch(request);
  // Schriften von Google kommen ohne lesbaren Status zurück (opaque)
  if (response.ok || response.type === 'opaque') await store(cache, key, response);
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await store(cache, 'kleidung.json', response);
    return response;
  } catch (e) {
    const cached = await cache.match('kleidung.json');
    if (cached) return cached;
    throw e;
  }
}

/** Ein voller Speicher darf die Antwort nicht verhindern. */
async function store(cache, key, response) {
  try {
    await cache.put(key, response.clone());
  } catch (e) {
    console.warn('Cache nicht beschreibbar:', e);
  }
}
