"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useA } from "@/i18n/atelier-client";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Artisan, Client, Enseigne, Poincon } from "./art";
import { CLE, monde } from "./choix";
import { Cases, Commentee, Oeuvre } from "./panneaux-a";
import { Dit, Tx } from "./pieces";

const SINCE = "p2-atelier-depuis";
const Dits = ({ list }: { list: readonly { ask?: string; left: string; right: string }[] }) => <ul className="space-y-1.5">{list.map((x, i) => <li key={i} className="border-l-[5px] border-[var(--fil)] pl-3"><Dit c={x} q={x.ask} /></li>)}</ul>;
/** Ce que la partie cachait, et qu'on peut retenir. null : rien de plus que la liste des notions. */
function useMemoire(v: MatchView): React.ReactNode {
  const t = useA(), a = t.act, e = t.end, lang = useLocale();
  switch (CLE[v.mode]) {
    case "defi": { const w = monde(v, "defi"); return w.plan && w.bon ? <><p className="mb-2"><Tx>{w.plan.ask}</Tx></p><Cases plan={w.plan} poses={w.cases.map((x) => x?.p ?? null)} on={null} can={false} marks={w.solution} fil={w.cases.map((x) => !!x?.fil)} />{w.solution?.every(Boolean) ? null : <><h3 className="mt-4 mb-2 text-lg">{e.good}</h3><Cases plan={w.plan} poses={w.bon.map((x) => (x === null ? null : w.plan!.bac.indexOf(x)))} on={null} can={false} /></>}</> : null; }
    case "championnat": { const w = monde(v, "championnat"); return w.corrige ? <><p className="mb-2"><Tx>{w.corrige.plan.ask}</Tx></p><Cases plan={w.corrige.plan} poses={w.corrige.bon.map((x) => (x === null ? null : w.corrige!.plan.bac.indexOf(x)))} on={null} can={false} /></> : null; }
    case "panier": { const w = monde(v, "panier"); return w.corrige?.length ? <Dits list={w.corrige} /> : null; }
    case "chef": { const w = monde(v, "chef"); return w.corrige?.length ? <Dits list={w.corrige} /> : null; }
    case "jury": { const c = monde(v, "jury").corrige; return c ? <><p className="mb-2 font-bold">{a.masters} {c.vrai.join(", ")}{c.moi ? `. ${a.you} ${c.moi.join(", ")}` : ""}</p><Commentee o={c} fausses={c.fausses} hors={c.horsSujet} /></> : null; }
    case "commande": { const w = monde(v, "commande"); return w.exemple ? <><div className="mb-2 flex items-end gap-3"><Client i={w.client} humeur={w.etablis.some((x) => x.livre) ? "joie" : "moue"} className="w-16" /><h3 className="text-lg">{e.example}</h3></div><Dits list={w.exemple.map((i) => w.etagere[i]!.carte)} /></> : null; }
    case "mystere": { const w = monde(v, "mystere"); return w.devoile ? <><h3 className="mb-2 text-lg"><Tx>{w.noms[w.devoile.nom]!}</Tx></h3><Dits list={w.bocaux.flatMap((b) => (b ? [b] : []))} /></> : null; }
    case "recette": { const w = monde(v, "recette"); return w.recette ? <><p className="mb-2"><Tx>{w.ask}</Tx></p><ol className="space-y-1.5">{w.recette.ordre.map((x, i) => <li key={x} className="flex gap-2"><span className="numero">{i + 1}</span><span className="min-w-0 pt-0.5 leading-snug"><Tx>{w.etapes[x]!}</Tx> <b>{a.dose(w.recette!.doses[x]!)}</b></span></li>)}</ol></> : null; }
    case "innovation": { const w = monde(v, "innovation"), mieux = w.mur.flatMap((x) => x.cellules.filter((c) => c.mieux)); return mieux.length ? <Dits list={mieux.slice(0, 8)} /> : null; }
    case "marche": { const w = monde(v, "marche"), show = w.etal.filter((x) => x.bijou || x.moi || x.mienne).slice(0, 8); return show.length ? <ul className="space-y-1.5">{show.map((x, i) => <li key={i} className="border-l-[5px] border-[var(--fil)] pl-3"><Dit c={{ left: x.left, right: x.good === null ? "" : x.opts[x.good]! }} />{x.bijou ? <b className="ml-2 text-[var(--prune)]">{a.jewel}</b> : null}</li>)}</ul> : null; }
    case "duel": { const w = monde(v, "duel"), b = w.bilan; return b ? <><p className="mb-2">{a.lastDuel(b.moi, b.lui)}{b.motif === null ? "" : ` ${a.liked(t.motifs[b.motif]!)}`}</p><Oeuvre poses={w.mienne} /></> : null; }
    case "grand": { const w = monde(v, "grand"); return w.scene.length ? <div className="grid gap-4 sm:grid-cols-2">{w.scene.map((x, i) => <div key={i}><h3 className="text-lg">{t.mots[i ? "turquoise" : "corail"]}, {a.voices(x.voix)}</h3><Oeuvre poses={x.poses} /></div>)}</div> : null; }
    case "specialites": { const w = monde(v, "specialites"), all = [...w.stands.keys()].sort((x, y) => w.stands[y]!.public - w.stands[x]!.public).slice(0, 3); return <ul className="space-y-1.5">{all.map((i) => { const c = w.champs[w.stands[i]!.champ ?? 0]!; return <li key={i}><b>{v.seats[i]!.short}</b>{t.colon}<Tx>{c.label || shortSubject(c.subject, v.subjects[c.subject] ?? c.subject, lang)}</Tx>, {a.crowd(w.stands[i]!.public)}</li>; })}</ul>; }
    default: return null;
  }
}
/** La signature : le poinçon frappe les pièces réussies ; une pièce à reprendre retourne sur l'établi, sans reproche. */
export function Fin({ v }: { v: MatchView }) {
  const t = useA(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, won = me ? end.mine : end.won, draw = end.reason === "titre-garde", [rest, setRest] = useState(false), memoire = useMemoire(v);
  const old = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = !!me && now.rank > old.rank, pct = now.to ? Math.max(0, Math.min(100, ((end.merit.points - now.from) / (now.to - now.from)) * 100)) : 100, star = me ?? v.seats[(end.results.find((r) => r.won) ?? end.results[0])?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "gagne" : "perdu");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const title = won ? e.win : draw ? e.draw : e.lose;
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("relative border-b-[3px] border-[var(--fil)]", won ? "rayons-or" : "bg-[var(--lilas)]")}>
        <div className="mx-auto grid max-w-5xl gap-x-8 px-4 pt-8 sm:grid-cols-[1.35fr_1fr] sm:items-end sm:pt-12">
          <div className="pb-6 sm:pb-10">
            <h1 className="eclot"><Enseigne wide={520} className="[&>svg]:max-h-56">{title}</Enseigne></h1>
            <p className="mt-3 text-xl leading-snug font-bold">{me && !end.mine && end.won ? e.elsewhere : e.reasons[end.reason] ?? ""}</p>
            {me ? <p className="mt-4 flex items-end gap-2"><span className="sr-only">{t.file.stars(end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className="orf-frappe" style={{ animationDelay: `${200 + k * 260}ms` }}><Poincon on={end.stars >= k} className={k === 2 ? "w-20" : "w-16"} /></span>)}</p> : null}
          </div>
          <Artisan look={star.look} humeur={won ? "joie" : undefined} className="mx-auto w-44 sm:w-64" />
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4">
        <div className="plaquette -mt-1 grid gap-x-10 gap-y-5 px-5 py-5 sm:mt-6 sm:grid-cols-[1.4fr_1fr] sm:px-7">
          {memoire ? <div className="min-w-0"><h2 className="mb-2 text-2xl">{e.solution}</h2>{memoire}</div> : null}
          {me ? <div><p className="filigrane text-2xl">{t.ranks[now.rank]}</p><p className="font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</p>
            <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-[var(--bord)] bg-[var(--lilas)]"><span className="block h-full bg-[var(--safran)]" style={{ width: `${pct}%` }} /></div>
            <p className="mt-1.5 text-sm font-bold">{up ? e.rankUp(t.ranks[now.rank]!) : now.to ? t.file.next(now.to - end.merit.points, t.ranks[now.rank + 1]!) : t.file.top}</p>{won ? null : <p className="mt-2 leading-snug">{e.loseNote}</p>}</div> : null}
        </div>
        {rest ? <p className="mt-5 border-l-[6px] border-[var(--fil)] pl-4 font-bold">{e.rest}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3"><Link href={`/univers/atelier-d-or/${v.mode}`} className="petale !min-h-14 !text-xl" data-suite>{e.again}</Link><Link href="/univers/atelier-d-or" className="petale or !min-h-14">{e.other}</Link>{["championnat", "grand"].includes(CLE[v.mode]!) ? <Link href="/univers/atelier-d-or/salle" className="petale nacre !min-h-14">{e.toSeason}</Link> : null}</div>
        <div className="mt-9 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {end.review.length ? <div><h2 className="text-2xl">{e.review}</h2><ul className="mt-2 space-y-1.5">{end.review.map((r) => <li key={r.skill} className="plaquette flex flex-wrap items-center gap-x-4 px-4 py-2"><span className="min-w-44 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm">{r.subject}, {e.right(r.right, r.asked)}</span></span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></div> : null}
          {/* les dix premiers, et soi : jamais les derniers */}
          {end.results.length > 1 ? <div><h2 className="text-2xl">{e.table}</h2><ol className="mt-2 space-y-1.5">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r, i) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("alveole !py-1", s.me ? "!bg-[var(--safran2)] !border-[var(--fil)]" : "")}><span className="numero">{i < 10 ? r.rank : ""}</span><Artisan look={s.look} className="w-9 shrink-0" /><span className="min-w-0 flex-1">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol>{end.results.length > 11 ? <p className="mt-1.5 text-sm">{e.others(end.results.length - Math.min(end.results.length, end.results.findIndex((r) => r.seat === v.me) >= 10 ? 11 : 10))}</p> : null}</div> : null}
        </div>
      </div>
    </section>
  );
}
