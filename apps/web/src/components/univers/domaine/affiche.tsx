import Link from "next/link";
import { panorama } from "@p2/game/src/domaine/vignettes";
import { getD } from "@/i18n/domaine-server";
import { getU } from "@/i18n/univers-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, cover } from "./art";

/** L'affiche de l'univers sur la page des mondes : le domaine à la tombée du jour, et l'étiquette de sa clé. */
export async function AfficheDomaine({ w }: { w: Portal }) {
  const { d } = await getD(), { u } = await getU();
  return (
    <Link href="/univers/domaine" className="domaine d-sombre group relative block !min-h-0 overflow-hidden !bg-[#295c74] !text-[#fff6ea]">
      <Art svg={cover(panorama())} className="h-52 overflow-hidden sm:h-80 [&>svg]:!h-full [&>svg]:transition-transform [&>svg]:duration-700 group-hover:[&>svg]:scale-[1.03] motion-reduce:[&>svg]:transform-none" />
      <span className="grid gap-x-8 gap-y-4 px-5 pt-3 pb-7 sm:grid-cols-[1fr_auto] sm:items-end sm:px-8">
        <span><span className="d-titre block text-[clamp(2.8rem,12vw,5rem)] !leading-[0.92]">{w.name}</span><span className="mt-3 block max-w-lg text-lg leading-snug font-bold">{d.tag}</span><span className="mt-1.5 block text-sm">{u.portal.modes(w.modes)}. {u.portal.rank}{d.colon}{d.ranks[w.rank]}.</span></span>
        <span className="d-cle or">{u.portal.enter}</span>
      </span>
    </Link>
  );
}
