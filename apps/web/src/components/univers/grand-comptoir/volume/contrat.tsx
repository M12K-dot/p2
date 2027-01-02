import { cn } from "@/lib/cn";
import { nombre } from "../recit";
import type { Clause, ContratView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const LIGNES = 6, monde = (e: Ecrit) => e.v.world as ContratView, tenu = (e: Ecrit) => e.c?.contrat as 0 | 1 | undefined;
const dit = (e: Ecrit, x: Clause) => (e.g.c.clause[x.k] ?? "").replace(/\{(\w)\}/g, (_, q: string) => ({ a: `${x.n[0] ?? ""}`, b: `${x.n[1] ?? ""}`, c: `${x.n[2] ?? ""}`, d: `${x.dit}` })[q] ?? "");
/** Le contrat se lit sur la feuille : on frotte la ligne qui ment pour la rayer, ou le bas de la page pour signer. */
export const contrat: ModeVolume = {
  geste: "frotter",
  points: (e) => {
    const w = monde(e), c = e.g.c, k = tenu(e), l = k === undefined ? [] : w.bureau[k]!.clauses;
    return [
      ...w.bureau.map((b, i) => ({ nom: k === undefined ? c.vautSigne(b.vaut) : "", long: `${c.contrats[i]}. ${c.vautSigne(b.vaut)}`, ouvert: k !== i, zone: true, choix: { piege: null, contrat: i } })),
      ...Array.from({ length: LIGNES }, (_, j) => ({ nom: l[j] ? dit(e, l[j]!) : "", long: l[j] ? dit(e, l[j]!) : c.montrer, ouvert: !!l[j], zone: true, choix: { contrat: k, piege: j } })),
      { nom: k === undefined ? "" : e.t.contrat.ici, long: c.signer, ouvert: k !== undefined, zone: true, choix: { contrat: k, piege: null } },
    ];
  },
  joue: (at, _de, e) => { const k = tenu(e); return at < 2 ? { choix: { contrat: at, piege: null }, part: false } : k === undefined ? null : { choix: { contrat: k, piege: at === 2 + LIGNES ? null : at - 2 }, part: true }; },
  touche: (at) => (at < 2 ? { contrat: at, piege: null } : undefined),
  titre: (e) => { const w = monde(e), c = e.g.c, k = tenu(e), p = e.c?.piege as number | null | undefined; if (k === undefined) return { fort: e.t.contrat.lequel, note: c.amende(w.amende) }; return typeof p === "number" ? { fort: e.t.contrat.ment, note: dit(e, w.bureau[k]!.clauses[p]!) } : { fort: `${c.contrats[k]}. ${c.vautSigne(w.bureau[k]!.vaut)}.`, note: `${c.montrer} ${c.amende(w.amende)}` }; },
  invite: (e) => (tenu(e) === undefined ? undefined : e.souris ? e.t.contrat.souris : e.t.contrat.glisse),
  plus: (e) => { const w = monde(e), c = e.g.c; return w.hier.length && tenu(e) === undefined ? <details className="relu"><summary>{c.relu}</summary>{w.hier.map((b, i) => <div key={i}><p>{c.contrats[i]}</p><ul>{b.clauses.map((x, j) => <li key={j} className={cn(b.piege === j && "ment")}>{dit(e, x)}{b.piege === j ? ` (${c.juste(nombre(x.juste))})` : ""}</li>)}</ul></div>)}</details> : null; },
  ordres: (e) => { const k = tenu(e); return k === undefined ? [] : [{ cle: "autre", titre: e.t.contrat.autre, on: false, choix: { contrat: 1 - k, piege: null } }]; },
  bouton: (e) => (tenu(e) === undefined ? e.t.contrat.choisis : e.c?.piege === null ? e.t.contrat.signe : e.t.contrat.raye),
  dire: (a, e) => ({ signe: `+${nombre(a.n ?? 0)}`, attrape: e.t.contrat.attrape(a.n ?? 0), pique: a.n ? `−${nombre(a.n)}` : e.t.contrat.pique, honnete: e.t.contrat.honnete } as Record<string, string>)[a.sorte],
};
