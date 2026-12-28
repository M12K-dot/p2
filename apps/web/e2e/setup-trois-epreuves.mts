/** Ouvre Les Trois Épreuves, prépare un enseignant, sa classe de CM2, une partie de classe et une partie avec code. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishUnivers } from "../../../packages/db/prisma/seed-univers";
import { createMatch } from "../src/server/univers/service";
import { createClassMatch } from "../src/server/univers/teacher";

const file = process.env.E2E_STATE!, db = createPrisma(process.env.E2E_DATABASE_URL), prev = JSON.parse(readFileSync(file, "utf8")), token = randomBytes(32).toString("base64url");
await publishUnivers(db, "trois-epreuves");
const role = await db.role.findUniqueOrThrow({ where: { code: "TEACHER" } }), level = await db.academicLevel.findFirstOrThrow({ where: { code: "CM2", curriculum: { code: "CM-FR" } } }), prof = await db.user.create({ data: { username: "epreuves.prof", passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Prof test" } }, teacher: { create: {} } } });
await db.session.create({ data: { userId: prof.id, tokenHash: createHash("sha256").update(token).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } });
const pupils = await db.user.findMany({ where: { username: { in: ["jeux.cm2", "jeux.cm2bis"] } } }), one = pupils.find((u) => u.username === "jeux.cm2")!;
const klass = await db.class.create({ data: { name: "CM2 Épreuves", teacherId: prof.id, academicLevelId: level.id, schoolYear: "2026-2027", members: { create: pupils.map((u) => ({ studentId: u.id, status: "ACTIVE" as const })) } } });
const open = await createClassMatch({ id: prof.id, roles: ["TEACHER" as const] }, { classId: klass.id, universe: "trois-epreuves", mode: "equipes-de-trois", basket: { subjects: [], chapters: [], difficulty: 1 }, config: { short: true, seconds: 0, split: "libre" } } as never);
const coded = await createMatch(one.id, { universe: "trois-epreuves", mode: "examen-ecrit", access: "CODE", basket: {}, config: {} }), solo: Record<string, string> = {};
for (const mode of ["champ-des-pieges", "la-grande-promotion"]) solo[mode] = await createMatch(one.id, { universe: "trois-epreuves", mode, access: "SOLO", basket: {}, config: { short: true } });
writeFileSync(file, JSON.stringify({ ...prev, tokens: { ...prev.tokens, "epreuves.prof": token }, epreuves: { open, coded, solo, code: (await db.match.findUniqueOrThrow({ where: { id: coded } })).code } }, null, 1));
await db.$disconnect(); process.exit(0);
