/**
 * Outils des tests de bout en bout : un vrai serveur Next (build de production),
 * une vraie base PostgreSQL jetable, et des formulaires envoyés comme le ferait
 * un navigateur sans JavaScript (amélioration progressive des actions serveur).
 * Lancement : scripts/e2e.sh (jamais contre une vraie base).
 */
import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

export const B = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3107";
export const STATE_FILE = process.env.E2E_STATE ?? "/tmp/p2-e2e/state.json";
export const state = () => JSON.parse(readFileSync(STATE_FILE, "utf8"));
export const saveState = (s) => writeFileSync(STATE_FILE, JSON.stringify(s, null, 1));

let client;
export async function q(sql, params = []) {
  if (!client) { client = new pg.Client({ connectionString: process.env.E2E_DATABASE_URL }); await client.connect(); }
  return (await client.query(sql, params)).rows;
}

/** Cookies de session : comptes préparés (state.tokens) ou créés pendant le scénario. */
export const C = {};
for (const [k, v] of Object.entries(state().tokens ?? {})) C[k] = `p2_session=${v}`;
// Chaque scénario se présente comme un client distinct (limites anti-abus par adresse).
const IP = process.env.E2E_CLIENT_IP ? { "x-forwarded-for": process.env.E2E_CLIENT_IP } : {};
const cookieOf = (who) => (!who ? undefined : who.startsWith("p2_") ? who : C[who]);

let pass = 0, fail = 0;
export function check(name, ok, detail = "") {
  ok ? pass++ : fail++;
  console.log(`${ok ? "OK " : "KO "} ${name}${!ok && detail ? " :: " + String(detail).slice(0, 300) : ""}`);
}
export async function done(name) {
  console.log(`\n${name} : ${pass} OK / ${fail} KO`);
  if (client) await client.end();
  process.exitCode = fail ? 1 : 0;
}

export async function get(path, who, headers = {}) {
  const c = cookieOf(who);
  const r = await fetch(B + path, { headers: { ...IP, ...(c ? { cookie: c } : {}), ...headers }, redirect: "manual" });
  return { status: r.status, loc: r.headers.get("location") ?? "", headers: r.headers, html: await r.text(), cookies: r.headers.getSetCookie().map((x) => x.split(";")[0]) };
}

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export const forms = (html) => [...html.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]);
/** Champs envoyés par défaut : comme un navigateur (cases et boutons radio seulement s'ils sont cochés). */
export function fields(form) {
  const out = [];
  for (const m of form.matchAll(/<(input|textarea|select)\b[^>]*>/g)) {
    const tag = m[0]; const name = tag.match(/name="([^"]*)"/)?.[1];
    if (!name || /type="file"/.test(tag)) continue;
    const type = tag.match(/type="([^"]*)"/)?.[1];
    if ((type === "radio" || type === "checkbox") && !/\bchecked\b/.test(tag)) continue;
    out.push([unesc(name), unesc(tag.match(/value="([^"]*)"/)?.[1] ?? (type === "checkbox" ? "on" : ""))]);
  }
  return out;
}

/**
 * Ouvre la page, prend le premier formulaire qui satisfait `pick`, l'envoie avec
 * ses champs par défaut, remplacés par `values` (et `multi` pour les listes).
 */
export async function post(path, who, pick, values = {}, { multi = {}, file } = {}) {
  const page = await get(path, who);
  const f = forms(page.html).find(pick);
  if (!f) return { status: 0, loc: "", html: "FORMULAIRE INTROUVABLE", cookies: [] };
  const fd = new FormData();
  for (const [k, v] of fields(f)) fd.append(k, v);
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  for (const [k, arr] of Object.entries(multi)) { fd.delete(k); for (const v of arr) fd.append(k, v); }
  if (file) fd.set(file.field, new Blob([file.content], { type: "application/json" }), file.name);
  const c = cookieOf(who);
  const r = await fetch(B + path, { method: "POST", body: fd, headers: { ...IP, ...(c ? { cookie: c } : {}), origin: B }, redirect: "manual" });
  return { status: r.status, loc: r.headers.get("location") ?? "", html: await r.text(), cookies: r.headers.getSetCookie().map((x) => x.split(";")[0]) };
}

/** Texte lisible : sans les marqueurs que React glisse entre deux morceaux de texte. */
export const text = (h) => unesc(h.replace(/<!-- -->/g, ""));
export const codeIn = (h) => text(h).match(/tracking-\[0\.2em\][^>]*>([A-Z2-9]{4}-[A-Z2-9]{4})</)?.[1];

/** Inscription par le formulaire public ; garde le cookie de session sous `key`. */
export async function signup(key, profil, values) {
  const r = await post(`/inscription?profil=${profil}`, null, (f) => f.includes('name="password"'), values);
  C[key] = r.cookies.find((c) => c.startsWith("p2_session="));
  return r;
}

const links = (html, re) => [...new Set([...html.matchAll(re)].map((m) => unesc(m[1])))];
/**
 * Fait le chemin d'un élève : matières, leçons, types de révision. Rend la page
 * de chaque jeu ({ code: page }) et la liste des pages vues, chacune avec ses jeux.
 */
export async function gamePages(who) {
  const home = await get("/eleve/jeux", who), bySubject = links(home.html, /href="(\/eleve\/jeux\?matiere=[A-Z_]+)"/g);
  const lists = [home, ...(await Promise.all(bySubject.map((u) => get(u, who))))];
  const urls = [...new Set(lists.flatMap((l) => links(l.html, /href="(\/eleve\/chapitre\/[a-z0-9-]+\/jeux|\/eleve\/jeux\/(?:cartes|etapes|calcul)\?matiere=[A-Z_]+)"/g)))];
  const pages = [{ url: "/eleve/jeux", ...home }];
  for (const url of urls) pages.push({ url, ...(await get(url, who)) });
  const out = {};
  for (const p of pages) { p.codes = links(p.html, /name="code" value="([a-z0-9-]+)"/g); for (const c of p.codes) out[c] ??= p.url; }
  return { of: out, pages, lists, subjects: bySubject };
}
