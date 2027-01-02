import "./hangar.css";
import Link from "next/link";
import { facade } from "@p2/game/src/six-sur-le-terrain/affiches";
import { figurant } from "@p2/game/src/six-sur-le-terrain/objets";
import { getSix } from "@/i18n/six-server";
import type { Portal } from "@/server/univers/catalog";
import { Image } from "./art";

/** L'entrée du Hangar 6 sur la page des univers : sa façade, et un bandeau d'encre dessous. */
export async function PortailSix({ w, modes, entrer }: { w: Portal; modes: string; entrer: string }) {
  const { g } = await getSix();
  return (
    <Link href="/univers/six-sur-le-terrain" className="hangar group block !min-h-0 border-[3px] border-[var(--encre)] shadow-[8px_8px_0_#ec1e79]">
      <Image svg={facade(figurant(3), g.nom)} plein className="h-44 sm:h-80" />
      <span className="grid items-center gap-x-8 gap-y-3 border-t-[3px] border-[var(--encre)] bg-white px-4 py-4 sm:grid-cols-[1fr_auto] sm:px-7">
        <span><span className="bois titre block text-[clamp(1.8rem,7vw,2.9rem)] uppercase italic">{w.name}</span><span className="mt-2 block text-lg leading-snug font-bold">{g.devise}</span><span className="mt-1 block text-sm">{modes}. {g.rangs[w.rank]}.</span></span>
        <span className="coup fort justify-self-start">{entrer}</span>
      </span>
    </Link>
  );
}
