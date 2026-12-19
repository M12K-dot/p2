/**
 * Interface commune des moyens de paiement. Mobile Money : le payeur valide
 * toujours lui-même avec son code secret sur son téléphone ; aucun
 * prélèvement automatique, un renouvellement est une nouvelle demande.
 */
export type ProviderStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export interface StartInput {
  reference: string;          // notre référence unique, aussi clé d'idempotence chez le prestataire
  amount: number;             // en XAF, entier
  description: string;
  payer: { email: string | null; firstName: string; lastName: string };
  phone?: string;             // E.164, jamais stocké en clair chez nous
  network?: MobileNetwork;
  returnUrl?: string;
}

export type MobileNetwork = "ORANGE_MONEY" | "MTN_MOMO";

export interface ProviderPayment {
  providerReference: string;
  status: ProviderStatus;
  amountCharged: number | null; // montant renvoyé par le prestataire : c'est lui qu'on comptabilise
  currency: string | null;
  needsOtp: boolean;
  checkoutUrl: string | null;   // page du prestataire où finir le paiement, https uniquement
  raw: Record<string, unknown>;
}

export interface WebhookSignal {
  eventId: string;              // identifiant de l'événement : sert au dédoublonnage
  providerReference: string;
  status: string | null;
  payload: unknown;
}

export interface PaymentProvider {
  code: "SASPAY" | "MANUAL";
  /** Prêt à encaisser (identifiants présents). */
  enabled(): boolean;
  /** Demande au prestataire. MANUAL : rien n'est envoyé, le paiement attend la validation de l'administration. */
  start(input: StartInput): Promise<ProviderPayment>;
  confirmOtp?(providerReference: string, otp: string): Promise<ProviderPayment>;
  /** Statut réel chez le prestataire. */
  verify?(providerReference: string): Promise<ProviderPayment>;
  /** Webhook : signature vérifiée, sinon exception. Ne fait que signaler : le statut vient toujours de verify(). */
  parseWebhook?(rawBody: string, headers: Headers): Promise<WebhookSignal | "test" | "unconfigured">;
}

export class ProviderError extends Error {
  constructor(message: string, public code = "provider_error") {
    super(message);
  }
}
