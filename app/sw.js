/**
 * KlAIderschrank – Service Worker
 *
 * App-Dateien und Bilder: zuerst aus dem Cache. Katalog und Vorschläge: zuerst aus dem Netz.
 *
 * Bei jeder Veröffentlichung, sonst sehen bestehende Nutzer weiter die alten Dateien:
 * - App-Dateien geändert: python scripts/version_setzen.py 1.3.0
 * - nur Bilder geändert: BILDER_STAND um 1 erhöhen
 */

const APP_VERSION = '1.5.1';
const BILDER_STAND = 1;
const CACHE = `klaiderschrank-${APP_VERSION}-${BILDER_STAND}`;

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
const DATA_FILES = ['kleidung.json', 'vorschlaege.json'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const ROOT = new URL('./', self.location).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(APP_FILES.map(file => loadChecked(cache, file)));
    // Ohne Katalog startet die App trotzdem, deshalb darf dieser Abruf scheitern
    await Promise.all(DATA_FILES.map(file => cache.add(new Request(file, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

/**
 * Nach dem Veröffentlichen liefert GitHub kurz alte und neue Dateien gemischt aus.
 * Passt eine Version nicht, bricht die Installation ab: Die bisherige Fassung bleibt
 * vollständig aktiv, beim nächsten Öffnen folgt ein neuer Versuch.
 */
async function loadChecked(cache, file) {
  const response = await fetch(new Request(file, { cache: 'reload' }));
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  if (file === './' || /\.(css|js)$/.test(file)) {
    const found = (await response.clone().text()).match(/App-Version ([\d.]+)/);
    if (!found || found[1] !== APP_VERSION) {
      throw new Error(`${file} hat Version ${found ? found[1] : 'unbekannt'} statt ${APP_VERSION}`);
    }
  }
  await cache.put(file, response);
}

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
  event.respondWith(DATA_FILES.includes(path) ? networkFirst(request, path) : cacheFirst(request));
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

async function networkFirst(request, key) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await store(cache, key, response);
    return response;
  } catch (e) {
    const cached = await cache.match(key);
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
