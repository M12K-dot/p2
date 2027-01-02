/**
 * Choisir un nouveau mot de passe par un lien à usage unique.
 * - Le jeton (256 bits) n'existe que dans le lien : la base ne garde que son
 *   SHA-256, comme pour les sessions.
 * - Il est placé après le « # » de l'adresse : le navigateur ne l'envoie ni au
 *   serveur, ni aux journaux d'accès, ni dans l'en-tête Referer.
 * - Le compte modifié est toujours celui du jeton, jamais un identifiant reçu
 *   du navigateur (anti-IDOR).
 * - La double authentification n'est ni retirée ni contournée : après le
 *   changement, il faut se connecter normalement, second facteur compris.
 */
import type { PasswordResetPurpose, PrismaClient, Tx } from "@p2/db";
import { randomToken, sha256 } from "./crypto";
import { hashPassword, passwordSchema } from "./password";
import { AuthError, hashIp, rateLimit, type AuthDeps } from "./service";

export const RESET_PATH = "/nouveau-mot-de-passe";
/** Durée de validité d'un lien, en heures. */
export const RESET_TTL_HOURS = { EMAIL: 1, ADMIN: 24, INVITATION: 7 * 24 } as const satisfies Record<PasswordResetPurpose, number>;

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const USABLE = ["ACTIVE", "PENDING_CONSENT"] as const;
const INVALID = "Ce lien ne marche plus : il a déjà servi, il a expiré ou il est incomplet. Demande un nouveau lien.";

const now = (d: AuthDeps) => (d.now ? d.now() : new Date());
/** Adresse relative du lien : le jeton est dans le fragment. */
export const resetPath = (token: string) => `${RESET_PATH}#${token}`;

/**
 * Crée un lien pour un compte et annule les précédents. L'appelant a déjà
 * vérifié le droit de le faire. Le jeton rendu ne peut pas être relu ensuite.
 */
export async function issueResetToken(
  db: PrismaClient | Tx,
  o: { userId: string; purpose: PasswordResetPurpose; createdBy?: string | null; now?: Date },
) {
  const at = o.now ?? new Date();
  const token = randomToken(32);
  const expiresAt = new Date(at.getTime() + RESET_TTL_HOURS[o.purpose] * 3_600_000);
  await db.passwordResetToken.updateMany({ where: { userId: o.userId, usedAt: null, revokedAt: null }, data: { revokedAt: at } });
  await db.passwordResetToken.create({
    data: { userId: o.userId, tokenHash: sha256(token), purpose: o.purpose, createdByUserId: o.createdBy ?? null, expiresAt, createdAt: at },
  });
  return { path: resetPath(token), expiresAt };
}

const liveToken = (token: string, at: Date) => ({
  tokenHash: sha256(token), usedAt: null, revokedAt: null, expiresAt: { gt: at },
  user: { deletedAt: null, status: { in: [...USABLE] } },
});

async function limitByIp(d: AuthDeps, ip: string | null) {
  const rl = await rateLimit(d, `reset:ip:${hashIp(d, ip) ?? "unknown"}`, 100, 600); // large : une classe entière peut partager une adresse
  if (!rl.allowed) throw new AuthError("RATE_LIMITED", "Trop de tentatives. Réessaie dans quelques minutes.");
}

/** Le lien est-il encore valable ? Rend l'identifiant du compte qu'il ouvre (le porteur du lien peut déjà tout en faire). */
export async function inspectResetToken(d: AuthDeps, token: string, ip: string | null) {
  await limitByIp(d, ip);
  const t = TOKEN_RE.test(token)
    ? await d.db.passwordResetToken.findFirst({ where: liveToken(token, now(d)), select: { purpose: true, user: { select: { username: true, email: true } } } })
    : null;
  if (!t) throw new AuthError("RESET_INVALID", INVALID);
  return { identifier: t.user.username ?? t.user.email ?? "", first: t.purpose === "INVITATION" };
}

/** Enregistre le nouveau mot de passe et consomme le lien, d'un seul bloc. */
export async function resetPassword(d: AuthDeps, raw: { token: string; password: unknown; confirm: unknown }, ip: string | null) {
  await limitByIp(d, ip);
  const at = now(d);
  if (!TOKEN_RE.test(raw.token)) throw new AuthError("RESET_INVALID", INVALID);
  const parsed = passwordSchema.safeParse(raw.password);
  if (!parsed.success) throw new AuthError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Mot de passe invalide");
  if (raw.confirm !== parsed.data) throw new AuthError("INVALID_INPUT", "Les deux mots de passe ne sont pas identiques");
  // Vérifié avant le hachage (coûteux), puis de nouveau dans la transaction.
  if (!(await d.db.passwordResetToken.findFirst({ where: liveToken(raw.token, at), select: { id: true } }))) throw new AuthError("RESET_INVALID", INVALID);
  const passwordHash = await hashPassword(parsed.data);

  return d.db.$transaction(async (tx) => {
    // Consommation atomique, en une seule requête : de deux envois simultanés, un seul passe.
    const used = await tx.$queryRaw<{ user_id: string; purpose: PasswordResetPurpose }[]>`
      UPDATE password_reset_tokens t SET used_at = ${at}
      FROM users u
      WHERE u.id = t.user_id AND u.deleted_at IS NULL AND u.status IN ('ACTIVE', 'PENDING_CONSENT')
        AND t.token_hash = ${sha256(raw.token)} AND t.used_at IS NULL AND t.revoked_at IS NULL AND t.expires_at > ${at}
      RETURNING t.user_id, t.purpose::text AS purpose`;
    if (used.length !== 1) throw new AuthError("RESET_INVALID", INVALID);
    const { user_id: userId, purpose } = used[0]!;
    await tx.user.update({ where: { id: userId }, data: { passwordHash, failedLogins: 0, lockedUntil: null } });
    await tx.passwordResetToken.updateMany({ where: { userId, usedAt: null, revokedAt: null }, data: { revokedAt: at } });
    const closed = await tx.session.deleteMany({ where: { userId } });
    await tx.auditLog.create({
      data: { actorUserId: userId, action: "auth.password_reset", entityType: "user", entityId: userId, ipHash: hashIp(d, ip), metadata: { purpose, sessionsClosed: closed.count } },
    });
    return { userId };
  });
}

/**
 * Demande faite par le titulaire : envoie un lien si un compte utilisable avec
 * une adresse correspond. Ne rend rien : l'appelant affiche toujours le même
 * message, que le compte existe ou non.
 */
export async function sendResetEmail(d: AuthDeps, rawIdentifier: unknown, appUrl: string, send: (m: { to: string; subject: string; text: string }) => Promise<void>): Promise<void> {
  const ident = typeof rawIdentifier === "string" ? rawIdentifier.trim().toLowerCase() : "";
  if (ident.length < 3 || ident.length > 254) return;
  const user = await d.db.user.findFirst({
    where: { OR: [{ email: ident }, { username: ident }], deletedAt: null, status: { in: [...USABLE] } },
    select: { id: true, email: true },
  });
  if (!user?.email) return;
  // Trois messages par heure et par compte : la boîte du titulaire n'est pas inondée.
  if (!(await rateLimit(d, `reset:user:${user.id}`, 3, 3600)).allowed) return;
  const { path } = await issueResetToken(d.db, { userId: user.id, purpose: "EMAIL", now: now(d) });
  await send({
    to: user.email,
    subject: "Choisis ton nouveau mot de passe P2",
    text: [
      "Bonjour,", "",
      "Une demande de nouveau mot de passe a été faite pour ton compte P2.",
      "Ouvre ce lien pour en choisir un. Il marche une seule fois, pendant 1 heure :", "",
      new URL(path, appUrl).toString(), "",
      "Si tu n'as rien demandé, ignore ce message : ton mot de passe ne change pas.",
    ].join("\n"),
  });
  await d.db.auditLog.create({ data: { actorUserId: null, action: "auth.password_reset_sent", entityType: "user", entityId: user.id, metadata: {} } });
}

/** Contact d'aide affiché sur la page « Mot de passe oublié », réglé par l'administration. */
export const HELP_CONTACT_KEY = "auth.helpContact";
export async function helpContact(db: PrismaClient | Tx): Promise<string | null> {
  const v = (await db.appSetting.findUnique({ where: { key: HELP_CONTACT_KEY } }))?.value;
  return typeof v === "string" && v.trim() ? v.trim() : null;
}
