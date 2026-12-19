import pg from "pg";
import { createPrisma, type PrismaClient } from "@p2/db";

export const TEST_DB = process.env.TEST_DATABASE_URL ?? "postgresql://postgres@127.0.0.1:54329/p2_test";

/** Base de test vierge + référentiels minimaux (rôles, Seconde). */
export async function freshDb(): Promise<PrismaClient> {
  const raw = new pg.Client({ connectionString: TEST_DB });
  await raw.connect();
  const { rows } = await raw.query(
    "select string_agg(format('%I', tablename), ',') t from pg_tables where schemaname='public' and tablename <> '_prisma_migrations'",
  );
  await raw.query(`truncate ${rows[0].t} restart identity cascade`);
  await raw.end();
  const db = createPrisma(TEST_DB);
  for (const code of ["STUDENT", "PARENT", "TEACHER", "SCHOOL_ADMIN", "ADMIN", "REVIEWER"] as const) {
    await db.role.create({ data: { code, label: code } });
  }
  await db.academicLevel.create({
    data: { code: "SECONDE", name: "Seconde", order: 1, curriculum: { create: { code: "CM-FR", name: "Cameroun", countryCode: "CM" } } },
  });
  return db;
}

/** Identifiant d'une classe, cherchée dans un programme précis (jamais par code seul). */
export async function levelId(db: PrismaClient, code = "SECONDE", curriculum = "CM-FR"): Promise<string> {
  return (await db.academicLevel.findFirstOrThrow({ where: { code, curriculum: { code: curriculum } }, select: { id: true } })).id;
}

/** Relecteur pédagogique (rôle REVIEWER), nécessaire pour publier un chapitre. */
export async function makeReviewer(db: PrismaClient, username = "relecteur.test"): Promise<string> {
  const role = await db.role.findUniqueOrThrow({ where: { code: "REVIEWER" } });
  const u = await db.user.create({ data: { username, passwordHash: "x", roles: { create: { roleId: role.id } } } });
  return u.id;
}
