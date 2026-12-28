import Link from "next/link";
import { Art, LIME, Mots, craterArt } from "./art";
import { getS } from "./text-server";
import { getU } from "@/i18n/univers-server";

/** L'affiche de La Sélection sur la page des univers. */
export async function SelectionPortal({ modes, rank }: { modes: number; rank: number }) {
  const [{ t }, { u }] = await Promise.all([getS(), getU()]);
  return (
    <Link href="/univers/selection" className="cratere group relative isolate grid !min-h-0 overflow-hidden">
      <Art svg={craterArt({ hair: 3, hairColor: 2, skin: 1, eyes: 0, mark: 1, outfit: 2 }).replace("<svg ", '<svg preserveAspectRatio="xMidYMax slice" ')} className="-z-10 h-60 overflow-hidden sm:h-80 [&>svg]:h-full [&>svg]:transition-transform [&>svg]:duration-500 group-hover:[&>svg]:scale-105 motion-reduce:[&>svg]:transform-none" />
      <span className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-t-4 border-craie-blanche p-5 sm:p-7">
        <span className="min-w-0"><span className="block text-[clamp(2rem,9vw,3.6rem)]"><Mots colors={LIME}>{t.name}</Mots></span><span className="mt-3 block max-w-md text-lg leading-snug font-bold">{t.tag}</span><span className="mt-1 block text-sm">{u.portal.modes(modes)}. {u.portal.rank}{t.colon}{t.ranks[rank]}.</span></span>
        <span className="depart mb-1.5 ml-1.5">{u.portal.enter}</span>
      </span>
    </Link>
  );
}
