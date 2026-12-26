/** Publie les jeux de toutes les classes et prépare un élève par sous-système, avec sa session. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";
import { publishJeux } from "../../../packages/db/prisma/seed-jeux";

const file = process.env.E2E_STATE!;
const db = createPrisma(process.env.E2E_DATABASE_URL);
const rv = await db.user.findFirstOrThrow({ where: { username: "e2e.relecteur" } });
await publishJeux(db, rv.id);
// le scénario des paiements a pu réduire l'offre gratuite
await db.appSetting.upsert({ where: { key: "billing.freeDailyActivities" }, create: { key: "billing.freeDailyActivities", value: 1000 }, update: { value: 1000 } });
const prev = JSON.parse(readFileSync(file, "utf8")), tokens: Record<string, string> = {};
const role = await db.role.findUniqueOrThrow({ where: { code: "STUDENT" } });
for (const [name, code, curriculum, serie] of [["jeux.cm2", "CM2", "CM-FR"], ["jeux.form3", "FORM_3", "CM-EN"], ["jeux.cm2bis", "CM2", "CM-FR"], ["jeux.class6", "CLASS_6", "CM-EN"], ["jeux.seconde", "SECONDE", "CM-FR"], ["jeux.lsixth", "LOWER_SIXTH", "CM-EN"], ["labo.4e", "QUATRIEME", "CM-FR"], ["labo.form2", "FORM_2", "CM-EN"], ["labo.tlec", "TERMINALE", "CM-FR", "C"], ["labo.usixth", "UPPER_SIXTH", "CM-EN"]] as const as readonly (readonly [string, string, string, string?])[]) {
  const level = await db.academicLevel.findFirstOrThrow({ where: { code, curriculum: { code: curriculum } } });
  const trackId = serie ? (await db.track.findFirstOrThrow({ where: { code: serie, curriculum: { code: curriculum } } })).id : null;
  const u = await db.user.create({
    data: { username: name, passwordHash: "x", roles: { create: { roleId: role.id } }, profile: { create: { displayName: "Élève test" } }, student: { create: { pseudonym: `Test-${name.replace(".", "-")}`, academicLevelId: level.id, trackId } } },
  });
  const token = randomBytes(32).toString("base64url");
  await db.session.create({ data: { userId: u.id, tokenHash: createHash("sha256").update(token).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } });
  tokens[name] = token;
}
writeFileSync(file, JSON.stringify({ ...prev, tokens: { ...prev.tokens, ...tokens } }, null, 1));
await db.$disconnect();
