/** Ouvre Six sur le Terrain, prépare un enseignant, sa classe de CM2, une partie de classe, une partie avec code et deux parties seules. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { createMatch } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";

const fichier = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), avant = JSON.parse(readFileSync(fichier, "utf8")), jeton = randomBytes(32).toString("base64url"), U = "six-sur-le-terrain";
await publishUnivers(db, U);
const role = await db.role.findUniqueOrThrow({ where: { code: "TEACHER" } }), niveau = await db.academicLevel.findFirstOrThrow({ where: { code: "CM2", curriculum: { code: "CM-FR" } } }), prof = await db.user.create({ data: { username: "six.prof", passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Prof test" } }, teacher: { create: {} } } });
await db.session.create({ data: { userId: prof.id, tokenHash: createHash("sha256").update(jeton).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } });
const eleves = await db.user.findMany({ where: { username: { in: ["jeux.cm2", "jeux.cm2bis"] } } }), un = eleves.find((e) => e.username === "jeux.cm2")!;
const classe = await db.class.create({ data: { name: "CM2 Hangar", teacherId: prof.id, academicLevelId: niveau.id, schoolYear: "2026-2027", members: { create: eleves.map((e) => ({ studentId: e.id, status: "ACTIVE" as const })) } } });
// un même élève joue tous les univers de ces scénarios : sa limite de codes par quart d'heure repart de zéro ici
await db.rateLimitBucket.deleteMany({ where: { key: { startsWith: "code:partie:" } } });
const ouverte = await createClassMatch({ id: prof.id, roles: ["TEACHER" as const] }, { classId: classe.id, universe: U, mode: "les-six-roles", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { short: true, seconds: 0, split: "libre" } } as never);
const codee = await createMatch(un.id, { universe: U, mode: "le-passe-aveugle", access: "CODE", basket: {}, config: {} }), seules: Record<string, string> = {};
for (const mode of ["la-rotation", "le-service-decisif"]) seules[mode] = await createMatch(un.id, { universe: U, mode, access: "SOLO", basket: {}, config: { short: true } });
writeFileSync(fichier, JSON.stringify({ ...avant, tokens: { ...avant.tokens, "six.prof": jeton }, six: { ouverte, codee, seules, code: (await db.match.findUniqueOrThrow({ where: { id: codee } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
