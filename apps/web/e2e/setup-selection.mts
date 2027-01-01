/** Ouvre La Sélection après La Classe Furtive : une partie seul en cours, un salon avec code. */
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { createMatch } from "../src/server/univers/service";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8"));
await publishUnivers(db, "selection");
const one = await db.user.findFirstOrThrow({ where: { username: "jeux.cm2" } }), start = (mode: string, access: "SOLO" | "CODE") => createMatch(one.id, { universe: "selection", mode, access, basket: {}, config: { short: true } });
const solo = await start("classement-des-egos", "SOLO"), coded = await start("match-3-contre-3", "CODE");
writeFileSync(file, JSON.stringify({ ...prev, selection: { solo, coded, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
