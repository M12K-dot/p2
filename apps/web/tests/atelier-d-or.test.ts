/** L'Atelier d'Or, joué par le vrai service et une vraie base : seul, en se trompant, à deux avec coupure et retour, chaque variante, en classe, en anglais ; puis la saison, le titre et la vitrine. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import { ENGINES, Rng, atelier, type generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { openAtelier } from "../../../packages/db/prisma/atelier-d-or-au-deploiement";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { fresh, merge, outgoing, complete, donnables, type Draft } from "@/components/univers/atelier-d-or/choix";
import { hud, narrate } from "@/components/univers/atelier-d-or/recit";
import { atelierFr } from "@/i18n/atelier";
import { atelierEn } from "@/i18n/atelier-en";

process.env.DATABASE_URL = TEST_DB; process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64"); process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service"), U = await import("@/server/univers/service"), cat = await import("@/server/univers/catalog"), prof = await import("@/server/univers/teacher"), { forgetPools } = await import("@/server/univers/basket"), A = await import("@/server/univers/atelier");
const S = "atelier-d-or", only = process.env.MODES?.split(","), TOUS = Object.keys(ENGINES).filter((k) => k.startsWith(`${S}/`)).map((k) => k.split("/")[1]!), MODES = TOUS.filter((m) => !only || only.includes(m)), ENSEMBLE = new Set(["le-panier-impose", "la-production-sous-pression", "le-chef-d-equipe"]);
let db: PrismaClient, clock = Date.now(); const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000));

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of ["awa", "ben", "dia", "eve", "kim", "sol"]) {
    u[k] = (await registerUser(d, { kind: "STUDENT", username: `atelier.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId;
    await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: await levelId(db, ...(k === "kim" ? (["CLASS_6", "CM-EN"] as const) : k === "sol" ? (["SECONDE", "CM-FR"] as const) : (["CM2", "CM-FR"] as const))) } });
  }
  u.prof = (await registerUser(d, { kind: "TEACHER", email: "atelier@ex.cm", password: "maths2026t", displayName: "Prof" })).userId;
  // l'ouverture du déploiement, telle qu'elle se fera : elle n'ouvre que cet univers, une seule fois
  const r = await openAtelier(db); expect(r).toMatchObject({ open: 15 }); expect(await openAtelier(db)).toBe("deja-fait"); expect(await db.universe.count({ where: { status: "PUBLISHED" } })).toBe(1); expect((await seedUnivers(db)).modes).toBe(0); await publishUnivers(db, S);
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(7200); forgetPools(); A.forgetMines(); });

const view = async (who: string, id: string, open = false, lang: "fr" | "en" = "fr") => (await U.matchView(u[who]!, id, { now: now(), open, lang }))!;
type V = Awaited<ReturnType<typeof view>>;
const rng = new Rng(77), un = (n: number) => rng.int(0, n - 1);
/** Un geste permis, fait avec le panneau : les mêmes fonctions que l'écran, à partir de la seule vue du joueur. */
function geste(v: V): Draft {
  const parts: Record<string, () => Draft> = {
    "le-defi-de-creation": () => { const w = v.world as atelier.DefiView; return w.phase === "forme" ? { forme: un(3) } : { piece: un(w.plan!.bac.length), case: un(w.plan!.cases.length) }; }, "le-panier-impose": () => { const w = v.world as atelier.PanierView; return { piece: un(w.pieces.length), notion: un(w.panier.length) }; }, "le-jury": () => ({ note: [un(3), un(4)] }),
    "le-duel-de-production": () => ((v.world as atelier.DuelView).phase === "vote" ? { vote: un(2), motif: un(3) } : { carte: un(3) }), "la-commande-impossible": () => ({ pose: un((v.world as atelier.CommandeView).etagere.length) }), "la-production-sous-pression": () => { const w = v.world as atelier.PressionView, t = un(w.taches.length); return w.taches[t]!.faite ? {} : { direct: { tache: t, rep: un(Math.max(2, w.taches[t]!.opts.length)) } }; },
    "le-chef-d-equipe": () => { const w = v.world as atelier.ChefView; return w.phase === "travail" ? { rep: un(2) } : { valide: w.taches.filter((t) => t.etat === "livree").map(() => un(3) > 0), taches: v.seats.map((_, i) => w.taches.flatMap((t, k) => (t.etat === "libre" ? [k] : []))[i] ?? -1) }; },
    "le-produit-mystere": () => { const w = v.world as atelier.MystereView, shut = w.bocaux.findIndex((b) => !b); return un(3) && shut >= 0 ? { gouter: shut } : { nommer: un(w.noms.length) }; }, "la-recette-secrete": () => ({ doses: (v.world as atelier.RecetteView).etapes.map(() => 1 + un(3)) }), "l-innovation": () => { const w = v.world as atelier.InnovationView, o = un(w.mur.length), c = un(4), x = (c + 1 + un(3)) % 4, y = w.mur[o]!.cellules[x]!, other = y.opts.findIndex((z) => z !== y.right); return w.mur[o]!.mienne || w.mur[o]!.cellules[c]!.moi ? {} : { direct: { oeuvre: o, cite: c, change: x, rep: other } }; },
    "le-marche-des-creations": () => { const w = v.world as atelier.MarcheView; if (w.phase === "atelier") return { direct: { fait: un(2), bonne: 0, pieges: [1, 2] } }; const k = un(w.etal.length), x = w.etal[k]!; return x.mienne || x.moi ? {} : { direct: { etal: k, rep: un(x.opts.length) } }; }, "le-changement-de-consigne": () => ({ case: un(5), teinte: un(4), galbe: un(3) }),
    "la-bataille-des-specialites": () => { const w = v.world as atelier.SpecialitesView; return w.phase === "choix" ? { champ: un(w.champs.length) } : un(3) ? { expose: 1 + un(3), arg: un(2) } : { defie: un(v.seats.length) }; }, "le-championnat-des-createurs": () => { const p = (v.world as atelier.ChampionnatView).plan; return { cases: p.cases.map(() => un(p.bac.length)) }; }, "le-grand-duel-d-or": () => ((v.world as atelier.GrandDuelView).choix.length ? { carte: un(3) } : { soutien: un(2), motif: un(3) }),
  };
  let d = fresh(v); for (let i = 0; i < 400; i++) { const p = parts[v.mode]!(); d = p.direct ? (p.direct as Draft) : merge(v, d, p); if (complete(v, d)) return outgoing(v, d); }
  throw new Error(`aucun geste pour ${v.mode} : ${JSON.stringify(v.world).slice(0, 400)} ${v.mode === "le-chef-d-equipe" ? donnables(v.world as atelier.ChefView, d).join() : ""}`);
}
async function reply(who: string, id: string, good: boolean): Promise<{ answer: unknown; good: boolean }> {
  const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: u[who]! }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
  try { return { answer: answerTo(q.generator, q.seed, q.difficulty, good), good }; } catch (x) { if (good) throw x; return { answer: answerTo(q.generator, q.seed, q.difficulty, true), good: true }; }
}
/** Regarder, choisir, répondre ; et vérifier au passage que rien de secret n'arrive et que tout se raconte. */
async function turn(who: string, id: string, good: boolean, choix: (v: V) => unknown = geste): Promise<V> {
  let v = await view(who, id);
  if (v.step === "choose") { await U.choose(u[who]!, id, v.turn, choix(v), tick()); v = await view(who, id); }
  if (v.step === "answer") {
    expect(JSON.stringify(v)).not.toMatch(/Vrainom|"(skill|expected|seed|studentId|bot|correct|etalon)":/);
    const r = await reply(who, id, good), out = await U.answer(u[who]!, id, v.turn, r.answer, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); expect(out.verdict.correct).toBe(r.good); v = await view(who, id);
  }
  for (const t of [atelierFr, atelierEn]) { hud(v, t); for (const l of v.log) for (const line of narrate(v, l.events, t)) expect(line).not.toMatch(/undefined|NaN|\bnull\b/); }
  return v;
}
const open = (who: string, mode: string, o: { access?: "SOLO" | "LEVEL" | "CODE"; config?: object; basket?: object } = {}) => U.createMatch(u[who]!, { universe: S, mode, access: o.access ?? "SOLO", basket: o.basket ?? {}, config: { short: true, ...o.config } }, now());
async function finish(who: string, id: string, good: (i: number) => boolean, choix?: (v: V) => unknown): Promise<V> { let v = await view(who, id); for (let i = 0; i < 80 && v.status === "PLAYING"; i++) { tick(30); v = await turn(who, id, good(i), choix); } return v; }
const etat = async <T,>(id: string) => ((await db.match.findUniqueOrThrow({ where: { id }, include: { secret: true } })).secret!.state as unknown as { engine: T }).engine;

describe.each(MODES)("%s", (mode) => {
  const e = ENGINES[`${S}/${mode}`]!;
  it("seul : se lance avec toutes ses places, avance, se termine et paie une fois", async () => {
    const id = await open("dia", mode), before = (await db.universeProgress.findFirst({ where: { studentId: u.dia! } }))?.points ?? 0; let v = await view("dia", id);
    expect(v.status).toBe("PLAYING"); expect(v.until).toBeNull(); expect(v.seats.length).toBeGreaterThanOrEqual(Math.max(e.seats.min, e.seats.fill)); v = await finish("dia", id, () => true);
    expect(v.status).toBe("FINISHED"); expect(v.end!.results).toHaveLength(v.seats.length); expect(v.end!.review.length).toBeGreaterThan(0); expect(v.end!.xp).toBeGreaterThan(0); for (const t of [atelierFr, atelierEn]) expect(t.end.reasons[v.end!.reason], v.end!.reason).toBeTruthy();
    const turns = await db.matchTurn.count({ where: { matchId: id, answeredAt: { not: null }, question: { not: { equals: null } } as never } }); expect(turns).toBeGreaterThanOrEqual(1); expect(await db.exerciseAttempt.count({ where: { contextId: id, studentId: u.dia! } })).toBe(turns); expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.dia! } })).points).toBe(before + v.end!.merit.gained);
    const paid = () => db.xpTransaction.count({ where: { studentId: u.dia!, idempotencyKey: { startsWith: "match:" } } }), n = await paid(); await view("dia", id); await U.sync(id, tick(999)); expect(await paid()).toBe(n);
  }, 60_000);
  it("en se trompant à chaque fois : la partie finit sans récompense de victoire, et les guerriers de l'équipe attendent", async () => {
    const id = await open("eve", mode), v = await finish("eve", id, () => false); expect(v.status).toBe("FINISHED"); const me = v.seats[v.me!]!; expect(v.end!.results.find((r) => r.seat === me.i)!.stars).toBe(0); expect(v.end!.mine).toBe(false);
    if (ENSEMBLE.has(mode)) { expect(v.end!.won).toBe(false); expect(v.log.flatMap((l) => l.events.map((x) => x.k))).toContain("retenue"); }
  }, 60_000);
  it("à deux élèves : même partie, coupure d'un joueur, un guerrier tient sa place, il revient, les deux finissent", async () => {
    const id = await open("awa", mode, { access: "CODE", config: { seconds: 90, short: false } }), code = (await view("awa", id)).code!; expect(await U.joinByCode(u.ben!, code.toLowerCase(), now())).toBe(id);
    await expect(U.startMatch(u.ben!, id, now())).rejects.toMatchObject({ status: 403 }); await U.startMatch(u.awa!, id, now()); let a = await view("awa", id); expect(a.status).toBe("PLAYING"); expect(a.until).not.toBeNull(); expect(a.seats.length).toBeGreaterThanOrEqual(Math.max(e.seats.min, 2));
    for (let i = 0; i < 5 && a.status === "PLAYING"; i++) { a = await turn("awa", id, true); tick(100); a = await view("awa", id); }
    if (a.status === "PLAYING") { expect((await view("ben", id)).relayed).toBe(true); expect((await view("ben", id, true)).relayed).toBe(false); }
    for (let i = 0; i < 80; i++) { tick(20); const x = await turn("awa", id, i % 3 !== 0); if (x.status !== "PLAYING") break; const y = await turn("ben", id, true); if (y.status !== "PLAYING") break; if (x.step === "out" && y.step === "out") tick(100); }
    expect([(await view("awa", id)).status, (await view("ben", id)).status]).toEqual(["FINISHED", "FINISHED"]); expect(await db.matchSeat.count({ where: { matchId: id, rewardedAt: { not: null } } })).toBe(2);
  }, 90_000);
  it("chaque variante se joue ; quitter puis rouvrir garde la partie ; en anglais aussi", async () => {
    for (const variant of e.variants) { const id = await open("dia", mode, { config: { variant, short: false } }), v = await turn("dia", id, true); expect(v.variant).toBe(variant); expect(v.turn).toBeGreaterThanOrEqual(2); tick(86_400); const back = await view("dia", id, true); expect([back.status, back.turn]).toEqual(["PLAYING", v.turn]); expect((await cat.universeHub(u.dia!, S, now())).live.map((l) => l.id)).toContain(id); await U.leaveMatch(u.dia!, id, now()); }
    const id = await open("kim", mode), v = await view("kim", id, false, "en"); expect(v.modeName).toBe(atelier.ATELIER_EN[`${S}/${mode}`]); expect((await turn("kim", id, true)).turn).toBeGreaterThanOrEqual(2); await U.leaveMatch(u.kim!, id, now());
  }, 90_000);
});

describe.skipIf(!!only && !only.includes("autour"))("autour des parties", () => {
  /** L'affirmation la plus brillante qui tient. Lue dans l'état du serveur : aucun navigateur ne la connaît. */
  const meilleure = (s: { choix: { w: number }[][]; round: number }) => { const c = s.choix[s.round - 1]!, ok = [2, 1, 0].find((k) => c[k]!.w < 0); return ok ?? 0; };
  it("le Championnat : les points s'ajoutent au tableau du niveau, sans vrai nom, et repartent de zéro à la saison suivante", async () => {
    clock += 5 * 7 * 86_400_000; const vide = await A.murDHonneur(u.awa!, "fr", now()); expect(vide.points).toBe(0); let total = 0;
    for (let k = 0; k < 3; k++) { const id = await open("awa", "le-championnat-des-createurs"), v = await finish("awa", id, () => true); total += v.end!.results.find((r) => r.seat === v.me)!.score; }
    const mur = await A.murDHonneur(u.awa!, "fr", now()); expect(mur.points).toBe(total); expect(mur.semaines).toBe(4); expect(JSON.stringify(mur)).not.toMatch(/Vrainom|userId|student/); if (total) expect(mur.tableau.some((r) => r.moi)).toBe(true);
    // un autre niveau ne voit pas ce tableau
    expect((await A.murDHonneur(u.kim!, "en", now())).eleves).toBe(0); clock += 5 * 7 * 86_400_000; expect((await A.murDHonneur(u.awa!, "fr", now())).points).toBe(0);
  }, 120_000);
  it("le Grand Duel : le titre se gagne devant au moins deux élèves, et qui le tient revient d'office en scène", async () => {
    const jouer = async () => {
      const id = await open("awa", "le-grand-duel-d-or", { access: "CODE", config: { seconds: 90 } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
      for (let i = 0; i < 12; i++) { tick(5); const s = await etat<{ choix: { w: number }[][]; round: number; scene: [number, number] | null }>(id), k = meilleure(s); let fini = false; for (const w of ["awa", "ben"]) { const v = await turn(w, id, true, (x) => ((x.world as atelier.GrandDuelView).choix.length ? { carte: w === "ben" && s.scene?.includes(x.me!) ? 0 : k } : { soutien: 0, motif: 0 })); fini ||= v.status !== "PLAYING"; } if (fini) break; }
      return view("awa", id);
    };
    clock += 5 * 7 * 86_400_000; let mur = await A.murDHonneur(u.awa!, "fr", now()); expect(mur.titre).toBeNull(); for (let k = 0; k < 8 && !mur.titre; k++) { await jouer(); mur = await A.murDHonneur(u.awa!, "fr", now()); }
    expect(mur.titre).not.toBeNull(); const who = mur.titre!.moi ? "awa" : "ben", autre = who === "awa" ? "ben" : "awa"; expect((await A.murDHonneur(u[autre]!, "fr", now())).titre!.moi).toBe(false);
    const id = await open(who, "le-grand-duel-d-or"); expect(((await view(who, id)).world as atelier.GrandDuelView).tenant).toBe(true);
    // seul contre des guerriers, on garde son titre : il ne se joue pas
    await finish(autre, await open(autre, "le-grand-duel-d-or"), () => true); expect((await A.murDHonneur(u[who]!, "fr", now())).titre!.moi).toBe(true);
  }, 120_000);
  it("le Marché : une énigme d'élève devenue bijou revient en vitrine pour son niveau, sans dire de qui elle est", async () => {
    type M = { ateliers: { f: number; opts: string[]; good: number }[][][]; stock: { faits: { wrong: string[] }[] }; round: number; makes: number; etal: { by: number | null; good: number; joue: number[] }[] };
    let bijou = false; for (let k = 0; k < 6 && !bijou; k++) {
      const id = await open("awa", "le-marche-des-creations", { access: "CODE", config: { seconds: 90 } }); await U.joinByCode(u.ben!, (await view("awa", id)).code!, now()); await U.startMatch(u.awa!, id, now());
      for (let i = 0; i < 12; i++) {
        tick(5); let fini = false;
        for (const w of ["awa", "ben"]) { const s = await etat<M>(id), v = await turn(w, id, true, (x) => { const me = x.me!; if (s.round <= s.makes) { const a = s.ateliers[me]![s.round - 1]![0]!, near = a.opts.flatMap((o, j) => (s.stock.faits[a.f]!.wrong.includes(o) ? [j] : [])); return { fait: 0, bonne: a.good, pieges: [near[0], near[1]] }; } const free = s.etal.map((z, j) => ({ z, j })).filter(({ z }) => z.by !== me && !z.joue.includes(me)).sort((p, q) => Number(q.z.by !== null && q.z.by < 2) - Number(p.z.by !== null && p.z.by < 2))[0]!; return { etal: free.j, rep: free.z.good }; }); const w0 = v.world as atelier.MarcheView; if (w0.phase === "marche" && v.status === "PLAYING") { expect(JSON.stringify(w0.etal)).not.toMatch(/"by"/); expect(w0.etal.filter((z) => !z.moi).every((z) => z.good === null)).toBe(true); } fini ||= v.status !== "PLAYING"; if (v.status !== "PLAYING") bijou = w0.etal.some((z) => z.bijou && z.origine === "eleve"); } if (fini) break;
      }
    }
    expect(bijou).toBe(true); const id = await open("dia", "le-marche-des-creations"); let v = await view("dia", id); while (v.status === "PLAYING" && (v.world as atelier.MarcheView).phase === "atelier") v = await turn("dia", id, true); const w = v.world as atelier.MarcheView; expect(w.etal.some((z) => z.origine === "vitrine")).toBe(true); expect(w.etal.filter((z) => z.origine === "vitrine").every((z) => z.good === null || z.moi !== null)).toBe(true);
  }, 120_000);
  it("portail, partie de classe ouverte par un enseignant et regardée sans y jouer, bilan de chaque élève", async () => {
    expect((await cat.portals(u.awa!)).map((p) => [p.code, p.modes])).toEqual([[S, 15]]); const klass = await db.class.create({ data: { name: "CM2 a", teacherId: u.prof!, academicLevelId: await levelId(db, "CM2"), schoolYear: "2026-2027", members: { create: ["awa", "ben"].map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } }), boss = { id: u.prof!, roles: ["TEACHER"] } as never;
    for (const mode of ["le-jury", "l-innovation"]) { const id = await prof.createClassMatch(boss, { classId: klass.id, universe: S, mode, basket: {}, config: { short: true } }, now()); for (const k of ["awa", "ben"]) await U.joinClassMatch(u[k]!, id, now()); await U.startMatch(u.prof!, id, now()); const seen = await view("prof", id); expect([seen.step, seen.me]).toEqual(["watch", null]); await turn("awa", id, true); await turn("ben", id, false); expect((await prof.matchReport(boss, id)).players.map((p) => [p.name, p.right])).toEqual([["Vrainom awa", 1], ["Vrainom ben", 0]]); }
  }, 60_000);
  it("sans assez de leçons, on le dit avant d'ouvrir ; un geste interdit est refusé ; la partie d'un autre n'existe pas", async () => {
    await expect(open("sol", "le-jury")).rejects.toThrow(/prête/); expect(await db.match.count({ where: { hostUserId: u.sol! } })).toBe(0);
    const id = await open("awa", "le-jury"); await expect(U.choose(u.awa!, id, 1, { notes: [1, 2] }, now())).rejects.toBeTruthy(); await expect(U.choose(u.awa!, id, 1, { notes: [1, 2, 9] }, now())).rejects.toBeTruthy(); expect(await db.matchTurn.count({ where: { matchId: id } })).toBe(0); await expect(view("ben", id)).rejects.toMatchObject({ status: 404 }); await expect(U.choose(u.ben!, id, 1, { notes: [1, 2, 3] }, now())).rejects.toMatchObject({ status: 404 });
  }, 60_000);
  it("les votes restent anonymes : ni la vue ni le récit ne disent qui a voté quoi", async () => {
    const id = await open("awa", "le-grand-duel-d-or"), v = await finish("awa", id, () => true), vus = JSON.stringify(v.log); expect(vus).not.toMatch(/"k":"voix"[^}]*"s":/); const d = await open("awa", "le-duel-de-production"), x = await finish("awa", d, () => true); expect(JSON.stringify([x.world, x.log])).not.toMatch(/votes|"vote":\{[^}]*"s"/);
  }, 60_000);
});
