import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@p2/db";
import {
  authenticate, beginTotpSetup, completeMfa, confirmTotpSetup, disableTotp, rateLimit, registerUser,
  resolveSession, revokeSession, type AuthDeps,
} from "@/server/auth/service";
import { base32Decode, hotp } from "@/server/auth/totp";
import { freshDb, levelId } from "./helpers";

let db: PrismaClient;
let clock = new Date("2026-12-18T08:00:00Z");
let d: AuthDeps;
const tick = (ms: number) => { clock = new Date(clock.getTime() + ms); };
const codeAt = (secret: string, t = clock) => hotp(base32Decode(secret), BigInt(Math.floor(t.getTime() / 30000)));

beforeAll(async () => {
  db = await freshDb();
  d = { db, totpKey: randomBytes(32).toString("base64"), ipSalt: "sel-de-test-0123456789", sessionTtlDays: 30, now: () => clock };
});
afterAll(() => db?.$disconnect());

describe("inscription", () => {
  it("élève sans e-mail : identifiant + mot de passe, consentement en attente, classé sous son nom de combat", async () => {
    const { userId } = await registerUser(d, { kind: "STUDENT", username: "awa.n", password: "maths2026ok", displayName: "Awa Ngono", levelId: await levelId(db) });
    const s = await db.student.findUniqueOrThrow({ where: { userId } });
    expect(s.consentStatus).toBe("PENDING");
    expect(s.leaderboardOptIn).toBe(true); expect(s.fighterSeed).toBeGreaterThan(0);
    expect(s.pseudonym).toMatch(/^Awa#[A-Z0-9]{1,4}$/);
    const u = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(u.email).toBeNull();
    expect(u.passwordHash).toMatch(/^\$argon2id\$/);
  });
  it("parent et enseignant avec e-mail, rôle attribué", async () => {
    const p = await registerUser(d, { kind: "PARENT", email: "Parent@Example.cm", password: "secret2026x", displayName: "M. Ngono" });
    const roles = await db.userRole.findMany({ where: { userId: p.userId }, include: { role: true } });
    expect(roles.map((r) => r.role.code)).toEqual(["PARENT"]);
    await registerUser(d, { kind: "TEACHER", email: "prof@lycee.cm", password: "secret2026y", displayName: "Mme Biya" });
  });
  it("refuse un identifiant déjà pris (insensible à la casse)", async () => {
    await expect(registerUser(d, { kind: "PARENT", email: "parent@example.cm", password: "secret2026z", displayName: "X Y" }))
      .rejects.toMatchObject({ code: "IDENTIFIER_TAKEN" });
  });
  it("deux programmes partagent un code de classe : l'élève est rattaché à la classe choisie, pas à la première trouvée", async () => {
    const en = await db.curriculum.create({ data: { code: "CM-EN-TEST", name: "Anglophone", countryCode: "CM", language: "en" } });
    const enLevel = await db.academicLevel.create({ data: { curriculumId: en.id, code: "SECONDE", name: "Homonyme", order: 1 } });
    const frLevel = await levelId(db);
    const a = await registerUser(d, { kind: "STUDENT", username: "eleve.en", password: "maths2026en", displayName: "Ndi", levelId: enLevel.id });
    const b = await registerUser(d, { kind: "STUDENT", username: "eleve.fr", password: "maths2026fr", displayName: "Awa", levelId: frLevel });
    expect((await db.student.findUniqueOrThrow({ where: { userId: a.userId } })).academicLevelId).toBe(enLevel.id);
    expect((await db.student.findUniqueOrThrow({ where: { userId: b.userId } })).academicLevelId).toBe(frLevel);
  });
  it("refuse une classe inconnue ou d'un programme non publié", async () => {
    await expect(registerUser(d, { kind: "STUDENT", username: "eleve.x", password: "maths2026xx", displayName: "X", levelId: "SECONDE" }))
      .rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(registerUser(d, { kind: "STUDENT", username: "eleve.y", password: "maths2026yy", displayName: "Yaya", levelId: "8f3c2f0e-5b1a-4c3d-9e7f-1a2b3c4d5e6f" }))
      .rejects.toMatchObject({ code: "INVALID_INPUT" });
    const draft = await db.curriculum.create({ data: { code: "CM-DRAFT", name: "Brouillon", countryCode: "CM", status: "DRAFT" } });
    const hidden = await db.academicLevel.create({ data: { curriculumId: draft.id, code: "X1", name: "Cachée", order: 1 } });
    await expect(registerUser(d, { kind: "STUDENT", username: "eleve.z", password: "maths2026zz", displayName: "Zoé", levelId: hidden.id }))
      .rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
  it("série : obligatoire si la classe en a, refusée si elle n'est pas ouverte dans la classe", async () => {
    const cur = await db.curriculum.findUniqueOrThrow({ where: { code: "CM-FR" } });
    const terminale = await db.academicLevel.create({ data: { curriculumId: cur.id, code: "TERMINALE", name: "Terminale", order: 3 } });
    const c = await db.track.create({ data: { curriculumId: cur.id, code: "C", name: "Série C", kind: "SERIES", order: 1 } });
    const ti = await db.track.create({ data: { curriculumId: cur.id, code: "TI", name: "Série TI", kind: "SERIES", order: 2 } });
    await db.levelTrack.create({ data: { academicLevelId: terminale.id, trackId: c.id, sourceRef: "test" } });
    const base = { kind: "STUDENT" as const, password: "maths2026tt", displayName: "Tchami" };

    await expect(registerUser(d, { ...base, username: "t.sans", levelId: terminale.id }))
      .rejects.toMatchObject({ code: "INVALID_INPUT", message: "Choisis ta série" });
    // TI existe dans le programme mais n'est pas ouverte en Terminale ici.
    await expect(registerUser(d, { ...base, username: "t.ti", levelId: terminale.id, trackId: ti.id }))
      .rejects.toMatchObject({ code: "INVALID_INPUT" });
    // Une classe sans série n'en accepte aucune.
    await expect(registerUser(d, { ...base, username: "t.seconde", levelId: await levelId(db), trackId: c.id }))
      .rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(await db.user.count({ where: { username: { startsWith: "t." } } })).toBe(0);

    const ok = await registerUser(d, { ...base, username: "t.c", levelId: terminale.id, trackId: c.id });
    expect((await db.student.findUniqueOrThrow({ where: { userId: ok.userId } })).trackId).toBe(c.id);
    // Champ vide envoyé par le formulaire pour une classe sans série : accepté.
    const s2 = await registerUser(d, { ...base, username: "t.vide", levelId: await levelId(db), trackId: "" });
    expect((await db.student.findUniqueOrThrow({ where: { userId: s2.userId } })).trackId).toBeNull();
  });
  it("refuse les mots de passe faibles et rôles non autorisés", async () => {
    await expect(registerUser(d, { kind: "PARENT", email: "a@b.cm", password: "12345678", displayName: "X Y" })).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(registerUser(d, { kind: "ADMIN", email: "a@b.cm", password: "secret2026z", displayName: "X Y" })).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});

describe("connexion et sessions", () => {
  it("connexion par identifiant, session résolue avec les rôles", async () => {
    const r = await authenticate(d, { identifier: "AWA.N", password: "maths2026ok" }, "10.0.0.1");
    expect(r.needsMfa).toBe(false);
    const s = await resolveSession(d, r.token);
    expect(s?.user.roles).toEqual(["STUDENT"]);
    expect(s?.mfaPassed).toBe(true);
    // Le jeton n'est jamais stocké en clair.
    expect(await db.session.count({ where: { tokenHash: r.token } })).toBe(0);
  });
  it("message générique pour identifiant inconnu ou mauvais mot de passe", async () => {
    await expect(authenticate(d, { identifier: "inconnu", password: "x" }, "10.0.0.2")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    await expect(authenticate(d, { identifier: "awa.n", password: "mauvais1" }, "10.0.0.2")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
  });
  it("verrouillage après 5 échecs, même avec le bon mot de passe ensuite", async () => {
    for (let i = 0; i < 4; i++) await expect(authenticate(d, { identifier: "prof@lycee.cm", password: "faux" + i }, "10.0.0.3")).rejects.toBeTruthy();
    await expect(authenticate(d, { identifier: "prof@lycee.cm", password: "secret2026y" }, "10.0.0.3")).resolves.toBeTruthy();
    for (let i = 0; i < 5; i++) await expect(authenticate(d, { identifier: "prof@lycee.cm", password: "faux" + i }, "10.0.0.3")).rejects.toBeTruthy();
    await expect(authenticate(d, { identifier: "prof@lycee.cm", password: "secret2026y" }, "10.0.0.3")).rejects.toMatchObject({ code: "LOCKED" });
    tick(16 * 60_000);
    await expect(authenticate(d, { identifier: "prof@lycee.cm", password: "secret2026y" }, "10.0.0.3")).resolves.toBeTruthy();
  });
  it("limitation par IP", async () => {
    for (let i = 0; i < 20; i++) await rateLimit(d, "test:k", 20, 600);
    expect((await rateLimit(d, "test:k", 20, 600)).allowed).toBe(false);
  });
  it("session expirée ou révoquée = refus", async () => {
    const r = await authenticate(d, { identifier: "awa.n", password: "maths2026ok" }, "10.0.0.4");
    await revokeSession(d, r.token);
    expect(await resolveSession(d, r.token)).toBeNull();
    const r2 = await authenticate(d, { identifier: "awa.n", password: "maths2026ok" }, "10.0.0.4");
    tick(31 * 86_400_000);
    expect(await resolveSession(d, r2.token)).toBeNull();
    expect(await resolveSession(d, "jeton-bidon-mais-assez-long-pour-passer-le-filtre-xx")).toBeNull();
  });
});

describe("TOTP maison de bout en bout", () => {
  let userId: string;
  let secret: string;
  let recovery: string[];

  it("mise en place : secret chiffré en base, QR code SVG", async () => {
    const r = await authenticate(d, { identifier: "parent@example.cm", password: "secret2026x" }, "10.0.1.1");
    userId = r.userId;
    const setup = await beginTotpSetup(d, userId, "parent@example.cm");
    secret = setup.secret;
    expect(setup.qrSvg).toContain("<svg");
    const f = await db.totpFactor.findUniqueOrThrow({ where: { userId } });
    expect(f.secretEncrypted).not.toContain(secret);
    expect(f.enabledAt).toBeNull();
  });
  it("activation avec un code valide → 10 codes de secours hachés", async () => {
    await expect(confirmTotpSetup(d, userId, "000000")).rejects.toMatchObject({ code: "TOTP_INVALID" });
    recovery = await confirmTotpSetup(d, userId, codeAt(secret));
    expect(recovery).toHaveLength(10);
    const stored = await db.totpRecoveryCode.findMany({ where: { userId } });
    expect(stored.some((s) => recovery.includes(s.codeHash))).toBe(false);
  });
  it("connexion : session en attente du 2e facteur, puis validée", async () => {
    tick(60_000);
    const r = await authenticate(d, { identifier: "parent@example.cm", password: "secret2026x" }, "10.0.1.1");
    expect(r.needsMfa).toBe(true);
    const s = await resolveSession(d, r.token);
    expect(s?.mfaPassed).toBe(false);
    const code = codeAt(secret);
    await completeMfa(d, s!.sessionId, userId, code);
    expect((await resolveSession(d, r.token))?.mfaPassed).toBe(true);
    // Le même code ne peut pas resservir (anti-rejeu).
    const r2 = await authenticate(d, { identifier: "parent@example.cm", password: "secret2026x" }, "10.0.1.1");
    const s2 = await resolveSession(d, r2.token);
    await expect(completeMfa(d, s2!.sessionId, userId, code)).rejects.toMatchObject({ code: "TOTP_INVALID" });
  });
  it("code de secours à usage unique", async () => {
    tick(60_000);
    const r = await authenticate(d, { identifier: "parent@example.cm", password: "secret2026x" }, "10.0.1.1");
    const s = await resolveSession(d, r.token);
    await completeMfa(d, s!.sessionId, userId, recovery[0]!.toUpperCase());
    const r2 = await authenticate(d, { identifier: "parent@example.cm", password: "secret2026x" }, "10.0.1.1");
    const s2 = await resolveSession(d, r2.token);
    await expect(completeMfa(d, s2!.sessionId, userId, recovery[0]!)).rejects.toMatchObject({ code: "TOTP_INVALID" });
  });
  it("verrouillage après 5 codes faux", async () => {
    tick(60_000);
    const r = await authenticate(d, { identifier: "parent@example.cm", password: "secret2026x" }, "10.0.1.1");
    const s = await resolveSession(d, r.token);
    const prev = (await db.totpFactor.findUniqueOrThrow({ where: { userId } })).failedAttempts;
    for (let i = prev; i < 5; i++) await expect(completeMfa(d, s!.sessionId, userId, "111111")).rejects.toBeTruthy();
    await expect(completeMfa(d, s!.sessionId, userId, codeAt(secret))).rejects.toMatchObject({ code: "TOTP_LOCKED" });
    tick(16 * 60_000);
    await completeMfa(d, s!.sessionId, userId, codeAt(secret));
  });
  it("désactivation refusée côté serveur pour un administrateur ou un relecteur, même avec un code valide", async () => {
    tick(60_000);
    const reviewerRole = await db.role.findUniqueOrThrow({ where: { code: "REVIEWER" } });
    await db.userRole.create({ data: { userId, roleId: reviewerRole.id } });
    await expect(disableTotp(d, userId, codeAt(secret))).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await db.totpFactor.count({ where: { userId } })).toBe(1);
    await db.userRole.deleteMany({ where: { userId, roleId: reviewerRole.id } });
  });
  it("désactivation exige un code valide", async () => {
    tick(60_000);
    await expect(disableTotp(d, userId, "123456")).rejects.toBeTruthy();
    tick(60_000);
    await disableTotp(d, userId, codeAt(secret));
    expect(await db.totpFactor.count({ where: { userId } })).toBe(0);
  });
});
