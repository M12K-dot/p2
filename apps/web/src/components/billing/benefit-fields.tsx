import { BENEFITS, LIVE_BENEFITS, MAX_DAILY, type BenefitKey } from "@/server/billing/benefits";
import { Badge } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

/** Cases des avantages réglables. `free` : ce qui est ouvert à tous en ce moment, signalé car la formule n'y ajoute rien. */
export function BenefitBoxes({ id, on, free, legend }: { id: string; on: readonly BenefitKey[]; free?: readonly BenefitKey[]; legend: string }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold text-encre-2">{legend}</legend>
      {LIVE_BENEFITS.map((k) => (
        <label key={k} htmlFor={`${id}-${k}`} className="flex items-start gap-3">
          <input id={`${id}-${k}`} type="checkbox" name="benefits" value={k} defaultChecked={on.includes(k)} className="mt-1 size-4 shrink-0" />
          <span className="min-w-0">
            <span className="font-semibold">{BENEFITS[k].label}</span>
            {free?.includes(k) ? <> <Badge tone="gris">gratuit pour tous</Badge></> : null}
            <span className="block text-sm text-encre-3">{BENEFITS[k].hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Avantages d'une formule ordinaire. Premium n'a pas de réglage : il a tout. */
export function PlanOfferFields({ id, benefits, daily, free }: { id: string; benefits: readonly BenefitKey[]; daily: number | null; free: { benefits: readonly BenefitKey[]; daily: number } }) {
  return (
    <div className="space-y-4 rounded-xl bg-craie-2 p-3">
      <input type="hidden" name="offer" value="1" />
      <Field label="Activités par jour et par élève" htmlFor={`${id}-daily`} hint={`Vide : sans limite. L'offre gratuite en donne ${free.daily}, un abonné n'en a jamais moins.`}>
        <Input id={`${id}-daily`} name="daily" type="number" min={0} max={MAX_DAILY} inputMode="numeric" defaultValue={daily ?? ""} placeholder="Sans limite" className="w-40" />
      </Field>
      <BenefitBoxes id={id} on={benefits} free={free.benefits} legend="Avantages" />
    </div>
  );
}

export function PremiumOffer() {
  return (
    <div className="rounded-xl bg-kola-50 p-3 text-kola-700">
      <p className="font-semibold">Tout est compris, sans limite d'activités.</p>
      <p className="mt-0.5 text-sm">Les avantages ajoutés plus tard y entrent d'office. Rien à régler ici.</p>
    </div>
  );
}
