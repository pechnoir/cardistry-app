// Offline-Nutzung: zuerst das Netz (damit Änderungen sofort ankommen),
// bei fehlendem oder langsamem Netz die gespeicherte Fassung.
const CACHE = 'cardistry-15';
const GRUNDLAGE = ['./', 'css/app.css', 'js/app.js', 'js/ansichten.js', 'js/bausteine.js', 'js/hilfe.js', 'js/uebergang.js', 'js/lexikon.js', 'js/kombos.js', 'js/plan.js', 'js/sicherung.js', 'js/lernen.js', 'js/fehler.js',
  'js/text.js', 'js/suche.js', 'js/pfad.js', 'js/lernzeit.js', 'js/runde.js', 'js/staerken.js', 'js/wischen.js', 'js/speicher.js', 'js/video.js', 'js/punkte.js', 'js/profil.js',
  'js/geraet.js', 'js/bewegung.js', 'js/schrittmodus.js', 'js/baum.js', 'js/quiz.js', 'js/wuerfel.js', 'js/show.js', 'js/decks.js',
  'data/skills.json', 'data/kategorien.json', 'data/lernstufen.json', 'data/fehlerhilfe.json', 'data/uebergaenge.json', 'data/lexikon.json', 'data/kombos.json', 'data/raenge.json', 'data/lernpfad.json', 'data/decks.json', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(GRUNDLAGE.map((u) => new Request(u, { cache: 'no-cache' })));
    // Bilder und Infografiken aus den Inhalten mitspeichern. Clips sind zu groß dafür.
    const skills = await (await cache.match('data/skills.json')).json();
    const { ursachen } = await (await cache.match('data/fehlerhilfe.json')).json();
    const uebergaenge = await (await cache.match('data/uebergaenge.json')).json();
    const { decks } = await (await cache.match('data/decks.json')).json();
    const bilder = [...decks.map((d) => ({ datei: d.bild })), ...uebergaenge.flatMap((u) => u.schritte.map((s) => s.bild).filter(Boolean)),
      ...skills.flatMap((s) => [...(s.medien ?? []), ...Object.values(s.schrittbilder ?? {})]), ...ursachen.flatMap((u) => Object.values(u.bilder ?? {}))]
      .filter((m) => m.typ !== 'clip')
      .flatMap((m) => [m.datei, m.dateiLinkshaender]).filter(Boolean);
    await Promise.allSettled([...new Set(bilder)].map((b) => cache.add(b)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('cardistry-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.headers.has('range') || request.destination === 'video') return;
  const schluessel = request.mode === 'navigate' ? './' : request;

  const netz = fetch(request.mode === 'navigate' ? request : new Request(request, { cache: 'no-cache' }))
    .then(async (antwort) => {
      if (antwort.ok) await (await caches.open(CACHE)).put(schluessel, antwort.clone());
      return antwort;
    });
  e.waitUntil(netz.catch(() => {}));
  e.respondWith((async () => {
    const zuLangsam = new Promise((fertig) => setTimeout(fertig, 3000));
    const antwort = await Promise.race([netz.catch(() => null), zuLangsam]);
    return antwort || (await caches.match(schluessel)) || netz;
  })());
});
