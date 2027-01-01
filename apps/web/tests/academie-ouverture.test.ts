/** L'ouverture unique de L'Académie des Sceaux : elle seule s'ouvre, une fois, et rien d'existant ne change. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ENGINES } from "@p2/pedagogy";
import { freshDb } from "./helpers";
import { openAcademie } from "../../../packages/db/prisma/academie-au-deploiement";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";

const F = "academie-des-sceaux", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).length;
let db: PrismaClient;
beforeAll(async () => { db = await freshDb(); await seedUnivers(db); await publishUnivers(db, "classe-furtive"); }, 120_000);
afterAll(() => db?.$disconnect());
const others = async () => JSON.stringify(await db.universe.findMany({ where: { code: { not: F } }, orderBy: { code: "asc" }, include: { modes: { orderBy: { code: "asc" }, include: { versions: true } } } }));

it("ouvre ses quinze modes, eux seuls, avec leurs règles ; relancée, elle ne rouvre rien", async () => {
  const id = (await db.universe.findUniqueOrThrow({ where: { code: F } })).id, before = await others();
  // comme en production : les fiches existent, sans règles ni nom anglais pour cet univers
  await db.playModeVersion.deleteMany({ where: { mode: { universeId: id } } }); await db.playMode.updateMany({ where: { universeId: id }, data: { nameEn: null } });
  expect(await openAcademie(db)).toEqual({ universes: 0, modes: 0, open: MODES }); expect(MODES).toBe(15);
  const u = await db.universe.findUniqueOrThrow({ where: { code: F }, include: { modes: { include: { versions: true } } } });
  expect(u.status).toBe("PUBLISHED"); expect(u.modes).toHaveLength(15);
  for (const m of u.modes) { expect(m.status).toBe("PUBLISHED"); expect(m.versions).toHaveLength(1); expect(m.nameEn).toBeTruthy(); }
  expect(await others()).toBe(before);
  await db.universe.update({ where: { code: F }, data: { status: "DRAFT" } }); expect(await openAcademie(db)).toBe("deja-fait");
  expect((await db.universe.findUniqueOrThrow({ where: { code: F } })).status).toBe("DRAFT");
}, 60_000);
