/**
 * Des énoncés à quatre réponses, tirés des exercices publiés de n'importe quelle matière, pour Le Passe aveugle.
 *
 * Rien n'est inventé : la bonne réponse est celle que l'exercice corrige comme telle, les autres sont ses propres
 * propositions, ou des nombres voisins qu'il refuse. Un énoncé n'est gardé que si des signes honnêtes peuvent y
 * mener : il reste au plus deux réponses possibles une fois les deux meilleurs signes donnés.
 */
import type { Instance } from "../../generators";
import type { Rng } from "../../rng";
import { grade } from "../../validate";
import type { Enonce } from "../moteur";
import { restent, utiles } from "./listes";

const MAX = { texte: 240, reponse: 60 };
/** Une consigne qui parle du geste (« relie », « touche ») n'a plus de sens hors de l'exercice. */
const GESTE = /\b(relie|range|touche|pose|place|glisse|colorie|trie|cherche|coche|retourne[rz]?|match|sort|tap|put|drag|colou?r|turn over)\b/i;
const CARTES = /chaque carte|each card/i;
/** Un début de phrase et ses suites : deux suites peuvent convenir, et l'exercice ne tranche que par élimination. */
const phrase = (a: string, b: string) => !/[.?!]$/.test(a.trim()) && /^[a-zàâéèêîôû].*[.?!]$/.test(b.trim());
const propre = (x: string) => x.replace(/\s+/g, " ").trim();
/** Mêmes décimales que la bonne réponse, et refusés par l'exercice lui-même. */
function voisins(s: Extract<Instance["spec"], { type: "NUMERIC" }>, r: Rng, en: boolean): { bon: string; autres: string[] } | null {
  const n = Number(s.expected); if (!Number.isFinite(n) || Math.abs(n) >= 1e7) return null;
  const dec = (s.expected.split(".")[1] ?? "").length, pas = n === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(n))), ecrit = (v: number) => { const t = v.toFixed(Math.min(4, dec)).replace("-", "−"); return en ? t : t.replace(".", ","); };
  const l = r.shuffle([n + pas, n - pas, n + 2 * pas, n * 10, n / 2, n * 2, n + 1, n - 1, n + pas / 10]).filter((v) => v >= 0 || n < 0).map((v) => v.toFixed(Math.min(4, dec))).filter((t) => Number(t) !== n && Math.abs(Number(t) - Number(n)) > 1e-9);
  const faux = [...new Set(l)].filter((t) => { const g = grade(s, t); return g.status === "graded" && !g.correct; }); return faux.length >= 3 ? { bon: ecrit(n), autres: faux.slice(0, 3).map((t) => ecrit(Number(t))) } : null;
}
/** Relier, ranger, compléter : ce qu'on demande d'un seul élément, une fois sorti de l'exercice. */
const VA = (x: string, en: boolean) => (en ? `What goes with “${propre(x)}”?` : `Qu'est-ce qui va avec « ${propre(x)} » ?`), PREMIER = (en: boolean) => (en ? "Which one comes first?" : "Lequel vient en premier ?");
/** Les énoncés d'un exercice, ou rien s'il ne s'y prête pas : dessin nécessaire, texte trop long, signes qui ne mènent à rien. */
export function enoncesDe(i: Instance, topic: string, subject: string, r: Rng, en = false): Enonce[] {
  if (i.figure || i.layout === "copy") return [];
  const s = i.spec, tete = [i.statement, i.question].map(propre).filter(Boolean), debut = tete.filter((x) => !GESTE.test(x) && !CARTES.test(x)).join(" "), out: Enonce[] = [], noms = (l: readonly { id: string; label: string }[]) => new Map(l.map((x) => [x.id, x.label]));
  const garde = (texte: string, bon: string, autres: readonly string[]) => {
    const faux = [...new Set(autres.map(propre))].filter((x) => x && x !== propre(bon)); if (faux.length < 2 || !texte || texte.length > MAX.texte) return;
    const l = r.shuffle([propre(bon), ...r.shuffle(faux).slice(0, 3)]), b = l.indexOf(propre(bon)); if (l.some((x) => x.length > MAX.reponse || x.includes("$") || x.includes("\\"))) return;
    const u = utiles(l).filter((x) => restent(l, [x])[b]), mieux = Math.min(4, ...u.flatMap((x) => u.map((y) => restent(l, [x, y]).filter(Boolean).length))); if (mieux > 2) return;
    out.push({ topic, subject, texte, reponses: l, bon: b });
  };
  if (s.type === "MULTIPLE_CHOICE" && !i.layout) { const o = s.options.find((x) => x.id === s.correct); if (o) garde(tete.join(" "), o.label, s.options.filter((x) => x.id !== s.correct).map((x) => x.label)); }
  else if (s.type === "NUMERIC" && !i.layout) { const v = voisins(s, r, en); if (v) garde(tete.join(" "), v.bon, v.autres); }
  else if (s.type === "MULTI_STEP") for (const p of s.parts) { if (p.spec.type !== "MULTIPLE_CHOICE") continue; const q = p.spec, o = q.options.find((x) => x.id === q.correct); if (o) garde([debut, i.layout ? VA(p.label, en) : `${propre(p.label)} ?`].filter(Boolean).join(" "), o.label, q.options.filter((x) => x.id !== q.correct).map((x) => x.label)); }
  else if (s.type === "ORDER") { const l = noms(s.items), [un, ...suite] = s.expected.map((x) => l.get(x) ?? ""); if (un && suite.length >= 2) garde([...tete, PREMIER(en)].join(" "), un, suite); }
  // des étiquettes à poser sur un dessin n'ont plus de sens sans lui
  else if (s.type === "PLACE" && !s.pic.length) {
    const l = noms(s.chips), va = (z: string) => (s.expected[z] ?? "").split(",").filter(Boolean);
    if (s.text !== undefined) for (const z of s.spots) { const [bon] = va(z.id), pris = s.spots.filter((x) => x.id !== z.id).flatMap((x) => va(x.id)); if (bon && !z.many) garde(propre(s.text.replace(/\{(\d)\}/g, (_, k: string) => (k === z.id ? "…" : l.get(va(k)[0] ?? "") ?? "…"))), l.get(bon)!, s.chips.filter((x) => x.id !== bon && !pris.includes(x.id)).map((x) => x.label)); }
    else if (s.spots.every((z) => z.label && !z.many)) for (const z of s.spots) { const [bon] = va(z.id); if (bon && !phrase(z.label, l.get(bon)!)) garde([debut, VA(z.label, en)].filter(Boolean).join(" "), l.get(bon)!, s.chips.filter((x) => x.id !== bon).map((x) => x.label)); }
    else if (s.spots.every((z) => z.label)) for (const z of s.spots) for (const c of va(z.id)) garde([debut, VA(l.get(c)!, en)].filter(Boolean).join(" "), z.label, s.spots.filter((x) => x.id !== z.id).map((x) => x.label));
  }
  return out;
}
