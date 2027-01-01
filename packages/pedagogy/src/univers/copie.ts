/**
 * La copie d'un autre : un exercice déjà rempli, juste ou avec une seule erreur glissée dedans.
 * L'élève ne répond pas, il juge. Marche pour toute matière dont les réponses se lisent en
 * texte : choix, associations, tris, ordres, nombres.
 */
import { generate, type GeneratorKey, type Instance } from "../generators";
import { Rng, type Difficulty } from "../rng";
import { grade, type AnswerSpec } from "../validate";

export type Ligne = { gauche: string; droite: string };
/** `faux` : lignes erronées. Ne part jamais au navigateur avant le jugement. */
export type Copie = { fair: boolean; lignes: Ligne[]; faux: number[] };
type Simple = Extract<AnswerSpec, { type: "MULTIPLE_CHOICE" }> | Extract<AnswerSpec, { type: "NUMERIC" }>;
const simple = (s: { type: string }): s is Simple => s.type === "MULTIPLE_CHOICE" || s.type === "NUMERIC";
const nombre = (x: string, en: boolean) => { const t = x.replace(/-/g, "−"); return en ? t : t.replace(".", ","); };

/** La réponse juste, et une réponse fausse mais crédible. */
function deux(s: Simple, r: Rng): { bon: string; faux: string } | null {
  if (s.type === "MULTIPLE_CHOICE") { const autres = s.options.filter((o) => o.id !== s.correct); return autres.length ? { bon: s.correct, faux: r.pick(autres).id } : null; }
  const n = Number(s.expected);
  if (!Number.isFinite(n)) return null;
  const dec = (s.expected.split(".")[1] ?? "").length, pas = n === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(n)));
  for (const v of r.shuffle([n + pas, n - pas, n * 10, n / 2, n + 2 * pas, -n])) { const t = v.toFixed(Math.min(4, dec)); if (Number(t) !== n && (v >= 0 || n < 0)) { const g = grade(s, t); if (g.status === "graded" && !g.correct) return { bon: s.expected, faux: t }; } }
  return null;
}
const texte = (s: Simple, v: string, en: boolean) => (s.type === "MULTIPLE_CHOICE" ? s.options.find((o) => o.id === v)!.label : nombre(v, en));

export function copieDe(i: Pick<Instance, "spec" | "layout">, fair: boolean, r: Rng, en = false): Copie | null {
  const s = i.spec;
  // un exercice qui montre déjà une copie à corriger ne se recopie pas
  if (i.layout === "copy") return null;
  if (simple(s)) { const d = deux(s, r); return d && { fair, lignes: [{ gauche: "", droite: texte(s, fair ? d.bon : d.faux, en) }], faux: fair ? [] : [0] }; }
  if (s.type === "ORDER") {
    const nom = new Map(s.items.map((x) => [x.id, x.label])), ids = [...s.expected]; if (ids.length < 3) return null;
    const faux: number[] = [];
    if (!fair) { const k = r.int(0, ids.length - 2); [ids[k], ids[k + 1]] = [ids[k + 1]!, ids[k]!]; const g = grade(s, ids.join(",")); if (g.status !== "graded" || g.correct) return null; faux.push(k, k + 1); }
    return { fair, lignes: ids.map((x, k) => ({ gauche: String(k + 1), droite: nom.get(x) ?? x })), faux };
  }
  if (s.type !== "MULTI_STEP" || !s.parts.every((p) => simple(p.spec))) return null;
  const parts = s.parts.map((p) => ({ id: p.id, label: p.label, spec: p.spec as Simple })), val = parts.map((p) => (p.spec.type === "MULTIPLE_CHOICE" ? p.spec.correct : p.spec.expected)), faux: number[] = [];
  if (!fair) {
    // des cartes à relier : deux réponses échangées ; sinon, une seule changée
    const has = (p: (typeof parts)[number], v: string) => p.spec.type === "MULTIPLE_CHOICE" && p.spec.options.some((o) => o.id === v);
    const swap = r.shuffle(parts.flatMap((a, x) => parts.flatMap((b, y) => (x < y && val[x] !== val[y] && has(a, val[y]!) && has(b, val[x]!) ? [[x, y] as const] : []))));
    if ((i.layout === "pairs" || i.layout === "memory") && swap.length) { const [x, y] = swap[0]!; [val[x], val[y]] = [val[y]!, val[x]!]; faux.push(x, y); }
    else { const k = r.int(0, parts.length - 1), d = deux(parts[k]!.spec, r); if (!d) return null; val[k] = d.faux; faux.push(k); }
    const g = grade(s, Object.fromEntries(parts.map((p, k) => [p.id, val[k]!]))); if (g.status !== "graded" || g.correct) return null;
  }
  return { fair, lignes: parts.map((p, k) => ({ gauche: p.label, droite: texte(p.spec, val[k]!, en) })), faux };
}

const connu = new Map<string, boolean>();
/** Peut-on montrer une copie de cet exercice ? Regardé une fois par exercice et difficulté. */
export function copiable(g: GeneratorKey, d: Difficulty): boolean {
  const key = `${g}/${d}`, old = connu.get(key); if (old !== undefined) return old;
  const i = generate(g, 1, d), ok = !!copieDe(i, true, new Rng(1)) && !!copieDe(i, false, new Rng(1)); connu.set(key, ok); return ok;
}
