// Durcissement et appli installable : CSP à nonce sur chaque page, en-têtes, manifeste, icônes, service worker, page hors ligne.
import { B, C, check, done, get, signup, state } from "./lib.mjs";

const L = state().levels;
await signup("eleve", "eleve", { kind: "STUDENT", username: "e2e7.eleve", password: "maths2026x", displayName: "Nadia", levelId: L.SECONDE.id });
const pages = [["/", null], ["/connexion", null], ["/inscription?profil=eleve", null], ["/eleve", "eleve"], ["/eleve/chapitre/equations-second-degre", "eleve"],
  ["/eleve/chapitre/equations-second-degre/jeux", "eleve"], ["/admin", "e2e.admin"], ["/admin/commercial", "e2e.admin"], ["/relecture/programmes", "e2e.relecteur"]];
for (const [path, who] of pages) {
  const r = await get(path, who);
  const csp = r.headers.get("content-security-policy") ?? "";
  const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
  const scripts = [...r.html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  const bad = scripts.filter((s) => !s.includes(`nonce="${nonce}"`));
  check(`${path} : CSP à nonce, ${scripts.length} scripts tous porteurs du nonce`, r.status === 200 && Boolean(nonce) && scripts.length > 0 && bad.length === 0, `${r.status} ${bad.slice(0, 2).join(" ")}`);
  check(`${path} : aucun gestionnaire on*= ni lien javascript:`, !/\son[a-z]+="/i.test(r.html) && !/href="javascript:/i.test(r.html));
}
const a = await get("/"), b = await get("/");
const csp = a.headers.get("content-security-policy");
check("nonce différent à chaque requête", csp !== b.headers.get("content-security-policy"));
for (const d of ["default-src 'self'", "'strict-dynamic'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'", "base-uri 'self'"]) check(`CSP : ${d}`, csp.includes(d));
check("pas de 'unsafe-eval' en production", !csp.includes("unsafe-eval"));
const https = await get("/", null, { "x-forwarded-proto": "https" });
check("upgrade-insecure-requests derrière https", (https.headers.get("content-security-policy") ?? "").includes("upgrade-insecure-requests"));
for (const h of ["x-frame-options", "x-content-type-options", "strict-transport-security", "referrer-policy", "permissions-policy", "cross-origin-opener-policy"]) check(`en-tête ${h}`, Boolean(a.headers.get(h)));
check("pas d'en-tête x-powered-by", !a.headers.get("x-powered-by"));

const m = await fetch(B + "/manifest.webmanifest"); const mj = await m.json();
check("manifeste PWA", m.status === 200 && mj.display === "standalone" && mj.start_url === "/tableau-de-bord" && mj.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"));
for (const i of mj.icons) { const r = await fetch(B + i.src); check(`icône ${i.src}`, r.status === 200 && (r.headers.get("content-type") ?? "").startsWith("image/")); }
const sw = await fetch(B + "/sw.js"); const swt = await sw.text();
check("service worker servi sans cache", sw.status === 200 && (sw.headers.get("cache-control") ?? "").includes("no-cache") && swt.includes("hors-ligne.html"));
check("service worker : jamais de POST intercepté, pages jamais en cache", swt.includes('if (req.method !== "GET") return;') && swt.includes("fetch(req).catch(() => caches.match(OFFLINE))"));
const off = await fetch(B + "/hors-ligne.html"); check("page hors ligne", off.status === 200 && (await off.text()).includes("Pas de réseau"));
check("pages reliées au manifeste et aux icônes", a.html.includes('rel="manifest"') && a.html.includes("/icones/apple-touch-icon.png"));
const api = await fetch(B + "/api/health"); check("API : santé ok, no-store", api.status === 200 && (api.headers.get("cache-control") ?? "").includes("no-store"));
const big = await fetch(B + "/api/webhooks/saspay", { method: "POST", body: "x".repeat(70_000) }); check("webhook : corps trop gros refusé (413)", big.status === 413, String(big.status));
void C;
await done("06 sécurité et PWA");
