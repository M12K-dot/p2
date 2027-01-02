import { manualProvider } from "./manual";
import { saspayProvider } from "./saspay";
import type { PaymentProvider } from "./types";

export * from "./types";

let override: Partial<Record<PaymentProvider["code"], PaymentProvider>> | null = null;

/** Tests uniquement : remplace un prestataire par un double (aucun appel réseau, aucun débit). */
export function setProvidersForTests(p: typeof override) { override = p; }

export function provider(code: PaymentProvider["code"]): PaymentProvider {
  const o = override?.[code];
  if (o) return o;
  return code === "SASPAY" ? saspayProvider() : manualProvider();
}
