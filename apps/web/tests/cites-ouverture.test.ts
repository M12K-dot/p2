/** L'ouverture unique des Cités Libres : elles seules s'ouvrent, une fois, et rien d'existant ne change. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ENGINES } from "@p2/pedagogy";
import { freshDb } from "./helpers";
import { openCites } from "../../../packages/db/prisma/cites-au-deploiement";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";

const F = "cites-libres", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).length;
let db: PrismaClient;
beforeAll(async () => { db = await freshDb(); await seedUnivers(db); await publishUnivers(db, "classe-furtive"); }, 120_000);
afterAll(() => db?.$disconnect());
const others = async () => JSON.stringify(await db.universe.findMany({ where: { code: { not: F } }, orderBy: { code: "asc" }, include: { modes: { orderBy: { code: "asc" }, include: { versions: true } } } }));

it("ouvre ses quinze modes, eux seuls, avec leurs règles ; relancée, elle ne rouvre rien", async () => {
  const id = (await db.universe.findUniqueOrThrow({ where: { code: F } })).id, before = await others();
  // comme en production : les fiches existent, sans règles ni nom anglais pour cet univers
  await db.playModeVersion.deleteMany({ where: { mode: { universeId: id } } }); await db.playMode.updateMany({ where: { universeId: id }, data: { nameEn: null } });
  expect(await openCites(db)).toEqual({ universes: 0, modes: 0, open: MODES }); expect(MODES).toBe(15);
  const u = await db.universe.findUniqueOrThrow({ where: { code: F }, include: { modes: { include: { versions: true } } } });
  expect(u.status).toBe("PUBLISHED"); expect(u.modes).toHaveLength(15);
  for (const m of u.modes) { expect(m.status).toBe("PUBLISHED"); expect(m.versions).toHaveLength(1); expect(m.nameEn).toBeTruthy(); }
  expect(await others()).toBe(before);
  await db.universe.update({ where: { code: F }, data: { status: "DRAFT" } }); expect(await openCites(db)).toBe("deja-fait");
  expect((await db.universe.findUniqueOrThrow({ where: { code: F } })).status).toBe("DRAFT");
}, 60_000);

it("aucun code de refus des Cités n'en remplace un autre", async () => {
  const { REFUS_CITES } = await import("@/server/univers/refus-cites"), { readFileSync, readdirSync } = await import("node:fs"), dir = new URL("../src/server/univers/", import.meta.url);
  const rest = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "refus-cites.ts").map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  expect(Object.keys(REFUS_CITES).filter((k) => new RegExp(`(?:"${k}"|\\b${k}): \\["`).test(rest))).toEqual([]);
});
