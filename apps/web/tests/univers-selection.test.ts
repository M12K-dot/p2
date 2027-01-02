/** La Sélection, jouée par le vrai service : seul, en se trompant, à deux avec coupure et retour, chaque variante, en classe, en anglais. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, type generate, type CentView, type ClassementView, type DeuxView, type EgosView, type PremiereView, type TroisView, type DoubleView, type EveilView, type PacteView, type PuitsView, type RoiView, type VolView, type CinqView, type ContratView, type DernierView, type GenieView, type LigueView, type RevancheView } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { hud, narrate } from "@/components/univers/selection/narration";
import { GROUPS } from "@/components/univers/selection/groups";
import { selEn, selFr } from "@/i18n/univers-selection";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const S = "selection", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${S}/`)).map((k) => k.split("/")[1]!);
let db: PrismaClient, clock = Date.now();
const u: Record<string, string> = {};
const now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db); await publishUnivers(db, S);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of ["awa", "ben", "dia", "eve", "kim"]) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `selection.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, ...(k === "kim" ? (["CLASS_6", "CM-EN"] as const) : (["CM2", "CM-FR"] as const))) } });
  }
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "sirocco@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Un geste raisonnable, à partir de la seule vue du joueur. */
const PICK: Record<string, (v: V) => unknown> = {
  "premiere-selection": (v) => { const w = v.world as PremiereView; return w.targets.length ? { on: w.targets[0] } : { act: "parer" }; },
  "selection-des-100": (v) => { const w = (v.world as CentView).wall!, up = [...w].flatMap((c, i) => (c === "0" ? [] : [i])); return { at: up[Math.floor(up.length / 2)] ?? 55, tir: 2 }; },
  "match-3-contre-3": (v) => { const w = v.world as TroisView; return w.role === "porteur" ? (w.ready ? { shoot: true } : { pass: (v.seats.find((s) => s.team === w.side && s.i !== v.me && !w.chain.includes(s.i)) ?? v.seats.find((s) => s.team === w.side && s.i !== v.me))!.i }) : w.role === "appui" ? { act: "appel" } : { guard: true }; },
  "duel-2-contre-2": (v) => { const w = v.world as DeuxView; return w.offers.length ? { recrue: w.offers[0] } : { act: "attaque" }; },
  "duel-des-egos": (v) => { const w = v.world as EgosView; return w.phase === "forte" ? { forte: 0 } : w.phase === "dernier" ? { dernier: true } : { impose: w.hand.findIndex((c) => c.uses > 0), mise: 1 }; },
  "classement-des-egos": (v) => { const w = v.world as ClassementView; return w.mine! < w.cut ? { garde: true } : { defi: 1 }; },
  "roi-contre-tous": (v) => { const w = v.world as RoiView; return w.role === "roi" ? { act: "garde", terrain: w.offers.length - 1 } : { act: "assaut" }; },
  "zone-des-repeches": (v) => { const w = v.world as PuitsView; return w.ropes.length && v.turn % 3 === 0 ? { corde: w.ropes[0] } : { act: v.turn % 2 ? "bondir" : "grimper" }; },
  "test-d-eveil": (v) => { const m = (v.world as EveilView).mine!; return m.anchors && m.anchor === 0 && m.at > 2 ? { act: "ancrer" } : { act: "monter", voie: v.turn % 2 }; },
  "vol-de-talent": (v) => { const w = v.world as VolView; return { act: v.turn % 3 ? "attaque" : "garde", tech: w.bag.find((x) => !x.used)?.id ?? null }; },
  "double-elimination": (v) => ({ tir: v.turn % 3, garde: (v.world as DoubleView).shot % 3, fort: v.turn % 2 === 0 }),
  "alliance-temporaire": (v) => { const w = v.world as PacteView; return w.phase === "pacte" ? { avec: w.hands[0] } : w.phase === "match" ? { act: "ose" } : { act: "fidele" }; },
  "ligue-des-academies": (v) => { const w = v.world as LigueView; return w.phase === "choix" ? { academie: 2 } : { act: (["but", "style", "garde"] as const)[v.turn % 3] }; },
  "contrat-des-academies": (v) => { const w = v.world as ContratView; return w.phase === "vente" ? { lot: v.turn % 2, mise: Math.min(w.purse, 5) } : { joue: w.team.findIndex((r) => !r.used) }; },
  "match-des-5-meilleurs": (v) => { const w = v.world as CinqView; return w.phase === "course" ? { allure: 2 } : { couloir: v.turn % 3 }; },
  "dernier-ego": (v) => { const w = v.world as DernierView; return { sprint: { allure: 3 }, briques: { brique: w.bricks }, duel: { sur: w.rivals[0] }, silence: { voie: 1 }, tir: { cible: 2 } }[w.heat]; },
  "defi-du-genie": (v) => { const w = v.world as GenieView; return v.turn % 3 === 0 && w.tries ? { question: true } : { face: w.faces.findIndex((f) => f.open) }; },
  revanche: (v) => { const w = v.world as RevancheView; return { notion: w.open[0]!.at, act: v.turn % 2 ? "place" : "force" }; },
};
/** La réponse voulue ; quelques exercices n'ont pas de mauvaise réponse à inventer : on y répond juste. */
async function reply(who: string, id: string, good: boolean): Promise<{ answer: unknown; good: boolean }> {
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
  try { return { answer: answerTo(q.generator, q.seed, q.difficulty, good), good }; } catch (x) { if (good) throw x; return { answer: answerTo(q.generator, q.seed, q.difficulty, true), good: true }; }
}
/** Regarder, choisir, répondre ; et vérifier au passage que rien de secret n'arrive et que tout se raconte. */
async function turn(who: string, id: string, good: boolean): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, PICK[v.mode]!(v), tick()); v = await view(who, id); }
  if (v.step === "answer") {
    // des clés, pas des mots : un énoncé a le droit de parler de « solution »
    expect(JSON.stringify(v)).not.toMatch(/Vrainom|"(skill|expected|seed|studentId|bot|solution)":/);
    const r = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, r.answer, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(r.good); v = await view(who, id);
  }
  for (const t of [selFr, selEn]) { hud(v, t); for (const l of v.log) { for (const e of l.events) if (e.k !== "retenue" && e.k !== "loupe") expect(Object.keys(t.ev[v.mode]!), `${v.mode} : ${e.k}`).toContain(e.k); for (const line of narrate(v, l.events, t)) { expect(line).not.toMatch(/undefined|NaN|\bnull\b/); expect(line.trim()).not.toBe(""); } } }
  return v;
}
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: object } = {}) => U.createMatch(u[who]!, { universe: S, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...o.config } }, now());
/** Avancer jusqu'à la fin ; un tour passé sans soi se laisse passer. */
async function finish(who: string, id: string, good: (i: number) => boolean): Promise<V> { let v = await view(who, id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good(i)); } return v; }

describe("textes", () => {
  it("chaque mode construit a sa règle, sa médaille et son couloir, dans les deux langues", () => {
    const lanes = GROUPS.flatMap(([, c]) => [...c]); expect(new Set(lanes).size).toBe(18);
    for (const m of MODES) { expect(lanes).toContain(m); for (const t of [selFr, selEn]) { expect([3, 4]).toContain(t.modes[m]!.steps.length); expect(t.items[m]).toBeTruthy(); expect(t.ev[m]).toBeTruthy(); for (const v of ENGINES[`${S}/${m}`]!.variants) expect(t.variants[v], `${m}/${v}`).toHaveLength(2); } }
    // une ligne des règles le dit, et une seule : des guerriers complètent
    expect(selFr.prep.fill).toBe("Des guerriers de l'arène prennent les places libres."); expect(JSON.stringify([selFr, selEn])).not.toMatch(/\bbots?\b|blue ?lock|—|–/i);
  });
  it("élision et accord : « d'Ashinda », « Tu rates »", () => {
    const e = { a: "Ashinda", me: false, b: "Kaëda", bme: false, n: 1, t: 0, c: "" }; expect(selFr.ev["premiere-selection"]!.paree!(e)).toBe("Kaëda pare la balle d'Ashinda"); expect(selFr.ev["premiere-selection"]!.rate!({ ...e, me: true })).toMatch(/^Tu rates ta passe/);
  });
});

describe.each(MODES)("%s", (mode) => {
  it("seul : se lance avec toutes ses places, avance, se termine et paie une fois", async () => {
    const e = ENGINES[`${S}/${mode}`]!, id = await open("dia", mode), before = (await db.universeProgress.findFirst({ where: { studentId: u.dia! } }))?.points ?? 0; let v = await view("dia", id);
    expect(v.status).toBe("PLAYING"); expect(v.until).toBeNull(); expect(v.seats).toHaveLength(e.room?.(1) ?? Math.max(e.seats.min, e.seats.fill));
    v = await finish("dia", id, () => true); expect(v.status).toBe("FINISHED"); expect(v.end!.results).toHaveLength(v.seats.length); expect(v.end!.review.length).toBeGreaterThan(0); expect(v.end!.xp).toBeGreaterThan(0);
    for (const t of [selFr, selEn]) expect(t.end.reasons[v.end!.reason], v.end!.reason).toBeTruthy();
    const turns = await db.matchTurn.count({ where: { matchId: id, answeredAt: { not: null }, question: { not: { equals: null } } as never } }); expect(turns).toBeGreaterThanOrEqual(3); expect(await db.exerciseAttempt.count({ where: { contextId: id, studentId: u.dia! } })).toBe(turns);
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }); expect(p.points).toBe(before + v.end!.merit.gained);
    const paid = await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } }); await view("dia", id); await U.sync(id, tick(999)); expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } })).toBe(paid);
  }, 60_000);
  it("en se trompant à chaque fois : la partie finit, sans exploit", async () => {
    // on lit chaque manche au fil de la partie : la dernière vue n'en garde que trois, et une question sans mauvaise réponse à inventer peut tomber justement là
    const id = await open("eve", mode), said = new Set<string>(); let v = await view("eve", id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(30); v = await turn("eve", id, false); for (const l of v.log) for (const line of narrate(v, l.events, selFr)) said.add(line); }
    expect(v.status).toBe("FINISHED"); expect(v.end!.stars, "une étoile sans une bonne réponse").toBeLessThan(2); if (selFr.prep.ally[mode]) expect([...said]).toContain(selFr.held);
  }, 60_000);
  it("à deux élèves : même partie, coupure d'un joueur, un guerrier tient sa place, il revient, les deux finissent", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90, short: false } }), code = (await view("awa", id)).code!; expect(await U.joinByCode(u.ben!, code.toLowerCase(), now())).toBe(id);
    await expect(U.startMatch(u.ben!, id, now())).rejects.toMatchObject({ status: 403 }); await U.startMatch(u.awa!, id, now());
    let a = await view("awa", id); expect(a.status).toBe("PLAYING"); expect(a.until).not.toBeNull(); const e = ENGINES[`${S}/${mode}`]!; expect(a.seats).toHaveLength(e.room?.(2) ?? Math.max(e.seats.min, e.seats.fill, 2));
    a = await turn("awa", id, true); expect(a.step).toBe("wait"); await turn("ben", id, true); expect((await view("awa", id)).turn).toBe(2);
    // ben disparaît : son temps passe, puis quelqu'un joue à sa place
    for (let i = 0; i < 3 && a.status === "PLAYING"; i++) { await turn("awa", id, true); tick(115); a = await view("awa", id); }
    if (a.status !== "PLAYING") return; expect((await view("ben", id)).relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false);
    for (let i = 0; i < 80; i++) { tick(20); const x = await turn("awa", id, i % 3 !== 0); if (x.status !== "PLAYING") break; const y = await turn("ben", id, true); if (y.status !== "PLAYING") break; if (x.step === "out" && y.step === "out") tick(115); }
    expect([(await view("awa", id)).status, (await view("ben", id)).status]).toEqual(["FINISHED", "FINISHED"]); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 90_000);
  it("chaque variante se joue ; quitter puis rouvrir garde la partie", async () => {
    for (const variant of ENGINES[`${S}/${mode}`]!.variants) { const id = await open("dia", mode, { config: { variant, short: false } }), v = await turn("dia", id, true); expect(v.variant).toBe(variant); expect(v.turn).toBe(2); tick(86_400); const back = await view("dia", id, true); expect([back.status, back.turn]).toEqual(["PLAYING", 2]); expect((await cat.universeHub(u.dia!, S, now())).live.map((l) => l.id)).toContain(id); await U.leaveMatch(u.dia!, id, now()); }
  }, 60_000);
});

describe("autour des parties", () => {
  it("Défi du Génie : la même question pour tous ; au deuxième essai, le même exercice avec d'autres données, puisque la correction a été montrée", async () => {
    const id = await open("awa", "defi-du-genie", { access: "CODE", config: { seconds: 90, short: false } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
    const ask = async (who: string, choice: unknown) => { const v = await view(who, id); await U.choose(u[who]!, id, v.turn, choice, tick()); const q = (await view(who, id)).question!, r = await reply(who, id, false); await U.answer(u[who]!, id, v.turn, r.answer, 0, tick()); return JSON.stringify(q); };
    const one = await ask("awa", { question: true }), two = await ask("ben", { question: true }); expect(two).toBe(one); await ask("awa", { question: true });
    const mine = (await db.matchTurn.findMany({ where: { matchId: id, studentId: u.awa! } })).map((s) => s.question as { seed: number; exerciseId: string; generator: string }); expect(new Set(mine.map((q) => `${q.exerciseId}/${q.generator}`)).size).toBe(1); expect(new Set(mine.map((q) => q.seed)).size).toBe(2);
  }, 60_000);
  it("Revanche : les notions ratées ces derniers jours reviennent en premier, et rien de tel sans erreur", async () => {
    const world = async (who: string) => (await view(who, await open(who, "revanche"))).world as RevancheView; expect((await world("kim")).known).toBe(0);
    await finish("eve", await open("eve", "selection-des-100"), () => false); // l'horloge du test a beaucoup d'avance sur celle de la base
    await db.exerciseAttempt.updateMany({ where: { studentId: u.eve! }, data: { createdAt: now() } });
    expect((await world("eve")).known).toBeGreaterThan(0);
  }, 60_000);
  it("portail, nom anglais, partie de classe ouverte par un enseignant et regardée depuis les gradins", async () => {
    expect((await cat.portals(u.awa!)).map((p) => [p.code, p.modes])).toEqual([[S, MODES.length]]); expect((await cat.universeHub(u.kim!, S, now(), "en")).modes.map((m) => m.name)).toContain("Three on Three");
    const klass = await db.class.create({ data: { name: "CM2 a", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } }), boss = { id: u.prof!, roles: ["TEACHER"] } as never;
    const id = await prof.createClassMatch(boss, { classId: klass.id, universe: S, mode: "classement-des-egos", basket: {}, config: { short: true } }, now());
    for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now()); await U.startMatch(u.prof!, id, now());
    const seen = await view("prof", id); expect([seen.step, seen.me, seen.seats.length]).toEqual(["watch", null, 10]); await turn("awa", id, true); await turn("ben", id, false);
    expect((await prof.matchReport(boss, id)).players.map((p) => [p.name, p.right])).toEqual([["Vrainom awa", 1], ["Vrainom ben", 0]]);
  }, 60_000);
  it("un geste interdit est refusé avec une phrase, et rien ne bouge", async () => {
    const id = await open("awa", "classement-des-egos"), v = await view("awa", id); await expect(U.choose(u.awa!, id, 1, { defi: 7 }, now())).rejects.toMatchObject({ status: 409 });
    const m = await open("awa", "match-3-contre-3"), w = (await view("awa", m)).world as TroisView; if (w.role === "porteur") await expect(U.choose(u.awa!, m, 1, { shoot: true }, now())).rejects.toThrow(/toucher le ballon/);
    expect(await db.matchTurn.count({ where: { matchId: { in: [id, m] } } })).toBe(0); expect(v.turn).toBe(1);
    await expect(view("ben", id)).rejects.toMatchObject({ status: 404 });
  });
});
