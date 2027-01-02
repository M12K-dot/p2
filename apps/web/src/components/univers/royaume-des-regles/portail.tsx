import "./regles.css";
import Link from "next/link";
import { getR } from "@/i18n/royaume-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, cover, introArt } from "./art";

/** L'entrée du Royaume sur la page des univers : le château de bois au bout du damier. */
export async function RoyaumePortail({ w, modes, enter }: { w: Portal; modes: string; enter: string }) {
  const { r } = await getR();
  return (
    <Link href="/univers/royaume-des-regles" className="regles group relative block !min-h-0 overflow-hidden">
      <Art svg={cover(introArt(0, { hair: 0, hairColor: 0, skin: 0, eyes: 0, mark: 0, outfit: 0 }))} className="h-60 overflow-hidden sm:absolute sm:inset-0 sm:h-auto [&>svg]:h-full" />
      <span className="relative block bg-[var(--citron)] p-5 sm:min-h-[21rem] sm:w-[25rem] sm:content-end sm:p-8 sm:[clip-path:polygon(0_0,100%_0,calc(100%-3.5rem)_100%,0_100%)] sm:pr-16">
        <span className="r-enseigne text-[clamp(2.1rem,8vw,3.2rem)]" style={{ "--face": "var(--ivoire)", "--cote": "var(--violet)" } as React.CSSProperties}>{w.name}</span>
        <span className="mt-3 block text-lg leading-snug">{r.tag}</span>
        <span className="mt-2 block text-sm font-bold">{modes}. {r.ranks[w.rank]}.</span>
        <span className="r-bois r-touche rose mt-5">{enter}</span>
      </span>
    </Link>
  );
}
