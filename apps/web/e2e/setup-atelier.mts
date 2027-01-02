/** Ouvre L'Atelier d'Or après les autres univers : une partie seul en cours, un salon avec code. */
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { createMatch } from "../src/server/univers/service";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8"));
await publishUnivers(db, "atelier-d-or");
// Les parcours des autres univers usent les mêmes élèves dans le même quart d'heure : chacun repart avec ses dix essais de code.
const eleves = await db.user.findMany({ where: { username: { in: ["jeux.cm2", "jeux.cm2bis"] } }, select: { id: true } });
await db.$executeRaw`DELETE FROM rate_limit_buckets WHERE key = ANY(${eleves.map((e) => `code:partie:${e.id}`)})`;
const one = await db.user.findFirstOrThrow({ where: { username: "jeux.cm2" } }), start = (mode: string, access: "SOLO" | "CODE") => createMatch(one.id, { universe: "atelier-d-or", mode, access, basket: {}, config: { short: true } });
const solo = await start("le-jury", "SOLO"), coded = await start("l-innovation", "CODE");
writeFileSync(file, JSON.stringify({ ...prev, atelier: { solo, coded, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
