// Appareil simulé pour les essais : fabrique les mêmes messages qu'un iPhone
// (clé P-256, compteur à 0, clé synchronisée) ou qu'un PC Windows (RSA, compteur
// qui avance), et sait mentir sur chaque champ pour essayer les refus.
import { createHash, createSign, generateKeyPairSync, randomBytes } from "node:crypto";

const sha = (b) => createHash("sha256").update(b).digest();
const b64 = (b) => Buffer.from(b).toString("base64url");

/** Encodeur CBOR minimal (entiers, octets, textes, tables). */
export function cbor(v) {
  const head = (major, n) => n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n]) : Buffer.from([(major << 5) | 25, n >> 8, n & 255]);
  if (typeof v === "number") return v >= 0 ? head(0, v) : head(1, -1 - v);
  if (typeof v === "string") return Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)]);
  if (Buffer.isBuffer(v)) return Buffer.concat([head(2, v.length), v]);
  return Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
}

export class Device {
  constructor({ origin, rpId = new URL(origin).hostname, kind = "iphone" }) {
    Object.assign(this, { origin, rpId, kind, count: 0 });
    this.id = randomBytes(kind === "iphone" ? 20 : 32);
    const pair = kind === "iphone" ? generateKeyPairSync("ec", { namedCurve: "P-256" }) : generateKeyPairSync("rsa", { modulusLength: 2048 });
    this.privateKey = pair.privateKey;
    this.jwk = pair.publicKey.export({ format: "jwk" });
  }
  get flags() { return this.kind === "iphone" ? 0x01 | 0x04 | 0x08 | 0x10 : 0x01 | 0x04; }
  cose() {
    const d = (k) => Buffer.from(this.jwk[k], "base64url");
    return this.kind === "iphone" ? new Map([[1, 2], [3, -7], [-1, 1], [-2, d("x")], [-3, d("y")]]) : new Map([[1, 3], [3, -257], [-1, d("n")], [-2, d("e")]]);
  }
  authData({ rpId = this.rpId, flags = this.flags, count = this.count, extra = Buffer.alloc(0) } = {}) {
    const n = Buffer.alloc(4); n.writeUInt32BE(count);
    return Buffer.concat([sha(rpId), Buffer.from([flags]), n, extra]);
  }
  clientData(type, challenge, o = {}) {
    return Buffer.from(JSON.stringify({ type: o.type ?? type, challenge: o.challenge ?? challenge, origin: o.origin ?? this.origin, crossOrigin: o.crossOrigin ?? false, ...(o.topOrigin ? { topOrigin: o.topOrigin } : {}) }));
  }
  register(options, o = {}) {
    this.userHandle = options.user.id;
    const len = Buffer.alloc(2); len.writeUInt16BE(this.id.length);
    const extra = Buffer.concat([Buffer.alloc(16), len, this.id, cbor(o.cose ?? this.cose()), o.trailing ?? Buffer.alloc(0)]);
    const authData = this.authData({ rpId: o.rpId, flags: (o.flags ?? this.flags) | 0x40, count: this.count, extra });
    return {
      id: o.id ?? b64(this.id), clientDataJSON: b64(this.clientData("webauthn.create", options.challenge, o)),
      attestationObject: b64(cbor(new Map([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]))), transports: ["internal", "hybrid"],
    };
  }
  sign(options, o = {}) {
    if (this.kind !== "iphone") this.count += 1;
    const authenticatorData = this.authData(o), clientDataJSON = this.clientData("webauthn.get", options.challenge, o);
    const signature = createSign("sha256").update(authenticatorData).update(sha(clientDataJSON)).sign(o.privateKey ?? this.privateKey);
    return { id: o.id ?? b64(this.id), clientDataJSON: b64(clientDataJSON), authenticatorData: b64(authenticatorData), signature: b64(signature), userHandle: o.userHandle ?? this.userHandle ?? null };
  }
}
