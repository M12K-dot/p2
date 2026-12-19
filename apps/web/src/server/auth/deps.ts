import "server-only";
import { env } from "../env";
import { prisma } from "../db";
import type { AuthDeps } from "./service";

export function authDeps(): AuthDeps {
  const e = env();
  return { db: prisma(), totpKey: e.TOTP_ENCRYPTION_KEY, ipSalt: e.IP_HASH_SALT, sessionTtlDays: e.SESSION_TTL_DAYS, issuer: "P2 Maths" };
}
