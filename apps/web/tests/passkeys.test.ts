/**
 * Clés d'accès (Face ID) comme second facteur : parcours complet et, surtout,
 * chaque refus : autre compte, message rejoué, mauvais site, titulaire non
 * vérifié, connexion ancienne, dernier second facteur.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { asUser, type PrismaClient } from "@p2/db";
import { deleteAccount } from "@/server/accounts/admin-users";
import {
  beginPasskeyLogin, beginPasskeyRegistration, completePasskeyLogin, finishPasskeyRegistration, hasUsablePasskey, removePasskey,
} from "@/server/auth/passkeys";
import { hashPassword } from "@/server/auth/password";
import { authenticate, beginTotpSetup, completeMfa, confirmTotpSetup, disableTotp, resolveSession, type AuthDeps } from "@/server/auth/service";
import { base32Decode, hotp } from "@/server/auth/totp";
import { cborDecode, relyingParty } from "@/server/auth/webauthn";
import { cbor, Device } from "../e2e/authenticator.mjs";
import { freshDb } from "./helpers";

const ORIGIN = "https://p2.exemple.cm";
const site = relyingParty(ORIGIN);
let db: PrismaClient, d: AuthDeps;
let clock = new Date();
const tick = (min: number) => { clock = new Date(clock.getTime() + min * 60_000); };
let n = 0;
let ip = "10.2.0.0";
const codeAt = (secret: string) => hotp(base32Decode(secret), BigInt(Math.floor(clock.getTime() / 30_000)));
let hash: string;

async function account(role: "ADMIN" | "REVIEWER" | "PARENT" = "ADMIN") {
  const email = `compte${++n}@exemple.cm`;
  const r = await db.role.findUniqueOrThrow({ where: { code: role } });
  const u = await db.user.create({ data: { email, passwordHash: hash, roles: { create: { roleId: r.id } }, profile: { create: { displayName: email } } } });
  return { id: u.id, email };
}
type Account = Awaited<ReturnType<typeof account>>;
async function login(a: Account) {
  const r = await authenticate(d, { identifier: a.email, password: "secret2026x" }, ip);
  const s = (await resolveSession(d, r.token))!;
  return { sessionId: s.sessionId, userId: a.id, ip, token: r.token, needsMfa: r.needsMfa };
}
type Who = Awaited<ReturnType<typeof login>>;
const device = (kind: "iphone" | "windows" = "iphone", origin = ORIGIN) => new Device({ origin, kind });
const enroll = async (who: Who, dev = device()) => ({ dev, ...(await finishPasskeyRegistration(d, site, who, dev.register(await beginPasskeyRegistration(d, site, who)), "iPhone")) });
const mfaOf = async (who: Who) => (await resolveSession(d, who.token))?.mfaPassed;
const lastReason = async (userId: string) => ((await db.auditLog.findFirst({ where: { action: "auth.passkey_failed", entityId: userId }, orderBy: { createdAt: "desc" } }))?.metadata as { reason?: string } | undefined)?.reason;

beforeAll(async () => {
  db = await freshDb();
  d = { db, totpKey: randomBytes(32).toString("base64"), ipSalt: "sel-de-test-0123456789", sessionTtlDays: 30, now: () => clock };
  hash = await hashPassword("secret2026x");
}, 60_000);
beforeEach(() => { ip = `10.2.${n >> 8}.${++n & 255}`; tick(20); });
afterAll(() => db?.$disconnect());

describe("premier accès d'un administrateur, sur un seul téléphone", () => {
  it("mot de passe → Face ID → codes de secours ; ensuite la connexion exige Face ID", async () => {
    const a = await account();
    const elsewhere = await login(a); // session ouverte ailleurs avec le seul mot de passe
    const who = await login(a);
    expect(who.needsMfa).toBe(false);
    expect((await resolveSession(d, who.token))!.user.mfaEnabled).toBe(false);

    const o = await beginPasskeyRegistration(d, site, who);
    expect(o.rp.id).toBe("p2.exemple.cm");
    expect(o.authenticatorSelection).toEqual({ authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" });
    expect(Buffer.from(o.challenge, "base64url")).toHaveLength(32);
    // L'appareil reçoit un identifiant opaque, et la base ne garde pas le défi en clair.
    expect(Buffer.from(o.user.id, "base64url").toString("hex")).toBe(a.id.replace(/-/g, ""));
    expect(await db.webauthnChallenge.count({ where: { challengeHash: o.challenge } })).toBe(0);

    const dev = device();
    const { recoveryCodes } = await finishPasskeyRegistration(d, site, who, dev.register(o), "iPhone");
    expect(recoveryCodes).toHaveLength(10);
    expect((await resolveSession(d, who.token))!.user).toMatchObject({ mfaEnabled: true, totpEnabled: false });
    expect(await resolveSession(d, elsewhere.token)).toBeNull();

    const next = await login(a);
    expect(next.needsMfa).toBe(true);
    expect(await mfaOf(next)).toBe(false);
    await completePasskeyLogin(d, site, next, dev.sign(await beginPasskeyLogin(d, site, next)));
    expect(await mfaOf(next)).toBe(true);

    const actions = (await db.auditLog.findMany({ where: { actorUserId: a.id }, orderBy: { createdAt: "asc" } })).map((l) => l.action);
    expect(actions).toContain("auth.passkey_added");
    expect(actions).toContain("auth.passkey_used");
  });
  it("téléphone perdu : un code de secours ouvre la session, une seule fois, et les essais sont limités", async () => {
    const a = await account();
    const { recoveryCodes } = await enroll(await login(a));
    const w = await login(a);
    await completeMfa(d, w.sessionId, a.id, recoveryCodes![0]!);
    expect(await mfaOf(w)).toBe(true);
    const w2 = await login(a);
    await expect(completeMfa(d, w2.sessionId, a.id, recoveryCodes![0]!)).rejects.toMatchObject({ code: "TOTP_INVALID" });
    for (let i = 0; i < 18; i++) await expect(completeMfa(d, w2.sessionId, a.id, "aaaaa-aaaaa")).rejects.toMatchObject({ code: "TOTP_INVALID" });
    await expect(completeMfa(d, w2.sessionId, a.id, recoveryCodes![1]!)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(await mfaOf(w2)).toBe(false);
  });
});

describe("à côté des codes TOTP déjà activés", () => {
  it("Face ID s'ajoute sans toucher au TOTP ni à ses codes de secours ; les deux marchent", async () => {
    const a = await account();
    const first = await login(a);
    const { secret } = await beginTotpSetup(d, a.id, a.email);
    await confirmTotpSetup(d, a.id, codeAt(secret));
    const before = await db.totpFactor.findUniqueOrThrow({ where: { userId: a.id } });
    const codes = await db.totpRecoveryCode.findMany({ where: { userId: a.id }, orderBy: { id: "asc" } });
    const { dev, recoveryCodes } = await enroll(first);
    expect(recoveryCodes).toBeUndefined();
    expect(await db.totpFactor.findUniqueOrThrow({ where: { userId: a.id } })).toEqual(before);
    expect(await db.totpRecoveryCode.findMany({ where: { userId: a.id }, orderBy: { id: "asc" } })).toEqual(codes);
    tick(1);
    const w1 = await login(a);
    await completeMfa(d, w1.sessionId, a.id, codeAt(secret));
    const w2 = await login(a);
    await completePasskeyLogin(d, site, w2, dev.sign(await beginPasskeyLogin(d, site, w2)));
    expect([await mfaOf(w1), await mfaOf(w2)]).toEqual([true, true]);
  });
  it("retirer les codes TOTP reste refusé à un administrateur, même avec Face ID", async () => {
    const a = await account();
    const who = await login(a);
    const { secret } = await beginTotpSetup(d, a.id, a.email);
    await confirmTotpSetup(d, a.id, codeAt(secret));
    await enroll(who);
    tick(1);
    await expect(disableTotp(d, a.id, codeAt(secret))).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("activer le TOTP n'ouvre pas une session qui attendait encore Face ID", async () => {
    const a = await account();
    const who = await login(a);
    await enroll(who);
    const waiting = await login(a); // quelqu'un qui n'a que le mot de passe
    const { secret } = await beginTotpSetup(d, a.id, a.email, who.sessionId);
    await confirmTotpSetup(d, a.id, codeAt(secret), who.sessionId);
    expect(await mfaOf(waiting)).toBe(false);
  });
  it("compte protégé par Face ID : ajouter des codes exige aussi une connexion récente", async () => {
    const a = await account();
    const who = await login(a);
    await enroll(who);
    await expect(beginTotpSetup(d, a.id, a.email)).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
    const { secret } = await beginTotpSetup(d, a.id, a.email, who.sessionId);
    tick(16);
    await expect(beginTotpSetup(d, a.id, a.email, who.sessionId)).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
    await expect(confirmTotpSetup(d, a.id, codeAt(secret), who.sessionId)).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
  });
});

describe("anti-IDOR : la clé d'un compte ne sert ni ne disparaît par un autre", () => {
  it("utiliser", async () => {
    const [a, b] = [await account(), await account()];
    const { dev: devA } = await enroll(await login(a));
    const { dev: devB } = await enroll(await login(b));
    const w = await login(b);
    const o = await beginPasskeyLogin(d, site, w);
    expect(o.allowCredentials.map((c) => c.id)).toEqual([devB.id.toString("base64url")]);
    await expect(completePasskeyLogin(d, site, w, devA.sign(o))).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    expect(await lastReason(b.id)).toBe("clé inconnue pour ce compte");
    // En annonçant l'identifiant de la clé de B, mais signé par le téléphone de A.
    await expect(completePasskeyLogin(d, site, w, devA.sign(await beginPasskeyLogin(d, site, w), { id: devB.id.toString("base64url"), userHandle: devB.userHandle }))).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    expect(await lastReason(b.id)).toBe("signature fausse");
    // Bonne clé de B, mais compte A annoncé.
    await expect(completePasskeyLogin(d, site, w, devB.sign(await beginPasskeyLogin(d, site, w), { userHandle: devA.userHandle }))).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    expect(await mfaOf(w)).toBe(false);
  });
  it("effacer : refusé, comme une clé qui n'existe pas", async () => {
    const [a, b] = [await account(), await account()];
    const { id } = await enroll(await login(a));
    const wb = await login(b);
    await expect(removePasskey(d, site, wb, id)).rejects.toMatchObject({ code: "FORBIDDEN", message: "Cet appareil n'est pas à toi." });
    await expect(removePasskey(d, site, wb, "8f3c2f0e-5b1a-4c3d-9e7f-1a2b3c4d5e6f")).rejects.toMatchObject({ code: "FORBIDDEN", message: "Cet appareil n'est pas à toi." });
    await expect(removePasskey(d, site, wb, "' or 1=1")).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await db.passkey.count({ where: { id } })).toBe(1);
  });
  it("enregistrer chez soi la clé d'un autre : refusé", async () => {
    const [a, b] = [await account(), await account()];
    const { dev } = await enroll(await login(a));
    const wb = await login(b);
    await expect(enroll(wb, dev)).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    expect(await db.passkey.count({ where: { userId: b.id } })).toBe(0);
  });
  it("en base (RLS) : chacun ne lit que ses clés ; personne n'écrit directement ; défis invisibles", async () => {
    const [a, b] = [await account(), await account()];
    const { id } = await enroll(await login(a));
    expect(await asUser(db, a.id, (tx) => tx.passkey.count())).toBe(1);
    expect(await asUser(db, b.id, (tx) => tx.passkey.count())).toBe(0);
    await expect(asUser(db, a.id, (tx) => tx.passkey.deleteMany({ where: { id } }))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, a.id, (tx) => tx.passkey.updateMany({ where: { id }, data: { signCount: 0 } }))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, b.id, (tx) => tx.passkey.create({ data: { userId: b.id, credentialId: "A".repeat(22), publicKey: "x", algorithm: -7, rpId: "x", backupEligible: false, backedUp: false, label: "x" } }))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, a.id, (tx) => tx.webauthnChallenge.count())).rejects.toThrow(/permission denied/);
  });
});

describe("messages refusés à la connexion", () => {
  let a: Account, dev: Device, w: Who;
  beforeEach(async () => { a = await account(); ({ dev } = await enroll(await login(a))); w = await login(a); });
  const refused = async (sent: unknown, reason: string | RegExp) => {
    await expect(completePasskeyLogin(d, site, w, sent)).rejects.toMatchObject({ code: "PASSKEY_INVALID", message: "La vérification n'a pas marché. Réessaie." });
    expect(await lastReason(a.id)).toMatch(reason);
    expect(await mfaOf(w)).toBe(false);
  };
  const o = () => beginPasskeyLogin(d, site, w);

  it("message rejoué, dans la même session ou une autre", async () => {
    const sent = dev.sign(await o());
    const w1 = w;
    await completePasskeyLogin(d, site, w1, sent);
    w = await login(a);
    await refused(sent, "défi inconnu");
    await expect(completePasskeyLogin(d, site, w1, sent)).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
  });
  it("défi pris dans une autre session du même compte", async () => {
    const other = await login(a);
    await refused(dev.sign(await beginPasskeyLogin(d, site, other)), "défi inconnu");
  });
  it("défi périmé après cinq minutes, ou inventé", async () => {
    const sent = dev.sign(await o());
    tick(5.1);
    await refused(sent, "défi inconnu");
    await refused(dev.sign({ challenge: randomBytes(32).toString("base64url") }), "défi inconnu");
  });
  it("un défi essayé est perdu, même après un échec", async () => {
    const opt = await o();
    await refused(dev.sign(opt, { privateKey: device().privateKey }), "signature fausse");
    await refused(dev.sign(opt), "défi inconnu");
  });
  it("deux envois simultanés du même message : un seul passe", async () => {
    const sent = dev.sign(await o());
    const r = await Promise.allSettled([1, 2, 3].map(() => completePasskeyLogin(d, site, w, sent)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });
  it("mauvais site : origine voisine, http, sous-domaine, page intégrée, clé d'un autre domaine", async () => {
    for (const origin of ["https://p2.exemple.cm.pirate.com", "http://p2.exemple.cm", "https://a.p2.exemple.cm", "https://p2.exemple.cm:8443", "https://p2.exemple.cm/"]) await refused(dev.sign(await o(), { origin }), "mauvais site");
    await refused(dev.sign(await o(), { crossOrigin: true }), "page intégrée");
    await refused(dev.sign(await o(), { topOrigin: "https://pirate.com" }), "page intégrée");
    await refused(dev.sign(await o(), { rpId: "pirate.com" }), "autre site");
  });
  it("Face ID non vérifié, présence absente, mauvaise opération, nature de clé changée", async () => {
    await refused(dev.sign(await o(), { flags: 0x01 | 0x08 | 0x10 }), "titulaire non vérifié");
    await refused(dev.sign(await o(), { flags: 0x04 | 0x08 | 0x10 }), "présence");
    await refused(dev.sign(await o(), { type: "webauthn.create" }), "mauvaise opération");
    await refused(dev.sign(await o(), { flags: 0x05 }), "nature de la clé");
    await refused(dev.sign(await o(), { flags: 0x05 | 0x10 }), "incohérent");
  });
  it("un défi d'enregistrement ne sert pas à la connexion, ni l'inverse", async () => {
    await db.session.update({ where: { id: w.sessionId }, data: { mfaPassed: true } });
    const reg = await beginPasskeyRegistration(d, site, w);
    const log = await o();
    await db.session.update({ where: { id: w.sessionId }, data: { mfaPassed: false } });
    await refused(dev.sign(reg), "défi inconnu");
    await db.session.update({ where: { id: w.sessionId }, data: { mfaPassed: true } });
    await expect(finishPasskeyRegistration(d, site, w, device().register({ ...reg, challenge: log.challenge }), "x")).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
  });
  it("messages mal formés", async () => {
    const good = dev.sign(await o());
    for (const bad of [null, "x", {}, { ...good, signature: "" }, { ...good, signature: "%%%" }, { ...good, id: 12 }, { ...good, clientDataJSON: "A".repeat(5000) }]) await refused(bad, "mal formé");
  });
  it("essais limités : après dix, même le bon téléphone attend quinze minutes", async () => {
    for (let i = 0; i < 9; i++) await refused({}, "mal formé"); // l'ajout de la clé comptait pour un
    await expect(completePasskeyLogin(d, site, w, dev.sign(await o()))).rejects.toMatchObject({ code: "RATE_LIMITED" });
    tick(16);
    await completePasskeyLogin(d, site, w, dev.sign(await o()));
    expect(await mfaOf(w)).toBe(true);
  });
  it("session fermée entre-temps : rien ne s'ouvre", async () => {
    const sent = dev.sign(await o());
    await db.session.delete({ where: { id: w.sessionId } });
    await expect(completePasskeyLogin(d, site, w, sent)).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
  });
});

describe("compteur de signatures", () => {
  it("clé iCloud : toujours 0, accepté à chaque connexion", async () => {
    const a = await account();
    const { dev } = await enroll(await login(a));
    for (let i = 0; i < 3; i++) { const w = await login(a); await completePasskeyLogin(d, site, w, dev.sign(await beginPasskeyLogin(d, site, w))); }
    expect((await db.passkey.findFirstOrThrow({ where: { userId: a.id } })).signCount).toBe(0n);
  });
  it("Windows Hello (RSA) : le compteur avance ; un recul ou un surplace est refusé", async () => {
    const a = await account();
    const { dev } = await enroll(await login(a), device("windows"));
    const w1 = await login(a);
    await completePasskeyLogin(d, site, w1, dev.sign(await beginPasskeyLogin(d, site, w1)));
    expect((await db.passkey.findFirstOrThrow({ where: { userId: a.id } })).signCount).toBe(1n);
    const w2 = await login(a);
    for (const count of [1, 0]) await expect(completePasskeyLogin(d, site, w2, dev.sign(await beginPasskeyLogin(d, site, w2), { count }))).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    expect(await lastReason(a.id)).toMatch("compteur");
    await completePasskeyLogin(d, site, w2, dev.sign(await beginPasskeyLogin(d, site, w2), { count: 7 }));
    expect((await db.passkey.findFirstOrThrow({ where: { userId: a.id } })).signCount).toBe(7n);
  });
});

describe("ajout et retrait", () => {
  it("connexion ancienne ou incomplète : ajout et retrait refusés", async () => {
    const a = await account();
    const who = await login(a);
    const { id, dev } = await enroll(who);
    const o = await beginPasskeyRegistration(d, site, who);
    tick(16);
    await expect(beginPasskeyRegistration(d, site, who)).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
    await expect(finishPasskeyRegistration(d, site, who, device().register(o), "x")).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
    await expect(removePasskey(d, site, who, id)).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
    const half = await login(a); // mot de passe seulement
    await expect(beginPasskeyRegistration(d, site, half)).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
    await completePasskeyLogin(d, site, half, dev.sign(await beginPasskeyLogin(d, site, half)));
    await expect(beginPasskeyRegistration(d, site, half)).resolves.toBeTruthy();
  });
  it("session d'un autre compte glissée dans la demande : refusée", async () => {
    const [a, b] = [await account(), await account()];
    const wa = await login(a);
    await expect(beginPasskeyRegistration(d, site, { ...wa, userId: b.id })).rejects.toMatchObject({ code: "REAUTH_REQUIRED" });
  });
  it("réservé aux rôles à second facteur obligatoire", async () => {
    await expect(beginPasskeyRegistration(d, site, await login(await account("PARENT")))).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(beginPasskeyRegistration(d, site, await login(await account("REVIEWER")))).resolves.toBeTruthy();
  });
  it("dernier second facteur d'un administrateur : impossible à retirer ; possible avec un autre appareil ou le TOTP", async () => {
    const a = await account();
    const who = await login(a);
    const k1 = await enroll(who);
    await expect(removePasskey(d, site, who, k1.id)).rejects.toMatchObject({ code: "FORBIDDEN", message: /seule protection/ });
    const k2 = await enroll(who, device("windows"));
    // Deux retraits en même temps : il reste toujours une clé.
    const r = await Promise.allSettled([removePasskey(d, site, who, k1.id), removePasskey(d, site, who, k2.id)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const left = await db.passkey.findFirstOrThrow({ where: { userId: a.id } });
    const { secret } = await beginTotpSetup(d, a.id, a.email, who.sessionId);
    await expect(removePasskey(d, site, who, left.id)).rejects.toMatchObject({ code: "FORBIDDEN" }); // TOTP pas encore confirmé
    await confirmTotpSetup(d, a.id, codeAt(secret), who.sessionId);
    await removePasskey(d, site, who, left.id);
    expect(await db.passkey.count({ where: { userId: a.id } })).toBe(0);
    expect(await db.auditLog.count({ where: { actorUserId: a.id, action: "auth.passkey_removed" } })).toBe(2);
    expect(await db.totpRecoveryCode.count({ where: { userId: a.id } })).toBe(10);
  });
  it("enregistrements refusés : autre site, titulaire non vérifié, clé hors courbe, données en trop, identifiant menteur, déjà enregistrée", async () => {
    const a = await account();
    const who = await login(a);
    const dev = device();
    const bad = async (lie: Parameters<Device["register"]>[1]) => { tick(0.1); await expect(finishPasskeyRegistration(d, site, who, dev.register(await beginPasskeyRegistration(d, site, who), lie), "x")).rejects.toMatchObject({ code: "PASSKEY_INVALID" }); return lastReason(a.id); };
    expect(await bad({ origin: "https://pirate.com" })).toBe("mauvais site");
    expect(await bad({ rpId: "pirate.com" })).toBe("clé faite pour un autre site");
    expect(await bad({ flags: 0x01 })).toBe("titulaire non vérifié");
    expect(await bad({ cose: new Map<number, unknown>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.alloc(32, 1)], [-3, Buffer.alloc(32, 1)]]) })).toBe("clé publique invalide");
    expect(await bad({ cose: new Map<number, unknown>([[1, 1], [3, -8], [-1, 6], [-2, Buffer.alloc(32, 1)]]) })).toBe("type de clé non pris en charge");
    expect(await bad({ trailing: Buffer.from([0]) })).toBe("données en trop");
    expect(await bad({ id: "A".repeat(27) })).toBe("identifiant de clé incohérent");
    expect(await db.passkey.count({ where: { userId: a.id } })).toBe(0);
    await enroll(who, dev);
    const o = await beginPasskeyRegistration(d, site, who);
    expect(o.excludeCredentials.map((c) => c.id)).toEqual([dev.id.toString("base64url")]);
    await expect(finishPasskeyRegistration(d, site, who, dev.register(o), "x")).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
  });
  it("changement d'adresse du site : l'ancienne clé n'ouvre plus rien, mais le second facteur reste exigé", async () => {
    const a = await account();
    const who = await login(a);
    const { id, dev, recoveryCodes } = await enroll(who);
    const moved = relyingParty("https://p2maths.cm");
    const w = await login(a);
    expect(w.needsMfa).toBe(true);
    expect(await hasUsablePasskey(d, moved, a.id)).toBe(false);
    await expect(beginPasskeyLogin(d, moved, w)).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    await expect(completePasskeyLogin(d, moved, w, dev.sign(await beginPasskeyLogin(d, site, w)))).rejects.toMatchObject({ code: "PASSKEY_INVALID" });
    await completeMfa(d, w.sessionId, a.id, recoveryCodes![0]!);
    const dev2 = device("iphone", "https://p2maths.cm");
    const k2 = await finishPasskeyRegistration(d, moved, w, dev2.register(await beginPasskeyRegistration(d, moved, w)), "iPhone");
    expect(k2.recoveryCodes).toBeUndefined();
    // La nouvelle clé est la seule utilisable ici : elle ne se retire pas, l'ancienne oui.
    await expect(removePasskey(d, moved, w, k2.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await removePasskey(d, moved, w, id);
  });
  it("compte supprimé : ses clés partent avec lui", async () => {
    const [a, b] = [await account(), await account()];
    await enroll(await login(b));
    await deleteAccount(db, { id: a.id, roles: ["ADMIN"] }, b.id, b.email);
    expect(await db.passkey.count({ where: { userId: b.id } })).toBe(0);
    expect(await db.webauthnChallenge.count({ where: { userId: b.id } })).toBe(0);
  });
});

describe("lecture CBOR et adresse du site", () => {
  it("lit ce que l'appareil écrit et refuse le reste", () => {
    const v = new Map<number | string, unknown>([[1, 2], [-257, "é"], ["authData", Buffer.alloc(300, 7)]]);
    expect(cborDecode(cbor(v)).value).toEqual(v);
    for (const bad of ["", "18", "5803aabb", "bf", "5f", "1b0000000000000001", "a201020103", "9a7fffffff", "ba7fffffff", "a1f500", "fb0000000000000000", "81".repeat(20) + "00"]) {
      expect(() => cborDecode(Buffer.from(bad, "hex")), bad).toThrow();
    }
  });
  it("octets au hasard : toujours une erreur propre, jamais un plantage", () => {
    for (let i = 0; i < 3000; i++) {
      try { cborDecode(randomBytes(1 + (i % 90))); } catch (e) { expect((e as Error).constructor.name).toBe("WebauthnError"); }
    }
  });
  it("https obligatoire, sauf en local", () => {
    expect(relyingParty("https://p2-ten-gold.vercel.app/")).toEqual({ rpId: "p2-ten-gold.vercel.app", origin: "https://p2-ten-gold.vercel.app" });
    expect(relyingParty("http://localhost:3000").origin).toBe("http://localhost:3000");
    expect(() => relyingParty("http://p2.exemple.cm")).toThrow();
  });
});
