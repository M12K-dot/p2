import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import { registerUser, createSession, type AuthDeps } from "@/server/auth/service";
import { assertCanViewStudent, assertTeachesClass, canViewStudent, ForbiddenError, type Actor } from "@/server/authz";
import { freshDb, levelId } from "./helpers";

let db: PrismaClient;
let d: AuthDeps;
const ids: Record<string, string> = {};
let classA = "";
let archivedClass = "";

beforeAll(async () => {
  db = await freshDb();
  d = { db, totpKey: randomBytes(32).toString("base64"), ipSalt: "sel-de-test-0123456789", sessionTtlDays: 30, now: () => new Date() };
  const reg = async (k: string, data: Record<string, unknown>) => { ids[k] = (await registerUser(d, data)).userId; };
  await reg("eleve1", { kind: "STUDENT", username: "eleve.un", password: "maths2026a", displayName: "Élève Un", levelId: await levelId(db) });
  await reg("eleve2", { kind: "STUDENT", username: "eleve.deux", password: "maths2026b", displayName: "Élève Deux", levelId: await levelId(db) });
  await reg("parent1", { kind: "PARENT", email: "p1@ex.cm", password: "maths2026c", displayName: "Parent Un" });
  await reg("parent2", { kind: "PARENT", email: "p2@ex.cm", password: "maths2026d", displayName: "Parent Deux" });
  await reg("prof1", { kind: "TEACHER", email: "t1@ex.cm", password: "maths2026e", displayName: "Prof Un" });
  await reg("prof2", { kind: "TEACHER", email: "t2@ex.cm", password: "maths2026f", displayName: "Prof Deux" });
  const level = await db.academicLevel.findFirstOrThrow();
  await db.parentStudentLink.create({ data: { parentId: ids.parent1!, studentId: ids.eleve1!, status: "ACTIVE" } });
  await db.parentStudentLink.create({ data: { parentId: ids.parent2!, studentId: ids.eleve2!, status: "PENDING" } });
  classA = (await db.class.create({ data: { teacherId: ids.prof1!, academicLevelId: level.id, name: "2nde C", schoolYear: "2026-2027" } })).id;
  archivedClass = (await db.class.create({ data: { teacherId: ids.prof2!, academicLevelId: level.id, name: "2nde A", schoolYear: "2025-2026", archivedAt: new Date() } })).id;
  await db.classMembership.create({ data: { classId: classA, studentId: ids.eleve1! } });
  await db.classMembership.create({ data: { classId: archivedClass, studentId: ids.eleve2! } });
});
afterAll(() => db?.$disconnect());

const actor = (k: string, ...roles: Actor["roles"]): Actor => ({ id: ids[k]!, roles });

describe("anti-IDOR : accès aux données d'un élève", () => {
  it("un élève ne voit que lui-même", async () => {
    expect(await canViewStudent(db, actor("eleve1", "STUDENT"), ids.eleve1!)).toBe(true);
    await expect(assertCanViewStudent(db, actor("eleve1", "STUDENT"), ids.eleve2!)).rejects.toBeInstanceOf(ForbiddenError);
  });
  it("un parent ne voit que ses enfants à lien actif", async () => {
    expect(await canViewStudent(db, actor("parent1", "PARENT"), ids.eleve1!)).toBe(true);
    expect(await canViewStudent(db, actor("parent1", "PARENT"), ids.eleve2!)).toBe(false);
    expect(await canViewStudent(db, actor("parent2", "PARENT"), ids.eleve2!)).toBe(false); // lien en attente
  });
  it("un enseignant ne voit que les élèves de ses classes actives", async () => {
    expect(await canViewStudent(db, actor("prof1", "TEACHER"), ids.eleve1!)).toBe(true);
    expect(await canViewStudent(db, actor("prof1", "TEACHER"), ids.eleve2!)).toBe(false);
    expect(await canViewStudent(db, actor("prof2", "TEACHER"), ids.eleve2!)).toBe(false); // classe archivée
  });
  it("un rôle revendiqué sans relation ne donne rien (pas de confiance dans le rôle seul)", async () => {
    expect(await canViewStudent(db, actor("eleve1", "STUDENT", "PARENT", "TEACHER"), ids.eleve2!)).toBe(false);
  });
  it("l'erreur porte le statut 403", async () => {
    const e = await assertCanViewStudent(db, actor("parent2", "PARENT"), ids.eleve1!).catch((x) => x);
    expect(e.status).toBe(403);
  });
});

describe("anti-IDOR : classes", () => {
  it("un enseignant ne peut pas agir sur la classe d'un autre", async () => {
    await expect(assertTeachesClass(db, actor("prof1", "TEACHER"), classA)).resolves.toBeUndefined();
    await expect(assertTeachesClass(db, actor("prof2", "TEACHER"), classA)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("anti-IDOR : sessions", () => {
  it("fermer la session d'un autre utilisateur par son id n'a aucun effet", async () => {
    await createSession(d, ids.eleve2!, { mfaPassed: true });
    const victim = await db.session.findFirstOrThrow({ where: { userId: ids.eleve2! } });
    // Même requête que revokeSessionAction, exécutée sous l'identité de l'attaquant.
    const n = await asUser(db, ids.eleve1!, (tx) => tx.session.deleteMany({ where: { id: victim.id, userId: ids.eleve1! } }));
    expect(n.count).toBe(0);
    // Et même sans le filtre applicatif, la RLS bloque.
    const n2 = await asUser(db, ids.eleve1!, (tx) => tx.session.deleteMany({ where: { id: victim.id } }));
    expect(n2.count).toBe(0);
    expect(await db.session.count({ where: { id: victim.id } })).toBe(1);
  });
  it("lire les sessions d'un autre utilisateur renvoie une liste vide", async () => {
    const rows = await asUser(db, ids.eleve1!, (tx) => tx.session.findMany({ where: { userId: ids.eleve2! } }));
    expect(rows).toEqual([]);
  });
});
