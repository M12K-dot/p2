"use client";
import { useActionState } from "react";
import { chapterStepAction, importAction, reviewAction, type ContentState } from "@/app/actions/content";
import { Alert } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Submit } from "./submit";

function Result({ state }: { state: ContentState }) {
  if (state?.error) {
    return (
      <Alert tone="erreur" title={state.error}>
        {state.details?.length ? <ul className="mt-1 list-disc space-y-0.5 pl-5 font-mono text-xs">{state.details.map((d) => <li key={d}>{d}</li>)}</ul> : null}
      </Alert>
    );
  }
  return state?.ok ? <Alert tone="succes">{state.ok}</Alert> : null;
}

export function ImportForm() {
  const [state, action] = useActionState(importAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <Result state={state} />
      <Field label="Fichier de chapitre (.json, format p2.chapter/1)" htmlFor="fichier" hint="Le chapitre arrive en brouillon ; rien n'est visible des élèves avant relecture et publication.">
        <Input id="fichier" name="fichier" type="file" accept="application/json,.json" />
      </Field>
      <Field label="…ou collez le contenu JSON" htmlFor="json">
        <textarea id="json" name="json" rows={5} spellCheck={false}
          className="w-full rounded-2xl border-2 border-encre-3/80 bg-white p-3 font-mono text-xs focus:border-ndop-500 focus:outline-none" />
      </Field>
      <Submit pendingLabel="Import en cours…">Importer en brouillon</Submit>
    </form>
  );
}

const STEP_LABEL = { submit: "Soumettre en relecture", publish: "Publier", "new-version": "Ouvrir une nouvelle version" } as const;

export function StepForm({ chapterId, step }: { chapterId: string; step: keyof typeof STEP_LABEL }) {
  const [state, action] = useActionState(chapterStepAction, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="chapterId" value={chapterId} />
      <input type="hidden" name="step" value={step} />
      <Submit size="sm" variant={step === "publish" ? "primaire" : "contour"} pendingLabel="…">{STEP_LABEL[step]}</Submit>
      <Result state={state} />
    </form>
  );
}

export function ReviewForm({ chapterId }: { chapterId: string }) {
  const [state, action] = useActionState(reviewAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="chapterId" value={chapterId} />
      <Result state={state} />
      <Field label="Vos remarques" htmlFor="comment" hint="Obligatoires pour demander des modifications : précisez la leçon ou l'exercice concerné.">
        <textarea id="comment" name="comment" rows={5} maxLength={4000}
          className="w-full rounded-2xl border-2 border-encre-3/80 bg-white p-3 text-sm focus:border-ndop-500 focus:outline-none" />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Submit name="decision" value="APPROVED" pendingLabel="Envoi…">Approuver ce chapitre</Submit>
        <Submit name="decision" value="CHANGES_REQUESTED" variant="contour" pendingLabel="Envoi…">Demander des modifications</Submit>
      </div>
    </form>
  );
}
