import "server-only";
import { env } from "../env";
import { prisma } from "../db";
import type { AuthDeps } from "./service";
import { relyingParty } from "./webauthn";

export function authDeps(): AuthDeps {
  const e = env();
  return { db: prisma(), totpKey: e.TOTP_ENCRYPTION_KEY, ipSalt: e.IP_HASH_SALT, sessionTtlDays: e.SESSION_TTL_DAYS, issuer: "P2 Maths" };
}

/** Le site pour lequel les clés d'accès sont faites (APP_URL). */
export const rp = () => relyingParty(env().APP_URL);
/** Pour les pages : une adresse mal réglée masque Face ID, elle ne ferme pas la porte aux codes. */
export function rpOrNull() {
  try { return rp(); } catch (e) { console.error("APP_URL inutilisable pour les clés d'accès", e); return null; }
}
