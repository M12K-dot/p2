/** Côté navigateur : ce que le téléphone rend arrive intact au serveur, et chaque refus a son message. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { inSentence, deviceNames } from "@/lib/device";
import { createPasskey, deviceErrorMessage, passkeysSupported, signWithPasskey } from "@/lib/passkey-client";
import { parseAttestation, parseClientData, verifySignature, exportKey, b64urlDecode } from "@/server/auth/webauthn";
import { Device } from "../e2e/authenticator.mjs";

const origin = "https://p2.exemple.cm";
const challenge = Buffer.alloc(32, 251).toString("base64url"); // donne des « - » et des « _ »
const bytes = (b: BufferSource) => Buffer.from(b as Uint8Array).toString("base64url");
const ab = (s: string) => new Uint8Array(Buffer.from(s, "base64url")).buffer;
afterEach(() => vi.unstubAllGlobals());

/** navigator.credentials joué par l'appareil simulé. */
function phone(dev: Device) {
  const seen: { create?: PublicKeyCredentialCreationOptions; get?: PublicKeyCredentialRequestOptions } = {};
  vi.stubGlobal("window", { PublicKeyCredential: function () {} });
  vi.stubGlobal("navigator", {
    credentials: {
      create: async ({ publicKey: o }: { publicKey: PublicKeyCredentialCreationOptions }) => {
        seen.create = o;
        const r = dev.register({ challenge: bytes(o.challenge), user: { id: bytes(o.user.id) } });
        return { rawId: ab(r.id), response: { clientDataJSON: ab(r.clientDataJSON), attestationObject: ab(r.attestationObject), getTransports: () => r.transports } };
      },
      get: async ({ publicKey: o }: { publicKey: PublicKeyCredentialRequestOptions }) => {
        seen.get = o;
        const r = dev.sign({ challenge: bytes(o.challenge) });
        return { rawId: ab(r.id), response: { clientDataJSON: ab(r.clientDataJSON), authenticatorData: ab(r.authenticatorData), signature: ab(r.signature), userHandle: ab(r.userHandle!) } };
      },
    },
  });
  return seen;
}

describe("échange avec le téléphone", () => {
  it("créer puis signer : octets conservés dans les deux sens, signature valable côté serveur", async () => {
    const dev = new Device({ origin });
    const seen = phone(dev);
    expect(passkeysSupported()).toBe(true);
    const id = Buffer.alloc(16, 255).toString("base64url");
    const made = await createPasskey({
      challenge, rp: { id: "p2.exemple.cm", name: "P2" }, user: { id, name: "a", displayName: "a" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }], timeout: 1, attestation: "none",
      authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" }, excludeCredentials: [{ type: "public-key", id: "AAEC", transports: [] }],
    });
    expect(bytes(seen.create!.challenge)).toBe(challenge);
    expect(bytes(seen.create!.user.id)).toBe(id);
    expect(seen.create!.authenticatorSelection).toMatchObject({ authenticatorAttachment: "platform", userVerification: "required" });
    expect(seen.create!.excludeCredentials![0]).not.toHaveProperty("transports");
    expect(parseClientData(b64urlDecode(made.clientDataJSON), "webauthn.create", origin).challenge).toBe(challenge);
    const { credential } = parseAttestation(b64urlDecode(made.attestationObject), "p2.exemple.cm");
    expect(credential.id.toString("base64url")).toBe(made.id);

    const sent = await signWithPasskey({ challenge, rpId: "p2.exemple.cm", timeout: 1, userVerification: "required", allowCredentials: [{ type: "public-key", id: made.id, transports: ["internal"] }] });
    expect(bytes(seen.get!.allowCredentials![0]!.id)).toBe(made.id);
    expect(sent).toMatchObject({ id: made.id, userHandle: id });
    expect(verifySignature({ publicKey: exportKey(credential.key), clientDataJSON: b64urlDecode(sent.clientDataJSON), authenticatorData: b64urlDecode(sent.authenticatorData), signature: b64urlDecode(sent.signature) })).toBe(true);
  });
  it("navigateur sans clé d'accès : détecté", () => {
    vi.stubGlobal("window", {}); vi.stubGlobal("navigator", {});
    expect(passkeysSupported()).toBe(false);
  });
  it("un message par cause, avec le bon nom", () => {
    const e = (name: string) => Object.assign(new Error("x"), { name });
    expect(deviceErrorMessage(e("NotAllowedError"), "Face ID")).toBe("Face ID n'a pas confirmé. Réessaie quand tu veux.");
    expect(deviceErrorMessage(e("InvalidStateError"), "Face ID")).toMatch("déjà enregistré");
    expect(deviceErrorMessage(e("SecurityError"), "Face ID")).toMatch("adresse habituelle");
    expect(deviceErrorMessage(undefined, "Face ID")).toBe("Face ID n'a pas marché. Réessaie.");
    expect(deviceNames("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)")).toEqual({ device: "iPhone", method: "Face ID" });
    expect(deviceNames("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)").method).toBe("Touch ID");
    expect([inSentence("Face ID"), inSentence("Ton téléphone")]).toEqual(["Face ID", "ton téléphone"]);
  });
});
