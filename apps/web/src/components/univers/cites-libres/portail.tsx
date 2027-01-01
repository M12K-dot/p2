import "./cites.css";
import Link from "next/link";
import { getC } from "@/i18n/cites-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, archipel, cover } from "./art";

/** L'entrée des Cités sur la page des univers : l'archipel au soir, et son enseigne posée sur les nuages. */
export async function CitesPortail({ w, modes, enter }: { w: Portal; modes: string; enter: string }) {
  const { p } = await getC();
  return (
    <Link href="/univers/cites-libres" className="cites group relative block !min-h-0 overflow-hidden">
      <Art svg={cover(archipel("soir"))} className="h-64 overflow-hidden sm:h-80 [&>svg]:h-full [&>svg]:transition-transform [&>svg]:duration-500 group-hover:[&>svg]:scale-[1.03] motion-reduce:[&>svg]:transform-none" />
      <span className="relative -mt-10 block px-4 pb-6 sm:-mt-16 sm:px-8"><span className="decoupe block text-[clamp(2.5rem,10vw,4.6rem)]">{w.name}</span>
        <span className="mt-4 block max-w-xl text-lg leading-snug font-semibold">{p.tag}</span>
        <span className="mt-1 block text-sm">{modes}. {p.ranks[w.rank]}.</span><span className="planche mt-4">{enter}</span></span>
    </Link>
  );
}
