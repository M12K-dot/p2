/*
 * Service worker P2.
 * - Fichiers statiques (scripts, styles, icônes, décors en volume) : cache d'abord, ils
 *   sont versionnés par Next et ne changent jamais sous le même nom.
 * - Pages : toujours le réseau. Aucune page personnelle n'est gardée en cache
 *   (téléphones souvent partagés) ; sans réseau, une page « hors ligne » s'affiche.
 * - Jamais d'interception des requêtes POST (réponses, paiements, actions).
 */
const VERSION = "p2-v2";
const STATIC = `${VERSION}-statique`;
const OFFLINE = "/hors-ligne.html";
const PRECACHE = [OFFLINE, "/icones/p2.svg", "/icones/p2-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.origin === self.location.origin &&
  (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icones/") || url.pathname.startsWith("/univers-3d/"));

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (isStatic(url)) {
    event.respondWith(
      caches.match(req).then((hit) => hit ?? fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
  }
});
