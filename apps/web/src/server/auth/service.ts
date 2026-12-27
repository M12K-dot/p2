/**
 * Cœur de l'authentification, indépendant de Next.js (testable sur une vraie base).
 * Toutes les écritures passent par le client système : l'utilisateur n'est pas
 * encore authentifié ou l'opération porte sur ses secrets.
 */
import type { PrismaClient, RoleCode, Tx } from "@p2/db";
import { z } from "zod";
import { OPEN_LEVEL } from "../classes-ouvertes";
import { decrypt, encrypt, hmacSha256, randomToken, sha256 } from "./crypto";
import { burnPasswordTime, hashPassword, passwordSchema, verifyPassword } from "./password";
import { generateRecoveryCodes, generateTotpSecret, otpauthUri, qrSvg, verifyTotp } from "./totp";

export interface AuthDeps {
  db: PrismaClient;
  totpKey: string;
  ipSalt: string;
  sessionTtlDays: number;
  issuer?: string;
  now?: () => Date;
}

export class AuthError extends Error {
  constructor(
    public code:
      | "INVALID_CREDENTIALS" | "LOCKED" | "RATE_LIMITED" | "IDENTIFIER_TAKEN" | "INVALID_INPUT"
      | "TOTP_INVALID" | "TOTP_LOCKED" | "TOTP_NOT_PENDING" | "TOTP_ALREADY_ENABLED" | "TOTP_NOT_ENABLED" | "FORBIDDEN" | "RESET_INVALID"
      | "PASSKEY_INVALID" | "REAUTH_REQUIRED",
    message: string,
  ) {
    super(message);
  }
}

const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MIN = 15;
const TOTP_MAX_FAILS = 5;
const TOTP_LOCK_MIN = 15;

/** Rôles qui décident de ce qui est publié ou des comptes : second facteur obligatoire. */
export const PRIVILEGED_ROLES = ["ADMIN", "REVIEWER"] as const satisfies readonly RoleCode[];
/** Changer la protection d'un compte exige une connexion complète de moins de quinze minutes. */
export const RECENT_LOGIN_MIN = 15;

const now = (d: AuthDeps) => (d.now ? d.now() : new Date());
const addMin = (t: Date, m: number) => new Date(t.getTime() + m * 60_000);

// ───────── Limitation de débit (fenêtre fixe en base, compatible serverless) ─────────

export async function rateLimit(d: AuthDeps, key: string, limit: number, windowSec: number) {
  const t = now(d).getTime();
  const windowStart = new Date(t - (t % (windowSec * 1000)));
  const rows = await d.db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit_buckets (key, window_start, count) VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limit_buckets.count + 1, updated_at = now()
    RETURNING count`;
  const count = rows[0]?.count ?? limit + 1;
  return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
}

export const hashIp = (d: AuthDeps, ip: string | null | undefined) => (ip ? hmacSha256(d.ipSalt, ip) : null);

export async function audit(
  d: AuthDeps,
  e: { actorUserId?: string | null; action: string; entityType: string; entityId?: string | null; ip?: string | null; metadata?: Record<string, unknown> },
) {
  await d.db.auditLog.create({
    data: {
      actorUserId: e.actorUserId ?? null, action: e.action, entityType: e.entityType, entityId: e.entityId ?? null,
      ipHash: hashIp(d, e.ip), metadata: (e.metadata ?? {}) as object,
    },
  });
}

// ───────── Inscription ─────────

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "3 caractères minimum")
  .max(32, "32 caractères maximum")
  .regex(/^[a-zA-Z0-9._-]+$/, "Lettres, chiffres, point, tiret ou souligné uniquement");

export const registerSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("STUDENT"),
    username: usernameSchema,
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(40),
    levelId: z.uuid("Classe inconnue"),
    // Série (francophone) ou filière (anglophone) : obligatoire si la classe en a.
    trackId: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.uuid("Série inconnue").optional()),
    email: z.string().trim().toLowerCase().email().max(254).optional(),
  }),
  z.object({
    kind: z.enum(["PARENT", "TEACHER"]),
    email: z.string().trim().toLowerCase().email().max(254),
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(80),
  }),
]);
export type RegisterInput = z.infer<typeof registerSchema>;

function pseudonymFrom(displayName: string): string {
  const first = displayName.split(/\s+/)[0]!.replace(/[^a-zA-ZÀ-ÿ]/g, "").slice(0, 12) || "Élève";
  return `${first}#${randomToken(3).replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase()}`;
}

/** Vérifie qu'une classe est ouverte et que la série va avec elle ; rend de quoi écrire la ligne de l'élève. */
export async function classChoice(tx: Tx, input: { levelId: string; trackId?: string }) {
  // Recherche par identifiant, jamais par code : plusieurs programmes
  // (francophone, anglophone) peuvent partager un code de classe.
  const level = await tx.academicLevel.findFirst({
    where: { id: input.levelId, ...OPEN_LEVEL },
    select: { id: true, tracks: { select: { trackId: true } } },
  });
  if (!level) throw new AuthError("INVALID_INPUT", "Classe inconnue");
  // La série doit être ouverte dans cette classe (level_tracks) ; une classe
  // sans série n'en accepte aucune. La base le vérifie aussi (trigger).
  const open = new Set(level.tracks.map((t) => t.trackId));
  if (open.size > 0 && !input.trackId) throw new AuthError("INVALID_INPUT", "Choisis ta série");
  if (input.trackId && !open.has(input.trackId)) throw new AuthError("INVALID_INPUT", "Série inconnue pour cette classe");
  return { academicLevelId: level.id, trackId: input.trackId ?? null };
}

/** Profil d'élève rattaché à sa classe et à sa série (inscription, ou création par l'administration). */
export async function createStudentRow(tx: Tx, userId: string, input: { levelId: string; trackId?: string; displayName: string }) {
  const choice = await classChoice(tx, input);
  // Mineur par défaut : consentement parental en attente. Dans les classements de sa classe, seul un nom de combat inventé est montré ; il peut s'en retirer.
  await tx.student.create({
    data: {
      userId, ...choice,
      pseudonym: pseudonymFrom(input.displayName), consentStatus: "PENDING", leaderboardOptIn: true,
    },
  });
}

export async function registerUser(d: AuthDeps, raw: unknown) {
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) throw new AuthError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Données invalides");
  const input = parsed.data;
  const passwordHash = await hashPassword(input.password);

  return d.db.$transaction(async (tx) => {
    const email = input.email ?? null;
    const username = input.kind === "STUDENT" ? input.username : null;
    const taken = await tx.user.findFirst({
      where: { OR: [...(email ? [{ email }] : []), ...(username ? [{ username }] : [])] },
      select: { id: true },
    });
    if (taken) throw new AuthError("IDENTIFIER_TAKEN", "Cet identifiant est déjà utilisé");

    const role = await tx.role.findUniqueOrThrow({ where: { code: input.kind as RoleCode } });
    const user = await tx.user.create({
      data: {
        email, username, passwordHash,
        profile: { create: { displayName: input.displayName } },
        roles: { create: { roleId: role.id } },
      },
    });

    if (input.kind === "STUDENT") {
      await createStudentRow(tx, user.id, input);
    } else if (input.kind === "PARENT") {
      await tx.parent.create({ data: { userId: user.id } });
    } else {
      await tx.teacher.create({ data: { userId: user.id } });
    }
    await tx.auditLog.create({ data: { actorUserId: user.id, action: "auth.register", entityType: "user", entityId: user.id, metadata: { kind: input.kind } } });
    return { userId: user.id };
  });
}

// ───────── Connexion ─────────

export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(128),
});

export async function authenticate(d: AuthDeps, raw: unknown, ip: string | null) {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) throw new AuthError("INVALID_CREDENTIALS", "Identifiant ou mot de passe incorrect");
  const { identifier, password } = parsed.data;

  const ipKey = hashIp(d, ip) ?? "unknown";
  const rl = await rateLimit(d, `login:ip:${ipKey}`, 20, 600);
  if (!rl.allowed) throw new AuthError("RATE_LIMITED", "Trop de tentatives. Réessaie dans quelques minutes.");

  const ident = identifier.toLowerCase();
  const user = await d.db.user.findFirst({
    where: { OR: [{ email: ident }, { username: ident }], deletedAt: null },
    include: { totp: { select: { enabledAt: true } }, _count: { select: { passkeys: true } } },
  });
  if (!user) {
    await burnPasswordTime(password);
    throw new AuthError("INVALID_CREDENTIALS", "Identifiant ou mot de passe incorrect");
  }
  if (user.lockedUntil && user.lockedUntil > now(d)) {
    throw new AuthError("LOCKED", "Compte temporairement verrouillé après plusieurs échecs. Réessaie plus tard.");
  }
  if (user.status === "SUSPENDED" || user.status === "DELETED") {
    await burnPasswordTime(password);
    throw new AuthError("INVALID_CREDENTIALS", "Identifiant ou mot de passe incorrect");
  }
  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) {
    // Un verrou expiré efface les échecs d'avant : sans cela, un seul nouvel échec reverrouillait le compte.
    const fails = (user.lockedUntil ? 0 : user.failedLogins) + 1;
    await d.db.user.update({
      where: { id: user.id },
      data: { failedLogins: fails, lockedUntil: fails >= LOGIN_MAX_FAILS ? addMin(now(d), LOGIN_LOCK_MIN) : null },
    });
    await audit(d, { actorUserId: user.id, action: "auth.login_failed", entityType: "user", entityId: user.id, ip });
    throw new AuthError("INVALID_CREDENTIALS", "Identifiant ou mot de passe incorrect");
  }
  await d.db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: now(d) } });
  // Second facteur dû : codes TOTP ou clé d'accès (même faite pour une ancienne adresse du site).
  const needsMfa = Boolean(user.totp?.enabledAt) || user._count.passkeys > 0;
  const token = await createSession(d, user.id, { mfaPassed: !needsMfa, ip });
  await audit(d, { actorUserId: user.id, action: "auth.login", entityType: "user", entityId: user.id, ip, metadata: { needsMfa } });
  return { userId: user.id, token, needsMfa };
}

// ───────── Sessions (jeton opaque ; seul son SHA-256 est stocké) ─────────

export async function createSession(d: AuthDeps, userId: string, o: { mfaPassed: boolean; ip?: string | null; userAgent?: string | null }) {
  const token = randomToken(32);
  await d.db.session.create({
    data: {
      userId, tokenHash: sha256(token), mfaPassed: o.mfaPassed, createdAt: now(d),
      expiresAt: new Date(now(d).getTime() + d.sessionTtlDays * 86_400_000),
      ipHash: hashIp(d, o.ip), userAgent: o.userAgent?.slice(0, 255) ?? null,
    },
  });
  return token;
}

export async function resolveSession(d: AuthDeps, token: string | undefined | null) {
  if (!token || token.length < 32 || token.length > 64) return null;
  const s = await d.db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      user: {
        select: {
          id: true, email: true, username: true, status: true, deletedAt: true,
          profile: { select: { displayName: true } },
          roles: { select: { role: { select: { code: true } } } },
          totp: { select: { enabledAt: true } },
          _count: { select: { passkeys: true } },
        },
      },
    },
  });
  if (!s) return null;
  if (s.expiresAt <= now(d) || s.user.deletedAt || s.user.status === "SUSPENDED" || s.user.status === "DELETED") {
    await d.db.session.deleteMany({ where: { id: s.id } });
    return null;
  }
  // Mise à jour paresseuse de l'activité (au plus toutes les 10 minutes).
  if (now(d).getTime() - s.lastSeenAt.getTime() > 10 * 60_000) {
    await d.db.session.update({ where: { id: s.id }, data: { lastSeenAt: now(d) } });
  }
  return {
    sessionId: s.id,
    mfaPassed: s.mfaPassed,
    user: {
      id: s.user.id,
      email: s.user.email,
      username: s.user.username,
      displayName: s.user.profile?.displayName ?? s.user.username ?? "",
      roles: s.user.roles.map((r) => r.role.code) as RoleCode[],
      totpEnabled: Boolean(s.user.totp?.enabledAt),
      /** Protégé par un second facteur, quel qu'il soit : codes TOTP ou clé d'accès. */
      mfaEnabled: Boolean(s.user.totp?.enabledAt) || s.user._count.passkeys > 0,
    },
  };
}
export type ResolvedSession = NonNullable<Awaited<ReturnType<typeof resolveSession>>>;

export async function revokeSession(d: AuthDeps, token: string) {
  await d.db.session.deleteMany({ where: { tokenHash: sha256(token) } });
}

// ───────── TOTP ─────────

/**
 * Vrai si cette session a été ouverte (mot de passe) et validée (second facteur
 * s'il y en a un) il y a moins de quinze minutes. Une session volée ou un
 * téléphone laissé ouvert ne suffit donc pas pour changer la protection.
 */
export async function isRecentLogin(d: AuthDeps, who: { sessionId: string; userId: string }): Promise<boolean> {
  const since = new Date(now(d).getTime() - RECENT_LOGIN_MIN * 60_000);
  return (await d.db.session.count({ where: { id: who.sessionId, userId: who.userId, mfaPassed: true, createdAt: { gt: since }, expiresAt: { gt: now(d) } } })) === 1;
}

export async function assertRecentLogin(d: AuthDeps, who: { sessionId: string; userId: string }) {
  if (!(await isRecentLogin(d, who))) throw new AuthError("REAUTH_REQUIRED", "Reconnecte-toi d'abord : c'est demandé pour changer la protection du compte.");
}

/**
 * Un compte déjà protégé par une clé d'accès n'accepte un second moyen (les
 * codes) que d'une session complète et récente : sinon, une session volée
 * suffirait à s'ajouter une porte.
 */
async function assertMayAddTotp(d: AuthDeps, userId: string, sessionId?: string) {
  if ((await d.db.passkey.count({ where: { userId } })) === 0) return;
  if (!sessionId) throw new AuthError("REAUTH_REQUIRED", "Reconnecte-toi d'abord.");
  await assertRecentLogin(d, { sessionId, userId });
}

export async function beginTotpSetup(d: AuthDeps, userId: string, account: string, sessionId?: string) {
  await assertMayAddTotp(d, userId, sessionId);
  const existing = await d.db.totpFactor.findUnique({ where: { userId } });
  if (existing?.enabledAt) throw new AuthError("TOTP_ALREADY_ENABLED", "La double authentification est déjà active");
  const secret = generateTotpSecret();
  const secretEncrypted = encrypt(secret, d.totpKey);
  await d.db.totpFactor.upsert({
    where: { userId },
    create: { userId, secretEncrypted },
    update: { secretEncrypted, failedAttempts: 0, lockedUntil: null, lastUsedStep: null },
  });
  const uri = otpauthUri(secret, account, d.issuer ?? "P2 Maths");
  return { secret, uri, qrSvg: await qrSvg(uri) };
}

async function checkTotpCode(d: AuthDeps, userId: string, code: string, requireEnabled: boolean) {
  const f = await d.db.totpFactor.findUnique({ where: { userId } });
  if (!f) throw new AuthError(requireEnabled ? "TOTP_NOT_ENABLED" : "TOTP_NOT_PENDING", "Double authentification non configurée");
  if (requireEnabled && !f.enabledAt) throw new AuthError("TOTP_NOT_ENABLED", "Double authentification non activée");
  if (!requireEnabled && f.enabledAt) throw new AuthError("TOTP_ALREADY_ENABLED", "Déjà activée");
  if (f.lockedUntil && f.lockedUntil > now(d)) throw new AuthError("TOTP_LOCKED", "Trop d'essais. Réessaie dans 15 minutes.");

  const step = verifyTotp(decrypt(f.secretEncrypted, d.totpKey), code.replace(/\s/g, ""), {
    nowMs: now(d).getTime(), lastUsedStep: f.lastUsedStep,
  });
  if (step === null) {
    const fails = f.failedAttempts + 1;
    await d.db.totpFactor.update({
      where: { userId },
      data: { failedAttempts: fails, lockedUntil: fails >= TOTP_MAX_FAILS ? addMin(now(d), TOTP_LOCK_MIN) : null },
    });
    throw new AuthError("TOTP_INVALID", "Code incorrect");
  }
  await d.db.totpFactor.update({ where: { userId }, data: { failedAttempts: 0, lockedUntil: null, lastUsedStep: step } });
}

/** Confirme l'activation et renvoie les codes de secours (affichés une seule fois). */
export async function confirmTotpSetup(d: AuthDeps, userId: string, code: string, sessionId?: string) {
  await assertMayAddTotp(d, userId, sessionId);
  await checkTotpCode(d, userId, code, false);
  const codes = generateRecoveryCodes();
  await d.db.$transaction([
    d.db.totpFactor.update({ where: { userId }, data: { enabledAt: now(d) } }),
    d.db.totpRecoveryCode.deleteMany({ where: { userId } }),
    d.db.totpRecoveryCode.createMany({ data: codes.map((c) => ({ userId, codeHash: sha256(c) })) }),
  ]);
  await audit(d, { actorUserId: userId, action: "auth.totp_enabled", entityType: "user", entityId: userId });
  return codes;
}

/** Second facteur à la connexion : code TOTP ou code de secours (usage unique). */
export async function completeMfa(d: AuthDeps, sessionId: string, userId: string, code: string) {
  // Compté ici aussi : un compte protégé par sa seule clé d'accès n'a pas le compteur d'échecs du TOTP.
  if (!(await rateLimit(d, `mfa:code:${userId}`, 20, 900)).allowed) throw new AuthError("RATE_LIMITED", "Trop d'essais. Réessaie dans 15 minutes.");
  const trimmed = code.trim().toLowerCase();
  if (/^[a-z0-9]{5}-[a-z0-9]{5}$/.test(trimmed)) {
    const f = await d.db.totpFactor.findUnique({ where: { userId } });
    if (f?.lockedUntil && f.lockedUntil > now(d)) throw new AuthError("TOTP_LOCKED", "Trop d'essais. Réessaie dans 15 minutes.");
    const used = await d.db.totpRecoveryCode.updateMany({
      where: { userId, codeHash: sha256(trimmed), usedAt: null },
      data: { usedAt: now(d) },
    });
    if (used.count !== 1) {
      if (f) {
        const fails = f.failedAttempts + 1;
        await d.db.totpFactor.update({ where: { userId }, data: { failedAttempts: fails, lockedUntil: fails >= TOTP_MAX_FAILS ? addMin(now(d), TOTP_LOCK_MIN) : null } });
      }
      throw new AuthError("TOTP_INVALID", "Code incorrect");
    }
    await audit(d, { actorUserId: userId, action: "auth.recovery_code_used", entityType: "user", entityId: userId });
  } else {
    await checkTotpCode(d, userId, trimmed, true);
  }
  await d.db.session.update({ where: { id: sessionId }, data: { mfaPassed: true } });
}

export async function disableTotp(d: AuthDeps, userId: string, code: string) {
  // Obligatoire pour l'administration et la relecture : refusé côté serveur, pas seulement masqué.
  const privileged = await d.db.userRole.count({ where: { userId, role: { code: { in: [...PRIVILEGED_ROLES] } } } });
  if (privileged > 0) throw new AuthError("FORBIDDEN", "La double authentification est obligatoire pour votre rôle");
  await checkTotpCode(d, userId, code, true);
  // Les codes de secours restent tant qu'une clé d'accès protège le compte.
  const keys = await d.db.passkey.count({ where: { userId } });
  await d.db.$transaction([
    d.db.totpFactor.delete({ where: { userId } }),
    ...(keys === 0 ? [d.db.totpRecoveryCode.deleteMany({ where: { userId } })] : []),
  ]);
  await audit(d, { actorUserId: userId, action: "auth.totp_disabled", entityType: "user", entityId: userId });
}
