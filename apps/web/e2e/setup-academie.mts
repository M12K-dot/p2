/** Ouvre L'Académie des Sceaux et prépare une partie avec code. */
import { readFileSync, writeFileSync } from "node:fs";
import { ENGINES } from "@p2/pedagogy";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { creerEntreAmis } from "../src/server/univers/barrieres/campagnes";
import { createMatch } from "../src/server/univers/service";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), A = "academie-des-sceaux";
await publishUnivers(db, A);
// un même élève joue tous les univers de ces scénarios : sa limite de codes par quart d'heure repart de zéro ici
await db.rateLimitBucket.deleteMany({ where: { key: { startsWith: "code:partie:" } } });
const one = await db.user.findUniqueOrThrow({ where: { username: "jeux.cm2" } }), coded = await createMatch(one.id, { universe: A, mode: "tournoi-des-ecoles", access: "CODE", basket: {}, config: {} });
const campagne = await creerEntreAmis(one.id, { jours: 7, basket: {} }, new Date());
writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), academie: { campagne, codeCampagne: (await db.barrierCampaign.findUniqueOrThrow({ where: { id: campagne } })).code, coded, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code, modes: Object.keys(ENGINES).filter((k) => k.startsWith(`${A}/`)).map((k) => k.split("/")[1]) } }, null, 1));
await db.$disconnect(); process.exit(0);
