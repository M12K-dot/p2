/**
 * WebAuthn maison (clés d'accès : Face ID, Touch ID, Windows Hello) : aucun
 * service tiers, aucune dépendance. Ici, seulement la lecture et le contrôle
 * des messages de l'appareil (norme W3C WebAuthn niveau 3, § 7.1 et 7.2) ; la
 * base, les défis et les droits sont dans passkeys.ts.
 * Tout ce qui vient du navigateur est tenu pour hostile : tailles bornées,
 * lecture stricte, refus au premier écart.
 */
import { createHash, createPublicKey, verify, type JsonWebKey, type KeyObject } from "node:crypto";

export class WebauthnError extends Error {}
const refuse = (why: string): never => { throw new WebauthnError(why); };

/** ES256 (iPhone, Android, Mac) puis RS256 (Windows Hello). */
export const ALGORITHMS = [-7, -257] as const;

export interface RelyingParty { rpId: string; origin: string }

/** Le site pour lequel les clés sont faites : l'adresse publique réglée sur le serveur, jamais celle de la requête. */
export function relyingParty(appUrl: string): RelyingParty {
  const u = new URL(appUrl);
  if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) refuse("adresse du site sans https");
  return { rpId: u.hostname, origin: u.origin };
}

export function b64urlDecode(value: string): Buffer {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) refuse("base64url invalide");
  const buf = Buffer.from(value, "base64url");
  // Une seule écriture par valeur : deux textes différents ne désignent jamais la même clé.
  if (buf.toString("base64url") !== value) refuse("base64url non canonique");
  return buf;
}

const sha256Bytes = (b: Buffer | string) => createHash("sha256").update(b).digest();

// ───────────────────────────── CBOR (le strict nécessaire) ─────────────────────────────

type Cbor = number | string | Buffer | boolean | null | Cbor[] | Map<number | string, Cbor>;

/** Lit une valeur CBOR à longueurs définies et rend la position suivante. */
export function cborDecode(buf: Buffer, start = 0, depth = 0): { value: Cbor; next: number } {
  if (depth > 8) refuse("CBOR trop imbriqué");
  let at = start;
  const take = (n: number) => {
    if (n > buf.length - at) refuse("CBOR tronqué");
    at += n;
    return buf.subarray(at - n, at);
  };
  const head = take(1)[0]!;
  const major = head >> 5;
  const info = head & 31;
  if (major === 7) {
    if (info === 20 || info === 21) return { value: info === 21, next: at };
    if (info === 22) return { value: null, next: at };
    refuse("CBOR non pris en charge");
  }
  const n = info < 24 ? info : info === 24 ? take(1)[0]! : info === 25 ? take(2).readUInt16BE() : info === 26 ? take(4).readUInt32BE() : refuse("longueur CBOR non prise en charge");
  if (major === 0) return { value: n, next: at };
  if (major === 1) return { value: -1 - n, next: at };
  if (major === 2) return { value: Buffer.from(take(n)), next: at };
  if (major === 3) return { value: take(n).toString("utf8"), next: at };
  if (major === 4) {
    const out: Cbor[] = [];
    for (let i = 0; i < n; i++) { const r = cborDecode(buf, at, depth + 1); out.push(r.value); at = r.next; }
    return { value: out, next: at };
  }
  if (major === 5) {
    const out = new Map<number | string, Cbor>();
    for (let i = 0; i < n; i++) {
      const k = cborDecode(buf, at, depth + 1);
      const v = cborDecode(buf, k.next, depth + 1);
      if (typeof k.value !== "number" && typeof k.value !== "string") return refuse("clé CBOR inattendue");
      if (out.has(k.value)) refuse("clé CBOR en double");
      out.set(k.value, v.value);
      at = v.next;
    }
    return { value: out, next: at };
  }
  return refuse("CBOR non pris en charge");
}

// ───────────────────────────── Données de l'authentificateur ─────────────────────────────

const UP = 0x01, UV = 0x04, BE = 0x08, BS = 0x10, AT = 0x40, ED = 0x80;

export interface AuthenticatorData {
  signCount: number;
  backupEligible: boolean;
  backedUp: boolean;
  credential: { id: Buffer; key: KeyObject; algorithm: number } | null;
}

/** Contrôle le site visé et la vérification du titulaire (Face ID ou code de l'appareil), puis lit le reste. */
export function parseAuthenticatorData(data: Buffer, rpId: string): AuthenticatorData {
  if (data.length < 37) refuse("données de l'authentificateur trop courtes");
  if (!data.subarray(0, 32).equals(sha256Bytes(rpId))) refuse("clé faite pour un autre site");
  const flags = data[32]!;
  if (!(flags & UP)) refuse("présence non confirmée");
  if (!(flags & UV)) refuse("titulaire non vérifié");
  const backupEligible = Boolean(flags & BE);
  const backedUp = Boolean(flags & BS);
  if (backedUp && !backupEligible) refuse("état de sauvegarde incohérent");
  let at = 37;
  let credential: AuthenticatorData["credential"] = null;
  if (flags & AT) {
    if (data.length < at + 18) refuse("clé tronquée");
    const len = data.readUInt16BE(at + 16);
    at += 18;
    if (len < 12 || len > 1023 || data.length < at + len) refuse("identifiant de clé invalide");
    const id = Buffer.from(data.subarray(at, at + len));
    const cose = cborDecode(data, at + len);
    at = cose.next;
    credential = { id, ...importCoseKey(cose.value) };
  }
  if (flags & ED) {
    const ext = cborDecode(data, at);
    if (!(ext.value instanceof Map)) refuse("extensions invalides");
    at = ext.next;
  }
  if (at !== data.length) refuse("données en trop");
  return { signCount: data.readUInt32BE(33), backupEligible, backedUp, credential };
}

/** Clé publique COSE → clé Node. Node refuse lui-même un point hors de la courbe. */
function importCoseKey(value: Cbor): { key: KeyObject; algorithm: number } {
  if (!(value instanceof Map)) return refuse("clé publique illisible");
  const bytes = (k: number, min: number, max: number) => {
    const v = value.get(k);
    return Buffer.isBuffer(v) && v.length >= min && v.length <= max ? v.toString("base64url") : refuse("clé publique invalide");
  };
  const kty = value.get(1), alg = value.get(3);
  let jwk: JsonWebKey;
  if (alg === -7 && kty === 2 && value.get(-1) === 1) jwk = { kty: "EC", crv: "P-256", x: bytes(-2, 32, 32), y: bytes(-3, 32, 32) };
  else if (alg === -257 && kty === 3) jwk = { kty: "RSA", n: bytes(-1, 256, 512), e: bytes(-2, 1, 4) };
  else return refuse("type de clé non pris en charge");
  try {
    return { key: createPublicKey({ key: jwk, format: "jwk" }), algorithm: alg };
  } catch {
    return refuse("clé publique invalide");
  }
}

export const exportKey = (key: KeyObject) => key.export({ type: "spki", format: "der" }).toString("base64url");

// ───────────────────────────── Données du navigateur ─────────────────────────────

/** Contrôle le type d'opération et l'origine, et rend le défi signé (à comparer à celui émis). */
export function parseClientData(raw: Buffer, type: "webauthn.create" | "webauthn.get", origin: string): { challenge: string } {
  let c: unknown;
  try { c = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw)); } catch { return refuse("données du navigateur illisibles"); }
  if (typeof c !== "object" || c === null) return refuse("données du navigateur illisibles");
  const d = c as Record<string, unknown>;
  if (d.type !== type) refuse("mauvaise opération");
  if (d.origin !== origin) refuse("mauvais site");
  if (d.crossOrigin === true || d.topOrigin !== undefined) refuse("page intégrée dans un autre site");
  if (typeof d.challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(d.challenge)) return refuse("défi illisible");
  return { challenge: d.challenge };
}

/** Lit l'objet d'enregistrement. L'attestation (marque de l'appareil) n'est ni demandée ni crue. */
export function parseAttestation(attestationObject: Buffer, rpId: string) {
  const { value, next } = cborDecode(attestationObject);
  if (!(value instanceof Map) || next !== attestationObject.length) return refuse("enregistrement illisible");
  const authData = value.get("authData");
  if (!Buffer.isBuffer(authData)) return refuse("enregistrement illisible");
  const parsed = parseAuthenticatorData(authData, rpId);
  if (!parsed.credential) return refuse("enregistrement sans clé");
  return { ...parsed, credential: parsed.credential };
}

export function verifySignature(o: { publicKey: string; authenticatorData: Buffer; clientDataJSON: Buffer; signature: Buffer }): boolean {
  try {
    const key = createPublicKey({ key: Buffer.from(o.publicKey, "base64url"), format: "der", type: "spki" });
    return verify("sha256", Buffer.concat([o.authenticatorData, sha256Bytes(o.clientDataJSON)]), key, o.signature);
  } catch {
    return false;
  }
}

/**
 * Compteur de signatures. Les clés synchronisées (trousseau iCloud, compte
 * Google) envoient toujours 0 : rien à comparer. Pour les autres, un compteur
 * qui n'avance pas signale une copie de la clé ou un message rejoué.
 */
export const counterOk = (stored: bigint, received: number) => (stored === 0n && received === 0) || BigInt(received) > stored;
