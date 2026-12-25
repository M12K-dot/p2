/** Ouvre les classes techniques, BTS et concours comme le chargement de production (les chapitres sont déjà publiés par setup-jeux). */
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { ouvrirClasses } from "../../../packages/db/prisma/ouverture-au-deploiement";

const file = process.env.E2E_STATE!;
const db = createPrisma(process.env.E2E_DATABASE_URL);
// la production n'a qu'un compte relecteur : ceux créés par les essais rendent leur rôle
const garde = await db.user.findUniqueOrThrow({ where: { username: "e2e.relecteur" }, select: { id: true } });
await db.userRole.deleteMany({ where: { userId: { not: garde.id }, role: { code: "REVIEWER" } } });
await ouvrirClasses(db, { chapters: 95, games: 478 });
const lv = await db.academicLevel.findMany({ where: { curriculum: { code: { in: ["CM-TECH", "CM-BTS", "CM-CONCOURS"] } } }, select: { id: true, code: true, name: true } });
writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), ouverture: lv }, null, 1));
await db.$disconnect();
