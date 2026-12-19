/**
 * Paiement hors ligne (virement, dépôt, espèces auprès de l'équipe) : rien
 * n'est envoyé à un prestataire. Le paiement attend que l'administration
 * constate l'encaissement et le valide, avec le montant reçu.
 * Proposé aux payeurs seulement quand l'administration a saisi des
 * instructions de paiement (réglage « billing.manualInstructions »).
 */
import type { PaymentProvider } from "./types";

export function manualProvider(): PaymentProvider {
  return {
    code: "MANUAL",
    enabled: () => true,
    async start(input) {
      return { providerReference: input.reference, status: "PENDING", amountCharged: null, currency: "XAF", needsOtp: false, checkoutUrl: null, raw: { mode: "manual" } };
    },
  };
}
