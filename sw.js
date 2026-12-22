/* Finanze — apertura immediata, anche senza rete.
 *
 * Tiene sul telefono una copia della pagina (index.html, nessun dato personale) e la usa per aprire l'app subito.
 * A ogni apertura chiede a GitHub la versione nuova e la mette da parte: ci pensa poi index.html a ricaricarsi.
 * Un file arrivato a metà su GitHub viene ignorato, così l'app continua con l'ultima versione intera.
 *
 * Questo file di solito non va mai cambiato: per aggiornare l'app basta index.html. */
const CACHE = 'finanze-app';
const PAGE = self.registration.scope;   // https://dadded01.github.io/finance/

const isWhole = t => /<\/script>\s*(<\/body>\s*)?(<\/html>\s*)?$/i.test(t);

async function refresh() {
  const res = await fetch(PAGE, { cache: 'no-cache' });
  if (!res.ok) return;
  const copy = res.clone();
  if (isWhole(await res.text())) await (await caches.open(CACHE)).put(PAGE, copy);
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(refresh().catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.mode !== 'navigate' || r.method !== 'GET') return;             // i dati del foglio non passano mai da qui
  const path = new URL(r.url).pathname.replace(/index\.html$/, '');
  if (path !== new URL(PAGE).pathname) return;
  e.respondWith(caches.match(PAGE, { ignoreVary: true }).then(hit => hit || fetch(r)));
  e.waitUntil(refresh().catch(() => {}));
});
