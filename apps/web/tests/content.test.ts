/**
 * Circuit éditorial : import en brouillon, relecture obligatoire, droits par rôle (403),
 * et un chapitre d'une autre matière que les maths joué de bout en bout.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, type PrismaClient, type RoleCode } from "@p2/db";
import { ForbiddenError, type Actor } from "@/server/authz";
import { ContentError, chapterForReview, importPackage, listChapters, newVersion, publish, reviewChapter, submitChapter } from "@/server/content/service";
import { freshDb } from "./helpers";

let db: PrismaClient;
const a: Record<string, Actor> = {};
let chapterId = "";

async function actor(key: string, roles: RoleCode[]): Promise<Actor> {
  const u = await db.user.create({ data: { username: key, passwordHash: "x", profile: { create: { displayName: key } } } });
  for (const code of roles) {
    const role = await db.role.findUniqueOrThrow({ where: { code } });
    await db.userRole.create({ data: { userId: u.id, roleId: role.id } });
  }
  return { id: u.id, roles };
}

const englishPackage = () => ({
  format: "p2.chapter/1",
  curriculum: "CM-FR", level: "SECONDE", subject: "ANGLAIS", slug: "simple-past", title: "Simple past", order: 1,
  skills: [{ code: "EN2_PAST", name: "Simple past", order: 1 }],
  lessons: [{
    slug: "irregular", title: "Irregular verbs", order: 1, skill: "EN2_PAST",
    explanation: { intro: "Some verbs change.", blocks: [{ kind: "rule", title: "go", text: "go → went" }], completion: { correctNeeded: 1 } },
    workedExample: { statement: "I (go) home.", steps: ["go → went"], answer: "I went home." },
    exercises: [{
      kind: "static", key: "go", skill: "EN2_PAST", difficulty: 1,
      statement: { kind: "static", statement: "Yesterday she (go) to the market.", question: "Past of go?", input: "text" },
      answerSpec: { type: "SHORT_TEXT", accepted: ["went"] }, solution: { steps: ["go → went"] }, hints: ["It is irregular."],
    }],
  }],
});

beforeAll(async () => {
  db = await freshDb();
  await db.subject.create({ data: { code: "ANGLAIS", name: "Anglais" } });
  a.admin = await actor("admin", ["ADMIN"]);
  a.reviewer = await actor("relecteur", ["REVIEWER"]);
  a.reviewerAdmin = await actor("admin.relecteur", ["ADMIN", "REVIEWER"]);
  a.teacher = await actor("prof", ["TEACHER"]);
  a.student = await actor("eleve", ["STUDENT"]);
});
afterAll(async () => { await db.$disconnect(); });

describe("droits du circuit éditorial", () => {
  it("seul un administrateur importe ; le résultat est un brouillon invisible des élèves", async () => {
    for (const who of [a.reviewer!, a.teacher!, a.student!]) {
      await expect(importPackage(db, who, englishPackage())).rejects.toBeInstanceOf(ForbiddenError);
    }
    const r = await importPackage(db, a.admin!, englishPackage());
    chapterId = r!.chapterId;
    expect((await db.chapter.findUniqueOrThrow({ where: { id: chapterId } })).status).toBe("DRAFT");
    expect(await asUser(db, a.student!.id, (tx) => tx.lesson.count({ where: { chapterId } }))).toBe(0);
  });

  it("un fichier invalide renvoie la liste des problèmes, sans rien écrire", async () => {
    const bad = { ...englishPackage(), subject: "INCONNUE" };
    await expect(importPackage(db, a.admin!, bad)).rejects.toMatchObject({ status: 404 });
    await expect(importPackage(db, a.admin!, { format: "p2.chapter/1" })).rejects.toSatisfy(
      (e: unknown) => e instanceof ContentError && e.status === 400 && e.details.length > 0,
    );
    expect(await db.chapter.count()).toBe(1);
  });

  it("un brouillon ne se publie pas ; le relecteur ne voit que ce qui est en relecture", async () => {
    await expect(publish(db, a.admin!, chapterId)).rejects.toMatchObject({ status: 409 });
    expect(await listChapters(db, a.reviewer!)).toEqual([]);
    await expect(chapterForReview(db, a.reviewer!, chapterId)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(submitChapter(db, a.reviewer!, chapterId)).rejects.toBeInstanceOf(ForbiddenError);
    await submitChapter(db, a.admin!, chapterId);
    expect((await listChapters(db, a.reviewer!)).map((c) => c.id)).toEqual([chapterId]);
    const ch = await chapterForReview(db, a.reviewer!, chapterId);
    expect(ch.lessons[0]!.exercises[0]!.answerSpec).toMatchObject({ type: "SHORT_TEXT", accepted: ["went"] });
  });

  it("seul un relecteur donne un avis, jamais sur son propre chapitre ; une demande de modification exige un commentaire", async () => {
    await expect(reviewChapter(db, a.admin!, { chapterId, decision: "APPROVED" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(reviewChapter(db, a.teacher!, { chapterId, decision: "APPROVED" })).rejects.toBeInstanceOf(ForbiddenError);
    // L'administrateur auteur, même relecteur, ne relit pas son propre import.
    const own = await importPackage(db, a.reviewerAdmin!, { ...englishPackage(), slug: "own", skills: [{ code: "EN2_OWN", name: "Own", order: 1 }],
      lessons: englishPackage().lessons.map((l) => ({ ...l, skill: "EN2_OWN", exercises: l.exercises.map((x) => ({ ...x, skill: "EN2_OWN" })) })) });
    await submitChapter(db, a.admin!, own!.chapterId);
    expect((await listChapters(db, { id: a.reviewerAdmin!.id, roles: ["REVIEWER"] })).map((c) => c.id)).not.toContain(own!.chapterId);
    await expect(reviewChapter(db, a.reviewerAdmin!, { chapterId: own!.chapterId, decision: "APPROVED" })).rejects.toBeInstanceOf(ForbiddenError);

    await expect(reviewChapter(db, a.reviewer!, { chapterId, decision: "CHANGES_REQUESTED" })).rejects.toMatchObject({ status: 409 });
    await reviewChapter(db, a.reviewer!, { chapterId, decision: "CHANGES_REQUESTED", comment: "Ajouter un exercice sur see → saw." });
    expect((await db.chapter.findUniqueOrThrow({ where: { id: chapterId } })).status).toBe("DRAFT");
    // Renvoyé en brouillon : il quitte la liste du relecteur (seul reste le chapitre de l'autre auteur).
    expect((await listChapters(db, a.reviewer!)).map((c) => c.id)).toEqual([own!.chapterId]);
  });

  it("après approbation, l'administrateur publie et l'élève voit la leçon ; une nouvelle version la retire jusqu'à relecture", async () => {
    await submitChapter(db, a.admin!, chapterId);
    await reviewChapter(db, a.reviewer!, { chapterId, decision: "APPROVED" });
    await expect(publish(db, a.reviewer!, chapterId)).rejects.toBeInstanceOf(ForbiddenError);
    await publish(db, a.admin!, chapterId);
    expect(await asUser(db, a.student!.id, (tx) => tx.lesson.count({ where: { chapterId } }))).toBe(1);
    expect(await newVersion(db, a.admin!, chapterId)).toBe(2);
    expect(await asUser(db, a.student!.id, (tx) => tx.lesson.count({ where: { chapterId } }))).toBe(0);
    const actions = (await db.auditLog.findMany({ where: { entityId: chapterId }, orderBy: { createdAt: "asc" }, select: { action: true } })).map((x) => x.action);
    expect(actions).toEqual(["content.import", "content.submit", "content.request_changes", "content.submit", "content.approve", "content.publish", "content.new_version"]);
  });

  it("identifiant mal formé ou inconnu : 404, jamais d'erreur base", async () => {
    await expect(chapterForReview(db, a.admin!, "pas-un-uuid")).rejects.toMatchObject({ status: 404 });
    await expect(chapterForReview(db, a.admin!, "8f3c2f0e-5b1a-4c3d-9e7f-1a2b3c4d5e6f")).rejects.toMatchObject({ status: 404 });
  });
});
