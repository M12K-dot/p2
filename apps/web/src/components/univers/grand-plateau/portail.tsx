import "./plateau.css";
import Link from "next/link";
import { getP } from "@/i18n/plateau-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, cover, decor } from "./art";

/** L'entrée du Plateau sur la page des univers : le sable au matin, et le plateau qui attend. */
export async function PlateauPortail({ w, modes, enter }: { w: Portal; modes: string; enter: string }) {
  const { p } = await getP();
  return (
    <Link href="/univers/grand-plateau" className="plateau group relative block !min-h-0 overflow-hidden rounded-[1.4rem]">
      <Art svg={cover(decor("matin"))} className="h-52 overflow-hidden sm:absolute sm:inset-0 sm:h-auto [&>svg]:h-full" />
      <span className="relative block p-4 sm:max-w-md sm:p-7"><span className="dalle block p-5 sm:p-6">
        <span className="grave block text-[clamp(2.3rem,9vw,3.6rem)]">{w.name}</span>
        <span className="mt-3 block text-lg leading-snug">{p.tag}</span>
        <span className="mt-2 block text-sm">{modes}. {p.ranks[w.rank]}.</span>
        <span className="galet mt-4">{enter}</span>
      </span></span>
    </Link>
  );
}
