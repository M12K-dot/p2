/**
 * Lien « nouveau mot de passe » : usage unique, durée limitée, jeton jamais en
 * clair en base, et surtout : un jeton ne change que le compte pour lequel il
 * a été créé.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHash, randomBytes } from "node:crypto";
import pg from "pg";
import { asUser, type PrismaClient } from "@p2/db";
import { authenticate, beginTotpSetup, completeMfa, confirmTotpSetup, registerUser, resolveSession, type AuthDeps } from "@/server/auth/service";
import { helpContact, inspectResetToken, issueResetToken, resetPassword, sendResetEmail } from "@/server/auth/reset";
import { base32Decode, hotp } from "@/server/auth/totp";
import { mailer } from "@/server/mail";
import { freshDb, levelId, TEST_DB } from "./helpers";

let db: PrismaClient, d: AuthDeps;
let clock = new Date();
const tick = (min: number) => { clock = new Date(clock.getTime() + min * 60_000); };
const ids: Record<string, string> = {};
let ipN = 0;
let ip = "10.1.0.0";
const tokenOf = (path: string) => { const m = path.match(/^\/nouveau-mot-de-passe#([A-Za-z0-9_-]{43})$/); expect(m).not.toBeNull(); return m![1]!; };
const link = async (k: string, purpose: "EMAIL" | "ADMIN" | "INVITATION" = "ADMIN") => tokenOf((await issueResetToken(db, { userId: ids[k]!, purpose, now: clock })).path);
const login = (identifier: string, password: string) => authenticate(d, { identifier, password }, ip);
const reset = (token: string, password: string, confirm = password) => resetPassword(d, { token, password, confirm }, ip);

beforeAll(async () => {
  db = await freshDb();
  d = { db, totpKey: randomBytes(32).toString("base64"), ipSalt: "sel-de-test-0123456789", sessionTtlDays: 30, now: () => clock };
  const seconde = await levelId(db);
  for (const k of ["awa", "bello"]) ids[k] = (await registerUser(d, { kind: "STUDENT", username: k, password: "ancien2026", displayName: k, levelId: seconde })).userId;
  for (const k of ["maman", "papa"]) ids[k] = (await registerUser(d, { kind: "PARENT", email: `${k}@exemple.cm`, password: "ancien2026", displayName: k })).userId;
}, 60_000);
beforeEach(() => { ip = `10.1.0.${++ipN}`; });
afterAll(() => db?.$disconnect());

describe("lien de nouveau mot de passe", () => {
  it("jeton de 256 bits après le « # », jamais en clair en base ; durée selon l'origine", async () => {
    const token = await link("awa");
    const row = await db.passwordResetToken.findFirstOrThrow({ where: { userId: ids.awa!, revokedAt: null } });
    expect(row.tokenHash).toBe(createHash("sha256").update(token).digest("hex"));
    expect(JSON.stringify(row)).not.toContain(token);
    const hours = async (p: "EMAIL" | "ADMIN" | "INVITATION") => (await issueResetToken(db, { userId: ids.awa!, purpose: p, now: clock })).expiresAt.getTime() - clock.getTime();
    expect([await hours("EMAIL"), await hours("ADMIN"), await hours("INVITATION")]).toEqual([1, 24, 168].map((h) => h * 3_600_000));
  });

  it("change le mot de passe, ferme toutes les sessions, lève le verrou, écrit au journal ; ne sert qu'une fois", async () => {
    const s1 = await login("awa", "ancien2026"), s2 = await login("awa", "ancien2026");
    for (let i = 0; i < 5; i++) await expect(login("awa", "faux" + i)).rejects.toBeTruthy();
    await expect(login("awa", "ancien2026")).rejects.toMatchObject({ code: "LOCKED" });
    const token = await link("awa");
    expect(await inspectResetToken(d, token, ip)).toEqual({ identifier: "awa", first: false });
    await reset(token, "nouveau2026");
    expect(await resolveSession(d, s1.token)).toBeNull();
    expect(await resolveSession(d, s2.token)).toBeNull();
    expect(await db.user.findUniqueOrThrow({ where: { id: ids.awa! }, select: { failedLogins: true, lockedUntil: true } })).toEqual({ failedLogins: 0, lockedUntil: null });
    await expect(login("awa", "ancien2026")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    await expect(login("awa", "nouveau2026")).resolves.toBeTruthy();
    const log = await db.auditLog.findFirstOrThrow({ where: { action: "auth.password_reset", entityId: ids.awa! } });
    expect(log.metadata).toMatchObject({ purpose: "ADMIN", sessionsClosed: 2 });
    expect(JSON.stringify(log)).not.toContain(token);
    await expect(reset(token, "encore2026")).rejects.toMatchObject({ code: "RESET_INVALID" });
    await expect(inspectResetToken(d, token, ip)).rejects.toMatchObject({ code: "RESET_INVALID" });
    await expect(login("awa", "nouveau2026")).resolves.toBeTruthy();
  });

  it("deux envois simultanés du même lien : un seul passe", async () => {
    const token = await link("bello");
    const r = await Promise.allSettled(["simultane1", "simultane2", "simultane3"].map((p) => reset(token, p)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });

  it("anti-IDOR : le jeton d'un compte ne touche ni le mot de passe, ni les sessions, ni les liens d'un autre", async () => {
    const other = await login("papa@exemple.cm", "ancien2026");
    const otherToken = await link("papa");
    const before = await db.user.findUniqueOrThrow({ where: { id: ids.papa! } });
    const token = await link("maman");
    // Un identifiant glissé dans la requête est ignoré : le compte vient du jeton.
    await resetPassword(d, { token, password: "nouveau2026", confirm: "nouveau2026", userId: ids.papa, identifier: "papa@exemple.cm" } as never, ip);
    expect(await db.user.findUniqueOrThrow({ where: { id: ids.papa! } })).toEqual(before);
    expect((await resolveSession(d, other.token))?.user.id).toBe(ids.papa);
    expect((await inspectResetToken(d, otherToken, ip)).identifier).toBe("papa@exemple.cm");
    await expect(login("maman@exemple.cm", "nouveau2026")).resolves.toMatchObject({ userId: ids.maman });
    await expect(login("papa@exemple.cm", "nouveau2026")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
  });

  it("refuse un lien expiré, remplacé, inventé, tronqué, ou l'empreinte elle-même", async () => {
    const old = await link("awa"); const fresh = await link("awa");
    await expect(reset(old, "nouveau2027")).rejects.toMatchObject({ code: "RESET_INVALID" });
    const hash = createHash("sha256").update(fresh).digest("hex");
    for (const t of ["", fresh.slice(0, 42), fresh + "A", hash, hash.slice(0, 43), randomBytes(32).toString("base64url"), "' OR 1=1 --"]) {
      await expect(reset(t, "nouveau2027")).rejects.toMatchObject({ code: "RESET_INVALID" });
    }
    tick(24 * 60 - 1);
    await expect(inspectResetToken(d, fresh, ip)).resolves.toBeTruthy();
    tick(2);
    await expect(reset(fresh, "nouveau2027")).rejects.toMatchObject({ code: "RESET_INVALID" });
  });

  it("un mot de passe faible ou mal recopié ne consomme pas le lien", async () => {
    const token = await link("awa");
    await expect(reset(token, "court1")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(reset(token, "motdepasse")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(reset(token, "nouveau2027", "nouveau2028")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(reset(token, "nouveau2027")).resolves.toMatchObject({ userId: ids.awa });
  });

  it("compte suspendu ou supprimé : le lien ne marche pas et le statut ne change pas", async () => {
    const token = await link("bello");
    await db.user.update({ where: { id: ids.bello! }, data: { status: "SUSPENDED" } });
    await expect(reset(token, "nouveau2027")).rejects.toMatchObject({ code: "RESET_INVALID" });
    await db.user.update({ where: { id: ids.bello! }, data: { status: "ACTIVE", deletedAt: clock } });
    await expect(reset(token, "nouveau2027")).rejects.toMatchObject({ code: "RESET_INVALID" });
    await db.user.update({ where: { id: ids.bello! }, data: { deletedAt: null } });
  });

  it("essais limités par adresse", async () => {
    let last: unknown;
    for (let i = 0; i < 101; i++) last = await inspectResetToken(d, randomBytes(32).toString("base64url"), ip).catch((e) => e);
    expect(last).toMatchObject({ code: "RATE_LIMITED" });
  });

  it("la double authentification reste active : après le changement, le second facteur est toujours exigé", async () => {
    const setup = await beginTotpSetup(d, ids.papa!, "papa@exemple.cm");
    const codeNow = () => hotp(base32Decode(setup.secret), BigInt(Math.floor(clock.getTime() / 30000)));
    await confirmTotpSetup(d, ids.papa!, codeNow());
    const before = await db.totpFactor.findUniqueOrThrow({ where: { userId: ids.papa! } });
    await reset(await link("papa"), "nouveau2027");
    expect(await db.totpFactor.findUniqueOrThrow({ where: { userId: ids.papa! } })).toEqual(before);
    expect(await db.totpRecoveryCode.count({ where: { userId: ids.papa! } })).toBe(10);
    tick(1);
    const r = await login("papa@exemple.cm", "nouveau2027");
    expect(r.needsTotp).toBe(true);
    const s = await resolveSession(d, r.token);
    expect(s?.mfaPassed).toBe(false);
    await completeMfa(d, s!.sessionId, ids.papa!, codeNow());
    expect((await resolveSession(d, r.token))?.mfaPassed).toBe(true);
  });
});

describe("verrou de connexion", () => {
  it("après un verrou expiré, le compteur repart de zéro : un nouvel échec ne reverrouille pas", async () => {
    for (let i = 0; i < 5; i++) await expect(login("maman@exemple.cm", "faux" + i)).rejects.toBeTruthy();
    await expect(login("maman@exemple.cm", "nouveau2026")).rejects.toMatchObject({ code: "LOCKED" });
    tick(16);
    await expect(login("maman@exemple.cm", "faux")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(await db.user.findUniqueOrThrow({ where: { id: ids.maman! }, select: { failedLogins: true, lockedUntil: true } })).toEqual({ failedLogins: 1, lockedUntil: null });
    // Le verrou se déclenche toujours au cinquième échec d'une nouvelle série.
    for (let i = 0; i < 4; i++) await expect(login("maman@exemple.cm", "faux" + i)).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    await expect(login("maman@exemple.cm", "nouveau2026")).rejects.toMatchObject({ code: "LOCKED" });
  });
});

describe("demande par e-mail", () => {
  const sent: { to: string; subject: string; text: string }[] = [];
  const send = async (m: (typeof sent)[number]) => { sent.push(m); };
  it("n'écrit qu'à l'adresse du compte ; rien pour un inconnu, un compte sans adresse ou suspendu", async () => {
    await sendResetEmail(d, "PAPA@exemple.cm ", "https://p2.test", send);
    expect(sent.map((m) => m.to)).toEqual(["papa@exemple.cm"]);
    const token = sent[0]!.text.match(/https:\/\/p2\.test\/nouveau-mot-de-passe#([A-Za-z0-9_-]{43})/)![1]!;
    for (const x of ["inconnu@exemple.cm", "awa", "", null, "a"]) await sendResetEmail(d, x, "https://p2.test", send);
    await db.user.update({ where: { id: ids.maman! }, data: { status: "SUSPENDED" } });
    await sendResetEmail(d, "maman@exemple.cm", "https://p2.test", send);
    expect(sent).toHaveLength(1);
    await expect(reset(token, "parmail2026")).resolves.toMatchObject({ userId: ids.papa });
  });
  it("trois messages par heure et par compte au plus", async () => {
    sent.length = 0; tick(61);
    for (let i = 0; i < 5; i++) await sendResetEmail(d, "papa@exemple.cm", "https://p2.test", send);
    expect(sent).toHaveLength(3);
  });
  it("fermé tant que la configuration est vide ou incomplète", () => {
    expect(mailer({})).toBeNull();
    expect(mailer({ BREVO_API_KEY: "x" })).toBeNull();
    expect(mailer({ BREVO_API_KEY: "x", EMAIL_FROM: "pas une adresse" })).toBeNull();
    expect(mailer({ BREVO_API_KEY: "x", EMAIL_FROM: "aide@exemple.cm" })).toBeTypeOf("function");
  });
  it("aucun contact d'aide inventé", async () => { expect(await helpContact(db)).toBeNull(); });
});

describe("table password_reset_tokens", () => {
  it("RLS active ; aucun utilisateur connecté, même titulaire ou administrateur, n'y lit ni n'y écrit", async () => {
    await link("awa");
    const adminRole = await db.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
    const admin = await db.user.create({ data: { username: "admin.rls", passwordHash: "x", roles: { create: { roleId: adminRole.id } } } });
    for (const id of [ids.awa!, ids.papa!, admin.id]) {
      await expect(asUser(db, id, (tx) => tx.passwordResetToken.findMany())).rejects.toThrow(/permission denied/);
      await expect(asUser(db, id, (tx) => tx.passwordResetToken.create({ data: { userId: ids.awa!, tokenHash: "a".repeat(64), purpose: "ADMIN", expiresAt: new Date(Date.now() + 1000) } }))).rejects.toThrow(/permission denied/);
    }
    const c = new pg.Client({ connectionString: TEST_DB }); await c.connect();
    try {
      expect((await c.query("select relrowsecurity r from pg_class where oid = 'public.password_reset_tokens'::regclass")).rows[0].r).toBe(true);
      const idx = (await c.query("select indexdef from pg_indexes where tablename='password_reset_tokens'")).rows.map((x) => x.indexdef).join("\n");
      for (const col of ["user_id", "expires_at", "token_hash", "created_by_user_id"]) expect(idx).toContain(`(${col})`);
    } finally { await c.end(); }
    // Un jeton en clair, ou un lien trop long, est refusé par la base elle-même.
    await expect(db.passwordResetToken.create({ data: { userId: ids.awa!, tokenHash: randomBytes(32).toString("base64url"), purpose: "ADMIN", expiresAt: new Date(Date.now() + 1000) } })).rejects.toThrow();
    await expect(db.passwordResetToken.create({ data: { userId: ids.awa!, tokenHash: "b".repeat(64), purpose: "ADMIN", expiresAt: new Date(Date.now() + 30 * 86_400_000) } })).rejects.toThrow();
  });
});
