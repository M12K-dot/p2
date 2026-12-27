import Link from "next/link";
import { getA } from "@/i18n/univers-academie-server";
import { getU } from "@/i18n/univers-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, cadre, histoire, plein } from "./art";

const LOOK = { hair: 5, hairColor: 1, skin: 0, eyes: 0, mark: 4, outfit: 0 };
/** L'affiche de l'académie, sur la page des univers. */
export async function Affiche({ w }: { w: Portal }) {
  const { a: t } = await getA(), { u } = await getU();
  return (
    <Link href="/univers/academie-des-sceaux" className="sceaux group relative isolate grid !min-h-0 overflow-hidden rounded-[2rem] sm:min-h-80! sm:content-center">
      <Art svg={plein(histoire(3, LOOK), "xMaxYMid")} className="overflow-hidden max-sm:h-60 sm:absolute sm:inset-y-0 sm:right-0 sm:-z-10 sm:w-[62%] [&>svg]:h-full [&>svg]:transition-transform [&>svg]:duration-700 group-hover:[&>svg]:scale-105 motion-reduce:[&>svg]:transform-none" />
      <i aria-hidden className="absolute inset-0 -z-10 hidden bg-[linear-gradient(90deg,#061a1d_40%,transparent_72%)] sm:block" />
      <span className="flex flex-col p-6 sm:max-w-[56%] sm:p-10">
        <span className="ample text-[clamp(2.1rem,8vw,3.6rem)] !font-light">{w.name}</span>
        <span className="mt-4 max-w-sm text-lg leading-snug">{t.tag}</span>
        <span className="doux mt-2 text-sm">{u.portal.modes(w.modes)}. {u.portal.rank}{t.colon}{t.ranks[w.rank]}.</span>
        <span className="galet mt-6 self-start">{u.portal.enter}</span>
      </span>
    </Link>
  );
}
export { cadre };
