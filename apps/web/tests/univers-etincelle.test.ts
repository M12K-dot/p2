/** L'Âge de l'Étincelle, joué par le vrai service : gagner, perdre, partir et revenir, à deux, par le niveau et en classe ; secrets et textes. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, EXPERIENCES, beats, type generate, type EnergieView, type ExpeditionView, type InventionsView, type LaboratoireView, type RenaissanceView, type RessourcesView, type CatastropheView, type ChaineView, type CivilisationView, type CommerceView, type ConseilView, type GrandeInventionView, type IndustrieView, type MarcheView, type RevolutionView } from "@p2/pedagogy";
import { etincelleEn, etincelleFr } from "@/i18n/etincelle";
import { complete, forced, merge } from "@/components/univers/age-de-l-etincelle/choices";
import { villeDe } from "@/server/univers/monde";
import { surplus } from "@/components/univers/age-de-l-etincelle/choices-cites";
import { hud, narrate } from "@/components/univers/age-de-l-etincelle/narration";
import { PIECE, VIGNETTE } from "@/components/univers/age-de-l-etincelle/dessins";
import { ETINCELLE_LABELS } from "@/lib/regles-etincelle";
import { RULE_LABELS } from "@/lib/regles-univers";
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

const F = "age-de-l-etincelle", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).map((k) => k.split("/")[1]!);
let db: PrismaClient, clock = Date.now(), klass = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), boss = () => ({ id: u.prof!, roles: ["TEACHER"] as never, schoolIds: [] });

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db);
  await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 5000 } });
  await seedJeux(db, { levels: ["CM2", "TROISIEME"] }); await seedSciences(db, { levels: ["TROISIEME"] }); await seedCep(db); await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  await seedUnivers(db); expect(await publishUnivers(db, F)).toBe(MODES.length);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  const reg = async (k: string, level: string, cur = "CM-FR") => {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `etincelle.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  };
  for (const k of ["awa", "ben", "cid", "dia", "eve"]) await reg(k, "CM2");
  await reg("tom", "TROISIEME"); await reg("kim", "CLASS_6", "CM-EN");
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "forge@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  klass = (await db.class.create({ data: { name: "CM2 Forge", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben", "cid"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
const top = (xs: number[]) => xs.indexOf(Math.max(...xs));
/** Un choix raisonnable, à partir de la seule vue du joueur. Pour le laboratoire, celui d'un élève qui connaît l'expérience. */
function pick(v: V): Record<string, unknown> {
  switch (v.mode) {
    case "la-renaissance": { const w = v.world as RenaissanceView; if (w.flame - w.loss <= 1.6) return { souffler: true }; if (w.ready) return { batir: true }; const cost = w.works[w.now]!.cost; return { va: top(cost.map((c, i) => c - w.stock[i]!)) }; }
    case "le-laboratoire": { const w = v.world as LaboratoireView, steps = EXPERIENCES.find((e) => e.code === w.exp)!.steps, done = w.mine!.placed.map((i) => w.cards[i]!.key), next = steps.find(([k, after]) => !done.includes(k) && after.every((x) => done.includes(x)))!; return { pose: w.cards.findIndex((c) => c.key === next[0]) }; }
    case "la-course-aux-ressources": { const w = v.world as RessourcesView, me = w.villages[w.mine!]!, want = (i: number) => (w.hexes[i]!.kind === 4 ? 6 : 5 - me.stock[w.hexes[i]!.kind]!) + Math.min(4, w.hexes[i]!.qty) / 4; return w.reach.length ? { at: [...w.reach].sort((a, b) => want(b) - want(a))[0]! } : { troc: w.troc[0]! }; }
    case "la-grande-expedition": { const w = v.world as ExpeditionView; if (w.packing) { const food = Math.min(w.bagMax - 3, w.steps + 1), rest = w.bagMax - food; return { sac: [food, Math.ceil(rest / 3), Math.ceil((rest - 1) / 3), Math.floor(rest / 3)] }; } const m = w.mine!; if (m.bag[0]! <= 1) return { cueillir: true }; const col = w.map[w.walkers[v.me!]!.at + 1]!; return { vers: m.exits.find((r) => { const k = col[r]!.kind; return k === null || k < 2 || k === 5 || m.bag[k - 1]! > 0; }) ?? m.exits[0]! }; }
    case "la-crise-energetique": { const w = v.world as EnergieView; return { source: top(w.sources.map((x, i) => (x.closed ? -1 : x.out - (i === 3 ? w.smoke : 0)))) }; }
    case "la-guerre-des-inventions": { const w = v.world as InventionsView, me = v.seats[v.me!]!.team, mine = w.machines[me]!.levels, foe = top(w.machines[1 - me]!.levels), k = [0, 1, 2].find((x) => beats(x, foe) && mine[x]! > 0) ?? top(mine); return w.duel ? { lancer: k } : { monter: top(mine) }; }
    case "la-revolution-scientifique": { const m = (v.world as RevolutionView).mine!; if (m.open.includes(12)) return { vers: 12 }; return { vers: [...m.open].sort((a, b) => m.done[b]! - m.done[a]! || a % 4 - b % 4 || a - b)[0]! }; }
    case "la-grande-invention": { const w = v.world as GrandeInventionView; return w.weak !== w.mine && w.pieces[w.mine!]!.quality >= w.effort ? { aider: w.weak } : { precision: true }; }
    case "la-chaine-de-production": { const w = v.world as ChaineView, jam = w.stations.findIndex((x) => x.state < 0); if (jam >= 0) return { regler: jam }; const k = [4, 3, 2, 1, 0].filter((x) => !w.stations[x]!.idle && !w.stations[x]!.blocked); return k.length ? { poste: [...k].sort((a, b) => (w.stations[b]!.stock ?? 2.5) - (w.stations[a]!.stock ?? 2.5) || b - a)[0]! } : { regler: w.stations.findIndex((x) => x.state < 1) }; }
    case "le-commerce-des-civilisations": { const w = v.world as CommerceView, me = w.traders[w.mine!]!; if (w.ready) return { batir: true }; const want = [0, 1, 2, 3, 4].filter((g) => g !== me.good && me.stock[g]! < w.need![1]), open = v.picks.flatMap((p) => { const c = p.choice as { donne?: number; veut?: number } | null; return c?.donne !== undefined && c.veut !== undefined && want.includes(c.donne) && me.stock[c.veut]! >= w.deal ? [{ donne: c.veut, veut: c.donne }] : []; }); if (open.length) return open[0]!; const give = want.length ? surplus(w, want[0]!) : null; return give === null ? { produire: true } : { donne: give, veut: want[0]! }; }
    case "le-conseil-scientifique": { const w = v.world as ConseilView, p = w.projects[w.mine!]!; if (w.phase === "projet") return { besoin: 0, moyen: 1 }; if (w.phase === "vote") return { vote: w.projects.map((_, k) => k).filter((k) => k !== w.mine).sort((a, b) => w.projects[a]!.solid - w.projects[b]!.solid)[0]! }; const q = p.doubt.indexOf(true); return q >= 0 ? { repondre: q } : { argument: p.pillars.indexOf(Math.min(...p.pillars)) }; }
    case "la-catastrophe": { const w = v.world as CatastropheView; return { proteger: top(w.town.map((b) => (b.hp <= 0 ? -1 : Math.max(0, b.now + (b.next ?? 0) * 0.4 - b.shield) * b.worth))) }; }
    case "l-industrialisation": { const w = v.world as IndustrieView, low = Math.min(w.forest, w.river); return low < 30 && w.round < w.rounds - 1 ? { replanter: true } : { produire: low > 50 ? "fort" : "doux" }; }
    case "le-marche-des-inventions": { const w = v.world as MarcheView, m = w.mine!, own = [0, 1, 2, 3].filter((k) => m.plan[k]); return own.length ? { fabriquer: own.sort((a, b) => w.fields[b]!.quote - w.fields[a]!.quote)[0]! } : { etudier: top(w.fields.map((f, k) => m.study[k]! * 10 + f.quote + (f.author === null ? 3 : 0))) }; }
    case "la-civilisation-ultime": { const w = v.world as CivilisationView; if (w.spirit < w.spiritMax * 0.4) return { soigner: true }; if (w.stock[0]! < w.meal * 1.3) return { recolter: 0 }; const open = w.quarters.map((q, k) => ({ q, k })).filter((x) => x.q.to !== null); return Math.min(w.stock[1]!, w.stock[2]!) >= w.cost * 2 && open.length ? { batir: open.sort((a, b) => a.q.to! - a.q.work - (b.q.to! - b.q.work))[0]!.k } : { recolter: w.stock[1]! < w.stock[2]! ? 1 : 2 }; }
    default: throw new Error(v.mode);
  }
}
const reply = async (who: string, id: string, good: boolean): Promise<{ good: boolean; x: unknown }> => { const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 }; try { return { good, x: answerTo(q.generator, q.seed, q.difficulty, good) }; } catch (e) { if (good) throw e; return { good: true, x: answerTo(q.generator, q.seed, q.difficulty, true) }; /* quelques exercices n'ont pas de mauvaise réponse fabriquée */ } };
/** Une manche complète d'un joueur : regarder, choisir, répondre. Chaque vue doit pouvoir se raconter en deux langues. */
async function turn(who: string, id: string, good: boolean, choice?: unknown): Promise<V> {
  let v = await view(who, id); speak(v);
  if (v.step === "choose") { const c = choice ?? pick(v); expect(complete(v, c as Record<string, unknown>)).toBe(true); await U.choose(u[who]!, id, v.turn, c, tick()); v = await view(who, id); }
  if (v.step === "answer") {
    // la bonne réponse et la solution restent au serveur tant que l'élève n'a pas répondu
    expect(JSON.stringify(v)).not.toMatch(/"(expected|solution|correct|seed|skill|bot|studentId|generator)":/);
    const a = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, a.x, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(a.good); v = await view(who, id); speak(v);
  }
  return v;
}
/** Le récit et l'état ne laissent jamais de trou : ni « undefined », ni ligne vide. */
function speak(v: V) { for (const t of [etincelleFr, etincelleEn]) for (const x of [...v.log.flatMap((l) => narrate(v, l.events, t)), ...hud(v, t)]) expect(x, `${v.mode} : ${x}`).not.toMatch(/undefined|NaN|\[object|^\s*$| {2}/); }
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: unknown } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...(o.config as object) } }, now());
/** Joue seul jusqu'au bout. */
const alone = async (who: string, mode: string, good: boolean) => { const id = await open(who, mode); let v = await view(who, id); expect(v.status).toBe("PLAYING"); for (let i = 0; i < 40 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good); } expect(v.status).toBe("FINISHED"); return { id, v }; };

describe.each(MODES)("%s", (mode) => {
  it("seul : se lance, avance, se gagne, paie une seule fois et laisse son objet", async () => {
    let won: Awaited<ReturnType<typeof alone>> | null = null;
    // les coéquipiers sont tirés au hasard : une équipe malchanceuse peut perdre, pas huit de suite
    for (let k = 0; k < 8 && !won; k++) { const g = await alone("dia", mode, true); if (g.v.end!.mine) won = g; }
    expect(won, "jamais gagné en répondant toujours juste").not.toBeNull(); const { id, v } = won!, p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } });
    expect(v.end!.stars).toBeGreaterThan(0); expect(v.end!.xp).toBeGreaterThan(0); expect(v.end!.review.length).toBeGreaterThan(0); expect(etincelleFr.end.reasons[v.end!.reason]).toBeTruthy(); expect(etincelleEn.end.reasons[v.end!.reason]).toBeTruthy(); expect(p.items).toContain(mode);
    const paid = await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } }); await U.sync(id, tick(999)); await view("dia", id);
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } })).toBe(paid);
    const turns = await db.matchTurn.findMany({ where: { matchId: id, question: { not: { equals: null } } as never } }); expect(turns.length).toBeGreaterThanOrEqual(3); expect(new Set(turns.map((t) => (t.question as { subject: string }).subject)).size).toBeGreaterThanOrEqual(2);
  }, 120_000);
  it("se perd en se trompant à chaque fois, sans rien retirer", async () => {
    const before = (await db.universeProgress.findFirst({ where: { studentId: u.eve! } }))?.points ?? 0; let lost = false;
    for (let k = 0; k < 8 && !lost; k++) { const { v } = await alone("eve", mode, false); expect(etincelleFr.end.reasons[v.end!.reason]).toBeTruthy(); lost = !v.end!.mine; if (lost) expect(v.end!.stars).toBeLessThanOrEqual(1); }
    expect(lost, "se gagne en se trompant toujours").toBe(true); expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.eve! } })).points).toBeGreaterThan(before);
  }, 120_000);
  it("une réponse ratée ne fait partir aucune action, et l'équipe l'attend", async () => {
    const id = await open("ben", mode), e = ENGINES[`${F}/${mode}`]!, solo = !!e.camp && !e.teams && ["commerce", "marche", "laboratoire", "expedition", "revolution", "ressources", "conseil"].some((x) => mode.includes(x)); let asked = 0;
    for (let i = 0; i < 5; i++) {
      tick(30); const v = await view("ben", id); if (v.status !== "PLAYING") break; const turnNo = v.turn; await turn("ben", id, false);
      const t = await db.matchTurn.findFirst({ where: { matchId: id, turn: turnNo, studentId: u.ben! } }); await U.sync(id, tick(999)); const after = await view("ben", id), log = after.log.find((l) => l.turn === turnNo)?.events ?? [], me = after.me!; if (!t?.question) continue; asked++;
      const mates = after.seats.filter((x) => x.i !== me && (e.teams ? x.team === after.seats[me]!.team : !solo)).map((x) => x.i);
      if (!solo) { expect(log.some((x) => x.k === "retenue")).toBe(true); for (const x of log) if (x.s !== undefined) expect(mates).not.toContain(x.s); expect(narrate(after, log, etincelleFr)[1]).toBe(etincelleFr.ev.retenue); }
      const mine = log.filter((x) => x.s === me && !["rentre", "nomme"].includes(x.k)); expect(mine.length).toBeLessThanOrEqual(1);
    }
    expect(asked).toBeGreaterThan(0);
  }, 120_000);
  it("à deux élèves : même partie, coupure, place tenue, retour, fin pour les deux", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90 } }), code = (await view("awa", id)).code!; expect(await U.joinByCode(u.ben!, code.toLowerCase(), now())).toBe(id);
    await U.startMatch(u.awa!, id, now()); expect((await view("awa", id)).until).not.toBeNull();
    // ben disparaît dès le départ ; awa joue, l'horloge ferme les manches
    let a = await view("awa", id); for (let i = 0; i < 2 && a.status === "PLAYING"; i++) { await turn("awa", id, true); tick(115); a = await view("awa", id); expect(a.turn).toBe(2 + i); }
    a = await turn("awa", id, true); expect(a.status).toBe("PLAYING"); expect(a.turn).toBe(4); expect((await view("ben", id)).relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false);
    for (let i = 0; i < 40; i++) { tick(20); if ((await turn("awa", id, i % 3 !== 0)).status !== "PLAYING") break; if ((await turn("ben", id, true)).status !== "PLAYING") break; tick(115); if ((await view("awa", id)).status !== "PLAYING") break; }
    const [x, y] = [await view("awa", id), await view("ben", id)]; expect([x.status, y.status]).toEqual(["FINISHED", "FINISHED"]); expect(x.end!.results).toEqual(y.end!.results); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 120_000);
  it("en classe : l'enseignant ouvre et lance, trois élèves jouent ensemble", async () => {
    const id = await prof.createClassMatch(boss(), { classId: klass, universe: F, mode, basket: { subjects: [], chapters: [], difficulty: 2 }, config: { short: true, seconds: 0, split: "libre" } }, now());
    for (const w of ["awa", "ben", "cid"]) { expect((await cat.universeHub(u[w]!, F, now())).waiting.map((m) => m.id)).toContain(id); await U.joinClassMatch(u[w]!, id, now()); }
    await U.startMatch(u.prof!, id, now());
    for (let i = 0; i < 40; i++) { let live = false; for (const w of ["awa", "ben", "cid"]) live = (await turn(w, id, w !== "ben")).status === "PLAYING" || live; if (!live) break; tick(60); await view("awa", id); }
    const v = await view("cid", id); expect(v.status).toBe("FINISHED"); expect(v.end!.results.length).toBeGreaterThanOrEqual(3);
  }, 120_000);
  it("chaque variante se joue, courte ou complète ; un choix impossible est refusé avec un message", async () => {
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) { const id = await open("cid", mode, { config: { variant, short: false } }); expect(etincelleFr.variants[variant]).toBeTruthy(); let v = await turn("cid", id, true); expect(v.variant).toBe(variant); v = await turn("cid", id, false); expect(v.turn).toBe(3); await expect(U.choose(u.cid!, id, v.turn, { triche: 1 }, tick())).rejects.toMatchObject({ status: 409 }); await U.leaveMatch(u.cid!, id, tick()); }
  }, 60_000);
  it("a ses textes, son image, son objet et ses réglages, en français et en anglais", async () => {
    for (const t of [etincelleFr, etincelleEn]) { const m = t.modes[mode]!; expect(m.steps).toHaveLength(3); expect([m.short, m.brief, m.win, m.lose].every((x) => x.length > 5)).toBe(true); expect(t.book.item[mode]).toBeTruthy(); }
    expect(VIGNETTE[mode]).toContain("<svg"); expect(PIECE[mode]).toContain("<svg"); expect(Object.keys(ENGINES[`${F}/${mode}`]!.rules.parse({}) as object).filter((k) => !ETINCELLE_LABELS[k] && !RULE_LABELS[k])).toEqual([]);
    expect((await db.playMode.findFirstOrThrow({ where: { code: mode, universe: { code: F } } })).nameEn).toBeTruthy();
  });
});

describe("le reste du parcours", () => {
  it("par le niveau : le deuxième élève de la classe rejoint le premier ; un autre niveau ne voit rien", async () => {
    const id = await open("awa", "la-renaissance", { access: "LEVEL" }); expect((await cat.universeHub(u.ben!, F, now())).waiting.map((m) => m.id)).toContain(id); expect((await cat.universeHub(u.tom!, F, now())).waiting).toEqual([]);
    expect(await open("ben", "la-renaissance", { access: "LEVEL" })).toBe(id); await expect(view("tom", id)).rejects.toMatchObject({ status: 404 });
  });
  it("élève de Troisième et de Class 6 : la partie se joue avec leurs leçons, noms anglais compris", async () => {
    for (const w of ["tom", "kim"]) { const id = await open(w, "la-crise-energetique"); expect((await turn(w, id, true)).turn).toBe(2); }
    const h = await cat.universeHub(u.kim!, F, now(), "en"); expect(h.name).toBe("The Age of the Spark"); expect(h.modes[0]!.name).toBe("The Rebirth");
  });
  it("la ville du niveau : deux parties s'y ajoutent une seule fois chacune, un autre niveau garde la sienne", async () => {
    const mode = "la-civilisation-ultime", town = async (w: string) => (await villeDe(u[w]!, F, mode, now()))!, sum = (x: number[]) => x.reduce((a, b) => a + b, 0), before = await town("cid"), last: { gift: number }[] = [];
    for (const w of ["cid", "eve"]) { const { id, v } = await alone(w, mode, true); last.push(v.world as CivilisationView); await U.sync(id, tick(5)); await view(w, id); }
    const after = await town("awa"); expect(after.city.games).toBe(before.city.games + 2); expect(sum(after.city.work) - sum(before.city.work)).toBeCloseTo(sum(last.map((x) => x.gift)), 1); expect(sum(last.map((x) => x.gift))).toBeGreaterThan(0);
    // la partie suivante part de cette ville ; la Troisième a la sienne, vide ; une saison plus tard, une ville neuve
    const id = await open("dia", mode), next = (await view("dia", id)).world as CivilisationView; expect(next.city.games).toBe(after.city.games); expect(sum(next.quarters.map((q) => q.work))).toBeCloseTo(sum(after.city.work), 1); expect((await town("tom")).city.games).toBe(0);
    expect((await villeDe(u.awa!, F, mode, new Date(clock + 29 * 86_400_000)))!.city.games).toBe(0); expect(await villeDe(u.awa!, F, "la-renaissance", now())).toBeNull();
    // droits : un élève lit la ville de son niveau et n'y écrit jamais
    const { asUser } = await import("@p2/db"); expect(await asUser(db, u.awa!, (tx) => tx.sharedWorld.count())).toBeGreaterThan(0); expect(await asUser(db, u.tom!, (tx) => tx.sharedWorld.count())).toBe(0);
    const row = await db.sharedWorld.findFirstOrThrow(); expect((await asUser(db, u.awa!, (tx) => tx.sharedWorld.updateMany({ where: { id: row.id }, data: { matches: 999 } }))).count).toBe(0); await expect(asUser(db, u.awa!, (tx) => tx.sharedWorld.create({ data: { modeId: row.modeId, academicLevelId: row.academicLevelId, season: 1, state: {} } }))).rejects.toThrow(); await expect(asUser(db, u.awa!, (tx) => tx.sharedWorld.deleteMany())).resolves.toMatchObject({ count: 0 });
  }, 60_000);
  it("le sac : on part des vivres du chemin, on ajoute, et il faut le remplir", async () => {
    const id = await open("dia", "la-grande-expedition"), v = await view("dia", id), w = v.world as ExpeditionView; let d = forced(v); expect(complete(v, d)).toBe(false);
    for (let i = 0; i < 40; i++) d = merge(v, d, { ajoute: i % 4 });
    expect(complete(v, d)).toBe(true); expect((d!.sac as number[]).reduce((a, b) => a + b, 0)).toBe(w.bagMax); await expect(U.choose(u.dia!, id, 1, { sac: [1, 0, 0, 0] }, tick())).rejects.toMatchObject({ status: 409, message: "Remplis toutes les places du sac avant de partir." });
  });
  it("les 36 gestes et les 6 expériences ont leur nom dans les deux langues", () => { for (const e of EXPERIENCES) for (const t of [etincelleFr, etincelleEn]) { expect(t.exps[e.code]).toBeTruthy(); for (const [k] of e.steps) expect(t.gestes[k], k).toBeTruthy(); } });
});
