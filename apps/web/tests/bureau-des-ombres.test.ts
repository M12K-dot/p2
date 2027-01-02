/** Le Bureau des Ombres : chaque mode joué par le vrai service, gagné, perdu, quitté puis repris, à deux et en classe. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, ombres, type generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { PLAYERS } from "./bureau-joueur";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { bureauEn, bureauFr } from "@/i18n/bureau-des-ombres";
import { complete, fresh } from "@/components/univers/bureau-des-ombres/carnet";
import { outgoing } from "@/components/univers/bureau-des-ombres/choix";
import { hud, narrate } from "@/components/univers/bureau-des-ombres/recit";
import { VIEW } from "@/components/univers/bureau-des-ombres/art";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const F = ombres.BUREAU, MODES = Object.keys(ombres.BUREAU_ENGINES).map((k) => k.split("/")[1]!), TEAMS = MODES.filter((m) => ENGINES[`${F}/${m}`]!.teams), ALONE = MODES.filter((m) => ENGINES[`${F}/${m}`]!.seats.min === 1);
let db: PrismaClient, clock = Date.now(), klass = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), boss = () => ({ id: u.prof!, roles: ["TEACHER"], schoolIds: [] }) as never;

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db); await publishUnivers(db, F);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `ombre.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "ombre@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  klass = (await db.class.create({ data: { name: "CM2 a", teacherId: u.prof, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false, lang: "fr" | "en" = "fr") => (await U.matchView(u[who]!, id, { now: now(), open, lang }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Tout ce que la page écrit d'une vue : aucun trou, aucun « undefined ». */
function reads(v: V) {
  for (const b of [bureauFr, bureauEn]) { const said = [...hud(v, b), ...v.log.flatMap((l) => narrate(v, l.events, b))]; for (const x of said) expect(x).not.toMatch(/undefined|NaN|\[object/); }
}
/** De rares questions n'ont pas de mauvaise réponse connue de l'outil d'essai : on répond alors juste. */
async function reply(who: string, id: string, good: boolean): Promise<{ a: unknown; good: boolean }> {
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
  try { return { a: answerTo(q.generator, q.seed, q.difficulty, good), good }; } catch { return { a: answerTo(q.generator, q.seed, q.difficulty, true), good: true }; }
}
async function turn(who: string, id: string, good: boolean, choice?: unknown): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { const c = choice ?? PLAYERS[v.mode]!(v); const d = { ...fresh(v), ...(c as object) }; expect(complete(v, d)).toBe(true); await U.choose(u[who]!, id, v.turn, outgoing(d), tick()); v = await view(who, id); }
  if (v.step === "answer") { const said = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, said.a, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(said.good); v = await view(who, id); }
  reads(v); return v;
}
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: object } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...o.config } }, now());
async function play(who: string, id: string, good: (i: number) => boolean): Promise<V> { let v = await view(who, id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good(i)); if (v.step === "out" || v.step === "wait") { tick(200); await U.sync(id, now()); v = await view(who, id); } } return v; }

it("fiches : quinze modes, noms dans les deux langues, textes et dessins pour chaque mode construit", async () => {
  const p = await cat.portals(u.awa!); expect(p.map((x) => [x.code, x.modes])).toEqual([[F, MODES.length]]);
  expect((await cat.portals(u.awa!, "en"))[0]!.name).toBe("The Bureau of Shadows");
  expect(await db.playMode.count({ where: { universe: { code: F }, nameEn: null } })).toBe(0);
  const fold = (o: unknown): unknown => (typeof o === "function" ? "f" : Array.isArray(o) ? o.map(fold) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).sort().map(([k, x]) => [k, fold(x)])) : typeof o);
  expect(fold(bureauEn)).toEqual(fold(bureauFr));
  for (const m of MODES) { expect(bureauFr.modes[m], m).toBeTruthy(); expect(VIEW[m], m).toContain("<svg"); for (const x of ENGINES[`${F}/${m}`]!.variants) expect(bureauFr.variants[x], x).toBeTruthy(); }
});

describe.each(MODES)("%s", (mode) => {
  it("seul : se joue jusqu'au bout, se gagne, paie une fois", async () => {
    let v: V | null = null, id = "";
    for (let k = 0; k < 8 && !v?.end?.mine; k++) { tick(7200); id = await open("dia", mode); v = await play("dia", id, () => true); expect(v.status).toBe("FINISHED"); }
    expect(v!.end!.mine).toBe(true); expect(v!.end!.stars).toBeGreaterThan(0); expect(v!.end!.review.length).toBeGreaterThan(0); expect(bureauFr.end.reasons[v!.end!.reason], v!.end!.reason).toBeTruthy();
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }); expect(p.items).toContain(mode);
    await view("dia", id); await U.sync(id, tick(999));
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { in: (await db.matchSeat.findMany({ where: { matchId: id }, select: { id: true } })).map((x) => `match:${x.id}`) } } })).toBe(1);
    expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(p.points);
    const used = await db.matchTurn.findMany({ where: { matchId: id, question: { not: { equals: null } } as never } }); expect(used.length).toBeGreaterThan(0);
    expect(await db.exerciseAttempt.count({ where: { contextId: id, studentId: u.dia! } })).toBe(used.length);
  }, 120_000);
  it("se perd en se trompant à chaque fois, et la page dit pourquoi", async () => {
    let lost: V | null = null;
    for (let k = 0; k < 8 && !lost; k++) { tick(7200); const v = await play("eve", await open("eve", mode), () => false); expect(v.status).toBe("FINISHED"); expect(bureauFr.end.reasons[v.end!.reason]).toBeTruthy(); if (!v.end!.mine) lost = v; }
    expect(lost).not.toBeNull(); expect(lost!.end!.xp).toBeGreaterThanOrEqual(0);
  }, 120_000);
  it("se met en pause : la partie attend, à la même manche, avec la même question", async () => {
    const id = await open("cid", mode); let v = await view("cid", id);
    await U.choose(u.cid!, id, v.turn, PLAYERS[mode]!(v), tick()); v = await view("cid", id); const was = JSON.stringify([v.turn, v.step, v.question, v.world]);
    tick(86_400); const back = await view("cid", id, true); expect(JSON.stringify([back.turn, back.step, back.question, back.world])).toBe(was);
    expect((await cat.universeHub(u.cid!, F, now())).live.some((m) => m.id === id)).toBe(true);
    v = await turn("cid", id, true); expect(v.turn).toBeGreaterThan(back.turn); await U.leaveMatch(u.cid!, id, tick()); expect((await view("cid", id)).status).toBe("CANCELLED");
  }, 60_000);
  it("à deux élèves : la manche attend les deux, l'absent est relayé puis reprend sa place, la partie finit", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90, short: false } }), code = (await view("awa", id)).code!;
    await U.joinByCode(u.ben!, code, now()); await U.startMatch(u.awa!, id, now());
    const a = await turn("awa", id, false); expect([a.turn, a.step]).toEqual([1, "wait"]);
    const b = await turn("ben", id, true); expect(b.turn).toBe(2);
    for (let i = 0; i < 2; i++) { const x = await turn("awa", id, false); if (x.status !== "PLAYING") break; tick(115); await view("awa", id); }
    if ((await view("awa", id)).status === "PLAYING") { await turn("awa", id, false); const gone = await view("ben", id); if (gone.status === "PLAYING") { expect(gone.relayed).toBe(true); const back = await view("ben", id, true); expect(back.relayed).toBe(false); } }
    for (let i = 0; i < 60; i++) { tick(20); const x = await view("awa", id); if (x.status !== "PLAYING") break; for (const k of ["awa", "ben"]) { const y = await view(k, id); if (y.status === "PLAYING" && (y.step === "choose" || y.step === "answer")) await turn(k, id, i % 3 !== 0); } tick(115); await U.sync(id, now()); }
    expect([(await view("awa", id)).status, (await view("ben", id)).status]).toEqual(["FINISHED", "FINISHED"]);
    expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 120_000);
  it("la vue ne montre ni les guerriers, ni les vrais noms, ni la réponse, ni ce que cache l'affaire", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 0, short: false } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
    const v = await view("awa", id); await U.choose(u.awa!, id, v.turn, outgoing(PLAYERS[mode]!(v) as never), now());
    for (const [k, raw] of [["awa", JSON.stringify(await view("awa", id))], ["ben", JSON.stringify(await view("ben", id))]] as const) {
      expect(raw).not.toMatch(/Vrainom|\bombre\.(awa|ben|cid|dia|eve|kim)/i); // un énoncé peut contenir le mot « solution » : ce sont les champs qu'on surveille
      const fields = new Set<string>(); JSON.parse(raw, (key, value: unknown) => { fields.add(key); return value; }); for (const x of ["skill", "expected", "correct", "seed", "studentId", "userId", "bot", "solution", "engine"]) expect(fields.has(x), x).toBe(false); for (const w of ["awa", "ben"]) expect(raw).not.toContain(u[w]!);
      const w = (await view(k, id)).world as Record<string, unknown>; for (const f of ["culprit", "liar", "spy", "den", "lure", "grid", "key", "plain", "last"]) if (f in w && typeof w[f] !== "boolean") expect(w[f]).toBeNull();
      if (mode === "l-infiltre") expect(w.secret === null).toBe(w.mine !== "infiltre");
      if (mode === "le-code-secret") expect((w as unknown as ombres.CodeView).signs.fr.every((x) => !x?.c)).toBe(true);
      if (mode === "le-cas-impossible") expect((w as unknown as ombres.ImpossibleView).clues.every((c) => !c.link)).toBe(true);
      if ("truth" in w && mode !== "le-criminel-cache") expect(w.truth).toBeNull();
      if (mode === "le-criminel-cache") expect(w.truth === null).toBe(w.mine !== "criminel");
      if (mode === "le-tribunal") expect((w as unknown as ombres.TribunalView).pieces.every((p) => p.w === null)).toBe(true);
    }
    expect((await view("ben", id)).question).toBeNull();
    await expect(view("eve", id)).rejects.toMatchObject({ status: 404 });
    for (const bad of [null, 3, "x", { piste: -1 }, { open: 99 }, { say: [9, 9, 9] }, { act: "voler", on: 0 }, { accuse: 99, leg: 5 }]) await expect(U.choose(u.ben!, id, 1, bad, now())).rejects.toBeTruthy();
    expect(await db.matchTurn.count({ where: { matchId: id, studentId: u.ben! } })).toBe(0); await U.leaveMatch(u.awa!, id, tick()); await U.leaveMatch(u.ben!, id, tick());
  }, 60_000);
  it("toutes les variantes se jouent, courtes et longues", async () => {
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) for (const short of [true, false]) { tick(7200); const v = await play("cid", await open("cid", mode, { config: { variant, short } }), (i) => i % 4 !== 3); expect([v.variant, v.status]).toEqual([variant, "FINISHED"]); }
  }, 120_000);
  it("en classe : l'enseignant ouvre, regarde sans jouer, et lit le bilan", async () => {
    const id = await prof.createClassMatch(boss(), { classId: klass, universe: F, mode, basket: {}, config: { seconds: 90, short: true } }, now());
    for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now());
    await expect(U.joinClassMatch(u.dia!, id, now())).rejects.toMatchObject({ status: 404 }); await U.startMatch(u.prof!, id, now());
    const seen = await view("prof", id); expect([seen.step, seen.me, seen.question]).toEqual(["watch", null, null]);
    for (const f of ["culprit", "liar", "truth", "mine", "secret", "spy", "den", "lure", "grid", "plain"]) if (f in (seen.world as object)) expect((seen.world as Record<string, unknown>)[f] ?? []).toEqual([]);
    await turn("awa", id, true); await turn("ben", id, true); reads(await view("prof", id));
    expect((await prof.matchReport(boss(), id)).players.map((p) => p.name)).toEqual(["Vrainom awa", "Vrainom ben"]); await prof.cancelMatch(boss(), id);
  }, 60_000);
});

it("classe contre classe : les modes à deux agences séparent les équipes", async () => {
  expect(TEAMS.length).toBeGreaterThan(0);
  for (const mode of TEAMS) { const id = await open("awa", mode, { access: "CODE" }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); expect((await view("awa", id)).seats.map((s) => s.team).sort()).toEqual([0, 1]); await U.leaveMatch(u.awa!, id, tick()); await U.leaveMatch(u.ben!, id, tick()); }
});
it("le Cas impossible résolu laisse un sceau au casier, une seule fois", async () => {
  const items = async () => (await db.universeProgress.findFirst({ where: { studentId: u.eve!, universe: { code: F } } }))?.items ?? [];
  expect(await items()).not.toContain("le-cas-impossible"); for (let i = 0; i < 2; i++) { tick(7200); const v = await play("eve", await open("eve", "le-cas-impossible"), () => true); expect(v.end?.mine).toBe(true); }
  expect((await items()).filter((x) => /^cas-\d+-[0-3]$/.test(x))).toHaveLength(1);
});
it("les phrases et les rapports suivent l'ordre des moteurs", () => {
  for (const b of [bureauFr, bureauEn]) { expect(b.suite.lines).toHaveLength(ombres.PHRASES); expect(new Set(b.suite.lines).size).toBe(ombres.PHRASES); for (let s = 0; s < 6; s++) for (let k = 0; k < 6; k++) for (let who = 0; who < 12; who++) expect(b.suite.line(s, k, { who, place: who % 6, loot: (who + k) % 6 })).not.toMatch(/undefined|de le |de les |(^|\s)à le |de Ilse|de Oriane|de Edwige/); }
});
it("Le Faux coupable : chaque ligne fausse du moteur est bien la ligne fausse du texte", () => {
  const mark = [["Le vent", "The wind"], ["Sur deux personnes", "Of two people"], ["Personne n'a vérifié", "Nobody checked"], ["Pour voler", "To steal"], ["Un soir de mai", "One evening in May"], ["On raconte", "People say"], ["Un voisin tient", "A neighbour heard"], ["Neuf personnes", "Nine people"], ["Ce témoin s'est trompé", "This witness once"], ["Quand", "When"], ["a éternué", "sneezed"], ["Le nombre de vols", "The number of thefts"], ["Une personne du club", "Someone from the club"], ["Toutes les personnes pressées", "Everyone in a hurry"], ["Depuis l'arrivée", "Since"], ["Nous avons douze pages", "We have twelve pages"], ["Le journal du soir", "The evening paper"], ["Une personne coupable refuserait", "A guilty person would"]], kinds = [0, 4, 3, 2, 1, 3, 3, 4, 1, 2, 0, 4, 1, 2, 0, 4, 3, 2];
  let n = 0;
  for (let s = 0; s < 6; s++) for (let k = 0; k < 6; k++) { const bad = ombres.FLAWS[s]![k]!; [bureauFr, bureauEn].forEach((b, l) => { const text = b.suite.line(s, k, { who: 3, place: 1, loot: 2 }), at = mark.findIndex((m) => text.includes(m[l]!) && !/^Quand même/.test(text)); expect([s, k, bad === null ? -1 : bad]).toEqual([s, k, at < 0 ? -1 : kinds[at]]); }); if (bad !== null) n++; }
  expect(n).toBe(18);
});
it("élève anglophone : noms et questions en anglais", async () => {
  const id = await U.createMatch(u.kim!, { universe: F, mode: ALONE[0]!, access: "SOLO", basket: {}, config: { short: true } }, now(), "en"), v = await view("kim", id, false, "en");
  expect(v.modeName).toBe(ombres.BUREAU_EN[`${F}/${ALONE[0]}`]);
});
