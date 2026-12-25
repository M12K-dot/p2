"use client";
import { useActionState, type ReactNode } from "react";
import { Alert } from "@/components/ui/card";
import { LinkReveal } from "./link-reveal";
import { Submit } from "./submit";
import type { ComponentProps } from "react";

export type ActionState = { error?: string; ok?: string; code?: { value: string; expiresAt: string; note?: string }; link?: { path: string; expiresAt: string } } | undefined;
type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/** Code à usage limité affiché une seule fois : grand, lisible, à dicter ou recopier. */
export function CodeReveal({ code }: { code: NonNullable<ActionState>["code"] }) {
  if (!code) return null;
  return (
    <div role="status" className="rounded-2xl border-2 border-dashed border-ndop-300 bg-ndop-50 p-4 text-center">
      <p className="font-mono text-3xl font-bold tracking-[0.2em] text-ndop-800">{code.value}</p>
      <p className="mt-1 text-sm text-encre-2">
        Valable jusqu'au {new Intl.DateTimeFormat("fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" }).format(new Date(code.expiresAt))}.
        {code.note ? ` ${code.note}` : ""}
      </p>
      <p className="mt-1 text-xs text-encre-3">Il ne sera plus affiché : notez-le maintenant.</p>
    </div>
  );
}

/** Formulaire relié à une action serveur : résultat, erreur ou code affichés au-dessus. */
export function ActionForm({
  action, hidden = {}, children, submit, pendingLabel = "Un instant…", variant, className, inline = false,
}: {
  action: Action; hidden?: Record<string, string>; children?: ReactNode; submit: ReactNode; pendingLabel?: string;
  variant?: ComponentProps<typeof Submit>["variant"]; className?: string; inline?: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className ?? (inline ? "flex flex-wrap items-end gap-3" : "space-y-4")}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      {state?.ok ? <Alert tone="succes">{state.ok}</Alert> : null}
      {state?.code ? <CodeReveal code={state.code} /> : null}
      {state?.link ? <LinkReveal link={state.link} /> : null}
      {children}
      <Submit variant={variant} pendingLabel={pendingLabel} size={inline ? "sm" : undefined}>{submit}</Submit>
    </form>
  );
}
