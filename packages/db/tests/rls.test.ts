/**
 * Tests RLS exécutés sur un vrai PostgreSQL (base p2_test, migrations appliquées).
 * Objectif : prouver qu'un utilisateur ne peut jamais lire ou modifier les
 * données d'un autre, même si le code applicatif oubliait un contrôle.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { asUser, createPrisma, publishChapter, recordReview, returnSyllabusToReview, reviewSyllabus, startNewVersion, submitForReview, type PrismaClient } from "../src/index";

const URL = process.env.TEST_DATABASE_URL ?? "postgresql://postgres@127.0.0.1:54329/p2_test";
let prisma: PrismaClient;
let raw: pg.Client;

const ids: Record<string, string> = {};

async function mkUser(key: string, roles: string[]) {
  const u = await prisma.user.create({
    data: { username: `${key}-${Date.now()}`, passwordHash: "x", profile: { create: { displayName: key } } },
  });
  ids[key] = u.id;
  for (const code of roles) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: code as never } });
    await prisma.userRole.create({ data: { userId: u.id, roleId: role.id } });
  }
  return u.id;
}

beforeAll(async () => {
  prisma = createPrisma(URL);
  raw = new pg.Client({ connectionString: URL });
  await raw.connect();
  // Base de test vierge à chaque exécution.
  const { rows } = await raw.query(
    "select string_agg(format('%I', tablename), ',') t from pg_tables where schemaname='public' and tablename <> '_prisma_migrations'",
  );
  await raw.query(`truncate ${rows[0].t} restart identity cascade`);
  for (const code of ["STUDENT", "PARENT", "TEACHER", "SCHOOL_ADMIN", "ADMIN", "REVIEWER"]) {
    await prisma.role.create({ data: { code: code as never, label: code } });
  }

  const level = await prisma.academicLevel.create({
    data: { code: "SECONDE", name: "Seconde", order: 1, curriculum: { create: { code: "CM-FR", name: "Cameroun francophone", countryCode: "CM" } } },
  });
  const subject = await prisma.subject.create({ data: { code: "MATH", name: "Mathématiques" } });
  const chapter = await prisma.chapter.create({
    data: { subjectId: subject.id, academicLevelId: level.id, slug: "eq2", title: "Équations du second degré", order: 1, status: "IN_REVIEW" },
  });
  const draft = await prisma.chapter.create({
    data: { subjectId: subject.id, academicLevelId: level.id, slug: "brouillon", title: "Brouillon", order: 2, status: "DRAFT" },
  });
  ids.draftChapter = draft.id;
  const skill = await prisma.skill.create({ data: { chapterId: chapter.id, code: "EQ2.DELTA", name: "Discriminant", order: 1 } });
  const exercise = await prisma.exercise.create({
    data: { chapterId: chapter.id, skillId: skill.id, type: "NUMERIC", difficulty: 1, statement: {}, answerSpec: {}, solution: {}, status: "IN_REVIEW" },
  });
  // Publication par le seul chemin autorisé : approbation d'un relecteur.
  const reviewer = await mkUser("reviewer", ["REVIEWER"]);
  await recordReview(prisma, { chapterId: chapter.id, reviewerUserId: reviewer, decision: "APPROVED" });
  await publishChapter(prisma, chapter.id);
  ids.level = level.id;
  ids.subject = subject.id;

  for (const k of ["studentA", "studentB"]) {
    const id = await mkUser(k, ["STUDENT"]);
    await prisma.student.create({ data: { userId: id, pseudonym: `${k}-pseudo`, academicLevelId: level.id } });
  }
  for (const k of ["parentA", "parentPending"]) {
    const id = await mkUser(k, ["PARENT"]);
    await prisma.parent.create({ data: { userId: id } });
  }
  await prisma.parentStudentLink.create({ data: { parentId: ids.parentA!, studentId: ids.studentA!, status: "ACTIVE", linkedAt: new Date() } });
  await prisma.parentStudentLink.create({ data: { parentId: ids.parentPending!, studentId: ids.studentA!, status: "PENDING" } });

  const s1 = await prisma.school.create({ data: { name: "Lycée de Bonamoussadi" } });
  const s2 = await prisma.school.create({ data: { name: "Lycée Leclerc" } });
  ids.school1 = s1.id;
  ids.school2 = s2.id;
  for (const k of ["teacherA", "teacherB"]) {
    const id = await mkUser(k, ["TEACHER"]);
    await prisma.teacher.create({ data: { userId: id } });
  }
  const schoolAdmin = await mkUser("schoolAdmin1", ["SCHOOL_ADMIN"]);
  await prisma.schoolMembership.create({ data: { schoolId: s1.id, userId: schoolAdmin, role: "SCHOOL_ADMIN" } });
  await prisma.schoolMembership.create({ data: { schoolId: s1.id, userId: ids.teacherA!, role: "TEACHER" } });
  const cls = await prisma.class.create({
    data: { teacherId: ids.teacherA!, schoolId: s1.id, academicLevelId: level.id, name: "2nde C", schoolYear: "2026-2027" },
  });
  ids.classA = cls.id;
  await prisma.classMembership.create({ data: { classId: cls.id, studentId: ids.studentA!, status: "ACTIVE", joinedAt: new Date() } });

  await mkUser("admin", ["ADMIN"]);

  const att = await prisma.exerciseAttempt.create({
    data: {
      studentId: ids.studentA!, exerciseId: exercise.id, exerciseVersion: 1, context: "PRACTICE",
      answer: { value: "1" }, isCorrect: true, score: 1, durationMs: 4000,
    },
  });
  ids.attemptA = att.id;
  ids.exercise = exercise.id;

  const plan = await prisma.subscriptionPlan.create({
    data: { code: "PARENT_MONTHLY", name: "Parent", audience: "PARENT", priceAmount: 3000, interval: "MONTH", features: {}, isActive: true },
  });
  const sub = await prisma.subscription.create({
    data: { planId: plan.id, ownerUserId: ids.parentA!, status: "ACTIVE", planSnapshot: {} },
  });
  ids.subscription = sub.id;
  await prisma.subscriptionSeat.create({ data: { subscriptionId: sub.id, studentId: ids.studentA! } });
});

afterAll(async () => {
  await prisma?.$disconnect();
  await raw?.end();
});

describe("couverture RLS", () => {
  it("RLS est activée sur toutes les tables applicatives", async () => {
    const { rows } = await raw.query(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
       where n.nspname='public' and c.relkind='r' and c.relname <> '_prisma_migrations' and not c.relrowsecurity`,
    );
    expect(rows.map((r) => r.relname)).toEqual([]);
  });

  it("seules les tables de secrets/compteurs n'ont aucune policy (accès système uniquement)", async () => {
    const { rows } = await raw.query(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
       where n.nspname='public' and c.relkind='r' and c.relname <> '_prisma_migrations'
         and not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname)
       order by 1`,
    );
    expect(rows.map((r) => r.relname)).toEqual(["password_reset_tokens", "rate_limit_buckets", "totp_factors", "totp_recovery_codes", "webauthn_challenges"]);
  });

  it("anon n'a accès à aucune table", async () => {
    await raw.query("begin; set local role anon");
    await expect(raw.query("select * from users")).rejects.toThrow(/permission denied/);
    await raw.query("rollback");
  });
});

describe("isolation des données élèves (anti-IDOR au niveau base)", () => {
  const attemptsVisibleTo = (who: string) =>
    asUser(prisma, ids[who]!, (tx) => tx.exerciseAttempt.findMany({ where: { id: ids.attemptA! } }));

  it("l'élève voit ses propres tentatives", async () => {
    expect(await attemptsVisibleTo("studentA")).toHaveLength(1);
  });
  it("un autre élève ne voit jamais les tentatives de A", async () => {
    expect(await attemptsVisibleTo("studentB")).toHaveLength(0);
    const all = await asUser(prisma, ids.studentB!, (tx) => tx.exerciseAttempt.findMany());
    expect(all).toHaveLength(0);
  });
  it("le parent lié (lien actif) voit les tentatives de son enfant", async () => {
    expect(await attemptsVisibleTo("parentA")).toHaveLength(1);
  });
  it("un parent dont le lien est en attente ne voit rien", async () => {
    expect(await attemptsVisibleTo("parentPending")).toHaveLength(0);
  });
  it("l'enseignant de la classe voit ; un autre enseignant non", async () => {
    expect(await attemptsVisibleTo("teacherA")).toHaveLength(1);
    expect(await attemptsVisibleTo("teacherB")).toHaveLength(0);
  });
  it("l'administrateur voit", async () => {
    expect(await attemptsVisibleTo("admin")).toHaveLength(1);
  });
  it("un élève ne peut pas lire le profil d'un autre élève", async () => {
    const p = await asUser(prisma, ids.studentB!, (tx) => tx.userProfile.findMany({ where: { userId: ids.studentA! } }));
    expect(p).toHaveLength(0);
  });
});

describe("écritures protégées", () => {
  it("un élève ne peut pas insérer lui-même une tentative (score calculé par le serveur)", async () => {
    await expect(
      asUser(prisma, ids.studentA!, (tx) =>
        tx.exerciseAttempt.create({
          data: { studentId: ids.studentA!, exerciseId: ids.exercise!, exerciseVersion: 1, context: "PRACTICE", answer: {}, isCorrect: true, score: 1, durationMs: 1 },
        }),
      ),
    ).rejects.toThrow(/row-level security/);
  });
  it("un élève ne peut pas modifier son XP", async () => {
    const r = await asUser(prisma, ids.studentA!, (tx) =>
      tx.student.updateMany({ where: { userId: ids.studentA! }, data: { xpTotal: 999999 } }),
    );
    expect(r.count).toBe(0);
    const s = await prisma.student.findUniqueOrThrow({ where: { userId: ids.studentA! } });
    expect(s.xpTotal).toBe(0);
  });
  it("un utilisateur ne peut pas s'attribuer le rôle ADMIN", async () => {
    const admin = await prisma.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
    await expect(
      asUser(prisma, ids.studentA!, (tx) => tx.userRole.create({ data: { userId: ids.studentA!, roleId: admin.id } })),
    ).rejects.toThrow(/row-level security/);
  });
  it("le journal d'audit est en ajout seul", async () => {
    const log = await prisma.auditLog.create({ data: { action: "test", entityType: "x" } });
    await expect(prisma.auditLog.update({ where: { id: log.id }, data: { action: "falsifié" } })).rejects.toThrow(/ajout seul/);
  });
});

describe("épreuves ajoutées par un élève : à lui seul, pour les quatre opérations", () => {
  const paper = (studentId: string) => ({ studentId, title: "Séquence 2", subjectCode: "MATH", lang: "fr", curriculumCode: "CM-FR", levelCode: "SECONDE", rawText: "1. Calculer 2 + 3.", engineVersion: 1, answersAt: new Date() });
  let p = "", q = "", m = "";
  beforeAll(async () => {
    [p, q, m] = await asUser(prisma, ids.studentA!, async (tx) => {
      const a = await tx.examPaper.create({ data: paper(ids.studentA!) }), b = await tx.examQuestion.create({ data: { paperId: a.id, studentId: ids.studentA!, position: 0, label: "1.", statement: "", body: "Calculer 2 + 3." } });
      return [a.id, b.id, (await tx.examMock.create({ data: { paperId: a.id, studentId: ids.studentA!, items: [], durationMinutes: 30 } })).id] as const;
    }) as [string, string, string];
  });
  it.each(["studentB", "parentA", "teacherA", "schoolAdmin1", "reviewer", "admin"])("%s ne lit, ne change et ne supprime rien", async (k) => {
    await asUser(prisma, ids[k]!, async (tx) => {
      expect([await tx.examPaper.count(), await tx.examQuestion.count(), await tx.examMock.count()]).toEqual([0, 0, 0]);
      expect((await tx.examPaper.updateMany({ where: { id: p }, data: { title: "volé" } })).count).toBe(0);
      expect((await tx.examQuestion.updateMany({ where: { id: q }, data: { body: "volé" } })).count).toBe(0);
      expect((await tx.examMock.updateMany({ where: { id: m }, data: { score: 20 } })).count).toBe(0);
      expect((await tx.examPaper.deleteMany({ where: { id: p } })).count + (await tx.examQuestion.deleteMany({ where: { id: q } })).count + (await tx.examMock.deleteMany({ where: { id: m } })).count).toBe(0);
    });
    expect((await prisma.examPaper.findUniqueOrThrow({ where: { id: p } })).title).toBe("Séquence 2");
  });
  it("personne ne dépose au nom d'un autre, ni n'accroche une question à l'épreuve d'un autre", async () => {
    await expect(asUser(prisma, ids.studentB!, (tx) => tx.examPaper.create({ data: paper(ids.studentA!) }))).rejects.toThrow();
    await expect(asUser(prisma, ids.studentB!, (tx) => tx.examQuestion.create({ data: { paperId: p, studentId: ids.studentA!, position: 1, label: "2.", statement: "", body: "x" } }))).rejects.toThrow();
    // même en se nommant lui-même, la clé composée refuse
    await expect(asUser(prisma, ids.studentB!, (tx) => tx.examQuestion.create({ data: { paperId: p, studentId: ids.studentB!, position: 1, label: "2.", statement: "", body: "x" } }))).rejects.toThrow();
    await expect(asUser(prisma, ids.studentA!, (tx) => tx.examPaper.update({ where: { id: p }, data: { studentId: ids.studentB! } }))).rejects.toThrow();
  });
  it("un signalement vient de l'élève de la question ; l'administration le lit et le clôt, l'élève ne le clôt pas", async () => {
    const report = (studentId: string) => ({ studentId, questionId: q, subjectCode: "MATH", levelCode: "SECONDE", lang: "fr", statement: "", body: "Calculer 2 + 3." });
    await expect(asUser(prisma, ids.studentB!, (tx) => tx.examQuestionReport.create({ data: report(ids.studentB!) }))).rejects.toThrow();
    const r = await asUser(prisma, ids.studentA!, (tx) => tx.examQuestionReport.create({ data: report(ids.studentA!) }));
    expect((await asUser(prisma, ids.studentA!, (tx) => tx.examQuestionReport.updateMany({ where: { id: r.id }, data: { resolvedAt: new Date() } }))).count).toBe(0);
    for (const k of ["studentB", "teacherA", "parentA"]) expect(await asUser(prisma, ids[k]!, (tx) => tx.examQuestionReport.count())).toBe(0);
    expect((await asUser(prisma, ids.admin!, (tx) => tx.examQuestionReport.updateMany({ where: { id: r.id }, data: { resolvedAt: new Date() } }))).count).toBe(1);
  });
  it("l'élève supprime son épreuve : questions et copies partent avec, le signalement perd son lien", async () => {
    await asUser(prisma, ids.studentA!, (tx) => tx.examPaper.delete({ where: { id: p } }));
    expect([await prisma.examPaper.count(), await prisma.examQuestion.count(), await prisma.examMock.count()]).toEqual([0, 0, 0]);
    expect((await prisma.examQuestionReport.findFirstOrThrow()).questionId).toBeNull();
  });
});

describe("Les Cités Libres : un monde tenu par le serveur", () => {
  let w = "";
  beforeAll(async () => {
    w = (await prisma.freeWorld.create({ data: { academicLevelId: ids.level!, seed: 7, week: 1, state: { graine: 7 } } })).id;
    await prisma.freeMember.create({ data: { worldId: w, studentId: ids.studentA!, city: 0, movedWeek: 1, activeWeek: 1 } });
    await prisma.freeBallot.create({ data: { worldId: w, studentId: ids.studentA!, city: 0, week: 1, topic: "loi", choice: 3 } });
  });
  it("personne ne lit l'état du monde, qui contient sa graine ; l'administration oui", async () => {
    for (const k of ["studentA", "studentB", "teacherA", "parentA"]) expect(await asUser(prisma, ids[k]!, (tx) => tx.freeWorld.count())).toBe(0);
    expect(await asUser(prisma, ids.admin!, (tx) => tx.freeWorld.count())).toBe(1);
  });
  it("un bulletin n'est lu que par l'élève qui l'a mis ; sa fiche, par lui, son parent et son enseignant", async () => {
    const see = (k: string) => asUser(prisma, ids[k]!, async (tx) => [await tx.freeBallot.count(), await tx.freeMember.count()]);
    expect(await see("studentA")).toEqual([1, 1]); expect(await see("teacherA")).toEqual([0, 1]); expect(await see("parentA")).toEqual([0, 1]); expect(await see("admin")).toEqual([0, 1]);
    for (const k of ["studentB", "teacherB", "parentPending"]) expect(await see(k)).toEqual([0, 0]);
  });
  it("aucun élève n'écrit dans le monde, pas même sur sa propre fiche", async () => {
    await expect(asUser(prisma, ids.studentA!, (tx) => tx.freeBallot.create({ data: { worldId: w, studentId: ids.studentA!, city: 0, week: 2, topic: "loi", choice: 1 } }))).rejects.toThrow();
    await expect(asUser(prisma, ids.studentB!, (tx) => tx.freeMember.create({ data: { worldId: w, studentId: ids.studentB!, city: 0, movedWeek: 1, activeWeek: 1 } }))).rejects.toThrow();
    await asUser(prisma, ids.studentA!, async (tx) => { expect((await tx.freeMember.updateMany({ data: { goods: [99, 99, 99, 99] } })).count).toBe(0); expect((await tx.freeWorld.updateMany({ data: { week: 9 } })).count).toBe(0); expect((await tx.freeBallot.deleteMany()).count).toBe(0); });
  });
  it("la base refuse un monde sans maître, un vote en double et des biens négatifs", async () => {
    await expect(prisma.freeWorld.create({ data: { seed: 7, week: 1, state: {} } })).rejects.toThrow();
    await expect(prisma.freeBallot.create({ data: { worldId: w, studentId: ids.studentA!, city: 0, week: 1, topic: "loi", choice: 1 } })).rejects.toThrow();
    await expect(prisma.freeMember.updateMany({ data: { goods: [-1, 0, 0, 0] } })).rejects.toThrow();
    await expect(prisma.freeMember.updateMany({ data: { goods: [1, 2] } })).rejects.toThrow();
  });
});

describe("isolation entre établissements et contenus", () => {
  it("l'admin d'un établissement ne voit pas un autre établissement", async () => {
    const schools = await asUser(prisma, ids.schoolAdmin1!, (tx) => tx.school.findMany());
    expect(schools.map((s) => s.id)).toEqual([ids.school1]);
  });
  it("un enseignant ne peut pas créer de classe dans un établissement dont il n'est pas membre", async () => {
    const level = await prisma.academicLevel.findFirstOrThrow();
    await expect(
      asUser(prisma, ids.teacherA!, (tx) =>
        tx.class.create({ data: { teacherId: ids.teacherA!, schoolId: ids.school2!, academicLevelId: level.id, name: "x", schoolYear: "2026" } }),
      ),
    ).rejects.toThrow(/row-level security/);
  });
  it("un élève voit sa classe, pas une autre", async () => {
    const a = await asUser(prisma, ids.studentA!, (tx) => tx.class.findMany());
    const b = await asUser(prisma, ids.studentB!, (tx) => tx.class.findMany());
    expect(a.map((c) => c.id)).toEqual([ids.classA]);
    expect(b).toHaveLength(0);
  });
  it("les chapitres en brouillon sont invisibles hors administration", async () => {
    const s = await asUser(prisma, ids.studentA!, (tx) => tx.chapter.findMany({ where: { id: ids.draftChapter! } }));
    const a = await asUser(prisma, ids.admin!, (tx) => tx.chapter.findMany({ where: { id: ids.draftChapter! } }));
    expect(s).toHaveLength(0);
    expect(a).toHaveLength(1);
  });
});

describe("responsable d'établissement", () => {
  it("voit les élèves des classes actives de son établissement, et seulement eux", async () => {
    // studentA est dans la classe 2nde C du lycée 1 ; studentB n'y est pas.
    const seen = await asUser(prisma, ids.schoolAdmin1!, (tx) => tx.student.findMany({ select: { userId: true } }));
    expect(seen.map((x) => x.userId)).toEqual([ids.studentA]);
    expect(await asUser(prisma, ids.schoolAdmin1!, (tx) => tx.exerciseAttempt.count({ where: { studentId: ids.studentA! } }))).toBeGreaterThan(0);
    expect(await asUser(prisma, ids.schoolAdmin1!, (tx) => tx.classMembership.count())).toBe(1);
    // Classe archivée : la vue disparaît.
    await prisma.class.update({ where: { id: ids.classA! }, data: { archivedAt: new Date() } });
    expect(await asUser(prisma, ids.schoolAdmin1!, (tx) => tx.student.count())).toBe(0);
    await prisma.class.update({ where: { id: ids.classA! }, data: { archivedAt: null } });
  });
});

describe("abonnements", () => {
  it("le titulaire et l'élève bénéficiaire voient l'abonnement ; un tiers non", async () => {
    const see = (k: string) => asUser(prisma, ids[k]!, (tx) => tx.subscription.findMany({ where: { id: ids.subscription! } }));
    expect(await see("parentA")).toHaveLength(1);
    expect(await see("studentA")).toHaveLength(1);
    expect(await see("studentB")).toHaveLength(0);
    expect(await see("parentPending")).toHaveLength(0);
  });
  it("un parent ne peut pas s'activer un abonnement lui-même", async () => {
    const r = await asUser(prisma, ids.parentA!, (tx) =>
      tx.subscription.updateMany({ where: { id: ids.subscription! }, data: { status: "CANCELED" } }),
    );
    expect(r.count).toBe(0);
  });
});

describe("relecture pédagogique obligatoire avant publication", () => {
  const mkChapter = async (slug: string, authorUserId?: string) =>
    (await prisma.chapter.create({
      data: { subjectId: ids.subject!, academicLevelId: ids.level!, slug, title: slug, order: 9, status: "DRAFT", authorUserId: authorUserId ?? null },
    })).id;

  it("la base refuse un chapitre créé directement publié, même par le client système", async () => {
    await expect(prisma.chapter.create({
      data: { subjectId: ids.subject!, academicLevelId: ids.level!, slug: "direct", title: "x", order: 9, status: "PUBLISHED" },
    })).rejects.toThrow(/Publication refusée/);
  });
  it("la base refuse de publier une version non approuvée", async () => {
    const id = await mkChapter("non-relu");
    await submitForReview(prisma, id);
    await expect(prisma.chapter.update({ where: { id }, data: { status: "PUBLISHED" } })).rejects.toThrow(/Publication refusée/);
    await expect(publishChapter(prisma, id)).rejects.toMatchObject({ code: "NOT_APPROVED" });
  });
  it("seul un relecteur peut donner un avis, jamais l'auteur, et seulement sur la version courante", async () => {
    const author = await mkUser("authorReviewer", ["ADMIN", "REVIEWER"]);
    const id = await mkChapter("auteur", author);
    await submitForReview(prisma, id);
    await expect(prisma.contentReview.create({ data: { chapterId: id, chapterVersion: 1, reviewerUserId: ids.teacherA!, decision: "APPROVED" } }))
      .rejects.toThrow(/Seul un relecteur/);
    await expect(prisma.contentReview.create({ data: { chapterId: id, chapterVersion: 1, reviewerUserId: author, decision: "APPROVED" } }))
      .rejects.toThrow(/propre chapitre/);
    await expect(prisma.contentReview.create({ data: { chapterId: id, chapterVersion: 2, reviewerUserId: ids.reviewer!, decision: "APPROVED" } }))
      .rejects.toThrow(/version courante/);
  });
  it("un relecteur ne peut pas signer un avis au nom d'un autre (RLS)", async () => {
    const id = await mkChapter("usurpation");
    await submitForReview(prisma, id);
    const other = await mkUser("reviewer2", ["REVIEWER"]);
    await expect(asUser(prisma, ids.reviewer!, (tx) =>
      tx.contentReview.create({ data: { chapterId: id, chapterVersion: 1, reviewerUserId: other, decision: "APPROVED" } }),
    )).rejects.toThrow();
    const own = await asUser(prisma, ids.reviewer!, (tx) =>
      tx.contentReview.create({ data: { chapterId: id, chapterVersion: 1, reviewerUserId: ids.reviewer!, decision: "APPROVED" } }));
    expect(own.id).toBeTruthy();
  });
  it("une demande de modification après une approbation bloque la publication et renvoie en brouillon", async () => {
    const id = await mkChapter("revirement");
    await submitForReview(prisma, id);
    await recordReview(prisma, { chapterId: id, reviewerUserId: ids.reviewer!, decision: "APPROVED" });
    const other = await mkUser("reviewer3", ["REVIEWER"]);
    await expect(recordReview(prisma, { chapterId: id, reviewerUserId: other, decision: "CHANGES_REQUESTED" })).rejects.toThrow(/dire quoi changer/);
    await recordReview(prisma, { chapterId: id, reviewerUserId: other, decision: "CHANGES_REQUESTED", comment: "Notation de Δ à revoir" });
    expect((await prisma.chapter.findUniqueOrThrow({ where: { id } })).status).toBe("DRAFT");
    await prisma.$executeRawUnsafe(`update chapters set status='IN_REVIEW' where id='${id}'`);
    await expect(prisma.chapter.update({ where: { id }, data: { status: "PUBLISHED" } })).rejects.toThrow(/Publication refusée/);
  });
  it("les avis ne sont ni modifiés ni supprimés", async () => {
    await expect(raw.query("update content_reviews set comment='x'")).rejects.toThrow(/ajout seul/);
    await expect(raw.query("delete from content_reviews")).rejects.toThrow(/ajout seul/);
  });
  it("un chapitre en relecture est lisible par un relecteur, pas par un élève", async () => {
    const id = await mkChapter("lecture-relecteur");
    await submitForReview(prisma, id);
    expect(await asUser(prisma, ids.reviewer!, (tx) => tx.chapter.count({ where: { id } }))).toBe(1);
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.chapter.count({ where: { id } }))).toBe(0);
  });
  it("une nouvelle version cache le chapitre et ses exercices jusqu'à une nouvelle relecture", async () => {
    const id = await mkChapter("versionne");
    const sk = await prisma.skill.create({ data: { chapterId: id, code: "V.1", name: "v", order: 1 } });
    const ex = await prisma.exercise.create({ data: { chapterId: id, skillId: sk.id, type: "NUMERIC", difficulty: 1, statement: {}, answerSpec: {}, solution: {}, status: "DRAFT" } });
    await submitForReview(prisma, id);
    await recordReview(prisma, { chapterId: id, reviewerUserId: ids.reviewer!, decision: "APPROVED" });
    await publishChapter(prisma, id);
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.exercise.count({ where: { id: ex.id } }))).toBe(1);
    expect(await startNewVersion(prisma, id)).toBe(2);
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.exercise.count({ where: { id: ex.id } }))).toBe(0);
    await submitForReview(prisma, id);
    await expect(publishChapter(prisma, id)).rejects.toMatchObject({ code: "NOT_APPROVED" });
  });
});

describe("programmes, séries et carte des matières", () => {
  it("une série doit être ouverte dans la classe de l'élève ou de la classe", async () => {
    const cur = await prisma.curriculum.findFirstOrThrow({ where: { code: "CM-FR" } });
    const c = await prisma.track.create({ data: { curriculumId: cur.id, code: "C", name: "C", kind: "SERIES", order: 1 } });
    const premiere = await prisma.academicLevel.create({ data: { curriculumId: cur.id, code: "PREMIERE", name: "Première", order: 2 } });
    await prisma.levelTrack.create({ data: { academicLevelId: premiere.id, trackId: c.id, sourceRef: "test" } });
    // Seconde n'ouvre pas la série C dans ce jeu de données : refusé.
    await expect(prisma.student.update({ where: { userId: ids.studentB! }, data: { trackId: c.id } })).rejects.toThrow(/pas ouverte/);
    await prisma.student.update({ where: { userId: ids.studentB! }, data: { academicLevelId: premiere.id, trackId: c.id } });
    const ch = await prisma.chapter.create({ data: { subjectId: ids.subject!, academicLevelId: ids.level!, slug: "serie", title: "s", order: 9 } });
    await expect(prisma.chapterTrack.create({ data: { chapterId: ch.id, trackId: c.id } })).rejects.toThrow(/pas ouverte/);
  });
  it("une matière n'est inscrite qu'une fois par classe et série, y compris pour toute la classe", async () => {
    await prisma.subjectOffering.create({ data: { academicLevelId: ids.level!, subjectId: ids.subject!, sourceRef: "test" } });
    await expect(prisma.subjectOffering.create({ data: { academicLevelId: ids.level!, subjectId: ids.subject!, sourceRef: "test" } }))
      .rejects.toThrow();
  });
  it("le référentiel est lisible par tout connecté et modifiable seulement par l'administration", async () => {
    const cur = await prisma.curriculum.findFirstOrThrow({ where: { code: "CM-FR" } });
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.track.count())).toBeGreaterThan(0);
    await expect(asUser(prisma, ids.teacherA!, (tx) =>
      tx.track.create({ data: { curriculumId: cur.id, code: "Z", name: "Z", kind: "SERIES", order: 9 } }))).rejects.toThrow();
    const t = await asUser(prisma, ids.admin!, (tx) =>
      tx.track.create({ data: { curriculumId: cur.id, code: "Z", name: "Z", kind: "SERIES", order: 9 } }));
    expect(t.code).toBe("Z");
  });
});

describe("chargement du référentiel Cameroun", () => {
  it("est idempotent et lisible par tout utilisateur connecté, jamais modifiable par lui", async () => {
    const { seedReferentiel } = await import("../prisma/referentiel/seed-referentiel");
    const first = await seedReferentiel(prisma);
    const count = () => Promise.all([prisma.academicLevel.count(), prisma.track.count(), prisma.levelTrack.count(), prisma.subjectOffering.count()]);
    const before = await count();
    const second = await seedReferentiel(prisma);
    expect(second).toEqual(first);
    expect(await count()).toEqual(before);
    // La classe de test SECONDE existante est reprise, pas dupliquée.
    expect(await prisma.academicLevel.count({ where: { code: "SECONDE" } })).toBe(1);

    const seen = await asUser(prisma, ids.studentA!, (tx) => tx.subjectOffering.count());
    expect(seen).toBe(before[3]);
    await expect(
      asUser(prisma, ids.studentA!, (tx) => tx.track.updateMany({ data: { name: "piraté" } })),
    ).resolves.toEqual({ count: 0 });
  });
});

describe("programmes repris de Prépa CM", () => {
  // Exécuté après le chargement du référentiel.
  let report: Awaited<ReturnType<typeof import("../prisma/referentiel/seed-programmes").seedProgrammes>>;
  const code = "premiere-math";
  const sid = async () => (await prisma.syllabus.findUniqueOrThrow({ where: { code } })).id;

  it("charge les 156 programmes en relecture, au statut « validé », sans rien publier, et recommence à l'identique", async () => {
    const { seedProgrammes } = await import("../prisma/referentiel/seed-programmes");
    const offeringsBefore = await prisma.subjectOffering.count();
    report = await seedProgrammes(prisma);
    expect(report.programmes).toBe(156);
    expect(report.written).toBe(156);
    expect(await prisma.syllabus.count()).toBe(156);
    expect(await prisma.syllabus.count({ where: { status: "IN_REVIEW", sourceStatus: "OWNER_VALIDATED", official: false } })).toBe(156);
    expect(await prisma.syllabusItem.count()).toBe(report.items);
    expect(await prisma.subjectOffering.count()).toBe(offeringsBefore + report.offeringsCreated);
    expect(await prisma.subjectOffering.count({ where: { sourceStatus: "OWNER_VALIDATED" } })).toBe(report.offeringsCreated);

    const again = await seedProgrammes(prisma);
    expect(again.written).toBe(0);
    expect(again.offeringsCreated).toBe(0);
    expect(await prisma.syllabusItem.count()).toBe(report.items);
  });

  it("rattache chaque chapitre à sa classe et à ses séries, et n'ajoute rien à une liste officielle complète", async () => {
    const scopes = await prisma.syllabusChapterScope.findMany({
      where: { chapter: { syllabus: { code } } }, include: { academicLevel: true, track: true },
    });
    expect([...new Set(scopes.map((s) => `${s.academicLevel.code} ${s.track?.code}`))].sort()).toEqual(["PREMIERE C", "PREMIERE D"]);
    // Les chapitres de Terminale D de SVT ne visent pas la Première.
    const svt = await prisma.syllabusChapter.findMany({
      where: { syllabus: { code: "bac-svt-tle" } }, orderBy: { order: "asc" }, include: { scopes: { include: { academicLevel: true } } },
    });
    expect(svt.map((c) => c.scopes[0]!.academicLevel.code)).toEqual(["SECONDE", "PREMIERE", "PREMIERE", "PREMIERE", "TERMINALE", "TERMINALE", "TERMINALE"]);
    // Bac A1 : la liste de l'arrêté ne contient pas les maths ; le programme « série A » ne l'y ajoute pas.
    expect(report.conflicts.some((c) => c.startsWith("CM-FR TERMINALE A1 MATH"))).toBe(true);
    const a1 = await prisma.subjectOffering.count({ where: { academicLevel: { code: "TERMINALE" }, track: { code: "A1" }, subject: { code: "MATH" } } });
    expect(a1).toBe(0);
    // Une série non ouverte dans la classe est refusée par la base.
    const chapter = await prisma.syllabusChapter.findFirstOrThrow({ where: { syllabus: { code } } });
    const seconde = await prisma.academicLevel.findFirstOrThrow({ where: { code: "SECONDE", curriculum: { code: "CM-FR" } } });
    const c = await prisma.track.findFirstOrThrow({ where: { code: "C", curriculum: { code: "CM-FR" } } });
    await expect(prisma.syllabusChapterScope.create({ data: { chapterId: chapter.id, academicLevelId: seconde.id, trackId: c.id } }))
      .rejects.toThrow(/Série non ouverte/);
  });

  it("n'est visible des élèves qu'une fois publié, et jamais modifiable par eux", async () => {
    const s = await sid();
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.syllabus.count())).toBe(0);
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.syllabusItem.count())).toBe(0);
    expect(await asUser(prisma, ids.teacherA!, (tx) => tx.syllabusChapter.count())).toBe(0);
    expect(await asUser(prisma, ids.reviewer!, (tx) => tx.syllabus.count())).toBe(156);
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.contentSource.count())).toBe(report.sources);
    await expect(asUser(prisma, ids.studentA!, (tx) => tx.syllabus.updateMany({ data: { status: "PUBLISHED" } }))).resolves.toEqual({ count: 0 });
    await expect(asUser(prisma, ids.reviewer!, (tx) => tx.syllabusItem.updateMany({ where: { chapter: { syllabusId: s } }, data: { text: "x" } })))
      .resolves.toEqual({ count: 0 });
  });

  it("ne se publie qu'avec l'approbation d'un relecteur ; un contenu modifié repasse en relecture", async () => {
    const s = await sid();
    // Publication directe refusée, même en renseignant un relecteur sans avis.
    await expect(prisma.syllabus.update({ where: { id: s }, data: { status: "PUBLISHED" } })).rejects.toThrow(/approbation/);
    await expect(prisma.syllabus.update({ where: { id: s }, data: { status: "PUBLISHED", reviewedByUserId: ids.reviewer!, reviewedAt: new Date() } }))
      .rejects.toThrow(/approbation/);
    // Un administrateur n'est pas relecteur ; un élève non plus (RLS et garde).
    await expect(reviewSyllabus(prisma, { syllabusId: s, reviewerUserId: ids.admin!, decision: "APPROVED" })).rejects.toThrow(/relecteur/);
    await expect(asUser(prisma, ids.studentA!, (tx) => tx.syllabusReview.create({
      data: { syllabusId: s, reviewerUserId: ids.studentA!, decision: "APPROVED", contentHash: "x" },
    }))).rejects.toThrow();
    // Avis sur une version périmée refusé.
    await expect(prisma.syllabusReview.create({ data: { syllabusId: s, reviewerUserId: ids.reviewer!, decision: "APPROVED", contentHash: "ancienne" } }))
      .rejects.toThrow(/périmée/);
    // Demande de modifications sans commentaire refusée ; avec commentaire : brouillon.
    await expect(reviewSyllabus(prisma, { syllabusId: s, reviewerUserId: ids.reviewer!, decision: "CHANGES_REQUESTED" })).rejects.toThrow(/commentaire/);
    await reviewSyllabus(prisma, { syllabusId: s, reviewerUserId: ids.reviewer!, decision: "CHANGES_REQUESTED", comment: "Ajouter les suites." });
    expect((await prisma.syllabus.findUniqueOrThrow({ where: { id: s } })).status).toBe("DRAFT");
    await expect(reviewSyllabus(prisma, { syllabusId: s, reviewerUserId: ids.reviewer!, decision: "APPROVED" })).rejects.toThrow(/n'attend pas/);
    await returnSyllabusToReview(prisma, s);

    await reviewSyllabus(prisma, { syllabusId: s, reviewerUserId: ids.reviewer!, decision: "APPROVED" });
    expect((await prisma.syllabus.findUniqueOrThrow({ where: { id: s } })).status).toBe("PUBLISHED");
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.syllabus.count())).toBe(1);
    const items = await asUser(prisma, ids.studentA!, (tx) => tx.syllabusItem.count());
    expect(items).toBe(await prisma.syllabusItem.count({ where: { chapter: { syllabusId: s } } }));
    expect(items).toBeGreaterThan(0);
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.syllabusReview.count())).toBe(0);
    expect(await asUser(prisma, ids.reviewer!, (tx) => tx.syllabusReview.count())).toBe(2);
    await expect(asUser(prisma, ids.reviewer!, (tx) => tx.syllabusReview.deleteMany())).resolves.toEqual({ count: 0 });

    const changed = await prisma.syllabus.update({ where: { id: s }, data: { contentHash: "modifié" } });
    expect(changed.status).toBe("IN_REVIEW");
    expect(changed.reviewedByUserId).toBeNull();
    expect(await asUser(prisma, ids.studentA!, (tx) => tx.syllabus.count())).toBe(0);
  });
});

describe("import d'un paquet de chapitre (toutes matières)", () => {
  // Exécuté après le chargement du référentiel (SIXIEME et ANGLAIS existent).
  const pkg = () => ({
    format: "p2.chapter/1",
    curriculum: "CM-FR", level: "SIXIEME", subject: "ANGLAIS", slug: "simple-past", title: "Simple past", order: 1,
    skills: [{ code: "EN6_PAST", name: "Simple past", order: 1 }],
    lessons: [1, 2].map((n) => ({
      slug: `lecon-${n}`, title: `Leçon ${n}`, order: n, skill: "EN6_PAST",
      explanation: { intro: "Intro.", blocks: [{ kind: "text", text: "Texte." }], completion: { correctNeeded: 1 } },
      workedExample: { statement: "Énoncé.", steps: ["Étape."], answer: "Réponse." },
      exercises: [{
        kind: "static", key: `ex-${n}`, skill: "EN6_PAST", difficulty: 1,
        statement: { kind: "static", statement: "Past of go?", question: "Answer:", input: "text" },
        answerSpec: { type: "SHORT_TEXT", accepted: ["went"] }, solution: { steps: ["went"] }, hints: [],
      }],
    })),
  });
  let chapterId = "";

  it("importe en brouillon, invisible des élèves, et refuse un fichier invalide sans rien écrire", async () => {
    const { importChapterPackage, ImportError } = await import("../src/index");
    const before = await prisma.chapter.count();
    const bad = { ...pkg(), lessons: [] };
    await expect(importChapterPackage(prisma, bad)).rejects.toBeInstanceOf(ImportError);
    await expect(importChapterPackage(prisma, { ...pkg(), tracks: ["C"] })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await prisma.chapter.count()).toBe(before);

    const r = await importChapterPackage(prisma, pkg(), { authorUserId: ids.teacherA! });
    chapterId = r.chapterId;
    expect(r).toMatchObject({ created: true, newVersion: false, version: 1, counts: { lessons: 2, exercises: 2 } });
    const ch = await prisma.chapter.findUniqueOrThrow({ where: { id: chapterId }, include: { lessons: true, exercises: true } });
    expect(ch.status).toBe("DRAFT");
    expect(ch.authorUserId).toBe(ids.teacherA);
    expect(new Set([...ch.lessons, ...ch.exercises].map((x) => x.status))).toEqual(new Set(["DRAFT"]));
    expect(ch.exercises.every((e) => e.type === "SHORT_TEXT")).toBe(true);
    const seen = await asUser(prisma, ids.studentA!, (tx) => tx.lesson.count({ where: { chapterId } }));
    expect(seen).toBe(0);
  });

  it("réimporter met à jour sur place et archive ce qui a disparu, sans rien supprimer", async () => {
    const { importChapterPackage } = await import("../src/index");
    const exBefore = await prisma.exercise.findMany({ where: { chapterId }, orderBy: { contentKey: "asc" }, select: { id: true } });
    const p = pkg();
    p.title = "Simple past (v2)";
    p.lessons = p.lessons.slice(0, 1);
    const r = await importChapterPackage(prisma, p);
    expect(r).toMatchObject({ created: false, counts: { archivedLessons: 1, archivedExercises: 1 } });
    const ex = await prisma.exercise.findMany({ where: { chapterId }, orderBy: { contentKey: "asc" }, select: { id: true, status: true } });
    expect(ex.map((e) => e.id)).toEqual(exBefore.map((e) => e.id));
    expect(ex.map((e) => e.status)).toEqual(["DRAFT", "ARCHIVED"]);
  });

  it("refuse un chapitre en relecture ; un chapitre publié repasse en brouillon, nouvelle version", async () => {
    const { importChapterPackage } = await import("../src/index");
    await submitForReview(prisma, chapterId);
    await expect(importChapterPackage(prisma, pkg())).rejects.toMatchObject({ code: "BAD_STATE" });
    await recordReview(prisma, { chapterId, reviewerUserId: ids.reviewer!, decision: "APPROVED" });
    await publishChapter(prisma, chapterId);
    const r = await importChapterPackage(prisma, pkg());
    expect(r).toMatchObject({ newVersion: true, version: 2 });
    const ch = await prisma.chapter.findUniqueOrThrow({ where: { id: chapterId }, include: { lessons: true } });
    expect(ch.status).toBe("DRAFT");
    expect(ch.lessons.every((l) => l.status === "DRAFT")).toBe(true);
  });

  it("refuse un code de compétence déjà pris par un autre chapitre", async () => {
    const { importChapterPackage } = await import("../src/index");
    const p = { ...pkg(), slug: "autre-chapitre" };
    await expect(importChapterPackage(prisma, p)).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
