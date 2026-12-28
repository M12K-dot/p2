// Sert les pages déchiffrées, gardées dans le navigateur ; rien d'autre.
self.addEventListener("install", () => self.skipWaiting()); self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (u.origin !== location.origin || u.pathname === "/" || u.pathname === "/paquet.bin" || ["/sw.js", "/tel.html"].includes(u.pathname)) return;
  e.respondWith((async () => { const c = await caches.open("pages"), p = decodeURIComponent(u.pathname).replace(/\/$/, ""); return (await c.match(p)) ?? (await c.match(p + "/index.html")) ?? new Response("absent " + p, { status: 404 }); })()); });
