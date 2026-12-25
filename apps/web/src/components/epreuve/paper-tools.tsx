"use client";
import { useState, useTransition } from "react";
import { deletePaperAction, renamePaperAction, startMockAction } from "@/app/actions/epreuve";
import { Alert } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useT } from "@/i18n/client";

/** Ce que rend une action ratée ; une réussite redirige ou ne rend rien d'utile ici. */
type Outcome = { ok: boolean; error?: string } | undefined;
export function useWork() {
  const t = useT().epreuve.errors, [pending, start] = useTransition(), [error, setError] = useState<string | null>(null);
  const work = (f: () => Promise<Outcome>, then?: () => void) => { setError(null); start(async () => {
    try { const r = await f(); if (r && !r.ok) setError(r.error ?? t.generic); else then?.(); }
    catch (e) { if (e && typeof e === "object" && "digest" in e) throw e; setError(t.network); }
  }); };
  return { pending, error, work };
}

export function MockButton({ paperId, resume, disabled }: { paperId: string; resume: boolean; disabled: boolean }) {
  const t = useT().epreuve.paper, { pending, error, work } = useWork();
  return <div className="space-y-3"><Button type="button" size="lg" data-blanche disabled={pending || disabled} aria-busy={pending} className="max-sm:w-full" onClick={() => work(() => startMockAction(paperId))}>{resume ? t.mockResume : t.mockGo}</Button>{error ? <Alert tone="attention">{error}</Alert> : null}</div>;
}

export function PaperTools({ paperId, title, canRename = true }: { paperId: string; title: string; canRename?: boolean }) {
  const t = useT().epreuve.paper, { pending, error, work } = useWork(), [mode, setMode] = useState<"rename" | "delete" | null>(null), [name, setName] = useState(title);
  return (
    <div className="space-y-3">
      {mode === null ? <div className="flex flex-wrap gap-2">{canRename ? <Button type="button" variant="discret" onClick={() => setMode("rename")}>{t.rename}</Button> : null}<Button type="button" variant="discret" data-supprimer onClick={() => setMode("delete")}>{t.delete}</Button></div> : null}
      {mode === "rename" ? (
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); work(() => renamePaperAction(paperId, name), () => setMode(null)); }}>
          <Input aria-label={t.rename} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="max-w-sm" />
          <Button disabled={pending || !name.trim()}>{t.save}</Button><Button type="button" variant="discret" onClick={() => setMode(null)}>{t.cancel}</Button>
        </form>
      ) : null}
      {mode === "delete" ? <Alert tone="erreur"><p>{t.deleteSure}</p><div className="mt-3 flex flex-wrap gap-2"><Button type="button" variant="danger" data-supprimer-oui disabled={pending} aria-busy={pending} onClick={() => work(() => deletePaperAction(paperId))}>{t.deleteYes}</Button><Button type="button" variant="contour" disabled={pending} onClick={() => setMode(null)}>{t.cancel}</Button></div></Alert> : null}
      {error ? <Alert tone="attention">{error}</Alert> : null}
    </div>
  );
}
