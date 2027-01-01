import "./comptoir.css";
import Link from "next/link";
import { affiche } from "@p2/game/src/grand-comptoir/vignettes";
import { getG } from "@/i18n/comptoir-server";
import type { Portal } from "@/server/univers/catalog";
import { Gravure, Titre } from "./art";
import { GENS } from "./gens";

/** L'entrée du Comptoir sur la page des univers : un grand billet, dont la façade est la vignette. */
export async function PortailComptoir({ w, modes, entrer }: { w: Portal; modes: string; entrer: string }) {
  const { g } = await getG();
  return (
    <Link href="/univers/grand-comptoir" className="comptoir group block !min-h-0">
      <span className="feuillet grid p-2.5 md:grid-cols-[1.35fr_1fr]">
        <Gravure svg={affiche(GENS[0]!, GENS, g.nom)} plein className="h-52 sm:h-72 md:h-full md:min-h-80" />
        <span className="flex flex-col justify-end border-[var(--encre)] px-3 pt-4 pb-2 md:border-l-[5px] md:border-double md:px-7 md:py-6">
          <span className="text-[clamp(1.9rem,7vw,2.9rem)]"><Titre>{w.name}</Titre></span>
          <span className="mt-3 block text-lg leading-snug font-bold">{g.devise}</span>
          <span className="mt-1.5 block text-sm">{modes}. {g.rangs[w.rank]}.</span>
          <span className="tampon rouge !mt-4 self-start">{entrer}</span>
        </span>
      </span>
    </Link>
  );
}
