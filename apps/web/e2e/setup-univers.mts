/** Ouvre La Classe Furtive, prépare un enseignant, sa classe de CM2, deux parties de classe et une partie avec code. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { createMatch } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8")), tokens: Record<string, string> = {};
await publishUnivers(db, "classe-furtive");
const session = async (key: string, userId: string) => { const token = randomBytes(32).toString("base64url"); await db.session.create({ data: { userId, tokenHash: createHash("sha256").update(token).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } }); tokens[key] = token; };
const role = await db.role.findUniqueOrThrow({ where: { code: "TEACHER" } }), level = await db.academicLevel.findFirstOrThrow({ where: { code: "CM2", curriculum: { code: "CM-FR" } } });
const profs = await Promise.all(["univers.prof", "univers.autre"].map((username) => db.user.create({ data: { username, passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Prof test" } }, teacher: { create: {} } } })));
for (const p of profs) await session(p.username!, p.id);
const pupils = await db.user.findMany({ where: { username: { in: ["jeux.cm2", "jeux.cm2bis"] } } }), one = pupils.find((u) => u.username === "jeux.cm2")!;
const klass = await db.class.create({ data: { name: "CM2 Univers", teacherId: profs[0]!.id, academicLevelId: level.id, schoolYear: "2026-2027", members: { create: pupils.map((u) => ({ studentId: u.id, status: "ACTIVE" as const })) } } });
const actor = { id: profs[0]!.id, roles: ["TEACHER" as const] }, base = { classId: klass.id, universe: "classe-furtive", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { variant: "classique", short: true, seconds: 0, split: "libre" } };
const open = await createClassMatch(actor, { ...base, mode: "la-cible" }), drop = await createClassMatch(actor, { ...base, mode: "infiltration" });
const coded = await createMatch(one.id, { universe: "classe-furtive", mode: "les-deux-camps", access: "CODE", basket: {}, config: {} });
writeFileSync(file, JSON.stringify({ ...prev, tokens: { ...prev.tokens, ...tokens }, univers: { open, drop, coded, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
