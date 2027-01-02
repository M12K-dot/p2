"use client";
import { useActionState } from "react";
import { syllabusReturnAction, syllabusReviewAction } from "@/app/actions/programmes";
import { Alert } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Submit } from "./submit";
import type { ContentState } from "@/app/actions/content";

function Result({ state }: { state: ContentState }) {
  if (state?.error) return <Alert tone="erreur" title={state.error}>{null}</Alert>;
  return state?.ok ? <Alert tone="succes">{state.ok}</Alert> : null;
}

export function SyllabusReviewForm({ syllabusId }: { syllabusId: string }) {
  const [state, action] = useActionState(syllabusReviewAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="syllabusId" value={syllabusId} />
      <Result state={state} />
      <Field label="Vos remarques" htmlFor="comment" hint="Obligatoires pour demander des modifications : citez le code de l'élément concerné (ex. CL2.MATH.3).">
        <textarea id="comment" name="comment" rows={5} maxLength={4000}
          className="w-full rounded-2xl border-2 border-encre-3/80 bg-white p-3 text-sm focus:border-ndop-500 focus:outline-none" />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Submit name="decision" value="APPROVED" pendingLabel="Envoi…">Approuver et publier</Submit>
        <Submit name="decision" value="CHANGES_REQUESTED" variant="contour" pendingLabel="Envoi…">Demander des modifications</Submit>
      </div>
    </form>
  );
}

export function SyllabusReturnForm({ syllabusId }: { syllabusId: string }) {
  const [state, action] = useActionState(syllabusReturnAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="syllabusId" value={syllabusId} />
      <Result state={state} />
      <Submit variant="contour" pendingLabel="Envoi…">Remettre en relecture</Submit>
    </form>
  );
}
