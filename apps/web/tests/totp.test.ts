import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, generateRecoveryCodes, hotp, otpauthUri, verifyTotp } from "@/server/auth/totp";
import { decrypt, encrypt } from "@/server/auth/crypto";
import { randomBytes } from "node:crypto";

// Vecteurs officiels RFC 6238 (annexe B), SHA-1, secret ASCII "12345678901234567890".
const RFC_SECRET = Buffer.from("12345678901234567890");
const vectors: [number, string][] = [
  [59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"],
  [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"],
];

describe("TOTP RFC 6238", () => {
  it.each(vectors)("t=%i → %s", (t, expected) => {
    expect(hotp(RFC_SECRET, BigInt(Math.floor(t / 30)), 8)).toBe(expected);
  });

  it("base32 aller-retour", () => {
    const b = randomBytes(20);
    expect(base32Decode(base32Encode(b)).equals(b)).toBe(true);
    expect(base32Encode(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
  });

  it("accepte ±1 pas, refuse au-delà et refuse le rejeu", () => {
    const secret = base32Encode(RFC_SECRET);
    const t = 1_700_000_000_000;
    const step = BigInt(Math.floor(t / 30000));
    const code = hotp(RFC_SECRET, step);
    expect(verifyTotp(secret, code, { nowMs: t })).toBe(step);
    expect(verifyTotp(secret, code, { nowMs: t + 30_000 })).toBe(step); // dérive +1
    expect(verifyTotp(secret, code, { nowMs: t + 90_000 })).toBeNull(); // trop tard
    expect(verifyTotp(secret, code, { nowMs: t, lastUsedStep: step })).toBeNull(); // rejeu
    expect(verifyTotp(secret, "12a456", { nowMs: t })).toBeNull();
  });

  it("URI otpauth compatible", () => {
    const uri = otpauthUri("JBSWY3DPEHPK3PXP", "eleve@ex.cm", "P2 Maths");
    expect(uri).toMatch(/^otpauth:\/\/totp\/P2%20Maths%3Aeleve%40ex\.cm\?secret=JBSWY3DPEHPK3PXP&issuer=P2\+Maths&algorithm=SHA1&digits=6&period=30$/);
  });

  it("codes de secours uniques et bien formés", () => {
    const c = generateRecoveryCodes();
    expect(new Set(c).size).toBe(10);
    c.forEach((x) => expect(x).toMatch(/^[a-z0-9]{5}-[a-z0-9]{5}$/));
  });
});

describe("chiffrement AES-256-GCM", () => {
  const key = randomBytes(32).toString("base64");
  it("aller-retour et détection d'altération", () => {
    const enc = encrypt("JBSWY3DPEHPK3PXP", key);
    expect(enc).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decrypt(enc, key)).toBe("JBSWY3DPEHPK3PXP");
    const parts = enc.split(".");
    parts[3] = Buffer.from("XXXXXXXX").toString("base64url");
    expect(() => decrypt(parts.join("."), key)).toThrow();
    expect(() => decrypt(enc, randomBytes(32).toString("base64"))).toThrow();
  });
});
