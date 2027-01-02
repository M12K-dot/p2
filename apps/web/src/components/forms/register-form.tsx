"use client";
import { useActionState, useMemo, useState } from "react";
import { registerAction } from "@/app/actions/auth";
import { Field, Input, Select } from "@/components/ui/field";
import { matieresLabel, type Matiere } from "@/lib/matieres";
import { Alert } from "@/components/ui/card";
import { Submit } from "./submit";

type Kind = "STUDENT" | "PARENT" | "TEACHER";

export type Programme = {
  id: string;
  label: string;
  levels: { id: string; name: string; subjects: Matiere[]; trackLabel: string; tracks: { id: string; name: string }[] }[];
};

export function RegisterForm({ kind, programmes }: { kind: Kind; programmes: Programme[] }) {
  const [state, action] = useActionState(registerAction, undefined);
  const [levelId, setLevelId] = useState("");
  const [trackId, setTrackId] = useState("");
  const level = useMemo(() => programmes.flatMap((p) => p.levels).find((l) => l.id === levelId), [programmes, levelId]);
  const subjects = level ? <span aria-live="polite">{matieresLabel(level.subjects, trackId)}</span> : undefined;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="kind" value={kind} />
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      <Field label={kind === "STUDENT" ? "Ton prénom" : "Nom affiché"} htmlFor="displayName">
        <Input id="displayName" name="displayName" autoComplete={kind === "STUDENT" ? "given-name" : "name"} required minLength={2} maxLength={kind === "STUDENT" ? 40 : 80} />
      </Field>
      {kind === "STUDENT" ? (
        <>
          <Field label="Identifiant de connexion" htmlFor="username" hint="Pas besoin d'e-mail. Lettres, chiffres, point ou tiret.">
            <Input id="username" name="username" autoComplete="username" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" autoCapitalize="none" spellCheck={false} />
          </Field>
          <Field label="Ta classe" htmlFor="levelId" hint={subjects ?? "Général, technique, BTS ou concours : choisis la classe de ton programme."}>
            <Select id="levelId" name="levelId" required value={levelId} onChange={(e) => { setLevelId(e.target.value); setTrackId(""); }}>
              <option value="" disabled>Choisir…</option>
              {programmes.map((p) => (
                <optgroup key={p.id} label={p.label}>
                  {p.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </optgroup>
              ))}
            </Select>
          </Field>
          {level && level.tracks.length > 0 ? (
            <Field label={level.trackLabel} htmlFor="trackId">
              <Select key={level.id} id="trackId" name="trackId" required value={trackId} onChange={(e) => setTrackId(e.target.value)}>
                <option value="" disabled>Choisir…</option>
                {level.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
          ) : null}
        </>
      ) : (
        <Field label="Adresse e-mail" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        </Field>
      )}
      <Field label="Mot de passe" htmlFor="password" hint="8 caractères minimum, avec au moins une lettre et un chiffre.">
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
      </Field>
      {kind === "STUDENT" ? (
        <Alert tone="info">
          Nous ne demandons ni ton nom de famille, ni ta date de naissance, ni ton téléphone. Dans le classement de ta classe, les autres élèves voient un nom de combat inventé, jamais ton prénom. Tu peux t'en retirer quand tu veux.
        </Alert>
      ) : null}
      <Submit className="w-full" size="lg" variant={kind === "STUDENT" ? "soleil" : "primaire"} pendingLabel="Création du compte…">Créer mon compte</Submit>
    </form>
  );
}
