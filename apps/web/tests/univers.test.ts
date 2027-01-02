/** Univers : chaque mode joué par le vrai service, du salon aux récompenses ; coupures, droits, secrets, réglages. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { asUser as asUserOn, type PrismaClient, type Tx } from "@p2/db";
import { ENGINES, type generate, type CampsView, type CibleView, type ClassesView, type InfiltrationView, type MissionView, type DefensesView, type BatailleView, type ElitesView, type ExamenView, type IleView, type ProfesseurView, type SurvivantView, type TraitreView, type TraqueView, type CasiersView, MOVES, TOOLS, worth } from "@p2/pedagogy";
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
const prof = await import("@/server/univers/teacher");
const { forgetPools } = await import("@/server/univers/basket");

const F = "classe-furtive", MODES = ["la-cible", "les-defenses", "classe-contre-classe", "les-deux-camps", "la-mission-secrete", "infiltration", "la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"] as const;
type Mode = (typeof MODES)[number];
let db: PrismaClient, clock = Date.now();
const u: Record<string, string> = {}, klass: Record<string, string> = {};
const asUser = <T>(id: string, f: (tx: Tx) => Promise<T>) => asUserOn(db, id, f);
const now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));
const boss = () => ({ id: u.prof!, roles: ["TEACHER"] as never, schoolIds: [] });

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const reg = async (k: string, level: string, cur = "CM-FR") => {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `univers.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  };
  for (const k of ["awa", "ben", "cid", "dia", "eve"]) await reg(k, "CM2");
  await reg("tom", "TROISIEME"); await reg("kim", "CLASS_6", "CM-EN");
  for (const k of ["prof", "autreprof"]) u[k] = (await registerUser(d, { kind: "TEACHER", email: `${k}@ex.cm`, password: "maths2026t", displayName: k })).userId;
  const role = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  u.admin = (await db.user.create({ data: { username: "chef", passwordHash: "x", roles: { create: { roleId: role.id } } } })).id;
  for (const [k, who] of [["a", ["awa", "ben"]], ["b", ["cid"]]] as const) klass[k] = (await db.class.create({ data: { name: `CM2 ${k}`, teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: who.map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Un choix raisonnable, à partir de la seule vue du joueur : ce que ferait une personne devant l'écran. */
function pick(v: V): unknown {
  const me = v.me!;
  switch (v.mode as Mode) {
    case "la-cible": { const w = v.world as CibleView, ok = w.points.map((p, i) => ({ ...p, i })).filter((p) => !p.broken && !p.locked); return { at: (ok.find((p) => !p.guarded) ?? ok[0]!).i }; }
    case "les-defenses": { const w = v.world as DefensesView; return w.core ? { core: true } : { at: w.shields.map((s, i) => ({ ...s, i })).filter((s) => s.owner === null).sort((a, b) => a.hp - b.hp)[0]!.i }; }
    case "classe-contre-classe": return { act: (v.world as ClassesView).round % 3 ? "attaque" : "protege" };
    case "les-deux-camps": { const w = v.world as CampsView; return w.phase === "camp" ? { camp: 1 } : w.phase === "ombre" && w.round === 1 ? { act: "observer", on: me === 0 ? 1 : 0 } : { act: "peser" }; }
    case "la-mission-secrete": { const w = v.world as MissionView; return w.council ? { pass: true } : { to: w.exits[w.round % w.exits.length]! }; }
    case "infiltration": { const w = v.world as InfiltrationView, goal = w.carrier === null ? w.file! : w.start, from = new Map<number, number>([[w.at!, -1]]), q = [w.at!]; for (const x of q) for (const d of w.doors) { const y = d.a === x ? d.b : d.b === x ? d.a : -1; if (y >= 0 && !from.has(y)) { from.set(y, x); q.push(y); } } if (goal === w.at) return { to: w.exits[0]! }; let to = goal; while (from.get(to) !== w.at && from.get(to) !== undefined && from.get(to) !== -1) to = from.get(to)!; const hot = w.guards.some((g) => g.next === to || g.at === to); return hot && w.decoys ? { decoy: w.guards.findIndex((g) => g.next === to || g.at === to) } : hot && w.alert ? { hide: true } : { to }; }
    case "la-traque": { const w = v.world as TraqueView, near = w.zone.filter((x) => w.near.includes(x)); return w.zone.length <= 4 && near.length ? { net: near[w.round % near.length]! } : w.zone.length > 4 && w.round % 3 === 0 ? { listen: true } : { go: near[0] ?? w.near[1 + (w.round % (w.near.length - 1))]! }; }
    case "protection-du-professeur": { const w = v.world as ProfesseurView, f = [...w.foes].sort((a, b) => a.far - b.far)[0], free = w.lanes.findIndex((l) => !l.bar); return f ? { at: f.lane } : free >= 0 ? { bar: free } : w.agents[me]!.aim ? { rest: true } : { aim: true }; }
    case "operation-ile": { const w = v.world as IleView, leg = w.legs[w.at]!, best = TOOLS.indexOf(leg.fits[0]!); return w.packing ? { pack: TOOLS.indexOf(w.legs[me % w.legs.length]!.fits[0]!) } : w.bag.includes(leg.fits[0]!) ? { tool: best } : { path: w.round % 2 }; }
    case "examen-impossible": { const w = v.world as ExamenView, k = w.agents[me]!.knows, raw = w.parts.map((p, i) => ({ ...p, i })).filter((p) => p.cells < w.cells), left = w.parts.findIndex((p) => !p.full); return k !== null && raw.some((p) => p.i === k) ? { part: k } : raw.length ? { part: raw.sort((a, b) => a.cells - b.cells)[0]!.i } : left >= 0 ? { part: left } : { help: me ? 0 : 1 }; }
    case "eleve-traitre": { const w = v.world as TraitreView; return w.vote ? { blank: true } : { at: (w.round + me) % 3, ...(w.traitor && !w.agents[me]!.caught ? { sab: true } : {}) }; }
    case "dernier-survivant": { const w = v.world as SurvivantView; return w.agents[me]!.out === null ? { risk: w.round === 2 && !w.agents[me]!.coat ? 2 : 1 } : { aid: w.agents.findIndex((a) => a.out === null) }; }
    case "conseil-des-elites": { const w = v.world as ElitesView, m = w.me!, code = w.champions[m.at]!.code; return { play: [...MOVES].filter((x) => code !== "miroir" || x !== m.last).sort((a, b) => worth(b, m.stance ?? "elan", m.set) - worth(a, m.stance ?? "elan", m.set))[0]! }; }
    case "vol-des-notes": { const w = v.world as CasiersView, prey = w.rivals.filter((i) => !w.poorest.includes(i) && w.last !== i).flatMap((i) => w.agents[i]!.notes.map((n) => ({ from: i, note: n.id, value: n.value ?? 0 }))).sort((a, b) => b.value - a.value)[0]; return prey ? { from: prey.from, note: prey.note } : { lock: w.agents[me]!.notes.find((n) => !n.locked)!.id }; }
    case "bataille-generale": { const w = v.world as BatailleView; return { at: (w.round + me) % 5, act: w.round % 4 === 3 ? "tenir" : "pousser" }; }
  }
}
async function reply(who: string, id: string, good: boolean): Promise<unknown> {
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
  return answerTo(q.generator, q.seed, q.difficulty, good);
}
/** Une manche complète d'un joueur : regarder, choisir, répondre. */
async function turn(who: string, id: string, good: boolean, choice?: unknown): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, choice ?? pick(v), tick()); v = await view(who, id); }
  if (v.step === "answer") { const out = await U.answer(u[who]!, id, v.turn, await reply(who, id, good), 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(good); v = await view(who, id); }
  return v;
}
const open = (who: string, mode: Mode, o: { access?: "SOLO" | "LEVEL" | "CODE"; basket?: unknown; config?: unknown } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: o.basket ?? {}, config: { short: true, ...(o.config as object) } }, now());

describe("ouverture", () => {
  it("fermé tant que l'administration ne l'ouvre pas ; un mode sans moteur ne s'ouvre jamais", async () => {
    await expect(open("awa", "la-cible")).rejects.toMatchObject({ status: 404 });
    expect(await cat.portals(u.awa!)).toEqual([]);
    const all = await cat.adminUniverses(), f = all.find((x) => x.code === F)!;
    expect(all).toHaveLength(15); expect(all.flatMap((x) => x.modes)).toHaveLength(225); expect(f.built).toBe(15);
    // les 225 modes ont maintenant leur moteur : une fiche sans moteur, posée ici, reste impossible à ouvrir
    expect(all.flatMap((x) => x.modes).filter((m) => !m.built)).toEqual([]);
    const vide = await db.playMode.create({ data: { universeId: f.id, code: "mode-sans-moteur", name: "Mode sans moteur", families: [], rule: "Aucune.", order: 99 } });
    await expect(cat.setModeStatus(u.admin!, vide.id, true)).rejects.toMatchObject({ status: 409 });
    await db.playMode.delete({ where: { id: vide.id } });
    await expect(cat.setUniverseStatus(u.admin!, f.id, true)).rejects.toMatchObject({ status: 409 });
    expect(await publishUnivers(db, F)).toBe(15);
    expect((await cat.portals(u.awa!)).map((p) => [p.code, p.modes])).toEqual([[F, 15]]);
    // relancer le remplissage ne touche à rien
    expect(await seedUnivers(db)).toEqual({ universes: 0, modes: 0 });
  });
  it("le panier montre les vraies matières de la classe, et refuse un choix vide", async () => {
    const c = await cat.choicesFor(u.awa!); expect(c.length).toBeGreaterThanOrEqual(8); expect(c.every((s) => s.chapters.length && s.name)).toBe(true);
    await expect(open("awa", "la-cible", { basket: { subjects: ["CHIMIE_IMAGINAIRE"] } })).rejects.toMatchObject({ status: 404 });
    await expect(open("awa", "la-cible", { config: { variant: "pirate" } })).rejects.toMatchObject({ status: 422 });
  });
});

describe("une réponse ratée ne fait rien avancer", () => {
  it("deux élèves : celui qui réussit touche, celui qui rate ne fait rien ; tous deux ratent, rien ne baisse", async () => {
    const id = await open("awa", "la-cible", { access: "CODE", config: { seconds: 90 } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
    const hp = (v: V) => (v.world as CibleView).hp, full = hp(await view("awa", id));
    await turn("awa", id, false); let v = await turn("ben", id, false);
    expect(v.turn).toBe(2); expect(hp(v)).toBe(full); expect(v.log.at(-1)!.events.map((e) => e.k)).toContain("retenue"); expect(v.log.at(-1)!.events.map((e) => e.k)).not.toContain("touche");
    await turn("awa", id, true); v = await turn("ben", id, false);
    const [a, b] = [(await view("awa", id)).me!, v.me!], hits = v.log.at(-1)!.events.filter((e) => e.k === "touche").map((e) => e.s);
    expect(hits).toContain(a); expect(hits).not.toContain(b); expect(hp(v)).toBeLessThan(full); expect(v.log.at(-1)!.events.map((e) => e.k)).not.toContain("retenue");
  }, 60_000);
});

describe.each(MODES)("%s", (mode) => {
  it("seul : se lance, avance, se termine, paie une fois, avec au moins trois matières", async () => {
    // parfaites et courtes, les deux premières peuvent finir en deux ou trois manches : trop peu pour voir trois matières ;
    // un examen court se perd parfois malgré un élève parfait, quand une partie reste blanche
    const id = await open("dia", mode, { config: { short: !["la-cible", "les-defenses", "examen-impossible"].includes(mode) } }), before = (await db.universeProgress.findFirst({ where: { studentId: u.dia! } }))?.points ?? 0;
    let v = await view("dia", id); expect(v.status).toBe("PLAYING"); expect(v.until).toBeNull(); expect(v.seats.length).toBeGreaterThanOrEqual(["infiltration", "conseil-des-elites"].includes(mode) ? 1 : 4);
    for (let i = 0; i < 60 && v.status === "PLAYING"; i++) { tick(30); v = await turn("dia", id, true); }
    expect(v.status).toBe("FINISHED"); expect(v.end!.results).toHaveLength(v.seats.length); expect(v.end!.review.length).toBeGreaterThan(0); expect(v.end!.xp).toBeGreaterThan(0);
    if (["la-cible", "les-defenses", "infiltration", "protection-du-professeur", "operation-ile", "examen-impossible", "conseil-des-elites"].includes(mode)) expect(v.end!.won).toBe(true);
    const turns = await db.matchTurn.findMany({ where: { matchId: id, question: { not: { equals: null } } as never } }), subjects = new Set(turns.map((t) => (t.question as { subject: string }).subject));
    // un mur peut tomber en deux manches : autant de matières que de manches, jusqu'à trois
    // et qui reste dans sa partie, jette son filet aux mêmes rues ou ne prend que les plus grosses notes, en voit moins : c'est son choix
    expect(turns.length).toBeGreaterThanOrEqual(2); expect(subjects.size).toBeGreaterThanOrEqual(Math.min(mode === "la-traque" ? 1 : ["examen-impossible", "vol-des-notes"].includes(mode) ? 2 : 3, turns.length));
    // dans La Traque, rester sur la même rue jusqu'au bout arrive environ une fois sur 200 : c'est la carte qui doit offrir trois matières
    if (mode === "la-traque") expect(new Set((v.world as TraqueView).places.map((p) => p.subject)).size).toBeGreaterThanOrEqual(3);
    const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } }); expect(p.points).toBe(before + v.end!.merit.gained);
    await view("dia", id); await U.sync(id, tick(999));
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } })).toBe(MODES.indexOf(mode) + 1);
    expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(p.points);
    expect(await db.exerciseAttempt.count({ where: { contextId: id, studentId: u.dia! } })).toBe(turns.length);
  }, 60_000);
  it("se perd en se trompant à chaque fois", async () => {
    const id = await open("eve", mode); let v = await view("eve", id);
    for (let i = 0; i < 60 && v.status === "PLAYING"; i++) { tick(30); v = await turn("eve", id, false); }
    expect(v.status).toBe("FINISHED");
    // personne ne gagne à sa place : ses coéquipiers n'avancent qu'avec lui
    expect(v.end!.mine).toBe(false); expect(v.end!.stars).toBeLessThan(2);
    if (mode === "la-cible") { const w = v.world as CibleView; expect(w.hp).toBe(w.max); expect(w.points.every((x) => x.hp === x.max)).toBe(true); }
    if (mode === "les-defenses") expect((v.world as DefensesView).shields.every((x) => x.hp === x.max)).toBe(true);
    if (mode === "classe-contre-classe") expect((v.world as ClassesView).sides[v.seats[v.me!]!.team]!.flags).toBe(0);
    if (mode === "examen-impossible") expect((v.world as ExamenView).note).toBe(0); if (mode === "la-traque") expect((v.world as TraqueView).wheels).toBe(0); if (mode === "eleve-traitre" && !(v.world as TraitreView).traitor) expect((v.world as TraitreView).total).toBe(0);
    if (mode === "conseil-des-elites") expect((v.world as ElitesView).climbs[v.me!]!.points).toBe(0); if (mode === "bataille-generale") expect((v.world as BatailleView).held[v.seats[v.me!]!.team]).toBe(0);
    if (v.end!.mine) expect(v.end!.stars).toBeLessThan(3);
  }, 60_000);
  it("à deux élèves : même partie, manche fermée quand les deux ont répondu, coupure puis retour", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!;
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect(await U.joinByCode(u.ben!, code.toLowerCase(), now())).toBe(id); expect(await U.joinByCode(u.ben!, code, now())).toBe(id);
    await expect(U.startMatch(u.ben!, id, now())).rejects.toMatchObject({ status: 403 });
    await U.startMatch(u.awa!, id, now());
    let a = await view("awa", id); expect(a.status).toBe("PLAYING"); expect(a.until).not.toBeNull(); expect(a.code).toBeNull();
    a = await turn("awa", id, true); expect(a.turn).toBe(1); expect(a.step).toBe("wait");
    const b = await turn("ben", id, true); expect(b.turn).toBe(2); expect(b.log.at(-1)!.turn).toBe(1);
    // rien n'a bougé : la lecture suivante ne renvoie rien
    expect(await U.matchView(u.ben!, id, { since: b.version, now: now() })).toBeNull();
    // ben disparaît : deux manches sans lui, puis un guerrier tient sa place, sans qu'awa le voie
    let last = await view("awa", id);
    for (let i = 0; i < 2 && last.status === "PLAYING"; i++) { await turn("awa", id, mode !== "la-cible"); tick(115); last = await view("awa", id); if (last.status === "PLAYING") expect(last.turn).toBe(3 + i); }
    if (last.status !== "PLAYING") return; // un mur peut tomber tôt
    last = await turn("awa", id, true); if (last.status !== "PLAYING") return; expect(last.turn).toBe(5);
    expect((await view("ben", id)).relayed).toBe(true);
    const back = await view("ben", id, true); expect(back.relayed).toBe(false); expect(back.status).toBe("PLAYING");
    // les deux finissent
    for (let i = 0; i < 40; i++) { tick(20); const x = await turn("awa", id, i % 3 !== 0); if (x.status !== "PLAYING") break; const y = await turn("ben", id, true); if (y.status !== "PLAYING") break; }
    const [x, y] = [await view("awa", id), await view("ben", id)]; expect([x.status, y.status]).toEqual(["FINISHED", "FINISHED"]);
    expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 90_000);
  it("toutes les variantes se jouent, courtes et longues", async () => {
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) { const id = await open("cid", mode, { config: { variant, short: false } }); const v = await turn("cid", id, true); expect(v.variant).toBe(variant); expect(v.turn).toBe(2); await U.leaveMatch(u.cid!, id, tick()); }
  }, 60_000);
});

describe("droits et secrets", () => {
  let id: string;
  beforeAll(async () => { tick(7200); id = await open("awa", "les-deux-camps", { access: "CODE", config: { seconds: 0 } }); const c = (await view("awa", id)).code!; await U.joinByCode(u.ben!, c, now()); await U.startMatch(u.awa!, id, now()); });
  it("un élève hors de la partie ne la voit pas, n'y joue pas, n'en lit rien en base", async () => {
    for (const f of [() => view("eve", id), () => U.choose(u.eve!, id, 1, { camp: 0 }, now()), () => U.answer(u.eve!, id, 1, "1", 0, now()), () => U.leaveMatch(u.eve!, id, now()), () => U.switchTeam(u.eve!, id), () => U.signal(u.eve!, id, 1, 0), () => U.startMatch(u.eve!, id, now()), () => U.joinLevelMatch(u.eve!, id, now()), () => U.joinClassMatch(u.eve!, id, now())]) await expect(f()).rejects.toMatchObject({ status: 404 });
    await U.choose(u.awa!, id, 1, { camp: 0 }, now());
    expect(await asUser(u.eve!, (tx) => tx.match.count({ where: { id } }))).toBe(0);
    expect(await asUser(u.eve!, (tx) => tx.matchSeat.count({ where: { matchId: id } }))).toBe(0);
    for (const k of ["awa", "ben", "eve", "prof"]) expect(await asUser(u[k]!, (tx) => tx.matchState.count())).toBe(0);
    // le partenaire voit la partie, jamais le coup caché de l'autre
    expect(await asUser(u.ben!, (tx) => tx.matchTurn.count({ where: { matchId: id } }))).toBe(0);
    expect(await asUser(u.awa!, (tx) => tx.matchTurn.count({ where: { matchId: id } }))).toBe(1);
    await expect(asUser(u.awa!, (tx) => tx.matchSeat.updateMany({ where: { matchId: id }, data: { score: 999 } })).then((r) => { if (r.count) throw new Error("écrit"); throw new Error("rien"); })).rejects.toThrow(/rien|denied|policy/);
  });
  it("la vue ne trahit ni les camps, ni les guerriers, ni les vrais noms, ni la réponse", async () => {
    await U.choose(u.ben!, id, 1, { camp: 1 }, now());
    await U.choose(u.awa!, id, 2, { act: "peser" }, now());
    const v = await view("awa", id), raw = JSON.stringify(v), w = v.world as CampsView;
    expect(raw).not.toMatch(/Vrainom|univers\.|"skill"|"expected"|"seed"|studentId|"bot"/i); for (const k of ["awa", "ben"]) expect(raw).not.toContain(u[k]!);
    expect(w.agents.map((a) => a.camp).filter((c) => c !== null)).toHaveLength(1);
    expect(v.question).not.toBeNull(); expect(raw).not.toMatch(/"solution":/);
    const pub = await view("ben", id); expect(pub.question).toBeNull(); expect(pub.picks).toEqual([]);
  });
  it("double envoi, manche passée, choix interdit : refusés sans rien changer", async () => {
    await expect(U.choose(u.awa!, id, 2, { act: "peser" }, now())).rejects.toMatchObject({ status: 409 });
    const good = await reply("awa", id, true), n = await db.exerciseAttempt.count({ where: { contextId: id } });
    const both = await Promise.allSettled([U.answer(u.awa!, id, 2, good, 0, now()), U.answer(u.awa!, id, 2, good, 0, now())]);
    expect(both.filter((x) => x.status === "fulfilled")).toHaveLength(1); expect(await db.exerciseAttempt.count({ where: { contextId: id } })).toBe(n + 1);
    await expect(U.choose(u.ben!, id, 1, { act: "peser" }, now())).rejects.toMatchObject({ status: 409 });
    const me = (await view("ben", id)).me!; await expect(U.choose(u.ben!, id, 2, { act: "observer", on: me }, now())).rejects.toMatchObject({ status: 409 });
    for (const bad of [null, 3, { act: "voler" }, { act: "rallier", on: -1 }, { act: "rallier", on: "x" }]) await expect(U.choose(u.ben!, id, 2, bad, now())).rejects.toBeTruthy();
    expect(await db.matchTurn.count({ where: { matchId: id, studentId: u.ben!, turn: 2 } })).toBe(0);
  });
  it("signaux : deux par manche, un inconnu est refusé", async () => {
    for (let i = 0; i < 4; i++) await U.signal(u.ben!, id, 2, i); expect((await view("awa", id)).signals).toHaveLength(2);
    await expect(U.signal(u.ben!, id, 2, 99)).rejects.toMatchObject({ status: 422 });
  });
  it("codes : les essais au hasard sont coupés ; un parent ou un enseignant ne joue pas", async () => {
    let stop = 0; for (let i = 0; i < 15 && !stop; i++) await U.joinByCode(u.eve!, "AAAAAA", now()).catch((e) => { if (e.status === 429) stop = i; else expect(e.status).toBe(404); });
    expect(stop).toBeGreaterThan(0);
    await expect(open("prof", "la-cible")).rejects.toMatchObject({ status: 403 });
    await expect(view("awa", randomUUID())).rejects.toMatchObject({ status: 404 });
  });
});

describe("salons", () => {
  it("même niveau : on se retrouve, un autre niveau n'entre pas, l'attente finie la partie part complète", async () => {
    const id = await open("awa", "la-cible", { access: "LEVEL" }); expect(await open("ben", "la-cible", { access: "LEVEL" })).toBe(id);
    expect((await cat.universeHub(u.cid!, F, now())).waiting.map((w) => w.id)).toContain(id); expect((await cat.universeHub(u.tom!, F, now())).waiting).toEqual([]);
    await expect(U.joinLevelMatch(u.tom!, id, now())).rejects.toMatchObject({ status: 404 }); await U.joinLevelMatch(u.cid!, id, now());
    expect(await open("tom", "la-cible", { access: "LEVEL" })).not.toBe(id);
    tick(41); const v = await view("cid", id); expect(v.status).toBe("PLAYING"); expect(v.seats).toHaveLength(4);
    expect((await cat.universeHub(u.awa!, F, now())).live.map((l) => l.id)).toContain(id);
  });
  it("l'hôte s'en va : le suivant tient le salon, puis il ferme", async () => {
    const id = await open("awa", "classe-contre-classe", { access: "CODE" }), code = (await view("awa", id)).code!; await U.joinByCode(u.ben!, code, now());
    const t = (await view("ben", id)).seats.find((s) => s.me)!.team; await U.switchTeam(u.ben!, id); expect((await view("ben", id)).seats.find((s) => s.me)!.team).toBe(1 - t);
    await U.leaveMatch(u.awa!, id, now()); expect((await view("ben", id)).host).toBe(true); await U.leaveMatch(u.ben!, id, now());
    expect((await db.match.findUniqueOrThrow({ where: { id } })).status).toBe("CANCELLED"); await expect(U.joinByCode(u.cid!, code, now())).rejects.toMatchObject({ status: 404 });
  });
  it("quota gratuit épuisé : message, aucune partie ; une seule activité par partie", async () => {
    await db.appSetting.update({ where: { key: "billing.freeDailyActivities" }, data: { value: 0 } });
    const n = await db.match.count(); await expect(open("awa", "infiltration")).rejects.toMatchObject({ status: 402 }); expect(await db.match.count()).toBe(n);
    await db.appSetting.update({ where: { key: "billing.freeDailyActivities" }, data: { value: 1000 } });
  });
  it("sciences réservées à un abonnement : elles sortent du panier", async () => {
    expect((await cat.choicesFor(u.tom!)).map((s) => s.code)).toContain("PCT");
    const before = await db.appSetting.findUnique({ where: { key: "billing.freeBenefits" } });
    await db.appSetting.upsert({ where: { key: "billing.freeBenefits" }, create: { key: "billing.freeBenefits", value: { sciences: false } }, update: { value: { sciences: false } } });
    expect((await cat.choicesFor(u.tom!)).map((s) => s.code)).not.toContain("PCT");
    await expect(open("tom", "la-cible", { basket: { subjects: ["PCT"] } })).rejects.toMatchObject({ status: 404 });
    if (before) await db.appSetting.update({ where: { key: before.key }, data: { value: before.value as never } }); else await db.appSetting.delete({ where: { key: "billing.freeBenefits" } });
  });
  it("élève anglophone : noms, questions et sujets en anglais", async () => {
    const id = await U.createMatch(u.kim!, { universe: F, mode: "la-cible", access: "SOLO", basket: {}, config: {} }, now(), "en"), v = (await U.matchView(u.kim!, id, { now: now(), lang: "en" }))!;
    expect(v.modeName).toBe("The Target"); expect(Object.values(v.subjects).join(" ")).toMatch(/English|Mathematics|Science/);
    expect((await cat.portals(u.kim!, "en"))[0]!.name).toBe("The Stealth Class");
  });
});

describe("enseignant", () => {
  it("ouvre une partie pour sa classe, choisit matières et durée, la lance, lit le bilan ; un autre enseignant n'en voit rien", async () => {
    const list = await prof.classBaskets(boss() as never), c = list.find((x) => x.id === klass.a)!; expect(c.subjects.length).toBeGreaterThanOrEqual(8);
    const three = c.subjects.slice(0, 3).map((s) => s.code), input = { classId: klass.a!, universe: F, mode: "la-cible", basket: { subjects: three, difficulty: 2 as const }, config: { seconds: 90 as const, short: true } };
    await expect(prof.createClassMatch({ ...boss(), id: u.autreprof! } as never, input)).rejects.toBeTruthy();
    const id = await prof.createClassMatch(boss() as never, input, now());
    expect((await cat.universeHub(u.awa!, F, now())).waiting[0]).toMatchObject({ id, kind: "CLASS", className: "CM2 a" }); expect((await cat.universeHub(u.dia!, F, now())).waiting.some((w) => w.id === id)).toBe(false);
    await expect(U.joinClassMatch(u.dia!, id, now())).rejects.toMatchObject({ status: 404 });
    await U.joinClassMatch(u.awa!, id, now()); await U.joinClassMatch(u.ben!, id, now());
    await expect(U.startMatch(u.awa!, id, now())).rejects.toMatchObject({ status: 403 });
    await U.startMatch(u.prof!, id, now());
    const seen = await view("prof", id); expect(seen.step).toBe("watch"); expect(seen.me).toBeNull(); expect(seen.question).toBeNull();
    await turn("awa", id, true); await turn("ben", id, false);
    const r = await prof.matchReport(boss() as never, id);
    expect(r.players.map((p) => [p.name, p.answered, p.right])).toEqual([["Vrainom awa", 1, 1], ["Vrainom ben", 1, 0]]); expect(r.skills.length).toBeGreaterThan(0);
    const used = await db.matchTurn.findMany({ where: { matchId: id } }); expect(used.every((t) => three.includes((t.question as { subject: string }).subject))).toBe(true);
    for (const f of [() => prof.matchReport({ ...boss(), id: u.autreprof! } as never, id), () => prof.cancelMatch({ ...boss(), id: u.autreprof! } as never, id), () => view("autreprof", id)]) await expect(f()).rejects.toMatchObject({ status: 404 });
    await prof.cancelMatch(boss() as never, id); expect((await view("awa", id)).status).toBe("CANCELLED");
    expect(await prof.teacherMatches({ ...boss(), id: u.autreprof! } as never)).toEqual([]);
  }, 60_000);
  it("classe contre classe : deux classes, chacune son camp", async () => {
    const id = await prof.createClassMatch(boss() as never, { classId: klass.a!, rivalClassId: klass.b!, universe: F, mode: "classe-contre-classe", basket: {}, config: { split: "classes", short: true } }, now());
    for (const k of ["awa", "ben", "cid"]) await U.joinClassMatch(u[k]!, id, now());
    const v = await view("awa", id); expect(v.seats.map((s) => s.team)).toEqual([0, 0, 1]); await expect(U.switchTeam(u.awa!, id)).rejects.toMatchObject({ status: 409 });
    await U.startMatch(u.prof!, id, now()); const g = await view("cid", id); expect(g.seats.filter((s) => s.team === 0).length).toBe(g.seats.filter((s) => s.team === 1).length);
  });
  it("une autre classe entre avec le code, dans l'autre camp, même d'un autre niveau", async () => {
    const id = await prof.createClassMatch(boss() as never, { classId: klass.a!, universe: F, mode: "classe-contre-classe", basket: {}, config: { split: "classes" } }, now()), code = (await prof.matchReport(boss() as never, id)).code!;
    await U.joinByCode(u.awa!, code, now()); await U.joinByCode(u.tom!, code, now()); expect((await view("tom", id)).seats.map((s) => s.team)).toEqual([0, 1]);
    await U.startMatch(u.prof!, id, now()); const v = await turn("tom", id, true); expect(v.status).toBe("PLAYING");
    // chacun reçoit une question de sa propre classe
    const q = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u.tom! } }), ch = await db.chapter.findUniqueOrThrow({ where: { id: (q.question as { chapterId: string }).chapterId }, include: { academicLevel: true } }); expect(ch.academicLevel.code).toBe("TROISIEME");
  });
});

describe("administration", () => {
  it("règle un mode sans toucher au code : nouvelle version, bornes tenues, retour possible, parties en cours intactes", async () => {
    const m = (await cat.adminUniverses()).find((x) => x.code === F)!.modes.find((x) => x.code === "la-cible")!, sheet = await cat.adminMode(m.id), rules = Object.fromEntries(sheet.fields.map((f) => [f.key, f.value]));
    expect(sheet.fields.find((f) => f.key === "rounds")).toMatchObject({ value: 8, min: 4, max: 12, whole: true });
    const old = await open("awa", "la-cible", { config: { short: false } }), o = await view("awa", old);
    await expect(cat.saveRules(u.admin!, m.id, { ...rules, rounds: 99 }, sheet.rewards, "")).rejects.toMatchObject({ status: 422 });
    const v = await cat.saveRules(u.admin!, m.id, { ...rules, rounds: 10 }, { base: 20, win: 40, star: 5 }, "plus longue"); expect(v).toBe(2);
    tick(10); const fresh = await view("awa", await open("awa", "la-cible", { config: { short: false } })); expect([o.rounds, (await view("awa", old)).rounds, fresh.rounds]).toEqual([8, 8, 10]);
    await cat.useVersion(u.admin!, m.id, 1); expect((await cat.adminMode(m.id)).version).toBe(1); await expect(cat.useVersion(u.admin!, m.id, 9)).rejects.toMatchObject({ status: 404 });
    expect(await db.auditLog.count({ where: { action: { startsWith: "mode." } } })).toBeGreaterThanOrEqual(2);
  });
  it("un mode coupé disparaît, la partie commencée va au bout", async () => {
    const m = await db.playMode.findFirstOrThrow({ where: { code: "infiltration" } }), id = await open("awa", "infiltration"); await view("awa", id); await cat.setModeStatus(u.admin!, m.id, false);
    await expect(open("ben", "infiltration")).rejects.toMatchObject({ status: 404 }); expect((await cat.universeHub(u.ben!, F, now())).modes.map((x) => x.code)).not.toContain("infiltration");
    expect((await turn("awa", id, true)).turn).toBe(2); await cat.setModeStatus(u.admin!, m.id, true);
  });
  it("aucun élève n'écrit les fiches, les règles ni l'avancée", async () => {
    for (const f of [(tx: Tx) => tx.playMode.updateMany({ data: { status: "DRAFT" } }), (tx: Tx) => tx.universeProgress.updateMany({ data: { points: 99_999 } })]) { const r = await asUser(u.awa!, f).catch(() => ({ count: 0 })); expect(r.count).toBe(0); }
    expect(await asUser(u.awa!, (tx) => tx.universeProgress.count({ where: { studentId: { not: u.awa! } } }))).toBe(0);
  });
});
