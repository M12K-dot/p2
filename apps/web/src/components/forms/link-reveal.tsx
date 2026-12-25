"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/** Lien à usage unique, affiché une seule fois à l'administrateur qui vient de le créer. */
export function LinkReveal({ link }: { link: { path: string; expiresAt: string } }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => setCopied(false), [link.path]);
  const copy = async () => {
    field.current?.select();
    try { await navigator.clipboard.writeText(origin + link.path); setCopied(true); } catch { /* le lien reste sélectionné : copie à la main */ }
  };
  return (
    <div className="space-y-2 rounded-2xl border-2 border-dashed border-ndop-300 bg-ndop-50 p-4">
      <label htmlFor="lien-mdp" className="block text-sm font-semibold text-encre-2">Lien à remettre au titulaire</label>
      <div className="flex flex-wrap gap-2">
        <input ref={field} id="lien-mdp" readOnly value={origin + link.path} onFocus={(e) => e.currentTarget.select()} autoComplete="off"
          className="min-w-0 flex-1 rounded-xl border border-trait bg-white px-3 py-2 font-mono text-sm" />
        <Button type="button" variant="contour" size="sm" onClick={copy} aria-live="polite">{copied ? "Copié" : "Copier"}</Button>
      </div>
      <p className="text-sm text-encre-2">
        Il marche une seule fois, jusqu'au {new Intl.DateTimeFormat("fr-CM", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Douala" }).format(new Date(link.expiresAt))} (heure de Douala).
      </p>
      <p className="text-xs text-encre-3">Il ne sera plus affiché. Envoyez-le seulement au titulaire du compte : la personne qui l'ouvre choisit le mot de passe.</p>
    </div>
  );
}
