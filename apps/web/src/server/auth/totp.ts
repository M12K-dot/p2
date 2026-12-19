/**
 * TOTP maison (RFC 6238 / RFC 4226) : aucun service tiers.
 * Compatible Google Authenticator, Authy, gestionnaires de mots de passe
 * (SHA-1, 6 chiffres, pas de 30 s).
 */
import { createHmac, randomBytes } from "node:crypto";
import QRCode from "qrcode";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const TOTP_PERIOD = 30;
export const TOTP_DIGITS = 6;

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error("base32 invalide");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** Secret de 160 bits, encodé base32. */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

export function hotp(secret: Buffer, counter: bigint, digits = TOTP_DIGITS): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(counter);
  const mac = createHmac("sha1", secret).update(msg).digest();
  const offset = mac[mac.length - 1]! & 0x0f;
  const code =
    ((mac[offset]! & 0x7f) << 24) | (mac[offset + 1]! << 16) | (mac[offset + 2]! << 8) | mac[offset + 3]!;
  return (code % 10 ** digits).toString().padStart(digits, "0");
}

export function currentStep(nowMs = Date.now()): bigint {
  return BigInt(Math.floor(nowMs / 1000 / TOTP_PERIOD));
}

/**
 * Vérifie un code (fenêtre ±1 pas pour la dérive d'horloge).
 * Retourne le pas utilisé, ou null. L'appelant refuse tout pas <= dernier pas
 * déjà utilisé (anti-rejeu).
 */
export function verifyTotp(
  secretB32: string,
  code: string,
  opts: { nowMs?: number; window?: number; lastUsedStep?: bigint | null } = {},
): bigint | null {
  if (!/^\d{6}$/.test(code)) return null;
  const secret = base32Decode(secretB32);
  const now = currentStep(opts.nowMs);
  const w = BigInt(opts.window ?? 1);
  for (let delta = -w; delta <= w; delta++) {
    const step = now + delta;
    if (step < 0n) continue;
    if (opts.lastUsedStep != null && step <= opts.lastUsedStep) continue;
    if (hotp(secret, step) === code) return step;
  }
  return null;
}

export function otpauthUri(secretB32: string, account: string, issuer: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`);
  const params = new URLSearchParams({
    secret: secretB32, issuer, algorithm: "SHA1", digits: String(TOTP_DIGITS), period: String(TOTP_PERIOD),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function qrSvg(uri: string): Promise<string> {
  return QRCode.toString(uri, { type: "svg", errorCorrectionLevel: "M", margin: 1 });
}

/** Codes de secours lisibles : 10 codes de 10 caractères (xxxxx-xxxxx), sans biais de modulo. */
export function generateRecoveryCodes(n = 10): string[] {
  const alpha = "abcdefghjkmnpqrstuvwxyz23456789"; // 31 symboles non ambigus
  const pick = (): string => {
    for (;;) {
      const x = randomBytes(1)[0]!;
      if (x < 248) return alpha[x % 31]!; // 248 = 8 × 31 : rejet au-delà
    }
  };
  return Array.from({ length: n }, () => {
    const s = Array.from({ length: 10 }, pick).join("");
    return `${s.slice(0, 5)}-${s.slice(5)}`;
  });
}
