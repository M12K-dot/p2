/**
 * Des affirmations vraies ou fausses, tirées des exercices publiés de n'importe quelle matière.
 *
 * Rien n'est inventé : une affirmation juste est une association que l'exercice corrige comme telle,
 * et une affirmation fausse prend une autre réponse du même exercice, donc une réponse ressemblante.
 * Les exercices qui ont besoin d'un dessin, ou dont le texte est trop long pour une carte, sont écartés.
 */
import type { Instance } from "../generators";
import type { Fact } from "./moteur";

const MAX = { ask: 190, side: 78 };
const short = (x: string, n: number) => x.trim().length > 0 && x.trim().length <= n;
/** Une consigne qui parle du geste (« relie », « touche ») n'a plus de sens hors de l'exercice. */
const GESTURE = /\b(relie|range|touche|pose|place|glisse|colorie|trie|choisis|cherche|coche|retourne[rz]?|match|sort|tap|put|place|drag|colou?r|choose|turn over|find)\b/i;
const context = (i: Instance) => { const parts = [i.statement, i.question].map((x) => x.trim()).filter((x) => x && !GESTURE.test(x)); return parts.join(" "); };

type Row = { left: string; right: string; wrong: string[]; others?: string[] };
/** Les associations d'un exercice, ou rien s'il ne s'y prête pas. */
export function factsIn(i: Instance): (Row & { ask: string })[] {
  if (i.figure) return [];
  const ask = context(i), spec = i.spec, rows: Row[] = [];
  if (spec.type === "MULTI_STEP") for (const p of spec.parts) {
    if (p.spec.type !== "MULTIPLE_CHOICE") continue;
    const s = p.spec, good = s.options.find((o) => o.id === s.correct);
    if (good) rows.push({ left: p.label, right: good.label, wrong: s.options.filter((o) => o.id !== s.correct).map((o) => o.label) });
  }
  else if (spec.type === "PLACE" && !spec.pic.length && !spec.reuse) for (const [zone, chips] of Object.entries(spec.expected)) {
    const at = spec.spots.find((x) => x.id === zone)!;
    for (const c of chips.split(",").filter(Boolean)) rows.push({ left: spec.chips.find((x) => x.id === c)!.label, right: at.label, wrong: spec.spots.filter((x) => x.id !== zone && spec.expected[x.id]).map((x) => x.label) });
  }
  else if (spec.type === "MULTIPLE_CHOICE" && !i.layout) {
    const good = spec.options.find((o) => o.id === spec.correct), q = i.question.trim();
    if (good && short(i.statement, MAX.ask - q.length)) return [{ ask: i.statement.trim(), left: q, right: good.label, wrong: spec.options.filter((o) => o.id !== spec.correct).map((o) => o.label) }].filter(fits);
  }
  // les autres lignes dont l'exercice corrige « cette réponse » comme fausse : de quoi retrouver la question
  return rows.map((r) => ({ ...r, ask })).filter(fits).map((r, _i, all) => ({ ...r, others: [...new Set(all.filter((x) => x.left !== r.left && x.wrong.includes(r.right)).map((x) => x.left))] }));
}
function fits(r: Row & { ask: string }): boolean {
  r.wrong = [...new Set(r.wrong)].filter((w) => w !== r.right && short(w, MAX.side));
  return r.ask.length <= MAX.ask && short(r.left, MAX.side) && short(r.right, MAX.side) && r.wrong.length > 0;
}
export const asFact = (r: Row & { ask: string }, subject: string, topic: string): Fact => ({ subject, topic, ask: r.ask, left: r.left, right: r.right, wrong: r.wrong, ...(r.others?.length ? { others: r.others } : {}) });
