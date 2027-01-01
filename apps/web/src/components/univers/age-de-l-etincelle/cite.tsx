import { chantierDe, type Cite } from "@p2/pedagogy/client";
import type { Objet as ObjetKey } from "@p2/game/src/age-de-l-etincelle/objets";
import { cn } from "@/lib/cn";
import { Objet } from "./art";
import { cap } from "./mots";
import type { T } from "./narration";

const CITY: ObjetKey[] = ["ble", "ateliers", "ecole", "maisons", "hopital", "phare"];
/** Les six quartiers et leur étage : cinq crans, un par étage. */
export function Quartiers({ levels, t }: { levels: number[]; t: T }) {
  return <ul className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-4">{levels.map((n, i) => <li key={CITY[i]} className="w-22 text-center text-xs leading-tight font-bold"><Objet k={CITY[i]!} className={cn("mx-auto w-16", !n && "opacity-25 grayscale")} />{cap(t.city.quarters[i]!)}<span className="sr-only">{t.colon}{t.city.level(n)}</span><span aria-hidden className="mt-1 flex justify-center gap-0.5">{[1, 2, 3, 4, 5].map((k) => <span key={k} className={cn("h-2.5 w-3 border-2 border-[var(--basalte)]", k <= n ? "bg-[var(--soufre)]" : "bg-white")} />)}</span></li>)}</ul>;
}
/** La ville du niveau, telle que les parties précédentes l'ont laissée. */
export function VilleDuNiveau({ city, level, left, pace, t }: { city: Cite; level: string; left: number; pace: number; t: T }) {
  return <section className="e-dalle mt-8 max-w-prose px-5 py-4"><h2 className="text-2xl">{t.city.place(level)}</h2><p className="mt-1 leading-snug font-bold">{t.city.days(city.games)}</p><Quartiers levels={city.work.map((x) => chantierDe(x, pace).level)} t={t} /><p className="mt-4 text-sm leading-snug">{t.city.season(left)} {t.city.quiet}</p></section>;
}
