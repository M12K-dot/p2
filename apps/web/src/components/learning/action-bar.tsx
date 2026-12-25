import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Barre d'action collée en bas de l'écran tant que la question est visible :
 * valider, prendre un indice, passer à la suite, sans jamais avoir à chercher
 * le bouton sous une longue page de téléphone.
 */
export function ActionBar({ tone = "libre", tabs = true, children }: { tone?: "libre" | "juste" | "presque" | "faux"; /** Vrai quand les onglets du bas sont affichés sur téléphone. */ tabs?: boolean; children: ReactNode }) {
  return (
    <div data-barre className={cn("sticky z-10 -mx-4 border-t-2 px-4 py-3 sm:mx-0 sm:rounded-2xl sm:border-2 sm:shadow-[var(--shadow-flottant)]",
      tabs ? "bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-4" : "bottom-0 pb-[max(0.750rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:pb-3",
      { libre: "border-trait bg-white", juste: "border-kola-500 bg-kola-50", presque: "border-soleil-400 bg-soleil-100", faux: "border-laterite-500 bg-laterite-50" }[tone])}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>
    </div>
  );
}
