/**
 * L'écran de jeu des Cent Cartes, monté pour de vrai et joué au doigt, face au vrai service : on choisit dans le
 * panneau, on regarde, on touche les cartes de la liste, on lit la correction, on va jusqu'à la clôture. Seul le
 * décor animé, essayé ailleurs, est remplacé. `CARTES=mode1,mode2` en choisit.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { MiniNode, dispatch, installDom } from "./mini-dom";
import type { PrismaClient } from "@p2/db";
import { cartes } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { cartesEn, cartesFr } from "@/i18n/cent-cartes";
import type { MatchView } from "@/server/univers/service";

process.env.DATABASE_URL = TEST_DB; process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64"); process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { doc, body } = installDom(), g = globalThis as unknown as Record<string, unknown>, garde = new Map<string, string>(), memoire = { getItem: (k: string) => garde.get(k) ?? null, setItem: (k: string, v: string) => void garde.set(k, v), removeItem: (k: string) => void garde.delete(k) };
g.localStorage = memoire; g.sessionStorage = memoire; g.FormData = class { /* inutile ici */ };
Object.assign(MiniNode.prototype, { scrollTo() { /* rien ne défile */ }, showModal() { /* pas de vraie fenêtre ici */ }, close() { /* idem */ } }); Object.assign(doc, { visibilityState: "visible", hidden: false, title: "" });

// ce que la page appelle d'ordinaire par le réseau, branché sur le vrai service
type Modele = { words: object; seats: unknown[]; can: boolean; defi: { vue: cartes.DefiView; fin?: object | null } | null; world: unknown };
const S = { qui: "", lang: "fr" as "fr" | "en", clock: Date.now(), faits: 0, allees: [] as string[], scenes: 0, formes: new Set<string>(), fins: 0, refus: [] as string[], monde: "" }, at = (s = 0) => new Date((S.clock += s * 1000));
/** Le regard dure trois centièmes de seconde ici ; l'horloge du serveur, elle, avance d'autant que prévu. */
const vite = (v: MatchView | null) => { const x = JSON.parse(JSON.stringify(v)) as MatchView; if (x?.defi?.phase === "regard") x.defi.ms = 30; return x; };
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: (x: string) => S.allees.push(x), refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/components/univers/cent-cartes/stage", async () => { const { createElement, useImperativeHandle } = await import("react"); return { Scene: ({ ref, model, garde: tenu }: { ref: never; model: Modele; garde: boolean }) => {
  useImperativeHandle(ref, () => ({ play: async (e: unknown[]) => { S.faits += e.length; } }), []); expect(Object.keys(model.words).length).toBeGreaterThan(5); expect(model.seats.length).toBeGreaterThan(0); S.scenes++; if (model.defi) { S.formes.add(model.defi.vue.phase); if (model.defi.fin) { S.fins++; /* la correction se lit sur le plateau d'avant */ if (!tenu) expect(JSON.stringify(model.world)).toBe(S.monde); } } else if (!tenu && model.can) S.monde = JSON.stringify(model.world);
  return createElement("div", { "data-scene": "" }); } }; });
vi.mock("@/app/actions/univers", () => {
  const agis = async (id: string, f: () => Promise<unknown>) => { try { await f(); return { ok: true, view: vite(await U.matchView(S.qui, id, { now: at(), lang: S.lang })) }; } catch (e) { S.refus.push((e as Error).message); return { ok: false, error: `ERREUR ${(e as Error).message}` }; } };
  return {
    chooseAction: (id: string, t: number, c: unknown) => agis(id, () => U.choose(S.qui, id, t, c, at(2), S.lang)), revoirAction: (id: string, t: number) => agis(id, () => U.revoir(S.qui, id, t, at(2), S.lang)), startMatchAction: (id: string) => agis(id, () => U.startMatch(S.qui, id, at(), S.lang)), signalAction: (id: string, t: number, k: number) => agis(id, () => U.signal(S.qui, id, t, k, S.lang)),
    leaveMatchAction: async (id: string) => { await U.leaveMatch(S.qui, id, at(), S.lang); return { ok: true }; }, createMatchAction: async () => ({ ok: false, error: "essai" }),
    answerAction: async (i: { id: string; turn: number; answer: unknown }) => { try { const r = await U.answer(S.qui, i.id, i.turn, i.answer, 0, at(5), S.lang); return { ok: true, ...r, view: vite(await U.matchView(S.qui, i.id, { now: at(), lang: S.lang })) }; } catch (e) { S.refus.push((e as Error).message); return { ok: false, error: `ERREUR ${(e as Error).message}` }; } },
  };
});
g.fetch = async (url: string) => { const v = await U.matchView(S.qui, /parties\/([\w-]+)/.exec(url)![1]!, { now: at(25), lang: S.lang }); return { status: 200, json: async () => vite(v) as unknown }; };

const U = await import("@/server/univers/service"), { registerUser } = await import("@/server/auth/service"), { act, createElement: h } = await import("react"), { createRoot } = await import("react-dom/client");
const { Play } = await import("@/components/univers/cent-cartes/play"), { AmbianceProvider } = await import("@/components/univers/cent-cartes/ambiance"), { LocaleProvider } = await import("@/i18n/client"), { forgetPools } = await import("@/server/univers/basket");
let db: PrismaClient; const u: Record<string, string> = {}, ALL = Object.keys(cartes.CARTES_ENGINES).map((k) => k.split("/")[1]!), seuls = process.env.CARTES?.split(","), MODES = ALL.filter((m) => !seuls || seuls.includes(m));
beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db); await publishUnivers(db, "cent-cartes");
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of ["awa", "ben"]) { u[k] = (await registerUser(d, { kind: "STUDENT", username: `ecran.${k}`, password: "maths2026a", displayName: k, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, "CM2", "CM-FR") } }); }
  forgetPools();
}, 300_000);
afterAll(() => db?.$disconnect());

const a = (n: MiniNode, k: string) => n.hasAttribute(k), cls = (n: MiniNode) => String(n.className ?? n.getAttribute("class") ?? ""), eteint = (n: MiniNode) => (n as unknown as { disabled?: boolean }).disabled === true || a(n, "disabled");
const pose = async (ms = 15) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
const jusqua = async (vrai: () => boolean) => { for (let i = 0; i < 120 && !vrai(); i++) await pose(40); };
async function monte(v: MatchView, lang: "fr" | "en" = "fr") {
  const box = doc.createElement("div"); body.appendChild(box); const erreurs: string[] = [], guet = vi.spyOn(console, "error").mockImplementation((...x) => void erreurs.push(x.map(String).join(" ").slice(0, 300)));
  const racine = createRoot(box as unknown as HTMLElement); await act(async () => racine.render(h(LocaleProvider, { locale: lang, children: h(AmbianceProvider, { children: h(Play, { initial: vite(v), retour: "/univers/cent-cartes" }) }) })));
  const un = (k: string, val?: string) => box.all((n) => a(n, k) && (val === undefined || n.getAttribute(k) === val))[0], clic = async (n: MiniNode) => { await act(async () => { dispatch(n, "click"); }); await pose(); };
  return { box, un, clic, erreurs, texte: () => box.textContent, fin: async () => { await act(async () => racine.unmount()); guet.mockRestore(); body.removeChild(box); } };
}
type Ecran = Awaited<ReturnType<typeof monte>>;
let graine = 11; const hasard = (n: number) => { graine = (graine * 16807) % 2147483647; return graine % n; };
const rideau = (s: Ecran) => s.box.all((n) => cls(n).includes("fixed inset-0 z-50"))[0];
const secret = async (id: string) => ((await db.matchTurn.findFirst({ where: { matchId: id, studentId: S.qui, answeredAt: null }, orderBy: { turn: "desc" } }))?.question as unknown as { defi?: cartes.Defi } | undefined)?.defi;
/** Touche la réponse, carte par carte, comme un doigt. */
async function touche(s: Ecran, d: cartes.Defi, juste: boolean) {
  const bon = cartes.parfait(d), t = async (k: string) => { const b = s.un("data-geste", k); if (b) await s.clic(b); };
  if (d.forme === "signal") { for (const x of bon) await s.clic(x === (juste ? 1 : 0) ? s.un("data-touche")! : s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === (S.lang === "en" ? cartesEn : cartesFr).defi.non)[0]!); return; }
  if (d.forme === "relier") { for (const [i, k] of bon.entries()) { await t(`c${i}`); await t(`h${juste ? k : (k + 1) % d.lectures.length}`); } }
  else if (d.forme === "cueillir") { for (const i of juste ? bon : [d.attendu.indexOf(0), ...bon].slice(0, d.n)) await t(`c${i}`); }
  else for (const i of juste ? bon : [...bon].reverse().map((x) => (bon.length === 1 ? (x + 1) % d.table.length : x))) await t(`c${i}`);
  const e = s.un("data-envoyer"); if (e && !eteint(e)) await s.clic(e);
}
/** Une personne qui touche ce qu'elle voit, jusqu'à la clôture. */
async function jusquAuBout(s: Ecran, id: string, revoir = false): Promise<{ choix: number; revus: number }> {
  let choix = 0, revus = 0;
  for (let k = 0; k < 900; k++) {
    const t = s.texte(); expect(t, t.slice(0, 400)).not.toMatch(/undefined|\bNaN\b|\[object|ERREUR|Infinity|\{\w/);
    if (s.box.all((n) => n.nodeName === "H1").some((n) => /Bien joué|Partie finie/.test(n.textContent))) return { choix, revus };
    if (s.box.all((n) => n.getAttribute("aria-busy") === "true").length) { await pose(20); continue; }
    const r = rideau(s); if (r) { await s.clic(r); continue; }
    const suite = s.box.all((n) => a(n, "data-suite") && n.nodeName === "BUTTON")[0]; if (suite) { await s.clic(suite); continue; }
    if (s.un("data-valider")) {
      const cases = () => s.box.all((n) => n.nodeName === "BUTTON" && cls(n).includes("choix-p") && !eteint(n));
      for (let i = 0; i < 12 && (i < 1 || eteint(s.un("data-valider")!)); i++) { const l = cases(); expect(l.length, s.texte().slice(0, 300)).toBeGreaterThan(0); await s.clic(l[hasard(l.length)]!); }
      expect(eteint(s.un("data-valider")!), `bouton bloqué : ${s.texte().slice(0, 500)}`).toBe(false); choix++; await s.clic(s.un("data-valider")!); continue;
    }
    const vois = s.un("data-revoir"); if (revoir && vois && !revus) { revus++; await s.clic(vois); continue; }
    if (s.un("data-liste") || s.un("data-touche")) { const d = await secret(id); if (d) { await touche(s, d, hasard(10) < 7); await jusqua(() => !!s.box.all((n) => a(n, "data-suite"))[0]); } continue; }
    await pose(60);
  }
  throw new Error(`pas de fin : ${s.texte().slice(0, 600)}`);
}

describe.each(MODES)("%s à l'écran", (mode) => {
  it("se joue du premier choix à la clôture, sans montrer la suite avant de l'avoir racontée", async () => {
    S.qui = u.awa!; S.lang = "fr"; S.faits = 0; S.fins = 0; S.refus = []; S.formes.clear(); const id = await U.createMatch(S.qui, { universe: "cent-cartes", mode, access: "SOLO", basket: {}, config: { short: true } }, at(7200)), s = await monte((await U.matchView(S.qui, id, { now: at() }))!);
    const r = await jusquAuBout(s, id); expect(r.choix).toBeGreaterThanOrEqual(2); expect(S.faits).toBeGreaterThan(2); expect(S.fins).toBeGreaterThan(1); expect(S.formes.has("jeu")).toBe(true); expect(s.erreurs).toEqual([]); expect(S.refus).toEqual([]);
    const liens = s.box.all((n) => n.nodeName === "A").map((n) => n.getAttribute("href")); expect(liens).toContain(`/univers/cent-cartes/${mode}`); expect(liens).toContain("/univers/cent-cartes"); await s.fin();
  }, 120_000);
  it("posée, avec un deuxième regard quand le mode en a un", async () => {
    S.qui = u.awa!; S.lang = "fr"; S.refus = []; S.formes.clear(); const v = cartes.CARTES_ENGINES[`cent-cartes/${mode}`]!.variants.at(-1)!, id = await U.createMatch(S.qui, { universe: "cent-cartes", mode, access: "SOLO", basket: {}, config: { short: true, calme: true, variant: v } }, at(7200)), s = await monte((await U.matchView(S.qui, id, { now: at() }))!);
    const r = await jusquAuBout(s, id, true); expect(S.refus).toEqual([]); expect(s.erreurs).toEqual([]); if (S.formes.has("regard")) expect(r.revus).toBe(1); await s.fin();
  }, 120_000);
  it("en anglais, de la salle d'attente au premier choix, sans un mot de français", async () => {
    S.qui = u.ben!; S.lang = "en"; const id = await U.createMatch(S.qui, { universe: "cent-cartes", mode, access: "CODE", basket: {}, config: { short: true, seconds: 90 } }, at(7200), "en"), v = (await U.matchView(S.qui, id, { now: at(), lang: "en" }))!, s = await monte(v, "en");
    expect(v.status).toBe("LOBBY"); expect(s.texte()).toContain(v.code!); const go = s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === cartesEn.salle.partir)[0]; expect(go, s.texte()).toBeTruthy(); await s.clic(go!); await jusqua(() => !!rideau(s));
    const r = rideau(s); expect(r).toBeTruthy(); await s.clic(r!); expect(s.un("data-valider")).toBeTruthy(); const t = s.texte(); expect(t).not.toMatch(/undefined|\bNaN\b/); for (const x of [cartesFr.jeu.valider, cartesFr.jeu.signes, cartesFr.jeu.presse, cartesFr.modes[mode]!.short]) expect(t).not.toContain(x);
    const signe = s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === cartesEn.jeu.signe[0])[0]!; await s.clic(signe); await jusqua(() => s.texte().split(cartesEn.jeu.signe[0]!).length > 2); expect(s.texte().split(cartesEn.jeu.signe[0]!).length).toBeGreaterThan(2);
    await s.clic(s.box.all((n) => n.getAttribute("aria-label") === cartesEn.jeu.quitter)[0]!); const oui = s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === cartesEn.jeu.ouiQuitter)[0]!; S.allees = []; await s.clic(oui); await jusqua(() => S.allees.length > 0); expect(S.allees).toEqual(["/univers/cent-cartes"]); expect(s.erreurs).toEqual([]); await s.fin();
  }, 60_000);
});

describe.runIf(!seuls || seuls.includes("la-reconnaissance-sonore"))("la voix de Tala", () => {
  const jusquALire = async (s: Ecran) => { await s.clic(rideau(s)!); await s.clic(s.box.all((n) => n.nodeName === "BUTTON" && cls(n).includes("choix-p"))[2]!); await s.clic(s.un("data-valider")!); await jusqua(() => !!s.un("data-liste")); await pose(60); };
  const ouvre = async () => { S.qui = u.awa!; S.lang = "fr"; const id = await U.createMatch(S.qui, { universe: "cent-cartes", mode: "la-reconnaissance-sonore", access: "SOLO", basket: {}, config: { short: true } }, at(7200)); return { id, s: await monte((await U.matchView(S.qui, id, { now: at() }))!) }; };
  it("sans voix sur l'appareil, le texte s'affiche de lui-même", async () => {
    const { id, s } = await ouvre(); await jusquALire(s); const d = (await secret(id))!; expect(s.texte()).toContain(cartesFr.defi.sansVoix); for (const l of d.lectures) expect(s.texte()).toContain(l.lu.replace(/\^\d/g, "").slice(0, 12)); await s.fin();
  }, 60_000);
  it("avec une voix : chaque lecture est dite, le texte attend qu'on le demande ; en silence, il est là", async () => {
    const dits: { text: string; lang: string }[] = []; class U2 { voice: unknown; lang = ""; rate = 1; onend?: () => void; onerror?: () => void; constructor(public text: string) {} } const synth = { getVoices: () => [{ lang: "fr-FR", localService: true }, { lang: "en-GB", localService: true }], cancel() {}, speak: (x: U2) => { dits.push({ text: x.text, lang: x.lang }); setTimeout(() => x.onend?.(), 5); } };
    const w = (g.window ?? g) as Record<string, unknown>; w.speechSynthesis = synth; g.speechSynthesis = synth; g.SpeechSynthesisUtterance = U2;
    try {
      const { s } = await ouvre(); await jusquALire(s); expect(dits).toHaveLength(3); expect(dits.every((x) => /^(fr|en)/.test(x.lang) && x.text.length > 0)).toBe(true); expect(s.texte()).not.toContain(cartesFr.defi.sansVoix);
      const ligne = () => s.box.all((n) => n.nodeName === "OL" && cls(n).includes("flex-wrap")).length; expect(ligne()).toBe(0); await s.clic(s.box.all((n) => n.textContent === cartesFr.defi.texte && n.nodeName === "BUTTON")[0]!); expect(ligne()).toBe(1); await s.clic(s.box.all((n) => n.textContent === cartesFr.defi.reecouter && n.nodeName === "BUTTON")[0]!); expect(dits).toHaveLength(6); await s.fin();
      garde.set("p2-cent-cartes-son", JSON.stringify({ effects: false, music: false })); dits.length = 0; const z = (await ouvre()).s; await jusquALire(z); expect(dits).toHaveLength(0); expect(z.box.all((n) => n.nodeName === "OL" && cls(n).includes("flex-wrap"))).toHaveLength(1); await z.fin();
    } finally { garde.delete("p2-cent-cartes-son"); delete w.speechSynthesis; delete g.speechSynthesis; delete g.SpeechSynthesisUtterance; }
  }, 60_000);
});
