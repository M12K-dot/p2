import Link from "next/link";
import { getE } from "@/i18n/etincelle-server";
import { getU } from "@/i18n/univers-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, Poutres, cover } from "./art";
import { STRATES, VALLEE } from "./dessins";

/** L'affiche de l'univers sur la page des mondes : la vallée, et les couches du sol dessous. */
export async function AfficheEtincelle({ w }: { w: Portal }) {
  const { e } = await getE(), { u } = await getU();
  return (
    <Link href="/univers/age-de-l-etincelle" className="etincelle group relative block !min-h-0 overflow-hidden border-[3px] border-[#20242d]">
      <span className="block px-5 pt-6 sm:px-8 sm:pt-8"><span className="block text-[clamp(1.5rem,6.4vw,3.2rem)]"><Poutres>{w.name}</Poutres></span><span className="mt-3 block max-w-lg text-lg leading-snug font-bold">{e.tag}</span></span>
      <Art svg={cover(VALLEE, "xMidYMax")} className="mt-2 h-36 overflow-hidden sm:h-52 [&>svg]:!h-full" />
      <span className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t-[3px] border-[#20242d] px-5 py-5 text-[#f1f4ea] sm:px-8" style={{ background: STRATES[0]!.fill }}><span className="text-sm">{u.portal.modes(w.modes)}. {u.portal.rank}{e.colon}{e.ranks[w.rank]}.</span><span className="e-plaque">{u.portal.enter}</span></span>
      {STRATES.slice(1).map((s) => <span key={s.fill} aria-hidden className="block h-2.5 border-t-[3px] border-[#20242d]" style={{ background: s.fill }} />)}
    </Link>
  );
}
