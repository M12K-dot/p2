/**
 * L'épreuve ajoutée par l'élève. On prouve qu'elle reste à lui seul, que rien ne
 * s'ouvre sans l'abonnement, que la réponse attend son heure, et que les exercices
 * et l'épreuve blanche portent bien sur les leçons de son épreuve.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import type { SimpleSpec } from "@p2/pedagogy";
import { freshDb, levelId, makeReviewer, TEST_DB } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { publishJeux, seedJeux } from "../../../packages/db/prisma/seed-jeux";

process.env.DATABASE_URL = TEST_DB;
process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
process.env.IP_HASH_SALT = "sel-de-test-0123456789";

const { registerUser } = await import("@/server/auth/service");
const G = await import("@/server/billing/grants");
const learning = await import("@/server/learning/service");
const E = await import("@/server/epreuve/service");

const TEXTE = `LYCÉE DE BONABÉRI
Classe : 3e    Durée : 2 h

Exercice 1 (6 pts)
1. Calculer A = 5/6 − 7/6 × 3/14 et donner le résultat sous la forme d'une fraction irréductible. (2 pts)
2. Écrire B = √75 − 2√27 + 4√3 sous la forme a√3, où a est un entier. (2 pts)
3. Déterminer le PGCD de 252 et 180. (2 pts)

Exercice 2 (6 pts)
On donne E = (3x − 2)² − 16.
1. Développer, réduire et ordonner E. (2 pts)
2. Mettre E sous la forme d'un produit de facteurs du premier degré. (2 pts)
3. Énoncer la propriété de Thalès dans un triangle. (2 pts)
`;

const grants = new Map<string, string>();
let db: PrismaClient, n = 0, premium = "", adminId = "";
const d = () => ({ db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() });
async function student(level = "TROISIEME", curriculum = "CM-FR", open = true): Promise<string> {
  const id = (await registerUser(d(), { kind: "STUDENT", username: `epreuve.${++n}`, password: "maths2026a", displayName: `Eleve ${n}`, levelId: await levelId(db) })).userId;
  await db.student.update({ where: { userId: id }, data: { academicLevelId: await levelId(db, level, curriculum), trackId: null } });
  if (open) grants.set(id, (await G.giveAccess(db, { id: adminId, roles: ["ADMIN"] }, { userId: id, target: "compte", planId: premium, until: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10) })).id);
  return id;
}
const add = (id: string, text = TEXTE, now?: Date) => E.createPaper(id, { title: "Séquence 2", subject: "MATH", source: "TEXT", text }, now);
const later = () => new Date(Date.now() + E.ANSWERS_AFTER_MS + 1000);

const ideal = (s: SimpleSpec): unknown => (s.type === "MULTIPLE_CHOICE" ? s.correct : s.type === "ROOT_SET" ? (s.expected.length ? s.expected.join(" ; ") : "∅") : (s as { expected?: unknown }).expected);
const payload = (token: string) => JSON.parse(Buffer.from(token.split(".")[0]!, "base64url").toString()) as { e: string; s: number; d: 1 | 2 | 3; c: string; x: string };
const solve = async (e: string, s: number, k: 1 | 2 | 3) => {
  const spec = learning.instanceOf(await db.exercise.findUniqueOrThrow({ where: { id: e } }), s, k).spec;
  return spec.type === "MULTI_STEP" ? Object.fromEntries(spec.parts.map((x) => [x.id, ideal(x.spec)])) : ideal(spec as SimpleSpec);
};

let awa: string, bello: string, gratuit: string, paper: string;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db);
  await seedJeux(db);
  await publishJeux(db, await makeReviewer(db), { levels: ["TROISIEME", "QUATRIEME"] });
  const role = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  adminId = (await db.user.create({ data: { username: "admin.epreuve", passwordHash: "x", roles: { create: { roleId: role.id } } } })).id;
  premium = (await db.subscriptionPlan.create({ data: { code: "PREMIUM", name: "Premium", audience: "PARENT", priceAmount: 0, currency: "XAF", interval: "MONTH", features: {}, isPremium: true } })).id;
  awa = await student(); bello = await student(); gratuit = await student("TROISIEME", "CM-FR", false);
  paper = await add(awa);
}, 120_000);
afterAll(() => db?.$disconnect());

const questions = async (id: string, p: string, now?: Date) => (await E.paperView(id, p, now)).exercises.flatMap((x) => x.questions);

describe("déposer et comprendre", () => {
  it("découpe l'épreuve, reconnaît les leçons et garde le barème", async () => {
    const v = await E.paperView(awa, paper), q = v.exercises.flatMap((x) => x.questions);
    expect(q).toHaveLength(6);
    expect(q.map((x) => x.points)).toEqual([2, 2, 2, 2, 2, 2]);
    expect(q.map((x) => x.skill).slice(0, 5)).toEqual(["fraction-calcul", "radicaux", "pgcd-ppcm", "developper", "factoriser"]);
    expect(v.exercises.at(-1)!.statement).toContain("On donne E");
    expect(v.plan.length).toBeGreaterThanOrEqual(5);
  });
  it("la réponse calculée attend trois heures ; le cours, la méthode et un exemple s'ouvrent tout de suite", async () => {
    const q = (await questions(awa, paper))[0]!;
    const before = await E.questionView(awa, q.id), after = await E.questionView(awa, q.id, later());
    expect(before.answer).toBe("wait");
    expect(JSON.stringify(before)).not.toContain("7/12");
    expect(before.method!.exemple!.etapes.length).toBeGreaterThan(0);
    expect(before.course!.explanation.blocks.length).toBeGreaterThan(0);
    expect(after.answer).toMatchObject({ answer: expect.stringContaining("7/12") });
  });
  it("sans calcul sûr, aucune réponse n'est inventée", async () => {
    const q = (await questions(awa, paper))[5]!;
    expect((await E.questionView(awa, q.id, later())).answer).toBeNull();
  });
  it("corriger une question relance le calcul, et la leçon choisie par l'élève est gardée", async () => {
    const p = await add(awa), qs = await questions(awa, p);
    await E.chooseSkill(awa, qs[5]!.id, "thales");
    await E.editQuestion(awa, qs[2]!.id, "Déterminer le PGCD de 84 et 36.", "");
    const v = await E.questionView(awa, qs[2]!.id, later());
    expect(v.answer).toMatchObject({ answer: expect.stringContaining("12") });
    expect((await questions(awa, p))[5]).toMatchObject({ skill: "thales", confidence: "CHOSEN" });
    await expect(E.chooseSkill(awa, qs[5]!.id, "integrale")).rejects.toMatchObject({ status: 422 });
    await E.removeQuestion(awa, qs[0]!.id);
    expect(await questions(awa, p)).toHaveLength(5);
    await E.deletePaper(awa, p);
  });
  it("un texte sans question, trop de questions ou une matière fermée sont refusés avec une phrase claire", async () => {
    await expect(add(awa, "   \n  ")).rejects.toMatchObject({ status: 422 });
    await expect(add(awa, Array.from({ length: 90 }, (_, i) => `${i % 15 ? "" : `Exercice ${i / 15 + 1}\n`}${(i % 15) + 1}. Calculer ${i} + 1.`).join("\n"))).rejects.toMatchObject({ status: 422 });
    await expect(E.createPaper(awa, { title: "x", subject: "PHYSICS", source: "TEXT", text: TEXTE })).rejects.toMatchObject({ status: 422 });
  });
  it("chaque classe a ses matières : PCT en Troisième, physique et chimie séparées ensuite", async () => {
    expect((await E.paperList(awa)).subjects).toEqual(["MATH", "PCT"]);
    expect((await E.paperList(await student("SECONDE"))).subjects).toEqual(["MATH", "PHYSICS", "CHEMISTRY"]);
  });
  it("une épreuve d'un ancien moteur est recalculée à l'ouverture", async () => {
    await db.examPaper.update({ where: { id: paper }, data: { engineVersion: 0 } });
    await db.examQuestion.updateMany({ where: { paperId: paper }, data: { skill: null, confidence: "UNKNOWN" } });
    expect((await questions(awa, paper))[0]!.skill).toBe("fraction-calcul");
    expect((await db.examPaper.findUniqueOrThrow({ where: { id: paper } })).engineVersion).toBe(E.ENGINE_VERSION);
  });
});

describe("chacun son épreuve", () => {
  it("un autre élève premium ne voit, ne change, ne travaille ni ne supprime rien (403)", async () => {
    const q = (await questions(awa, paper))[0]!, mock = await E.startMock(awa, paper);
    const tries = [
      () => E.paperView(bello, paper), () => E.questionView(bello, q.id), () => E.renamePaper(bello, paper, "à moi"), () => E.deletePaper(bello, paper),
      () => E.editQuestion(bello, q.id, "x", ""), () => E.removeQuestion(bello, q.id), () => E.chooseSkill(bello, q.id, "thales"), () => E.startPractice(bello, q.id),
      () => E.reportAnswer(bello, q.id, ""), () => E.startMock(bello, paper), () => E.mockView(bello, mock), () => E.finishMock(bello, mock, {}, 0),
    ];
    for (const [i, f] of tries.entries()) await expect(f(), `essai ${i}`).rejects.toMatchObject({ status: 403 });
    await expect(E.paperView(awa, "pas-un-identifiant")).rejects.toMatchObject({ status: 403 });
    expect((await E.paperList(bello)).papers).toEqual([]);
    expect((await db.examPaper.findUniqueOrThrow({ where: { id: paper } })).title).toBe("Séquence 2");
  });
  it("la base elle-même refuse : ni un autre élève, ni un administrateur ne lit l'épreuve", async () => {
    for (const other of [bello, adminId]) expect(await asUser(db, other, async (tx) => [await tx.examPaper.count(), await tx.examQuestion.count(), await tx.examMock.count()])).toEqual([0, 0, 0]);
    await expect(asUser(db, bello, (tx) => tx.examQuestion.create({ data: { paperId: paper, studentId: bello, position: 99, label: "x", statement: "", body: "x" } }))).rejects.toThrow();
  });
});

describe("réservé à l'abonnement", () => {
  it("sans Premium, tout est refusé (402), sauf voir la liste et supprimer", async () => {
    await expect(add(gratuit)).rejects.toMatchObject({ status: 402, benefit: "epreuve" });
    expect(await E.paperList(gratuit)).toMatchObject({ open: false, papers: [] });
    const cadeau = await student(), p = await add(cadeau), q = (await questions(cadeau, p))[0]!, m = await E.startMock(cadeau, p);
    await G.revokeAccess(db, { id: adminId, roles: ["ADMIN"] }, grants.get(cadeau)!);
    expect((await E.paperList(cadeau)).open).toBe(false);
    for (const f of [() => E.paperView(cadeau, p), () => E.questionView(cadeau, q.id), () => E.startPractice(cadeau, q.id), () => E.startMock(cadeau, p), () => E.mockView(cadeau, m), () => E.finishMock(cadeau, m, {}, 0), () => E.editQuestion(cadeau, q.id, "1", "")]) await expect(f()).rejects.toMatchObject({ status: 402 });
    await E.deletePaper(cadeau, p);
    expect(await db.examQuestion.count({ where: { studentId: cadeau } })).toBe(0);
    expect(await db.examMock.count({ where: { studentId: cadeau } })).toBe(0);
  });
});

describe("exercices du même genre", () => {
  it("cinq réussites, du facile au difficile, et la leçon est prête", async () => {
    const q = (await questions(awa, paper))[1]!, levels: number[] = [];
    for (let i = 0; i < 5; i++) {
      const p = await E.startPractice(awa, q.id), t = payload(p.exercise.token);
      expect(t).toMatchObject({ c: "PRACTICE", x: q.id }); expect(p.step).toBe(i + 1);
      const row = await db.exercise.findUniqueOrThrow({ where: { id: t.e }, include: { chapter: { include: { academicLevel: true } } } });
      expect(row.generator).toMatch(/^(cas-|malin-)?radicaux\.fr\.v1$/); expect(row.chapter.academicLevel.code).toBe("TROISIEME");
      levels.push(t.d);
      const r = await learning.submitExercise(awa, p.exercise.token, await solve(t.e, t.s, t.d), 0, 1000, p.chapter);
      expect("verdict" in r && r.verdict.correct).toBe(true);
    }
    expect([...levels].sort()).toEqual(levels); expect(levels[0]).toBe(1);
    expect((await questions(awa, paper))[1]!.understood).toBe(false);
    expect((await E.startPractice(awa, q.id)).done).toBe(5);
    expect((await questions(awa, paper))[1]).toMatchObject({ understood: true, done: 5 });
  });
});

describe("épreuve blanche", () => {
  it("suit les leçons de l'épreuve, se corrige en une fois et donne une note sur 20", async () => {
    const p = await add(awa), id = await E.startMock(awa, p), v = await E.mockView(awa, id);
    expect(await E.startMock(awa, p)).toBe(id);
    if (v.finished) throw new Error("copie déjà rendue");
    expect(v.items.length).toBeGreaterThanOrEqual(5); expect(v.expired).toBe(false);
    expect(v.items.every((x) => !x.exercise.token.includes(".") && x.exercise.hints.length === 0)).toBe(true);
    const items = (await db.examMock.findUniqueOrThrow({ where: { id } })).items as { e: string; s: number; d: 1 | 2 | 3; p: number }[];
    const answers = Object.fromEntries(await Promise.all(items.slice(0, -1).map(async (it, i) => [String(i), await solve(it.e, it.s, it.d)] as const)));
    const r = await E.finishMock(awa, id, answers, 60_000);
    const total = items.reduce((a, b) => a + b.p, 0), got = total - items.at(-1)!.p;
    expect(r).toEqual({ score: Math.round((got / total) * 80) / 4 });
    expect(await E.finishMock(awa, id, {}, 0)).toEqual(r);
    const done = await E.mockView(awa, id);
    if (!done.finished) throw new Error("copie non corrigée");
    expect(done.results.map((x) => x.correct)).toEqual([...items.slice(0, -1).map(() => true), false]);
    expect(done.results.at(-1)!).toMatchObject({ answered: false }); expect(done.results.every((x) => x.solution.length > 0)).toBe(true);
    expect((await E.paperView(awa, p)).mocks[0]).toMatchObject({ id, score: (r as { score: number }).score });
  });
  it("une copie de plus d'un jour ne se rend plus, et une nouvelle la remplace", async () => {
    const p = await add(bello), old = await E.startMock(bello, p, new Date(Date.now() - 24 * 3600_000));
    expect(await E.mockView(bello, old)).toMatchObject({ finished: false, expired: true });
    await expect(E.finishMock(bello, old, {}, 0)).rejects.toMatchObject({ status: 409 });
    expect(await E.startMock(bello, p)).not.toBe(old);
  });
});

describe("signaler une réponse et limites", () => {
  it("l'administration reçoit la question, une seule fois, et la classe", async () => {
    const q = (await questions(awa, paper))[0]!;
    await E.reportAnswer(awa, q.id, "Je trouve autre chose.");
    await expect(E.reportAnswer(awa, q.id, "")).rejects.toMatchObject({ status: 409 });
    const [r] = await E.openReports(adminId);
    expect(r).toMatchObject({ comment: "Je trouve autre chose.", level: "TROISIEME" }); expect(r!.answer).toContain("7/12");
    expect(await E.openReports(bello)).toEqual([]);
    await expect(E.resolveReport(bello, r!.id)).rejects.toMatchObject({ status: 404 });
    await E.resolveReport(adminId, r!.id);
    expect(await E.openReports(adminId)).toEqual([]);
  });
  it("dix épreuves par jour au plus, même lancées ensemble", async () => {
    const id = await student(), r = await Promise.allSettled(Array.from({ length: 12 }, () => add(id)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(E.LIMITS.perDay);
    await expect(add(id)).rejects.toMatchObject({ status: 422 });
  }, 60_000);
  it("en anglais, tout est en anglais", async () => {
    const id = await student("FORM_5", "CM-EN");
    const p = await E.createPaper(id, { title: "", subject: "MATH", source: "TEXT", text: "1. Factorise completely 3x² − 48. (3 marks)\n2. Evaluate (4.2 × 10^5) ÷ (7 × 10^−2), leaving your answer in standard form." });
    const v = await E.paperView(id, p), q = await E.questionView(id, v.exercises[0]!.questions[0]!.id, later());
    expect(v.title).toBe("My paper"); expect(JSON.stringify([q.answer, q.method, q.skillName])).not.toMatch(/[éèà«»]/);
    await expect(E.deletePaper(id, paper)).rejects.toThrow("This paper is not yours");
  });
});

it("les textes existent dans les deux langues, sans français dans l'anglais", async () => {
  const { MESSAGES } = await import("@/i18n/messages");
  const flat = (x: unknown): string[] => (typeof x === "string" ? [x] : typeof x === "function" ? [String((x as (...a: unknown[]) => unknown)("2", "3"))] : Array.isArray(x) ? x.flatMap(flat) : Object.values(x as object).flatMap(flat));
  for (const t of flat({ ...MESSAGES.en.epreuve, mock: { ...MESSAGES.en.epreuve.mock } })) expect(t, t).not.toMatch(/[éèàçœ«»]|\b(le|la|les|une|des|dans|leçon)\b/i);
  expect(flat(MESSAGES.fr.epreuve).length).toBe(flat(MESSAGES.en.epreuve).length);
  expect(JSON.stringify(flat([MESSAGES.fr.epreuve, MESSAGES.en.epreuve]))).not.toContain("—");
});
