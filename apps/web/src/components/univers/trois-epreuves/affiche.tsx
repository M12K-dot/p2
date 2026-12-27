import "./epreuves.css";
import Link from "next/link";
import { getE } from "@/i18n/trois-epreuves-server";
import type { Portal } from "@/server/univers/catalog";
import { Ecaille, image } from "./art";

/** L'affiche de l'univers sur le seuil : le val à l'aube, et l'invitation qui pend. */
export async function Affiche({ w }: { w: Portal }) {
  const { t, portal } = await getE();
  return (
    <Link href="/univers/trois-epreuves" className="epreuves etape group relative isolate flex !min-h-0 flex-col justify-end overflow-hidden border-[3px] border-encre px-4 pt-44 pb-4 sm:min-h-[24rem]! sm:px-7 sm:pb-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image("val")} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover object-[50%_35%] transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none" />
      <span className="flex items-end gap-3">
        <span className="rouleau block max-w-md flex-1"><span className="pinceau block text-[clamp(2.6rem,12vw,4.6rem)] leading-[0.9]">{w.name}</span><span className="mt-2 block leading-snug font-bold">{t.tag}</span><span className="mt-1 block text-sm">{portal.modes(w.modes)}. {portal.rank}{t.colon}{t.ranks[w.rank]}.</span><span className="galet mt-4">{portal.enter}</span></span>
        <Ecaille className="hidden w-36 sm:block" />
      </span>
    </Link>
  );
}
