/**
 * Liste éditoriale de l'admin : plus de plafond à 200. Avec 230 chapitres (brouillons et en relecture : la base refuse de publier sans avis), la liste complète les rend tous,
 * les pages de CHAPTERS_PER_PAGE se suivent sans trou ni doublon, et les droits restent ceux d'avant (403, file du relecteur).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient, RoleCode } from "@p2/db";
import { ForbiddenError, type Actor } from "@/server/authz";
import { CHAPTERS_PER_PAGE, countChapters, listChapters } from "@/server/content/service";
import { freshDb } from "./helpers";

let db: PrismaClient;
const a: Record<string, Actor> = {};
const N = 230;

async function actor(key: string, roles: RoleCode[]): Promise<Actor> {
  const u = await db.user.create({ data: { username: key, passwordHash: "x", profile: { create: { displayName: key } } } });
  for (const code of roles) {
    const role = await db.role.findUniqueOrThrow({ where: { code } });
    await db.userRole.create({ data: { userId: u.id, roleId: role.id } });
  }
  return { id: u.id, roles };
}

beforeAll(async () => {
  db = await freshDb();
  a.admin = await actor("admin", ["ADMIN"]);
  a.reviewer = await actor("relecteur", ["REVIEWER"]);
  a.teacher = await actor("prof", ["TEACHER"]);
  const level = await db.academicLevel.findFirstOrThrow();
  const subject = await db.subject.upsert({ where: { code: "MATHS_LISTE" }, update: {}, create: { code: "MATHS_LISTE", name: "Maths liste" } });
  const same = new Date("2026-12-25T00:00:00Z");
  await db.chapter.createMany({
    data: Array.from({ length: N }, (_, i) => ({
      academicLevelId: level.id, subjectId: subject.id, slug: `liste-${i}`, title: `Chapitre ${i}`, order: i + 1,
      status: i < 20 ? ("IN_REVIEW" as const) : ("DRAFT" as const), updatedAt: same,
    })),
  });
});
afterAll(async () => { await db.$disconnect(); });

describe("liste des chapitres de l'admin", () => {
  it("rend tous les chapitres au-delà de 200", async () => {
    const total = await db.chapter.count();
    expect(total).toBeGreaterThanOrEqual(N);
    expect(await countChapters(db, a.admin!)).toBe(total);
    expect((await listChapters(db, a.admin!)).length).toBe(total);
  });

  it("les pages se suivent sans trou ni doublon, même à date de modification égale", async () => {
    const total = await countChapters(db, a.admin!);
    const ids: string[] = [];
    for (let page = 1; page <= Math.ceil(total / CHAPTERS_PER_PAGE); page++) {
      const rows = await listChapters(db, a.admin!, { page });
      expect(rows.length).toBeLessThanOrEqual(CHAPTERS_PER_PAGE);
      ids.push(...rows.map((r) => r.id));
    }
    expect(ids.length).toBe(total);
    expect(new Set(ids).size).toBe(total);
    expect(await listChapters(db, a.admin!, { page: 99 })).toEqual([]);
  });

  it("le filtre de statut compte et liste la même chose", async () => {
    const draft = await countChapters(db, a.admin!, { status: "DRAFT" });
    expect(draft).toBe(await db.chapter.count({ where: { status: "DRAFT" } }));
    expect(draft).toBeGreaterThan(200);
    expect((await listChapters(db, a.admin!, { status: "DRAFT" })).length).toBe(draft);
    const pub = await countChapters(db, a.admin!, { status: "PUBLISHED" });
    expect(pub).toBe(await db.chapter.count({ where: { status: "PUBLISHED" } }));
    expect((await listChapters(db, a.admin!, { status: "PUBLISHED" })).length).toBe(pub);
  });

  it("droits inchangés : un enseignant est refusé, le relecteur ne voit que la file en relecture", async () => {
    await expect(listChapters(db, a.teacher!)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(countChapters(db, a.teacher!)).rejects.toBeInstanceOf(ForbiddenError);
    const file = await listChapters(db, a.reviewer!);
    expect(file.every((c) => c.status === "IN_REVIEW")).toBe(true);
    expect(file.length).toBe(await countChapters(db, a.reviewer!));
    expect((await listChapters(db, a.reviewer!, { status: "PUBLISHED" })).every((c) => c.status === "IN_REVIEW")).toBe(true);
  });
});
