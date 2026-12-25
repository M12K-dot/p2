/**
 * Création du premier administrateur, en ligne de commande
 * (ensuite, un administrateur peut en créer un autre depuis Admin → Utilisateurs).
 *
 *   ADMIN_PASSWORD='…' npm -w @p2/web run admin:create -- --email moi@exemple.com --name "Maek"
 *
 * Le mot de passe est lu dans la variable d'environnement ADMIN_PASSWORD pour
 * ne pas apparaître dans l'historique du terminal. À la première connexion,
 * l'administrateur est redirigé vers l'activation obligatoire du TOTP.
 */
import { parseArgs } from "node:util";
import { createPrisma } from "@p2/db";
import { hashPassword, passwordSchema } from "../src/server/auth/password";
import { z } from "zod";

async function main() {
  const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" } } });
  const { email, name, password } = z.object({
    email: z.string().trim().toLowerCase().email(),
    name: z.string().trim().min(2).max(60),
    password: passwordSchema,
  }).parse({ email: values.email, name: values.name, password: process.env.ADMIN_PASSWORD ?? "" });

  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const role = await db.role.findUnique({ where: { code: "ADMIN" } });
    if (!role) throw new Error("Rôle ADMIN absent : lance d'abord `npm run db:seed`.");
    if (await db.user.findUnique({ where: { email } })) throw new Error("Un compte existe déjà avec cette adresse.");
    const user = await db.user.create({
      data: {
        email, passwordHash: await hashPassword(password),
        profile: { create: { displayName: name } },
        roles: { create: { roleId: role.id } },
      },
    });
    await db.auditLog.create({ data: { actorUserId: null, action: "admin.bootstrap", entityType: "user", entityId: user.id, metadata: { via: "cli" } } });
    console.log(`Administrateur créé (${email}). Active la double authentification à la première connexion.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof z.ZodError ? e.issues.map((i) => `${i.path[0] === "password" ? "ADMIN_PASSWORD" : `--${String(i.path[0])}`} : ${i.message}`).join("\n") : e.message ?? e);
  process.exit(1);
});
