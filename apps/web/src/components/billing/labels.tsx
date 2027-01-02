import { Badge } from "@/components/ui/card";

export const xaf = (n: number) => `${new Intl.NumberFormat("fr-CM").format(n)} FCFA`;
export const day = new Intl.DateTimeFormat("fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });
export const dayTime = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });

const PAY: Record<string, [string, "ndop" | "soleil" | "kola" | "laterite" | "gris"]> = {
  CREATED: ["Créé", "gris"], PENDING: ["En attente", "soleil"], SUCCEEDED: ["Payé", "kola"], FAILED: ["Échoué", "laterite"],
  CANCELED: ["Annulé", "gris"], EXPIRED: ["Expiré", "gris"], REFUNDED: ["Remboursé", "gris"],
};
export function PaymentBadge({ status, underpaid }: { status: string; underpaid?: boolean }) {
  if (underpaid) return <Badge tone="laterite">Montant incomplet</Badge>;
  const [label, tone] = PAY[status] ?? [status, "gris"];
  return <Badge tone={tone}>{label}</Badge>;
}

export const methodLabel = (p: string) => (p === "SASPAY" ? "Mobile Money" : p === "MANUAL" ? "Hors ligne" : p);
