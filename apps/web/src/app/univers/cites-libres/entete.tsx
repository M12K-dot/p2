import Link from "next/link";
import type { CitesT } from "@/i18n/cites";
import type { Portee } from "@/server/univers/cites/monde";
import { cn } from "@/lib/cn";

/** Le haut des deux pages du monde : retour, autre page, et choix du monde quand l'élève a une classe. */
export function Entete({ p, page, portee, classe, erreur, fait }: { p: CitesT; page: "monde" | "guilde"; portee: Portee; classe: boolean; erreur?: string | undefined; fait?: string | undefined }) {
  const q = (x: Portee) => (x === "classe" ? "?portee=classe" : ""), other = page === "monde" ? "guilde" : "monde";
  return <>
    <nav className="flex flex-wrap items-center gap-x-5 pt-3"><Link href="/univers/cites-libres" className="lien">{p.name}</Link><Link href={`/univers/cites-libres/${other}${q(portee)}`} className="lien">{other === "monde" ? p.guilde.retour : p.guilde.title}</Link>
      {classe ? <span className="ml-auto flex gap-2">{(["niveau", "classe"] as const).map((x) => <Link key={x} href={`/univers/cites-libres/${page}${q(x)}`} aria-current={x === portee ? "page" : undefined} className={cn("carte !min-h-11", x === portee && "!bg-[#ffd988]")}>{p.monde.portees[x]}</Link>)}</span> : null}</nav>
    {erreur ? <p role="alert" className="mt-4 max-w-xl bg-[var(--braise)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : fait ? <p role="status" className="mt-4 w-fit bg-[var(--jade)] px-4 py-2 font-bold text-white">{p.guilde.fait}</p> : null}
  </>;
}
