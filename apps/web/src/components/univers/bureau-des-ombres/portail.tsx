import "./bureau.css";
import Link from "next/link";
import { getB } from "@/i18n/bureau-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, cover, introArt } from "./art";

/** L'entrée du Bureau sur la page des univers : Port-Brume, la nuit, et la seule fenêtre allumée. */
export async function BureauPortail({ w, modes, enter }: { w: Portal; modes: string; enter: string }) {
  const { b } = await getB();
  return (
    <Link href="/univers/bureau-des-ombres" className="ombres group relative block !min-h-0 overflow-hidden">
      <Art svg={cover(introArt(0, { hair: 0, hairColor: 0, skin: 0, eyes: 0, mark: 0, outfit: 0 }))} className="h-60 overflow-hidden sm:absolute sm:inset-0 sm:h-auto [&>svg]:h-full" />
      <span className="relative block bg-[var(--nuit)] p-5 sm:ml-auto sm:min-h-[22rem] sm:w-[26rem] sm:content-end sm:p-8">
        <span className="store text-[clamp(2.3rem,9vw,3.6rem)]">{w.name}</span>
        <span className="mt-3 block text-lg leading-snug">{b.tag}</span>
        <span className="mt-2 block text-sm">{modes}. {b.ranks[w.rank]}.</span>
        <span className="faisceau mt-5">{enter}</span>
      </span>
    </Link>
  );
}
