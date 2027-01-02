import "server-only";
import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "../env";

/**
 * Jeton d'exercice : le serveur choisit l'exercice et sa graine, les signe
 * pour cet élève, et ne corrige que ce qu'il a lui-même émis. Le navigateur
 * ne peut ni choisir une graine facile, ni répondre au nom d'un autre élève,
 * ni rejouer un exercice déjà corrigé (identifiant d'essai unique).
 */
const Payload = z.object({
  v: z.literal(1),
  u: z.uuid(), // élève
  e: z.uuid(), // exercice
  ev: z.int().min(1), // version de l'exercice
  s: z.int().min(0).max(2 ** 31), // graine (0 = exercice fixe)
  d: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  c: z.enum(["LESSON", "PRACTICE", "DIAGNOSTIC", "REVIEW"]),
  x: z.uuid().nullable(), // leçon ou test concerné
  t: z.int(), // émis à (ms)
  n: z.string().regex(/^[A-Za-z0-9_-]{16}$/), // nonce
});
export type ExerciseTicket = z.infer<typeof Payload>;

const TTL_MS = 24 * 3600 * 1000;
let key: Buffer | undefined;
/** Clé dérivée (HKDF) de la clé maîtresse : aucun nouveau secret à gérer, mais usage séparé. */
function signingKey(): Buffer {
  key ??= Buffer.from(hkdfSync("sha256", Buffer.from(env().TOTP_ENCRYPTION_KEY, "base64"), Buffer.alloc(0), "p2/exercise-ticket/v1", 32));
  return key;
}
const mac = (body: string) => createHmac("sha256", signingKey()).update(body).digest("base64url");

export function signTicket(p: Omit<ExerciseTicket, "v" | "t" | "n"> & { n: string }, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ v: 1, ...p, t: now } satisfies ExerciseTicket)).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function verifyTicket(token: unknown, userId: string, now = Date.now()): ExerciseTicket | null {
  if (typeof token !== "string" || token.length > 2000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(mac(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  let parsed: ExerciseTicket;
  try {
    parsed = Payload.parse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
  } catch {
    return null;
  }
  if (parsed.u !== userId) return null; // anti-IDOR : un jeton ne sert qu'à l'élève pour qui il a été émis
  if (now - parsed.t > TTL_MS || parsed.t - now > 60_000) return null;
  return parsed;
}

/** Identifiant d'essai déterministe (UUID) : un même exercice émis ne peut être noté qu'une fois. */
export function attemptIdFor(t: ExerciseTicket): string {
  const h = createHmac("sha256", signingKey()).update(`attempt:${t.u}:${t.e}:${t.s}:${t.t}:${t.n}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Identifiant stable (format UUID) dérivé d'une étiquette : sert de clé anti-rejeu. */
export function stableUuid(label: string): string {
  const h = createHmac("sha256", signingKey()).update(label).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
