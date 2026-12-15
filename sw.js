// App CEPA · guarda en el móvil las páginas y los iconos (v21)
// - Páginas (.html): se piden a GitHub; si no contesta en 3 s o no hay cobertura, se abre la copia guardada.
//   Con cobertura normal siempre se ve la última versión publicada.
// - Iconos e imágenes de la app: salen al momento de la copia guardada.
// - Nunca guarda nada de Supabase ni de Apps Script (los datos de cada persona no pasan por aquí).
const VERSION = 'cepa-v35';
const PAGINAS = ['./', 'index.html', 'mizona.html', 'fisio.html', 'fisio-historias.html', 'incidencias.html', 'piraguas.html',
  'voluntarios.html', 'aprobar.html', 'reparaciones.html', 'taller.html', 'entrenamientos.html', 'turismo.html', 'material.html', 'logo.png', 'icono-180.png', 'icono-192.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VERSION).then((c) => Promise.all(PAGINAS.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // Supabase, Apps Script, Drive…: directo, sin tocar
  const esPagina = req.mode === 'navigate' || /\.html$|\/$/.test(url.pathname);
  if (esPagina) ev.respondWith(paginaRedPrimero(req));
  else if (/\.(png|jpg|svg|ico)$/.test(url.pathname)) ev.respondWith(guardadoPrimero(req));
});

// La página se busca en GitHub; si tarda más de 3 s o no hay red, la copia guardada
async function paginaRedPrimero(req) {
  const cache = await caches.open(VERSION);
  const clave = req.url.split('#')[0].split('?')[0];
  const red = fetch(req).then((r) => { if (r && r.ok) cache.put(clave, r.clone()); return r; });
  red.catch(() => {});
  const espera = new Promise((ok) => setTimeout(ok, 3000));
  try {
    const r = await Promise.race([red, espera.then(() => null)]);
    if (r) return r;
  } catch (e) { /* sin red: se usa la copia */ }
  const copia = await cache.match(clave, { ignoreSearch: true });
  return copia || red;   // sin copia, se espera a la red
}

async function guardadoPrimero(req) {
  const cache = await caches.open(VERSION);
  const copia = await cache.match(req, { ignoreSearch: true });
  if (copia) return copia;
  const r = await fetch(req);
  if (r && r.ok) cache.put(req, r.clone());
  return r;
}
