const CACHE = 'zaslon-v89';

/** Lupina aplikacije. */
const ASSETS = [
  './',
  './index.html',
  './skupine.html',
  './manifest.json',
  './icon.svg',
  './assets/logo-os-sempeter.png',
  './css/zaslon.css',
  './js/razredi.js',
  './js/jedro.js',
  './js/skupine.js',
  './js/pripomocki.js',
  './js/zreb.js',
  './js/orodja.js',
  './js/trakci.js',
  './js/pustolovscina.js',
  './js/povezave.js',
  './js/zagon.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);
  const tuja = url.origin !== self.location.origin;
  // Povezave (Firebase) so žive — nikoli iz predpomnilnika.
  if (url.hostname.endsWith('firebasedatabase.app')) return;
  // Model za odstranjevanje ozadja (~45 MB) in njegova knjižnica: hrani jih brskalnik sam,
  // ne predpomnilnik aplikacije (ta se ob vsaki različici izprazni).
  if (/(^|\.)(huggingface\.co|hf\.co)$/.test(url.hostname) || url.pathname.includes('@huggingface/') || url.pathname.includes('onnxruntime')) return;

  /* Slike in pisave se ne spreminjajo — najprej predpomnilnik.
     Koda aplikacije (html/css/js) pa se: tam gre najprej na mrežo,
     sicer vsak popravek obvisi, dokler nekdo ne poveča CACHE. */
  const nespremenljivo = tuja || /\.(svg|png|jpg|jpeg|webp|ico|woff2?)$/i.test(url.pathname);

  e.respondWith(nespremenljivo ? najprejPredpomnilnik(e.request) : najprejMreza(e.request));
});

async function najprejPredpomnilnik(zahteva) {
  const zadetek = await caches.match(zahteva);
  if (zadetek) return zadetek;
  // Ob novi različici mora priti res nova slika, ne tista iz brskalnikovega
  // HTTP-predpomnilnika — sicer bi se stara znova ujela v nov CACHE.
  const lastna = new URL(zahteva.url).origin === self.location.origin;
  const odziv = await fetch(zahteva, lastna ? { cache: 'no-cache' } : undefined);
  if (odziv.ok) (await caches.open(CACHE)).put(zahteva, odziv.clone());
  return odziv;
}

async function najprejMreza(zahteva) {
  try {
    const odziv = await fetch(zahteva);
    if (odziv.ok) (await caches.open(CACHE)).put(zahteva, odziv.clone());
    return odziv;
  } catch (e) {
    // brez povezave: karkoli imamo shranjenega, sicer začetna stran
    return (await caches.match(zahteva)) || (await caches.match('./')) || Response.error();
  }
}
