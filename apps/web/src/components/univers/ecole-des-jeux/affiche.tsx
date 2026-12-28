import Link from "next/link";
import { mets } from "@/i18n/ecole";
import { getE } from "@/i18n/ecole-server";
import { getU } from "@/i18n/univers-server";
import type { Portal } from "@/server/univers/catalog";
import { Art, fronton } from "./art";
import "./ecole.css";

/** L'affiche du lycée, sur la page des univers. */
export async function AfficheEcole({ w }: { w: Portal }) {
  const { t } = await getE(), { u } = await getU();
  return (
    <Link href="/univers/ecole-des-jeux" className="ecole group block !min-h-0">
      <span className="laque relative isolate flex min-h-80 flex-col justify-end overflow-hidden p-5 sm:p-9">
        <Art svg={fronton()} className="absolute inset-0 -z-10 opacity-60 sm:opacity-100 [&>svg]:h-full" />
        <span className="titre max-w-[12ch] text-4xl sm:text-6xl">{t.name}</span>
        <span className="mt-3 max-w-md text-lg leading-snug font-bold">{t.tag}</span>
        <span className="mt-1 text-sm text-[#cfe0d6]">{u.portal.modes(w.modes)}. {mets(`${t.hub.rang}{c}{a}.`, { c: t.colon, a: t.ranks[w.rank]! })}</span>
        <span className="plaque prune mt-5 self-start">{u.portal.enter}</span>
      </span>
    </Link>
  );
}
