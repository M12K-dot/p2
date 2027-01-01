import Link from "next/link";
import { notFound } from "next/navigation";
import { atelier } from "@p2/pedagogy/client";
import { MAIN_OR } from "@p2/game/src/atelier-d-or/objets";
import { svg } from "@p2/game/src/atelier-d-or/email";
import { Art, Artisan, Enseigne } from "@/components/univers/atelier-d-or/art";
import { getA } from "@/i18n/atelier-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { murDHonneur } from "@/server/univers/atelier";
import { universeHub } from "@/server/univers/catalog";

/** Le serveur numérote les saisons depuis 1970 ; l'élève, lui, commence à la première de janvier 2027. */
const AVANT = 743;
/** La salle des saisons : le titre du niveau, et les dix premiers du Championnat. Personne n'y est montré dernier. */
export default async function Salle() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getA(), x = t.salle;
  // l'univers fermé ferme aussi cette salle
  const [w] = await Promise.all([murDHonneur(s.user.id, locale), universeHub(s.user.id, "atelier-d-or", new Date(), locale)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const nom = (p: number) => t.mots[`palier-${p}`]!, next = atelier.PALIERS[w.palier + 1], fin = new Date(w.fin).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
  const ligne = (r: (typeof w.tableau)[number], key: string) => <li key={key} className={cn("alveole !py-1", r.moi ? "!border-[var(--fil)] !bg-[var(--safran2)]" : "")}><span className="numero">{r.rang || ""}</span><Artisan look={r.look} className="w-10 shrink-0" /><span className="min-w-0 flex-1">{r.nom}{r.moi ? ` (${t.play.you})` : ""}<small>{nom(r.palier)}</small></span><span className="tabular-nums">{r.points} {x.points}</span></li>;
  return (
    <main className="mx-auto max-w-5xl px-4 pb-14">
      <div className="pt-3"><Link href="/univers/atelier-d-or" className="lien">{t.name}</Link></div>
      <h1 className="mt-3"><Enseigne wide={760} className="[&>svg]:max-h-36 sm:[&>svg]:max-h-28">{x.title}</Enseigne></h1><p className="mt-3 text-lg font-bold">{x.season(Math.max(1, w.no - AVANT), w.semaine, w.semaines)}. {x.ends(fin)}</p>
      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[22rem_1fr] lg:items-start">
        <section className="plaquette sombre px-5 py-5 text-center"><Art svg={svg(104, 124, MAIN_OR, { y: -2 })} className="mx-auto w-32" /><h2 className="mt-3 text-3xl text-[var(--safran2)]">{x.crown}</h2>
          {w.titre ? <><Artisan look={w.titre.look} humeur="joie" className="mx-auto mt-2 w-28" /><p className="text-lg font-bold">{w.titre.moi ? x.mine : x.holder(w.titre.nom)}</p></> : <p className="mt-2 text-lg font-bold">{x.free}</p>}<p className="mt-2 text-sm leading-snug">{x.crownHint}</p><Link href="/univers/atelier-d-or/le-grand-duel-d-or" className="petale or mt-4">{x.duel}</Link></section>
        <section><h2 className="text-3xl">{x.board}</h2><p className="text-sm">{x.boardHint} {w.eleves ? `${x.players(w.eleves)}.` : ""}</p><p className="mt-2 font-bold">{x.me(w.points, nom(w.palier))}{w.points && next ? ` ${x.next(next - w.points, nom(w.palier + 1))}` : ""}</p>
          {w.tableau.length ? <ol className="mt-3 space-y-1.5">{w.tableau.map((r, i) => ligne(r, String(i)))}{w.moi && !w.tableau.some((r) => r.moi) ? ligne(w.moi, "moi") : null}</ol> : <p className="plaquette mt-3 px-5 py-4 font-bold">{x.empty}</p>}
          <p className="mt-3 text-sm">{x.ten} {x.reset}</p><Link href="/univers/atelier-d-or/le-championnat-des-createurs" className="petale mt-4">{x.play}</Link></section>
      </div>
    </main>
  );
}
