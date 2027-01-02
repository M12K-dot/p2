"use client";
import { useActionState } from "react";
import { verifyMfaAction } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/field";
import { Alert } from "@/components/ui/card";
import { Submit } from "./submit";

export function MfaForm() {
  const [state, action] = useActionState(verifyMfaAction, undefined);
  return (
    <form action={action} className="space-y-5">
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      <Field label="Code à 6 chiffres ou code de secours" htmlFor="code" hint="Ouvre ton application d'authentification (Google Authenticator, Authy…).">
        <Input id="code" name="code" inputMode="text" autoComplete="one-time-code" required autoFocus
          className="text-center font-mono text-2xl tracking-[0.3em]" maxLength={11} />
      </Field>
      <Submit className="w-full" size="lg" pendingLabel="Vérification…">Valider</Submit>
    </form>
  );
}
