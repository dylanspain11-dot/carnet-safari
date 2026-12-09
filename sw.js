// Carnet de safari : la page et ses images restent disponibles sans réseau.
// Le film est enregistré à la demande (bouton de la page) dans un cache à part, lu ici par plages (Range).
const CORE = 'carnet-core-v4', VIDEO = 'carnet-video-v3';
const FICHIERS = ["./", "index.html", "assets/plan.jpg", "assets/affiche.jpg", "assets/fonts/fonts.css", "assets/fonts/caveat-600.woff2", "assets/fonts/cinzel-600.woff2", "assets/fonts/cinzel-700.woff2", "assets/fonts/nunito-400.woff2", "assets/fonts/nunito-700.woff2", "assets/photos/coucher.jpg", "assets/photos/hotel.jpg", "assets/photos/illuminations.jpg", "assets/photos/lemurien.jpg", "assets/photos/lionblanc.jpg", "assets/photos/lodge.jpg", "assets/photos/privilege.jpg", "assets/photos/safari.jpg", "assets/photos/soiree.jpg", "assets/photos/sticker_capucin.jpg", "assets/photos/sticker_lion.jpg", "assets/photos/sticker_loup.jpg", "assets/photos/sticker_ours.jpg", "assets/photos/sticker_saimiri.jpg", "assets/photos/sticker_tigre.jpg", "assets/photos/sticker_tigreblanc.jpg", "assets/photos/zone_afrique.jpg", "assets/photos/zone_amerique.jpg", "assets/photos/zone_asie.jpg", "assets/photos/zone_europe.jpg", "assets/photos/zone_grandnord.jpg", "assets/photos/zone_terresinges.jpg"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CORE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CORE && n !== VIDEO).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
async function film(req) {
  const r = await (await caches.open(VIDEO)).match(new URL('video/film.mp4', self.registration.scope).href);
  if (!r) return fetch(req);
  const blob = await r.blob(), plage = req.headers.get('range');
  if (!plage) return new Response(blob, {headers: {'Content-Type': 'video/mp4', 'Content-Length': blob.size, 'Accept-Ranges': 'bytes'}});
  const m = /bytes=(\d*)-(\d*)/.exec(plage);
  const debut = m[1] ? +m[1] : Math.max(0, blob.size - +m[2]);
  const fin = m[1] && m[2] ? Math.min(+m[2], blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(debut, fin + 1), {status: 206, headers: {'Content-Type': 'video/mp4', 'Content-Length': fin - debut + 1, 'Content-Range': `bytes ${debut}-${fin}/${blob.size}`, 'Accept-Ranges': 'bytes'}});
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.pathname.endsWith('/video/film.mp4')) return e.respondWith(film(e.request));
  if (u.origin !== location.origin) return;  // météo : toujours en direct (la page garde sa copie)
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CORE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
});
