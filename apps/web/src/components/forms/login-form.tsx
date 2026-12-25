"use client";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/field";
import { Alert } from "@/components/ui/card";
import { Submit } from "./submit";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      <Field label="E-mail ou identifiant" htmlFor="identifier">
        <Input id="identifier" name="identifier" autoComplete="username" required minLength={3} autoCapitalize="none" spellCheck={false} />
      </Field>
      <Field label="Mot de passe" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <p className="text-right text-sm"><Link href="/mot-de-passe-oublie" className="font-semibold text-ndop-700 underline underline-offset-4">Mot de passe oublié ?</Link></p>
      <Submit className="w-full" size="lg" pendingLabel="Connexion…">Se connecter</Submit>
    </form>
  );
}
