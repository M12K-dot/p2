/**
 * Échange avec l'appareil (navigator.credentials), sans dépendance. Le serveur
 * envoie et reçoit du base64url ; l'appareil, des octets.
 */
import type { LoginOptions, RegistrationOptions } from "@/server/auth/passkeys";

const toBytes = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const toB64url = (buf: ArrayBuffer) => {
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const descriptor = (c: { type: "public-key"; id: string; transports: string[] }): PublicKeyCredentialDescriptor =>
  ({ type: c.type, id: toBytes(c.id), ...(c.transports.length ? { transports: c.transports as AuthenticatorTransport[] } : {}) });

export const passkeysSupported = () => typeof window !== "undefined" && typeof window.PublicKeyCredential === "function" && Boolean(navigator.credentials);

export async function createPasskey(o: RegistrationOptions) {
  const c = (await navigator.credentials.create({
    publicKey: {
      ...o,
      challenge: toBytes(o.challenge),
      user: { ...o.user, id: toBytes(o.user.id) },
      excludeCredentials: o.excludeCredentials.map(descriptor),
    },
  })) as PublicKeyCredential | null;
  if (!c) throw new Error("aucune clé créée");
  const r = c.response as AuthenticatorAttestationResponse;
  return {
    id: toB64url(c.rawId), clientDataJSON: toB64url(r.clientDataJSON), attestationObject: toB64url(r.attestationObject),
    transports: typeof r.getTransports === "function" ? r.getTransports() : [],
  };
}

export async function signWithPasskey(o: LoginOptions) {
  const c = (await navigator.credentials.get({
    publicKey: { ...o, challenge: toBytes(o.challenge), allowCredentials: o.allowCredentials.map(descriptor) },
  })) as PublicKeyCredential | null;
  if (!c) throw new Error("aucune réponse");
  const r = c.response as AuthenticatorAssertionResponse;
  return {
    id: toB64url(c.rawId), clientDataJSON: toB64url(r.clientDataJSON), authenticatorData: toB64url(r.authenticatorData),
    signature: toB64url(r.signature), userHandle: r.userHandle && r.userHandle.byteLength ? toB64url(r.userHandle) : null,
  };
}

/** Ce que la personne doit lire quand l'appareil refuse, selon la cause qu'il donne. */
export function deviceErrorMessage(e: unknown, method: string): string {
  const name = typeof e === "object" && e !== null && "name" in e ? String(e.name) : "";
  if (name === "InvalidStateError") return "Cet appareil est déjà enregistré.";
  if (name === "NotAllowedError" || name === "AbortError") return `${method} n'a pas confirmé. Réessaie quand tu veux.`;
  if (name === "SecurityError") return "Ouvre P2 à son adresse habituelle, dans Safari ou Chrome, puis réessaie.";
  if (name === "NotSupportedError" || name === "ConstraintError") return "Cet appareil n'a pas de verrouillage réglé. Active son code et Face ID dans ses réglages, puis réessaie.";
  return `${method} n'a pas marché. Réessaie.`;
}
