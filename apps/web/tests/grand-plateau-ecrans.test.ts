/**
 * L'écran de jeu du Grand Plateau, monté pour de vrai et joué au doigt : une manche sur deux on touche la
 * scène, l'autre on passe par le panneau et sa liste ; on valide, on répond, on lit la correction, jusqu'au bilan.
 * Seuls le décor animé et les champs de réponse (essayés ailleurs) sont remplacés.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { MiniNode, dispatch, installDom } from "./mini-dom";
import type { PrismaClient } from "@p2/db";
import { ENGINES, generate } from "@p2/pedagogy";
import { touches } from "./plateau-joueur";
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
g.localStorage = memory; g.sessionStorage = memory; Object.assign(MiniNode.prototype, { scrollTo() { /* rien ne défile */ } }); g.FormData = class { /* React lit le formulaire ; ces pages gardent la réponse en mémoire */ }; Object.assign(doc, { visibilityState: "visible", hidden: false, title: "" });

// ce que la page appelle d'ordinaire par le réseau, branché sur le vrai service
const S = { who: "", lang: "fr" as "fr" | "en", clock: Date.now(), good: true, told: 0, pushed: [] as string[], models: 0, pick: (() => {}) as (c: unknown) => void, id: "" };
const at = (s = 0) => new Date((S.clock += s * 1000));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: (x: string) => S.pushed.push(x), refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/components/univers/grand-plateau/stage", async () => { const { createElement, useImperativeHandle } = await import("react"); return { Stage: ({ ref, model, onPick }: { ref: never; model: { words: object; can: boolean }; onPick: (c: unknown) => void }) => { S.pick = onPick; useImperativeHandle(ref, () => ({ play: async (e: unknown[]) => { S.told += e.length; } }), []); expect(model.words).toBeTruthy(); S.models++; return createElement("div", { "data-decor": "" }); } }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", () => {
  const act = async (id: string, f: () => Promise<unknown>) => { try { await f(); return { ok: true, view: await U.matchView(S.who, id, { now: at(), lang: S.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; } };
  return {
    chooseAction: (id: string, turn: number, c: unknown) => act(id, () => U.choose(S.who, id, turn, c, at(2), S.lang)), startMatchAction: (id: string) => act(id, () => U.startMatch(S.who, id, at(), S.lang)), switchTeamAction: (id: string) => act(id, () => U.switchTeam(S.who, id, S.lang)), signalAction: (id: string, turn: number, k: number) => act(id, () => U.signal(S.who, id, turn, k, S.lang)), leaveMatchAction: async (id: string) => { await U.leaveMatch(S.who, id, at(), S.lang); return { ok: true }; },
    answerAction: async (i: { id: string; turn: number; answer: unknown }) => {
      const q = (await db.matchTurn.findFirstOrThrow({ where: { matchId: i.id, studentId: S.who, turn: i.turn } })).question as unknown as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3; copy?: { fair: boolean } };
      try { const r = await U.answer(S.who, i.id, i.turn, q.copy ? i.answer : answerTo(q.generator, q.seed, q.difficulty, S.good), 0, at(5), S.lang); return { ok: true, ...r, view: await U.matchView(S.who, i.id, { now: at(), lang: S.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; }
    },
  };
});
g.fetch = async (url: string) => { const id = /parties\/([\w-]+)/.exec(url)![1]!, v = await U.matchView(S.who, id, { now: at(3), lang: S.lang }); return { status: 200, json: async () => JSON.parse(JSON.stringify(v)) as unknown }; };

const U = await import("@/server/univers/service"), { registerUser } = await import("@/server/auth/service");
const { act, createElement: h } = await import("react"), { createRoot } = await import("react-dom/client");
Object.defineProperty(MiniNode.prototype, "options", { get(this: MiniNode) { return this.all((n) => n.nodeName === "OPTION"); } });
const { Play } = await import("@/components/univers/grand-plateau/play"), { AmbianceProvider } = await import("@/components/univers/grand-plateau/ambiance"), { LocaleProvider } = await import("@/i18n/client");
let DBG = () => ""; let db: PrismaClient; const u: Record<string, string> = {};
const MODES = Object.keys(ENGINES).filter((k) => k.startsWith("grand-plateau/")).map((k) => k.split("/")[1]!);

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db); await publishUnivers(db, "grand-plateau");
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of ["awa", "ben"]) { u[k] = (await registerUser(d, { kind: "STUDENT", username: `dalles.${k}`, password: "maths2026a", displayName: k, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, "CM2", "CM-FR") } }); }
}, 300_000);
afterAll(() => db?.$disconnect());

const has = (n: MiniNode, k: string) => n.hasAttribute(k), disabled = (n: MiniNode | undefined) => { if (!n) throw new Error(`bouton disparu ${DBG()}`); return off(n); }, off = (n: MiniNode) => (n as unknown as { disabled?: boolean }).disabled === true || has(n, "disabled"), cls = (n: MiniNode) => String(n.className ?? n.getAttribute("class") ?? "");
const settle = async (ms = 25) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
async function mount(v: MatchView, lang: "fr" | "en" = "fr") {
  const box = doc.createElement("div"); body.appendChild(box); const errors: string[] = [], spy = vi.spyOn(console, "error").mockImplementation((...x) => void errors.push(x.map(String).join(" ").slice(0, 300)));
  const root = createRoot(box as unknown as HTMLElement); await act(async () => root.render(h(LocaleProvider, { locale: lang, children: h(AmbianceProvider, { children: h(Play, { initial: JSON.parse(JSON.stringify(v)) as MatchView, back: "/univers/grand-plateau" }) }) })));
  const one = (k: string) => box.all((n) => has(n, k))[0], click = async (n: MiniNode, type = "click") => { await act(async () => { dispatch(n, type); }); await settle(); };
  return { box, one, click, errors, text: () => box.textContent, end: async () => { await act(async () => root.unmount()); spy.mockRestore(); body.removeChild(box); } };
}
type Screen = Awaited<ReturnType<typeof mount>>;
let seed = 11; const rnd = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n; };
const WON = /^(Le plateau est à (toi|vous)|Le vent emporte celui-ci|À égalité|The board is yours.*|The wind takes this one|All level)$/;
/** Une personne qui touche ce qu'elle voit, jusqu'à la fin. */
async function through(s: Screen, turns = 70): Promise<{ scene: number; panel: number }> {
  const n = { scene: 0, panel: 0 }; DBG = () => `${s.errors.join(" | ")} >> ${s.text().slice(0, 700)}`;
  for (let k = 0; k < turns * 12; k++) {
    const t = s.text(); expect(t, t.slice(0, 400)).not.toMatch(/undefined|NaN|\[object|ERREUR/); if (s.box.all((x) => x.nodeName === "H1").some((x) => WON.test(x.textContent))) return n;
    if (s.box.all((x) => x.getAttribute("aria-busy") === "true").length) { await settle(20); continue; } // une réponse du serveur est en route
    const gate = s.box.all((x) => cls(x).includes("fixed inset-0 z-50"))[0]; if (gate) { await s.click(gate); continue; }
    const next = s.box.all((x) => has(x, "data-suite") && x.nodeName === "BUTTON")[0]; if (next) { await s.click(next); continue; }
    const go = s.one("data-valider");
    if (go) {
      const v = (await U.matchView(S.who, S.id, { now: at(), lang: S.lang }))!;
      if ((n.scene + n.panel) % 2 === 0) { for (const c of touches(v)) { await act(async () => S.pick(c)); } await settle(5); n.scene++; }
      else {
        const panel = go.parentNode!.parentNode!, inDetails = (x: MiniNode | null): boolean => !!x && (x.nodeName === "DETAILS" || inDetails(x.parentNode)), tokens = () => panel.all((x) => x.nodeName === "BUTTON" && !has(x, "data-valider") && !inDetails(x) && !disabled(x));
        const first = tokens(); if (first.length) await s.click(first[rnd(first.length)]!); // un geste, une pièce, une alliance
        for (let i = 0; i < 40 && (i < 1 || disabled(s.one("data-valider")!)); i++) {
          const list = panel.all((x) => x.nodeName === "SELECT")[0], choices = list ? list.all((x) => x.nodeName === "OPTION").slice(1) : []; expect(choices.length, DBG()).toBeGreaterThan(0);
          if (i % 3 < 2) { (list as unknown as { value: string }).value = choices[rnd(choices.length)]!.getAttribute("value")!; await s.click(list!, "change"); } else { const l = tokens(); if (l.length) await s.click(l[rnd(l.length)]!); }
          const auto = tokens().find((x) => /choisir pour moi|choose for me|Choisis pour moi/i.test(x.textContent)); if (auto && disabled(s.one("data-valider")!)) await s.click(auto);
        }
        n.panel++;
      }
      expect(disabled(s.one("data-valider")!), `bouton bloqué : ${s.text().slice(0, 500)}`).toBe(false); await s.click(s.one("data-valider")!); continue;
    }
    const form = s.box.all((x) => x.getAttribute("id") === "deposer")[0]; if (form) { S.good = rnd(10) < 7; await s.click(form, "submit"); continue; }
    await settle(140);
  }
  throw new Error(`pas de fin : ${s.text().slice(0, 600)}`);
}

describe.each(MODES)("%s à l'écran", (mode) => {
  it("se joue du premier toucher au bilan, par la scène et par le panneau", async () => {
    S.who = u.awa!; S.lang = "fr"; S.told = 0; const id = await U.createMatch(S.who, { universe: "grand-plateau", mode, access: "SOLO", basket: {}, config: { short: true } }, at(7200)), s = await mount((await U.matchView(S.who, id, { now: at() }))!);
    S.id = id; const n = await through(s); expect(n.scene).toBeGreaterThan(0); expect(n.panel).toBeGreaterThan(0); expect(S.told).toBeGreaterThan(3); expect(s.errors).toEqual([]);
    expect(s.box.all((n) => n.nodeName === "A").map((n) => n.getAttribute("href"))).toContain(`/univers/grand-plateau/${mode}`); await s.end();
  }, 120_000);
  it("en anglais, au salon puis en jeu, sans un mot de français des textes de l'univers", async () => {
    S.who = u.ben!; S.lang = "en"; const id = await U.createMatch(S.who, { universe: "grand-plateau", mode, access: "CODE", basket: {}, config: { short: true, seconds: 90 } }, at(7200), "en"), v = (await U.matchView(S.who, id, { now: at(), lang: "en" }))!, s = await mount(v, "en");
    expect(v.status).toBe("LOBBY"); expect(s.text()).toContain(v.code!); const start = s.box.all((n) => n.nodeName === "BUTTON" && cls(n).includes("galet") && /start|give|signal/i.test(n.textContent))[0]; expect(start, s.text()).toBeTruthy(); await s.click(start!); await settle(60);
    const gate = s.box.all((n) => cls(n).includes("fixed inset-0 z-50"))[0]; expect(gate).toBeTruthy(); await s.click(gate!); expect(s.one("data-valider")).toBeTruthy(); expect(s.text()).not.toMatch(/Valider|Touche une|Manche|case libre|undefined/); expect(s.errors).toEqual([]); await s.end(); await U.leaveMatch(S.who, id, at());
  }, 60_000);
});
