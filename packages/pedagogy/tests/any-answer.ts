/** Réponse juste ou fausse à n'importe quel exercice, telle que le navigateur l'enverrait. */
import { generate, grade, type AnswerSpec, type Difficulty, type GeneratorKey } from "../src";
import { idealLab, isLab } from "../src";
import { idealBoard, isBoardType } from "./board-answers";

export function right(s: AnswerSpec): unknown {
  if (isLab(s)) return idealLab(s);
  if (isBoardType(s.type)) return idealBoard(s);
  switch (s.type) {
    case "NUMERIC": case "EXPRESSION": case "COEFFICIENTS": return s.expected;
    case "ROOT_SET": return s.expected.length ? s.expected.join(" ; ") : "∅";
    case "MULTIPLE_CHOICE": return s.correct;
    case "SHORT_TEXT": return s.accepted[0];
    case "ORDER": return s.expected.join(",");
    case "POINT": return `${s.x};${s.y}`;
    case "MULTI_STEP": return Object.fromEntries(s.parts.map((p) => [p.id, right(p.spec as AnswerSpec)]));
    default: throw new Error((s as { type: string }).type);
  }
}
function plainWrong(s: AnswerSpec): unknown {
  switch (s.type) {
    case "NUMERIC": case "ROOT_SET": return "987654";
    case "EXPRESSION": return "x + 987654";
    case "COEFFICIENTS": return { a: "999", b: "998", c: "997" };
    case "MULTIPLE_CHOICE": return s.options.find((o) => o.id !== s.correct)!.id;
    case "SHORT_TEXT": return "zzz";
    case "ORDER": return [...s.expected].reverse().join(",");
    case "POINT": return `${s.x === 0 ? 1 : 0};${s.y === 0 ? 1 : 0}`;
    case "MULTI_STEP": return Object.fromEntries(s.parts.map((p) => [p.id, plainWrong(p.spec as AnswerSpec)]));
    default: return null;
  }
}
/** Un plateau n'a pas de « mauvaise réponse » toute faite : on lui donne celle d'un autre énoncé, vérifiée fausse. */
export function answerTo(key: GeneratorKey, seed: number, d: Difficulty, good: boolean): unknown {
  const spec = generate(key, seed, d).spec;
  if (good) return right(spec);
  const bad = (v: unknown) => { const g = grade(spec, v); return g.status !== "unreadable" && g.score < 0.6; };
  const w = plainWrong(spec); if (w !== null && bad(w)) return w;
  for (let i = 1; i < 400; i++) { let v: unknown; try { v = right(generate(key, seed + i, d).spec); } catch { continue; } if (bad(v)) return v; }
  const base = String(right(spec));
  // étiquettes posées : les mêmes, chacune à la place d'une autre
  const sep = base.includes(";") ? ";" : ",";
  if (/^\w+=[^;,]+([;,]\w+=[^;,]+)+$/.test(base)) { const p = base.split(sep).map((x) => x.split("=")); for (let k = 1; k < p.length; k++) { const v = p.map((x, i) => `${x[0]}=${p[(i + k) % p.length]![1]}`).join(sep); if (bad(v)) return v; } }
  // un seul composant à poser : un autre de la boîte
  const box = (spec as { palette?: { id: string }[] }).palette, only = /^(\w+)=\w+$/.exec(base); if (box && only) for (const c of box) { const v = `${only[1]}=${c.id}`; if (bad(v)) return v; }
  for (const v of [base.split("").reverse().join(""), base.replace(/\d/, (x) => String((Number(x) + 1) % 10)), base.replace(/1/g, "0"), base.replace(/0/, "1"), base.slice(0, -1), ""]) if (bad(v)) return v;
  throw new Error(`pas de mauvaise réponse pour ${key}`);
}
