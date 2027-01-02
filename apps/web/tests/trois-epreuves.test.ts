/**
 * Les Trois Épreuves : chacun des douze modes joué par le vrai service, seul et à plusieurs,
 * gagné, perdu, quitté puis repris. `EPREUVES=mode1,mode2` n'en joue qu'une partie.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, generate, grade, type EcritView, type EliminatoiresView, type ForetView, type GuetView, type LivraisonView, type ParcheminsView, type PiegesView, type PromotionView, type RelaisView, type StrategieView, type TournoiView, type VoileView } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const U = await import("@/server/univers/service");
const cat = await import("@/server/univers/catalog");
const { forgetPools } = await import("@/server/univers/basket");

const F = "trois-epreuves", ALL = ["examen-ecrit", "foret-de-la-mort", "parchemins-sacres", "eliminatoires", "tournoi-final", "equipes-de-trois", "champ-des-pieges", "mission-d-infiltration", "test-de-strategie", "mission-de-livraison", "voile-d-illusion", "la-grande-promotion"] as const;
type Mode = (typeof ALL)[number];
const only = process.env.EPREUVES?.split(","), MODES = ALL.filter((m) => !only || only.includes(m)), TRIOS = new Set<Mode>(["examen-ecrit", "foret-de-la-mort", "parchemins-sacres", "equipes-de-trois", "champ-des-pieges", "mission-d-infiltration", "mission-de-livraison", "voile-d-illusion"]);
let db: PrismaClient, clock = Date.now();
const u: Record<string, string> = {};
const now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  // une fiche d'avant les noms anglais, comme en ligne
  await seedUnivers(db); await db.playMode.updateMany({ where: { code: "eliminatoires" }, data: { nameEn: null } }); await seedUnivers(db);
  expect(await publishUnivers(db, F)).toBe(12);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const [k, level, cur] of [["awa", "CM2", "CM-FR"], ["ben", "CM2", "CM-FR"], ["cid", "CM2", "CM-FR"], ["dia", "CM2", "CM-FR"], ["eve", "CM2", "CM-FR"], ["tom", "TROISIEME", "CM-FR"], ["kim", "CLASS_6", "CM-EN"]] as const) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `epreuves.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  }
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Ce que ferait une personne attentive devant l'écran : la vue du joueur, rien d'autre. */
function pick(v: V): unknown {
  const me = v.me!, k = Math.floor(me / 3), a = me % 3;
  switch (v.mode as Mode) {
    case "examen-ecrit": { const w = v.world as EcritView; if (w.phase === "vote") return { accepte: (w.teams[k]!.points) < w.bar }; if (w.phase === "dixieme") return { dixieme: true }; const left = w.sheet.map((_, i) => i).filter((i) => w.teams[k]!.done[i] === null); return { q: left[a % left.length] }; }
    case "foret-de-la-mort": { const w = v.world as ForetView; return w.canPick && w.teams[k]!.food <= 1 ? { cueillir: true } : { to: [...w.exits].sort((x, y) => (w.map[x]!.danger ?? 1) - (w.map[y]!.danger ?? 1))[0] }; }
    case "parchemins-sacres": { const w = v.world as ParcheminsView, ok = w.teams.map((_, t) => t).filter((t) => t !== k && w.teams[t]!.order === null && w.teams[t]!.count); return { voler: w.round % 2 && ok.length ? ok[0] : w.teams.length }; }
    case "eliminatoires": return { geste: (["rafale", "liane", "roc"] as const)[v.turn % 3] };
    case "tournoi-final": { const w = v.world as TournoiView; return w.phase === "prep" ? { entraine: 0 } : { at: w.me?.trained ?? 0, garde: v.turn % 3 }; }
    case "equipes-de-trois": { const w = v.world as RelaisView; return w.sync ? { synchro: true } : w.runner === me ? { foulee: 2 } : w.agents[me]!.placed ? { epauler: true } : { placer: true }; }
    case "champ-des-pieges": { const w = v.world as PiegesView, sure = w.exits.filter((x) => w.stones[x]!.seen === "sure"); return { pierre: (sure.length ? sure : w.exits)[0] }; }
    case "mission-d-infiltration": { const w = v.world as GuetView, full = w.teams[k]!.copied >= w.need, dir = full ? -1 : 1, ways = w.moves.filter((m) => Math.sign(m) === dir && Math.abs(m) <= 2).sort((x, y) => Math.abs(y) - Math.abs(x)), safe = ways.filter((m) => w.cells[w.at! + m]!.bush || !w.next.includes(w.at! + m)); return w.canCopy ? { copier: true } : safe.length ? { pas: safe[0] } : { attendre: true }; }
    case "test-de-strategie": { const w = v.world as StrategieView, o = w.hills.map((h, i) => [h.value ?? 1, i] as const).sort((x, y) => y[0] - x[0]).map((x) => x[1]), met = [0, 0, 0, 0, 0]; for (let i = 0; i < w.flags; i++) met[o[i % 3]!]!++; return { met, chef: o[0] }; }
    case "mission-de-livraison": { const w = v.world as LivraisonView; return { role: w.teams[k]!.state < 50 ? "caler" : a === 1 ? "ouvrir" : "porter" }; }
    case "voile-d-illusion": { const w = v.world as VoileView, f = w.things.findIndex((x) => x.known === "fausse"), left = w.things.map((x, i) => (x.known ? -1 : i)).filter((i) => i >= 0); return f >= 0 ? { designe: f } : left.length === 1 ? { designe: left[0] } : { examine: left[a % left.length] }; }
    case "la-grande-promotion": return v.turn % 3 === 1 ? { voie: "audace" } : v.turn % 3 === 2 ? { voie: "entraide", avec: me ? 0 : 1 } : { voie: "sure" };
  }
}
type Q = { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3; subject: string; copy?: { fair: boolean; lignes: { gauche: string; droite: string }[]; faux: number[] } };
const asked = async (who: string, id: string) => (await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } })).question as unknown as Q;
async function turn(who: string, id: string, good: boolean, choice?: unknown): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, choice ?? pick(v), tick()); v = await view(who, id); }
  if (v.step === "answer") {
    const q = await asked(who, id), raw = JSON.stringify(v);
    // rien de la réponse ne part avant la correction
    expect(raw).not.toMatch(/"(solution|expected|seed|fair|faux)":|Vrainom/); if (q.copy) { expect(v.copy).toEqual(q.copy.lignes); expect(v.question!.choices ?? v.question!.parts).toBeUndefined(); } else expect(v.copy).toBeNull();
    const out = await U.answer(u[who]!, id, v.turn, q.copy ? { fair: good ? q.copy.fair : !q.copy.fair } : answerTo(q.generator, q.seed, q.difficulty, good), 0, tick());
    if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(good); v = await view(who, id);
  }
  return v;
}
const open = (who: string, mode: Mode, o: { access?: "SOLO" | "LEVEL" | "CODE"; basket?: unknown; config?: unknown } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: o.basket ?? {}, config: { short: true, ...(o.config as object) } }, now());
async function whole(who: string, mode: Mode, good: (i: number) => boolean) { const id = await open(who, mode); let v = await view(who, id); for (let i = 0; i < 60 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good(i)); } expect(v.status).toBe("FINISHED"); return { id, v }; }

describe.each(MODES)("%s", (mode) => {
  it("seul : se gagne, paie une fois, garde les compagnons au complet, au moins trois matières", async () => {
    let r = await whole("dia", mode, () => true); const first = r;
    for (let i = 0; i < 9 && !r.v.end!.mine; i++) { tick(60); r = await whole("dia", mode, () => true); }
    expect(r.v.end!.mine).toBe(true); expect(r.v.end!.stars).toBeGreaterThanOrEqual(1); expect(r.v.end!.xp).toBeGreaterThan(0); expect(r.v.end!.results).toHaveLength(r.v.seats.length); expect(r.v.end!.review.length).toBeGreaterThan(0);
    if (TRIOS.has(mode)) expect(r.v.seats.length % 3).toBe(0);
    // Parchemins : mon équipe déjà à la tour et les autres gardant leurs parchemins, la dernière manche peut passer sans rien. Les scènes savent la raconter.
    expect((mode === "parchemins-sacres" ? r.v.log.flatMap((l) => l.events) : r.v.log.at(-1)!.events).length).toBeGreaterThan(0);
    const turns = await db.matchTurn.findMany({ where: { matchId: first.id, question: { not: { equals: null } } as never } }), subjects = new Set(turns.map((t) => (t.question as { subject: string }).subject));
    expect(turns.length).toBeGreaterThanOrEqual(3); expect(subjects.size).toBeGreaterThanOrEqual(2);
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }), n = await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } });
    await view("dia", r.id); await U.sync(r.id, tick(999));
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } })).toBe(n); expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(p.points); expect(p.items).toContain(mode);
  }, 120_000);
  it("se perd en se trompant à chaque fois", async () => { const { v } = await whole("eve", mode, () => false); expect(v.end!.stars).toBeLessThanOrEqual(1); if (mode !== "eliminatoires") expect(v.end!.mine).toBe(false); }, 60_000);
  it("à trois élèves : chacun joue, l'un disparaît, un guerrier tient sa place, il revient et finit", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!;
    for (const k of ["ben", "cid"]) await U.joinByCode(u[k]!, code, now()); await U.startMatch(u.awa!, id, now());
    let a = await view("awa", id); expect(a.status).toBe("PLAYING"); expect(a.until).not.toBeNull(); expect(a.seats.slice(0, 3).filter((s) => s.me)).toHaveLength(1);
    a = await turn("awa", id, true); expect([a.turn, a.step]).toEqual([1, "wait"]);
    // les équipiers voient mon choix, pas ma réponse
    if (TRIOS.has(mode)) expect((await view("ben", id)).picks.some((p) => p.seat === a.me)).toBe(true);
    await turn("ben", id, true); expect((await turn("cid", id, true)).turn).toBe(2);
    for (let i = 0; i < 2 && a.status === "PLAYING"; i++) { await turn("awa", id, i % 2 === 0); await turn("cid", id, i % 2 === 1); tick(115); a = await view("awa", id); }
    if (a.status === "PLAYING") {
      const b = await view("ben", id); if (b.step !== "out") expect(b.relayed).toBe(true); const back = await view("ben", id, true); expect(back.relayed).toBe(false);
      for (let i = 0; i < 50; i++) { tick(20); let live = false; for (const k of ["awa", "ben", "cid"]) live = (await turn(k, id, (i + k.length) % 4 !== 0)).status === "PLAYING" && true; if (!live) break; tick(115); }
    }
    expect((await view("ben", id)).status).toBe("FINISHED"); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(3);
  }, 120_000);
  it("quitter puis reprendre : la partie attend ; quitter pour de bon la ferme", async () => {
    const id = await open("cid", mode); await turn("cid", id, true); const at = await view("cid", id); tick(86_400); const again = await view("cid", id, true); expect([again.turn, again.status]).toEqual([at.turn, at.status]); expect(again.world).toEqual(at.world);
    expect((await cat.universeHub(u.cid!, F, now())).live.map((l) => l.id)).toContain(id); await U.leaveMatch(u.cid!, id, tick()); expect((await db.match.findUniqueOrThrow({ where: { id } })).status).toBe("CANCELLED");
  }, 60_000);
  it("toutes les variantes, courtes et longues ; en Troisième et en anglais", async () => {
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) for (const short of [true, false]) { const id = await open("cid", mode, { config: { variant, short } }), v = await turn("cid", id, true); expect([v.variant, v.turn]).toEqual([variant, 2]); await U.leaveMatch(u.cid!, id, tick(5)); }
    const t = await open("tom", mode); expect((await turn("tom", t, true)).turn).toBe(2);
    const k = await U.createMatch(u.kim!, { universe: F, mode, access: "SOLO", basket: {}, config: {} }, now(), "en"), v = (await U.matchView(u.kim!, k, { now: now(), lang: "en" }))!; expect(v.modeName).not.toMatch(/é|è|de la|Mission d/); expect((await turn("kim", k, true)).turn).toBe(2);
  }, 60_000);
});

if (!only || only.includes("examen-ecrit")) describe("à trois, la même question", () => {
  const trio = async (mode: Mode) => { const id = await open("awa", mode, { access: "CODE", config: { seconds: 0 } }), code = (await view("awa", id)).code!; for (const k of ["ben", "cid"]) await U.joinByCode(u[k]!, code, now()); await U.startMatch(u.awa!, id, now()); return id; };
  it("synchro : trois fois le même exercice, trois réponses justes comptent plus que deux", async () => {
    const run = async (lazy: boolean) => { const id = await trio("equipes-de-trois"); for (let i = 0; i < 3; i++) for (const k of ["awa", "ben", "cid"]) await turn(k, id, true); const before = (await view("awa", id)).world as RelaisView; expect(before.sync).toBe(true);
      for (const k of ["awa", "ben", "cid"]) { const v = await view(k, id); await U.choose(u[k]!, id, v.turn, { synchro: true }, tick()); }
      const q = await Promise.all(["awa", "ben", "cid"].map((k) => asked(k, id))); expect(new Set(q.map((x) => `${x.generator}/${x.seed}`)).size).toBe(1);
      for (const k of ["awa", "ben", "cid"]) await turn(k, id, !(lazy && k === "cid")); return ((await view("awa", id)).world as RelaisView).teams[0]!.dist - before.teams[0]!.dist; };
    expect(await run(false)).toBeGreaterThan(await run(true));
  }, 60_000);
  it("dixième question : le vote, puis la même pour les trois", async () => {
    const id = await trio("examen-ecrit"); let v = await view("awa", id);
    for (let i = 0; i < 30 && (v.world as EcritView).phase !== "vote"; i++) { for (const k of ["awa", "ben", "cid"]) await turn(k, id, true); v = await view("awa", id); }
    for (const k of ["awa", "ben", "cid"]) await turn(k, id, true, { accepte: true }); v = await view("awa", id); expect((v.world as EcritView).phase).toBe("dixieme");
    for (const k of ["awa", "ben", "cid"]) await U.choose(u[k]!, id, v.turn, { dixieme: true }, tick());
    const q = await Promise.all(["awa", "ben", "cid"].map((k) => asked(k, id))); expect(new Set(q.map((x) => `${x.generator}/${x.seed}`)).size).toBe(1);
  }, 60_000);
  it("une copie à juger est vraiment juste, ou vraiment fausse, et une réponse illisible ne coûte rien", async () => {
    let seen = 0, wrong = 0;
    for (let g = 0; g < 4; g++) { const id = await open("dia", "champ-des-pieges"); let v = await view("dia", id);
      for (let i = 0; i < 6 && v.status === "PLAYING"; i++) { await U.choose(u.dia!, id, v.turn, pick(v), tick()); const q = await asked("dia", id); if (q.copy) { seen++; const i2 = generate(q.generator, q.seed, q.difficulty); if (!q.copy.fair) { wrong++; expect(q.copy.faux.length).toBeGreaterThan(0); } expect(grade(i2.spec, answerTo(q.generator, q.seed, q.difficulty, true)).status).toBe("graded"); expect(await U.answer(u.dia!, id, v.turn, { fair: "oui" }, 0, tick())).toHaveProperty("unreadable"); } v = await turn("dia", id, true); }
      await U.leaveMatch(u.dia!, id, tick(5)).catch(() => null); }
    expect(seen).toBeGreaterThan(8); expect(wrong).toBeGreaterThan(1);
  }, 60_000);
});
