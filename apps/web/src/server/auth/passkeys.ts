/**
 * Clés d'accès (Face ID, Touch ID, Windows Hello) comme second facteur, après
 * le mot de passe. Indépendant de Next.js, testable sur une vraie base.
 * - Le compte est toujours celui de la session ouverte, jamais un identifiant
 *   reçu du navigateur ; une clé d'un autre compte est refusée (anti-IDOR).
 * - Chaque défi sert une fois, cinq minutes, pour une session et un usage.
 * - Ajouter ou retirer une clé exige une connexion complète et récente.
 * - Un compte à second facteur obligatoire ne peut pas perdre son dernier.
 */
import type { PrismaClient, Tx, WebauthnPurpose } from "@p2/db";
import { z } from "zod";
import { randomToken, sha256 } from "./crypto";
import { assertRecentLogin, AuthError, audit, hashIp, PRIVILEGED_ROLES, rateLimit, type AuthDeps } from "./service";
import { generateRecoveryCodes } from "./totp";
import {
  ALGORITHMS, b64urlDecode, counterOk, exportKey, parseAttestation, parseAuthenticatorData, parseClientData,
  verifySignature, WebauthnError, type RelyingParty,
} from "./webauthn";

export const CHALLENGE_TTL_MIN = 5;
export const MAX_PASSKEYS = 10;
const TIMEOUT_MS = CHALLENGE_TTL_MIN * 60_000;

const now = (d: AuthDeps) => (d.now ? d.now() : new Date());
const REFUSED = "La vérification n'a pas marché. Réessaie.";

type Who = { sessionId: string; userId: string; ip?: string | null };

const b64 = (max: number) => z.string().min(1).max(max).regex(/^[A-Za-z0-9_-]+$/);
const registrationSchema = z.object({
  id: b64(1364), clientDataJSON: b64(4000), attestationObject: b64(16_000),
  transports: z.array(z.string()).max(10).default([]),
});
const assertionSchema = z.object({
  id: b64(1364), clientDataJSON: b64(4000), authenticatorData: b64(4000), signature: b64(1400),
  userHandle: b64(200).nullish(),
});
const TRANSPORTS = ["internal", "hybrid", "usb", "nfc", "ble", "smart-card"];

/** Identifiant opaque confié à l'appareil : l'UUID du compte, sans nom ni adresse. */
const userHandle = (userId: string) => Buffer.from(userId.replace(/-/g, ""), "hex").toString("base64url");

// ───────────────────────────── Défis ─────────────────────────────

async function issueChallenge(d: AuthDeps, who: Who, purpose: WebauthnPurpose) {
  if (!(await rateLimit(d, `passkey:options:${who.userId}`, 60, 600)).allowed) throw new AuthError("RATE_LIMITED", "Trop de tentatives. Réessaie dans quelques minutes.");
  const at = now(d);
  const challenge = randomToken(32);
  // Ménage : les défis finis de cette session ne s'accumulent pas.
  await d.db.webauthnChallenge.deleteMany({ where: { sessionId: who.sessionId, OR: [{ usedAt: { not: null } }, { expiresAt: { lte: at } }] } });
  await d.db.webauthnChallenge.create({
    data: { userId: who.userId, sessionId: who.sessionId, purpose, challengeHash: sha256(challenge), createdAt: at, expiresAt: new Date(at.getTime() + CHALLENGE_TTL_MIN * 60_000) },
  });
  return challenge;
}

/** Consommation atomique : de deux envois simultanés, un seul passe. Un défi essayé est perdu, réussi ou non. */
async function consumeChallenge(d: AuthDeps, who: Who, purpose: WebauthnPurpose, challenge: string) {
  const at = now(d);
  const used = await d.db.webauthnChallenge.updateMany({
    where: { challengeHash: sha256(challenge), sessionId: who.sessionId, userId: who.userId, purpose, usedAt: null, expiresAt: { gt: at } },
    data: { usedAt: at },
  });
  if (used.count !== 1) throw new WebauthnError("défi inconnu, déjà utilisé ou expiré");
}

/** Essais limités, refus journalisé, et un seul message pour toutes les causes. */
async function guarded<T>(d: AuthDeps, who: Who, step: "add" | "login", run: () => Promise<T>): Promise<T> {
  if (!(await rateLimit(d, `passkey:try:${who.userId}`, 10, 900)).allowed) throw new AuthError("RATE_LIMITED", "Trop d'essais. Réessaie dans 15 minutes.");
  try {
    return await run();
  } catch (e) {
    if (!(e instanceof WebauthnError || e instanceof z.ZodError)) throw e;
    await audit(d, {
      actorUserId: who.userId, action: "auth.passkey_failed", entityType: "user", entityId: who.userId, ip: who.ip,
      metadata: { step, reason: e instanceof WebauthnError ? e.message : "message mal formé" },
    });
    throw new AuthError("PASSKEY_INVALID", REFUSED);
  }
}

const isPrivileged = async (db: PrismaClient | Tx, userId: string) =>
  (await db.userRole.count({ where: { userId, role: { code: { in: [...PRIVILEGED_ROLES] } } } })) > 0;

// ───────────────────────────── Ajout ─────────────────────────────

export async function beginPasskeyRegistration(d: AuthDeps, rp: RelyingParty, who: Who) {
  if (!(await isPrivileged(d.db, who.userId))) throw new AuthError("FORBIDDEN", "Réservé aux administrateurs et aux relecteurs.");
  await assertRecentLogin(d, who);
  const user = await d.db.user.findUniqueOrThrow({
    where: { id: who.userId },
    select: { email: true, username: true, profile: { select: { displayName: true } }, passkeys: { where: { rpId: rp.rpId }, select: { credentialId: true, transports: true } } },
  });
  const name = user.email ?? user.username ?? "Compte P2";
  return {
    challenge: await issueChallenge(d, who, "REGISTER"),
    rp: { id: rp.rpId, name: "P2" },
    user: { id: userHandle(who.userId), name, displayName: user.profile?.displayName ?? name },
    pubKeyCredParams: ALGORITHMS.map((alg) => ({ type: "public-key" as const, alg })),
    timeout: TIMEOUT_MS,
    attestation: "none" as const,
    // « platform » : l'appareil en main, donc Face ID tout de suite, sans QR code ni clé USB.
    authenticatorSelection: { authenticatorAttachment: "platform" as const, residentKey: "preferred" as const, userVerification: "required" as const },
    excludeCredentials: user.passkeys.map((k) => ({ type: "public-key" as const, id: k.credentialId, transports: k.transports })),
  };
}
export type RegistrationOptions = Awaited<ReturnType<typeof beginPasskeyRegistration>>;

/**
 * Enregistre la clé. Si le compte n'avait encore aucun second facteur, rend
 * dix codes de secours (affichés une seule fois) et ferme ses autres sessions,
 * ouvertes avec le seul mot de passe.
 */
export async function finishPasskeyRegistration(d: AuthDeps, rp: RelyingParty, who: Who, raw: unknown, label: string) {
  if (!(await isPrivileged(d.db, who.userId))) throw new AuthError("FORBIDDEN", "Réservé aux administrateurs et aux relecteurs.");
  await assertRecentLogin(d, who);
  return guarded(d, who, "add", async () => {
    const input = registrationSchema.parse(raw);
    const { challenge } = parseClientData(b64urlDecode(input.clientDataJSON), "webauthn.create", rp.origin);
    await consumeChallenge(d, who, "REGISTER", challenge);
    const a = parseAttestation(b64urlDecode(input.attestationObject), rp.rpId);
    const credentialId = a.credential.id.toString("base64url");
    if (credentialId !== input.id) throw new WebauthnError("identifiant de clé incohérent");

    return d.db.$transaction(async (tx) => {
      // Un changement de facteur à la fois par compte.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${who.userId}::uuid FOR UPDATE`;
      if (await tx.passkey.findUnique({ where: { credentialId }, select: { id: true } })) throw new WebauthnError("clé déjà enregistrée");
      const count = await tx.passkey.count({ where: { userId: who.userId } });
      if (count >= MAX_PASSKEYS) throw new AuthError("INVALID_INPUT", `${MAX_PASSKEYS} appareils au maximum : retires-en un d'abord.`);
      const totp = await tx.totpFactor.count({ where: { userId: who.userId, enabledAt: { not: null } } });
      const key = await tx.passkey.create({
        data: {
          userId: who.userId, credentialId, publicKey: exportKey(a.credential.key), algorithm: a.credential.algorithm, rpId: rp.rpId,
          signCount: a.signCount, backupEligible: a.backupEligible, backedUp: a.backedUp,
          transports: input.transports.filter((t, i, all) => TRANSPORTS.includes(t) && all.indexOf(t) === i),
          label: label.trim().slice(0, 60) || "Appareil",
        },
        select: { id: true },
      });
      let recoveryCodes: string[] | undefined;
      if (count === 0 && totp === 0) {
        recoveryCodes = generateRecoveryCodes();
        await tx.totpRecoveryCode.deleteMany({ where: { userId: who.userId } });
        await tx.totpRecoveryCode.createMany({ data: recoveryCodes.map((c) => ({ userId: who.userId, codeHash: sha256(c) })) });
        await tx.session.deleteMany({ where: { userId: who.userId, id: { not: who.sessionId } } });
      }
      await tx.auditLog.create({
        data: { actorUserId: who.userId, action: "auth.passkey_added", entityType: "passkey", entityId: key.id, ipHash: hashIp(d, who.ip), metadata: { synced: a.backedUp, first: count === 0 } },
      });
      return { id: key.id, recoveryCodes };
    });
  });
}

// ───────────────────────────── Second facteur à la connexion ─────────────────────────────

/** Le compte a-t-il une clé utilisable sur ce domaine ? (une clé faite pour une ancienne adresse ne l'est plus) */
export const hasUsablePasskey = async (d: AuthDeps, rp: RelyingParty, userId: string) =>
  (await d.db.passkey.count({ where: { userId, rpId: rp.rpId } })) > 0;

export async function beginPasskeyLogin(d: AuthDeps, rp: RelyingParty, who: Who) {
  const keys = await d.db.passkey.findMany({ where: { userId: who.userId, rpId: rp.rpId }, orderBy: { createdAt: "desc" }, select: { credentialId: true, transports: true } });
  if (!keys.length) throw new AuthError("PASSKEY_INVALID", "Aucun appareil enregistré pour ce compte.");
  return {
    challenge: await issueChallenge(d, who, "LOGIN"),
    rpId: rp.rpId,
    timeout: TIMEOUT_MS,
    userVerification: "required" as const,
    allowCredentials: keys.map((k) => ({ type: "public-key" as const, id: k.credentialId, transports: k.transports })),
  };
}
export type LoginOptions = Awaited<ReturnType<typeof beginPasskeyLogin>>;

export async function completePasskeyLogin(d: AuthDeps, rp: RelyingParty, who: Who, raw: unknown) {
  await guarded(d, who, "login", async () => {
    const input = assertionSchema.parse(raw);
    const clientDataJSON = b64urlDecode(input.clientDataJSON);
    const authenticatorData = b64urlDecode(input.authenticatorData);
    const { challenge } = parseClientData(clientDataJSON, "webauthn.get", rp.origin);
    await consumeChallenge(d, who, "LOGIN", challenge);

    // La clé doit être à ce compte : celle d'un autre est traitée comme inconnue.
    const key = await d.db.passkey.findFirst({ where: { credentialId: input.id, userId: who.userId, rpId: rp.rpId } });
    if (!key) throw new WebauthnError("clé inconnue pour ce compte");
    if (input.userHandle && input.userHandle !== userHandle(who.userId)) throw new WebauthnError("clé d'un autre compte");
    const a = parseAuthenticatorData(authenticatorData, rp.rpId);
    if (a.backupEligible !== key.backupEligible) throw new WebauthnError("nature de la clé changée");
    if (!verifySignature({ publicKey: key.publicKey, authenticatorData, clientDataJSON, signature: b64urlDecode(input.signature) })) throw new WebauthnError("signature fausse");
    if (!counterOk(key.signCount, a.signCount)) throw new WebauthnError("compteur en recul : clé peut-être copiée");

    await d.db.$transaction(async (tx) => {
      // Le compteur ne bouge que s'il n'a pas changé depuis la lecture.
      const moved = await tx.passkey.updateMany({ where: { id: key.id, userId: who.userId, signCount: key.signCount }, data: { signCount: a.signCount, backedUp: a.backedUp, lastUsedAt: now(d) } });
      if (moved.count !== 1) throw new WebauthnError("clé retirée ou déjà utilisée au même moment");
      const opened = await tx.session.updateMany({ where: { id: who.sessionId, userId: who.userId }, data: { mfaPassed: true } });
      if (opened.count !== 1) throw new WebauthnError("session fermée");
      await tx.auditLog.create({ data: { actorUserId: who.userId, action: "auth.passkey_used", entityType: "passkey", entityId: key.id, ipHash: hashIp(d, who.ip), metadata: {} } });
    });
  });
}

// ───────────────────────────── Retrait ─────────────────────────────

export async function removePasskey(d: AuthDeps, rp: RelyingParty, who: Who, passkeyId: unknown) {
  const id = z.uuid().safeParse(passkeyId);
  // Contrôle du droit avant tout le reste : la clé d'un autre compte répond comme une clé inexistante.
  const mine = id.success && (await d.db.passkey.count({ where: { id: id.data, userId: who.userId } })) === 1;
  if (!mine) throw new AuthError("FORBIDDEN", "Cet appareil n'est pas à toi.");
  await assertRecentLogin(d, who);
  await d.db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${who.userId}::uuid FOR UPDATE`;
    // Une clé faite pour une ancienne adresse du site ne compte pas : elle n'ouvre plus rien.
    const others = await tx.passkey.count({ where: { userId: who.userId, rpId: rp.rpId, id: { not: id.data! } } });
    const totp = await tx.totpFactor.count({ where: { userId: who.userId, enabledAt: { not: null } } });
    if (others + totp === 0 && (await isPrivileged(tx, who.userId))) {
      throw new AuthError("FORBIDDEN", "C'est ta seule protection après le mot de passe. Ajoute un autre appareil ou active les codes avant de la retirer.");
    }
    const gone = await tx.passkey.deleteMany({ where: { id: id.data!, userId: who.userId } });
    if (gone.count !== 1) throw new AuthError("FORBIDDEN", "Cet appareil n'est pas à toi.");
    if (others + totp === 0) await tx.totpRecoveryCode.deleteMany({ where: { userId: who.userId } });
    await tx.auditLog.create({ data: { actorUserId: who.userId, action: "auth.passkey_removed", entityType: "passkey", entityId: id.data!, ipHash: hashIp(d, who.ip), metadata: {} } });
  });
}
