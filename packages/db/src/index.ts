import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../generated/prisma/client";

export * from "../generated/prisma/client";

export type Tx = Prisma.TransactionClient;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createPrisma(connectionString = process.env.DATABASE_URL): PrismaClient {
  if (!connectionString) throw new Error("DATABASE_URL manquant");
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

/**
 * Exécute `fn` avec les droits d'un utilisateur : la transaction fixe
 * request.jwt.claims (sub = userId) puis bascule sur le rôle `authenticated`.
 * Toutes les policies RLS s'appliquent : la base refuse d'elle-même les accès
 * hors périmètre (défense en profondeur, en plus des contrôles applicatifs).
 */
export async function asUser<T>(
  prisma: PrismaClient,
  userId: string,
  fn: (tx: Tx) => Promise<T>,
): Promise<T> {
  if (!UUID_RE.test(userId)) throw new Error("asUser : identifiant utilisateur invalide");
  return prisma.$transaction(async (tx) => {
    const claims = JSON.stringify({ sub: userId, role: "authenticated" });
    await tx.$executeRaw`SELECT set_config('request.jwt.claims', ${claims}, true)`;
    await tx.$executeRawUnsafe("SET LOCAL ROLE authenticated");
    return fn(tx);
  });
}

/**
 * Accès système (contourne RLS). À n'utiliser qu'après un contrôle
 * d'autorisation applicatif explicite, ou pour des traitements internes
 * (authentification, webhooks, calcul de score). `reason` est obligatoire
 * pour rendre chaque usage lisible en revue de code.
 */
export function system(prisma: PrismaClient, reason: string): PrismaClient {
  if (!reason || reason.length < 4) throw new Error("system() exige une justification");
  return prisma;
}

export { ContentWorkflowError, publishChapter, recordReview, startNewVersion, submitForReview } from "./content";
export { ImportError, importChapterPackage, parseChapterPackage, type ImportResult } from "./import";
export { SyllabusWorkflowError, reviewSyllabus, returnSyllabusToReview } from "./syllabus";
