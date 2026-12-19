/**
 * Codes à usage limité (liaison parent, adhésion à une classe, rattachement
 * d'un enseignant à un établissement). Le code n'est jamais stocké en clair :
 * seule son empreinte SHA-256 l'est. 8 caractères sur un alphabet de 31
 * (sans 0/O, 1/I/L) : environ 40 bits, avec un nombre d'essais limité.
 */
import { randomInt } from "node:crypto";
import type { InvitationKind, PrismaClient, Tx } from "@p2/db";

type Db = PrismaClient | Tx;
import { sha256 } from "@/server/auth/crypto";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export class AccountError extends Error {
  constructor(public status: 400 | 403 | 404 | 409 | 429, message: string) {
    super(message);
  }
}

export function newCode(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Normalise une saisie (minuscules, espaces, tiret absent, O/0 ou I/1 confondus). */
export function normalizeCode(raw: string): string | null {
  const s = raw.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (!/^[A-Z0-9]{8}$/.test(s)) return null;
  // 0 et 1 n'existent pas dans l'alphabet : une saisie qui en contient est fausse.
  if (/[01]/.test(s)) return null;
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

export const codeHash = (code: string) => sha256(`p2-code:${code}`);

/** Limite de tentatives de saisie de code, par utilisateur, en base (fenêtre fixe). */
export async function limitAttempts(db: PrismaClient, userId: string, now = new Date()) {
  const windowSec = 900;
  const t = now.getTime();
  const windowStart = new Date(t - (t % (windowSec * 1000)));
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit_buckets (key, window_start, count) VALUES (${`code:${userId}`}, ${windowStart}, 1)
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limit_buckets.count + 1, updated_at = now()
    RETURNING count`;
  if ((rows[0]?.count ?? 99) > 10) throw new AccountError(429, "Trop d'essais. Réessaie dans un quart d'heure.");
}

/**
 * Consomme un code : vérifie type, validité et nombre d'usages, puis incrémente
 * l'usage de façon atomique (deux saisies simultanées ne dépassent jamais le maximum).
 */
export async function consumeCode(db: Db, kind: InvitationKind, raw: string, now = new Date()) {
  const code = normalizeCode(raw);
  const invalid = new AccountError(404, "Code inconnu ou expiré.");
  if (!code) throw invalid;
  const inv = await db.invitation.findUnique({ where: { codeHash: codeHash(code) } });
  if (!inv || inv.kind !== kind || inv.revokedAt || inv.expiresAt <= now || inv.uses >= inv.maxUses) throw invalid;
  const r = await db.invitation.updateMany({ where: { id: inv.id, uses: { lt: inv.maxUses }, revokedAt: null }, data: { uses: { increment: 1 } } });
  if (r.count !== 1) throw invalid;
  return inv;
}

/** Crée un code ; révoque d'abord les codes encore valides du même objet. */
export async function issueCode(
  db: Db,
  o: { kind: InvitationKind; createdBy: string; classId?: string; schoolId?: string; studentId?: string; maxUses: number; days: number },
  now = new Date(),
) {
  await db.invitation.updateMany({
    where: {
      kind: o.kind, revokedAt: null, expiresAt: { gt: now },
      ...(o.classId ? { classId: o.classId } : {}), ...(o.schoolId ? { schoolId: o.schoolId } : {}),
      ...(o.studentId ? { studentId: o.studentId } : { createdBy: o.createdBy }),
    },
    data: { revokedAt: now },
  });
  const code = newCode();
  const inv = await db.invitation.create({
    data: {
      kind: o.kind, codeHash: codeHash(code), createdBy: o.createdBy, classId: o.classId ?? null, schoolId: o.schoolId ?? null,
      studentId: o.studentId ?? null, maxUses: o.maxUses, expiresAt: new Date(now.getTime() + o.days * 86_400_000),
    },
  });
  return { code, expiresAt: inv.expiresAt, maxUses: inv.maxUses };
}
