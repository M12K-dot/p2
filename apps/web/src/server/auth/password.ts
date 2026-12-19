import { hash, verify, type Algorithm } from "@node-rs/argon2";
import { z } from "zod";

// Paramètres Argon2id recommandés par l'OWASP (19 Mio, 2 passes, 1 fil).
const OPTS = { algorithm: 2 as Algorithm /* Argon2id (const enum non importable avec isolatedModules) */, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

const COMMON = new Set([
  "password", "motdepasse", "12345678", "123456789", "1234567890", "azertyuiop", "qwertyuiop",
  "00000000", "11111111", "cameroun", "cameroun237", "douala237", "yaounde237", "iloveyou",
]);

export const passwordSchema = z
  .string()
  .min(8, "8 caractères minimum")
  .max(128, "128 caractères maximum")
  .refine((p) => !COMMON.has(p.toLowerCase()), "Ce mot de passe est trop courant")
  .refine((p) => /[a-zA-Z]/.test(p) && /[0-9]/.test(p), "Utilise au moins une lettre et un chiffre");

export function hashPassword(plain: string): Promise<string> {
  return hash(plain, OPTS);
}

export async function verifyPassword(hashed: string, plain: string): Promise<boolean> {
  try {
    return await verify(hashed, plain);
  } catch {
    return false;
  }
}

// Hachage factice pour égaliser le temps de réponse quand l'identifiant n'existe pas.
let dummy: Promise<string> | undefined;
export async function burnPasswordTime(plain: string): Promise<void> {
  dummy ??= hashPassword("p2-dummy-password-0");
  await verifyPassword(await dummy, plain);
}
