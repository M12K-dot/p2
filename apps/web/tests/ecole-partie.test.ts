/**
 * L'écran de partie du Lycée Sang-Froid, monté pour de vrai et joué au doigt : on touche les choix du
 * panneau, on valide, on répond, on lit la correction, on va jusqu'à la fin, face au vrai service.
 * Seuls le décor animé et les champs de réponse (essayés ailleurs) sont remplacés.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { MiniNode, dispatch, installDom } from "./mini-dom";
import type { PrismaClient } from "@p2/db";
import { ECOLE_MODES, ENGINES, generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import type { MatchView } from "@/server/univers/service";

process.env.DATABASE_URL = TEST_DB; process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64"); process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { doc, body } = installDom(), g = globalThis as unknown as Record<string, unknown>, store = new Map<string, string>();
const memory = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
// React relit le formulaire envoyé ; les réponses, elles, viennent d'`answerOf`
g.FormData = class { get() { return null; } };
g.localStorage = memory; g.sessionStorage = memory; Object.defineProperty(MiniNode.prototype, "options", { get(this: MiniNode) { return this.all((x) => x.nodeName === "OPTION"); } }); Object.assign(MiniNode.prototype, { scrollTo() { /* rien ne défile */ } }); Object.assign(doc, { visibilityState: "visible", hidden: false, title: "" });

// ce que la page appelle d'ordinaire par le réseau, branché sur le vrai service
const S = { who: "", lang: "fr" as "fr" | "en", clock: Date.now(), good: true, told: 0, pushed: [] as string[], models: 0 };
const at = (s = 0) => new Date((S.clock += s * 1000));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: (x: string) => S.pushed.push(x), refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/components/univers/ecole-des-jeux/stage", async () => { const { createElement, useImperativeHandle } = await import("react"); return { Stage: ({ ref, model }: { ref: never; model: { mots: object; subjects: object } }) => { useImperativeHandle(ref, () => ({ play: async (e: unknown[]) => { S.told += e.length; } }), []); expect(model.mots).toBeTruthy(); S.models++; return createElement("div", { "data-decor": "" }); } }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", () => {
  const act = async (id: string, f: () => Promise<unknown>) => { try { await f(); return { ok: true, view: await U.matchView(S.who, id, { now: at(), lang: S.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; } };
  return {
    chooseAction: (id: string, turn: number, c: unknown) => act(id, () => U.choose(S.who, id, turn, c, at(2), S.lang)), startMatchAction: (id: string) => act(id, () => U.startMatch(S.who, id, at(), S.lang)), switchTeamAction: (id: string) => act(id, () => U.switchTeam(S.who, id, S.lang)), signalAction: (id: string, turn: number, k: number) => act(id, () => U.signal(S.who, id, turn, k, S.lang)), stopWatchingAction: async (id: string) => { await U.stopWatching(S.who, id); return { ok: true }; }, leaveMatchAction: async (id: string) => { await U.leaveMatch(S.who, id, at(), S.lang); return { ok: true }; },
    answerAction: async (i: { id: string; turn: number; answer: unknown }) => {
      const q = (await db.matchTurn.findFirstOrThrow({ where: { matchId: i.id, studentId: S.who, turn: i.turn } })).question as unknown as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
      try { const r = await U.answer(S.who, i.id, i.turn, answerTo(q.generator, q.seed, q.difficulty, S.good), 0, at(5), S.lang); return { ok: true, ...r, view: await U.matchView(S.who, i.id, { now: at(), lang: S.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; }
    },
  };
});
g.fetch = async (url: string) => { const id = /parties\/([\w-]+)/.exec(url)![1]!, v = await U.matchView(S.who, id, { now: at(3), lang: S.lang }); return { status: 200, json: async () => JSON.parse(JSON.stringify(v)) as unknown }; };

const U = await import("@/server/univers/service"), { registerUser } = await import("@/server/auth/service");
const { act, createElement: h } = await import("react"), { createRoot } = await import("react-dom/client");
const { Play } = await import("@/components/univers/ecole-des-jeux/play"), { AmbianceEcole } = await import("@/components/univers/ecole-des-jeux/ambiance"), { LocaleProvider } = await import("@/i18n/client");
let DBG = () => ""; let db: PrismaClient; const u: Record<string, string> = {};
const only = process.env.SALLES?.split(","), MODES = ECOLE_MODES.filter((m) => !only || only.includes(m));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db); await publishUnivers(db, "ecole-des-jeux");
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of ["awa", "ben"]) { u[k] = (await registerUser(d, { kind: "STUDENT", username: `partie.${k}`, password: "maths2026a", displayName: k, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, "CM2", "CM-FR") } }); }
}, 300_000);
afterAll(() => db?.$disconnect());

const has = (n: MiniNode, k: string) => n.hasAttribute(k), disabled = (n: MiniNode | undefined) => { if (!n) throw new Error(`bouton disparu ${DBG()}`); return off(n); }, off = (n: MiniNode) => (n as unknown as { disabled?: boolean }).disabled === true || has(n, "disabled"), cls = (n: MiniNode) => String(n.className ?? n.getAttribute("class") ?? "");
const settle = async (ms = 25) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
async function mount(v: MatchView, lang: "fr" | "en" = "fr") {
  const box = doc.createElement("div"); body.appendChild(box); const errors: string[] = [], spy = vi.spyOn(console, "error").mockImplementation((...x) => void errors.push(x.map(String).join(" ").slice(0, 300)));
  const root = createRoot(box as unknown as HTMLElement); await act(async () => root.render(h(LocaleProvider, { locale: lang, children: h(AmbianceEcole, { children: h(Play, { initial: JSON.parse(JSON.stringify(v)) as MatchView, back: "/univers/ecole-des-jeux" }) }) })));
  const one = (k: string) => box.all((n) => has(n, k))[0], click = async (n: MiniNode, type = "click") => { await act(async () => { dispatch(n, type); }); await settle(); };
  return { box, one, click, errors, text: () => box.textContent, end: async () => { await act(async () => root.unmount()); spy.mockRestore(); body.removeChild(box); } };
}
type Screen = Awaited<ReturnType<typeof mount>>;
let seed = 11; const rnd = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n; };
/** Une personne qui touche ce qu'elle voit, jusqu'à la fin. */
async function through(s: Screen, turns = 70): Promise<number> {
  let choices = 0; DBG = () => `${s.errors.join(' | ')} >> ${s.text().slice(0, 700)}`;
  for (let k = 0; k < turns * 12; k++) {
    const t = s.text(); expect(t, t.slice(0, 400)).not.toMatch(/undefined|NaN|\[object|ERREUR/); if (s.box.all((n) => has(n, "data-suite") && n.nodeName === "A").length) return choices;
    if (s.box.all((n) => n.getAttribute("aria-busy") === "true").length) { await settle(20); continue; } // une réponse du serveur est en route
    const gate = s.box.all((n) => cls(n).includes("fixed inset-0 z-40"))[0]; if (gate) { await s.click(gate); continue; }
    const next = s.box.all((n) => has(n, "data-suite") && n.nodeName === "BUTTON")[0]; if (next) { await s.click(next); continue; }
    const go = s.one("data-valider");
    if (go) {
const panel = go.parentNode!.parentNode!, touches = () => panel.all((n) => (n.nodeName === "BUTTON" || n.nodeName === "SELECT") && !has(n, "data-valider") && !off(n) && !(function up(x: MiniNode | null): boolean { return !!x && (cls(x).includes("signaux") || up(x.parentNode)); })(n));
      for (let i = 0; i < 90 && (i < 1 || disabled(s.one("data-valider"))); i++) { const l = touches(); if (!l.length) break; const n = l[rnd(l.length)]!; if (n.nodeName === "SELECT") { const o = n.all((x) => x.nodeName === "OPTION"); (n as unknown as { value: unknown }).value = o[rnd(o.length)]!.value ?? ""; await s.click(n, "change"); } else await s.click(n); }
      expect(disabled(s.one("data-valider")), `bouton bloqué : ${s.text().slice(0, 500)}`).toBe(false); choices++; await s.click(s.one("data-valider")!); continue;
    }
    const form = s.box.all((n) => n.getAttribute("id") === "coup")[0]; if (form) { S.good = rnd(10) < 8; await s.click(form, "submit"); continue; }
    await settle(140);
  }
  throw new Error(`pas de fin : ${s.text().slice(0, 600)}`);
}

describe.each(MODES)("%s à l'écran", (mode) => {
  it("se joue du premier choix au bilan, et chaque manche est racontée", async () => {
    S.who = u.awa!; S.lang = "fr"; S.told = 0; const id = await U.createMatch(S.who, { universe: "ecole-des-jeux", mode, access: "SOLO", basket: {}, config: { short: true } }, at(7200)), s = await mount((await U.matchView(S.who, id, { now: at() }))!);
    expect(await through(s)).toBeGreaterThanOrEqual(1); expect(S.told).toBeGreaterThan(2); expect(s.errors).toEqual([]);
    expect(s.box.all((n) => n.nodeName === "A").map((n) => n.getAttribute("href"))).toContain(`/univers/ecole-des-jeux/${mode}`); await s.end();
  }, 120_000);
  it("en anglais, du salon au jeu ; un spectateur la voit sans pouvoir la toucher", async () => {
    if (ENGINES[`ecole-des-jeux/${mode}`]!.seats.max === 1) return;
    S.who = u.ben!; S.lang = "en"; const id = await U.createMatch(S.who, { universe: "ecole-des-jeux", mode, access: "CODE", basket: {}, config: { short: true, seconds: 90, watch: true } }, at(7200), "en"), v = (await U.matchView(S.who, id, { now: at(), lang: "en" }))!, s = await mount(v, "en");
    expect(v.status).toBe("LOBBY"); expect(s.text()).toContain(v.code!); const start = s.box.all((n) => n.nodeName === "BUTTON" && cls(n).includes("plaque prune"))[0]; expect(start, s.text()).toBeTruthy(); await s.click(start!); await settle(60);
    const gate = s.box.all((n) => cls(n).includes("fixed inset-0 z-40"))[0]; expect(gate, s.text()).toBeTruthy(); await s.click(gate!); expect(s.one("data-valider")).toBeTruthy(); expect(s.text()).not.toMatch(/Valider|Touche le|Manche|undefined/); expect(s.errors).toEqual([]); await s.end();
    S.who = u.awa!; S.lang = "fr"; await U.watchByCode(S.who, v.code!, at()); const vue = (await U.matchView(S.who, id, { now: at() }))!; expect(vue.me).toBeNull(); const w = await mount(vue), g2 = w.box.all((n) => cls(n).includes("fixed inset-0 z-40"))[0]; if (g2) await w.click(g2);
    expect(w.one("data-valider")).toBeUndefined(); expect(w.text()).not.toMatch(/undefined|NaN/); expect(w.errors).toEqual([]); await w.end(); await U.leaveMatch(u.ben!, id, at());
  }, 60_000);
});
