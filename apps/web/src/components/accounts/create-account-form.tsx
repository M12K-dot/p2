"use client";
import { useActionState, useMemo, useState } from "react";
import { createAccountAction } from "@/app/actions/accounts";
import { LinkReveal } from "@/components/forms/link-reveal";
import type { Programme } from "@/components/forms/register-form";
import { Submit } from "@/components/forms/submit";
import { Alert } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { matieresLabel } from "@/lib/matieres";

export type AccountRole = "STUDENT" | "PARENT" | "TEACHER" | "SCHOOL_ADMIN" | "REVIEWER" | "ADMIN";

/** Création d'un compte par l'administration : jamais de mot de passe à saisir, un lien est rendu à la place. */
export function CreateAccountForm({ role, programmes, schools }: { role: AccountRole; programmes: Programme[]; schools: { id: string; name: string }[] }) {
  const [state, action] = useActionState(createAccountAction, undefined);
  const [levelId, setLevelId] = useState("");
  const [trackId, setTrackId] = useState("");
  const level = useMemo(() => programmes.flatMap((p) => p.levels).find((l) => l.id === levelId), [programmes, levelId]);
  const subjects = level ? <span aria-live="polite">{matieresLabel(level.subjects, trackId)}</span> : undefined;
  if (state?.link) {
    return (
      <div className="space-y-4">
        <Alert tone="succes">{state.ok}</Alert>
        <LinkReveal link={state.link} />
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="role" value={role} />
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      <Field label={role === "STUDENT" ? "Prénom de l'élève" : "Nom affiché"} htmlFor="displayName">
        <Input id="displayName" name="displayName" required minLength={2} maxLength={role === "STUDENT" ? 40 : 80} autoComplete="off" />
      </Field>
      {role === "STUDENT" ? (
        <>
          <Field label="Identifiant de connexion" htmlFor="username" hint="Lettres, chiffres, point ou tiret. L'élève s'en sert pour se connecter.">
            <Input id="username" name="username" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9._\-]+" autoComplete="off" autoCapitalize="none" spellCheck={false} />
          </Field>
          <Field label="Classe" htmlFor="levelId" hint={subjects}>
            <Select id="levelId" name="levelId" required value={levelId} onChange={(e) => { setLevelId(e.target.value); setTrackId(""); }}>
              <option value="" disabled>Choisir…</option>
              {programmes.map((p) => (
                <optgroup key={p.id} label={p.label}>{p.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
              ))}
            </Select>
          </Field>
          {level && level.tracks.length > 0 ? (
            <Field label="Série ou filière" htmlFor="trackId">
              <Select key={level.id} id="trackId" name="trackId" required value={trackId} onChange={(e) => setTrackId(e.target.value)}>
                <option value="" disabled>Choisir…</option>
                {level.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
          ) : null}
        </>
      ) : null}
      {role === "SCHOOL_ADMIN" ? (
        <Field label="Établissement" htmlFor="schoolId" hint="Le compte aura aussi un espace enseignant.">
          <Select id="schoolId" name="schoolId" required defaultValue="">
            <option value="" disabled>Choisir…</option>
            {schools.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        </Field>
      ) : null}
      <Field label={role === "STUDENT" ? "Adresse e-mail (facultative)" : "Adresse e-mail"} htmlFor="email" hint={role === "STUDENT" ? undefined : "Elle sert d'identifiant de connexion."}>
        <Input id="email" name="email" type="email" required={role !== "STUDENT"} maxLength={254} autoComplete="off" />
      </Field>
      {role === "ADMIN" ? (
        <Alert tone="attention" title="Accès complet">Un administrateur peut créer et supprimer tous les comptes, y compris le vôtre. Il devra activer la double authentification avant d'entrer dans l'administration.</Alert>
      ) : null}
      <Submit pendingLabel="Création…">Créer le compte</Submit>
    </form>
  );
}
