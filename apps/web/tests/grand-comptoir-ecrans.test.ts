/**
 * L'écran de jeu du Grand Comptoir, monté pour de vrai et joué au doigt, face au vrai service : on touche
 * les coupons du guichet, on valide, on répond, on lit la correction, on va jusqu'à la clôture. Seuls le
 * décor animé et les champs de réponse, essayés ailleurs, sont remplacés.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { MiniNode, dispatch, installDom } from "./mini-dom";
import type { PrismaClient } from "@p2/db";
import { comptoir, generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { comptoirEn, comptoirFr } from "@/i18n/comptoir";
import type { MatchView } from "@/server/univers/service";

process.env.DATABASE_URL = TEST_DB; process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64"); process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { doc, body } = installDom(), g = globalThis as unknown as Record<string, unknown>, garde = new Map<string, string>(), memoire = { getItem: (k: string) => garde.get(k) ?? null, setItem: (k: string, v: string) => void garde.set(k, v), removeItem: (k: string) => void garde.delete(k) };
g.localStorage = memoire; g.sessionStorage = memoire; g.FormData = class { /* React lit le formulaire ; ces pages gardent la réponse en mémoire */ };
Object.assign(MiniNode.prototype, { scrollTo() { /* rien ne défile */ }, showModal() { /* pas de vraie fenêtre ici */ }, close() { /* idem */ }, options: [] }); Object.assign(doc, { visibilityState: "visible", hidden: false, title: "" });

// ce que la page appelle d'ordinaire par le réseau, branché sur le vrai service
const S = { qui: "", lang: "fr" as "fr" | "en", clock: Date.now(), juste: true, faits: 0, allees: [] as string[], scenes: 0, mains: [] as unknown[] }, at = (s = 0) => new Date((S.clock += s * 1000));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: (x: string) => S.allees.push(x), refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/components/univers/grand-comptoir/stage", async () => { const { createElement, useImperativeHandle } = await import("react"); return { Scene: ({ ref, model }: { ref: never; model: { words: object; seats: unknown[]; can: boolean } }) => { useImperativeHandle(ref, () => ({ play: async (e: unknown[]) => { S.faits += e.length; } }), []); expect(Object.keys(model.words).length).toBeGreaterThan(5); expect(model.seats.length).toBeGreaterThan(0); S.scenes++; return createElement("div", { "data-scene": "" }); } }; });
vi.mock("@/lib/show-correction", async (vrai) => ({ ...(await vrai<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (vrai) => ({ ...(await vrai<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", () => {
  const agis = async (id: string, f: () => Promise<unknown>) => { try { await f(); return { ok: true, view: await U.matchView(S.qui, id, { now: at(), lang: S.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; } };
  return {
    chooseAction: (id: string, t: number, c: unknown) => { S.mains.push(c); return agis(id, () => U.choose(S.qui, id, t, c, at(2), S.lang)); }, startMatchAction: (id: string) => agis(id, () => U.startMatch(S.qui, id, at(), S.lang)), signalAction: (id: string, t: number, k: number) => agis(id, () => U.signal(S.qui, id, t, k, S.lang)),
    leaveMatchAction: async (id: string) => { await U.leaveMatch(S.qui, id, at(), S.lang); return { ok: true }; }, createMatchAction: async () => ({ ok: false, error: "essai" }),
    answerAction: async (i: { id: string; turn: number }) => {
      const q = (await db.matchTurn.findFirstOrThrow({ where: { matchId: i.id, studentId: S.qui, turn: i.turn } })).question as unknown as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
      try { const r = await U.answer(S.qui, i.id, i.turn, answerTo(q.generator, q.seed, q.difficulty, S.juste), 0, at(5), S.lang); return { ok: true, ...r, view: await U.matchView(S.qui, i.id, { now: at(), lang: S.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; }
    },
  };
});
g.fetch = async (url: string) => { const v = await U.matchView(S.qui, /parties\/([\w-]+)/.exec(url)![1]!, { now: at(3), lang: S.lang }); return { status: 200, json: async () => JSON.parse(JSON.stringify(v)) as unknown }; };

const U = await import("@/server/univers/service"), { registerUser } = await import("@/server/auth/service"), { act, createElement: h } = await import("react"), { createRoot } = await import("react-dom/client");
const { Play } = await import("@/components/univers/grand-comptoir/play"), { AmbianceProvider } = await import("@/components/univers/grand-comptoir/ambiance"), { LocaleProvider } = await import("@/i18n/client");
let db: PrismaClient; const u: Record<string, string> = {}, ALL = Object.keys(comptoir.COMPTOIR_ENGINES).map((k) => k.split("/")[1]!), seuls = process.env.COMPTOIR?.split(","), MODES = ALL.filter((m) => !seuls || seuls.includes(m));
beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db); await publishUnivers(db, "grand-comptoir");
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of ["awa", "ben"]) { u[k] = (await registerUser(d, { kind: "STUDENT", username: `ecran.${k}`, password: "maths2026a", displayName: k, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, "CM2", "CM-FR") } }); }
}, 300_000);
afterAll(() => db?.$disconnect());

const a = (n: MiniNode, k: string) => n.hasAttribute(k), cls = (n: MiniNode) => String(n.className ?? n.getAttribute("class") ?? ""), eteint = (n: MiniNode) => (n as unknown as { disabled?: boolean }).disabled === true || a(n, "disabled");
const pose = async (ms = 25) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
/** Attend ce qui vient du serveur, au plus cinq secondes : une machine chargée répond moins vite. */
const jusqua = async (vrai: () => boolean) => { for (let i = 0; i < 100 && !vrai(); i++) await pose(50); };
async function monte(v: MatchView, lang: "fr" | "en" = "fr") {
  const box = doc.createElement("div"); body.appendChild(box); const erreurs: string[] = [], guet = vi.spyOn(console, "error").mockImplementation((...x) => void erreurs.push(x.map(String).join(" ").slice(0, 300)));
  const racine = createRoot(box as unknown as HTMLElement); await act(async () => racine.render(h(LocaleProvider, { locale: lang, children: h(AmbianceProvider, { children: h(Play, { initial: JSON.parse(JSON.stringify(v)) as MatchView, retour: "/univers/grand-comptoir" }) }) })));
  const un = (k: string) => box.all((n) => a(n, k))[0], clic = async (n: MiniNode, type = "click") => { await act(async () => { dispatch(n, type); }); await pose(); };
  return { box, un, clic, erreurs, texte: () => box.textContent, fin: async () => { await act(async () => racine.unmount()); guet.mockRestore(); body.removeChild(box); } };
}
type Ecran = Awaited<ReturnType<typeof monte>>;
let graine = 7; const hasard = (n: number) => { graine = (graine * 16807) % 2147483647; return graine % n; };
const rideau = (s: Ecran) => s.box.all((n) => cls(n).includes("fixed inset-0 z-50"))[0];
/** Une personne qui touche ce qu'elle voit, jusqu'à la clôture. */
async function jusquAuBout(s: Ecran): Promise<number> {
  let choix = 0;
  for (let k = 0; k < 900; k++) {
    const t = s.texte(); expect(t, t.slice(0, 400)).not.toMatch(/undefined|NaN|\[object|ERREUR|Infinity/);
    if (s.box.all((n) => n.nodeName === "H1").some((n) => /Affaire conclue|Guichet fermé/.test(n.textContent))) return choix;
    if (s.box.all((n) => n.getAttribute("aria-busy") === "true").length) { await pose(20); continue; }
    const r = rideau(s); if (r) { await s.clic(r); continue; }
    const suite = s.box.all((n) => a(n, "data-suite") && n.nodeName === "BUTTON")[0]; if (suite) { await s.clic(suite); continue; }
    if (s.un("data-valider")) {
      const panneau = s.un("data-valider")!.parentNode!.parentNode!, cases = () => panneau.all((n) => n.nodeName === "BUTTON" && !a(n, "data-valider") && !eteint(n) && !(function dans(x: MiniNode | null): boolean { return !!x && (x.nodeName === "DETAILS" || dans(x.parentNode)); })(n));
      for (let i = 0; i < 40 && (i < 2 || eteint(s.un("data-valider")!)); i++) { const l = cases(); if (!l.length) break; await s.clic(l[hasard(l.length)]!); }
      expect(eteint(s.un("data-valider")!), `bouton bloqué : ${s.texte().slice(0, 500)}`).toBe(false); choix++; await s.clic(s.un("data-valider")!); continue;
    }
    const f = s.box.all((n) => n.getAttribute("id") === "coup")[0]; if (f) { S.juste = hasard(10) < 7; await s.clic(f, "submit"); continue; }
    await pose(140);
  }
  throw new Error(`pas de fin : ${s.texte().slice(0, 600)}`);
}

describe.each(MODES)("%s à l'écran", (mode) => {
  it("se joue du premier choix à la clôture, et chaque manche est racontée", async () => {
    S.qui = u.awa!; S.lang = "fr"; S.faits = 0; S.mains = []; const id = await U.createMatch(S.qui, { universe: "grand-comptoir", mode, access: "SOLO", basket: {}, config: { short: true } }, at(7200)), s = await monte((await U.matchView(S.qui, id, { now: at() }))!);
    expect(await jusquAuBout(s)).toBeGreaterThanOrEqual(3); expect(S.faits).toBeGreaterThan(3); expect(S.scenes).toBeGreaterThan(3); expect(s.erreurs).toEqual([]);
    const liens = s.box.all((n) => n.nodeName === "A").map((n) => n.getAttribute("href")); expect(liens).toContain(`/univers/grand-comptoir/${mode}`); expect(liens).toContain("/univers/grand-comptoir"); await s.fin();
  }, 120_000);
  it("en anglais, de la salle d'attente au premier choix, sans un mot de français", async () => {
    S.qui = u.ben!; S.lang = "en"; const id = await U.createMatch(S.qui, { universe: "grand-comptoir", mode, access: "CODE", basket: {}, config: { short: true, seconds: 90 } }, at(7200), "en"), v = (await U.matchView(S.qui, id, { now: at(), lang: "en" }))!, s = await monte(v, "en");
    expect(v.status).toBe("LOBBY"); expect(s.texte()).toContain(v.code!); const go = s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === comptoirEn.salle.partir)[0]; expect(go, s.texte()).toBeTruthy(); await s.clic(go!); await jusqua(() => !!rideau(s));
    const r = rideau(s); expect(r).toBeTruthy(); await s.clic(r!); expect(s.un("data-valider")).toBeTruthy(); const t = s.texte(); expect(t).not.toMatch(/undefined|NaN/); for (const x of [comptoirFr.jeu.valider, comptoirFr.jeu.signes, comptoirFr.jeu.presse, comptoirFr.modes[mode]!.short]) expect(t).not.toContain(x);
    // un signe part, puis on quitte
    const signe = s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === comptoirEn.jeu.signe[0])[0]!; await s.clic(signe); await jusqua(() => s.texte().split(comptoirEn.jeu.signe[0]!).length > 2); expect(s.texte().split(comptoirEn.jeu.signe[0]!).length).toBeGreaterThan(2);
    await s.clic(s.box.all((n) => n.getAttribute("aria-label") === comptoirEn.jeu.quitter)[0]!); const oui = s.box.all((n) => n.nodeName === "BUTTON" && n.textContent === comptoirEn.jeu.ouiQuitter)[0]!; S.allees = []; await s.clic(oui); await jusqua(() => S.allees.length > 0); expect(S.allees).toEqual(["/univers/grand-comptoir"]); expect(s.erreurs).toEqual([]); await s.fin();
  }, 60_000);
});
