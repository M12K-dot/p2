"use client";
import { useActionState, useMemo, useState } from "react";
import { createClassAction } from "@/app/actions/accounts";
import type { ProgrammeOption } from "@/server/referentiel";
import { Alert } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { matieresLabel } from "@/lib/matieres";
import { Submit } from "@/components/forms/submit";

export function ClassForm({ programmes, schools, schoolYear }: { programmes: ProgrammeOption[]; schools: { id: string; name: string }[]; schoolYear: string }) {
  const [state, action] = useActionState(createClassAction, undefined);
  const [levelId, setLevelId] = useState("");
  const [trackId, setTrackId] = useState("");
  const level = useMemo(() => programmes.flatMap((p) => p.levels).find((l) => l.id === levelId), [programmes, levelId]);
  const subjects = level ? <span aria-live="polite">{matieresLabel(level.subjects, trackId)}</span> : undefined;
  return (
    <form action={action} className="space-y-4">
      {state?.error ? <Alert tone="erreur">{state.error}</Alert> : null}
      <Field label="Nom de la classe" htmlFor="name" hint="Tel que vos élèves le connaissent, par exemple « 2nde C1 ».">
        <Input id="name" name="name" required minLength={2} maxLength={60} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Classe" htmlFor="levelId" hint={subjects}>
          <Select id="levelId" name="levelId" required value={levelId} onChange={(e) => { setLevelId(e.target.value); setTrackId(""); }}>
            <option value="" disabled>Choisir…</option>
            {programmes.map((p) => (
              <optgroup key={p.id} label={p.label}>{p.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
            ))}
          </Select>
        </Field>
        {level && level.tracks.length > 0 ? (
          <Field label={level.trackLabel} htmlFor="trackId" hint="Laissez « Toutes » si vos élèves sont de séries différentes.">
            <Select key={level.id} id="trackId" name="trackId" value={trackId} onChange={(e) => setTrackId(e.target.value)}>
              <option value="">Toutes</option>
              {level.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Année scolaire" htmlFor="schoolYear">
          <Input id="schoolYear" name="schoolYear" required defaultValue={schoolYear} pattern="20[0-9]{2}-20[0-9]{2}" />
        </Field>
        {schools.length ? (
          <Field label="Établissement" htmlFor="schoolId">
            <Select id="schoolId" name="schoolId" defaultValue="">
              <option value="">Aucun (classe personnelle)</option>
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
        ) : null}
      </div>
      <Submit pendingLabel="Création…">Créer la classe</Submit>
    </form>
  );
}
