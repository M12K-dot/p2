"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Un volet : le titre reste, le contenu se déplie. Fonctionne sans JavaScript.
 * Un lien vers un repère placé dedans ouvre le volet puis y descend ; tous les
 * navigateurs de téléphone ne le font pas d'eux-mêmes.
 */
export function Fold({ title, aside, open = false, className, children, lang }: { title: ReactNode; aside?: ReactNode; open?: boolean; className?: string; children: ReactNode; lang?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1)), at = id ? document.getElementById(id) : null;
      if (at && ref.current?.contains(at)) { ref.current.open = true; at.scrollIntoView({ block: "start" }); }
    };
    // un second toucher sur le même lien ne change pas l'adresse : on écoute aussi le lien
    const click = (e: MouseEvent) => { if ((e.target as Element | null)?.closest?.('a[href^="#"]')) setTimeout(go, 0); };
    go();
    window.addEventListener("hashchange", go); document.addEventListener("click", click);
    return () => { window.removeEventListener("hashchange", go); document.removeEventListener("click", click); };
  }, []);
  return (
    <details ref={ref} open={open} lang={lang} className={cn("group/volet rounded-[var(--radius-card)] border border-trait bg-white/60", className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 select-none [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 font-display text-lg leading-tight font-bold">{title}</span>
        {aside ? <span className="shrink-0 text-sm font-semibold text-encre-3 tabular-nums">{aside}</span> : null}
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden className="shrink-0 text-ndop-600 transition-transform group-open/volet:rotate-180"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <div className="px-3 pb-4 sm:px-4">{children}</div>
    </details>
  );
}
