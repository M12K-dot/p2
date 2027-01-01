/** La grande campagne de La Loi des Barrières, par le vrai service et la vraie base : entrer, se déplacer, s'affronter, s'allier, légiférer, finir ; et tout ce qui est interdit. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser as asUserFor, type PrismaClient } from "@p2/db";
import { sceaux, type generate } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";
const { registerUser } = await import("@/server/auth/service");
const C = await import("@/server/univers/barrieres/campagnes"), J = await import("@/server/univers/barrieres/jeu"), V = await import("@/server/univers/barrieres/vue"), G = await import("@/server/univers/barrieres/gestion");
const { forgetPools } = await import("@/server/univers/basket");

const L = sceaux.loi, HOUR = 3600, DAY = 24 * HOUR;
let db: PrismaClient, clock = new Date("2027-01-11T09:00:00Z").getTime(), klass = "", other = "", school = "";
const u: Record<string, string> = {}, now = () => new Date(clock), tick = (s = 1) => new Date((clock += s * 1000)), adult = (k: string, ...roles: string[]) => ({ id: u[k]!, roles }) as never, prof = () => adult("prof", "TEACHER"), admin = () => adult("admin", "ADMIN");
const code = async (f: Promise<unknown>) => { try { await f; return null; } catch (e) { return (e as { status?: number }).status ?? (e as Error).name; } }, dit = async (f: Promise<unknown>) => { try { await f; return ""; } catch (e) { return (e as Error).message; } };

beforeAll(async () => {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db); await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db); await publishUnivers(db, "academie-des-sceaux");
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() }, cm2 = await levelId(db, "CM2");
  for (const k of ["awa", "ben", "cid", "dia", "eve", "fati"]) { u[k] = (await registerUser(d, { kind: "STUDENT", username: `loi.${k}`, password: "maths2026a", displayName: `Vrainom ${k}`, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: u[k]! }, data: { academicLevelId: cm2 } }); }
  for (const k of ["prof", "voisin"]) u[k] = (await registerUser(d, { kind: "TEACHER", email: `${k}@ex.cm`, password: "maths2026t", displayName: k })).userId;
  const role = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } }); u.admin = (await db.user.create({ data: { username: "loi.admin", passwordHash: "x", roles: { create: { roleId: role.id } } } })).id;
  school = (await db.school.create({ data: { name: "École du Fleuve" } })).id;
  const mk = async (name: string, teacher: string, who: string[]) => (await db.class.create({ data: { name, teacherId: u[teacher]!, academicLevelId: cm2, schoolId: school, schoolYear: "2026-2027", members: { create: who.map((w) => ({ studentId: u[w]!, status: "ACTIVE" as const })) } } })).id; klass = await mk("CM2 a", "prof", ["awa", "ben", "cid"]); other = await mk("CM2 b", "prof", ["dia"]);
}, 600_000);
afterAll(() => db?.$disconnect());
beforeEach(() => { tick(60); forgetPools(); });

const vue = async (who: string, id: string) => (await V.voir(u[who]!, id, { now: now() }))!, part = async (who: string, id: string) => db.barrierParticipant.findUniqueOrThrow({ where: { campaignId_studentId: { campaignId: id, studentId: u[who]! } } });
/** Joue l'épreuve en cours jusqu'au bout. `ok` : juste ou faux, par question. */
async function finir(who: string, id: string, ok: boolean | ((k: number) => boolean) = true, stop = 99) {
  for (let k = 0; k < 14; k++) {
    const v = await vue(who, id); if (!v.essai) return v; expect(JSON.stringify(v)).not.toMatch(/"(solution|expected|seed|skill|niveau|guerrier|studentId|marques)":|Vrainom/); if (k >= stop) { await J.arreter(u[who]!, id, v.essai.id, tick()); return vue(who, id); }
    const t = await db.barrierTrial.findUniqueOrThrow({ where: { id: v.essai.id } }), q = (t.questions as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 }[])[v.essai.rang]!, good = typeof ok === "function" ? ok(k) : ok, r = await J.repondre(u[who]!, id, v.essai.id, v.essai.rang, answerTo(q.generator, q.seed, q.difficulty, good), 0, tick(20)); if ("unreadable" in r) throw new Error(r.unreadable); expect(r.verdict.correct).toBe(good);
  }
  throw new Error("épreuve sans fin");
}
const jouer = async (who: string, id: string, d: object, ok: boolean | ((k: number) => boolean) = true, stop?: number) => { await J.commencer(u[who]!, id, d, tick()); return finir(who, id, ok, stop); };
const classe = async (o: object = {}) => { const id = await G.creerPourClasses(prof(), { name: "Campagne du lundi", jours: 14, basket: { subjects: [], chapters: [], difficulty: 1 }, colonies: 4, classIds: [klass], ...o }, now()); return id; };
/** Sans guerriers ni événements : seulement ce que les essais décident. */
const calme = async (rules: object = {}) => G.enregistrer(admin(), { campagne: { guerriers: 0 }, evenements: { rythme: 0 }, elan: { max: 60, jour: 30, depart: 30 }, protection: { memes: 10, subis: 20 }, ouverts: [...L.AFFRONTEMENTS], colonies: [{ code: "marche" }, { code: "racines" }, { code: "port" }, { code: "toits", seuil: 40, difficulte: 3 }], ...rules }, "essai");
/** Le total de chacun est la somme de son journal, toujours. */
const comptes = async (id: string) => { for (const p of await db.barrierParticipant.findMany({ where: { campaignId: id } })) { const s = await db.barrierPoint.aggregate({ where: { participantId: p.id }, _sum: { delta: true } }); expect(s._sum.delta ?? 0, p.id).toBe(p.points); } };

describe("ouvrir et entrer", () => {
  it("entre amis : un code, un nom qui ne vient d'aucun texte écrit, des guerriers pour faire vivre les colonies", async () => {
    const id = await C.creerEntreAmis(u.awa!, { jours: 7, basket: {} }, now()), v = await vue("awa", id); expect(v).toMatchObject({ format: "AMIS", hote: true, status: "OUVERTE", jours: 7 }); expect(v.code).toMatch(/^[A-Z2-9]{6}$/); expect(v.name).toMatch(/^Campagne de /); expect(v.name).not.toMatch(/Vrainom/); expect(v.moi.zone).toBeNull(); expect(v.zones).toHaveLength(4); expect(v.joueurs).toBeGreaterThan(8);
    expect(await code(C.creerEntreAmis(u.awa!, { jours: 3, basket: {} }, now()))).toBe(409); expect(await code(V.voir(u.ben!, id, { now: now() }))).toBe(404); expect(await code(C.entrer(u.ben!, id, now()))).toBe(404); expect(await code(C.entrerParCode(u.ben!, "ZZZZZZ", now()))).toBe(404);
    expect(await C.entrerParCode(u.ben!, v.code!.toLowerCase(), now())).toBe(id); await C.entrerParCode(u.ben!, v.code!, now()); expect(await db.barrierParticipant.count({ where: { campaignId: id, studentId: u.ben! } })).toBe(1); expect((await vue("ben", id)).code).toBeNull(); expect((await C.campagnesDe(u.ben!, now())).find((c) => c.id === id)?.inscrit).toBe(true); expect((await C.campagnesDe(u.cid!, now())).some((c) => c.id === id)).toBe(false);
  });
  it("de classe : ses élèves entrent, pas les autres ; l'enseignant n'ouvre que pour ses classes", async () => {
    const id = await classe(); expect((await C.campagnesDe(u.awa!, now())).find((c) => c.id === id)).toMatchObject({ inscrit: false, format: "CLASSE" }); await C.entrer(u.awa!, id, now()); expect(await code(C.entrer(u.dia!, id, now()))).toBe(404); expect(await code(G.creerPourClasses(adult("voisin", "TEACHER"), { name: "Intrus", jours: 7, basket: {}, colonies: 3, classIds: [klass] }, now()))).not.toBeNull(); expect(await dit(classe({ name: "<b>oh</b>" }))).toMatch(/signe interdit/);
    const p = await part("awa", id); expect(p.classId).toBe(klass); expect(p.schoolId).toBe(school);
  });
  it("interclasses, grande campagne et établissements : chacun voit ce qui lui est ouvert", async () => {
    const inter = await classe({ classIds: [klass, other] }); expect((await C.campagnesDe(u.dia!, now())).some((c) => c.id === inter)).toBe(true); expect((await C.campagnesDe(u.eve!, now())).some((c) => c.id === inter)).toBe(false);
    const base = { name: "Saison des pluies", jours: 28, basket: {}, colonies: 6 }, cm2 = await levelId(db, "CM2"), seconde = await levelId(db); expect(await code(G.creerGrande(prof(), { ...base, format: "OUVERTE" }, now()))).not.toBeNull();
    const all = await G.creerGrande(admin(), { ...base, format: "OUVERTE", levelIds: [cm2] }, now()), no = await G.creerGrande(admin(), { ...base, format: "OUVERTE", levelIds: [seconde] }, now()), ec = await G.creerGrande(admin(), { ...base, format: "ETABLISSEMENTS", schoolIds: [school] }, now()), eve = (await C.campagnesDe(u.eve!, now())).map((c) => c.id), awa = (await C.campagnesDe(u.awa!, now())).map((c) => c.id); expect(eve).toContain(all); expect(eve).not.toContain(no); expect(eve).not.toContain(ec); expect(awa).toContain(ec); expect((await db.barrierColony.count({ where: { campaignId: all } }))).toBe(6);
    const plus = await G.creerGrande(admin(), { ...base, name: "Plus tard", format: "OUVERTE", debut: new Date(clock + 3 * DAY * 1000) }, now()); expect(await dit(C.entrer(u.eve!, plus, now()))).toMatch(/pas encore commencé/); tick(4 * DAY); await C.entrer(u.eve!, plus, now()); expect((await vue("eve", plus)).status).toBe("OUVERTE");
    for (const x of [inter, all, no, ec, plus]) await G.arreterCampagne(admin(), x, now());
  });
  it("trop de campagnes à la fois, une campagne complète ou des entrées fermées se disent clairement", async () => {
    await calme({ campagne: { guerriers: 0, joueurs: 2, tardive: false, entree: 2, parEleve: 1 } }); await db.barrierCampaign.updateMany({ data: { status: "ANNULEE", code: null } }); const a = await classe(), b = await classe(); await C.entrer(u.awa!, a, now()); expect(await dit(C.entrer(u.awa!, b, now()))).toMatch(/Quittes-en une/); await C.entrer(u.ben!, a, now()); expect(await dit(C.entrer(u.cid!, a, now()))).toMatch(/complète/); tick(3 * DAY); expect(await dit(C.entrer(u.cid!, b, now()))).toMatch(/fermées/); await db.barrierCampaign.updateMany({ data: { status: "ANNULEE" } });
  });
});

describe("jouer", () => {
  let id = "";
  beforeAll(async () => { await calme(); await db.barrierCampaign.updateMany({ data: { status: "ANNULEE", code: null } }); id = await classe(); for (const k of ["awa", "ben", "cid"]) await C.entrer(u[k]!, id, now()); await db.barrierParticipant.updateMany({ where: { campaignId: id }, data: { profile: "erudit", goal: "legislateur" } }); });
  it("déplacements : première colonie libre, seuil respecté, voisine seulement, et l'élan se dépense", async () => {
    expect(await dit(J.commencer(u.awa!, id, { sorte: "mission" }, now()))).toMatch(/Choisis d'abord une colonie/); expect(await dit(J.commencer(u.awa!, id, { sorte: "aller", vers: 3 }, now()))).toMatch(/plus de points/);
    for (const k of ["awa", "ben", "cid"]) expect((await jouer(k, id, { sorte: "aller", vers: 0 })).moi.zone).toBe(0); expect(await dit(J.commencer(u.awa!, id, { sorte: "aller", vers: 2 }, now()))).toMatch(/Aucune rue/); const e = (await vue("awa", id)).moi.elan; expect((await jouer("awa", id, { sorte: "aller", vers: 1 }, false)).moi).toMatchObject({ zone: 0, elan: e - 1 }); expect((await jouer("awa", id, { sorte: "aller", vers: 1 })).moi.zone).toBe(1); expect((await jouer("awa", id, { sorte: "aller", vers: 0 })).moi.zone).toBe(0);
  });
  it("mission : plusieurs questions, des points au journal, et rien à gagner en rejouant la même réponse", async () => {
    await J.commencer(u.awa!, id, { sorte: "mission" }, tick()); expect(await dit(J.commencer(u.awa!, id, { sorte: "mission" }, now()))).toMatch(/Finis d'abord/); const v = await vue("awa", id), t = await db.barrierTrial.findUniqueOrThrow({ where: { id: v.essai!.id } }), q = (t.questions as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 }[])[0]!, a = answerTo(q.generator, q.seed, q.difficulty, true);
    expect(v.essai).toMatchObject({ sorte: "mission", rang: 0, total: 2 }); expect(await code(J.repondre(u.ben!, id, t.id, 0, a, 0, now()))).toBe(409); expect(await code(J.repondre(u.awa!, id, t.id, 1, a, 0, now()))).toBe(409);
    // deux envois au même instant : un seul compte
    const both = await Promise.allSettled([J.repondre(u.awa!, id, t.id, 0, a, 0, tick()), J.repondre(u.awa!, id, t.id, 0, a, 0, now())]); expect(both.filter((x) => x.status === "fulfilled")).toHaveLength(1); expect((await db.barrierTrial.findUniqueOrThrow({ where: { id: t.id } })).answers).toHaveLength(1);
    const had = v.moi.points, w = await finir("awa", id); expect(w.moi.points).toBeGreaterThan(had); expect(w.moi.journal[0]).toMatchObject({ motif: "mission", apres: w.moi.points }); expect(w.fil[0]).toMatchObject({ k: "mission", s: w.moi.id }); await comptes(id); expect(await db.exerciseAttempt.count({ where: { studentId: u.awa!, context: "GAME", contextId: id } })).toBe(w.moi.stats.reponses);
  });
  it("les matières se mélangent, et l'élève peut en choisir une que sa classe a", async () => {
    await jouer("awa", id, { sorte: "mosaique" }); const t = await db.barrierTrial.findFirstOrThrow({ where: { campaignId: id, kind: "mosaique" }, orderBy: { createdAt: "desc" } }); expect(new Set((t.questions as { subject: string }[]).map((q) => q.subject)).size).toBeGreaterThanOrEqual(3); const v = await vue("awa", id); expect(v.matieres.length).toBeGreaterThan(2);
    const want = v.matieres.find((x) => !/MATH/.test(x))!; await jouer("awa", id, { sorte: "mission", matiere: want }); const m = await db.barrierTrial.findFirstOrThrow({ where: { campaignId: id, kind: "mission" }, orderBy: { createdAt: "desc" } }); expect((m.questions as { subject: string }[]).every((q) => q.subject === want)).toBe(true); expect(await dit(J.commencer(u.awa!, id, { sorte: "mission", matiere: "ASTROLOGIE" }, now()))).toMatch(/ne se joue pas ici/);
  });
  it("duel : l'autre répond quand il peut, le plus juste gagne, le vaincu ne perd que la moitié", async () => {
    const awa = await part("awa", id), ben = await part("ben", id), before = awa.points; let v = await jouer("ben", id, { sorte: "duel", contre: awa.id }, true); expect(v.defis[0]).toMatchObject({ cote: 0, ajouer: false }); v = await vue("awa", id); expect(v.defis[0]).toMatchObject({ de: ben.id, cote: 1, ajouer: true }); expect((await C.campagnesDe(u.awa!, now())).find((c) => c.id === id)!.attend).toBe(1);
    const valeur = v.gens.find((g) => g.moi)!.valeur!; v = await jouer("awa", id, { sorte: "duel", defi: v.defis[0]!.id }, false); expect(v.defis).toHaveLength(0); expect(before - v.moi.points).toBe(Math.round(valeur / 2)); expect((await part("ben", id)).points).toBeGreaterThanOrEqual(ben.points + valeur); expect(v.fil.find((f) => f.k === "duel")).toMatchObject({ s: ben.id, o: awa.id }); await comptes(id);
  });
  it("duel sans réponse : passé le délai, l'absent ne perd rien", async () => {
    const cid = await part("cid", id); await jouer("ben", id, { sorte: "duel", contre: cid.id }, true); tick(3 * DAY); await J.sync(id, now()); const after = await part("cid", id); expect(after.points).toBe(cid.points); expect((await db.barrierClash.findFirstOrThrow({ where: { campaignId: id, targetId: cid.id }, orderBy: { createdAt: "desc" } })).state).toBe("EXPIRE"); expect((await vue("ben", id)).moi.journal.some((l) => l.motif === "absent")).toBe(true);
  });
  it("absent plusieurs jours : au repos, indéfiable, et il garde tout ; son élan l'attend", async () => {
    const cid = await part("cid", id), v = await jouer("ben", id, { sorte: "mission" }, false); void v; tick(3 * DAY); await jouer("ben", id, { sorte: "mission" }, false); expect((await vue("ben", id)).gens.find((g) => g.id === cid.id)!.etat).toBe("repos"); expect(await dit(J.commencer(u.ben!, id, { sorte: "duel", contre: cid.id }, now()))).toMatch(/se repose/); expect((await part("cid", id)).points).toBe(cid.points); const w = await vue("cid", id); expect(w.moi.elan).toBe(w.moi.elanMax);
  });
  it("embuscade, capture et évasion : le piège ne se voit pas, et la porte finit toujours par s'ouvrir", async () => {
    await jouer("cid", id, { sorte: "mission" }, true); await jouer("ben", id, { sorte: "embuscade" }); expect((await vue("ben", id)).moi.piege).toBe(0); expect(JSON.stringify(await vue("awa", id))).not.toMatch(/embuscade.{0,40}"zone":0|"piege":0/); await jouer("cid", id, { sorte: "aller", vers: 1 }); const v = await jouer("cid", id, { sorte: "aller", vers: 0 }); expect(v.moi.captif).not.toBeNull(); expect(v.fil.find((f) => f.k === "embuscade")).toBeTruthy(); expect(await dit(J.commencer(u.cid!, id, { sorte: "mission" }, now()))).toMatch(/capturé/); expect((await jouer("cid", id, { sorte: "evasion" }, false)).moi.captif).not.toBeNull(); expect((await jouer("cid", id, { sorte: "evasion" }, true)).moi.captif).toBeNull();
    await db.barrierParticipant.update({ where: { id: (await part("cid", id)).id }, data: { capturedUntil: new Date(clock + 5000) } }); tick(10); expect((await jouer("cid", id, { sorte: "mission" })).moi.captif).toBeNull();
  });
  it("survie : on s'arrête quand on veut, avec sa cagnotte ; territoire, défense, éclat et contrainte marquent", async () => {
    let v = await jouer("awa", id, { sorte: "survie" }, true, 4); expect(v.moi.journal[0]!.motif).toBe("survie"); expect((await db.barrierTrial.findFirstOrThrow({ where: { campaignId: id, kind: "survie" } })).answers).toHaveLength(4); await jouer("awa", id, { sorte: "survie" }, (k) => k === 1); expect((await db.barrierTrial.findFirstOrThrow({ where: { campaignId: id, kind: "survie" }, orderBy: { createdAt: "desc" } })).answers).toHaveLength(3);
    v = await jouer("awa", id, { sorte: "territoire" }); expect(v.zones[0]!.tenue).toEqual({ alliance: null, joueur: v.moi.id }); expect(v.moi.titres).toContain("maitre-de-colonie"); v = await jouer("awa", id, { sorte: "defense" }); expect(v.moi.abri).not.toBeNull(); const ben = await part("ben", id); await jouer("ben", id, { sorte: "duel", contre: v.moi.id }); expect((await vue("ben", id)).fil[0]!.k).toBe("pare"); expect((await part("ben", id)).points).toBe(ben.points);
    v = await jouer("awa", id, { sorte: "capture" }); expect(v.moi.relique).toBe(true); expect(v.zones[0]!.relique).toBe(false); await dbGoal(id); v = await jouer("awa", id, { sorte: "conditions", handicap: "les-deux" }, false); { const p = v.moi.points; expect(v.moi.journal[0]!.motif).not.toBe("conditions"); expect((await part("awa", id)).points).toBe(p); } await comptes(id);
  });
  it("quitter et revenir : on retrouve ses points et sa place", async () => {
    const had = await part("awa", id); await J.geste(u.awa!, id, { k: "partir" }, tick()); expect((await vue("awa", id)).moi.statut).toBe("PARTI"); expect(await code(J.commencer(u.awa!, id, { sorte: "mission" }, now()))).toBe(409); expect((await vue("ben", id)).gens.find((g) => g.id === had.id)?.zone ?? null).toBeNull(); await C.entrer(u.awa!, id, tick()); const back = await part("awa", id); expect(back).toMatchObject({ points: had.points, colony: had.colony, state: "ACTIF" });
  });
});
const dbGoal = async (id: string) => { await db.barrierParticipant.updateMany({ where: { campaignId: id }, data: { goalDone: true } }); };

describe("s'allier et légiférer", () => {
  let id = "", awa = "", ben = "", cid = "";
  beforeAll(async () => { await calme(); await db.barrierCampaign.updateMany({ data: { status: "ANNULEE", code: null } }); id = await classe(); for (const k of ["awa", "ben", "cid"]) { await C.entrer(u[k]!, id, now()); } await db.barrierParticipant.updateMany({ where: { campaignId: id }, data: { profile: "erudit" } }); await dbGoal(id); for (const k of ["awa", "ben", "cid"]) await jouer(k, id, { sorte: "aller", vers: 0 }); awa = (await part("awa", id)).id; ben = (await part("ben", id)).id; cid = (await part("cid", id)).id; });
  /** Des points, donnés comme le jeu les donne : par le journal. */
  const doter = async (who: string, n: number) => { const p = await part(who, id); await db.barrierPoint.create({ data: { campaignId: id, participantId: p.id, day: 1, delta: n, kind: "GAIN", reason: "essai", balance: p.points + n } }); await db.barrierParticipant.update({ where: { id: p.id }, data: { points: p.points + n } }); };
  it("proposer, accepter, refuser, bloquer : l'autre décide, et personne d'autre ne le sait", async () => {
    await J.geste(u.awa!, id, { k: "proposer", a: ben, sorte: "alliance" }, tick()); expect((await vue("cid", id)).recues).toHaveLength(0); expect(JSON.stringify((await vue("cid", id)).fil)).not.toMatch(/propose/); const p = (await vue("ben", id)).recues[0]!; expect(p.de).toBe(awa); expect(await code(J.geste(u.cid!, id, { k: "repondre", id: p.id, oui: true }, now()))).toBe(409);
    await J.geste(u.ben!, id, { k: "repondre", id: p.id, oui: true }, tick()); const v = await vue("awa", id); expect(v.alliances).toHaveLength(1); expect(v.gens.find((g) => g.id === ben)!.allie).toBe(true); expect(await dit(J.commencer(u.awa!, id, { sorte: "duel", contre: ben }, now()))).toMatch(/allié/);
    await J.geste(u.cid!, id, { k: "bloquer", a: awa, oui: true }, tick()); expect(await dit(J.geste(u.awa!, id, { k: "proposer", a: cid, sorte: "treve" }, now()))).toMatch(/ne reçoit pas/); await J.geste(u.cid!, id, { k: "bloquer", a: awa, oui: false }, tick());
    await J.geste(u.awa!, id, { k: "proposer", a: cid, sorte: "treve" }, tick()); await J.geste(u.cid!, id, { k: "repondre", id: (await vue("cid", id)).recues[0]!.id, oui: true }, tick()); expect(await dit(J.commencer(u.cid!, id, { sorte: "duel", contre: awa }, now()))).toMatch(/trêve/);
    const pact = (await vue("cid", id)).accords[0]!; await J.geste(u.cid!, id, { k: "rompre", id: pact.id }, tick()); expect((await vue("awa", id)).accords).toHaveLength(0); expect((await vue("awa", id)).fil[0]).toMatchObject({ k: "accord-rompu", s: cid, o: awa });
  });
  it("duel d'équipe : les alliés présents s'en mêlent, et le vaincu est capturé, jamais éliminé", async () => {
    await jouer("awa", id, { sorte: "equipe", contre: cid }, true); const d = (await vue("ben", id)).defis[0]!; expect(d).toMatchObject({ sorte: "equipe", cote: 0, ajouer: true }); await jouer("ben", id, { sorte: "equipe", defi: d.id }, true); const v = await jouer("cid", id, { sorte: "equipe", defi: d.id }, false); expect(v.moi.captif).not.toBeNull(); expect(v.moi.statut).toBe("ACTIF"); expect((await part("ben", id)).titles).toContain("bras-droit"); await comptes(id); await jouer("cid", id, { sorte: "evasion" });
  });
  it("trahir coûte des points et se raconte à tous", async () => { await doter("ben", 30); const had = (await part("ben", id)).points; await J.geste(u.ben!, id, { k: "quitter-alliance" }, tick()); expect((await part("ben", id)).points).toBe(had - 10); const v = await vue("cid", id); expect(v.alliances).toHaveLength(0); expect(v.fil.some((f) => f.k === "rupture" && f.s === ben)).toBe(true); });
  it("une loi : payée, contrôlée, visible par tous ; les abusives, contraires ou impossibles sont refusées sans rien coûter", async () => {
    expect(await dit(J.geste(u.awa!, id, { k: "donner", a: ben, n: 5 }, now()))).toMatch(/Aucune loi/); expect(await dit(J.geste(u.cid!, id, { k: "loi", code: "transfert", v: { n: 20 } }, now()))).toMatch(/pas assez de points/); await doter("awa", 900);
    await J.geste(u.awa!, id, { k: "loi", code: "transfert", v: { n: 20 } }, tick()); let v = await vue("awa", id); expect(v.moi.points).toBeGreaterThanOrEqual(900); expect(v.moi.dispo).toBe(v.moi.points - 100); expect(v.moi.journal[0]).toMatchObject({ delta: -100, motif: "loi:transfert" }); expect((await vue("cid", id)).lois).toMatchObject([{ code: "transfert", par: awa }]); expect(v.moi.titres).toContain("plume-de-la-loi");
    const spent = (await part("awa", id)).spent; for (const [c, x, m] of [["transfert", { n: 30 }, /existe déjà/], ["seuil", { a: 1, n: 5000 }, /manque un choix/], ["passage", { a: 0, b: 1 }, /existe déjà/], ["epreuves", { epreuve: "duel" }, /existe déjà/]] as const) expect(await dit(J.geste(u.awa!, id, { k: "loi", code: c, v: x }, now())), c).toMatch(m); expect((await part("awa", id)).spent).toBe(spent); expect(await code(J.geste(u.awa!, id, { k: "loi", code: "triche", v: {} }, now()))).toBe("ZodError");
    const b = (await part("ben", id)).points; await J.geste(u.awa!, id, { k: "donner", a: ben, n: 15 }, tick()); expect((await part("ben", id)).points).toBe(b + 15); expect(await dit(J.geste(u.awa!, id, { k: "donner", a: ben, n: 6 }, now()))).toMatch(/pas donner autant/);
    await J.geste(u.awa!, id, { k: "loi", code: "registre" }, tick()); await jouer("cid", id, { sorte: "aller", vers: 1 }); v = await vue("ben", id); expect(v.gens.find((g) => g.id === cid)).toMatchObject({ zone: 1 }); await J.geste(u.awa!, id, { k: "loi", code: "treve", v: { a: 0 } }, tick()); expect(await dit(J.commencer(u.ben!, id, { sorte: "duel", contre: awa }, now()))).toMatch(/trêve/); expect(await dit(J.geste(u.awa!, id, { k: "loi", code: "prime" }, now()))).toMatch(/contraire/); await comptes(id);
  });
  it("une loi de victoire attend l'accord d'un adulte ; refusée, elle est remboursée", async () => {
    const s = (await part("awa", id)).spent; await J.geste(u.awa!, id, { k: "loi", code: "victoire", v: { victoire: "savoir" } }, tick()); expect((await vue("awa", id)).lois.find((l) => l.code === "victoire")).toMatchObject({ relecture: true }); expect((await vue("ben", id)).lois.some((l) => l.code === "victoire")).toBe(false); let b = await G.bilan(prof(), id, now()); const law = b.lois.find((l) => l.etat === "RELECTURE")!; expect(await code(G.relireLoi(adult("voisin", "TEACHER"), id, law.id, true, now()))).toBe(404);
    await G.relireLoi(prof(), id, law.id, false, tick()); expect((await part("awa", id)).spent).toBe(s); await J.geste(u.awa!, id, { k: "loi", code: "victoire", v: { victoire: "savoir" } }, tick()); b = await G.bilan(prof(), id, now()); await G.relireLoi(prof(), id, b.lois.find((l) => l.etat === "RELECTURE")!.id, true, tick()); expect((await vue("ben", id)).lois.some((l) => l.code === "victoire")).toBe(true); expect(await db.auditLog.count({ where: { action: "barrieres.law" } })).toBe(2);
  });
  it("l'enseignant voit le vrai nom de ses élèves, peut dissoudre une alliance, retirer un élève et le reprendre", async () => {
    await J.geste(u.awa!, id, { k: "proposer", a: ben, sorte: "alliance" }, tick()); await J.geste(u.ben!, id, { k: "repondre", id: (await vue("ben", id)).recues[0]!.id, oui: true }, tick()); const b = await G.bilan(prof(), id, now()); expect(b.eleves.map((e) => e.nom).sort()).toEqual(["Vrainom awa", "Vrainom ben", "Vrainom cid"]); expect(b.notions.length).toBeGreaterThan(0); await G.dissoudreAlliance(prof(), id, b.alliances[0]!.id, tick()); expect((await vue("awa", id)).alliances).toHaveLength(0);
    await G.exclure(prof(), id, ben, true, tick()); expect(await code(V.voir(u.ben!, id, { now: now() }))).toBe(404); expect(await code(C.entrer(u.ben!, id, now()))).toBe(403); await G.exclure(prof(), id, ben, false, tick()); expect((await vue("ben", id)).moi.statut).toBe("ACTIF"); expect(await code(G.bilan(adult("voisin", "TEACHER"), id, now()))).toBe(404);
  });
});

describe("le temps", () => {
  it("jours, guerriers, événements, missions et finale : tout avance sans personne, une seule fois, et finit par payer", async () => {
    await G.enregistrer(admin(), { campagne: { guerriers: 14, finale: 2 }, missions: { rythme: 1 }, evenements: { rythme: 2 } }, "essai du temps"); await db.barrierCampaign.updateMany({ data: { status: "ANNULEE", code: null } }); const id = await C.creerEntreAmis(u.fati!, { jours: 14, basket: {} }, now()); await jouer("fati", id, { sorte: "aller", vers: 0 });
    for (let d = 0; d < 11; d++) { await jouer("fati", id, { sorte: d % 3 ? "mission" : "territoire" }).catch(async (e: Error) => { if (!/capturé/.test(e.message)) throw e; await jouer("fati", id, { sorte: "evasion" }); }); tick(DAY); }
    let v = await vue("fati", id); expect(v.jour).toBe(12); const n = await db.barrierFeed.count({ where: { campaignId: id } }); await Promise.all([J.sync(id, now()), J.sync(id, now()), J.sync(id, now())]); expect(await db.barrierFeed.count({ where: { campaignId: id } })).toBe(n); const kinds = new Set((await db.barrierFeed.findMany({ where: { campaignId: id }, select: { kind: true } })).map((f) => f.kind)); for (const k of ["annonce", "evenement", "nouvelle-mission", "mission", "franchit", "territoire"]) expect([...kinds], k).toContain(k); await comptes(id);
    tick(DAY); v = await vue("fati", id); expect(v.roi).not.toBeNull(); expect(v.roi!.max).toBeGreaterThan(100); if (v.moi.captif) await jouer("fati", id, { sorte: "evasion" }); await jouer("fati", id, { sorte: "roi" }); expect((await vue("fati", id)).moi.stats.roi).toBeGreaterThan(0);
    const xp = (await db.student.findUniqueOrThrow({ where: { userId: u.fati! } })).xpTotal; tick(3 * DAY); v = await vue("fati", id); expect(v.status).toBe("FINIE"); expect(v.moi.xp).toBeGreaterThan(0); expect(v.classements.general[0]!.rang).toBe(1); const after = (await db.student.findUniqueOrThrow({ where: { userId: u.fati! } })).xpTotal; expect(after).toBeGreaterThanOrEqual(xp + v.moi.xp!); await J.sync(id, tick(DAY)); expect((await db.student.findUniqueOrThrow({ where: { userId: u.fati! } })).xpTotal).toBe(after); expect(await code(J.commencer(u.fati!, id, { sorte: "mission" }, now()))).toBe(409); await comptes(id); expect((await db.universeProgress.findFirstOrThrow({ where: { studentId: u.fati! } })).items).toContain("barrieres-premier-pas");
  });
  it("une campagne oubliée pendant des semaines se termine proprement, sans rejouer chaque jour des guerriers", async () => { await db.barrierCampaign.updateMany({ where: { status: "OUVERTE" }, data: { status: "ANNULEE", code: null } }); const id = await C.creerEntreAmis(u.fati!, { jours: 14, basket: {} }, now()); tick(60 * DAY); const v = await vue("fati", id); expect(v.status).toBe("FINIE"); expect(v.moi.points).toBe(0); expect(v.moi.xp).toBeNull(); });
});

describe("droits et triche", () => {
  it("la base elle-même refuse : écrire ses points, lire l'objectif, les pièges ou les questions d'un autre, réécrire le journal", async () => {
    await calme(); await db.barrierCampaign.updateMany({ where: { status: "OUVERTE" }, data: { status: "ANNULEE", code: null } }); const id = await classe(); for (const k of ["awa", "ben"]) { await C.entrer(u[k]!, id, now()); await jouer(k, id, { sorte: "aller", vers: 0 }); } await jouer("ben", id, { sorte: "embuscade" }); await J.commencer(u.ben!, id, { sorte: "mission" }, tick()); const ben = await part("ben", id);
    await asUserFor(db, u.awa!, async (tx) => {
      expect((await tx.barrierParticipant.findMany({ where: { campaignId: id } })).map((p) => p.studentId)).toEqual([u.awa]); expect(await tx.barrierTrial.count()).toBe(0); expect(await tx.barrierClash.count({ where: { campaignId: id } })).toBe(0); expect(await tx.barrierPoint.count({ where: { participantId: ben.id } })).toBe(0); expect(await tx.barrierFeed.count({ where: { campaignId: id, kind: "piege" } })).toBe(0); expect(await tx.barrierColony.count({ where: { campaignId: id } })).toBe(4); expect(await tx.barrierSetting.count()).toBe(0);
      expect((await tx.barrierParticipant.updateMany({ where: { campaignId: id }, data: { points: 9999 } })).count).toBe(0);
    }); expect(await code(asUserFor(db, u.awa!, (tx) => tx.barrierPoint.create({ data: { campaignId: id, participantId: ben.id, day: 1, delta: 500, kind: "GAIN", reason: "triche", balance: 500 } })))).not.toBeNull(); await asUserFor(db, u.eve!, async (tx) => expect(await tx.barrierCampaign.count({ where: { id } })).toBe(0));
    const line = await db.barrierPoint.findFirst({ where: { campaignId: id } }); if (line) { expect(await dit(db.barrierPoint.update({ where: { id: line.id }, data: { delta: 999 } }))).toMatch(/ne se modifie pas/); expect(await dit(db.barrierPoint.delete({ where: { id: line.id } }))).toMatch(/ne se modifie pas/); }
  });
  it("identifiants d'une autre campagne, choix inventés, texte libre : refusés", async () => { const id = (await db.barrierCampaign.findFirstOrThrow({ where: { status: "OUVERTE", format: "CLASSE" }, orderBy: { createdAt: "desc" } })).id, far = await db.barrierParticipant.findFirstOrThrow({ where: { campaignId: { not: id } } }); expect(await code(J.commencer(u.awa!, id, { sorte: "duel", contre: far.id }, now()))).toBe(409); expect(await code(J.commencer(u.awa!, id, { sorte: "gagner" }, now()))).toBe(409); expect(await code(J.geste(u.awa!, id, { k: "proposer", a: far.id, sorte: "alliance" }, now()))).toBe(409); expect(await code(J.geste(u.awa!, id, { k: "proposer", a: far.id, sorte: "viens au parc" }, now()))).toBe("ZodError"); expect(await code(J.commencer(u.eve!, id, { sorte: "mission" }, now()))).toBe(404); expect(await code(J.commencer(u.awa!, "x", { sorte: "mission" }, now()))).toBe(404); });
  it("les réglages : seul un administrateur les change, chaque version reste, une campagne commencée garde la sienne", async () => {
    expect(await code(G.enregistrer(prof(), {}, ""))).not.toBeNull(); expect(await dit(G.enregistrer(admin(), { valeur: { base: -4 } }, ""))).toMatch(/Rien n'a été enregistré/); const id = (await db.barrierCampaign.findFirstOrThrow({ where: { status: "OUVERTE", format: "CLASSE" }, orderBy: { createdAt: "desc" } })).id, before = (await db.barrierCampaign.findUniqueOrThrow({ where: { id } })).rules; const n = await G.enregistrer(admin(), { gains: { mission: 99 }, colonies: [{ code: "forge" }, { code: "jardin", seuil: 25 }] }, "essai"); expect((await G.reglages(admin())).version).toBe(n); expect((await db.barrierCampaign.findUniqueOrThrow({ where: { id } })).rules).toEqual(before);
    const neuve = await classe({ colonies: 2 }); expect((L.Reglages.parse((await db.barrierCampaign.findUniqueOrThrow({ where: { id: neuve } })).rules)).gains.mission).toBe(99); expect((await db.barrierColony.findMany({ where: { campaignId: neuve }, orderBy: { position: "asc" } })).map((c) => [c.code, c.threshold])).toEqual([["forge", 0], ["jardin", 25]]); expect(await G.reprendreVersion(admin(), 1)).toBe(n + 1);
  });
});
