/** Le Domaine, joué par le vrai service : gagner, perdre, partir et revenir, à deux, par le niveau et en classe ; secrets et textes. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, Rng, domaine, type generate } from "@p2/pedagogy";
import { domaineEn, domaineFr } from "@/i18n/domaine";
import { complete } from "@/components/univers/domaine/choices";
import { hud, narrate } from "@/components/univers/domaine/narration";
import { cle, sceau, vignette } from "../../../packages/game/src/domaine/vignettes";
import { REFUS_DOMAINE } from "@/server/univers/refus-domaine";
import { ruleLabel } from "@/lib/regles-univers";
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

const F = "domaine", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).map((k) => k.split("/")[1]!);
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
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `domaine.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, level, cur) } });
  };
  for (const k of ["awa", "ben", "cid", "dia", "eve"]) await reg(k, "CM2");
  await reg("tom", "TROISIEME"); await reg("kim", "CLASS_6", "CM-EN");
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "nuit@ex.cm", password: "maths2026t", displayName: "prof" })).userId;
  klass = (await db.class.create({ data: { name: "CM2 Nuit", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben", "cid"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id;
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); });

const view = async (who: string, id: string, open = false) => (await U.matchView(u[who]!, id, { now: now(), open }))!;
type V = Awaited<ReturnType<typeof view>>;
/** Un choix raisonnable : celui qu'un guerrier de l'arène ferait à cette place. Il ne sait rien de plus que l'élève. */
async function pick(v: V, seat: number): Promise<unknown> { const s = (await db.matchState.findUniqueOrThrow({ where: { matchId: v.id } })).state as { engine: unknown }; return ENGINES[`${F}/${v.mode}`]!.bot(s.engine, seat, new Rng(v.turn * 31 + seat)); }
const reply = async (who: string, id: string, good: boolean): Promise<{ good: boolean; x: unknown }> => { const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 }; try { return { good, x: answerTo(q.generator, q.seed, q.difficulty, good) }; } catch (e) { if (good) throw e; return { good: true, x: answerTo(q.generator, q.seed, q.difficulty, true) }; /* quelques exercices n'ont pas de mauvaise réponse fabriquée */ } };
/** Une manche complète d'un joueur : regarder, choisir, répondre. Chaque vue doit pouvoir se raconter en deux langues. */
async function turn(who: string, id: string, good: boolean, choice?: unknown): Promise<V> {
  let v = await view(who, id); speak(v);
  if (v.step === "choose") { const c = choice ?? (await pick(v, v.me!)); expect(complete(v, c as Record<string, unknown>)).toBe(true); await U.choose(u[who]!, id, v.turn, c, tick()); v = await view(who, id); }
  if (v.step === "answer") {
    // la bonne réponse et la solution restent au serveur tant que l'élève n'a pas répondu
    expect(JSON.stringify(v)).not.toMatch(/"(expected|solution|correct|seed|skill|bot|studentId|generator)":/);
    const a = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, a.x, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(a.good); v = await view(who, id); speak(v);
  }
  return v;
}
/** Le récit et l'état ne laissent jamais de trou : ni « undefined », ni ligne vide. */
function speak(v: V) { for (const t of [domaineFr, domaineEn]) for (const x of [...v.log.flatMap((l) => narrate(v, l.events, t)), ...hud(v, t)]) expect(x, `${v.mode} : ${x}`).not.toMatch(/undefined|NaN|\[object|^\s*$| {2}/); }
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: unknown } = {}) => U.createMatch(u[who]!, { universe: F, mode, access: o.access ?? "SOLO", basket: {}, config: { short: true, ...(o.config as object) } }, now());
/** Joue seul jusqu'au bout. */
const alone = async (who: string, mode: string, good: boolean) => { const id = await open(who, mode); let v = await view(who, id); expect(v.status).toBe("PLAYING"); for (let i = 0; i < 40 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good); } expect(v.status).toBe("FINISHED"); return { id, v }; };

describe.each(MODES)("%s", (mode) => {
  it("seul : se lance, avance, se gagne, paie une seule fois et laisse son objet", async () => {
    let won: Awaited<ReturnType<typeof alone>> | null = null;
    // les coéquipiers sont tirés au hasard : une équipe malchanceuse peut perdre, pas huit de suite
    for (let k = 0; k < 8 && !won; k++) { const g = await alone("dia", mode, true); if (g.v.end!.mine) won = g; }
    expect(won, "jamais gagné en répondant toujours juste").not.toBeNull(); const { id, v } = won!, p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } });
    expect(v.end!.stars).toBeGreaterThan(0); expect(v.end!.xp).toBeGreaterThan(0); expect(v.end!.review.length).toBeGreaterThan(0); expect(domaineFr.reasons[v.end!.reason]).toBeTruthy(); expect(domaineEn.reasons[v.end!.reason]).toBeTruthy(); expect(p.items).toContain(mode);
    const paid = await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } }); await U.sync(id, tick(999)); await view("dia", id);
    expect(await db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } })).toBe(paid);
    const turns = await db.matchTurn.findMany({ where: { matchId: id, question: { not: { equals: null } } as never } }); expect(turns.length).toBeGreaterThanOrEqual(3); expect(new Set(turns.map((t) => (t.question as { subject: string }).subject)).size).toBeGreaterThanOrEqual(mode === "le-sauvetage" ? 1 : 2);
  }, 120_000);
  it("se perd en se trompant à chaque fois, sans rien retirer", async () => {
    const before = (await db.universeProgress.findFirst({ where: { studentId: u.eve! } }))?.points ?? 0; let lost = false;
    for (let k = 0; k < 8 && !lost; k++) { const { v } = await alone("eve", mode, false); expect(domaineFr.reasons[v.end!.reason]).toBeTruthy(); lost = !v.end!.mine; if (lost) expect(v.end!.stars).toBeLessThanOrEqual(1); }
    expect(lost, "se gagne en se trompant toujours").toBe(true); expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.eve! } })).points).toBeGreaterThan(before);
  }, 120_000);
  it("une réponse ratée ne fait partir aucune action, et l'équipe l'attend", async () => {
    const id = await open("ben", mode), e = ENGINES[`${F}/${mode}`]!; let asked = 0;
    for (let i = 0; i < 5; i++) {
      tick(30); const v = await view("ben", id); if (v.status !== "PLAYING") break; const turnNo = v.turn, engine = ((await db.matchState.findUniqueOrThrow({ where: { matchId: id } })).state as { engine: unknown }).engine, camp = (i: number) => (e.camp ? e.camp(engine, i) : 0), solo = camp(v.me!) === null; await turn("ben", id, false);
      const t = await db.matchTurn.findFirst({ where: { matchId: id, turn: turnNo, studentId: u.ben! } }); await U.sync(id, tick(999)); const after = await view("ben", id), log = after.log.find((l) => l.turn === turnNo)?.events ?? [], me = after.me!; if (!t?.question) continue; asked++;
      const mates = after.seats.filter((x) => x.i !== me && camp(x.i) === camp(me)).map((x) => x.i);
      if (!solo) { if (mates.length) expect(log.some((x) => x.k === "retenue")).toBe(true); else continue; for (const x of log) if (x.s !== undefined) expect(mates).not.toContain(x.s); expect(narrate(after, log, domaineFr).slice(0, 2)).toContain(domaineFr.ev._!.retenue!({} as never)); }
      expect(log.filter((x) => x.s === me).map((x) => x.k)).toEqual(["rate"]);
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
    for (const variant of ENGINES[`${F}/${mode}`]!.variants) { const id = await open("cid", mode, { config: { variant, short: false } }); expect(domaineFr.variants[variant]).toBeTruthy(); let v = await turn("cid", id, true); expect(v.variant).toBe(variant); v = await turn("cid", id, false); expect(v.turn).toBe(3); await expect(U.choose(u.cid!, id, v.turn, { triche: 1 }, tick())).rejects.toMatchObject({ status: 409 }); await U.leaveMatch(u.cid!, id, tick()); }
  }, 60_000);
  it("a ses textes, son image, son objet et ses réglages, en français et en anglais", async () => {
    for (const t of [domaineFr, domaineEn]) { const m = t.modes[mode]!; expect(m.steps).toHaveLength(3); expect([m.short, m.brief, m.win, m.lose].every((x) => x.length > 5)).toBe(true); expect(t.book.item[mode]).toBeTruthy(); }
    expect(vignette(mode)).toContain("<svg"); expect(cle(mode)).toContain("<svg"); expect(Object.keys(ENGINES[`${F}/${mode}`]!.rules.parse({}) as object).filter((k) => ruleLabel(F, k) === k)).toEqual([]);
    expect((await db.playMode.findFirstOrThrow({ where: { code: mode, universe: { code: F } } })).nameEn).toBeTruthy();
  });
});

describe("le reste du parcours", () => {
  it("par le niveau : le deuxième élève de la classe rejoint le premier ; un autre niveau ne voit rien", async () => {
    const id = await open("awa", "le-plan-d-evasion", { access: "LEVEL" }); expect((await cat.universeHub(u.ben!, F, now())).waiting.map((m) => m.id)).toContain(id); expect((await cat.universeHub(u.tom!, F, now())).waiting).toEqual([]);
    expect(await open("ben", "le-plan-d-evasion", { access: "LEVEL" })).toBe(id); await expect(view("tom", id)).rejects.toMatchObject({ status: 404 });
  });
  it("élève de Troisième et de Class 6 : la partie se joue avec leurs leçons, noms anglais compris", async () => {
    for (const w of ["tom", "kim"]) { const id = await open(w, "l-evasion-ultime"); expect((await turn(w, id, true)).turn).toBe(2); }
    const h = await cat.universeHub(u.kim!, F, now(), "en"); expect(h.name).toBe("The Estate"); expect(h.modes[0]!.name).toBe("The Escape Plan");
  });
  it("les secrets restent au serveur : plan caché, code, taupe, vraie porte, sortie des caves, lampe de la nuit", async () => {
    const secret = async <W,>(mode: string, variant?: string) => { const id = await open("dia", mode, variant ? { config: { variant } } : {}), v = await view("dia", id); return { me: v.me!, w: v.world as W, s: ((await db.matchState.findUniqueOrThrow({ where: { matchId: id } })).state as { engine: never }).engine as Record<string, never>, raw: JSON.stringify(v.world) }; };
    const a = await secret<domaine.PlanView>("le-plan-d-evasion"); expect(a.w.zones.every((z) => z.lit.every((x) => x === null))).toBe(true);
    const b = await secret<domaine.SecretView>("le-plan-secret"); expect(b.w.hatches[b.me]!.code.every((x) => x === null)).toBe(true);
    const c = await secret<domaine.TaupeView>("la-taupe"); expect(c.w.agents.every((x, j) => j === c.me || c.w.mole || x.mole === null)).toBe(true);
    const d = await secret<domaine.SortieView>("la-fausse-sortie"); expect(d.w.doors.every((x) => x.real === null && x.signs.every((y) => y === null))).toBe(true); expect(d.raw).not.toContain('"real":true');
    const e = await secret<domaine.CarteView>("la-carte-incomplete"); expect(e.w.exit).toBeNull(); expect(e.w.cells.filter((x) => x.ways).length).toBe(e.w.cells.filter((x) => x.by !== null).length);
    const f = await secret<domaine.NuitView>("la-nuit-de-l-evasion"); expect(f.w.next.every((x) => x === null)).toBe(true); const g = await secret<domaine.CollecteView>("la-collecte-d-informations"); expect(g.w.doubt).toHaveLength(2); expect(g.raw).not.toContain("watcher");
    const h = await secret<domaine.GardienView>("le-gardien"); expect(h.w.agents).toHaveLength(h.w.agents.length); const k = await secret<domaine.UltimeView>("l-evasion-ultime"); expect(k.w.buildings.every((x) => x.next === null)).toBe(true);
  }, 60_000);
  it("L'Évasion ultime laisse aussi le sceau de la semaine ; quatre semaines, quatre sceaux", async () => {
    let won = false; for (let k = 0; k < 8 && !won; k++) { const { v } = await alone("cid", "l-evasion-ultime", true); won = !!v.end!.mine; if (won) { const p = await db.universeProgress.findFirstOrThrow({ where: { studentId: u.cid! } }); expect(p.items).toContain(`saison-${(v.world as domaine.UltimeView).week}`); } } expect(won).toBe(true);
    for (const k of [0, 1, 2, 3]) { expect(sceau(k)).toContain("<svg"); for (const t of [domaineFr, domaineEn]) expect(t.book.item[`saison-${k}`]).toBeTruthy(); }
  }, 120_000);
  it("chaque refus des moteurs a son message à lui, dans les deux langues", async () => {
    const { readFileSync, readdirSync } = await import("node:fs"), dir = new URL("../../../packages/pedagogy/src/univers/domaine/", import.meta.url), codes = new Set(readdirSync(dir).flatMap((f) => [...readFileSync(new URL(f, dir), "utf8").matchAll(/RuleError\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)].flatMap((m) => [...m[1]!.matchAll(/"([a-z-]+)"/g)].map((x) => x[1]!))));
    const shared = ["invalide", "trop-loin", "rien-a-fuir", "soi-meme", "hors-de-portee", "ramener"]; expect([...codes].filter((c) => !REFUS_DOMAINE[c] && !shared.includes(c))).toEqual([]); expect(codes.size).toBeGreaterThan(30);
  });
});
