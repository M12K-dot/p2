import "server-only";
import { createPrisma, asUser as asUserBase, system as systemBase, type PrismaClient, type Tx } from "@p2/db";
import { env } from "./env";

const g = globalThis as unknown as { __p2prisma?: PrismaClient };

export function prisma(): PrismaClient {
  if (!g.__p2prisma) g.__p2prisma = createPrisma(env().DATABASE_URL);
  return g.__p2prisma;
}

/** Requêtes soumises à RLS avec l'identité de l'utilisateur. */
export function asUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return asUserBase(prisma(), userId, fn);
}

/** Accès système : uniquement après contrôle d'autorisation explicite. */
export function system(reason: string): PrismaClient {
  return systemBase(prisma(), reason);
}
