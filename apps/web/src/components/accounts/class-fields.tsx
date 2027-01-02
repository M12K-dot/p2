"use client";
import { useMemo, useState } from "react";
import type { Programme } from "@/components/forms/register-form";
import { Field, Select } from "@/components/ui/field";
import { matieresLabel } from "@/lib/matieres";

/** Classe d'un élève et, si elle en a, sa série : à la création du compte ou pour en changer. */
export function ClassFields({ programmes, current }: { programmes: Programme[]; current?: { levelId: string | null; trackId: string | null } }) {
  const levels = useMemo(() => programmes.flatMap((p) => p.levels), [programmes]);
  // une classe refermée depuis n'est plus dans la liste : on repart de « Choisir… »
  const [levelId, setLevelId] = useState(levels.some((l) => l.id === current?.levelId) ? current!.levelId! : "");
  const [trackId, setTrackId] = useState(current?.trackId ?? "");
  const level = levels.find((l) => l.id === levelId);
  return (
    <>
      <Field label="Classe" htmlFor="levelId" hint={level ? <span aria-live="polite">{matieresLabel(level.subjects, trackId)}</span> : undefined}>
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
  );
}
