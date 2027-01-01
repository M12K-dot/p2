import "./perles.css";
import Link from "next/link";
import { affiche } from "@p2/game/src/cent-cartes/vignettes";
import { getC } from "@/i18n/cent-cartes-server";
import type { Portal } from "@/server/univers/catalog";
import { Bande, Perlage } from "./art";
import { GENS } from "./gens";

/** L'entrée des Cent Cartes sur la page des univers : la façade de la Case, tendue entre deux bandes. */
export async function PortailCartes({ w, modes, entrer }: { w: Portal; modes: string; entrer: string }) {
  const { g } = await getC();
  return (
    <Link href="/univers/cent-cartes" className="cartes group block !min-h-0 overflow-hidden rounded-md shadow-[0_0_0_2px_#1c1420]">
      <Perlage svg={affiche(GENS[0]!, GENS.slice(1), g.nom)} className="mx-auto max-w-4xl" />
      <span className="flex flex-wrap items-center gap-x-8 gap-y-3 px-5 pt-3 pb-5 sm:px-8">
        <span className="min-w-0 flex-1 basis-72"><span className="sr-only">{w.name}. </span><span className="block text-lg leading-snug font-bold">{g.devise}</span><span className="mt-1 block text-sm">{modes}. {g.rangs[w.rank]}.</span></span>
        <span className="perle corail">{entrer}</span>
      </span>
      <Bande motif="losange" />
    </Link>
  );
}
