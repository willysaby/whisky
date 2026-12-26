/* Ouvre l'appli sans réseau. Ne touche qu'à ses propres fichiers,
   car EPI et les autres sites partagent la même adresse willysaby.github.io. */
const CACHE = 'whisky-v10';
const FICHIERS = ['./', './manifest.json', './qrcode.js', './icone-192.png', './icone-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(l => Promise.all(l.filter(k => k.startsWith('whisky-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

// Réseau d'abord (toujours la dernière version), copie du téléphone après 4 s ou en cas de coupure
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const cle = r.mode === 'navigate' ? './' : r;
  const reseau = fetch(r).then(async x => {
    if (x.ok) { const copie = x.clone(); await (await caches.open(CACHE)).put(cle, copie); }
    return x;
  });
  e.waitUntil(reseau.catch(() => {}));
  const copie = () => caches.open(CACHE).then(c => c.match(cle));
  e.respondWith(Promise.race([
    reseau.catch(copie),
    new Promise(ok => setTimeout(ok, 4000)).then(copie).then(c => c || reseau)
  ]).then(x => x || Response.error()));
});
