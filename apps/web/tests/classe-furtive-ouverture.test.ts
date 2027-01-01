import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { NEUF, openNeuf } from "../../../packages/db/prisma/classe-furtive-neuf-au-deploiement";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { freshDb } from "./helpers";

let db: PrismaClient;
beforeAll(async () => { db = await freshDb(); });
afterAll(async () => { await db.$disconnect(); });

it("ouvre les neuf modes et eux seuls, une seule fois, sans rouvrir ce que l'administration a fermé", async () => {
  // l'état d'avant : tout est chargé, six modes ouverts, dont un refermé à la main, et pas encore de règles pour les neuf
  await seedUnivers(db); await publishUnivers(db, "classe-furtive");
  const nine = { universe: { code: "classe-furtive" }, code: { in: [...NEUF] } };
  await db.playMode.updateMany({ where: nine, data: { status: "DRAFT", nameEn: null } }); await db.playModeVersion.deleteMany({ where: { mode: nine } });
  await db.playMode.updateMany({ where: { code: "infiltration" }, data: { status: "DRAFT" } });
  const all = () => db.playMode.findMany({ where: { NOT: nine }, orderBy: { id: "asc" }, include: { versions: true } }), before = await all(), worlds = await db.universe.findMany({ orderBy: { id: "asc" } });
  expect(await openNeuf(db)).toEqual({ universes: 0, modes: 0, open: 9 });
  const open = await db.playMode.findMany({ where: nine, include: { versions: true } });
  expect(open).toHaveLength(9); for (const m of open) { expect(m.status).toBe("PUBLISHED"); expect(m.nameEn).toBeTruthy(); expect(m.versions).toHaveLength(1); }
  expect(await all()).toEqual(before); expect(await db.universe.findMany({ orderBy: { id: "asc" } })).toEqual(worlds);
  await db.playMode.updateMany({ where: { code: "la-traque" }, data: { status: "DRAFT" } });
  expect(await openNeuf(db)).toBe("deja-fait");
  expect((await db.playMode.findFirstOrThrow({ where: { code: "la-traque" } })).status).toBe("DRAFT");
});
