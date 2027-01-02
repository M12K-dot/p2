/**
 * Adaptateur SasPay (Mobile Money).
 *
 * Origine : repris du client SasPay de Prépa CM (dépôt M12K-dot/prepa-cm,
 * commit ddac740, src/server/saspay.ts et src/server/payment.ts), écrit et
 * utilisé par le même propriétaire. Aucun point d'accès n'est ajouté ici :
 * mêmes routes, mêmes en-têtes, même signature de webhook.
 *
 * À confirmer avant la mise en production (repris tels quels de Prépa CM) :
 * - codes réseau `orange_cm` et `mtn_cm` (marqués « supposés » dans Prépa CM) ;
 * - SasPay n'a pas de bac à sable : une clé de test débite réellement.
 *
 * Désactivé tant que SASPAY_API_KEY et SASPAY_WEBHOOK_SECRET ne sont pas définis.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { ProviderError, type MobileNetwork, type PaymentProvider, type ProviderPayment, type ProviderStatus, type StartInput } from "./types";

const DEFAULT_BASE = "https://api.saspay.me/api/v1";
const TIMEOUT_MS = 30_000;
export const WEBHOOK_MAX_SKEW_SEC = 5 * 60;
// Codes réseau repris de Prépa CM, où ils sont marqués « à confirmer dans le tableau de bord SasPay ».
export const NETWORK_CODES: Record<MobileNetwork, string> = { ORANGE_MONEY: "orange_cm", MTN_MOMO: "mtn_cm" };

type Json = Record<string, unknown>;

export function readCheckoutUrl(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const v = (raw as Json).checkout_url ?? (raw as Json).payment_url;
  if (typeof v !== "string") return null;
  try { return new URL(v).protocol === "https:" ? v : null; } catch { return null; }
}

export function mapStatus(value: unknown): ProviderStatus {
  const s = String(value ?? "").toUpperCase();
  if (["SUCCESS", "SUCCESSFUL", "SUCCEEDED", "COMPLETED", "PAID"].includes(s)) return "SUCCEEDED";
  if (["FAILED", "CANCELLED", "CANCELED", "EXPIRED", "REJECTED", "DECLINED"].includes(s)) return "FAILED";
  return "PENDING";
}

/** Montant XAF « 3000.00 » → 3000 ; des centimes non nuls sont refusés. */
export function fromAmount(value: string | number): number {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value).trim());
  if (!m) throw new ProviderError(`Montant SasPay illisible : ${value}`, "bad_response");
  if (m[2] && Number(m[2]) !== 0) throw new ProviderError(`Montant XAF avec centimes : ${value}`, "bad_response");
  return Number(m[1]);
}
export const toAmount = (xaf: number) => `${Math.trunc(xaf)}.00`;

function readAmount(raw: Json): number | null {
  for (const k of ["amount_charged", "charged_amount", "amount"]) {
    const v = raw[k];
    if (typeof v === "string" || typeof v === "number") {
      try { return fromAmount(v); } catch { return null; }
    }
  }
  return null;
}

export function toPayment(raw: Json): ProviderPayment {
  if (typeof raw.id !== "string" && typeof raw.id !== "number") throw new ProviderError("Paiement SasPay sans id", "bad_response");
  const status = String(raw.status ?? "").toUpperCase();
  return {
    providerReference: String(raw.id),
    status: mapStatus(status),
    amountCharged: readAmount(raw),
    currency: typeof raw.currency === "string" ? raw.currency.toUpperCase() : null,
    needsOtp: raw.requires_otp === true || raw.otp_required === true || status.includes("OTP"),
    checkoutUrl: readCheckoutUrl(raw),
    raw,
  };
}

export function verifySignature(rawBody: string, signature: string | null, timestamp: string | null, secret: string | undefined, nowSec = Math.floor(Date.now() / 1000)): boolean {
  if (!secret || !signature || !timestamp || !/^\d{1,12}$/.test(timestamp)) return false;
  if (Math.abs(nowSec - Number(timestamp)) > WEBHOOK_MAX_SKEW_SEC) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest();
  const given = Buffer.from(signature.trim().toLowerCase(), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type Fetch = typeof fetch;

export function saspayProvider(o: { apiKey?: string; webhookSecret?: string; baseUrl?: string; fetchImpl?: Fetch } = {}): PaymentProvider {
  const apiKey = o.apiKey ?? process.env.SASPAY_API_KEY;
  const secret = o.webhookSecret ?? process.env.SASPAY_WEBHOOK_SECRET;
  const base = (o.baseUrl ?? process.env.SASPAY_API_URL ?? DEFAULT_BASE).replace(/\/$/, "");
  const doFetch = o.fetchImpl ?? fetch;

  async function request(method: "GET" | "POST", path: string, body?: Json, idempotencyKey?: string): Promise<Json> {
    if (!apiKey) throw new ProviderError("SASPAY_API_KEY manquante", "missing_api_key");
    const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, Accept: "application/json" };
    if (body) headers["Content-Type"] = "application/json";
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    let res: Response;
    try {
      res = await doFetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    } catch {
      throw new ProviderError("SasPay injoignable", "network_error");
    }
    const text = await res.text();
    let parsed: unknown;
    try { parsed = text ? JSON.parse(text) : {}; } catch { throw new ProviderError(`Réponse SasPay illisible (HTTP ${res.status})`, "bad_response"); }
    const obj: Json = parsed && typeof parsed === "object" ? (parsed as Json) : {};
    if (obj.success === false || !res.ok) {
      const err = obj.error && typeof obj.error === "object" ? (obj.error as Json) : {};
      throw new ProviderError(`SasPay HTTP ${res.status}`, typeof err.code === "string" ? err.code : "http_error");
    }
    return obj.data && typeof obj.data === "object" ? (obj.data as Json) : obj;
  }

  return {
    code: "SASPAY",
    enabled: () => Boolean(apiKey && secret),
    async start(input: StartInput) {
      if (!input.phone || !input.network) throw new ProviderError("Numéro et réseau requis", "invalid_input");
      const body: Json = {
        amount: toAmount(input.amount), currency: "XAF", country: "CM", network: NETWORK_CODES[input.network],
        customer: { email: input.payer.email, first_name: input.payer.firstName, last_name: input.payer.lastName, phone: input.phone },
        description: input.description, metadata: { reference: input.reference }, fee_charge_mode: "ADD_ON",
        ...(input.returnUrl ? { return_url: input.returnUrl } : {}),
      };
      return toPayment(await request("POST", "/payments/softpay/", body, input.reference));
    },
    async confirmOtp(ref, otp) {
      return toPayment(await request("POST", `/payments/${encodeURIComponent(ref)}/confirm-otp/`, { otp }));
    },
    async verify(ref) {
      return toPayment(await request("GET", `/payments/${encodeURIComponent(ref)}/verify/`));
    },
    async parseWebhook(rawBody, headers) {
      let json: Json;
      try { json = JSON.parse(rawBody) as Json; } catch { throw new ProviderError("Corps illisible", "bad_payload"); }
      const event = headers.get("x-webhook-event") ?? (typeof json.event === "string" ? json.event : typeof json.type === "string" ? json.type : null);
      // SasPay sonde l'URL à la création du webhook, avant que le secret soit connu.
      if (event === "webhook.test") return "test";
      if (!secret) return "unconfigured";
      if (!verifySignature(rawBody, headers.get("x-webhook-signature"), headers.get("x-webhook-timestamp"), secret)) {
        throw new ProviderError("Signature invalide", "bad_signature");
      }
      const data = json.data && typeof json.data === "object" ? (json.data as Json) : null;
      if (!data || (typeof data.id !== "string" && typeof data.id !== "number")) throw new ProviderError("Événement sans paiement", "bad_payload");
      const status = typeof data.status === "string" ? data.status : null;
      return { eventId: `${event ?? "event"}:${data.id}:${status ?? ""}`, providerReference: String(data.id), status, payload: json };
    },
  };
}
