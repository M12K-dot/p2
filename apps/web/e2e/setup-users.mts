/** Comptes de test à double authentification déjà validée : administrateur et deux relecteurs. */
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma } from "../../../packages/db/src/index";

const file = process.env.E2E_STATE!;
const db = createPrisma(process.env.E2E_DATABASE_URL);
const tokens: Record<string, string> = {};
for (const [username, role] of [["e2e.admin", "ADMIN"], ["e2e.relecteur", "REVIEWER"], ["e2e.relecteur2", "REVIEWER"]] as const) {
  const r = await db.role.findUniqueOrThrow({ where: { code: role } });
  const u = await db.user.create({
    data: { username, passwordHash: "x", roles: { create: { roleId: r.id } }, profile: { create: { displayName: username } }, totp: { create: { secretEncrypted: "e2e", enabledAt: new Date() } } },
  });
  const token = randomBytes(32).toString("base64url");
  await db.session.create({ data: { userId: u.id, tokenHash: createHash("sha256").update(token).digest("hex"), mfaPassed: true, expiresAt: new Date(Date.now() + 86_400_000) } });
  tokens[username] = token;
}
const prev = JSON.parse(readFileSync(file, "utf8"));
writeFileSync(file, JSON.stringify({ ...prev, tokens }, null, 1));
await db.$disconnect();
