// Sert les pages déchiffrées, gardées dans le navigateur, et rejoue les réponses déjà enregistrées du serveur. Rien ne sort d'ici.
const FIXES = ["/", "/paquet.bin", "/sw.js", "/tel.html"];
self.addEventListener("install", () => self.skipWaiting()); self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
let livre; const tours = {};
const rejoue = async (req, en) => {
  const c = await caches.open("pages"); livre ??= await (await c.match("/~reponses.json")).json();
  const nom = livre.ids[req.headers.get("next-action")]; let a; try { a = JSON.parse(await req.text()); } catch { return new Response("", { status: 404 }); }
  const cle = nom === "chooseAction" ? `${a[0]}/choose/${a[1]}` : nom === "answerAction" ? `${a[0].id}/answer/${a[0].turn}` : nom === "createMatchAction" ? `create/${a[0].mode}/${en ? "en" : "fr"}` : "";
  if (nom === "chooseAction") tours[a[0]] = a[1];
  const r = livre.replies[cle]; await new Promise((ok) => setTimeout(ok, 250));
  return r ? new Response(r, { headers: { "content-type": "text/x-component" } }) : new Response("absent " + cle, { status: 404 });
};
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (u.origin !== location.origin || FIXES.includes(u.pathname) || u.pathname.startsWith("/.well-known/vercel") || u.pathname.startsWith("/_vercel")) return;
  e.respondWith((async () => {
    const who = e.clientId ? await self.clients.get(e.clientId) : null, en = [who?.url, e.request.referrer].some((x) => x && new URL(x).pathname.endsWith("~en"));
    if (e.request.method === "POST") return rejoue(e.request, en);
    if (u.pathname.startsWith("/api/parties/")) { // le regard est fini : la vue suivante, telle que le serveur l'a donnée
      livre ??= await (await (await caches.open("pages")).match("/~reponses.json")).json(); const id = u.pathname.split("/")[3], t = tours[id] ?? /~q(\d+)/.exec(who?.url ?? "")?.[1], r = livre.replies[`${id}/look/${t}`];
      if (r) return new Response(r, { headers: { "content-type": "application/json" } });
    }
    if (u.pathname.startsWith("/api/")) return new Response(null, { status: 204 });
    if (e.request.headers.get("rsc")) return new Response("", { status: 404 });
    const c = await caches.open("pages"), p = decodeURIComponent(u.pathname).replace(/\/$/, "");
    return (en ? await c.match(p + "~en") : null) ?? (await c.match(p)) ?? new Response("absent " + p, { status: 404 });
  })());
});
