"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { checkResetLinkAction, forgotPasswordAction, resetPasswordAction } from "@/app/actions/password";
import { buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Submit } from "./submit";

/** Demande d'un lien par e-mail (affichée seulement quand l'envoi est ouvert). */
export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  if (state?.ok) return <Alert tone="succes" title="Demande reçue">{state.ok}</Alert>;
  return (
    <form action={action} className="space-y-5">
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      <Field label="E-mail ou identifiant" htmlFor="identifier">
        <Input id="identifier" name="identifier" autoComplete="username" required minLength={3} maxLength={254} autoCapitalize="none" spellCheck={false} />
      </Field>
      <Submit className="w-full" size="lg" pendingLabel="Envoi…">Recevoir un lien</Submit>
    </form>
  );
}

type Phase = { step: "lecture" } | { step: "refus"; message: string } | { step: "pret"; token: string; identifier: string; first: boolean };
const INCOMPLETE = "Ce lien est incomplet. Rouvre en entier le lien que tu as reçu.";

/**
 * Le jeton arrive dans le fragment de l'adresse. On le lit ici, puis on
 * l'efface aussitôt de la barre d'adresse et de l'historique : il ne reste
 * qu'en mémoire, le temps d'envoyer le formulaire.
 */
export function NewPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, undefined);
  const [phase, setPhase] = useState<Phase>({ step: "lecture" });

  useEffect(() => {
    let live = true;
    const read = async () => {
      const token = window.location.hash.slice(1);
      if (!token) { setPhase((p) => (p.step === "lecture" ? { step: "refus", message: INCOMPLETE } : p)); return; }
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setPhase({ step: "lecture" });
      const r = await checkResetLinkAction(token).catch(() => ({ error: "La connexion a échoué. Rouvre le lien pour réessayer." }));
      if (live) setPhase("error" in r ? { step: "refus", message: r.error } : { step: "pret", token, ...r });
    };
    void read();
    window.addEventListener("hashchange", read);
    return () => { live = false; window.removeEventListener("hashchange", read); };
  }, []);

  const ready = phase.step === "pret" ? phase : null;
  return (
    <>
      {phase.step === "lecture" ? <p role="status" className="text-encre-2">Vérification du lien…</p> : null}
      {phase.step === "refus" ? (
        <div className="space-y-5">
          <Alert tone="erreur">{phase.message}</Alert>
          <Link href="/mot-de-passe-oublie" className={buttonClass("contour", "md", "w-full")}>Demander un nouveau lien</Link>
        </div>
      ) : null}
      <form action={action} className="space-y-5" hidden={!ready}>
        {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
        <input type="hidden" name="token" value={ready?.token ?? ""} />
        <Field label="Ton compte" htmlFor="compte">
          <Input id="compte" name="username" readOnly tabIndex={-1} autoComplete="username" value={ready?.identifier ?? ""} className="bg-craie-2 text-encre-2" />
        </Field>
        <Field label={ready?.first ? "Ton mot de passe" : "Ton nouveau mot de passe"} htmlFor="password" hint="8 caractères minimum, avec au moins une lettre et un chiffre.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
        </Field>
        <Field label="Le même, une deuxième fois" htmlFor="confirm">
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
        </Field>
        <Submit className="w-full" size="lg" pendingLabel="Enregistrement…">Enregistrer ce mot de passe</Submit>
      </form>
    </>
  );
}
