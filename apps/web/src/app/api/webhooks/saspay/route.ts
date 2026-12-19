import { NextResponse } from "next/server";
import { system } from "@/server/db";
import { handleWebhook } from "@/server/billing/service";
import { ProviderError } from "@/server/billing/providers";

export const dynamic = "force-dynamic";
const MAX_BYTES = 64 * 1024;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

/**
 * Webhook SasPay. La signature (HMAC du corps brut) est vérifiée avant tout ;
 * le webhook n'est qu'un signal : le statut est toujours relu chez SasPay.
 * Un même événement reçu deux fois n'est traité qu'une fois.
 */
export async function POST(req: Request) {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) return json({ error: "payload_too_large" }, 413);
  const raw = await req.text();
  if (Buffer.byteLength(raw) > MAX_BYTES) return json({ error: "payload_too_large" }, 413);
  try {
    const r = await handleWebhook(system("webhook SasPay signé"), "SASPAY", raw, req.headers);
    if (r === "unconfigured") return json({ error: "not_configured" }, 503);
    return json({ received: true, result: r });
  } catch (e) {
    if (e instanceof ProviderError) return json({ error: e.code }, e.code === "bad_signature" ? 401 : 400);
    console.error("webhook saspay", e);
    return json({ error: "server_error" }, 500);
  }
}
