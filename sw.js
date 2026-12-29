// Hält die App offline bereit. bau.sh setzt die Fassung ein; eine neue lädt alles frisch und wirft die alte weg.
const NAME = 'silberkorn-ccebaf2069bd';
const CORE = ['./', 'app.js', 'kern.js', 'werker.js', 'zeichnen.js', 'kamera.js', 'lupe.js', 'stil.css', 'kern/kern.mjs', 'kern/kern.import-object.mjs', 'kern/kern.js-builtins.mjs', 'kern/kern.wasm', 'daten/films.bin', 'daten/nikon.txt', 'schrift/arimo.ttf', 'schrift/vt323.ttf', 'schrift/pressstart.ttf', 'schrift/barlow_medium.ttf', 'schrift/barlow_semibold.ttf', 'schrift/barlow_bold.ttf'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => Promise.all(CORE.map(async (u) => await c.match(u) || c.add(new Request(u, { cache: 'no-cache' })))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== NAME && n.startsWith('silberkorn-')).map((n) => caches.delete(n))))));
// Die 27 MB fürs Tiefensehen kommen erst dazu, wenn der erste Blitz sie braucht.
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(NAME).then(async (c) => { const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; })); });
