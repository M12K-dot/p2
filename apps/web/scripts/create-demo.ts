/**
 * Comptes de démonstration pour un test LOCAL (jamais en production) :
 * élève (Seconde) relié à un parent et inscrit dans la classe d'un enseignant,
 * lui-même rattaché à un établissement géré par un responsable.
 *
 * Plus un relecteur pédagogique : le chapitre du seed reste « en relecture » et la
 * base refuse sa publication sans approbation (trigger chapters_publish_guard).
 *
 *   DEMO_PASSWORD='…' npm -w @p2/web run demo:create
 *
 * Idempotent : un compte déjà présent n'est pas recréé.
 */
import { createPrisma } from "@p2/db";
import { hashPassword, passwordSchema } from "../src/server/auth/password";

const SCHOOL_NAME = "Lycée de démonstration";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusé : comptes de démonstration interdits en production.");
  const password = passwordSchema.parse(process.env.DEMO_PASSWORD ?? "");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const level = await db.academicLevel.findFirstOrThrow({ where: { code: "SECONDE", curriculum: { code: "CM-FR" } } });
    const roles = new Map((await db.role.findMany()).map((r) => [r.code, r.id]));
    const passwordHash = await hashPassword(password);
    const mk = (role: string, name: string, id: { email?: string; username?: string }) => ({
      ...id, passwordHash,
      profile: { create: { displayName: name } },
      roles: { create: { roleId: roles.get(role as never)! } },
    });

    if (!(await db.user.findUnique({ where: { email: "relecteur@demo.p2.local" } }))) {
      await db.user.create({ data: mk("REVIEWER", "Relecteur Démo", { email: "relecteur@demo.p2.local" }) });
    }
    if (await db.user.findUnique({ where: { username: "eleve.demo" } })) {
      console.log("Élève, parent, enseignant et établissement de démonstration déjà présents.");
      return;
    }
    await db.$transaction(async (tx) => {
      const school = await tx.school.create({ data: { name: SCHOOL_NAME, city: "Douala", region: "Littoral" } });
      const head = await tx.user.create({ data: mk("SCHOOL_ADMIN", "Mme Responsable (démo)", { email: "direction@demo.p2.local" }) });
      await tx.schoolMembership.create({ data: { schoolId: school.id, userId: head.id, role: "SCHOOL_ADMIN" } });

      const teacher = await tx.user.create({ data: { ...mk("TEACHER", "M. Enseignant (démo)", { email: "prof@demo.p2.local" }), teacher: { create: { subject: "Mathématiques" } } } });
      await tx.schoolMembership.create({ data: { schoolId: school.id, userId: teacher.id, role: "TEACHER" } });
      const klass = await tx.class.create({ data: { schoolId: school.id, teacherId: teacher.id, academicLevelId: level.id, name: "Seconde C (démo)", schoolYear: "2026-2027" } });

      const parent = await tx.user.create({ data: { ...mk("PARENT", "Parent Démo", { email: "parent@demo.p2.local" }), parent: { create: {} } } });
      const student = await tx.user.create({
        data: {
          ...mk("STUDENT", "Élève Démo", { username: "eleve.demo" }),
          student: { create: { academicLevelId: level.id, pseudonym: "Demo#0001", consentStatus: "GRANTED", leaderboardOptIn: true } },
        },
      });
      const now = new Date();
      await tx.parentStudentLink.create({ data: { parentId: parent.id, studentId: student.id, status: "ACTIVE", linkedAt: now } });
      await tx.parentalConsent.create({ data: { studentId: student.id, parentId: parent.id, status: "GRANTED", method: "demo-local", policyVersion: "demo", grantedAt: now } });
      await tx.classMembership.create({ data: { classId: klass.id, studentId: student.id, status: "ACTIVE", joinedAt: now } });
      await tx.auditLog.create({ data: { actorUserId: null, action: "demo.bootstrap", entityType: "school", entityId: school.id, metadata: { via: "cli" } } });
    });

    console.log("Comptes de démonstration prêts : eleve.demo, parent@, prof@, direction@, relecteur@demo.p2.local.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e?.issues ? "DEMO_PASSWORD : " + e.issues[0].message : e.message ?? e);
  process.exit(1);
});
