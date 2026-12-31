/**
 * KlAIderschrank – Service Worker
 *
 * App-Dateien und Bilder: zuerst aus dem Cache. Katalog und Vorschläge: zuerst aus dem Netz.
 *
 * Bei jeder Veröffentlichung, sonst sehen bestehende Nutzer weiter die alten Dateien:
 * - App-Dateien geändert: python scripts/version_setzen.py 1.3.0
 * - nur Bilder geändert: BILDER_STAND um 1 erhöhen
 */

const APP_VERSION = '1.8.16';
const BILDER_STAND = 1;
const CACHE = `klaiderschrank-${APP_VERSION}-${BILDER_STAND}`;

// Der Bildspeicher überlebt reine App-Updates. Bei einem neuen Bildstand
// werden vorhandene Dateien mit ETag bzw. Last-Modified bedingt angefragt.
const PHOTO_CACHE = 'klaiderschrank-photos';
const PHOTO_LIMIT = 500;
const PHOTO_PATH = /^(bilder(?:-neu)?|gross)\/[\w-]+\.webp$/;
const pending = new Map();
let writes = Promise.resolve();
let warming = null;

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
    const photos = await caches.open(PHOTO_CACHE);
    // Einmalige Übernahme aus der bisherigen gemeinsamen Ablage.
    for (const name of names.filter(n => n !== CACHE && /^klaiderschrank-\d+(\.\d+)+-\d+$/.test(n))) {
      const previous = await caches.open(name);
      for (const key of await previous.keys()) {
        if (!key.url.startsWith(ROOT) || !PHOTO_PATH.test(key.url.slice(ROOT.length))) continue;
        const old = await previous.match(key);
        if (old && !(await photos.match(key))) await store(photos, key, old);
      }
    }
    await trimPhotos(photos);
    await Promise.all(names
      .filter(name => name.startsWith('klaiderschrank-') && name !== CACHE && name !== PHOTO_CACHE)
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
  if (PHOTO_PATH.test(path)) {
    event.respondWith(photo(path));
    return;
  }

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

async function trimPhotos(cache) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - PHOTO_LIMIT))) await cache.delete(key);
}

function photo(path) {
  if (!pending.has(path)) pending.set(path, loadPhoto(path).finally(() => pending.delete(path)));
  return pending.get(path).then(response => response.clone());
}

async function loadPhoto(path) {
  const cache = await caches.open(PHOTO_CACHE);
  const old = await cache.match(path);
  if (old?.headers.get('X-Bildstand') === String(BILDER_STAND)) return old;
  const headers = new Headers();
  const etag = old?.headers.get('ETag');
  const date = old?.headers.get('Last-Modified');
  if (etag) headers.set('If-None-Match', etag);
  else if (date) headers.set('If-Modified-Since', date);
  let response;
  try {
    response = await fetch(new URL(path, ROOT), { headers, cache: 'no-store' });
  } catch (e) {
    return old || Response.error();
  }
  if (response.status === 304 && old) response = old;
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) return response;
  // Der Body ist bereits dekodiert. Nur die für Bilder nötigen Header übernehmen.
  const meta = new Headers({ 'X-Bildstand': String(BILDER_STAND) });
  for (const name of ['Content-Type', 'ETag', 'Last-Modified']) {
    if (response.headers.has(name)) meta.set(name, response.headers.get(name));
  }
  const saved = new Response(response.clone().body, { headers: meta });
  writes = writes.then(async () => {
    await store(cache, path, saved);
    if (!old) await trimPhotos(cache);
  }).catch(e => console.warn('Bildspeicher nicht verfügbar', e));
  await writes;
  return response;
}

self.addEventListener('message', event => {
  if (event.data?.type !== 'photos' || !Array.isArray(event.data.paths)) return;
  if (!warming) warming = warmPhotos(event.data.paths).finally(() => { warming = null; });
  event.waitUntil(warming);
});

async function warmPhotos(paths) {
  for (const path of [...new Set(paths)].slice(0, PHOTO_LIMIT)) {
    if (typeof path !== 'string' || !PHOTO_PATH.test(path) || path.startsWith('gross/')) continue;
    const response = await photo(path);
    if (response.type === 'error') break;
  }
}
